export type Kind = 'text' | 'textarea' | 'select'
export type Key = {form:string, field:string, kind:Kind}
export type Change = Key & {value:string|null}
export type Field = Key & {value:string, updated:number}
export type Period = 1 | 7 | 30
export type Settings = {sites:string[], days:Period, companion?:string}
export type Info = {id:string, origin:string, count:number, updated:number, revision:string}
export type Preview = {value:string, kind:Kind, expires:number}
export type Selection = {revision:string, indexes:number[]}
export type State = Settings & {drafts:Info[], current?:string, origin?:string, restricted:boolean, linking?:boolean}
export type Command =
  | {op:'status' | 'clear'}
  | {op:'enable' | 'disable' | 'link' | 'unlink', origin:string}
  | {op:'period', days:Period}
  | {op:'read', id:string}
  | {op:'delete', id:string, revision:string}
  | {op:'removeFields', id:string, selection:Selection}
  | {op:'removeSite', origin:string, revisions:string[]}
  | {op:'restore', id:string, selection:Selection}
export type Result = {state:State, preview?:Preview[], restored?:number}
export type Action = (request:Command)=>Promise<Result>
export type Patch = {op:'edit', url:string, changes:Change[]} | {op:'forget',url:string,form:string}
export const DAY = 86_400_000
export const LIMIT = 32_000
export const SITE_LIMIT = 100
export const FIELD_LIMIT = 48
export const host = (origin:string)=>new URL(origin).host
export const matchPattern = (origin:string)=>{
  const u = new URL(origin)
  return u.protocol+'//'+u.hostname+'/*'
}
export function supported(url:string):boolean{
  try {
    const u = new URL(url)
    return !u.username && !u.password && !u.hostname.includes(':') &&
      (u.protocol==='https:' || (u.protocol==='http:' && ['localhost','127.0.0.1'].includes(u.hostname))) &&
      !['chromewebstore.google.com','chrome.google.com'].includes(u.hostname)
  } catch {return false}
}
export const countLabel = (n:number) => n+' field'+(n===1?'':'s')
export function age(when:number, now=Date.now()){
  const m=Math.max(0,Math.floor((now-when)/60000))
  if(m<1) return 'Just now'
  if(m<60) return m+' min ago'
  if(m<1440) return Math.floor(m/60)+' hr ago'
  const d=Math.floor(m/1440)
  return d+' day'+(d===1?'':'s')+' ago'
}
export function merge(fields:Field[], changes:Change[], now:number):Field[]{
  const next=fields.slice()
  for (const change of changes){
    const i=next.findIndex(f=>f.field===change.field && f.form===change.form)
    if(i!==-1)next.splice(i,1)
    if(change.value!==null) next.push({...change,value:change.value,updated:now})
  }
  // Keep the newest changes within a fixed storage budget per page.
  let left=192_000, index=next.length
  while(index>0 && next.length-index<FIELD_LIMIT) {
    const f=next[index-1]
    left-=f.value.length+f.field.length+f.form.length
    if(left<0)break
    index--
  }
  return next.slice(index)
}
