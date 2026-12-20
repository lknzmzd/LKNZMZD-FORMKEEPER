import {createRoot} from 'react-dom/client'
import {Popup} from './Popup'
import {matchPattern,type Action} from './model'

const tab=chrome.tabs.query({currentWindow:true,active:true}).then(t=>t[0]?.id)
const action:Action=async command=>{
  // The host permission request must run directly in the button gesture.
  if(command.op==='enable'&&!await chrome.permissions.request({origins:[matchPattern(command.origin)]})){
    throw Error('Site access was declined. Autosave is off.')
  }
  const result=await chrome.runtime.sendMessage({command,tabId:await tab})
  if(result?.error)throw Error(result.error)
  if(!result?.state)throw Error('Reopen FormKeeper to try again.')
  return result
}
createRoot(document.getElementById('root')!).render(<Popup action={action}/>)
