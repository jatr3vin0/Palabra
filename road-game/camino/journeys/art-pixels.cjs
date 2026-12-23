// Test every illustration in isolation, including alternatives and set dressing.
// Render the same art through the WebGL and software paths on transparent canvases.
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
 try{
 const page=await b.newPage({viewport:{width:390,height:740},hasTouch:true})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.text().includes('3D rendering unavailable'))errors.push(m.text())})
 const all=Array.from(new Set(Array.from(fs.readFileSync("art.ts","utf8").matchAll(/case ['"]([^'"]+)['"]:/g),m=>m[1])))
 const html=fs.readFileSync('Camino.html','utf8').replaceAll('requestAnimationFrame(frame)','void 0')
 await page.setContent(html.replace(/function frame\(ms *\)/,`window.testArt=keys=>{
  const list=new Set(keys),weak=[],miss=[]
  let objectives=0
  for(const a of entries)for(const task of a.words||a.sections.flatMap(s=>s.words)){
   objectives++
   for(const p of task[3])list.add(p.art??p[2])
  }
  const art=[...list],s=document.createElement('canvas')
  const cell=202
  s.width=s.height=cell*4
  const c=s.getContext('2d',{willReadFrequently:true})
  const pen=ink(c)
  for(const gpu of [false,true]){
   for(let start=0;start<art.length;start+=16){
    const slice=art.slice(start,start+16)
    c.clearRect(0,0,s.width,s.height)
    if(gpu&&!world('begin',c,s.width,s.height,0))throw Error('WebGL unavailable')
    slice.forEach((k,i)=>pen.at(cell*(i%4+.5),cell*((i>>2)+.75),.58,()=>pen.draw(k,.6)))
    if(gpu)world('flush',c)
    slice.forEach((k,i)=>{
     const data=c.getImageData(cell*(i%4)+14,cell*(i>>2)+12,cell-28,cell-24).data
     let filled=0
     for(let i=3;i<data.length;i+=4)if(data[i]>75)filled++
     if(filled<30)weak.push([k,gpu,filled])
     if(!filled)miss.push(k)
    })
   }
  }
  return {objectives,total:art.length,weak,miss}
 };function frame(ms)`))
 const result=await page.evaluate(keys=>testArt(keys),all)
 console.log(JSON.stringify({...result,errors}))
 assert.equal(result.objectives,976)
 assert.deepEqual(errors,[]);assert.deepEqual(result.miss,[])
 }finally{await b.close()}
})()
