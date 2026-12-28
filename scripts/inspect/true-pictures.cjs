// node scripts/inspect/true-pictures.cjs [--red]  (--red bypasses the guard and must exit 1)
const assert = require('node:assert/strict')
const fs = require('node:fs'), path = require('node:path'), {execFileSync} = require('node:child_process')
const pw = require('playwright')
process.chdir(path.resolve(__dirname,'../..'))
const meta = require('../../src/quest/data/picture-checks.json')
// Compile the actual picture expressions so a change in a caller (e.g. using
// the previous word in the album) cannot pass by testing only Pic in isolation.
const fragment=(file,pattern)=>{
  const hit=fs.readFileSync('src/quest/'+file,'utf8').match(pattern)
  assert(hit,'check the picture binding in '+file)
  return hit[0]
}
const intro=fragment('Meet.tsx',/<Pic e=\{picOf\(word\)\}[^>]+\/>/)
const album=fragment('EngageUI.tsx',/<Pic e=\{w.emoji\} px=\{108\} \/>/)
const result=fragment('ResultPage.tsx',/<Pic e=\{w.emoji\} px=\{px\} \/>/)
const road=fragment('paths/link.ts',/paint: \(c: CanvasRenderingContext2D, x:[^\n]+=> drawPic\([^\n]+\),/)
const {createHash}=require('node:crypto')
for(const [s,v] of Object.entries(meta))for(const [page,hash] of v.hashes.entries()){
  const file=s==='emo'?'hero/emo'+(page?page+1:''):s==='signs'?'hero/road/signs':'pictos/s'+s
  assert.equal(createHash('sha256').update(fs.readFileSync('public/'+file+'.webp')).digest('hex').slice(0,16),hash,file)
}
const names=new Map(require('../../src/quest/data/vocab5000.json').map(w=>[w.id,w.es]))
for(const [id,[s,i]] of Object.entries(require('../../src/quest/data/pictos-atlas.json')))assert.equal(meta[s].labels[i],names.get(id))
const bundle = require('esbuild').buildSync({
  stdin:{contents:`
    import * as P from "./src/quest/pictos"
    import {emoji} from "./src/quest/draw"
    import {Pic} from "./src/quest/PicView"
    import {createRoot} from "react-dom/client"
    import {flushSync} from "react-dom"
    import {cloneElement} from "react"
    import {pictureOf,SPELLED} from "./src/quest/words"
    import {checkedWords} from "./src/quest/roundPictures"
    const ${fragment('Meet.tsx',/picOf = [^;]+;/)}
    const drawPic=P.drawPic
    function pathCard(c,e,x,y,size){
      const w={emoji:e}
      const choice={${road}}
      choice.paint(c,x,y,size)
    }
    function face(e,slot){
      const wide=innerWidth>innerHeight,w={emoji:e},word=w,px=wide?84:96
      return [${intro},${album},${result}][slot]
    }
    const root=createRoot(document.querySelector("main"))
    window.paint=(list)=>flushSync(()=>root.render(list.map(([e,px],key)=>cloneElement(face(e,key%3),{key}))))
    Object.assign(window,{P,emoji,pathCard,checkedWords,SPELLED})
  `,loader:'tsx',resolveDir:process.cwd()},bundle:true,write:false,jsx:'automatic',alias:{'~':path.resolve('src')},
  loader:{'.txt':'text'},define:{'process.env.NODE_ENV':'"production"','import.meta.env.DEV':'false'},logLevel:'silent'
}).outputFiles[0].text
const damage = Object.fromEntries(['size','squeeze','shift','old'].map(k=>[k,k==='old'
  ?execFileSync('git',['show','ad9da3a4:public/pictos/s1100.webp'])
  :execFileSync('python3',['-c',`
from PIL import Image,ImageChops
import sys
im=Image.open('public/pictos/s1100.webp')
if '${k}'=='size': im=im.resize((330,768))
if '${k}'=='squeeze':
    small=im.resize((330,768)); im.paste(small)
if '${k}'=='shift': im=ImageChops.offset(im,-192,0)
im.save(sys.stdout.buffer,'PNG')
`])]))
async function fixture(b,wide,bad,once=false){
  const p=await b.newPage({isMobile:true,viewport:wide?{width:741,height:323}:{width:393,height:750}})
  const urls=[]
  await p.route('http://localhost/**',r=>{
    const url=new URL(r.request().url()), name=url.pathname.slice(1)
    if(!name)return r.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width,initial-scale=1"><style>*{margin:0}main{display:flex;flex-wrap:wrap;align-items:start}</style><main></main>'})
    if(!/^(master|pictos|hero)\/(s\d+|emo[2-4]?|road\/signs)\.webp$/.test(name))return r.abort()
    if(name==='pictos/s1100.webp'){
      urls.push(url.href)
      if(bad&&(!once||urls.length===1))return r.fulfill({body:damage[bad],contentType:bad==='old'?'image/webp':'image/png'})
    }
    return r.fulfill({path:'public/'+name.replace('master/','pictos/')})
  })
  await p.goto('http://localhost/')
  await p.addScriptTag({content:bundle})
  return {p,urls}
}
async function faults(b,red){
  let failed=0
  for(const bad of Object.keys(damage))for(const once of red?[false]:[false,true]){
    const {p,urls}=await fixture(b,false,bad,once)
    try {
      const result=await p.evaluate(async red=>{
        const e='pic:1100:1',im=new Image();im.src='/master/s1100.webp';await im.decode()
        const c=document.createElement('canvas'); c.width=c.height=192
        const g=c.getContext('2d',{willReadFrequently:true})
        g.drawImage(im,-192,0)
        const ref=g.getImageData(0,0,192,192).data
        let text='',wrong=false,painted=false
        const draw=g.drawImage.bind(g)
        g.drawImage=(...args)=>{
          draw(...args);painted=true
          const a=g.getImageData(0,0,192,192).data
          let sum=0
          for(let j=3;j<a.length;j+=4)if(ref[j]>220)sum+=Math.abs(a[j-3]-ref[j-3])+Math.abs(a[j-1]-ref[j-1])
          if(sum>192*192*5)wrong=true
        }
        g.fillText=s=>{text=s}
        const frame=()=>{g.clearRect(0,0,192,192);P.drawPic(g,e,96,96,192)}
        if(red){
          // Negative control: bypass the guard and perform the original unchecked crop.
          const raw=new Image();raw.src='/pictos/s1100.webp';await raw.decode()
          g.drawImage(raw,192,0,192,192,0,0,192,192)
          return {wrong}
        }
        paint([[e,84]])
        while(!P.picReady(e)){frame();await new Promise(r=>setTimeout(r,8))}
        frame();await new Promise(requestAnimationFrame)
        return {wrong,painted,text,dom:document.querySelector('main').textContent,valid:P.picHere(e)}
      },red)
      if(red){
        if(result.wrong){console.log('RED',bad,'wrong pixels on izquierda');failed++}
        continue
      }
      assert.equal(result.wrong,false,bad)
      assert.equal(new Set(urls).size,2,JSON.stringify(urls))
      assert.equal(result.valid,once,bad)
      assert.equal(result.painted,once,bad)
      assert(urls.every(url=>url.includes('?v='+meta[1100].hashes[0])))
      if(!once){
        assert.equal(result.text,'izquierda');assert.equal(result.dom,'izquierda')
        const replacement=await p.evaluate(async()=>{
          const original=SPELLED.get('izquierda'),other=SPELLED.get('leche')
          const [changed]=await checkedWords([original],()=>[other])
          const [kept]=await checkedWords([original],()=>[])
          return [changed.es,P.picHere(changed.emoji),kept.es]
        })
        assert.deepEqual(replacement,['leche',true,'izquierda'])
      }
    }finally{await p.close()}
  }
  if(red){assert.equal(failed,4);process.exitCode=1}
}
async function main(){
  for(const browser of (process.env.BROWSERS||'chromium,webkit').split(',')){
    const b=await pw[browser].launch()
    try{
      const red=process.argv.includes('--red')
      await faults(b,red)
      if(!red){
        await phone(b)
        await phone(b,true)
        console.log(browser,'4 spoiled sheets rejected, 4 repeat downloads recovered')
        const {p}=await fixture(b,false)
        try{await distances(p,browser)}finally{await p.close()}
        if(!process.env.FAULTS_ONLY)await matrix(b,browser)
      }
    }finally{await b.close()}
  }
}


// Independent reference: read the entire master at native resolution, then
// copy its RGBA rectangle. Never call the game's cropper to get expected pixels.
async function render(batch) {
  const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d',{willReadFrequently:true})}
  const entries=await Promise.all(batch.map(async([key,n])=>{
    const im=new Image()
    im.src='/master/s'+key+'.webp'
    await im.decode()
    if(im.width!==576||im.height!==768)throw Error("wrong master size "+key)
    const g=canvas(im.width,im.height);g.drawImage(im,0,0)
    return Array.from({length:n},(_,i)=>{
      const master=canvas(192,192)
      master.putImageData(g.getImageData((i%3)*192,Math.floor(i/3)*192,192,192),0,0)
      return {key,i,e:'pic:'+key+':'+i,master:master.canvas}
    })
  }))
  const cards=entries.flat(),wide=innerWidth>innerHeight
  await P.preparePics(cards.map(c=>c.e))
  const main=document.querySelector('main'),dom=[],rects=[],errors=[]
  // Use the same Pic component and sizes as Meet, AlbumPanel and ResultPage.
  const sizes=innerWidth>innerHeight?[58,108,84]:[84,108,96]  // the opening lesson, the album, the result page
  function verify(actual,ref,name,e){
    let sum=0,ink=0
    for(let i=0;i<actual.length;i+=4){
      for(let k=0;k<3;k++){
        ink+=255-ref[i+k]
        sum+=Math.abs(actual[i+k]-ref[i+k])
      }
    }
    const ratio=sum/Math.max(1,ink)
    if(ink<1000||ratio>.01)errors.push([e,name,ratio.toFixed(3)])
    return ratio
  }
  let worst=0
  const a=canvas(96,96),r=canvas(96,96)
  for(const {e,master} of cards){
    for(const [name,draw] of [['path',pathCard],['game',emoji]]){
      for(const g of [a,r]){
        g.fillStyle='white';g.fillRect(0,0,96,96)
        g.save();g.translate(48,48);g.rotate(name==='path'?-.026:0)
        if(g===a)draw(g,e,0,0,name==='path'?84:80)
        else {g.shadowColor='rgba(20,30,60,.25)';g.shadowBlur=8.4;g.drawImage(master,-42,-42,84,84)}
        g.restore()
      }
      worst=Math.max(worst,verify(a.getImageData(0,0,96,96).data,r.getImageData(0,0,96,96).data,name,e))
    }
    for(const px of sizes)dom.push([e,px])
  }
  paint(dom)
  const refs=document.createElement('main')
  main.after(refs)
  for(const {master} of cards){
    const image=master.toDataURL()
    for(const px of sizes){
      const span=document.createElement('span')
      span.style.cssText='width:'+px+'px;height:'+px+'px;background:url('+image+') 0 0 / 100% 100% no-repeat'
      refs.append(span)
    }
  }
  for(const child of main.children){
    const {x,y,width}=child.getBoundingClientRect()
    rects.push([x,y,width])
  }
  if(rects.length!==dom.length)throw Error('missing DOM pictures')
  await Promise.all([...main.children,...refs.children].map(el=>{
    const im=new Image();im.src=el.style.backgroundImage.slice(5,-2);return im.decode()
  }))
  window.compare=async png=>{
    const img=new Image();img.src='data:image/png;base64,'+png;await img.decode()
    const screen=canvas(img.width,img.height);screen.drawImage(img,0,0)
    for(const [n,[x,y,px]] of rects.entries()){
      const {e}=cards[Math.floor(n/3)]
      if(px!==dom[n][1])throw Error('wrong picture size')
      const q=refs.children[n].getBoundingClientRect()
      worst=Math.max(worst,verify(screen.getImageData(x,y,px,px).data,screen.getImageData(q.x,q.y,px,px).data,['lesson','album','result'][n%3],e))
    }
    refs.remove(); paint([]); P.releasePictures()
    if(cards.some(c=>P.picHere(c.e)))throw Error('pictures survived release')
    return {worst,errors:errors.slice(0,5),count:cards.length}
  }
}
async function matrix(b,browser){
  const groups=Object.entries(meta).filter(([k])=>/^\d+$/.test(k)).map(([k,v])=>[k,v.labels.length])
  assert.deepEqual(meta['1100'].labels,'derecha izquierda salta corre toca escucha mira sí no casa rojo hola'.split(' '))
  for(const wide of [false,true]){
    const {p}=await fixture(b,wide)
    try{
      let count=0,worst=0
      for(let j=0;j<groups.length;j+=10){
        await p.evaluate(render,groups.slice(j,j+10))
        const png=await p.screenshot({fullPage:true})
        const result=await p.evaluate(data=>window.compare(data),png.toString('base64'))
        assert.deepEqual(result.errors,[],JSON.stringify(result))
        count+=result.count;worst=Math.max(worst,result.worst)
        if(process.env.FIRST)break
      }
      console.log(browser,wide?'landscape':'portrait',count,'words x 5 surfaces, max relative pixel error',worst.toFixed(4))
    }finally{await p.close()}
  }
}
// Re-measure the threshold on both browser decoders, including every
// possible substitution within each sheet, not just the immediate neighbor.
const signatures=new Map()
async function distances(p,browser){
  const stats={cells:0, same:0, engines:0, nearest:255, comparisons:0}
  const groups=Object.entries(meta)
  for(let start=0;start<groups.length;start+=20){
    const batch=groups.slice(start,start+20)
    const actual=await p.evaluate(async batch=>{
      const results=[]
      for(const [key,n,offsets] of batch){
        if(key==='emo'||key==='signs')await P.prepareSheet(key)
        else await P.preparePics(Array.from({length:n},(_,i)=>'pic:'+key+':'+i))
        for(let i=0;i<n;i++){
          const tile=P.checkedCell(key,i)
          if(!tile)throw Error('rejected '+key+'/'+i)
          const s=tile.width,b=s/8
          const data=tile.getContext('2d').getImageData(0,0,s,s).data
          const channel=j=>j%4===3?data[j]:data[j]*data[j|3]/255
          const grid=[]
          for(let y=0;y<s;y+=b)for(let x=0;x<s;x+=b){
            const sums=[0,0,0,0]
            for(let row=y;row<y+b;row++)for(let col=x;col<x+b;col++){
              const j=(row*s+col)*4
              for(let a=0;a<4;a++)sums[a]+=channel(j+a)
            }
            grid.push(...sums.map(t=>Math.round(t/(b*b))))
          }
          results.push(btoa(String.fromCharCode(...grid,...offsets.map(j=>Math.round(channel(j))))))
        }
      }
      P.releasePictures()
      return results
    },batch.map(([s,v])=>[s,v.labels.length,Object.values(v.probes).flatMap(a=>a.filter((_,i)=>!(i%2)))]))
    const distance=(a,b)=>{
      let diff=0
      for(let i=0;i<a.length;i++)diff=Math.max(diff,Math.abs(a[i]-b[i]))
      return diff
    }
    for(const [s,v] of batch){
      const grid=Buffer.from(v.grid,'base64')
      const offsets=Object.values(v.probes).flatMap(a=>a.filter((_,i)=>!(i%2)))
      const tiles=v.labels.map(()=>Buffer.from(actual.shift(),'base64'))
      for(const [i,tile] of tiles.entries()){
        const key=s+'/'+i
        if(signatures.has(key))stats.engines=Math.max(stats.engines,distance(signatures.get(key),tile))
        else signatures.set(key,tile)
        for(let j=0;j<tiles.length;j++){
          let d=distance(grid.subarray(256*j,256*(j+1)),tile)
          const probes=v.probes[j]||[]
          for(let n=0;n<probes.length;n+=2)d=Math.max(d,Math.abs(tile[256+offsets.indexOf(probes[n])]-probes[n+1]))
          if(i===j){stats.cells++;stats.same=Math.max(stats.same,d)}
          else{stats.comparisons++;stats.nearest=Math.min(stats.nearest,d)}
        }
      }
    }
  }
  console.log(browser,JSON.stringify(stats))
  assert(stats.same<=4&&stats.nearest>4)
}

// Run the actual phone bundle resolver, including an old pack on first hit.
async function phone(b,versioned=false){
  const {p}=await fixture(b,false)
  try{
    const file=fs.readFileSync('public/pictos/s1100.webp')
    const old=damage.old
    let indexes=0
    const packs=[]
    await p.route('**/pictures.json*',r=>r.fulfill({json:{versions:versioned?['pack-version']:undefined,at:{'pictos/s1100.webp':[0,0,++indexes===1?old.length:file.length]}}}))
    await p.route('**/p/000.webp*',r=>{
      packs.push(r.request().url())
      return r.fulfill({body:packs.length===1?old:file,contentType:'image/webp'})
    })
    const html=fs.readFileSync('scripts/link/link.html','utf8')
    await p.addScriptTag({content:html.slice(html.indexOf('window.__HERO_BASE='),html.indexOf('// The voice comes'))})
    const ok=await p.evaluate(async()=>{
      const e='pic:1100:1'
      await P.preparePics([e])
      return P.picHere(e)&&P.cssUrl('pictos/s1100.webp').startsWith('var(')
    })
    assert(ok,JSON.stringify({indexes,packs}))
    assert.equal(indexes,2)
    assert(packs[0].endsWith('?v='+(versioned?'pack-version':meta[1100].hashes[0]))&&packs[1].includes('&retry='))
  }finally{await p.close()}
}
main().catch(e=>{console.error(e.message.slice(0,550),e.stack.split("\n").slice(-4));process.exitCode=1})
