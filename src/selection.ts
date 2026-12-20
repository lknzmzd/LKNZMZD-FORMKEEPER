import {DAY, FIELD_LIMIT, type Field, type Preview, type Selection} from './model'

// A preview refers to a particular encrypted revision. New edits, field
// expiry and deletions can all reorder a draft while the popup is open.
export const changedMessage = 'This draft changed. Reopen it to review the latest fields.'
export function selectedFields(fields:Field[], revision:string, selection:Selection):Field[] {
  if(!selection || revision!==selection.revision || !Array.isArray(selection.indexes) ||
     !selection.indexes.length || selection.indexes.length>FIELD_LIMIT ||
     new Set(selection.indexes).size!==selection.indexes.length ||
     selection.indexes.some(i=>!Number.isInteger(i)||i<0||i>=fields.length))throw Error(changedMessage)
  const chosen=new Set(selection.indexes)
  return fields.filter((_,i)=>chosen.has(i))
}

export function preview(fields:Field[], days:number):Preview[] {
  return fields.map(({kind,value,updated})=>({kind,value,expires:updated+days*DAY}))
}
export function timeLeft(expires:number, now:number) {
  const remaining=expires-now
  if(remaining<=0)return 'Expired'
  if(remaining<60_000)return 'Expires in <1m'
  if(remaining<3_600_000)return 'Expires in '+Math.floor(remaining/60_000)+'m'
  if(remaining<DAY)return 'Expires in '+Math.floor(remaining/3_600_000)+'h'
  return 'Expires in '+Math.floor(remaining/DAY)+'d'
}
