import {build} from 'esbuild'
import {copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {createHash} from 'node:crypto'

export async function website(packageName){
  const dir='site-dist'
  rmSync(dir,{recursive:true,force:true})
  for(const name of ['guide','privacy','demo','downloads'])mkdirSync(dir+'/'+name,{recursive:true})
  const template=resolve('node_modules/.cache/formkeeper-pages.cjs')
  await build({entryPoints:['website/pages.tsx'],bundle:true,jsx:'automatic',platform:'node',packages:'external',
    loader:{'.svg':'dataurl'},format:'cjs',outfile:template})
  const {pages}=createRequire(import.meta.url)(template)
  for(const [name,html] of Object.entries(pages))writeFileSync(dir+'/'+name,html)
  await build({entryPoints:['website/client.ts'],bundle:true,format:'iife',target:'es2022',minify:true,outfile:dir+'/site.js'})
  await build({entryPoints:['src/demo.tsx'],bundle:true,format:'iife',jsx:'automatic',target:'es2022',
    define:{'process.env.NODE_ENV':'"production"','__HOSTED_DEMO__':'true'},
    loader:{'.svg':'dataurl','.woff2':'dataurl'},minify:true,outfile:dir+'/demo/demo.js'})
  const demo=readFileSync('index.html','utf8')
    .replace('</head>','<link rel="icon" href="/mark.svg"><link rel="stylesheet" href="/demo/demo.css"></head>')
    .replace('<body class="demo">','<body class="demo" data-formkeeper-demo>')
    .replace('type="module" src="/src/demo.tsx"','defer src="/demo/demo.js"')
  writeFileSync(dir+'/demo/index.html',demo)
  copyFileSync('art/mark.svg',dir+'/mark.svg')
  copyFileSync('node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2',dir+'/inter.woff2')
  copyFileSync('dist/NOTICE.txt',dir+'/NOTICE.txt')
  for(const file of ['_headers','site.css'])copyFileSync('website/'+file,dir+'/'+file)
  const download=dir+'/downloads/'+packageName
  copyFileSync('release/'+packageName,download)
  const digest=createHash('sha256').update(readFileSync(download)).digest('hex')
  writeFileSync(dir+'/downloads/SHA256SUMS.txt',digest+'  '+packageName+'\n')
}
