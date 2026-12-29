// Render-backed language-blind screening. The only positional information
// used is geometry of displayed badges in draw calls, never their text or IDs.
// Fixed step, sampled draws and no audio. Do not infer actual usability.
import {Session} from '../../../../src/quest/engine'
import {GAMES} from '../../../../src/quest/games'
import {beginGame} from '../../../../src/quest/engage/bridge'
import {resetEngage} from '../../../../src/quest/engage/state'
import {beginPractice,resetAll,introduceForm,rec} from '../../../../src/quest/store'
import {lessonFor} from '../../../../src/quest/lesson'
import {stage,plainStage} from '../../../../src/quest/stage'
const rng=(n:number)=>()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)
const cv=document.querySelector('canvas')!,g=cv.getContext('2d')!
window.sweep4=async (id,level,policy,seed)=>{
 const def=GAMES.find(g=>g.id===id)!
 Math.random=rng(seed)
 const rand=rng(129+seed)
 const r={id,level,policy,seed,frames:0,inputs:0,offers:0,answers:0,wasWaiting:0,missGap:0,used:0,leaks:0,outcome:'timeout'}
 let c,visible=[],prompt='',finish,afterMiss=false,oldPrompt='',elapsed=0
 try{
 resetAll();resetEngage();plainStage()
 const p=lessonFor(id,{level})!.pack!
 for(const w of p.words){introduceForm(w);p.practice(w,true,4)}
 beginPractice(id,false);beginGame(id,false)
 const rights=()=>p.words.reduce((a,w)=>a+rec(w.id).right,0)
 const before=rights()
 const engine={ptr:{x:0,y:0,down:false},held:()=>false,setScene(){},dpadHeld:new Set()}
 c=new Session(engine as any,def,{hud(){},prompt(x){prompt=x?.say||''},finish(x){finish=x}},null,level,p.targets,p)
 const item=c.item,answer=c.answer
 c.item=function(...args){
 const [ctx,,mode,x,y,size]=args,m=ctx.getTransform()
 const cx=m.a*x+m.c*y+m.e,cy=m.b*x+m.d*y+m.f
 if(cx>2&&cy>2&&cx<cv.width-2&&cy<cv.height-2&&size>26)visible.push({x:stage.l+cx*(stage.r-stage.l)/cv.width,y:stage.t+cy*(stage.b-stage.t)/cv.height})
 return item.apply(c,args)
 }
 c.answer=function(...args){
 if(!c.over&&!c.correcting){
 r.answers++
 if(c.hintOn&&!c.assisted&&args[0])r.leaks++
 afterMiss=!!prompt&&!args[0];oldPrompt=prompt
 }
 return answer.apply(c,args)
 }
 for(let i=0;i<1440&&!finish;i++){
 if(c.correcting)c.advanceCorrection(.05)
 else{
 c.tick(.05);c.scene.update(.05)
 if(afterMiss&&!prompt&&!c.over){r.missGap++;afterMiss=false}
 }
 c.fx.update(.05);elapsed=i
 if(i%6===0){
 visible=[]
 g.save();g.setTransform(.5,0,0,.5,0,0)
 c.scene.draw(g)
 g.restore();r.frames++
 if(c.scene.listening?.())r.wasWaiting++
 if(i>24&&!c.over&&!c.correcting&&policy!=='idle'&&(policy==='rapid'||i%18===0)){
 const choices=visible.slice().sort((a,b)=>a.y-b.y||a.x-b.x)
 if(choices.length)r.offers++
 if(policy==='help'&&prompt&&c.useHint())r.used++
 const pos=policy==='rapid'?{x:360,y:635}:choices.length?choices[policy==='random'?Math.floor(rand()*choices.length):0]:{x:80+rand()*560,y:240+rand()*618}
 engine.ptr={...pos,down:true}
 c.scene.down?.(pos);engine.ptr.down=false;c.scene.up?.(pos);r.inputs++
 }
 }
 }
 r.score=[c.progress,c.goal,c.correct,c.wrong,rights()-before]
 r.seconds=Math.round(elapsed*.05)
 if(finish){r.outcome=finish.win?'win':'loss';r.nominalReward=finish.coins}
 else if(policy==='idle'&&r.wasWaiting>r.frames*.6)r.outcome='waiting'
 }catch(e){r.error=String(e).slice(0,128);r.outcome='harness'}
 finally{c?.scene?.destroy?.()}
 return r
}
