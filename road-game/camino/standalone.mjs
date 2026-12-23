import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {entries} from './courses.ts'
const dest=process.argv[2]||'games';
mkdirSync(dest,{recursive:true})
const names=JSON.parse(readFileSync('filenames.json','utf8'))
const source=readFileSync('Camino.html','utf8')
for(const {id,name} of entries){
 const html=source.replace('<title>La Huida · El Camino</title>','<title>'+name+' · El Camino</title>').replace('const selected=new URLSearchParams(location.search);',v=>v+'\nif(!selected.has("nivel"))selected.set("nivel","'+id+'");')
 if(!html.includes('selected.set("nivel","'+id+'")'))throw Error('Missing entry '+id)
 writeFileSync(dest+'/'+(dest==='games'?String(id+1).padStart(2,'0')+' · '+name+'.html':names[id]),html)
}
