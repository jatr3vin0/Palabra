import {resetAll,S,record,beginPractice} from '../../../src/quest/store'
import {ALL_WORDS} from '../../../src/quest/words'
import {buyFood,FOODS,playPerks,comeback} from '../../../src/quest/bag'
import {upgrade,gift} from '../../../src/quest/armor'
import {beginGame,finishGame} from '../../../src/quest/engage/bridge'
import {resetEngage,E} from '../../../src/quest/engage/state'
import {GAMES} from '../../../src/quest/games'
import {pathId} from '../../../src/quest/paths/link'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const initial=Date.UTC(2026,1,2)
let t=initial;Date.now=()=>t
const gear=[]
for(const [piece,factor] of Object.entries({belt:1,shoes:1.1,breastplate:1.4,shield:1.5,helmet:1.6,sword:2})){
 resetAll()
 const s=S()
 s.coins=5000;assert.equal(upgrade(piece),0);assert.equal(s.coins,5000)
 s.stage=1;assert.equal(upgrade(piece),0)
 if(piece==='belt'){
 const words=ALL_WORDS.slice(0,300)
 beginPractice('simon',false)
 for(const w of words){record(w.id,true,false,4);record(w.id,true,false,4)}
 t+=86400000;beginPractice('conecta',false)
 for(const w of words)record(w.id,true,false,4)
 }
 s.route=40;s.plays={simon:154}
 for(const id of [...GAMES.map(g=>g.id),...Array.from({length:40},(_,k)=>pathId(k))])s.stars[id]=3
 const costs=[]
 for(const base of [25,40,55,70,85,110,135,160]){
 const price=5*Math.round(base*factor/5)
 s.coins=price-1;assert.equal(upgrade(piece),0);assert.equal(s.coins,price-1)
 s.coins++;assert.equal(upgrade(piece),costs.length+1);assert.equal(s.coins,0)
 assert.equal(upgrade(piece),0)
 costs.push(price)
 }
 s.coins=5000;assert.equal(upgrade(piece),0);assert.equal(gift(piece),8);assert.equal(s.coins,5000)
 gear.push([piece,costs])
}
const checks=[]
for(const id of [...GAMES.map(g=>g.id),...Array.from({length:40},(_,k)=>pathId(k))]){
 resetAll();resetEngage();S().coins=35
 const base=playPerks(id)
 for(const f of FOODS){assert.equal(buyFood(f),true);assert.equal(buyFood(f),false)}
 assert.equal(S().coins,0)
 for(let i=0;i<4;i++)comeback(id,false)
 const p=playPerks(id)
 assert.equal(p.lives,base.lives+1+(id.startsWith('camino-')?3:2))
 assert.equal(p.hints,base.hints+1);assert.equal(p.shield,base.shield+1)
 comeback(id,true);assert.deepEqual(playPerks(id),base)
 const grants=[]
 for(const [win,score] of [[false,0],[true,50],[true,50],[true,60]]){
 beginGame(id,false)
 const r=finishGame({game:id,level:1,win:!!win,stars:win?1:0,score:Number(score)})
 grants.push(r.milestones.filter(g=>g.type==='chest'&&g.kind!=='camp').map(g=>g.reason).join(','))
 }
 assert.deepEqual(grants,['','first-clear','','personal-best'])
 checks.push(id)
}
writeFileSync('docs/test-evidence-4b/economy.json',JSON.stringify({gear,checks}))
console.log(gear.length,checks.length)
