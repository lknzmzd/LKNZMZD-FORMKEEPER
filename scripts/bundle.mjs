import {website} from './website.mjs'
import {build} from 'esbuild'
import {readFileSync as read, writeFileSync as write, readdirSync as ls, mkdirSync} from 'node:fs'
import {zipSync,unzipSync} from 'fflate'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import path from 'node:path'

const files=(dir,base=dir)=>Object.fromEntries(ls(dir,{withFileTypes:true}).flatMap(entry=>{
  const file=path.join(dir,entry.name)
  return entry.isDirectory()?Object.entries(files(file,base)):[[path.relative(base,file).split(path.sep).join('/'),read(file)]]
}))
for(const name of ['content','worker']){
  await build({entryPoints:['src/'+name+'.ts'],bundle:true,format:'iife',target:'chrome120',outfile:'dist/'+name+'.js'})
}
const licenses=['@fontsource-variable/inter','react','react-dom','scheduler','lucide-react'].map(
  name=>name+'\n\n'+read('node_modules/'+name+'/LICENSE','utf8')).join('\n\n')
write('dist/NOTICE.txt',licenses)
mkdirSync('release',{recursive:true})
const manifest=JSON.parse(read('dist/manifest.json','utf8'))
assert.equal(manifest.version,JSON.parse(read('package.json','utf8')).version)
assert.equal(manifest.manifest_version,3)
assert.equal(manifest.host_permissions,undefined,'Fixture host grants must stay out of the release')
const entries=files('dist')
for(const required of ['manifest.json','content.js','NOTICE.txt',manifest.action.default_popup,
    manifest.background.service_worker,...Object.values(manifest.icons)]){
  assert(entries[required]?.length,'Missing '+required)
}
// Use a fixed local ZIP timestamp and sorted names for reproducible packages.
const ordered=Object.fromEntries(Object.keys(entries).sort().map(k=>[k,entries[k]]))
const zip=zipSync(ordered,{level:9,mtime:new Date(2000,0,1)})
const unpacked=unzipSync(zip)
for(const [name,bytes] of Object.entries(ordered)){
  assert(bytes.equals(unpacked[name]),'ZIP round trip failed for '+name)
}
const packageName='LKNZMZD-FormKeeper-Chrome.zip'
const demoName='LKNZMZD-FormKeeper-Demo.html'
write('release/'+packageName,zip)
const demo=await build({entryPoints:['src/demo.tsx'],bundle:true,format:'iife',jsx:'automatic',
  define:{'process.env.NODE_ENV':'"production"'},loader:{'.woff2':'dataurl','.svg':'dataurl'},
  minify:true,target:'es2022',write:false,outdir:'inline'})
let html=read('index.html','utf8')
for(const file of demo.outputFiles){
  if(file.path.endsWith('.js'))html=html.replace(/<script [^>]+><\/script>/,()=>'<script>'+file.text.replace(/<\/script/gi,'<\\/script')+'</script>')
  if(file.path.endsWith('.css'))html=html.replace('</head>',()=>'<style>'+file.text+'</style></head>')
}
write('release/'+demoName,html+'\n<!--\n'+licenses.replaceAll('--','- -')+'\n-->')

await website(packageName)
const siteName='LKNZMZD-FormKeeper-Cloudflare.zip'
const siteFiles=files('site-dist')
const siteZip=zipSync(Object.fromEntries(Object.keys(siteFiles).sort().map(k=>[k,siteFiles[k]])),{level:9,mtime:new Date(2000,0,1)})
const siteEntries=unzipSync(siteZip)
for(const [name,bytes] of Object.entries(siteFiles))assert(bytes.equals(siteEntries[name]),'Website archive mismatch for '+name)
assert(Buffer.from(siteEntries['downloads/'+packageName]).equals(zip))
write('release/'+siteName,siteZip)
const sums=[packageName,demoName,siteName].map(name=>
  createHash('sha256').update(read('release/'+name)).digest('hex')+'  '+name)
write('release/SHA256SUMS.txt',sums.join('\n')+'\n')
console.log('Verified FormKeeper '+manifest.version+' package and wrote checksums.')
