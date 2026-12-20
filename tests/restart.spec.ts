import {test, expect, chromium} from '@playwright/test'
import {mkdtempSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {harness} from './harness'

test('saved text and the non-exportable key survive a new browser process',async()=>{
  const profile=mkdtempSync(join(tmpdir(),'formkeeper-restart-'))
  const start=()=>chromium.launchPersistentContext(profile,{
    executablePath:process.env.CHROMIUM_PATH,
    headless:true
  })
  let context=await start()
  try{
    const first=await harness(context)
    await first.enable()
    await first.web.locator('#notes').fill('Reopen the draft in a fresh process')
    await first.web.locator('#blur').click()
    await first.popup.reload()
    await expect(first.popup.getByText('1 field saved')).toBeVisible()
    await context.close()

    context=await start()
    const second=await harness(context)
    // The test double for site permissions starts empty in each new process.
    await second.enable()
    await expect(second.web.locator('#notes')).toHaveValue('')
    await second.popup.getByRole('button',{name:'Restore draft'}).click()
    await expect(second.web.locator('#notes')).toHaveValue('Reopen the draft in a fresh process')
  }finally{
    await context.close()
    rmSync(profile,{force:true,recursive:true})
  }
})
