import {listenForDashboard} from './companion'
import { fill, listen } from './fields'
import type { Field } from './model'

type Bridge = {start:()=>void}
const scope = globalThis as typeof globalThis & {__formKeeper?:Bridge}
if(window===window.top && !chrome.extension.inIncognitoContext) {
  if(scope.__formKeeper)scope.__formKeeper.start()
  else {
    let stop:(()=>void)|undefined
    let generation=0
    function pause() { generation++; stop?.(); stop=undefined }
    async function start(){
      const token=++generation
      try{
        const reply=await chrome.runtime.sendMessage({op:'hello'})
        if(token!==generation)return
        if(reply?.companion){
          stop??=listenForDashboard()
          return
        }
        if(!reply?.allowed){pause();return}
        stop??=listen(p=>{try{void chrome.runtime.sendMessage(p).then(r=>{if(r?.disabled)pause()}).catch(pause)}catch{pause()}})
      }catch{pause()}
    }
    scope.__formKeeper={start}
    chrome.runtime.onMessage.addListener((message:{op:string,origin?:string,url?:string,fields?:Field[]},sender,respond)=>{
      if(sender.id!==chrome.runtime.id || sender.tab)return
      if(message.op==='pause'&&location.origin===message.origin){pause();respond(true)}
      if(message.op==='fill'&&message.url===location.href&&message.fields)respond(document.body?.hasAttribute('data-formkeeper-demo')?0:fill(message.url,message.fields))
    })
    window.addEventListener('pageshow',e=>{if(e.persisted)void start()})
    void start()
  }
}
