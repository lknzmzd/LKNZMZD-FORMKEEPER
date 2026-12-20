import { DAY, SITE_LIMIT, merge } from './model'
import type { Change, Field, Info, Patch, Settings } from './model'
import { safeValue } from './policy'

const encode=(value:string)=>new TextEncoder().encode(value)
export async function pageId(url:string){
  const digest=await crypto.subtle.digest('SHA-256',encode(url))
  return Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('')
}
type Sealed = Info & {iv:Uint8Array<ArrayBuffer>,cipher:ArrayBuffer, oldest:number}
function info({id,origin,count,updated}:Info):Info{return {id,origin,count,updated}}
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
    key=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt'])
    await request('prefs',true,s=>s.put(key,'key'))
  }
  return key
}
async function decrypt(draft:Sealed):Promise<Field[]>{
  const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:draft.iv,additionalData:encode(draft.id)},await localKey(),draft.cipher)
  return JSON.parse(new TextDecoder().decode(plain))
}
export function remove(id:string){return request<void>('drafts',true,s=>s.delete(id))}
export async function clear(){
  await request('drafts',true,s=>s.clear())
  await request('prefs',true,s=>s.delete('key'))
  key=undefined
}
async function store(id:string,origin:string,fields:Field[]){
  if(!fields.length){await remove(id);return}
  const iv=crypto.getRandomValues(new Uint8Array(12))
  const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:encode(id)},await localKey(),encode(JSON.stringify(fields)))
  const times=fields.map(f=>f.updated)
  const draft:Sealed={id,origin,count:fields.length,oldest:Math.min(...times),updated:Math.max(...times),cipher,iv}
  await request('drafts',true,s=>s.put(draft))
}
const current=(f:Field,days:number)=> f.updated>Date.now()-days*DAY && safeValue(f.value)
export async function read(id:string,days:number):Promise<Field[]>{
  const draft=await request<Sealed|undefined>('drafts',false,s=>s.get(id))
  if(!draft)return []
  const fields=(await decrypt(draft)).filter(f=>current(f,days))
  if(fields.length!==draft.count)await store(draft.id,draft.origin,fields)
  return fields
}
export async function list(days:number){
  const rows=await request<Sealed[]>('drafts',false,s=>s.getAll())
  const result:Info[]=[]
  for(const row of rows){
    if(row.oldest<=Date.now()-days*DAY){
      const fields=await read(row.id,days)
      if(!fields.length)continue
      row.count=fields.length
      row.updated=Math.max(...fields.map(f=>f.updated))
    }
    result.push(info(row))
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
    merge(fields,p.changes.slice(0,48).flatMap(validate),Date.now())
  if(!fields.length&&!next.length)return
  await store(id,new URL(p.url).origin,next)
  if(!fields.length)await list(days)
}
