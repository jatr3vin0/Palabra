// Bounded module screening. Real scene updates, no renderer, recorded outcomes only.
import {Session} from '../../../src/quest/engine'
import {GAMES} from '../../../src/quest/games'
import {lessonFor} from '../../../src/quest/lesson'
import {beginGame} from '../../../src/quest/engage/bridge'
import {resetEngage} from '../../../src/quest/engage/state'
import {beginPractice,resetAll,introduceForm,rec} from '../../../src/quest/store'

const rows=[]
const rng=(n:number)=>()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)
for(const g of GAMES)for(const level of [1,5,10])for(const policy of ['idle','fixed','rapid','random']){
 const seed=8800+level
 Math.random=rng(seed)
 const move=rng(seed+99)
 let calls=0,last=0,taps=0,win=null,coins=null,observed=0
 try{
 resetAll();resetEngage()
 const pack=lessonFor(g.id,{level})!.pack!
 for(const w of pack.words){introduceForm(w);pack.practice(w,true,4)}
 beginPractice(g.id,false);beginGame(g.id,false)
 const rights=()=>pack.words.reduce((a,w)=>a+rec(w.id).right,0)
 const initial=rights()
 const engine={ptr:{x:0,y:0,down:false},held:()=>false,setScene(){}}
 const c=new Session(engine as any,g,{hud(){},prompt(){calls++},finish(r){win=r.win;coins=r.coins}},null,level,pack.targets,pack)
 for(let tick=0;tick<1800&&win===null;tick++){
 last=tick
 if(c.correcting)c.advanceCorrection(1/30)
 else {
 if(!c.over&&policy!=='idle'&&tick%(policy==='rapid'?5:30)===0&&c.scene.down){
 const p=policy==='random'?{x:Math.floor(move()*720),y:Math.floor(move()*1024)}:{x:360,y:650}
 engine.ptr={...p,down:true};c.scene.down(p);engine.ptr.down=false;c.scene.up?.(p);taps++
 }
 c.tick(1/30);c.scene.update(1/30);observed++
 }
 c.fx.update(1/30)
 }
 c.scene.destroy?.()
 rows.push({id:g.id,level,policy,seed,taps,calls,last,observed,progress:c.progress,correct:c.correct,wrong:c.wrong,delta:rights()-initial,win,coins})
 }catch(e){if(!rows.length)console.log(e.stack);rows.push({id:g.id,level,policy,seed,taps,calls,last,observed,error:String(e).slice(0,85)})}
}
window.observations=rows
console.log(rows.length,rows.filter(r=>r.error).length,rows.filter(r=>r.win).length,[...new Set(rows.map(r=>r.error))].slice(0,6))
