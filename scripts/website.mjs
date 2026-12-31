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
  for(const [name,html] of Object.entries(pages))writeFileSync(dir+'/'+name,name==='index.html'?lknzmzdPublicSeo(html):html)
  writeFileSync(dir+'/robots.txt',"User-agent: *\nAllow: /\nSitemap: https://formkeeper.lknzmzd.com/sitemap.xml\n")
  writeFileSync(dir+'/sitemap.xml',"<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">\n  <url><loc>https://formkeeper.lknzmzd.com/</loc></url>\n</urlset>\n")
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


// Public homepage metadata; never applied to demo, private, or workspace routes.
function lknzmzdPublicSeo(html) {
  const head = html.split(/<\/head>/i)[0];
  const tags = [["name","author","Ilkin Azimzade"],["name","description","Keep unfinished form drafts on sites you choose and recover text when you return. A LKNZMZD project by Ilkin Azimzade."],["property","og:type","website"],["property","og:site_name","LKNZMZD"],["property","og:title","LKNZMZD FormKeeper"],["property","og:description","Keep unfinished form drafts on sites you choose and recover text when you return. A LKNZMZD project by Ilkin Azimzade."],["property","og:url","https://formkeeper.lknzmzd.com/"],["name","twitter:card","summary"],["name","twitter:title","LKNZMZD FormKeeper"],["name","twitter:description","Keep unfinished form drafts on sites you choose and recover text when you return. A LKNZMZD project by Ilkin Azimzade."]];
  const additions = tags.filter(([key, name]) => !new RegExp('\\b' + key + '\\s*=\\s*["\\\']' + name + '["\\\']', 'i').test(head)).map(([key, name, value]) => '<meta ' + key + '="' + name + '" content="' + value + '">');
  if (!/\brel\s*=\s*["']canonical["']/i.test(head)) additions.push("<link rel=\"canonical\" href=\"https://formkeeper.lknzmzd.com/\">");
  return html.replace(/<\/head>/i, () => additions.join('\n') + '\n</head>');
}
