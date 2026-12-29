import {STATIONS,stationWords} from '../../../../src/quest/stations'
import {stationGames,levelBoost} from '../../../../src/quest/kits'
import {E,resetEngage} from '../../../../src/quest/engage/state'
import {seen,rarityOf} from '../../../../src/quest/engage/mastery'
import {collect,setPoolProvider,setRng,craft} from '../../../../src/quest/engage/rewards'
import {openGrantedChest,setProgress,reportWordUse,startSession} from '../../../../src/quest/engage/director'
import {visit} from '../../../../src/quest/engage/daily'
import {writeFileSync} from 'node:fs'
const rows=[],games={}
const chest=()=>openGrantedChest({kind:'first',type:'chest',reason:'fixture'})
const read=i=>({have:setProgress(i).have,award:E().setsDone.length,points:Object.values(E().hist).reduce((a,b)=>a+b,0),miles:E().milesTotal,ink:E().ink})
for(const [i,st] of STATIONS.entries()){
 const arr=stationWords(i)
 for(const g of stationGames(st))(games[g]??=[]).push([i+1,levelBoost(st)])
 if(!arr.length)continue
 for(const op of ['craft','first','daily','drop','noInk']){
 resetEngage()
 const id=arr.at(-1).id
 setRng(()=>.005);setPoolProvider(()=>[id])
 const ids=arr.map(w=>w.id)
 for(const w of ids){seen(w);if(w!==id)collect(w,'initial')}
 E().ink=op==='noInk'?9:10
 const base=Date.UTC(2026,0,5,12)
 visit(base)
 startSession('simon',{exam:false,available:['simon'],pool:ids})
 const start=read(i)
 let result=[]
 if(op==='first')result=chest()
 if(op==='drop')result=reportWordUse(id,true,{game:'simon'}).grants
 if(op==='daily'){E().days=6;result=visit(base+86400000)?.chest??[]}
 if(op==='craft'||op==='noInk')result=[craft(id)].filter(Boolean)
 const end=read(i)
 const late=chest()
 rows.push({station:i+1,rarity:rarityOf(id),op,total:arr.length,start,end,gear:result.some(g=>g.type==='gear'),later:read(i),lateGear:late.some(g=>g.type==='gear')})
 }
}
for(const op of ['craft','first','drop','daily','noInk']){
 const x=rows.filter(r=>r.op===op&&r.end.have===r.total)
 console.log(op,x.length,'sets',x.filter(r=>r.end.award).length,'gear',x.filter(r=>r.gear).length,'delayed',x.filter(r=>r.lateGear).length)
}
console.log(games.bandejas,games.simon,games.conecta)
writeFileSync('docs/test-evidence-4b/second/sets.json',JSON.stringify({games,rows}))
