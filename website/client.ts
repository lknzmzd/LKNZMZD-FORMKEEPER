const byId=(id:string)=>document.getElementById(id)!
const menu=byId('menu')
function showMenu(open:boolean){
  menu.setAttribute('aria-expanded',String(open))
  byId('nav').classList.toggle('visible',open)
}
menu.addEventListener('click',()=>showMenu(menu.getAttribute('aria-expanded')!=='true'))
byId('nav').addEventListener('click',()=>showMenu(false))
document.addEventListener('keydown',e=>{if(e.key==='Escape')showMenu(false)})

const connect=byId('fk-connect') as HTMLButtonElement|null
if(connect){
  const dialog=byId('connect') as HTMLDialogElement
  const label=connect.querySelector('span')!
  const status=byId('status')
  const anchor='#connect-formkeeper'
  byId('site-host').textContent=location.host
  function instructions(){
    if(location.hash!==anchor)history.replaceState(null,'',anchor)
    if(!dialog.open)dialog.showModal()
  }
  dialog.addEventListener('close',()=>{
    if(location.hash===anchor)history.replaceState(null,'',location.pathname+location.search)
  })
  byId('close').addEventListener('click',()=>dialog.close())
  if(location.hash===anchor)instructions()
  let timeout:number|undefined
  function connected(linked:boolean){
    clearTimeout(timeout)
    connect!.disabled=false
    label.textContent=linked?'Open dashboard':'Connect FormKeeper'
    status.textContent=linked?'Website linked. Drafts stay in Chrome.':'Saved on this device. No account needed.'
    if(linked)dialog.close()
  }
  // The isolated extension listener cancels a real click before the page
  // sees it. These events update the interface only and carry no drafts.
  connect.addEventListener('click',event=>{
    // Ignore scripted clicks in both the page and the extension. Otherwise a
    // script could bring up setup over a working, linked dashboard button.
    if(!event.isTrusted)return
    if(!event.defaultPrevented){instructions();return}
    connect.disabled=true
    label.textContent='Opening…'
    timeout=window.setTimeout(()=>{connected(false);instructions()},5000)
  })
  document.addEventListener('formkeeper:linked',()=>connected(true))
  document.addEventListener('formkeeper:opened',()=>{
    connected(true)
    status.textContent='Dashboard opened in a private extension tab.'
  })
  document.addEventListener('formkeeper:unavailable',()=>{connected(false);instructions()})
  document.addEventListener('formkeeper:disconnected',()=>connected(false))

  const scene=document.querySelector('.scene')!
  const restore=byId('try-restore') as HTMLButtonElement
  let timer:number|undefined
  function reset(){
    clearTimeout(timer)
    scene.classList.add('empty')
    byId('save-title').textContent='Draft available'
    byId('save-sub').textContent='2 fields · Saved locally'
    restore.disabled=false
    restore.querySelector('span')!.textContent='Restore'
  }
  byId('refresh').addEventListener('click',reset)
  restore.addEventListener('click',()=>{
    reset()
    restore.disabled=true
    timer=window.setTimeout(()=>{
      scene.classList.remove('empty')
      byId('save-title').textContent='Draft restored'
      byId('save-sub').textContent='2 fields · Just now'
      restore.querySelector('span')!.textContent='Replay'
      restore.disabled=false
    },420)
  })
}
