import {pictureSets} from './pictures.ts'
import {wrongAnswer} from './armor.ts'
import {ink} from './art.ts'

// Gestures use screen coordinates. A different gesture is a committed answer.
export const handSigns:Record<string,string>={
 'mira':'up','dobla':'left','espera':'hold','toca':'tap','sigue':'right','cruza':'right',
 'arriba':'up','abajo':'down','izquierda':'left','derecha':'right','saltar':'up','subir':'up','bajar':'down'
}
const motions:Record<string,string>={up:'↑',down:'↓',left:'←',right:'→',hold:'✋',tap:'☝️'}
type StudyWord={es:string,en:string,pictures:string[]}
export function studyDeck(course:any,gloss:Record<string,string>){
 const tasks=course.words??course.sections.flatMap((s:any)=>s.words)
 return tasks.map(([es]:string[],n:number):StudyWord=>{
  const pictures=pictureSets[course.id]?.[n]?.split(' ')??[]
  return {es,en:({nada:'swims · also “nothing”',tarde:'afternoon · also “late”',piso:'floor · also “apartment”',segundo:'second in order'} as Record<string,string>)[es]||gloss[es],pictures}
 })
}
// knows: what the host's learning engine already knows about the player. A known word needs no teaching card, so cards fade as Spanish grows.
/** Inside the app nothing is written that cannot be heard: the cards show pictures and the spoken word, no English and no silent instruction. */
export const cardStyle={heardOnly:false}
export function recognition(game:any,deck:StudyWord[],emit:(k:string,v?:any)=>void,random=Math.random,knows:(es:string)=>boolean=()=>false){
 const s=game.s
 let rested=-1
 let unlocked=-1,queue:{index:number,teach:boolean}[]=[],faces:string[]=[],shown=false
 const learned=new Set<number>()
 const current=()=>deck[queue[0].index]
 function deal(){
  shown=false
  if(!queue.length){unlocked=s.n;faces=[];return}
  faces=current().pictures.slice(0,queue[0].teach?1:3)
  for(let i=faces.length-1;i>0;i--){
   const j=Math.floor(random()*(i+1));[faces[i],faces[j]]=[faces[j],faces[i]]
  }
 }
 function pending(){
  if(s.done||unlocked===s.n)return false
  if(!queue.length){
   const n=deck.findIndex(w=>w.es===game.task()[0])
   if(n<0||deck[n].pictures.length!==3)throw Error('Missing lesson: '+game.task()[0])
   if(!learned.has(n)&&!knows(deck[n].es))queue.push({index:n,teach:true})
   // Recall an earlier instruction after intervening movement.
   const past=[...learned].filter(i=>i<n-1)
   if(past.length&&rested!==s.n)queue.push({index:past[Math.floor(random()*past.length)],teach:false})
   queue.push({index:n,teach:false})
   if(deck[n+1]?.pictures.length&&!learned.has(n+1)&&!knows(deck[n+1].es))queue.push({index:n+1,teach:true})
   deal()
  }
  return true
 }
 // Guard the actual controls, including held inputs crossing a task boundary.
 for(const name of ['step','jump','down']){
  const input=game[name]
  game[name]=(...args:any[])=>{if(!pending())return input(...args)}
 }
 function answer(i:number){
  if(!pending()||!faces[i])return
  if(faces[i]!==current().pictures[0]){
   shown=true
   const es=current().es
   if(es!==game.task()[0])emit('missedPast',es)
   if(es===game.task()[0]){s.reported.push(false);emit('report',[s.n,false])}
   wrongAnswer(s,emit,es)
   return
  }
  learned.add(queue.shift()!.index)
  deal()
 }
 function gesture(direction:string){
  if(!pending()||queue[0].teach||!handSigns[current().es])return
  const right=handSigns[current().es]===direction
  answer(faces.findIndex(x=>(x===current().pictures[0])===right))
 }
 function hint(){if(!shown&&!queue[0].teach&&s.hints>0){s.hints--;shown=true;emit('hinted',current().es)}}
 return {pending,answer,gesture,hint,/** test hook */solve:()=>queue.length?faces.indexOf(current().pictures[0]):-1,/** a portal has just asked a word: skip the look-back card this time */rest(){rested=s.n},view(){
  const w=current()
  return {word:w.es,gesture:handSigns[w.es],teaching:queue[0].teach,meaning:shown||queue[0].teach?w.en:'',faces,
   reveal:shown?faces.indexOf(w.pictures[0]):-1,lives:s.lives,hints:s.hints}
 }}
}

// One responsive control surface for the standalone game and the embedded host.
export function studyScreen(model:ReturnType<typeof recognition>,say:(word:string)=>void,reset:()=>void,resume:()=>void,leave?:()=>void){
 const panel=document.createElement('dialog')
 panel.className='word-trial'
 panel.style.cssText='position:fixed;inset:0;margin:auto;width:min(92vw,520px);padding:0;border:1px solid #ffc96099;border-radius:22px;background:#102d37;color:#fff7db;text-align:center;font:700 clamp(16px,3.7vmin,22px) system-ui;box-shadow:0 0 0 120vmax #061923ff;max-height:98dvh;box-sizing:border-box'
 panel.oncancel=e=>e.preventDefault()
 panel.style.background='radial-gradient(ellipse at 50% 110%,#225d61,#0e2836 88%)'
 panel.style.boxShadow='0 0 0 120vmax #061923, inset 0 0 0 4px #ffffff0a, inset 0 0 0 5px #ffc96030'
 // Inside a page the path stays visible behind the card. The card is modal, so it carries its own way out.
 if(leave){panel.style.background='linear-gradient(160deg,#122a6cf2,#0a1240f2)';panel.style.borderColor='#7fe9ff';panel.style.boxShadow='0 0 0 120vmax #0508209c, 0 0 46px #35e8ff73'}
 function button(title:string,fn:()=>void){
  const b=document.createElement('button')
  b.type='button';b.textContent=title
  b.style.cssText='position:static;margin:0;min-height:44px;min-width:44px;border-radius:14px;border:1px solid #ffffff42;padding:5px 9px;font:inherit;color:#fff5cb;background:#214855;touch-action:manipulation'
  b.onclick=fn
  return b
 }
 function hide(){if(panel.open)panel.close();panel.remove()}
 let lastHearts=0
 function paint(){
  if(!model.pending()){hide();reset();resume();return}
  const v=model.view()
  const top=document.createElement('div'),row=document.createElement('div'),caption=document.createElement('div')
  top.style.cssText='display:flex;align-items:center;justify-content:space-between;padding:6px 10px;gap:4px'
  const heart=document.createElement('span')
  heart.style.cssText='color:#ff8681;white-space:nowrap;font-size:clamp(13px,4vw,19px)';heart.textContent='♥'.repeat(v.lives)
  const replay=button('♪ '+v.word,()=>say(v.word))
  replay.style.overflowWrap='anywhere'
  top.append(heart,replay)
  if(!v.teaching&&v.hints&&v.reveal<0)top.append(button('?',()=>{model.hint();paint()}))
  if(leave){const out=button('✕',leave);out.setAttribute('aria-label','Salir');top.prepend(out)}
  row.style.cssText='display:flex;gap:2%;justify-content:center;padding:4px 3% 10px'
  caption.style.cssText='padding:4px 6px 10px;font-size:.85em'
  caption.textContent=cardStyle.heardOnly?'👆':v.teaching?v.meaning+'   ·   Toca el dibujo':v.reveal>=0?v.meaning:'Elige'
  for(const [i,image] of v.faces.entries()){
   const b=button('',()=>{model.answer(i);paint()})
   b.setAttribute('aria-label',v.teaching?'Continuar':'Opción '+(i+1))
   b.style.cssText+=';width:min(32%,36dvh);aspect-ratio:1;display:grid;place-items:center;padding:2%;background:radial-gradient(circle at 50% 36%,#fffce5,#edc188);border:3px solid '+(v.reveal===i?'#31efbb':'#ffdf95')
   if(v.reveal>=0&&v.reveal!==i)b.style.opacity='.38'
   const c=document.createElement('canvas');c.width=c.height=240;c.style.position='static';c.style.width='100%';c.style.height='auto'
   const ctx=c.getContext('2d')!
   if(image.startsWith(':')){
    const shape=image.slice(1)
    const scale=['door','window','pine'].includes(shape)?.74:['bell','crown','helm','hat','dove','fish','duck','carrot','plant','bee','butterfly','mosquito','flower','cheese','bread','egg','grape','apple','orange'].includes(shape)?1.65:1.12
    ctx.translate(120,178);ctx.scale(scale,scale);ink(ctx).draw(shape)
   }else{
    ctx.font='132px "Apple Color Emoji","Noto Color Emoji",system-ui'
    ctx.textAlign='center';ctx.textBaseline='middle'
    ctx.translate(120,124)
    const scale=Math.min(1,226/ctx.measureText(image).width);ctx.scale(scale,scale)
    ctx.fillText(image,0,0)
   }
   b.append(c);row.append(b)
  }
  if(v.gesture){
   const sign=motions[v.gesture]
   if(v.teaching)caption.textContent=cardStyle.heardOnly?sign+'  👆':v.meaning+' · '+sign+' · Continuar'
   else{
    const pad=button('↔   ↕   ☝️   ✋',()=>{})
    pad.style.cssText+=';width:94%;height:min(27dvh,148px);font-size:26px;touch-action:none'
    let p:{x:number,y:number,t:number,id:number}|undefined
    function act(m:string){model.gesture(m);paint()}
    pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);p={x:e.clientX,y:e.clientY,t:e.timeStamp,id:e.pointerId}}
    pad.onpointerup=e=>{
     if(!p||p.id!==e.pointerId)return
     const x=e.clientX-p.x,y=e.clientY-p.y
     act(Math.max(Math.abs(x),Math.abs(y))<22?(e.timeStamp-p.t>=500?'hold':'tap'):Math.abs(x)>Math.abs(y)?(x>0?'right':'left'):(y>0?'down':'up'))
     p=undefined
    }
    pad.onkeydown=e=>{
     const dir=({ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',Enter:'tap',Space:'hold'} as Record<string,string>)[e.code]
     if(dir&&!e.repeat){e.preventDefault();act(dir)}
    }
    row.replaceChildren(pad)
    caption.textContent=cardStyle.heardOnly?(v.reveal>=0?sign:'👆'):v.reveal>=0?sign+' · '+v.meaning:'Swipe, tap or hold (½ s)'
   }
  }
  if(v.teaching){
   caption.style.cursor='pointer'
   caption.onclick=()=>{model.answer(0);paint()}
  }
  panel.replaceChildren(top,row,caption)
  if(v.reveal>=0&&v.lives<lastHearts){
   heart.animate([{transform:'scale(1.5)',color:'white'},{transform:'scale(1)'}],{duration:490})
   caption.textContent='−1 ♥  ·  '+caption.textContent
  }
  lastHearts=v.lives
  if(!panel.open){document.body.append(panel);panel.showModal()}
  if(v.gesture&&!v.teaching)row.querySelector('button')?.focus()
  say(v.word)
 }
 return {hide,blocking(){
  if(!model.pending()){if(panel.open)hide();return false}
  if(!panel.open){reset();paint()}
  return true
 },get open(){return panel.open}}
}
