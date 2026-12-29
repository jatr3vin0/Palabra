// Run from repo root with the static build already served on localhost.
// Each input line is a series of x,y taps, waits in ms or "snap". No state access.
const {webkit}=require('playwright'), fs=require('fs')
const folder='docs/test-evidence-3/blind'
fs.mkdirSync(folder,{recursive:true})
;(async()=>{
  const b=await webkit.launch()
  const p=await b.newPage({viewport:{width:375,height:667},hasTouch:true,isMobile:true})
  const start=performance.now()
  let n=0
  async function capture(actions){
    const id=String(++n).padStart(3,'0'), path=folder+'/'+id+'.jpg'
    if(fs.existsSync(path)) throw Error('Keep original evidence')
    const ms=Math.round(performance.now()-start)
    await p.screenshot({path,quality:79})
    const line=[id,ms,actions].join('\t')
    fs.appendFileSync(folder+'/timeline.tsv',line+'\n')
    console.log('FRAME '+line)
  }
  await p.goto(process.env.QUEST_URL||'http://127.0.0.1:8213/',{waitUntil:'domcontentloaded'})
  await p.waitForTimeout(1300)
  await capture('open')
  for await(const line of require('readline').createInterface({input:process.stdin})){
    if(line==='exit')break
    let actions=[]
    for(const item of (line.trim()+' snap').split(/ +/)){
      if(item==='snap'){await capture(actions.join(' ')); actions=[];continue}
      actions.push(item)
      if(item.includes(','))await p.touchscreen.tap(...item.split(',').map(Number))
      else await p.waitForTimeout(Number(item))
    }
  }
  await b.close()
})()
