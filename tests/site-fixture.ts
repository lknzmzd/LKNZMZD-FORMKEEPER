import {readFileSync, existsSync} from 'node:fs'
import {join} from 'node:path'
import type {Route} from '@playwright/test'

export const siteOrigin='https://formkeeper.example'
export function serveWebsite(r:Route){
  const u=new URL(r.request().url())
  const path=join('site-dist',u.pathname,u.pathname.endsWith('/')?'index.html':'')
  const headers:Record<string,string>={}
  let applies=false
  for(const entry of readFileSync('site-dist/_headers','utf8').split('\n')){
    if(!entry.startsWith('  ')){
      applies=entry.endsWith('*')?u.pathname.startsWith(entry.slice(0,-1)):entry===u.pathname
      continue
    }
    if(!applies)continue
    const [key,...values]=entry.trim().split(': ')
    headers[key]=values.join(': ')
  }
  if(!existsSync(path))return r.fulfill({status:404,path:'site-dist/404.html',headers})
  return r.fulfill({path,headers})
}
