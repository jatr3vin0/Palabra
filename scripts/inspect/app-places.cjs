// Individual, seeded UI films (never used to count a journey win).
const {chromium,webkit}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict')
const [,,o,out,list,engine='chromium']=process.argv
const viewport=o==='p'?{width:393,height:750}:{width:741,height:323}
const tests={
  title:['.pal-title button:has-text("Soy un niño")','[aria-label="Color 4"]','.pal-title button:has-text("Empezar")'],
  steps:['.pal-title button:has-text("Soy una niña")','.pal-title button:has-text("Empezar")',...['derecha','izquierda','salta','abre'].map(w=>'[data-meet] [aria-label="'+w+'"]')],
  sentences:[],
  cards:['[data-word]','[data-word]','[data-word]'],
  world:['[data-place="4"]','[data-place="2"]','[aria-label="Volver"]'],
  shop:['[data-slot=sword]','[data-slot=helmet]','[data-slot=shield]'],
  full:['[data-slot=sword]','[data-slot=breastplate]'],
  'armor-boy':['[data-slot=sword]','[data-slot=shield]','[data-slot=breastplate]','[data-slot=belt]','[data-slot=shoes]','[data-slot=helmet]'],
  'armor-girl':['[data-slot=sword]','[data-slot=shield]','[data-slot=breastplate]','[data-slot=belt]','[data-slot=shoes]','[data-slot=helmet]'],
  arrival:['[aria-label=Abrir]','button:has-text("Genial")','[data-stage=result] .pal-next','.pal-next'],
  gate:[],palace:['[aria-label=Armadura]'],village:[],settings:['[data-option=music]','[data-option=music]','[data-option=effects]','[data-option=effects]','[data-voice-speed]','.pal-card button:has-text("Mando")','.pal-card button:has-text("Borrar progreso")','dialog button:has-text("Volver")'],
  chest:['[aria-label=Abrir]','button:has-text("Genial")'],
  parent:[...('1234')].map(d=>'.pal-card button:text-is("'+d+'")').concat('[data-keep=page]'),
  villageWin:['[aria-label=Abrir]','button:has-text("Genial")'],
  adventure:['[data-adventure] section:first-child > button:first-of-type','[data-adventure] .pal-next'],
  adventureWin:['[aria-label=Abrir]','button:has-text("Genial")'],
  win:['[aria-label=Abrir]','button:has-text("Genial")','[data-coins]'],lose:[],daily:[],album:['[data-album-prev]','[data-album-next]','[data-ink]','[data-journey=album] .pal-next'],collection:['[data-collected]:first-of-type','[data-collected]:nth-child(2)','[data-preview]','[data-more-cards]','[data-album-next]'],station:['[data-game].pal-next'],road:[],cross:[],forge:[],bakery:['[data-food=pan] [data-line]','[data-buy=pan]','[data-buy=miel]','[data-buy=queso]'],letter:[],rest:[],missions:['[data-mission-next]','[data-mission-prev]','[data-mode="1"]','[data-mode="2"]','[data-mode="0"]','[data-mission="parejas:libre"]','[data-topic]:nth-child(2)','[data-journey=missions] .pal-next'],league:['[data-standing]','[data-standing]','[data-journey=league] .pal-next'],camino:['[data-units]','[data-journey=progress] [data-close]','[data-practice]','[data-journey=progress] [data-close]','[data-journey=progress] .pal-next'],picker:['[data-suggestion]:first-child'],celeste:[],visitor:[]
}
async function main(){
 const b=await ({chromium,webkit})[engine].launch(),errors=[]
 const names=Object.fromEntries(Object.values(JSON.parse(fs.readFileSync('public/voice-clips/manifest.json')).clips).flatMap(g=>Object.entries(g).map(([t,f])=>[f,t])))
 try{
 for(const k of list?list.split(','):Object.keys(tests)){
  const dir=out+'/'+k+'-'+o;fs.mkdirSync(dir,{recursive:true})
  const p=await b.newPage({viewport,isMobile:true,hasTouch:true})
  p.on('pageerror',e=>errors.push(k+' '+e.message))
  await p.addInitScript(()=>{
    window.vs=[]
    const play=HTMLMediaElement.prototype.play, known=new WeakSet()
    HTMLMediaElement.prototype.play=function(){
      if(!known.has(this)){
        known.add(this);let v
        this.addEventListener('playing',()=>{if(this.currentSrc.includes('voice-clips/'))vs.push(v={at:performance.now(),duration:this.duration/this.playbackRate,src:this.currentSrc.split('voice-clips/')[1].split('?')[0]})})
        for(const e of ['pause','ended','emptied'])this.addEventListener(e,()=>{if(v)v.end??=performance.now()})
      }
      return play.call(this)
    }
  })
  await p.goto(process.env.QUEST_URL||'http://127.0.0.1:8150/')
  await p.waitForFunction(()=>window.__quest)
  if(k==='collection'){
    const ids=await p.evaluate(()=>__quest.words.slice(0,8).map(w=>w.id))
    await p.addInitScript(ids=>{
      const words=Object.fromEntries(ids.map(id=>[id,{col:1,g:[],h:[]}]))
      localStorage.setItem('palabra.quest.engage.v1',JSON.stringify({v:1,words}))
    },ids)
    await p.waitForLoadState("networkidle")
    await p.reload()
    await p.waitForFunction(()=>window.__quest)
  }
  if(!['title','steps'].includes(k)){
    await p.evaluate(([k,o])=>{
      const q=__quest,s=q.save(); s.gender=o==='l'?'girl':'boy';s.stage=1;s.coins=k==='shop'?0:340
      if(k.startsWith('armor-'))s.gender=k.slice(6)
      if(k==='full'||k.startsWith('armor-'))s.gear={sword:8,shield:8,helmet:8,shoes:8,belt:8,breastplate:8}
      q.setRoute(k.startsWith('armor-')?40:k==='station'?2:3);q.closeAll();q.hub()
    },[k,o])
    await p.waitForTimeout(350)
    await p.evaluate(k=>{
      const q=__quest
      if(k==='arrival'){q.fresh(0);q.save().basics=1;q.path(0)}
      else if(k==='sentences')q.play('frases')
      else if(k==='cards'){q.save().basics=1;q.setRoute(0);q.road(0)}
      else if(k==='station')q.openStation(2)
      else if(k==='adventure')q.launch('aventura')
      else if(k==='adventureWin'){q.engage('village');q.pickLevel(0,0)}
      else if(k==='villageWin'){q.engage('village');q.play('parejas',undefined,undefined,2)}
      else if(['win','lose'].includes(k))q.play('parejas',undefined,undefined,2)
      else if(k!=='road')q.engage(k==='full'||k.startsWith('armor-')?'shop':k==='collection'?'album':k)
    },k)
    if(k==='arrival'){
      await p.waitForFunction(()=>window.__path?.win)
      await p.evaluate(()=>__path.win())
      await p.locator('[data-stage=chest]').waitFor()
    }
    if(['win','lose','villageWin','adventureWin'].includes(k)){
      await p.waitForFunction(()=>__quest.ready()&&__quest.session())
      await p.evaluate(win=>{
        const c=__quest.session()
        for(const w of __quest.words.filter(w=>['casa','hola','rojo','salta','pan','abre','derecha','izquierda'].includes(w.es))){
          c.practiced.set(w.id,{...w,right:1,wrong:w.es==='abre'?1:0})
        }
        if(win)c.progress=c.goal
        c.finish(win)
      },k!=='lose')
      await p.waitForFunction(()=>document.body.dataset.screen==='result')
      await p.locator(k!=='lose'?'[data-stage=chest]':'[data-stage=result]').waitFor()
    }
  }
  const t0=await p.evaluate(()=>performance.now()),frames=[]
  async function capture(tap=''){
    if(k.startsWith('armor-')){
      const [gender,gear,coins]=await p.evaluate(()=>{const s=__quest.save();return [s.gender,s.gear,s.coins]})
      assert.equal(gender,k.slice(6))
      assert.deepEqual(gear,{sword:8,shield:8,helmet:8,shoes:8,belt:8,breastplate:8})
      assert.equal(coins,340)
      assert.equal(await p.locator('[data-slot]').count(),6)
      // Before selecting a piece the hammer leads to the palace. A selected
      // max-tier piece must have no purchase action.
      assert.equal(await p.locator('[data-slot] img[src*="mkhammer"]').count(),0)
      if(frames.length>1){
        assert.equal(await p.locator('[data-slot][aria-pressed=true]').count(),1)
        assert.equal(await p.locator('[data-forge]').count(),0)
      }else assert.equal(await p.locator('[data-forge] img[src*="pbcastle"]').count(),1)
    }
    const file=(frames.length+1)+'.jpg',at=await p.evaluate(()=>performance.now())
    await p.screenshot({path:dir+'/'+file,quality:80})
    frames.push({file,at,tap,screen:k})
  }
  await p.waitForTimeout(180);await capture()
  if(k==='village'){
    for(let i=0;i<2;i++){
      for(let j=0;j<2;j++){await p.waitForTimeout(1750);await capture()}
      const [x,y,word]=await p.evaluate(i=>{
        const scene=__quest.scene(),o=scene.v.objs[i],wide=innerWidth>innerHeight
        const scale=wide?innerHeight/640:innerWidth/720
        return [innerWidth/2+(o.x-360-(wide?scene.aside:0))*scale,(o.y-scene.top(innerHeight/scale))*scale,o.es]
      },i)
      await capture(word)
      await p.touchscreen.tap(x,y)
      await p.waitForTimeout(220);await capture()
      assert.equal(await p.evaluate(()=>__quest.scene().found),i+1)
    }
  }
  for(const sel of tests[k]){
    await p.waitForTimeout(k==='parent'?420:1350)
    const el=p.locator(sel).last()
    if(k==='steps'&&sel.startsWith('[data-meet]'))await p.locator('[data-now='+sel.split('aria-label=')[1]).last().waitFor({timeout:4500})
    await el.waitFor({state:'visible',timeout:4000})
    await capture(await el.evaluate(e=>e.ariaLabel||e.innerText))
    await el.tap({timeout:3500})
    await p.waitForTimeout(190);await capture()
    if(k.startsWith('armor-')){
      assert.equal(await el.getAttribute('aria-pressed'),'true',sel)
      // Let the child hear each full name and material. Capture while the pilgrim is moving.
      const label=await el.getAttribute('aria-label')
      for(let n=0;n<4;n++){
        const voice=await p.evaluate(()=>vs.at(-1))
        if(voice?.end&&names[voice.src]?.startsWith(label))break
        await p.waitForTimeout(1640);await capture()
      }
      const voice=await p.evaluate(()=>vs.at(-1))
      assert.ok(voice?.end&&names[voice.src]?.startsWith(label)&&voice.end-voice.at+120>=voice.duration*1000,label)
    }
  }
  for(let i=0;i<(k==='gate'?5:2);i++){await p.waitForTimeout(1790);await capture()}
  const data=await p.evaluate(()=>({voices:vs,sounds:__quest.sounds,route:__quest.route(),phase:document.querySelector('[data-meet]')?.dataset.meet}))
  for(const v of data.voices)v.text=names[v.src]||v.src
  fs.writeFileSync(dir+'/film.json',JSON.stringify({t0,frames,...data}))
  if(k==='settings'){
    for(const line of ['Ajustes','Música: SÍ','Música: NO','Sonidos apagados','Sonidos activados','Voz lenta','Mando con flechas']){
      const src=require('../../public/voice-clips/manifest.json').clips.narrator[line]
      assert.ok(src&&data.voices.some(v=>v.src===src&&v.end),line+' '+data.voices.map(v=>v.text))
    }
  }
  if(k==='bakery'){
    assert.deepEqual(await p.evaluate(()=>[__quest.save().bag,__quest.save().coins]),[['pan','miel','queso'],305])
    for(const line of ['la cena','El pan','miel','El queso','¡Gracias!'])assert.ok(data.voices.some(v=>v.text===line&&v.end&&v.end-v.at+120>=v.duration*1000),line)
  }
  if(k==='album'){
    for(const line of ['Mi álbum','Las cartas repetidas se vuelven tinta.'])assert.ok(data.voices.some(v=>v.text===line&&v.end&&v.end-v.at+120>=v.duration*1000),line)
    assert.equal(await p.locator('[data-journey=album]').count(),0)
  }
  if(k==='sentences'){
    assert.equal(data.voices.length,1,'one call for the sentence')
    const v=data.voices[0]
    assert.ok(v.end&&v.end-v.at+120>=v.duration*1000,'complete sentence')
    assert.equal(await p.locator('[data-meet=sentence]').count(),0)
  }
  if(k==='camino'){
    for(const line of ['Mi camino.','Niveles','Palabras difíciles'])assert.ok(data.voices.some(v=>v.text===line&&v.end&&v.end-v.at+120>=v.duration*1000),line)
    assert.equal(await p.locator('[data-journey=progress]').count(),0)
  }
  if(k==='missions'){
    assert.ok(data.voices.some(v=>v.text==='Misiones.'&&v.end), 'introduce missions')
    assert.equal(await p.locator('[data-journey=missions]').count(),0)
    assert.ok(data.phase||await p.evaluate(()=>!!__quest.session()),'start mission')
  }
  if(k==='league'){
    for(const line of ['Liga.','Peregrinos fantasma'])assert.ok(data.voices.some(v=>v.text===line&&v.end&&v.end-v.at+120>=v.duration*1000),line)
    assert.equal(await p.locator('[data-journey=league]').count(),0)
    assert.ok(data.phase||await p.evaluate(()=>!!__quest.session()||!!window.__path))
  }
  if(k==='adventure'){
    assert.ok(data.voices.some(v=>v.text==='La Pradera'&&v.end&&v.end-v.at+100>=v.duration*1000),'play world name')
    assert.ok(data.phase,'level opens its lesson')
  }
  if(k==='title')assert.equal(data.phase,'basics')
  if(['win','lose','villageWin','adventureWin'].includes(k)){
    const cue=data.voices.find(v=>v.text===(k==='lose'?'¡Casi!':'¡Excelente!'))
    assert.ok(cue?.end && cue.end-cue.at+120>=cue.duration*1000,k+' needs a complete result cue')
    if(k==='win')assert.ok(data.voices.some(v=>v.text.includes('monedas')), 'coin total must play')
    assert.equal(await p.locator('[data-stage=result] .pal-next').count(),1,k+' needs one next step')
  }
  if(['win','lose'].includes(k))assert.equal(await p.locator('[data-stage=result]').count(),1)
  if(k==='world')assert.equal(data.route,3)
  console.log(k,frames.length,data.voices.length)
  await p.close()
 }
 assert.deepEqual(errors,[])
 }finally{await b.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
