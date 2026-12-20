import {supported} from './model'

// Only the website's landing page can request a private dashboard tab.
export function landing(url:string){
  return supported(url) && new URL(url).pathname==='/'
}
export function linking(url:string){
  return landing(url) && new URL(url).hash==='#connect-formkeeper'
}

// This function is also used directly by chrome.scripting.executeScript.
// Keep it self-contained and return a boolean, never page data.
export function hasConnector(){
  return document.querySelector('meta[name="formkeeper-website"]')?.getAttribute('content')==='1'
    && !!document.querySelector('button#fk-connect')
}

export function listenForDashboard(){
  const controller=new AbortController()
  let busy=false
  const signal=(state:string)=>document.dispatchEvent(new Event('formkeeper:'+state))
  window.addEventListener('click',async event=>{
    if(!event.isTrusted||event.button!==0||!landing(location.href)||!hasConnector())return
    const target=event.target
    if(!(target instanceof Element)||!target.closest('button#fk-connect'))return
    event.preventDefault()
    if(busy)return
    busy=true
    try{
      const response=await chrome.runtime.sendMessage({op:'dashboard'})
      signal(response?.opened?'opened':'unavailable')
    }catch{signal('unavailable')}
    finally{busy=false}
  },{capture:true,signal:controller.signal})
  if(document.readyState==='complete'&&hasConnector())signal('linked')
  else window.addEventListener('load',()=>{if(hasConnector())signal('linked')},{once:true,signal:controller.signal})
  return ()=>{
    controller.abort()
    signal('disconnected')
  }
}
