import {useEffect, useRef, useState} from 'react'
import {createRoot} from 'react-dom/client'
import {Check, ChevronDown, CircleHelp, Info, LockKeyhole, RefreshCw, RotateCcw, ShieldOff, X} from 'lucide-react'
import {Popup} from './Popup'
import {Logo} from './Artwork'
import {fill,readChange} from './fields'
import {merge, DAY} from './model'
import {changedMessage,preview,selectedFields} from './selection'
import type {Action,Field,State,Result} from './model'
import './demo.css'

declare const __HOSTED_DEMO__:boolean
const hosted=typeof __HOSTED_DEMO__!=='undefined'&&__HOSTED_DEMO__
const origin='https://studio.example'
const sample=['Spring collection','Brand identity','Create a fresh visual identity for the spring collection. Include a color palette, packaging concepts and a style guide for the launch.']
const examples:[string,string[],number][]=[
  [origin,sample,2],
  ['https://careers.example',['Product designer','I enjoy turning complicated workflows into simple tools.'],36],
  ['https://support.example',['Feature request','Product feedback','Please add a compact list view.','Medium'],185]
]
function demoStore(update:()=>void){
  const state:State={origin,sites:examples.map(e=>e[0]),days:7,restricted:false,current:'0',drafts:[]}
  const entries=new Map<string,Field[]>()
  let serial=0
  const list=()=>Array.from(document.querySelectorAll<HTMLTextAreaElement|HTMLInputElement|HTMLSelectElement>('#sample-form input,#sample-form select,#sample-form textarea'))
  function write(id:string,fields:Field[]){
    state.drafts=state.drafts.filter(d=>d.id!==id)
    if(!fields.length){entries.delete(id);return}
    entries.set(id,fields)
    state.drafts.push({
      id,origin:examples[Number(id)][0],count:fields.length,
      updated:Math.max(...fields.map(f=>f.updated)),revision:String(++serial)
    })
    state.drafts.sort((a,b)=>b.updated-a.updated)
  }
  function change(el:Element) {
    if(!state.sites.includes(origin))return
    const c=readChange(el)
    if(!c)return
    write('0',merge(entries.get('0')||[],[c],Date.now()))
    update()
  }
  function reset(){
    for(const el of list())el.value=''
  }
  function init(){
    const controls=list()
    examples.forEach(([,values,minutes],i)=>{
      const updated=Date.now()-minutes*60000
      const fields:Field[]=[]
      values.forEach((value,j)=>{
        if(i===0){
          controls[j].value=value
          const c=readChange(controls[j])
          if(c?.value)fields.push({...c,value:c.value,updated})
        }else fields.push({form:'example',field:String(j),kind:'text',value,updated})
      })
      write(String(i),fields)
    })
    reset()
    update()
  }
  const action:Action=async cmd=>{
    const result:Result={state}
    const id='id' in cmd?cmd.id:''
    const fields=entries.get(id)||[]
    const revision=state.drafts.find(d=>d.id===id)?.revision
    switch(cmd.op) {
      case 'period':
        state.days=cmd.days
        for(const [key,values] of entries)write(key,values.filter(f=>f.updated>Date.now()-cmd.days*DAY))
        break
      case 'enable':state.sites=[...new Set([...state.sites,cmd.origin])];break
      case 'disable':state.sites=state.sites.filter(x=>x!==cmd.origin);break
      case 'read':result.preview=preview(fields,state.days);break
      case 'delete':
        if(revision!==cmd.revision)throw Error(changedMessage)
        write(id,[])
        break
      case 'removeFields': {
        const remove=new Set(selectedFields(fields,revision||'',cmd.selection))
        const keep=fields.filter(f=>!remove.has(f))
        write(id,keep)
        result.preview=preview(keep,state.days)
        break
      }
      case 'removeSite':
        for(const d of state.drafts)if(d.origin===cmd.origin&&cmd.revisions.includes(d.revision))write(d.id,[])
        break
      case 'clear':state.drafts=[];entries.clear();break
      case 'restore':{
        const chosen=selectedFields(fields,revision||'',cmd.selection)
        result.restored=id==='0'&&state.sites.includes(origin)?fill(location.href,chosen):0
        break
      }
    }
    result.state={...state}
    return result
  }
  return {change,reset,init,action}
}
function Example(){
  const [revision,bump]=useState(0)
  const [store]=useState(()=>demoStore(()=>bump(i=>i+1)))
  const [refreshed,refresh]=useState(false)
  const box=useRef<HTMLFormElement>(null)
  useEffect(()=>{
    store.init()
    const edited=(e:Event)=>{
      if(e.isTrusted&&e.target instanceof Element)store.change(e.target)
      refresh(false)
    }
    const form=box.current!
    form.addEventListener('input',edited)
    return ()=>form.removeEventListener('input',edited)
  },[store])
  function reload(){store.reset();refresh(true);bump(i=>i+1)}
  return <div className="windows">
    <article className="browser">
      <div className="toolbar">
        <div className="dots"><span/><span/><span/></div>
        <div className="location"><LockKeyhole size={13}/>studio.example<span>/brief</span></div>
        <button aria-label="Refresh sample page" onClick={reload}><RefreshCw size={16}/></button>
      </div>
      <form ref={box} id="sample-form" onSubmit={e=>e.preventDefault()}>
        <div className="form-top">
          <div className="studio-mark"><svg viewBox="0 0 42 42" width="31" height="31" aria-hidden="true">{Array.from({length:12},(_,i)=><path key={i} d="M21 2v12" stroke="currentColor" strokeWidth="5.3" transform={'rotate('+i*30+' 21 21)'}/>)}</svg></div>
          <div><h2>Project brief</h2><p>Tell us about your next project.</p></div>
        </div>
        <div className="pair">
          <label>Project title<input name="title" placeholder="Give your project a title"/></label>
          <label>Project type<span className="dropdown"><select name="category" defaultValue="" required><option value="" disabled>Choose a type</option><option>Brand identity</option><option>Web design</option><option>Illustration</option><option>Packaging</option></select><ChevronDown size={16}/></span></label>
        </div>
        <label>Project description<textarea name="description" rows={4} placeholder="Describe the goals, scope and deliverables…"/></label>
        <label><span className="label-line">Access code <span className="excluded"><ShieldOff size={12}/> Excluded</span></span><span className="code"><LockKeyhole size={15}/><input name="accessCode" type="password" autoComplete="off" placeholder="Sample code only" maxLength={8}/></span></label>
        <div className="form-bottom"><div role="status">{refreshed?<><Check size={15}/> Form refreshed</>:<><Info size={15}/> Sample form</>}</div>
          <button type="button" className="simulate" onClick={reload}><RefreshCw size={15}/>Simulate refresh</button>
        </div>
      </form>
    </article>
    <div className="extension"><Popup action={store.action} revision={revision}/></div>
  </div>
}
function Demo(){
  const [instance,restart]=useState(0)
  const info=useRef<HTMLDialogElement>(null)
  return <>
    <header className="demo-head"><div className="wrap">
      {hosted?<a className="demo-back" aria-label="Back to FormKeeper" href="/"><Logo extended/></a>:<Logo extended/>}
      <nav><button onClick={()=>info.current?.showModal()}><CircleHelp size={16}/>How it works</button>
      <button className="reset" onClick={()=>restart(i=>i+1)}><RotateCcw size={15}/>Reset demo</button></nav>
    </div></header>
    <main className="wrap">
      <section className="intro">
        <div className="eyebrow"><span/> Interactive demo</div>
        <h1>Pick up where you left off.</h1>
        <p>Click <b>Restore draft</b> to recover the sample form. Edit it, then simulate a refresh to try again.</p>
      </section>
      <Example key={instance}/>
      <div className="footnote"><LockKeyhole size={14}/> This demo uses sample data in memory. It can’t access other tabs.</div>
    </main>
    <dialog ref={info} className="instructions">
      <div><h2>Try FormKeeper</h2><button aria-label="Close help" onClick={()=>info.current?.close()}><X size={18}/></button></div>
      <p>The sample page has just refreshed. Click <b>Restore draft</b> in the extension to bring back the saved entries.</p>
      <p>Edit the title or description, try a made-up access code and click <b>Simulate refresh</b>. Restore again to see which fields return. Existing text is left alone.</p>
      <p>Use the autosave switch to pause saving, or open a draft to choose which fields to restore, copy or delete. Reset demo brings back the original examples.</p>
      <p>Use fictional data here. This simulation resets when closed or reloaded. Install the Chrome extension for persistent drafts on sites you approve.</p>
    </dialog>
  </>
}
createRoot(document.getElementById('root')!).render(<Demo/>)
