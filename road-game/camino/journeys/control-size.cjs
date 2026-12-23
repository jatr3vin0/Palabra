const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--disable-gpu']})
 try{
  const page=await browser.newPage({hasTouch:true})
  const games=fs.readdirSync('games').filter(f=>f.endsWith('.html')).sort()
  assert.equal(games.length,40)
  for(const [i,name] of games.entries()){
   // Use each shipped game's actual markup and styles, independent of the quiz overlay.
   const html=fs.readFileSync('games/'+name,'utf8')
   await page.setContent(html.split('<script')[0])
   await page.evaluate(pilot=>{
    document.body.classList.toggle('pilot',pilot)
    document.querySelector('#panel').hidden=true
    for(const id of ['pad','detour'])document.getElementById(id).hidden=false
   },i<2)
   for(const [width,height] of [[320,568],[375,667],[393,668],[430,932],[568,320],[667,375],[844,390]]){
    await page.setViewportSize({width,height})
    await page.evaluate(()=>{
     const controls=[...document.querySelectorAll('#pad button,#detour')].filter(b=>b.offsetWidth)
     if(controls.length<4)throw Error('missing buttons')
     for(const b of controls){
      const r=b.getBoundingClientRect()
      if(r.left<0||r.right>innerWidth+.1||r.bottom>innerHeight||r.width<55||r.height<48||!b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))throw Error(b.outerHTML.slice(0,90)+JSON.stringify(r))
      for(const other of controls)if(b!==other){
       const q=other.getBoundingClientRect()
       if(Math.max(q.x-r.right,r.x-q.right,q.y-r.bottom,r.y-q.bottom)<9.9)throw Error('spacing '+b.textContent+other.textContent+' '+innerWidth)
      }
     }
    })
   }
   console.log(i+1,'passed')
  }
 }finally{await browser.close()}
})()
