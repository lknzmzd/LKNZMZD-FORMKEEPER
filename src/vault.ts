import { DAY, SITE_LIMIT, FIELD_LIMIT, merge } from './model'
import type { Change, Field, Info, Patch, Settings, Selection } from './model'
import { safeValue } from './policy'
import { changedMessage, selectedFields } from './selection'

const encode=(value:string)=>new TextEncoder().encode(value)
const hex=(bytes:Uint8Array)=>Array.from(bytes,n=>n.toString(16).padStart(2,'0')).join('')
export async function pageId(url:string){
  const digest=await crypto.subtle.digest('SHA-256',encode(url))
  return hex(new Uint8Array(digest))
}
// Each write already gets a fresh IV. Use it as an opaque revision token,
// including for drafts written by 1.0, without a schema migration.
type Sealed = Omit<Info,'revision'> & {iv:Uint8Array<ArrayBuffer>,cipher:ArrayBuffer, oldest:number}
function info({id,origin,count,updated,iv}:Sealed):Info{return {id,origin,count,updated,revision:hex(iv)}}
function openDatabase(){
  return new Promise<IDBDatabase>((resolve,reject)=>{
    const req=indexedDB.open('formkeeper-local',1)
    req.onupgradeneeded=()=>{
      req.result.createObjectStore('prefs')
      req.result.createObjectStore('drafts',{keyPath:'id'})
    }
    req.onerror=()=>reject(req.error)
    req.onsuccess=()=>resolve(req.result)
  })
}
async function request<T>(store:'prefs'|'drafts',write:boolean,op:(s:IDBObjectStore)=>IDBRequest):Promise<T>{
  const db=await database
  return new Promise((resolve,reject)=>{
    const tx=db.transaction(store,write?'readwrite':'readonly')
    const req=op(tx.objectStore(store))
    tx.oncomplete=()=>resolve(req.result as T)
    tx.onabort=()=>reject(tx.error)
  })
}
const database=openDatabase()
export async function settings():Promise<Settings>{
  return (await request<Settings>('prefs',false,s=>s.get('settings'))) || {sites:[], days:7}
}
export const configure=(options:Settings)=> request<void>('prefs',true,s=>s.put(options,'settings'))
let key:CryptoKey|undefined
async function localKey(){
  key??=await request<CryptoKey>('prefs',false,s=>s.get('key'))
  if(!key){
    const generated=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt'])
    await request('prefs',true,s=>s.put(generated,'key'))
    key=generated
  }
  return key
}
async function decrypt(draft:Sealed):Promise<Field[]>{
  const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:draft.iv,additionalData:encode(draft.id)},await localKey(),draft.cipher)
  return JSON.parse(new TextDecoder().decode(plain))
}
function remove(id:string){return request<void>('drafts',true,s=>s.delete(id))}
export async function clear(){
  const db=await database
  await new Promise<void>((resolve,reject)=>{
    const tx=db.transaction(['drafts','prefs'],'readwrite')
    tx.objectStore('drafts').clear()
    tx.objectStore('prefs').delete('key')
    tx.oncomplete=()=>resolve()
    tx.onabort=()=>reject(tx.error)
  })
  key=undefined
}
async function store(id:string,origin:string,fields:Field[]){
  if(!fields.length){await remove(id);return}
  const iv=crypto.getRandomValues(new Uint8Array(12))
  const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:encode(id)},await localKey(),encode(JSON.stringify(fields)))
  const times=fields.map(f=>f.updated)
  const draft:Sealed={id,origin,count:fields.length,oldest:Math.min(...times),updated:Math.max(...times),cipher,iv}
  await request('drafts',true,s=>s.put(draft))
  return draft
}
const getRow=(id:string)=>request<Sealed|undefined>('drafts',false,s=>s.get(id))
async function prune(draft:Sealed,days:number){
  const cutoff=Date.now()-days*DAY
  const fields=(await decrypt(draft)).filter(f=>f.updated>cutoff && safeValue(f.value))
  const row=fields.length===draft.count?draft:await store(draft.id,draft.origin,fields)
  return {row,fields}
}
export async function read(id:string,days:number,selection?:Selection){
  const draft=await getRow(id)
  if(!draft){
    if(selection!==undefined)throw Error(changedMessage)
    return []
  }
  const {row,fields}=await prune(draft,days)
  if(selection===undefined)return fields
  if(!row)throw Error(changedMessage)
  return selectedFields(fields,hex(row.iv),selection)
}
export async function removeFields(id:string,days:number,selection:Selection){
  const draft=await getRow(id)
  if(!draft)throw Error(changedMessage)
  const {row,fields}=await prune(draft,days)
  if(!row)throw Error(changedMessage)
  const chosen=new Set(selectedFields(fields,hex(row.iv),selection))
  const remaining=fields.filter(f=>!chosen.has(f))
  await store(id,row.origin,remaining)
  return remaining
}
export async function deleteDraft(id:string,revision:string){
  const row=await getRow(id)
  if(!row||hex(row.iv)!==revision)throw Error(changedMessage)
  await remove(id)
}
export async function removeSite(origin:string,revisions:string[],days:number) {
  const targets=(await list(days)).filter(d=>d.origin===origin)
  const expected=new Set(revisions)
  if(!targets.length||targets.length!==expected.size||targets.some(t=>!expected.has(t.revision)))throw Error(changedMessage)
  const db=await database
  await new Promise<void>((resolve,reject)=>{
    const tx=db.transaction('drafts','readwrite')
    for(const target of targets)tx.objectStore('drafts').delete(target.id)
    tx.oncomplete=()=>resolve()
    tx.onabort=()=>reject(tx.error)
  })
}
export async function list(days:number){
  const rows=await request<Sealed[]>('drafts',false,s=>s.getAll())
  const result:Info[]=[]
  for(const row of rows){
    const fresh=row.oldest<=Date.now()-days*DAY?(await prune(row,days)).row:row
    if(fresh)result.push(info(fresh))
  }
  result.sort((a,b)=>b.updated-a.updated)
  for(const old of result.slice(SITE_LIMIT))await remove(old.id)
  return result.slice(0,SITE_LIMIT)
}
function validate(change:Change):Change[]{
  if(!change||typeof change.form!=='string'||change.form.length>1024||
    typeof change.field!=='string'||change.field.length>512||!['text','textarea','select'].includes(change.kind))return []
  const {kind,form,field,value}=change
  return [{kind,form,field,value:safeValue(value)?value:null}]
}
// The worker serializes all operations, including pruning, so one tab's patch
// cannot overwrite a concurrent edit to a different field.
export async function apply(p:Patch,days:number) {
  const id=await pageId(p.url)
  const fields=await read(id,days)
  const next=p.op==='forget'?fields.filter(f=>f.form!==p.form):
    merge(fields,p.changes.slice(0,FIELD_LIMIT).flatMap(validate),Date.now())
  if(!fields.length&&!next.length)return
  await store(id,new URL(p.url).origin,next)
  if(!fields.length)await list(days)
}
