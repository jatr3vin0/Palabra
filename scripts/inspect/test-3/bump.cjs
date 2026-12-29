// On a direct second-fire restart, follow the same illuminated pads but knowingly choose a distractor.
const F=require('../family-year.cjs'),fs=require('fs')
const src=fs.readFileSync(require.resolve('../campfire.cjs'),'utf8')
const memory=Function('p',src.slice(src.indexOf('const lesson ='),src.indexOf('await p.evaluate(() => { window.immortal'))+'return lesson()')
module.exports=async(p,dir,id)=>{
 const deep=+id<4||+id%10===0
 await memory(p)
 await p.evaluate(F.fair,{policy:'walk',seed:19})
 await p.evaluate(F.thumb,{offset:0,skip:1,slips:1})
 await p.evaluate(()=>{
   window.slipRate=1;window.F=0;window.progressAt=0
   const run=__path.run,d=run.debug(),s=d.s
   window.steps=async(more)=>{
     for(let j=0;j<200;j++){
       const r=run.state()
       window.F++;beforeGlass()
       const choice=r.picking||r.portal
       window.thin=!choice;d.blind(!choice)
       fam.beat(50);await Promise.resolve()
       if(F%8===0||choice)await fam.breathe()
       walk()
       if(choice||F>=(more?3600:1600)||!s.lives||s.done){
         const tries=stopWalk().attempts
         if((!more&&tries.length)||F>=(more?3600:1600)||!s.lives||s.done){
           window.thin=false;d.blind(false)
           await fam.run(1100)
           return {frame:F,tries,task:s.n,hearts:s.lives,end:s.done,pair:!!r.picking}
         }
       }
     }
   }
 })
 for(let i=0;i<9;i++){
  const a=await p.evaluate(()=>steps())
  if(a){
    if(deep){
      await p.screenshot({path:dir+id+'-miss.jpg',quality:80})
      for(let j=0;j<20&&!a.end&&!a.later;j++)a.later=await p.evaluate(()=>steps(true))
      await p.evaluate(()=>fam.run(2300))
      await p.screenshot({path:dir+id+'-after.jpg',quality:80})
    }
    return a
  }
 }
}
