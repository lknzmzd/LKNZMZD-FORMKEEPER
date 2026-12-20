import {createRoot} from 'react-dom/client'
import {Popup} from './Popup'
import {matchPattern,type Action} from './model'

const dashboard=location.hash==='#dashboard'
if(dashboard){
  document.body.classList.add('dashboard')
  document.title='Private dashboard · FormKeeper'
}
const tab=dashboard?undefined:chrome.tabs.query({currentWindow:true,active:true}).then(t=>t[0]?.id)
const action:Action=async command=>{
  // The host permission request must run directly in the button gesture.
  if((command.op==='enable'||command.op==='link')&&!await chrome.permissions.request({origins:[matchPattern(command.origin)]})){
    throw Error(command.op==='link'?'Site access was declined. Website disconnected.':'Site access was declined. Autosave is off.')
  }
  const result=await chrome.runtime.sendMessage({command,tabId:await tab})
  if(result?.error)throw Error(result.error)
  if(!result?.state)throw Error('Reopen FormKeeper to try again.')
  return result
}
createRoot(document.getElementById('root')!).render(<Popup action={action} dashboard={dashboard}/>)
