import {hourAct} from '../../hour.ts'
import assert from 'node:assert/strict'

export function cliffFixture(hz){
 const main={coins:0,engaged:true},events=[]
 const g=hourAct(main,(...event)=>events.push(event),()=>{}),s=g.s
 function tick(x=0,held=false){g.step(1/hz,x,held)}
 function stepFor(seconds,x=0,held=false){for(let i=0;i<Math.round(hz*seconds);i++)tick(x,held)}
 function until(ok,step=tick){for(let i=0;i<hz*16&&!ok();i++)step();assert(ok(),JSON.stringify(s))}
 function go(x){until(()=>Math.abs(x-s.x)<.083,()=>tick(Math.sign(x-s.x)))}
 const view=g.precipiceState
 return {main,events,g,s,tick,stepFor,until,go,view}
}

for(const hz of [30,60,120]){
 const {main,g,s,tick,stepFor,until,go,view}=cliffFixture(hz)
 go(1.51)
 g.jump();go(3.04);until(()=>view().support===1)
 until(()=>view().tries===1)
 assert(view().fallGhostLength&&view().goodGhostLength)
 go(1.51)
 g.jump();go(3.04);until(()=>view().support===1)
 g.jump();go(5.26);until(()=>view().support===2)
 assert(view().picked&&view().sand>3.5)
 go(5.59);g.jump();go(7.72);until(()=>view().support===3)
 g.jump();until(()=>s.room===1,()=>tick(1))
 until(()=>view().falseSummits>0,()=>tick(1))
 until(()=>view().slide===0)
 assert(s.x<3)
 until(()=>view().ride,()=>{
  const f=view(),m=f.minute
  if(f.support>=0&&m.y<1.66&&Math.abs(s.x-m.x)<.68)g.jump()
  tick(Math.abs(s.x-m.x)>.083?Math.sign(m.x-s.x):0)
 })
 until(()=>view().ride&&s.x>6.8&&s.y<2.17)
 g.jump();go(7.57)
 until(()=>view().marker)
 until(()=>s.room===2,()=>tick(1))
 stepFor(1)
 assert(view().shadowHits===1)
 go(4.18);g.jump()
 until(()=>s.done,()=>tick(s.x<9.51?1:0))
 assert.equal(view().sun,.13)
 assert.equal(main.coins,10)
 assert.equal(main.shield,0)
 console.log(hz,'ledge, minute hand, and sunset diagnostics passed')
}
