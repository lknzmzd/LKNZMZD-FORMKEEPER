import {test,expect,chromium} from '@playwright/test'
import {cpSync,readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fixture} from './harness'
import {siteOrigin,serveWebsite} from './site-fixture'
import type {Command} from '../src/model'

// CI smoke test in full Chromium. Use an isolated copy with access granted
// only to the fixture hosts, so the native permission dialog doesn't need UI automation.
test('native MV3 content registration, persistence and restore',async()=>{
  test.skip(process.env.NATIVE_MV3!=='1','Requires a full Chromium build with extension support')
  const temp=mkdtempSync(join(tmpdir(),'formkeeper-native-'))
  const extension=join(temp,'extension')
  cpSync('dist',extension,{recursive:true})
  const manifest=join(extension,'manifest.json')
  const testManifest=JSON.parse(readFileSync(manifest,'utf8'))
  testManifest.host_permissions=['https://studio.example/*',siteOrigin+'/*']
  writeFileSync(manifest,JSON.stringify(testManifest))
  const context=await chromium.launchPersistentContext(join(temp,'profile'),{
    channel:'chromium',headless:true,executablePath:process.env.CHROMIUM_PATH,
    ignoreDefaultArgs:['--disable-extensions'],
    args:['--disable-extensions-except='+extension,'--load-extension='+extension]
  })
  try{
    await context.route('https://studio.example/**',r=>r.fulfill({contentType:'text/html',body:fixture}))
    await context.route(siteOrigin+'/**',serveWebsite)
    const worker=context.serviceWorkers()[0]||await context.waitForEvent('serviceworker',{timeout:10000})
    const id=new URL(worker.url()).hostname
    const site=context.pages()[0]
    await site.goto('https://studio.example/brief')
    const ui=await context.newPage()
    await ui.goto('chrome-extension://'+id+'/popup.html')
    const tabId=await ui.evaluate(async()=>(await chrome.tabs.query({url:'https://studio.example/*'}))[0].id!)
    const command=(command:Command)=>ui.evaluate(q=>chrome.runtime.sendMessage(q),{command,tabId})
    await site.bringToFront()
    const result=await command({op:'enable',origin:'https://studio.example'})
    expect(result.state.sites).toContain('https://studio.example')
    // Reload to also exercise the persistently registered content script.
    await site.reload()
    await site.waitForTimeout(600)
    await site.locator('#title').fill('Leave this blank')
    await site.locator('#notes').fill('Browser test draft')
    await site.locator('input[type=password]').fill('Skipped')
    await site.locator('#blur').click()
    await expect.poll(async()=>(await command({op:'status'})).state.drafts[0]?.count).toBe(2)
    await site.reload()
    await expect(site.locator('#notes')).toHaveValue('')
    const draftId=result.state.current
    const saved=await command({op:'read',id:draftId})
    const selection={revision:saved.state.drafts[0].revision,indexes:[1]}
    expect(saved.preview.map((f:{value:string})=>f.value)).toEqual(['Leave this blank','Browser test draft'])
    expect((await command({op:'restore',id:draftId,selection})).restored).toBe(1)
    await expect(site.locator('#title')).toHaveValue('')
    await expect(site.locator('#notes')).toHaveValue('Browser test draft')
    await expect(site.locator('input[type=password]')).toHaveValue('')
    const deleted=await command({op:'removeFields',id:draftId,selection})
    expect(deleted.state.drafts[0].count).toBe(1)
    expect(deleted.preview[0].value).toBe('Leave this blank')
    await site.reload()
    const stale=await command({op:'restore',id:draftId,selection})
    expect(stale.error).toContain('draft changed')
    await expect(site.locator('#notes')).toHaveValue('')

    // The website can open the extension's own dashboard but cannot read it.
    await site.goto(siteOrigin)
    await site.locator('#fk-connect').click()
    await expect(site.getByRole('dialog')).toBeVisible()
    const linked=await command({op:'link',origin:siteOrigin})
    expect(linked.error).toBeUndefined()
    expect(linked.state.companion).toBe(siteOrigin)
    expect(linked.state.sites).toEqual(['https://studio.example'])
    await expect(site.locator('#fk-connect')).toContainText('Open dashboard')
    await site.reload()
    await expect(site.locator('#fk-connect')).toContainText('Open dashboard')
    await site.locator('#fk-connect').evaluate(el=>(el as HTMLButtonElement).click())
    await expect(site.getByRole('dialog')).not.toBeVisible()
    expect(context.pages()).toHaveLength(2)
    await site.locator('#fk-connect').click()
    await expect(site.locator('#status')).toContainText('Dashboard opened')
    await expect.poll(()=>context.pages().length).toBe(3)
    const manager=context.pages().find(p=>p!==site&&p!==ui)!
    await expect(manager).toHaveURL('chrome-extension://'+id+'/popup.html#dashboard')
    await expect(manager.getByRole('heading',{name:'Private dashboard'})).toBeVisible()
    await manager.locator('.row').click()
    await expect(manager.locator('pre')).toHaveText('Leave this blank')
    expect(await site.content()).not.toContain('Leave this blank')
    await manager.getByRole('button',{name:'Close panel'}).click()
    await manager.getByRole('button',{name:'Settings'}).click()
    await manager.getByRole('button',{name:'Disconnect',exact:true}).click()
    await expect(site.locator('#fk-connect')).toContainText('Connect FormKeeper')
    await site.bringToFront()
    await site.locator('#fk-connect').click()
    await expect(site.getByRole('dialog')).toBeVisible()
  }finally{
    await context.close()
    rmSync(temp,{force:true,recursive:true})
  }
})
