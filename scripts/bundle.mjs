import {build} from 'esbuild'
import {readFileSync as read, writeFileSync as write, readdirSync as ls, mkdirSync} from 'node:fs'
import {zipSync} from 'fflate'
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
const zip=zipSync(files('dist'),{level:9})
write('release/LKNZMZD-FormKeeper-Chrome.zip',zip)
const demo=await build({entryPoints:['src/demo.tsx'],bundle:true,format:'iife',jsx:'automatic',
  define:{'process.env.NODE_ENV':'"production"'},loader:{'.woff2':'dataurl','.svg':'dataurl'},
  minify:true,target:'es2022',write:false,outdir:'inline'})
let html=read('index.html','utf8')
for(const file of demo.outputFiles){
  if(file.path.endsWith('.js'))html=html.replace(/<script [^>]+><\/script>/,()=>'<script>'+file.text.replace(/<\/script/gi,'<\\/script')+'</script>')
  if(file.path.endsWith('.css'))html=html.replace('</head>',()=>'<style>'+file.text+'</style></head>')
}
write('release/LKNZMZD-FormKeeper-Demo.html',html+'\n<!--\n'+licenses.replaceAll('--','- -')+'\n-->')
