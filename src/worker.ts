import {matchPattern,supported} from './model'
import type {Command, Patch, Result,Settings} from './model'
import {changedMessage,preview} from './selection'
import {blockedPage} from './policy'
import * as db from './vault'

const grant=(origin:string)=>chrome.permissions.contains({origins:[matchPattern(origin)]})
const prefix='formkeeper-'
async function register(sites:string[]){
  const matches=[...new Set(sites.map(matchPattern))]
  const scripts=(await chrome.scripting.getRegisteredContentScripts()).filter(s=>s.id.startsWith(prefix))
  const stale=scripts.filter(s=>!matches.includes(s.matches?.[0]||'')).map(s=>s.id)
  if(stale.length)await chrome.scripting.unregisterContentScripts({ids:stale})
  for(const match of matches){
    if(scripts.some(s=>s.matches?.[0]===match))continue
    await chrome.scripting.registerContentScripts([{
      id:prefix+(await db.pageId(match)).slice(0,24),matches:[match],
      js:['content.js'],runAt:'document_start',allFrames:false,persistAcrossSessions:true
    }])
  }
}
async function pause(origin:string){
  const tabs=await chrome.tabs.query({})
  await Promise.all(tabs.filter(t=>t.id && (!t.url||new URL(t.url).origin===origin)).map(t=>
    chrome.tabs.sendMessage(t.id!,{op:'pause',origin},{frameId:0}).catch(()=>undefined)))
}
async function reconcile(){
  const cfg=await db.settings()
  const keep:string[]=[]
  for(const site of cfg.sites) {
    if(await grant(site))keep.push(site)
    else await pause(site)
  }
  if(keep.length!==cfg.sites.length)await db.configure({...cfg,sites:keep})
  await register(keep)
}
async function ensure(tabId:number){
  await chrome.scripting.executeScript({target:{tabId},files:['content.js']})
}
async function ui(req:Command,tabId?:number):Promise<Result>{
  const tab=typeof tabId==='number'?await chrome.tabs.get(tabId).catch(()=>undefined):undefined
  const url=tab?.url && !tab.incognito && supported(tab.url)?tab.url:undefined
  const origin=url?new URL(url).origin:undefined
  const restricted=!!url&&blockedPage(url)
  const current=url ? await db.pageId(url):undefined
  const cfg=await db.settings()
  const output:Partial<Result>={}
  switch(req.op){
    case 'enable': {
      if(!origin||req.origin!==origin||restricted||!tabId||!await grant(origin))throw Error('Choose an eligible site and allow access first.')
      const sites=[...new Set([...cfg.sites,origin])]
      await register(sites)
      try{
        await ensure(tabId)
        cfg.sites=sites
        await db.configure(cfg)
      }catch{
        await register((await db.settings()).sites)
        throw Error('This page cannot be protected. Try a regular web form.')
      }
      break
    }
    case 'disable': {
      if(!cfg.sites.includes(req.origin))break
      cfg.sites=cfg.sites.filter(x=>x!==req.origin)
      await db.configure(cfg)
      await pause(req.origin)
      await register(cfg.sites)
      const pattern=matchPattern(req.origin)
      if(!cfg.sites.some(x=>matchPattern(x)===pattern))await chrome.permissions.remove({origins:[pattern]}).catch(()=>false)
      break
    }
    case 'period':
      if(![1,7,30].includes(req.days))throw Error('Invalid retention period.')
      await db.list(cfg.days)
      cfg.days=req.days
      await db.configure(cfg)
      break
    case 'delete': await db.deleteDraft(req.id,req.revision); break
    case 'removeFields':
      output.preview=preview(await db.removeFields(req.id,cfg.days,req.selection),cfg.days)
      break
    case 'removeSite': await db.removeSite(req.origin,req.revisions,cfg.days); break
    case 'clear': await db.clear(); break
    case 'read': output.preview=preview(await db.read(req.id,cfg.days),cfg.days);break
    case 'restore': {
      if(!url||!origin||restricted||!tabId||current!==req.id||!tab?.active||
          !cfg.sites.includes(origin)||!await grant(origin))throw Error('Return to the original page and enable autosave.')
      if(!req.selection)throw Error(changedMessage)
      const fields=await db.read(current,cfg.days,req.selection)
      await ensure(tabId)
      const live=await chrome.tabs.get(tabId)
      if(!live.active||live.incognito||live.url!==url||!await grant(origin))throw Error('The page changed. Reopen FormKeeper.')
      const count=await chrome.tabs.sendMessage(tabId,{op:'fill',url,fields},{frameId:0})
      if(typeof count!=='number')throw Error('The page changed. Reopen FormKeeper.')
      output.restored=count
      break
    }
  }
  if(origin&&cfg.sites.includes(origin)&&!await grant(origin)){
    cfg.sites=cfg.sites.filter(s=>s!==origin)
    await db.configure(cfg)
    await register(cfg.sites)
  }
  if(req.op==='status'&&tabId&&origin&&!restricted&&cfg.sites.includes(origin)){
    // This tab may predate the user enabling this site in another window.
    await ensure(tabId).catch(()=>{})
  }
  const drafts=await db.list(cfg.days)
  // Expiry can land between reading fields and enumerating metadata.
  if((req.op==='read'||req.op==='removeFields') &&
      output.preview?.length!==(drafts.find(d=>d.id===req.id)?.count??0))throw Error(changedMessage)
  return {state:{origin,current,restricted,...cfg,drafts},...output}
}

async function fromPage(p:Patch|{op:'hello'},sender:chrome.runtime.MessageSender){
  const tabId=sender.tab?.id
  if(!tabId||sender.frameId!==0||sender.tab?.incognito||!sender.url||!supported(sender.url))return {disabled:true}
  const origin=new URL(sender.url).origin
  const cfg:Settings=await db.settings()
  if(!cfg.sites.includes(origin)||!await grant(origin))return {disabled:true}
  if(p.op==='hello')return {allowed:true}
  // Content scripts may write patches for their origin. No read API is exposed.
  if((p.op!=='edit'&&p.op!=='forget') || typeof p.url!=='string'||!supported(p.url)||
      new URL(p.url).origin!==origin||p.url!==sender.url||blockedPage(p.url))return {}
  if(p.op==='edit'&&!Array.isArray(p.changes))return {}
  await db.apply(p,cfg.days)
  await chrome.action.setBadgeText({tabId,text:''}).catch(()=>{})
  return {ok:true}
}
let tail:Promise<unknown>=Promise.resolve()
function serial<T>(fn:()=>Promise<T>) {
  const result=tail.then(fn,fn)
  tail=result.catch(()=>{})
  return result
}
chrome.runtime.onMessage.addListener((msg,sender,respond)=>{
  if(sender.id!==chrome.runtime.id||!msg||typeof msg!=='object')return
  const popup=sender.url===chrome.runtime.getURL('popup.html')
  serial(async()=>popup?ui(msg.command,msg.tabId):fromPage(msg,sender)).then(respond,err=>{
    if(!popup&&sender.tab?.id){
      const tabId=sender.tab.id
      void chrome.action.setBadgeText({tabId,text:'!'}).catch(()=>{})
    }
    respond({error:popup && err instanceof Error?err.message:'Could not save this edit.'})
  })
  return true
})
async function cleanup(){await db.list((await db.settings()).days)}
function startup(){
  void serial(async()=>{
    await chrome.alarms.create('expire',{periodInMinutes:30})
    await cleanup()
    await reconcile()
  })
}
chrome.runtime.onInstalled.addListener(startup)
chrome.runtime.onStartup.addListener(startup)
chrome.permissions.onRemoved.addListener(()=>{void serial(reconcile)})
chrome.alarms.onAlarm.addListener(a=>{if(a.name==='expire')void serial(cleanup)})
