import {useEffect, useRef, useState} from 'react'
import {ArrowLeft, ArrowRight, Check, ChevronRight, CircleCheck, CircleHelp, Copy, FileText, Globe2, HardDrive, History, LockKeyhole, Power, RotateCcw, Search, Settings2, ShieldCheck, Trash2, X} from 'lucide-react'
import {age, countLabel, host} from './model'
import type {Action, Command, Info, Period, State} from './model'
import {Logo,Folder} from './Artwork'
import './popup.css'

type View = 'Home'|'Drafts'|'Settings'|'Privacy'|'Draft details'
type Confirm = {title:string, note:string, command:Command, button:string}
type Note = {text:string, alert?:boolean}
export function Popup({action,revision=0}:{action:Action,revision?:number}){
  const [state,set]=useState<State>()
  const [view,viewAs]=useState<View>('Home')
  const [query,filter]=useState('')
  const [opened,open]=useState<{id:string,fields:string[]}>()
  const [modal,ask]=useState<Confirm>()
  const [note,tell]=useState<Note>()
  const [busy,working]=useState(false)
  const [now,tick]=useState(Date.now)
  const dialog=useRef<HTMLDialogElement>(null)
  const previous=useRef<View>('Home')
  const main=useRef<HTMLDivElement>(null)
  const active=state?.origin
  const on=!!(active && state.sites.includes(active))
  const current=state?.drafts.find(x=>x.id===state.current)
  const selected=state?.drafts.find(x=>x.id===opened?.id)
  const inaccessible=!active||state.restricted
  const go=(next:View)=>{
    viewAs(next);filter('');tell(undefined)
    if(next!=='Draft details')open(undefined)
    main.current?.scrollTo(0,0)
  }
  async function run(cmd:Command,background=false){
    if(!background)working(true)
    try{
      const data=await action(cmd)
      set(data.state)
      tick(Date.now())
      switch(cmd.op){
        case 'read':
          if(!data.preview?.length){tell({text:'That draft is no longer available.',alert:true});break}
          previous.current=view
          go('Draft details')
          open({id:cmd.id,fields:data.preview})
          break
        case 'restore':{
          const n=data.restored??0
          go('Home')
          tell(n?{text:countLabel(n)+' restored.'+(current&&n<current.count?' Other fields were left alone.':'')}:
            {text:'No empty matches. Check the form or open the draft to copy text.',alert:true})
          break
        }
        case 'disable': tell({text:'Autosave off. Existing drafts stay until expiry.'}); break
        case 'enable': tell({text:'Autosave on. New edits will be saved here.'});break
        case 'clear':tell({text:'All drafts deleted.'});break
        case 'delete':
          if(view==='Draft details')go(previous.current)
          tell({text:'Draft deleted.'});break
        case 'period':tell({text:'Draft retention updated.'});break
      }
    } catch(e){tell({text:e instanceof Error?e.message:'Could not open FormKeeper.',alert:true})}
    finally{if(!background)working(false)}
  }
  useEffect(()=>{void run({op:'status'},true)},[action,revision])
  useEffect(()=>{
    const id=setInterval(()=>{void run({op:'status'},true)},30000)
    return ()=>clearInterval(id)
  },[action])
  useEffect(()=>{if(!note||note.alert)return
    const id=setTimeout(()=>tell(undefined),3800)
    return ()=>clearTimeout(id)
  },[note])
  useEffect(()=>{if(modal)dialog.current?.showModal()},[modal])
  function toggle(){
    if(active)void run({op:on?'disable':'enable',origin:active})
  }
  function discard(d:Info){
    ask({title:'Delete this draft?',note:'This removes the saved copy for '+host(d.origin)+'. The form on the page will stay as it is.',button:'Delete draft',command:{op:'delete',id:d.id}})
  }
  function retention(days:Period){
    if(!state||days===state.days)return
    if(days<state.days&&state.drafts.length)ask({title:'Shorten retention?',note:'Any saved fields older than '+days+' day'+(days===1?'':'s')+' will be permanently deleted.',command:{op:'period',days},button:'Apply change'})
    else void run({op:'period',days})
  }
  const time=(d:Info)=>new Date(d.updated).toLocaleString()
  const rows=(drafts:Info[])=>drafts.map((d,i)=><div className="draft" key={d.id}>
    <button className="row" onClick={()=>run({op:'read',id:d.id})} disabled={busy} title={'View saved fields • '+time(d)}>
      <span className={'doc c'+(i%4)}><FileText size={19}/></span>
      <span className="row-text"><span className="row-name"><b>{host(d.origin)}</b>{d.id===state?.current&&<small>This page</small>}</span>
      <span className="row-meta">{countLabel(d.count)} <i/> {age(d.updated,now)}</span></span>
    </button>
    <button className="icon trash" aria-label={'Delete draft for '+host(d.origin)} onClick={()=>discard(d)} disabled={busy}><Trash2 size={16}/></button>
  </div>)
  function hero(){
    const heading=!active?'Open a website':state?.restricted?'Saving paused':!on?'Keep your work':current?countLabel(current.count)+' saved':'Autosave is on'
    const subtitle=!active?'Choose a regular HTTPS page to start saving drafts.':state?.restricted?'FormKeeper skips sensitive pages.':!on?'Save unfinished drafts on this site.':current?'Updated '+age(current.updated,now).toLowerCase():'Start typing in a supported field.'
    return <section className="hero">
      <Folder off={!on||inaccessible}/>
      <div className="hero-copy">
        <div className="tag"><span/>{inaccessible?'Unavailable':!on?'Autosave off':current?'Draft available':'Ready to save'}</div>
        <h1>{heading}</h1>
        <p title={current?time(current):undefined}>{subtitle}</p>
        {!inaccessible&&(!on?<button disabled={busy} className="lime" onClick={toggle}><Power/> Enable for this site</button>:
          current?<button disabled={busy} className="lime" onClick={()=>run({op:'restore',id:current.id})}><RotateCcw/> Restore draft</button>:
          <button className="subtle" onClick={()=>go('Privacy')}><CircleHelp/> Supported fields</button>)}
      </div>
    </section>
  }
  const back=()=>go(view==='Draft details'?previous.current:'Home')
  const visible=state?.drafts.filter(d=>host(d.origin).toLowerCase().includes(query.trim().toLowerCase()))||[]
  return <section className="popup" aria-label="FormKeeper extension">
    <header className="popup-head">
      {view==='Home'?<Logo/>:<div className="back"><button className="icon" aria-label="Back" onClick={back}><ArrowLeft/></button><strong>{view}</strong></div>}
      {view==='Home'?<button className="icon" title="Settings" aria-label="Settings" onClick={()=>go('Settings')}><Settings2 size={21}/></button>:
        <button className="icon" aria-label="Close panel" onClick={()=>go('Home')}><X/></button>}
    </header>
    {note&&<div className={'notice'+(note.alert?' warning':'')} role="status"><CircleCheck size={17}/><span>{note.text}</span><button aria-label="Dismiss" onClick={()=>tell(undefined)}><X size={15}/></button></div>}
    <div className="inside" ref={main}>
    {!state?<div className="empty">{note?'Unable to load your drafts.':'Opening FormKeeper…'}</div>:<>
    {view==='Home'&&<>
      {active&&<div className="site"><Globe2 size={16}/><b title={active}>{host(active)}</b>
        <button className="switch" role="switch" aria-checked={on} aria-label="Autosave on this site" disabled={busy||(!on&&state.restricted)} onClick={toggle}>Autosave <span/></button>
      </div>}
      {hero()}
      <div className="list-head"><h2>Recent drafts</h2>{!!state.drafts.length&&<button className="link" onClick={()=>go('Drafts')}>View all <ArrowRight size={14}/></button>}</div>
      {state.drafts.length?<div className="rows">{rows(state.drafts.slice(0,3))}</div>:
        <div className="empty"><History/><strong>No drafts yet</strong><p>Saved drafts will appear here.</p></div>}
    </>}
    {view==='Drafts'&&<>
      <label className="search"><Search size={16}/><input aria-label="Search drafts" value={query} onChange={e=>filter(e.target.value)} placeholder="Search by website" autoFocus/>{query&&<button onClick={()=>filter('')} aria-label="Clear search"><X size={16}/></button>}</label>
      <div className="list-head"><h2>{visible.length} saved draft{visible.length===1?'':'s'}</h2></div>
      {visible.length?<div className="rows">{rows(visible)}</div>:<div className="empty"><Search/>No matching drafts</div>}
    </>}
    {view==='Draft details'&&(selected&&opened?<div className="inner-view">
      <h2 className="detail-title">{host(selected.origin)}</h2>
      <p>{countLabel(selected.count)} · {time(selected)}</p>
      {selected===current && on && !inaccessible?<button className="solid" disabled={busy} onClick={()=>run({op:'restore',id:selected.id})}><RotateCcw size={16}/> Restore empty fields</button>:
        <p className="explain">To restore, open the original page with autosave on. You can also copy individual fields below.</p>}
      {opened.fields.map((text,i)=><div className="value" key={i}><div><b>Field {i+1}</b>
        <button className="link" onClick={async()=>{try{await navigator.clipboard.writeText(text);tell({text:'Field copied.'})}catch{tell({text:'Select the text to copy it manually.',alert:true})}}}><Copy size={14}/>Copy</button></div>
        <pre dir="auto">{text}</pre></div>)}
      <button className="danger" onClick={()=>discard(selected)}><Trash2/> Delete draft</button>
    </div>:<div className="empty">Draft expired or deleted.</div>)}
    {view==='Settings'&&<div className="inner-view">
      <h2>Keep saved fields for</h2>
      <div className="segments">{([1,7,30] as const).map(days=><button key={days} aria-pressed={days===state.days} disabled={busy} onClick={()=>retention(days)}>{days} day{days>1?'s':''}</button>)}</div>
      <p>Each field expires after its last edit.</p>
      <h2>Sites with autosave</h2>
      {state.sites.length?state.sites.map(o=><div className="permission" key={o}><Globe2 size={16}/><b title={o}>{host(o)}</b><button className="link" onClick={()=>run({op:'disable',origin:o})} disabled={busy}>Turn off</button></div>):<p>Enable autosave from a website to add it here.</p>}
      <button className="privacy" onClick={()=>go('Privacy')}><ShieldCheck size={18}/> Privacy &amp; supported fields <ChevronRight size={16}/></button>
      <button className="danger" disabled={!state.drafts.length||busy} onClick={()=>ask({title:'Delete all drafts?',note:'This permanently removes all saved fields across every site. Autosave settings will stay the same.',button:'Delete all drafts',command:{op:'clear'}})}><Trash2/> Delete all drafts</button>
      <p className="smallprint">LKNZMZD FormKeeper · v1.0.0</p>
    </div>}
    {view==='Privacy'&&<div className="inner-view privacy-page">
      <div className="privacy-line"><HardDrive/><h2>On this device</h2></div>
      <p>The extension saves drafts in this browser profile for up to {state.days} day{state.days===1?'':'s'}. No server, sync or analytics. Anyone who can use this profile can open them.</p>
      <div className="privacy-line"><Check/><h2>What gets saved</h2></div>
      <p>Edits to recognized text fields, text areas and simple dropdowns on enabled sites. Try titles, descriptions, comments and categories. Each page keeps one draft.</p>
      <div className="privacy-line"><LockKeyhole/><h2>What gets skipped</h2></div>
      <p>Passwords, payment and sign-in fields, hidden inputs, contact fields and other sensitive patterns are filtered. A site can mislabel a field. Keep secrets out of ordinary text boxes.</p>
      <div className="privacy-line"><RotateCcw/><h2>When you restore</h2></div>
      <p>Only empty matching fields on the original page are filled. The site can read restored values. Check the site and account first. FormKeeper never submits a form.</p>
    </div>}
    </>}
    </div>
    {view==='Home'&&<footer><ShieldCheck size={15}/> Stored on this device <button onClick={()=>go('Privacy')}>Privacy <ChevronRight size={13}/></button></footer>}
    {modal&&<dialog ref={dialog} onCancel={()=>ask(undefined)}>
      <h2>{modal.title}</h2><p>{modal.note}</p>
      <div><button autoFocus onClick={()=>ask(undefined)}>Cancel</button><button className="confirm" onClick={()=>{ask(undefined);void run(modal.command)}}>{modal.button}</button></div>
    </dialog>}
  </section>
}
