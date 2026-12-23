import {execFileSync} from 'node:child_process'
import {copyFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
const cwd=fileURLToPath(new URL('./camino/',import.meta.url))
const run=(...args)=>execFileSync(process.execPath,args,{cwd,stdio:'inherit'})
if(process.argv.includes('--check-strings')){
 run('build.mjs','--check-strings')
 const {readFileSync}=await import('node:fs')
 if(!readFileSync(cwd+'STRINGS.json').equals(readFileSync(cwd+'../STRINGS.json')))throw Error('Stale voice handoff')
}else{
 run('ledger.mjs')
 run('build.mjs')
 run('standalone.mjs','..')
 run('standalone.mjs')
 for(const name of ['Camino.html','demo.html','STRINGS.json','Acciones-976.csv','Pasajes-40.csv','road.mjs','armor.mjs'])
  copyFileSync(cwd+name,cwd+'../'+name)
 copyFileSync(cwd+'Camino.html',cwd+'../Palabra-Aventura.html')
}
