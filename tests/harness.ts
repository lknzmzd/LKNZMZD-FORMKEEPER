import {serveWebsite,siteOrigin} from './site-fixture'
import {expect, type BrowserContext} from '@playwright/test'
import {readFileSync as file} from 'node:fs'
import path from 'node:path'

export const fixture=`<!doctype html><meta charset="utf-8">
  <form id="article">
    <input id="title" name="title">
    <textarea id="notes" name="notes"></textarea>
    <select name="category"><option value="">Pick</option><option>Design</option></select>
    <input name="subject" type="text" value="Already filled">
    <input name="firstName"><input type="email" name="email">
    <input name="comment" type="password">
    <input name="feedback" autocomplete="cc-number">
    <input name="body" autocomplete="one-time-code">
    <input name="response" autocomplete="off">
    <input name="description" placeholder="Credit card number">
    <label>Verification PIN<input name="details"></label>
    <input name="request" aria-label="Medical information">
    <input name="story" inputmode="numeric">
    <input name="article" data-private>
    <input type="hidden" name="content">
    <input type="reset" value="Reset form">
  </form>
  <form id="extra"><textarea name="notes" id="extraNotes"></textarea></form>
  <form id="login"><input name="message" id="loginNote"></form>
  <button type="button" id="blur">Done</button>`

// Three separate documents run the actual bundled popup, content script and
// worker. Only browser extension APIs and site permissions are simulated here.
export async function harness(context:BrowserContext) {
  const bg=await context.newPage()
  const web=await context.newPage()
  const popup=await context.newPage()
  const root='https://extension.example/'
  const url='https://studio.example/brief?draft=abc#start'
  const errors:string[]=[]
  for(const p of [web,popup,bg])p.on('pageerror',e=>errors.push(e.message))
  await context.route('**/*',async r=>{
    const u=new URL(r.request().url())
    if(u.origin===siteOrigin)return serveWebsite(r)
    if(u.origin==='https://studio.example'||u.origin==='https://studio.example:8443')return r.fulfill({contentType:'text/html',body:fixture})
    if(u.origin==='https://extension.example'){
      if(u.pathname==='/worker')return r.fulfill({contentType:'text/html',body:'<!doctype html><title>Worker test</title>'})
      if(u.pathname==='/popup.html'||u.pathname.startsWith('/assets/'))return r.fulfill({path:path.join('dist',u.pathname.slice(1))})
    }
    await r.abort()
  })
  let permitted=false
  const send=(msg:unknown,url:string,frameId=0)=>bg.evaluate(({msg,url,frameId})=>new Promise(resolve=>{
    ;(window as any).receive(msg,{url,id:'formkeeper',frameId,tab:{id:5,incognito:false}},resolve)
  }),{msg,url,frameId})
  await bg.exposeFunction('getURLForTab',()=>web.url())
  await bg.exposeFunction('checkGrant',()=>permitted)
  await bg.exposeFunction('removeGrant',()=>{permitted=false;return true})
  await bg.exposeFunction('toPage',(msg:unknown)=>web.evaluate(m=>{
    let result:unknown
    ;(window as any).fromWorker?.(m,{id:'formkeeper'},(v:unknown)=>{result=v})
    return result
  },msg))
  const tabs:string[]=[]
  await bg.exposeFunction('newTab',(target:{url:string})=>tabs.push(target.url))
  await bg.exposeFunction('marker',()=>web.evaluate(()=>[{result:!!document.querySelector('meta[name="formkeeper-website"][content="1"]')&&!!document.querySelector('button#fk-connect')}]))
  await bg.exposeFunction('inject',()=>web.evaluate(()=>{(window as any).__formKeeper.start()}))
  async function restart(){
    await bg.goto(root+'worker')
    await bg.evaluate(()=>{
      const w=window as any
      const events={addListener:()=>{}}
      let registered:any[]=[]
      Object.assign(w.chrome??(w.chrome={}),{
        runtime:{id:'formkeeper',getURL:(p:string)=>location.origin+'/'+p,onMessage:{addListener:(cb:any)=>{w.receive=cb}},onInstalled:events,onStartup:events},
        alarms:{onAlarm:events,create:async()=>{}},action:{setBadgeText:async()=>{}},
        tabs:{create:w.newTab,get:async()=>({active:true,id:5,url:await w.getURLForTab()}),query:async()=>[{id:5,url:await w.getURLForTab()}],
          sendMessage:async(_:number,m:any)=>w.toPage(m)},
        scripting:{getRegisteredContentScripts:async()=>registered,registerContentScripts:async(r:any[])=>{registered.push(...r)},
          unregisterContentScripts:async()=>{registered=[]},executeScript:(spec:any)=>spec.func?w.marker():w.inject()},
        permissions:{onRemoved:events,contains:w.checkGrant,remove:w.removeGrant}
      })
    })
    await bg.addScriptTag({path:'dist/worker.js'})
  }
  await restart()
  const writes:any[]=[]
  await web.exposeFunction('toWorker',async(m:any,href:string)=>{
    const res=await send(m,href)
    if(m.op==='edit'||m.op==='forget')writes.push(m)
    return res
  })
  await web.addInitScript(()=>{
    const w=window as any
    Object.assign(w.chrome??(w.chrome={}),{extension:{inIncognitoContext:false},runtime:{
      id:'formkeeper',sendMessage:async(m:unknown)=>{
        const res=await w.toWorker(m,location.href)
        if((m as any).op==='hello')w.active=res.allowed===true
        return res
      },onMessage:{addListener:(cb:any)=>{w.fromWorker=cb}}
    }})
  })
  await web.addInitScript({content:file('dist/content.js','utf8')})
  await web.goto(url)
  await popup.exposeFunction('message',(m:unknown)=>send(m,root+'popup.html'))
  await popup.exposeFunction('askPermission',()=>{permitted=true;return true})
  await popup.addInitScript(()=>{
    const w=window as any
    Object.assign(w.chrome??(w.chrome={}),{runtime:{sendMessage:w.message},tabs:{query:async()=>[{id:5}]},permissions:{request:w.askPermission}})
  })
  await popup.goto(root+'popup.html')
  const ready=async()=>{await web.waitForFunction(()=>(window as any).active===true)}
  const enable=async()=>{
    await popup.getByRole('button',{name:'Enable for this site'}).click()
    await ready()
    await expect(popup.getByRole('switch')).toHaveAttribute('aria-checked','true')
  }
  return {bg,web,popup,tabs,writes,errors,enable,ready,restart,send,url,root}
}
