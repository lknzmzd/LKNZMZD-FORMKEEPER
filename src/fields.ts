import {blockedContext,blockedPage,eligibleLabel,safeValue} from './policy'
import type {Change, Field, Key, Kind, Patch} from './model'

type Control = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
const control=(x:unknown):x is Control=> x instanceof HTMLInputElement || x instanceof HTMLTextAreaElement || x instanceof HTMLSelectElement
const attr=(e:Element,k:string)=> e.getAttribute(k) || ''
const identity=(e:Element)=>[attr(e,'id'),attr(e,'name')]
const title=(e:Element)=>[...identity(e),attr(e,'aria-label'),attr(e,'title')].join(' ')
function formId(form:HTMLFormElement|null) {
  if(!form)return 'loose'
  const ids = identity(form)
  const key = ids.some(Boolean) ? ids : [Array.from(document.forms).indexOf(form)]
  return JSON.stringify([key,attr(form,'method')])
}
function identify(el: Control):Key|undefined{
  const kind:Kind = el instanceof HTMLTextAreaElement?'textarea':el instanceof HTMLSelectElement?'select':'text'
  const ids=identity(el)
  if(!ids.some(Boolean))return
  const form=formId(el.form)
  const field=JSON.stringify([kind,ids])
  if(field.length>512||form.length>1024)return
  return {form,field,kind}
}
function autocompleteOk(el:Element) {
  return ['','on'].includes(attr(el,'autocomplete').trim().toLowerCase())
}
const optOut='[hidden],[inert],[aria-hidden=true i],[aria-disabled=true i],[data-formkeeper-ignore],[data-private],[data-sensitive]'
function visible(el:Control) {
  if(!el.isConnected||el.matches(':disabled,[readonly],[inert]')||
     el.closest(optOut))return false
  if(!el.getClientRects().length||el.clientWidth<4||el.clientHeight<4)return false
  for(let n:Element|null=el;n;n=n.parentElement) {
    const css=getComputedStyle(n)
    if(css.display==='none'||css.visibility!=='visible'||css.opacity==='0'||css.contentVisibility==='hidden')return false
  }
  return getComputedStyle(el).getPropertyValue('-webkit-text-security')==='none'
}
function permitted(el:Control) {
  if(el instanceof HTMLInputElement && (el.type!=='text' || !['','text'].includes(attr(el,'type').toLowerCase())))return false
  if(el instanceof HTMLSelectElement && (el.multiple||el.size>1))return false
  if(!autocompleteOk(el)||el.hasAttribute('list')||el.hasAttribute('pattern')||
      !['','text'].includes(el.inputMode)||('maxLength' in el && el.maxLength>=0 && el.maxLength<=10))return false
  if(el.form && (el.form.closest(optOut)||!autocompleteOk(el.form)||blockedContext(title(el.form)+' '+attr(el.form,'class')+' '+attr(el.form,'action'))))return false
  if(!visible(el))return false
  // Form headings can identify a sensitive workflow on a generic URL.
  if(el.form){
    for(const heading of el.form.querySelectorAll(':scope > h1, :scope > h2, :scope > h3, :scope > legend')){
      if(blockedContext(heading.textContent||''))return false
    }
  }
  const names=[title(el),attr(el,'placeholder')]
  const hints=[attr(el,'class'),attr(el,'data-testid'),attr(el,'role')]
  for(const label of el.labels || []) {
    const copy=label.cloneNode(true) as Element
    copy.querySelectorAll('input, textarea, select, script, style').forEach(x=>x.remove())
    names.push(copy.textContent||'')
  }
  for(const id of attr(el,'aria-labelledby').split(/\s+/)) {
    if(id)names.push(document.getElementById(id)?.textContent||'')
  }
  for(const id of attr(el,'aria-describedby').split(/\s+/)) {
    if(id)hints.push(document.getElementById(id)?.textContent||'')
  }
  for(let n=el.parentElement; n && n!==el.form && n!==document.body; n=n.parentElement){
    if(blockedContext(title(n)+' '+attr(n,'class')))return false
    if(n.matches('fieldset, section, [role=group], [role=dialog], [role=form]')){
      hints.push(title(n), n.querySelector(':scope > legend, :scope > h1, :scope > h2, :scope > h3')?.textContent||'')
    }
  }
  return eligibleLabel(names.join(' '),hints.join(' '))
}
function unique(key:Key):Control|undefined{
  let found:Control|undefined
  for(const el of document.querySelectorAll('input,textarea,select')){
    if(!control(el))continue
    const id=identify(el)
    if(!id||id.field!==key.field||id.form!==key.form)continue
    if(found)return
    found=el
  }
  return found
}
export function readChange(el:Element):Change|undefined {
  if(!control(el))return
  const key=identify(el)
  if(!key)return
  // Only inspect values AFTER metadata, visibility and uniqueness checks.
  if(!permitted(el)||unique(key)!==el)return
  const value=el.value
  return {...key,value:safeValue(value)?value:null}
}
export function fill(url:string, fields:Field[]):number{
  let restored=0
  for(const f of fields) {
    if(location.href!==url||blockedPage(url))break
    const el=unique(f)
    if(!el || !permitted(el)||!safeValue(f.value)||el.value!=='')continue
    if(el instanceof HTMLSelectElement && !Array.from(el.options).some(o=>!o.matches(':disabled')&&o.value===f.value))continue
    if('maxLength' in el && el.maxLength>=0 && el.maxLength<f.value.length)continue
    const proto=el instanceof HTMLSelectElement? HTMLSelectElement.prototype:
      el instanceof HTMLInputElement? HTMLInputElement.prototype:HTMLTextAreaElement.prototype
    Object.getOwnPropertyDescriptor(proto,'value')?.set?.call(el,f.value)
    el.dispatchEvent(new Event('input',{bubbles:true}))
    el.dispatchEvent(new Event('change',{bubbles:true}))
    if(el.value===f.value)restored++
  }
  return restored
}

// Keep one pending snapshot per edited control. Never scan pre-filled values.
export function listen(send:(patch:Patch)=>void) {
  const life=new AbortController()
  const opts={capture:true,signal:life.signal}
  type Pending={url:string, change:Change}
  const pending=new Map<Control,Pending>()
  const tracked=new WeakMap<Control,{key:Key,url:string}>()
  let timer:number|undefined
  let maxTimer:number|undefined
  function flush() {
    clearTimeout(timer); clearTimeout(maxTimer); maxTimer=undefined
    const batches=new Map<string,Change[]>()
    for(const [el,{url,change}] of pending){
      let current=change
      // Fail closed on a reclassified field, even when the site changed it mid-edit.
      if(blockedPage(url)||blockedPage(location.href)||!permitted(el)||unique(change)!==el)current={...change,value:null}
      const list=batches.get(url) || []
      list.push(current); batches.set(url,list)
    }
    pending.clear()
    for(const [url,changes] of batches)send({op:'edit',url,changes})
  }
  function edit(e:Event) {
    const el=e.target
    if(document.body?.hasAttribute('data-formkeeper-demo'))return
    if(!e.isTrusted || !control(el) || (e instanceof InputEvent && e.isComposing) || blockedPage(location.href))return
    let change=readChange(el)
    if(!change) {
      // Ignore sensitive controls completely. A field that was eligible earlier
      // on this page may need a final deletion if its metadata has changed.
      const prior=tracked.get(el)
      if(!prior||prior.url!==location.href)return
      change={...prior.key,value:null}
    }
    const {form,field,kind}=change
    const prior=tracked.get(el)
    // A reused DOM control must not leave a draft under its previous identity.
    if(prior && prior.url===location.href && (prior.key.form!==form || prior.key.field!==field)){
      pending.delete(el)
      send({op:'edit',url:prior.url,changes:[{...prior.key,value:null}]})
    }
    if(change.value===null)tracked.delete(el)
    else tracked.set(el,{url:location.href,key:{form,field,kind}})
    if(pending.get(el)?.url && pending.get(el)?.url!==location.href)flush()
    pending.set(el,{change,url:location.href})
    clearTimeout(timer)
    if(!change.value || e.type==='change' || pending.size>=24)flush()
    else {
      timer=window.setTimeout(flush,320)
      maxTimer??=window.setTimeout(flush,1500)
    }
  }
  function reset(e:Event) {
    if(document.body?.hasAttribute('data-formkeeper-demo'))return
    if(!e.isTrusted||!(e.target instanceof HTMLFormElement))return
    const form=formId(e.target)
    const url=location.href
    // Respect canceled resets; submissions are not proof of success.
    queueMicrotask(()=>{
      if(e.defaultPrevented||life.signal.aborted)return
      for(const [el,p] of pending)if(p.url===url&&p.change.form===form)pending.delete(el)
      send({op:'forget',form,url})
    })
  }
  document.addEventListener('input',edit,opts)
  document.addEventListener('change',edit,opts)
  window.addEventListener('submit',e=>{if(e.isTrusted)flush()},{signal:life.signal})
  window.addEventListener('reset',reset,{signal:life.signal})
  document.addEventListener('visibilitychange',()=>{if(document.hidden)flush()},opts)
  window.addEventListener('pagehide',flush,opts)
  return ()=>{life.abort();clearTimeout(timer);clearTimeout(maxTimer);pending.clear()}
}
