// node scripts/inspect/road-film.cjs 19 p [directory]. FROM and TO in seconds.
const fs=require('fs'),path=require('path')
if(require.main===module){process.env.FILM='1';process.env.FRESH??='1';process.env.DPR??='1';require('./paths.cjs')}
module.exports=async (page,k,o,dir,errors)=>{
 dir ||= 'films';fs.mkdirSync(dir,{recursive:true})
 const file=path.join(dir,String(k+1).padStart(2,'0')+'-'+o)
 const from=+(process.env.FROM||0),to=+(process.env.TO||600),detail=!!(process.env.FROM||process.env.TO)
 await page.evaluate(({from,to,detail})=>{
  const d=__path.run.debug(),c=document.querySelector('[data-path] canvas')
  window.eyes=false
  let last=-10,key='',next=from,heard=0,sounds=0,cardAt=-1
  const list=window.film=[],w=innerWidth>innerHeight?256:136,h=Math.round(w*innerHeight/innerWidth)
  window.addGlass=async url=>{
   const image=new Image()
   image.src=url
   await image.decode()
   list.at(-1).getContext('2d').drawImage(image,0,0,w,h)
  }
  window.sample=()=>{
   d.blind(true)
   // Yield to the browser for pending image and audio events. A 150-frame
   // batch could make one missed event look like a five-second silence.
   for(let i=0;i<8;i++){
    if(window.teaching)return 'teaching'
    if(window.loadingDuration)return 'audio'
    let end=go(1,33)||((d.s.done||!d.playing())?'end':''),t=F*.033,s=__path.run.state()
    const state=[s.task,d.s.phase,s.portal&&d.portal()?.s.phase,s.scene,s.lives,window.pressed_,s.busy,s.picking].join('/')
    if(end==='unmatched'||t>=to)return end||'range'
    if(end&&list.length&&t-last<.1)return end
    // A scene change can already have the next pair queued. The HUD
    // mounts only when the curtain opens. Keep filming the transition.
    const showing=s.picking&&!s.busy&&!s.portal
    if(showing&&!window.barReady)return 'bar'
    if(!showing){window.barReady=false;cardAt=-1}
    if(showing&&!detail){
     // The first frame can still be waiting for the atlas. Take the picture
     // after the pair has arrived, before the player makes a decision.
     if(cardAt<0)cardAt=t
     if(t-cardAt<.72||!(window.heard_||[]).some(a=>a[2]===s.word&&a[1]==='word'))continue
    }
    // Capture every set of airborne choices once it has opened up.
    if(!detail&&s.portal&&d.portal()?.s.phase==='fly'&&d.portal().s.f<.87)continue
    if(!end&&(t<from||t<next&&(detail||key===state||t-last<.28)))continue
    key=state;last=t;next=detail?next+.1:t+4.5
    if(!end){d.blind(false);end=go(1,33);d.blind(true)}
    const tile=document.createElement('canvas');tile.width=w;tile.height=h+48
    const g=tile.getContext('2d');g.fillStyle='#131626';g.fillRect(0,0,w,h+48);g.drawImage(c,0,0,w,h)
    g.font='bold 11px sans-serif';g.fillStyle='#ffd372'
    // During flight the road task stays parked on the previous word.
    // Subtitle the recording actually played for this gate instead.
    const gate=d.portal()?.s
    const spoken=gate?.calls?timeline.findLast(a=>a[1]==='start')?.[2]:''
    g.fillText(t.toFixed(1)+'s  ♥'+s.lives+'  '+(s.portal?spoken||'':s.word),3,h+13,w-6)
    const lines=timeline.slice(heard).filter(a=>a[1]==='start').map(a=>a[2])
    const active=timeline.at(-1)
    if(!lines.length&&active?.[1]==='start')lines.push(active[2])
    g.fillStyle='white';g.fillText(lines.join(' / '),3,h+28,w-6)
    g.fillStyle='#94e6ff';g.fillText([window.motion,...new Set(noise.slice(sounds).map(a=>a[1]).filter(a=>!['report','speak'].includes(a)))].join(' '),3,h+42,w-6)
    heard=timeline.length;sounds=noise.length;list.push(tile)
    return end?'last':'glass'
   }
  }
  window.sheet=()=>{
   if(!list.length)throw Error('No frames inside the requested time range')
   const a=document.createElement('canvas'),cols=Math.ceil(Math.sqrt(list.length*(h+48)/w))
   a.width=cols*w;a.height=Math.ceil(list.length/cols)*(h+48)
   const g=a.getContext('2d');list.forEach((tile,i)=>g.drawImage(tile,i%cols*w,Math.floor(i/cols)*(h+48)))
   let src=a
   for(;;){
    for(let q=.88;q>=.32;q-=.08){const url=src.toDataURL('image/jpeg',q);if(url.length<331000)return url}
    const b=document.createElement('canvas');b.width=src.width*.85;b.height=src.height*.85
    b.getContext('2d').drawImage(src,0,0,b.width,b.height);src=b
   }
  }
 },{from,to,detail})
 let end
 for(let i=0;!end&&i<6000;i++){
  end=await page.evaluate(()=>sample())
  if(end==='glass'||end==='last'){
   // The canvas alone omits the speaker, English, hearts and the two thumb pads.
   // Let the real 100 ms HUD poll settle while physics and clip time stay frozen.
   await page.waitForTimeout(110)
   const shot=await page.screenshot({type:'jpeg',quality:88,scale:'css'})
   await page.evaluate(url=>addGlass(url),'data:image/jpeg;base64,'+shot.toString('base64'))
   end=end==='last'?'end':null
  }
  if(end==='teaching'){await page.waitForTimeout(110);await page.evaluate(()=>window.teaching=false);end=null}
  if(end==='audio'){
   await page.evaluate(async()=>{await window.loadingDuration;window.loadingDuration=null})
   end=null
  }
  if(end==='bar'){
   try{await page.waitForFunction(()=>document.querySelector('[data-coach]')?.dataset.coach===__path.run.state().word+'|',null,{polling:25,timeout:3000})}
   catch(error){
    console.error(await page.evaluate(()=>[F,__path.run.state(),document.querySelector('[data-coach]')?.dataset.coach]))
    throw error
   }
   await page.evaluate(()=>window.barReady=true)
   end=null
  }
 }
 const {jpg,...summary}=await page.evaluate(()=>({jpg:sheet(),frames:film.length,time:F*.033,done:__path.run.debug().s.done,task:__path.run.state().task}))
 if(process.env.FILM_LOG){
  const history=await page.evaluate(()=>({timeline,decisions,gateOutcomes,noise}))
  fs.writeFileSync(file+'.json',JSON.stringify(history))
 }
 fs.writeFileSync(file+'.jpg',Buffer.from(jpg.split(',')[1],'base64'))
 console.log(file,end,summary,errors.slice(0,2))
 if(!detail&&process.env.FILM_LOG)await require('./road-ear.cjs').inspect(page,k,errors,end)
 if(!summary.frames||!['range','end'].includes(end)||!detail&&!summary.done||errors.length)process.exitCode=1
}
