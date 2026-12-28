// From the repo root: QUEST_URL=http://127.0.0.1:8150/ node scripts/inspect/app-film.cjs p ../before-p [seconds]
// Road inputs come from PATHS (path-doors checkout) or the local origin/codex-paths ref.
// Real clock, real media, fresh profile. No lesson, win, reward or save is injected.
const fs = require('fs'), pw = require('playwright'), z = require('zlib')
const [,, o, dir, limit='3600'] = process.argv, engine = process.env.BROWSER || 'chromium'
// TRIP=1 records finer frames around changes, through arrival at place four.
// Seed 24 matches the recorded road controls in the paths inspector.
const trip=!!process.env.TRIP, hands=!!process.env.HANDS
const land = o === 'l', viewport = land ? { width:741,height:323 } : { width:393,height:750 }
const read = f => {
  const file = 'road-game/camino/'+f
  return process.env.PATHS ? fs.readFileSync(process.env.PATHS+'/'+file) :
    require('child_process').execFileSync('git',['show','origin/codex-paths:'+file],{maxBuffer:10e6})
}
const clips = JSON.parse(fs.readFileSync('public/voice-clips/manifest.json')).clips
const names = Object.fromEntries(Object.values(clips).flatMap(group=>Object.entries(group).map(([s,f])=>[f,s])))
const url = process.env.QUEST_URL || 'http://127.0.0.1:8150/'
async function film() {
  fs.mkdirSync(dir,{recursive:true})
  const b = await pw[engine].launch(), p = await b.newPage({viewport, isMobile:true, hasTouch:true})
  // First two roads highlight a direction. Later platform courses rely on
  // free movement, so replay their recorded input against its original layout.
  if(process.env.HOUR) await p.addInitScript(require('../qa/course-layout.cjs'))
  const errs=[]
  p.on('pageerror',e=>{console.error(e.message); errs.push(e.message)})
  await p.addInitScript(()=>{
    window.__palabraQA=true
    const play=HTMLMediaElement.prototype.play, seen=new WeakSet()
    window.voices=[]; window.actions=[]; window.prompts=[]
    HTMLMediaElement.prototype.play=function(){
      if(!seen.has(this)){
        seen.add(this)
        let v
        const end=()=>{if(v){v.end=performance.now();v=null}}
        this.addEventListener('playing',()=>{
          end()
          if(!this.currentSrc.includes('voice-clips/'))return
          v={at:performance.now(),src:this.currentSrc.split('voice-clips/')[1].split('?')[0],duration:this.duration/this.playbackRate}
          voices.push(v)
        })
        for(const e of ['ended','pause','emptied','error']) this.addEventListener(e,end)
      }
      return play.call(this)
    }
  })
  try{
    if(!hands)await p.addInitScript(require('../qa/course-layout.cjs'))
    else await p.addInitScript(()=>{
      const original=Element.prototype.setPointerCapture
      Element.prototype.setPointerCapture=function(id){if(id!==91&&id!==92)return original.call(this,id)}
    })
    await p.addInitScript(seed=>window.__pathSeed=seed,trip?24:1)
    await p.goto(url); await p.waitForFunction(()=>window.__quest)
    const t0=await p.evaluate(()=>performance.now())
    const frames=[], sounds=new Map(), save=async()=>{
      const r=await p.evaluate(()=>({voices,actions,prompts,route:__quest.route(),stops:__quest.save().stops,log:window.__palabraAudio}))
      for(const v of r.voices)v.text=names[v.src]||v.src
      fs.writeFileSync(dir+'/film.json',JSON.stringify({t0,frames,sounds:[...sounds.values()],...r,errs}))
    }
    let due=t0, prev='', since=t0, last=0, path=0, shot=0, nextFrame=0, lastDetail='', change=0
    // These are touches on the visible phone only. Never advance the save to get past a stuck replay.
    const touch=async(x,y,label,screen)=>{
      const file=(++shot)+'.jpg'
      await p.screenshot({path:dir+'/'+file,quality:65,timeout:8000})
      frames.push({file,at:await p.evaluate(()=>performance.now()),screen,tap:label})
      await p.touchscreen.tap(x,y)
    }
    let currentTask='',lastChange=t0,retry=0
    while(true){
      const s=await p.evaluate(skip=>{
        const q=__quest, m=[...document.querySelectorAll('[data-meet]')].at(-1), stage=[...document.querySelectorAll('[data-stage]')].at(-1)?.dataset.stage
        const beat=document.querySelector('[data-beat]')?.dataset.beat
        const road=document.querySelector('[data-path]')?.dataset.path
        const c=q.session(), game=c&&!c.over&&!road&&!m&&document.body.dataset.screen==='play'
        if(game&&window.game_!==c){window.game_=c;window.count_=(window.count_||0)+1}
        const btns=[...document.querySelectorAll('button,[role=button]')]
        if(skip){
          const stamp=(type,word,source)=>{
            const id=type+' '+word+' '+source
            if(word&&id!==window.lastPrompt){prompts.push({at:performance.now(),type,word,source});window.lastPrompt=id}
          }
          if(m)stamp(m.dataset.meet==='find'?'ask':'show',m.dataset.now,m.dataset.meet)
          else if(game&&c.cur){
            const intro=c.curStage===0&&['w2p','w2e'].includes(c.curMode)
            stamp(intro?'show':'ask',c.cur.es,c.def.id+' '+c.curMode+' '+c.curStage)
          }else if(road&&window.__path?.run){
            const st=__path.run.state()
            if(!st.portal)stamp(st.fresh?'show':'task',st.word,'road '+road+' '+st.task)
          }
        }
        const target=skip&&m&&m.querySelector('[data-skip]')|| (m ? m.dataset.meet==='basics'?m.querySelector('[aria-label="'+m.dataset.now+'"]'):m.dataset.meet==='see'?m.querySelector('[data-word]'):m.dataset.meet==='recap'?m.querySelector('[data-match="'+m.dataset.now+'"]'):m.dataset.meet==='find'?m.querySelector('[data-find="'+m.dataset.now+'"]'):null :
          stage==='chest'&&!document.querySelector('[data-stage=result]')?btns.find(x=>x.ariaLabel==='Abrir'||x.innerText.includes('Genial')) :
          document.querySelector('.pal-title')?btns.find(x=>x.matches('.pal-title button')&&(q.save().gender||document.querySelector('.pal-title .pal-next')?x.innerText.includes('Empezar'):x.innerText.includes('niña'))) :
          document.querySelector('[data-stage=result] .pal-next')||document.querySelector('.pal-next'))
        const r=target?.getBoundingClientRect()
        const visible=r&&target.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
        return {now:performance.now(),stage,beat, task:road&&window.__path?.run?.state().task, road:+road||0,ready:!!window.__path?.run?.debug&&window.__path!==window.lastPath, game:game&&q.ready()?window.count_:0,
          screen:m?[m.dataset.meet,m.dataset.now].join(' '):stage||road&&'road '+road||game&&c.def.id||document.body.dataset.screen,
          label:target?.ariaLabel||target?.dataset.word||target?.dataset.find||target?.innerText.split('\n')[0],
          point:visible&&[r.x+r.width/2,r.y+r.height/2], events:actions.splice(0),sounds:q.sounds.slice(-40),
          word:game?c.cur?.es:'',route:q.route(),wins:Object.values(q.save().stops||{}).reduce((a,b)=>a+b,0)}
      },!!process.env.SKIP)
      for(const e of s.sounds)sounds.set(e.at+e.name,e)
      const t=(s.now-t0)/1000, id=s.screen+' '+(s.label||'')
      if(id!==prev){console.log(t.toFixed(1),id,s.route,s.wins);prev=id;since=s.now;await save()}
      if(!s.road)path=0
      if(s.road&&s.ready&&s.road!==path){
        const k=s.road-1
        let tape
        try { tape=read('replays/paired/'+k+'.gz') } catch { tape=read('replays/'+k+'.gz') }
        const rows=JSON.parse(z.gunzipSync(tape)), extra=JSON.parse(read('journeys/controls.json'))[k]
        await p.evaluate(([rows,extra,audit,market,hands])=>{
          window.lastPath=__path
          const run=__path.run,d=run.debug()
          // Road 3's older input recording walks into a stone. The current game also
          // needs an Action press before pushing. Time that press on the physics tick.
          if(market&&!hands){
            const game=d.game,step=game.step
            let selected=-1
            game.step=function(...args){
              const goal=game.goal(),s=d.s
              if(!s.done&&!s.delay&&!s.phase&&goal?.[3]==='push'&&s.n!==selected&&Math.abs(s.x-goal[0])<1.18&&Math.abs(s.y-goal[1])<1){
                selected=s.n
                run.input.setDown(true);run.input.setDown(false)
                actions.push({at:performance.now(),tap:'action'})
              }
              return step.apply(this,args)
            }
          }
          if(audit){
            const host=__path.link.config.host,gates=host.gates
            host.gates=(...args)=>{
              const batch=gates(...args)
              window.gateQueue=batch.map(({es,fresh})=>({word:es,fresh}))
              return batch
            }
          }
          // Observe discrete jumps/actions as the game's replay consumes them.
          const watch=a=>{a.map=f=>{const list=Array.prototype.map.call(a,f);list.shift=function(){
            const row=Array.prototype.shift.call(this)
            if(row[0]<0||row.length<=2)actions.push({at:performance.now(),tap:row[0]<0?'action':'jump'})
            return row
          };return list};return a}
          if(!hands)d.script(watch(rows),watch(extra))
          const held={},since={},wanted={}
          function thumb(id,name){
            const now=performance.now()
            if(wanted[id]!==name){wanted[id]=name;since[id]=now}
            const age=now-since[id],cycle=name==='Saltar'?800:600
            const down=name&&age>=350&&(id===91||(age-350)%cycle<cycle-100)
            const send=(o,type)=>o.el.dispatchEvent(new PointerEvent(type,{pointerType:'touch',pointerId:id,bubbles:true,cancelable:true,clientX:o.x}))
            const previous=held[id]
            if(previous&&(!down||previous.name!==name||!previous.el.isConnected)){
              send(previous,'pointerup');delete held[id]
            }
            if(!down||held[id])return
            const cell=document.querySelector('[data-path] [aria-label="'+name+'"].pal-lit')
            if(!cell)return
            const r=cell.getBoundingClientRect()
            held[id]={name,x:r.x+r.width/2,el:id===91?cell.parentElement:cell}
            send(held[id],'pointerdown')
            actions.push({at:now,tap:name})
          }
          const host=__path.link.config.host,pair=host.pair
          let fork,attempt=0
          host.pair=(...args)=>{
            const options=pair(...args)
            fork={at:performance.now(),side:options[0]?.right?-1:1,es:args[0]}
            return options
          }
          let wait=false,portal,last=0,phase
          function drive(){
            if(!document.querySelector('[data-path]')||__path.run!==run)return
            const {cards}=run.debug(),po=d.portal(),now=performance.now()
            if(cards?.pending()&&now-last>1100){last=now;actions.push({at:now,tap:'card '+cards.solve()});cards.answer(cards.solve())}
            if(audit&&po&&phase!==po.s.phase){
              const gate=window.gateQueue?.[0]
              if(gate&&po.s.phase==='learn'&&gate.fresh)prompts.push({at:now,type:'show',word:gate.word,source:'gate'})
              if(gate&&po.s.phase==='fly'){prompts.push({at:now,type:'ask',word:gate.word,source:'gate'});gate.active=true}
              if(gate?.active&&phase==='fly'&&po.s.phase!=='fly')window.gateQueue.shift()
            }
            phase=po?.s.phase
            if(po&&po.s.phase==='fly'){
              const x=po.solve()+1
              if(portal!==po||x!==window.lane_){actions.push({at:now,tap:'lane '+(x+1)});portal=po;window.lane_=x}
              po.pointer(120+240*x,700,false)
            }
            if(run.state().picking&&fork&&now-fork.at>1900&&now-attempt>500){
              attempt=now
              run.steer(fork.side)
              actions.push({at:now,tap:'fork '+fork.es})
            }
            if(hands){
              const lit=(...a)=>a.find(name=>document.querySelector('[data-path] [aria-label="'+name+'"].pal-lit'))
              const walk=!run.state().picking&&!po&&!run.state().busy
              thumb(91,walk&&lit('Derecha','Izquierda','Adelante'))
              thumb(92,walk&&lit('Saltar','Acción'))
            }
            const w=run.state().waiting&&!run.state().picking
            if(w!==wait){wait=w;dispatchEvent(new KeyboardEvent(w?'keydown':'keyup',{key:'ArrowRight'}));if(w)actions.push({at:now,tap:'right'})}
            requestAnimationFrame(drive)
          }
          drive()
        },[rows,extra,!!process.env.SKIP,k===2,hands&&(!process.env.HOUR||k<2)]);path=s.road
      }
      const age=s.now-since
      const detail=(s.screen.split(' ')[0])+' '+(s.beat||'')+' '+s.route+' '+s.wins
      if(detail!==lastDetail){change=s.now;lastDetail=detail;nextFrame=s.now}
      const near=trip && (s.now-change<1850 || ['hub','result','chest','title'].includes(s.screen))
      const arrived=trip&&s.route===3&&s.screen==='hub'&&s.label
      const tap=!arrived&&s.point&&age>1200&&s.now-last>1450
      const solve=s.game&&age>850&&s.now-last>650
      if(s.now>=due||tap||solve||s.events.length||near&&s.now>=nextFrame){
        nextFrame=s.now+215
        const file=(++shot)+'.jpg'
        const action=await p.evaluate(({solve,word})=>{
          if(!solve)return ''
          const c=__quest.session()
          if(!c||c.over)return ''
          if(c.scene.listening?.())c.scene.resume()
          __quest.solve()
          return 'solve '+(word||'')
        },{solve,word:s.word})
        if(tap){
          await p.mouse.move(...s.point);await p.mouse.down()
          const hold=s.screen.startsWith('basics')&&/derecha|izquierda/.test(s.label)&&!process.env.QUICK?1150:92
          setTimeout(()=>p.mouse.up().catch(()=>{}),hold)
        }
        await p.screenshot({path:dir+'/'+file,quality:65,timeout:8000})
        frames.push({file,at:s.now,screen:s.screen,...(trip?{route:s.route,wins:s.wins,beat:s.beat,near}:{}),tap:tap?s.label:action,events:s.events})
        if(tap||solve)last=s.now
        if(s.now>=due)due+=2000
        if(shot%10===0)await save()
      }
      if((arrived&&age>2500)||t>=+limit || (!trip&&s.wins>=6&&s.route>=2&&age>1050&&!process.env.HOUR)){await save();break}
      if(age>16000&&shot%10===0){
        fs.writeFileSync(dir+'/state.json',JSON.stringify(await p.evaluate(()=>({
          buttons:[...document.querySelectorAll('button')].map(b=>[b.ariaLabel,b.innerText]),game:__quest.session()?.def?.id,word:__quest.session()?.cur?.es,stage:document.body.dataset.screen
        }))))
      }
      const step=s.road+' '+s.task
      if(step!==currentTask){lastChange=s.now;currentTask=step}
      if(process.env.SKIP&&s.road===3&&s.now-lastChange>(retry?45000:95000)){
        lastChange=s.now
        await touch(31,48,'Salir',s.screen)
        await p.waitForTimeout(530)
        if(await p.evaluate(()=>document.body.dataset.screen==='hub')){
          const field=retry%2===1
          const xy=field?(land?[114,204]:[249,641]):(land?[279,135]:[151,489])
          await touch(...xy,'touch '+xy,'hub')
          await p.waitForTimeout(field?1280:600)
          const options=p.locator('button[data-game]')
          if(await options.count()){
            const el=options.nth(Math.floor(retry/2)%await options.count())
            await el.scrollIntoViewIfNeeded()
            const r=await el.boundingBox()
            if(r)await touch(r.x+r.width/2,r.y+r.height/2,await el.getAttribute('data-game'),'hub')
          }
          retry++
        }
        continue
      }
      // Write requests by renaming a complete file into place. If a writer is still
      // filling it, wait for the next poll instead of losing the entire playthrough.
      if(fs.existsSync(dir+'/tap.json')){
        const raw=fs.readFileSync(dir+'/tap.json','utf8').trim()
        if(raw.endsWith(']')){
          const [x,y]=JSON.parse(raw)
          fs.renameSync(dir+'/tap.json',dir+'/tap-'+shot+'.json')
          await touch(x,y,'touch '+x+','+y,s.screen)
        }
      }
      if(fs.existsSync(dir+'/peek')){
        fs.renameSync(dir+'/peek',dir+'/peek-'+shot)
        await save()
        await p.screenshot({path:dir+'/now.jpg'})
        fs.writeFileSync(dir+'/now.json',JSON.stringify(await p.evaluate(()=>({
          buttons:[...document.querySelectorAll('button')].filter(x=>x.offsetWidth).map(b=>[b.ariaLabel,b.innerText.slice(0,24),Math.round(b.getBoundingClientRect().x+b.getBoundingClientRect().width/2),Math.round(b.getBoundingClientRect().y+b.getBoundingClientRect().height/2)]),
          path:window.__path?.run?.state(),game:__quest.session()?.def?.id,screen:document.body.dataset.screen
        }))))
      }
      if(age>180000&&!s.game&&!s.road){await save();throw Error('stalled '+id)}
      await p.waitForTimeout(s.road?62:92)
    }
    if(trip){
      const assert=require('node:assert/strict')
      const last=frames.at(-1)
      assert.deepEqual([last.route,last.wins,last.screen],[3,6,'hub'],'did not arrive at fourth place')
      assert.deepEqual([...new Set(frames.filter(f=>f.screen.startsWith('road ')).map(f=>f.screen))],['road 1','road 2','road 3'])
      assert.deepEqual([...new Set(frames.filter(f=>f.screen==='result').map(f=>[f.route,f.wins].join('/')))],
        ['1/0','1/1','1/2','1/3','2/3','2/4','2/5','2/6','3/6'])
      if(frames.some(f=>f.beat)){
        for(let i=1;i<=3;i++){
          const stops=frames.filter(f=>f.route===i&&f.screen==='hub')
          const n=(i-1)*3
          assert.deepEqual([...new Set(stops.filter(f=>!f.beat).map(f=>f.wins))],i===3?[n]:[n,n+1,n+2,n+3])
          assert.ok(stops.some(f=>f.beat==='arrival'))
          if(i<3)assert.ok(stops.some(f=>f.beat==='unlock'&&f.wins===n+3))
        }
      }
    }
    if(errs.length)throw Error(errs.join(', '))
  }finally{await b.close()}
}
film().catch(e=>{console.error(e);process.exitCode=1})
