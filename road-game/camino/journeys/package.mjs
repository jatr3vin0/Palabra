import fs from 'node:fs'
import {entries} from '../courses.ts'
import {Script} from 'node:vm'
const html=fs.readFileSync('Camino.html','utf8')
new Script(html.split(/<script[^>]*>/).at(-1).split('</script>')[0])
const dest=(process.env.CAMINO_OUTPUT||'./touch-build')+'/'
fs.mkdirSync(dest,{recursive:true})
const count=Number(process.argv[2])
for(let j=0;j<count;j++){
 const {id,name}=entries[j]
 fs.writeFileSync(dest+'Camino-'+(id+1)+'.html',html.replace("const selected=new URLSearchParams(location.search);",v=>v+'if(!selected.has("nivel"))selected.set("nivel","'+id+'");selected.set("reto","1");').replace('<title>La Huida · El Camino</title>','<title>'+name+'</title>'))
}
fs.copyFileSync('Camino.html',dest+'Camino-progress.html')
