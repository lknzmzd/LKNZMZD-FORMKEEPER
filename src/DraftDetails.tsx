import {useState} from 'react'
import {Copy, RotateCcw, Trash2} from 'lucide-react'
import {countLabel,host,type Info,type Preview,type Selection} from './model'
import {timeLeft} from './selection'

type Props={
  draft:Info, fields:Preview[], canRestore:boolean, busy:boolean, now:number,
  restore:(selection:Selection)=>void, forget:(selection:Selection)=>void,
  discard:()=>void, removeSite?:()=>void, siteCount:number,
  notify:(text:string,alert?:boolean)=>void
}

export function DraftDetails({draft,fields,canRestore,busy,now,restore,forget,discard,removeSite,siteCount,notify}:Props) {
  const [indexes,select]=useState(()=>fields.map((_,i)=>i))
  const all=indexes.length===fields.length
  const selection={revision:draft.revision,indexes}
  const disabled=busy||!indexes.length
  const kinds={text:'Text',textarea:'Long text',select:'Dropdown'}
  async function copy(value:string){
    try{
      await navigator.clipboard.writeText(value)
      notify('Field copied.')
    }catch{notify('Select the text to copy it manually.',true)}
  }
  return <div className="inner-view details">
    <h2 className="detail-title">{host(draft.origin)}</h2>
    <p>{countLabel(fields.length)} · {new Date(draft.updated).toLocaleString()}</p>
    {canRestore?<p>Choose what to restore. Only empty matching fields will be filled.</p>:
      <p>To restore, open the original page with autosave on. You can still copy or delete saved fields.</p>}
    <div className="field-actions">
      <div className="selection-bar">
        <b>{indexes.length} of {fields.length} selected</b>
        <button className="link" disabled={busy} onClick={()=>select(all?[]:fields.map((_,i)=>i))}>{all?'Clear selection':'Select all'}</button>
      </div>
      <div className="selection-buttons">
        {canRestore&&<button className="solid" disabled={disabled} onClick={()=>restore(selection)}><RotateCcw size={15}/> Restore selected</button>}
        <button className="danger" disabled={disabled} onClick={()=>forget(selection)}><Trash2/> Delete selected</button>
      </div>
    </div>
    {fields.map(({value,expires,kind},i)=><div className="value" key={i}>
      <div>
        <label><input type="checkbox" checked={indexes.includes(i)} disabled={busy}
          aria-label={'Select field '+(i+1)} onChange={e=>select(e.target.checked?[...indexes,i]:indexes.filter(n=>n!==i))}/>
          <b>{kinds[kind]} {i+1}</b></label>
        <time title={new Date(expires).toLocaleString()} dateTime={new Date(expires).toISOString()}>{timeLeft(expires,now)}</time>
        <button className="link" aria-label={'Copy field '+(i+1)} onClick={()=>copy(value)}><Copy size={14}/>Copy</button>
      </div>
      <pre dir="auto">{value}</pre>
    </div>)}
    <div className="delete-options">
      <button className="danger" disabled={busy} onClick={discard}><Trash2/> Delete draft</button>
      {removeSite&&<button className="link" disabled={busy} onClick={removeSite}>Delete all {siteCount} drafts for this site</button>}
    </div>
  </div>
}
