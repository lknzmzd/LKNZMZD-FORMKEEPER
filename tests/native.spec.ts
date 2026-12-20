import {test,expect,chromium} from '@playwright/test'
import {cpSync,readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fixture} from './harness'
import type {Command} from '../src/model'

// CI smoke test in full Chromium. Use an isolated copy with access granted
// only to the fixture host, so the native permission dialog doesn't need UI automation.
test('native MV3 content registration, persistence and restore',async()=>{
  test.skip(process.env.NATIVE_MV3!=='1','Requires a full Chromium build with extension support')
  const temp=mkdtempSync(join(tmpdir(),'formkeeper-native-'))
  const extension=join(temp,'extension')
  cpSync('dist',extension,{recursive:true})
  const manifest=join(extension,'manifest.json')
  const testManifest=JSON.parse(readFileSync(manifest,'utf8'))
  testManifest.host_permissions=['https://studio.example/*']
  writeFileSync(manifest,JSON.stringify(testManifest))
  const context=await chromium.launchPersistentContext(join(temp,'profile'),{
    channel:'chromium',headless:true,executablePath:process.env.CHROMIUM_PATH,
    ignoreDefaultArgs:['--disable-extensions'],
    args:['--disable-extensions-except='+extension,'--load-extension='+extension]
  })
  try{
    await context.route('https://studio.example/**',r=>r.fulfill({contentType:'text/html',body:fixture}))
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
  }finally{
    await context.close()
    rmSync(temp,{force:true,recursive:true})
  }
})
