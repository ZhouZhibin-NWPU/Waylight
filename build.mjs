import fs from 'node:fs'
import {build} from 'esbuild'
const tiles=JSON.parse(fs.readFileSync('tiles.json','utf8'))
let js=(await build({entryPoints:['app.js'],bundle:true,minify:true,write:false,define:{TILES:JSON.stringify(tiles)}})).outputFiles[0].text
let licenses=fs.readdirSync('node_modules').filter(n=>n[0]!='.').flatMap(n=>n[0]=='@'?fs.readdirSync('node_modules/'+n).map(s=>n+'/'+s):[n]).map(n=>{let dir='node_modules/'+n+'/';let f=fs.readdirSync(dir).find(f=>/^license/i.test(f));return f?n+'\n'+fs.readFileSync(dir+f,'utf8'):''}).join('\n')
fs.writeFileSync('Waylight.html',fs.readFileSync('page.html','utf8')+'<script>'+js.replace(/<\/script/gi,'<\\/script')+'</script><!--'+licenses.replaceAll('--','—')+'-->')

