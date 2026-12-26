import {actionClip,clipFor,voiceBank} from './speech.ts'
import {fieldMode,fieldCourse,fieldLesson} from './field.ts'
import {studyScreen,recognition,studyDeck} from './recognition.ts'
import {burst,clearBursts,paintBursts,pathCall,shortStage} from './feedback.ts'
declare function costume(...args:any[]):void
import {trailRace,pilgrims} from './engagement.ts'
import {ink,world} from './art.ts'
import {pursuits,challengeMeter,stages,journeyGuide} from './stages.ts'
import {city} from './paths/39.ts';
import {crossing} from './paths/38.ts';
import {beulah} from './paths/37.ts';
import {trellis} from './paths/36.ts';
import {enchanted} from './paths/35.ts';
import {ravine} from './paths/34.ts';
import {tombs} from './paths/33.ts';
import {abyss} from './paths/32.ts';
import {mounts} from './paths/31.ts';
import {prison} from './paths/30.ts';
import {meadow} from './paths/29.ts';
import {garden} from './paths/28.ts';
import {saltRoad} from './paths/27.ts';
import {mine} from './paths/26.ts';
import {roofs} from './paths/25.ts';
import {trial} from './paths/24.ts';
import {fair} from './paths/23.ts';
import {inn} from './paths/22.ts';
import {cavern} from './paths/21.ts';
import {shadow} from './paths/20.ts';
import {valley} from './paths/19.ts';
import {palace} from './paths/18.ts';
import {lions} from './paths/17.ts';
import {maul} from './paths/16.ts';
import {arbor} from './paths/15.ts';
import {difficulty} from './paths/14.ts';
import {sleepers} from './paths/13.ts';
import {outfitMenu,visualTier,dressed} from './costume.ts';
import {touchInput,laneAxis} from './touch.ts';
import {hillCross} from './paths/12.ts';
import {rampart} from './paths/11.ts';
import type {ArmorInput} from './armor.ts';
import {rakeShop} from './paths/10.ts';
import {baths} from './paths/09.ts';
import {forge} from './paths/08.ts';
import {twins} from './paths/07.ts';
import {dustHall} from './paths/06.ts';
import {interpreter} from './paths/05.ts';
import {atlas,journal,saveJourney,winJourney,journeyStars} from './atlas.ts';
import {gatehouse} from './paths/04.ts';
import {sinai} from './paths/03.ts';
import {yard} from './paths/00.ts';
import {marsh} from './paths/01.ts';
import {market} from './paths/02.ts';
import {platform} from './side.ts';
import {sideView} from './side-view.ts';
const selected=new URLSearchParams(location.search);
const path=Number(selected.get('nivel')||0);
const entries=[yard,marsh,market,sinai,gatehouse,interpreter,dustHall,twins,forge,baths,rakeShop,rampart,hillCross,sleepers,difficulty,arbor,maul,lions,palace,valley,shadow,cavern,inn,fair,trial,roofs,mine,saltRoad,garden,meadow,prison,mounts,abyss,tombs,ravine,enchanted,trellis,beulah,crossing,city];
const course=entries[path]??yard;
const sideMode='spawn' in Object(course.sections[0]);
const dyePractice=course===yard&&selected.get('practica')==='rojo'&&!selected.has('reto')&&!selected.has('bot')
const workshop=course===interpreter&&selected.has('taller');
const count=workshop?5:sideMode?(course as typeof market).sections.flatMap(a=>a.words).length:(course as typeof yard).words.length;
let kit:ArmorInput={};
const seed=Number(selected.get('semilla'))||1;
function newGame(replay=false){const layout=replay?course:fieldCourse(course);return sideMode?platform(workshop?{...interpreter,sections:[interpreter.sections[4]]}:layout as typeof market,seed,emit,kit):run(layout as typeof yard,seed,emit,kit)}
import {vista} from './vista.ts';
import {run,clamp,length} from './route.ts';
const el=(id:string)=>document.getElementById(id)!;
outfitMenu(course.id);
const canvas=document.querySelector('canvas')!,ctx=canvas.getContext('2d')!;
const header=document.querySelector('header')!,panel=el('panel');
let audio:AudioContext|undefined,mute=false,active=false,w=0,h=0,acc=0,prev=0;
const keys=new Set<string>(),touch=touchInput(),swipes=new Set<number>();
const padPresses=new Map<HTMLButtonElement,number>()
let target:number|null=null;
const meanings=JSON.parse(el('gloss').textContent!)
let beginner=true,readUntil=0,seenHelp=false,helpStep=0,launchAfterHelp=false
try{beginner=localStorage.getItem('camino-pace')!=='fast'}catch{}
const manualRoad=course.id<2&&!workshop
const rail=el('thumb')
let thumbId=-1,lane=0
function liftThumb(){
 thumbId=-1;lane=0;rail.classList.remove('held')
 rail.style.removeProperty('--thumb-x')
}
function selectLane(e:PointerEvent){
 if(e.pointerId!==thumbId)return
 const bounds=rail.getBoundingClientRect()
 const p=clamp((e.clientX-bounds.left)/bounds.width,0,1)
 lane=p<.33?-1:p>.67?1:0
 rail.style.setProperty('--thumb-x',(34+lane*32)+'%')
}
rail.onpointerdown=e=>{
 if(!active||viewing||thumbId!==-1)return
 e.preventDefault();rail.setPointerCapture(e.pointerId);thumbId=e.pointerId
 target=null;rail.classList.add('held');selectLane(e)
}
rail.onpointermove=selectLane
rail.onpointerup=rail.onpointercancel=rail.onlostpointercapture=e=>{if(e.pointerId===thumbId)liftThumb()}

function assistedRoad(){return manualRoad&&!viewing&&(!bonus||'renderStage' in bonus)}
function paceMode(slow:boolean){
 beginner=slow
 el('slowMode').setAttribute('aria-pressed',String(slow))
 el('fullMode').setAttribute('aria-pressed',String(!slow))
 try{localStorage.setItem('camino-pace',slow?'slow':'fast')}catch{}
 previous=''
}
el('slowMode').onclick=()=>paceMode(true)
el('fullMode').onclick=()=>paceMode(false)
const lessonTips=[
 "Hold Spin to break crates. Jump onto the turtle. Tap Slam in the air to drop quickly.",
 "Steer toward the flags. Hold Acción under high logs and jump over low ones. When the raft waits, tap Dar pan for each duck. The clock is only for extra treasure.",
 "Take the barrel with Acción. Carry it toward the burning stall, then throw it to clear a path to the key.",
 "Pick up the soup. Hold Acción to build power before jumping. At the top, watch the moving cart before you serve.",
 "Choose a path through the hedge. Listen to the violin and repeat its notes in the same order.",
 "Push the crate to the weight marker. Ride the bird and press Acción as you rise. Save a key for the cell.",
 "Clear the dust before carrying the candle. Slow your steps to keep its flame alive.",
 "Change size at the doorway. Watch the giant before you try to straighten the picture.",
 "Take the ice to shelter, then hold Acción on the valve. Jump into the number you hear.",
 "Tap to swim up. Let go to sink. Gather three drops and surface before you run out of air.",
 "Clean the axle before starting the machine. Hold Acción to build pressure and watch the gauge.",
 "Listen for the side of the next roller. Jump and use the middle lever to redirect it.",
 "Move against the wind and hold Acción at the Cross. Try a longer jump after the burden falls.",
 "Move quietly in the grass. Lower the crate to raise the key. Time your release on the rope.",
 "Choose a route, then tap to leap between the walls. Watch for soot and listen for the next track.",
 "Jump for the upper planks or drop to the lower path with Acción. Save momentum for the edge.",
 "Use Acción at the bells to distract the giant. Pull the middle latch while he looks away.",
 "Lure the lions together to cross their chains. Use Acción to pick up the wounded traveler.",
 "Choose protection and call the lift. Press Acción at the third floor. Keep the heart safe.",
 "Stand still in the light to heal your leg. Press Acción to choose a seal. Dodge the darts and wait for ¡Ahora! before striking.",
 "Hold Acción to walk and see farther. Tap Acción at Ven to call the traveler. Jump when the water comes, then wait under the tree for ¡Ahora!",
 "Throw light stones from farther away. Move closer with a heavy stone. Leave weight on the exit plate.",
 "Stack two sacks with Acción, then jump to the shelf. Deliver each named dish before closing.",
 "Watch the passing cart, then move through the opening. Time your throw for the moving hoop.",
 "Call the witness with Acción. Place evidence on the balance and jump over the judge’s shock wave.",
 "Collect medicine and look for the open window. Hold Acción to walk quietly near sleeping neighbors.",
 "Pump the lever on straight track. Watch the signal before trying the shortcut with silver aboard.",
 "Press Acción to brake. When pushing the block, press again as it reaches the plate.",
 "Collect the letters L, U and Z in order. Jump the fish while guiding the firefly to the lantern.",
 "Choose the shortcut or the longer path. Watch the slope and release your load for a burst of speed.",
 "Take the key with Acción. Drop it to cool down when the warning appears, then return for it.",
 "Guide the sheep toward the pen. Use the levers to open the gate and go back for the last lamb.",
 "Hold Acción to spend sand and slow your fall. Jump onto the minute hand and ride it toward the true flag.",
 "Rotate the mirror with Acción and push the box to the plate. Free your companion before crossing.",
 "Trust the footprints. Watch for lying signs and hold Acción to brake on curves.",
 "Hold Acción to dig beneath the crate. Listen for buzzing and burrow to avoid the swarm.",
 "Wait for ¡Ahora! before tapping to bounce. Steer toward the other hammock in the air.",
 "Collect water, choose a sprout and use Acción to water it. Carry nectar to lead the bee.",
 "Choose the key shape you hear. Hold Acción to pull the ferry rope. Follow abre, llena, sube at the lock.",
 "Take the square key, then press Acción at each of five stamps. Listen for the bells and protect your message."
]
const lesson=()=>{
 const challenge=selected.has('reto')||course.id===1
 const steps=[
  [manualRoad?'You set the pace':sideMode||challenge?'Move and jump':'Steer the path',course.id===0?'Hold Run with your left thumb. Slide to Left or Right without lifting. Stay on that section to hold the lane. Release to stop.':manualRoad?'Hold the middle to move straight. Hold the left or right side to steer. Lift your finger to stop on the ground. On a keyboard hold W to advance.':sideMode||challenge?'Hold the left or right side of the screen to walk. Tap with another finger to jump.':'The path moves forward. Drag left or right to steer. Hold Acción to slow down.'],
  ['Tap to jump',course.id===0?'Keep steering with your left thumb. Tap Jump with your right thumb. Tap again in midair for a second jump. Use Spin on the rooftops or Acción on the path.':'Tap the play area to jump. Use Acción to interact. Tap the Spanish instruction at the top to hear it again. Use Pause to pause and change pace.'],
  course.id===1?['Pan · bread',lessonTips[1]]:
  course.id===0&&challenge?['Gira · spin','Hold Spin while you run to spin through crates. Jump onto the turtle. In midair, tap Slam to drop quickly.']:
  course.id===0?['Casa · house','Take the left path into the red-roofed house. The stone castle is a different word. In the rooftop challenge, press Acción to spin.']:
  [journeyGuide[course.id][0]+' · '+(meanings[journeyGuide[course.id][0].replace(/^(la|el) /,'')]||'Challenge'),(challenge?'':'When the challenge opens, try this. ')+lessonTips[course.id]]
 ]
 if(course.id===0&&selected.has('rojo')&&challenge)steps[2]=['Rojo · red','Hold Run to reach the red dye. Hold Slide as you pass under each red sheet. Each red sheet pays three coins.']
 const [heading,body]=steps[helpStep]
 el('stepName').textContent='EL CAMINO   /   '+(helpStep+1)+' OF 3'
 el('stepTitle').textContent=heading
 el('stepBody').textContent=body
 el('nextHelp').textContent=helpStep<2?'Next':launchAfterHelp?'Play':'Back'
 el('help').hidden=false
}
function closeHelp(){
 seenHelp=true;el('help').hidden=true
 if(launchAfterHelp)el('start').click()
}
el('how').onclick=()=>{launchAfterHelp=false;helpStep=0;lesson()}
el('nextHelp').onclick=()=>{if(++helpStep===3)closeHelp();else lesson()}
el('skipHelp').onclick=closeHelp
el('go').onpointerdown=e=>{el('go').setPointerCapture(e.pointerId);keys.add('KeyW')}
el('go').onlostpointercapture=el('go').onpointerup=el('go').onpointercancel=()=>keys.delete('KeyW')
el('feed').onclick=()=>{if(active&&!viewing){controls().down();el('feed').hidden=true}}

let spokenAt=-100,expandedUntil=0
function focusNow(){return !!race?.s.focus.includes(game.s.n)}
function readingTime(es:string){
 if(active&&beginner&&!viewing&&es.length>7)readUntil=performance.now()+Math.min(5400,900+es.length*67)
}
let priorityUntil=0,lastCall='',lastCallAt=-1e5,lastStagePromptAt=-1e5
function callout(text:string,urgent=false){
 if(!text||viewing||!active||mute)return
 const now=performance.now()
 if(lastCall===text&&now-lastCallAt<5000||!urgent&&now-lastCallAt<(bonus?1100:3400))return
 lastCall=text;lastCallAt=now;priorityUntil=now+(urgent?2700:1350)
 speak(text,false,urgent?3:2)
 return true
}
const spokenBank=voiceBank(entries)
function targetVoice(){return game.task()[0]}
function resumeSpeech(){
 if(!active||game.s.done||viewing)return
 const word=targetVoice(),cue=actionClip(game.task())
 speak(word,false,3)
 if(word!==cue)speak(cue,false,2)
}
function narrate(es:string){
 readingTime(es)
 if(!active)return
 // A required word takes priority over ambient chatter and race commentary.
 if(course.id<=39&&!bonus&&!viewing&&es===game.task()[1]){
  if(!kit.exam&&!travelled.has(game.s)&&(selected.has('reto')||game.task()[0]===journeyGuide[course.id][0]&&!dyePractice))return
  spokenAt=race?.s.time||0
  priorityUntil=performance.now()+2300
  if(!fieldMode(course.id)||game.s.lessonIndex===game.s.n)speak(targetVoice(),true,2)
  return
 }
 if(bonus&&/^(uno|dos|tres)( ·.*)?$|^¡Furia!|^¡Dardo!|^¡Ahora!|^¡Orden!|^Mano (izquierda|derecha)|^¡(Libros|Balanza|Suelo)!/.test(es)){speak(es.split(/[.!] /)[0].slice(0,35),false);return}
 if(course.id===11&&bonus&&/^(uno|dos|tres)\./.test(es)){spokenAt=race?.s.time||0;speak(es);return}
 if(course.id===8&&bonus&&es.startsWith('Golpea el ')){spokenAt=race?.s.time||0;speak(es);return}
 if(course.id===5&&bonus&&es.startsWith('Atrapa la carta de ')){spokenAt=race?.s.time||0;speak(es);return}
 if(bonus&&!viewing){
  const now=performance.now()
  if(now>=priorityUntil&&now-lastStagePromptAt>=3200){
   lastStagePromptAt=now
   speak(shortStage(es),false)
  }
  return
 }
 if(performance.now()<priorityUntil)return
 if(!race){speak(shortStage(es));return}
 if(!bonus&&(es!==game.task()[1]||game.task()[0]===journeyGuide[course.id][0]&&!travelled.has(game.s)&&!dyePractice&&!workshop))return
 if(race.s.time-spokenAt<16)return
 spokenAt=race.s.time
  const call=bonus?shortStage(es):game.goal()?pathCall(game,sideMode,course.id).replace(/[←→]/g,'').trim():es
 speak(!bonus&&!call.toLowerCase().includes(game.task()[0].toLowerCase())?call+', '+game.task()[0]:call)
}
function currentCue(){
 return bonus?(bonus.tip||journeyGuide[course.id][2]):course.id<=39?targetVoice():game.task()[1]
}
function explain(){
 if(!active)return
 expandedUntil=performance.now()+6000
 spokenAt=race?.s.time||0
 speak(currentCue(),true,3)
}
type VoiceCue={text:string,priority:number}
let currentVoice:SpeechSynthesisUtterance|undefined,pendingVoice:VoiceCue|undefined
let voiceTimer:number|undefined
let voiceNeedsGesture=false
function stopVoice(){
 clearTimeout(voiceTimer);currentVoice=undefined;pendingVoice=undefined
 window.speechSynthesis?.cancel()
}
function speak(es:string,pace=true,priority=1){
 if(pace)readingTime(es)
 const synth=window.speechSynthesis,text=clipFor(spokenBank,es)
 if(mute||!text||!synth||typeof SpeechSynthesisUtterance==='undefined')return
 if(priority===3){stopVoice()}
 else if(currentVoice?.text===text)return
 else if(currentVoice&&(synth.speaking||synth.pending)){
  if(!pendingVoice||priority>=pendingVoice.priority)pendingVoice={text,priority}
  return
 }
 pendingVoice=undefined
 const utterance=new SpeechSynthesisUtterance(text)
 utterance.lang='es-ES'
 const voices=synth.getVoices()
 utterance.voice=voices.find(v=>v.lang.toLowerCase()==='es-es')||voices.find(v=>v.lang.toLowerCase().startsWith('es'))||null
 utterance.volume=text.includes('lejos')||text==='Excelente'?.58:1
 utterance.rate=beginner&&!viewing?.78:.95
 const finish=()=>{
  if(currentVoice!==utterance)return
  clearTimeout(voiceTimer)
  currentVoice=undefined
  const cue=pendingVoice
  pendingVoice=undefined
  if(cue&&active)speak(cue.text,false,cue.priority)
 }
 utterance.onend=finish
 utterance.onerror=event=>{
  if(currentVoice===utterance&&event.error==='not-allowed'){
   pendingVoice=undefined
   voiceNeedsGesture=true
  }
  finish()
 }
 currentVoice=utterance
 clearTimeout(voiceTimer)
 voiceTimer=window.setTimeout(finish,Math.max(4500,text.length*105))
 if(synth.paused)synth.resume()
 synth.speak(utterance)
}
window.addEventListener('pointerup',()=>{
 if(!voiceNeedsGesture||!active||mute)return
 voiceNeedsGesture=false
 speak(currentCue(),false,3)
},{capture:true})
function sound(n:number){
 if(!audio||mute)return;
 const a=audio.createOscillator(),v=audio.createGain(),t=audio.currentTime;
 a.type='sine';a.frequency.value=n;a.frequency.exponentialRampToValueAtTime(n*1.4,t+.115);v.gain.value=.052;v.gain.exponentialRampToValueAtTime(.001,t+.17);a.connect(v).connect(audio.destination);a.start();a.stop(t+.18)
}
const ribbon=el('raceBar')
const board=el('standings')
let storeA:Storage|undefined,who=0,nextMix=false,race:ReturnType<typeof trailRace>|undefined,owner:any,atWord=0
try{storeA=localStorage;who=Number(storeA.getItem('camino-pilgrim'))||0}catch{}
function choice(){
 if(workshop||dyePractice)return
 board.replaceChildren()
 const b=document.createElement('button')
 b.textContent='Peregrino · '+pilgrims[who]+' ↻'
 b.onclick=()=>{who=(who+1)%4;try{storeA?.setItem('camino-pilgrim',String(who))}catch{}choice()}
 board.append(b)
 const guide=document.createElement('div')
 guide.textContent='★ 5 Spanish missions · 6 coins each. Earn a second chance at 3 and 20 extra coins at 5. Tap any word for help.'
 board.append(guide)
 try{if(JSON.parse(storeA?.getItem('camino-a1-'+course.id+'-'+who)||'{}').complete)remixButton()}catch{}
}
function remixButton(){
 const b=document.createElement('button')
 b.className='again';b.textContent='Remix · +14% velocidad ›'
 b.onclick=()=>{nextMix=true;el('start').click()}
 board.append(b)
}
type Wallet={lives:number,coins:number,shards:number,shield:number,hints:number}
function balance():Wallet{
 const s=game.s,b=bonus&&'renderStage' in bonus?bonus.s as any:null
 return {lives:s.lives,coins:s.coins-(s.spent||0)+(b?.gold??b?.coins??0),shards:s.shards,shield:s.shield+(s.pathShield||0),hints:s.hints}
}
let walletOwner:any,lastLives=-1,lifeSlots=0,lifeMessageUntil=0,heartsKey=''
function paintWallet(wallet:Wallet,capacity:number){
 const lives=Math.max(0,wallet.lives)
 if(walletOwner!==game){walletOwner=game;lastLives=lives;lifeSlots=capacity;lifeMessageUntil=0}
 lifeSlots=Math.min(5,Math.max(lifeSlots,lives))
 const slots=lifeSlots
 if(active&&lives!==lastLives){
  const change=lives-lastLives
  const magnitude=Math.abs(change)
  setCaption('lifeChange',(change>0?'+':'−')+magnitude+(magnitude===1?' vida':' vidas'))
  el('lifeChange').classList.toggle('gained',change>0)
  lifeMessageUntil=performance.now()+1850
 }
 lastLives=lives
 el('lifeChange').hidden=!active||performance.now()>=lifeMessageUntil
 const key=lives+':'+slots
 if(key!==heartsKey){
  heartsKey=key
  const hearts=el('hearts')
  hearts.setAttribute('aria-label',lives+(lives===1?' vida':' vidas'))
  hearts.replaceChildren()
  for(let i=0;i<slots;i++){
   const heart=document.createElement('span')
   heart.className=i<lives?'fullHeart':'emptyHeart'
   heart.textContent='♥';heart.setAttribute('aria-hidden','true')
   hearts.append(heart)
  }
  if(lives>7)hearts.append('×'+lives)
 }
 setCaption('score','● '+Math.max(0,wallet.coins))
}
let observedMoney:Wallet
function bankChanges(){
 if(!race||!active||race.s.finished)return
 const now=balance()
 for(const key of Object.keys(now) as (keyof Wallet)[]){
  const d=now[key]-observedMoney[key]
  if(d>0){
   const label={lives:'Vida',coins:'Monedas',shards:'Fragmento',shield:'Escudo',hints:'Pista'}[key]
   race.queue(0,label+' +'+d,0,()=>{})
  }
 }
 observedMoney=now
}
function shadowTrail(c:CanvasRenderingContext2D,width:number,height:number){
 if(!race||!active||bonus&&'renderStage' in bonus&&(bonus.s as {tunnel?:boolean}).tunnel)return
 const {s,rival}=race,body=game.s
 const at=body.marker
 const gap=race.progress(body.n)*count-body.n
 if(body.trace&&!bonus&&at&&game.goal()&&at.x>0&&at.x<width&&at.y>0&&at.y<height){
  c.save()
  const hot=.5+.5*Math.cos(s.time*6)
  c.lineWidth=1.5+hot;c.strokeStyle='rgba(255,237,131,'+(.48+hot*.5)+')'
  c.beginPath();c.ellipse(at.x,at.y,13+hot*6,5+hot*3,0,0,7);c.stroke();c.restore()
 }
 // The rival stays on the verge, away from the objective and the player's controls.
 const left=bonus?course.id%2===0:!at||at.x>width*.5
 const x=left?36:width-36,y=height*(.68-.16*Math.tanh(gap))+(Math.sin(s.time*10)*2)
 c.save();c.translate(x,y);c.globalAlpha=.83
 const scale=clamp(height/950,.29,.58)
 c.scale(scale,scale)
 c.fillStyle='#19354d7f';c.beginPath();c.ellipse(0,1,27,6,0,0,7);c.fill()
 if(dressed)costume(sideMode?'side':'rear',true,true,left?1:-1,undefined,c,s.time,0,0)
 else{
  c.fillStyle='#77e5d9';c.beginPath();c.moveTo(-10,-62);c.lineTo(-21,-6);c.lineTo(21,-6);c.lineTo(10,-62);c.fill()
  c.fillStyle='#634339';c.beginPath();c.arc(0,-72,19,0,7);c.fill()
 }
 c.fillStyle='#763855';c.beginPath();c.roundRect(-15,-59,30,34,6);c.fill()
 c.fillStyle='#ffee9b';c.textAlign='center';c.font='bold 22px system-ui'
 c.fillText(rival.badge?'★':rival.gold.length?'◆':'◇',0,-34)
 c.restore()
 c.save();c.textAlign='center';c.font='bold 10px system-ui'
 c.fillStyle='#0b2842dc';c.beginPath();c.roundRect(x-33,y+4,66,16,7);c.fill()
 c.fillStyle='#fff1c5';c.fillText((rival.i<0?'◇ ':'')+rival.name+' '+(gap>0?'+':'')+Math.round(gap/count*100)+'%',x,y+16,62);c.restore()
}

function startRace(){
 if(owner===game)return
 clearBursts();priorityUntil=0;lastStagePromptAt=-1e5;lastCallAt=-1e5;lastCall='';owner=game;atWord=0;spokenAt=-100;expandedUntil=0;game.s.seals=0;observedMoney=balance();game.s.observing=viewing
 const eligible=!workshop&&!kit.exam&&!dyePractice&&!selected.has('carrera')
 game.s.engaged=fieldMode(course.id)?!viewing:eligible&&!viewing&&!reviewRun
 race=eligible?trailRace(course.id,count,game.s.engaged?storeA:undefined,who,nextMix,sound):undefined
 nextMix=false
}
function showRace(win:boolean){
 ribbon.hidden=true;board.replaceChildren()
 if(!race||owner!==game)return
 const {s,rows,lead,rank}=race,r=s.record
 function line(t:string,c=''){
  const div=document.createElement('div');div.className=c;div.textContent=t;board.append(div)
 }
 if(!win){
  race.save()
  line('★ '+s.won.length+'/5 · +6 monedas por misión · 3 = escudo · 5 = +20')
  line(s.rule+' · '+s.points+' pts · '+s.found+'/'+count)
  const resume=document.createElement('button')
  resume.textContent='Seguir · '+(bonus?journeyGuide[course.id][1]:game.task()[0]);resume.onclick=()=>el('start').click()
  board.append(resume);return
 }
 race.finish()
 const next=lead()
 line((s.personal?'¡Récord personal! ':s.found===count?'¡Excelente! ':'¡Bien! ')+'#'+rank()+' · '+s.points+' pts · '+Math.ceil(s.time)+' s','mine')
 line(next?'Supera a '+next.name+' con '+(next.points-s.points+1)+' pts más':'¡Líder! Próxima meta · '+(s.points+1)+' pts')
 line('★ '+s.won.length+'/5 · +'+s.bounty+' monedas'+(s.won.length>=3?' · Escudo':'')+(s.won.length===5?' · Tesoro':''))
 if(s.skipped.length)line('Sin premio · '+s.skipped.join(', '))
 line('Mochila · '+(s.badge||s.word||'Camino recorrido')+' · '+s.found+' palabras · cadena '+s.clean)
 remixButton()
 line('Familia en este dispositivo · ◇ práctica')
 for(const a of [...rows,{...r,name:pilgrims[who],i:who,points:s.points}].sort((a,b)=>b.points-a.points)){
  const show=a.i<0?'◇ ':['','★','★★','★★★'][a.words.length===count?3:a.words.length>=10?2:a.words.length?1:0]
  line(show+' '+a.name+' · '+a.points+' pts · '+a.time+' s'+(a.i<0?'':' · '+a.words.length+' palabras · '+a.gold.length+' oro '+(a.badge||a.gold.at(-1)||a.words.at(-1)||'')),a.i===who?'mine':'')
 }
 line('Mejor · '+r.points+' pts · '+r.time+' s')
 const swap=document.createElement('button')
 swap.textContent='Cambiar peregrino';swap.onclick=()=>{location.href=location.pathname+'?nivel='+course.id}
 board.append(swap)
}
function signalRace(kind:string,value:any){
 if(!race||owner!==game||race.s.finished)return
 const s=game.s
 if(kind==='report'){
  if(value[1]===null){
   s.trace=0
   if(s.n>0&&s.previousTarget)race.passed(s.n-1,s.previousTarget,s)
   s.previousTarget=game.task()[0];expandedUntil=0;atWord=race.s.time;race.progress(value[0])
  }
  if(value[1]===true){race.earn(game.task()[0]);race.mission(value[0],game.task()[0],s)}
 }
 if(kind==='milestone')race.milestone(value)
 if(kind==='coin'||kind==='gem')race.loot()
 if(kind==='impact'||kind==='bad'||kind==='buzz'||kind==='lose'){
  const g=game.goal()
  const level:any=bonus?.s
  const metric=bonus&&'renderStage' in bonus?challengeMeter(course.id,bonus):null
  const gap=metric&&metric.value<metric.total?metric.name+' '+metric.value+'/'+metric.total:
   bonus?('k' in bonus?Math.max(0,Math.ceil(14-level.x))+' m · tramo '+(bonus.index+1):level.z!=null?Math.max(0,Math.ceil(188-level.z))+' m para salir':level.hp!=null?level.hp+' golpes':Math.ceil(Math.abs(9-level.x))+' m a la salida'):
   !g?'Faltan '+(count-s.n)+' palabras':Math.ceil(sideMode?Math.hypot(g[0]+(s.pushed||0)-s.x,g[1]-s.y):Math.hypot(g.x-s.x,g.z-s.z+s.n*length))+' m · '+game.task()[0]
  race.miss(gap)
 }
}
function beatInput(k:string){if(active&&race&&!viewing&&!game.s.done)race.hit(k,game.s)}
function paintMoment(c:CanvasRenderingContext2D,s:ReturnType<typeof trailRace>['s'],width:number,height:number){
 const t=16-s.event,n=course.id,draw=ink(c).draw
 // Keep the action lane clear. Two banks of lights trace the rare procession.
 c.save()
 for(let i=0;i<8;i++){
  const u=(t*(.09+.012*(n%5))+i/8)%1,v=(i%2?1:-1)
  const path=[u,1-u,.5+.43*Math.sin(u*6.28),Math.abs(2*u-1),Math.pow(u,2),1-u*u,.55+.41*Math.sin(u*12.56),Math.abs(Math.sin(u*3.14))][Math.floor(n/5)]
  const x=width/2+v*width*(.425+.026*Math.sin(6.28*u*(1+n%5)))
  const y=height*(.16+.77*path),scale=Math.min(.37,width/1180,height/720)
  c.save();c.translate(x,y);c.scale(scale,scale)
  c.shadowBlur=10;c.shadowColor='#ffe790';c.fillStyle='#fcdc7077';c.beginPath();c.arc(0,-36,48,0,7);c.fill()
  c.rotate(.18*Math.sin(i+t*3));draw(s.art,t);c.restore()
 }
 const prize={luz:'Tiempo lento',viento:'+1 vida',pista:'+1 pista',escudo:'+1 escudo'}[s.gift]
 c.fillStyle='#332147ed';c.beginPath();c.roundRect(width/2-101,3,202,30,12);c.fill()
 c.textAlign='center';c.fillStyle='#ffe494';c.font='800 14px system-ui'
 c.fillText(s.pattern.slice(s.step).split('').map(k=>k==='J'?'↑':'●').join(' ')+'  ·  '+prize+'  '+Math.ceil(s.event)+'s',width/2,23,190)
 c.restore()
}
function crashSound(heavy:boolean){
 if(!audio||mute)return
 const start=audio.currentTime,osc=audio.createOscillator(),vol=audio.createGain()
 osc.type='triangle';osc.frequency.setValueAtTime(heavy?165:110,start);osc.frequency.exponentialRampToValueAtTime(33,start+.38)
 vol.gain.value=.28;vol.gain.exponentialRampToValueAtTime(.001,start+.6)
 osc.connect(vol).connect(audio.destination);osc.start();osc.stop(start+.65)
 const len=Math.floor(audio.sampleRate*(heavy?.76:.19)),noise=audio.createBuffer(1,len,audio.sampleRate),buf=noise.getChannelData(0)
 for(let i=0;i<len;i++)buf[i]=(Math.random()-.5)*.36*(1-i/len)**3
 const src=audio.createBufferSource(),filter=audio.createBiquadFilter()
 src.buffer=noise;filter.type='lowpass';filter.frequency.value=heavy?1500:4100
 src.connect(filter).connect(audio.destination);src.start()
}
let ending=false,answerLossTimer:number|undefined
function emit(kind:string,data:any){
 signalRace(kind,data)
 if((kind==='wrongAnswer'||kind==='heartHit')&&active){
  const notice=el('answerLoss'),reason=kind==='wrongAnswer'?'Respuesta incorrecta':'Golpe'
  notice.hidden=false
  setCaption('heartLossText',reason+' · −1 vida')
  notice.setAttribute('aria-label',reason+'. Perdiste una vida. '+data.lives+(data.lives===1?' vida.':' vidas.'))
  notice.classList.remove('cracking')
  void notice.offsetWidth
  notice.classList.add('cracking')
  clearTimeout(answerLossTimer)
  answerLossTimer=window.setTimeout(()=>{notice.hidden=true},1450)
  paintWallet(balance(),game.s.stats.lives)
  crashSound(false)
 }
 if(kind==='flood-roar')crashSound(true)
 if(kind==="hiss"&&audio&&!mute){const n=Math.floor(audio.sampleRate*.31),b=audio.createBuffer(1,n,audio.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=(Math.random()-.5)*.15*Math.sin(i*Math.PI/n);const p=audio.createBufferSource(),f=audio.createBiquadFilter();f.type="highpass";f.frequency.value=3300;p.buffer=b;p.connect(f).connect(audio.destination);p.start()}
 if(active){
  const at=bonus?(bonus.s as any)?.origin:game.s.origin
  // Keep reward bursts clear of both the actor and the next touch target.
  const prize=bonus?{u:.92,v:.11}:at
  if(kind==='callout'&&bonus&&!viewing){priorityUntil=performance.now()+800;speak(data,false,/^¡(?:Explota|Vienen|Salta|Cae|Viento|Dardo)/.test(data)?3:2)}else if(kind==='callout')callout(data,data.startsWith('¡Explota'))
  else if(kind==='blast'){
   burst(data.strike?'counter':'blast','',(bonus?.s as any)?.blastAt||at);crashSound(!data.strike)
  }else if(kind==='guarded'||kind==='contact'||kind==='defused'){
   burst(kind==='defused'?(data.includes('+5')?'win':'guarded'):kind,kind==='guarded'?(data==='Rescate'?'¡Rescate!':'¡Escudo!'):data,at)
   if(kind==='guarded')sound(460)
  }else if(kind==='shatter'||kind==='burst'&&/rota|rota[s]|Roto|roto|cajas/i.test(data)){
   burst(/roca|hierro/i.test(data)?'stone':'shatter',data,at);crashSound(false)
  }else if(kind==='impact'||kind==='bad'||kind==='buzz'){
   const clue=bonus?shortStage(bonus.tip||'Inténtalo de nuevo'):kind==='buzz'?'¡Golpe! · Salta o esquiva':game.task()[2].split('.')[0]
   burst('hit',kind==='impact'?(data||clue):clue,at)
   if(kind==='impact')crashSound(false);else sound(82)
   if(kind!=='buzz')impactUntil=performance.now()+280
  }else if(kind==='report'&&data[1]===true){
   if(race){race.s.miss=0;race.s.last='¡Bien! '+game.task()[0]}
   const gold=focusNow(),won=game.s.seals
   const rewardAnchor=!course.id?{u:game.s.x>0?.24:.76,v:.38}:at
   burst(gold?'gold':'win',game.task()[0]+(gold?(won===5?' · +26 monedas · ★★★':won===3?' · +6 · Escudo':' · +6 monedas'):' · ¡Bien!'),rewardAnchor)
   if(gold)for(const [i,hz] of [523,659,784,1047].entries())setTimeout(()=>sound(hz),i*95)
  }else if(kind==='heartPrize'){
   burst('heart','Corazón escondido · +1 vida',prize)
   sound(770)
  }else if(kind==='burst'||kind==='gem'||kind==='milestone'&&data.value===data.total){
   burst('gold',kind==='burst'?data:kind==='gem'?'¡Tesoro!':data.name+' · ¡Completo!',prize)
  }else if(kind==='coin'||kind==='good'||kind==='effect'||kind==='wood'&&!bonus){
   burst(kind==='coin'?'coin':kind==='good'||kind==='effect'?'contact':'shatter','',prize)
  }
 }

 if(kind==="bell")sound(770);if(kind==="pitch")sound([0,262,330,392][data]);
 if(kind==="report"&&dashboard){const [local,r]=data,i=workshop?local+20:local;reportLog.unshift((window as any).rankTable[course.id][i]+" · "+game.task()[0]+" · "+(r===null?"Escuchado":r?"Acierto":"Error"));el("reports").textContent=reportLog.join("\n")}
 if(kind==="speak")narrate(data);
 const freq=({good:610,coin:860,wood:120,jump:325,gem:1060,bad:98,buzz:157,win:800} as Record<string,number>)[kind];if(freq)sound(freq);
 if(kind==='bad')target=null;
 if(kind==='lose'){openMenu();document.querySelector('h1')!.textContent='Fin del intento';el('copy').textContent='0 vidas · Vuelve a intentarlo desde el principio.';el('retry').hidden=true;el('start').textContent='Otra vez'}
 if(kind==='win'){race?.passed(game.s.n,game.task()[0],game.s);if(!reviewRun&&!dyePractice&&!selected.has('taller')&&!game.s.timeTrial)winJourney(course.id,game.s,game.total);if(race&&owner===game){ending=true;race.save()}else openMenu(true)}
}
let game:any=newGame();
// A replay dispatches real inputs into the same fixed-step simulation.
let playingNew=false,afterRoad:number[][]=[];
let trace:number[][]=[],cursor=0,viewing=false,reviewRun=false;
const reportLog:string[]=[];
const dashboard=document.querySelector<HTMLElement>('#review');
if(dashboard){
 const field=el('seed') as HTMLInputElement;field.value=String(seed);
 el('apply').onclick=()=>{selected.set('semilla',field.value);location.search=selected.toString()};
 el('strong').onclick=()=>configureArmor({crossStoryComplete:true,help:{lives:7,hints:8,shield:5,revive:3,enemySlow:.7,coinBonus:2}});
 el('plain').onclick=()=>configureArmor({});
 el('bot').onclick=async()=>{
  if(seed!==1||workshop||selected.has('mapa')||selected.has('carrera')){
   location.search='?nivel='+course.id+'&bot=1';return
  }
  if(game.s.reported.length&&!game.s.done)return;
  
  const bytes=Uint8Array.from(atob((window as any).recordings[path]),a=>a.charCodeAt(0));
  trace=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).json();
  afterRoad=trace;watchNew()
 };
 el('manual').onclick=()=>{viewing=playingNew=false;afterRoad=[]};
 if(selected.has('bot'))queueMicrotask(()=>el('bot').click())
}
function watchNew(){
 bonus=null;const savedKit=kit;kit={};game=newGame(true);kit=savedKit
 trace=JSON.parse(el('journeyReplay').textContent!)[course.id];cursor=0
 viewing=playingNew=reviewRun=true
 el('start').click();enterRoad()
}
el('watchNew').onclick=()=>{afterRoad=[];watchNew()}
function replayTick(){
 while(viewing){
  const row=trace[cursor];
  if(!row){
   if(playingNew){
    playingNew=false
    if(afterRoad.length){trace=afterRoad;afterRoad=[];cursor=0;continue}
    viewing=false;bonus=null;game=newGame();reviewRun=false;openMenu()
    el('copy').textContent='Demostración terminada. Ahora puedes jugar.';el('start').textContent='Jugar';el('jumpIn').hidden=workshop
   }else viewing=false
   break
  }
  if(row[0]===0){(beatInput("J"),controls().jump());cursor++}
  else if(row[0]<0){controls().down();cursor++}
  else{if(--row[0]===0)cursor++;controls().step(1/120,row[1],!!row[2]);break}
 }
}
const bonusStatus=()=>({lives:game.s.lives,hints:game.s.hints,shield:game.s.shield,revive:game.s.revive,enemySlow:game.s.stats.enemySlow,coinBonus:game.s.stats.coinBonus});
function configureArmor(next:ArmorInput){
 if(active||game.s.reported.length&&!game.s.done)throw Error('Solo se puede cambiar el equipo entre partidas.');
 kit=structuredClone(next||{});
 game=newGame();
 const v=bonusStatus();
 el('equipment').textContent=kit.exam?'Examen · Sin ayudas':kit.crossStoryComplete?'Vidas '+v.lives+' · Pistas '+v.hints+' · Escudo '+v.shield+' · Rescates '+v.revive+' · Monedas ×'+v.coinBonus:'';
 return v
}
Object.assign(window,{CaminoArmor:Object.freeze({configure:configureArmor,state:bonusStatus})});
if((window as any).PALABRA_ARMOR)configureArmor((window as any).PALABRA_ARMOR);
el('hint').onclick=()=>{if(active&&game.hint()&&race)explain()};
let pressedAt=-1;
import {passage,drawPassage} from './passage.ts';
let bonus:ReturnType<typeof passage>|ReturnType<typeof stages[number]>|null=null
const travelled=new WeakSet<object>()
let restartStage:(()=>void)|null=null
function enterRoad(){
 const main=game.s
 if(!stages[course.id]||workshop||viewing&&!playingNew||kit.exam&&!playingNew||main.done||main.delay||(!playingNew&&!selected.has('reto')&&game.task()[0]!==journeyGuide[course.id][0])||travelled.has(main))return
 travelled.add(main)
 if(!manualRoad){liftThumb();touch.reset();swipes.clear();keys.clear()}
 target=null
 burst('arrival',journeyGuide[course.id][1],{u:.5,v:.33})
 const checkpoint={coins:main.coins,lives:main.lives,shield:main.shield,revive:main.revive,hints:main.hints,shards:main.shards}
 const checkpointPrizes=main.heartPrizes&&new Set(main.heartPrizes)
 const create=()=>{
 lastStagePromptAt=-1e5
 bonus=stages[course.id](main,emit,()=>{restartStage=null;bonus=null
  if(!manualRoad){liftThumb();touch.reset();swipes.clear();keys.clear()}
  burst('gold',course.id===25?'¡Vecino curado!':'¡Reto superado! · '+game.task()[0])
  narrate(game.task()[1])})
 if(course.id===0&&selected.has('rojo')&&selected.has('reto')&&!viewing&&'renderStage' in bonus){
  const demo=bonus as any
  demo.s.z=88;demo.s.check=88
  for(const item of demo.objects)if(item.z<demo.s.check)item.used=true
 }
 }
 create()
 if(!viewing){stopVoice();speak(currentCue(),false,2)}
 restartStage=()=>{clearPresses();Object.assign(main,checkpoint);main.heartPrizes=checkpointPrizes&&new Set(checkpointPrizes);previous='';lastPaint='';create()}
}
function switchTrail(){
 liftThumb();touch.reset();keys.clear();target=null;swipes.clear();pressedAt=-1;
 bonus=bonus||game.s.trailStep===6?null:passage(game.s,emit,()=>{
  bonus=null;
  if(game.s.trailStep<6)switchTrail();
  else {keys.clear();liftThumb();touch.reset();swipes.clear();narrate(game.task()[1])}
 });
 if(!bonus&&!course.id)burst('arrival','De vuelta · '+game.task()[0])
 narrate(bonus?.tip||game.task()[1])
}
el('detour').onclick=switchTrail;
const controls=()=>bonus||game;
let aimPressStarted=-1
const summitAiming=()=>course.id===3&&bonus&&'renderStage' in bonus&&!!(bonus.s as {aim?:boolean}).aim
function finishAimPress(launch:boolean){
 if(aimPressStarted<0)return
 const elapsed=performance.now()-aimPressStarted
 aimPressStarted=-1
 if(launch&&elapsed<230&&active&&summitAiming())controls().down()
}

function pressDown(){
 beatInput("A")
 if(summitAiming()){
  if(aimPressStarted<0)aimPressStarted=performance.now()
  return
 }
 if(!bonus&&(game.s.climb||game.s.hill)&&game.s.ground)pressedAt=game.s.clock;else controls().down()
}
function releaseDown(key:string){
 keys.delete(key);
 if(key==='ArrowDown'||key==='KeyS')finishAimPress(true)
 if((key==='ArrowDown'||key==='KeyS')&&pressedAt>=0){
  if(active&&game.s.clock-pressedAt<.29&&game.s.ground)controls().down();
  pressedAt=-1
 }
}
function openMenu(win=false){
 studying?.hide()
 showRace(win)
 active=false;clearPresses();el("go").hidden=el("feed").hidden=el("detour").hidden=true;panel.hidden=false;panel.scrollTop=0;el('pad').hidden=true;header.hidden=true;
 stopVoice();voiceNeedsGesture=false;const s=game.s;
 document.querySelector('h1')!.textContent=win?'¡Llegaste!':'Paused · Pausa';
 el('copy').textContent=win?'Completaste '+s.awarded+' palabras. Monedas: '+s.settled+' · Fragmentos: '+s.shards+'/3':'Arrastra para girar, toca para saltar y desliza hacia abajo para actuar. Toca la palabra para volver a escucharla.';
 el('keys').textContent=win?'★'.repeat(journeyStars(s,game.total)):sideMode?game.zone().name:course.sections[Math.floor(s.n/5)];
 if(!win)el('equipment').textContent='Pistas '+s.hints+' · Escudo '+s.shield+' · Rescates '+s.revive+' · Monedas ×'+s.stats.coinBonus+' · Fragmentos '+s.shards+'/3';
 else el('equipment').textContent=s.stats.coinBonus>1?'Monedas base '+(s.coins-(s.spent||0))+' × '+s.stats.coinBonus+' = '+s.settled:'';
 if(!win&&course.id===0)el('copy').textContent='Mantén Run para avanzar. Desliza hacia un lado para girar. Pulsa Jump para saltar.';
 else if(!win&&(sideMode||bonus))el('copy').textContent='Mantén un lado para moverte y toca para saltar. Usa Acción para interactuar o bajar.';
 if(!win&&course.id===0&&bonus&&(bonus.s as any).guide)el('copy').textContent='Hold Run and Slide under the red sheets.'
 el('jumpIn').hidden=workshop||!win;el('watchNew').hidden=workshop||!!game.s.reported.length&&!win||viewing;const challenge=bonus&&'renderStage' in bonus&&restartStage
 el('retry').hidden=!!(win||viewing||!challenge&&(bonus||!sideMode))
 el('retry').textContent=challenge?'Restart challenge':'Volver al farol'
 el('start').textContent=win?'Otra vez':'Resume · Seguir'
}
el('start').onclick=()=>{
 panel.classList.remove('launch')

 if(viewing&&game.s.done&&!reviewRun)viewing=false
 if(!audio&&window.AudioContext)audio=new AudioContext();
 void audio?.resume();if(game.s.done){game=newGame();reviewRun=viewing=false;bonus=null;restartStage=null}
 startRace();panel.hidden=true;el('pad').hidden=false;header.hidden=false;active=true;
 const fresh=!game.s.reported.length
 if(!game.s.reported.length){
  previous="";
  if(dyePractice&&!viewing&&!bonus){game.s.n=1;game.s.z=length;travelled.add(game.s)}
  if(course===mine&&selected.has('carrera')){game.s.n=15;game.s.z=420;game.s.timeTrial=true}
  if(!viewing&&!kit.exam&&selected.has('mapa')&&journal.balcony){game.s.shield++;journal.balcony=false;saveJourney()}
  if(!viewing&&!kit.exam&&selected.has('mapa')&&journal.use&&journal.bag.length){game.s.lives++;journal.bag.pop();journal.use='';saveJourney()}
  game.reveal()
  if(!viewing)enterRoad()
 }
 if(!studyingWord()&&!viewing&&!fresh)speak(currentCue(),false,2)
};
el('retry').onclick=()=>{
 if(bonus&&'renderStage' in bonus&&restartStage)restartStage()
 else if(!bonus&&sideMode)game.retry()
 el('start').click()
};
el('pause').onclick=()=>{if(active&&!ending)openMenu()};
el('audio').onclick=()=>{mute=!mute;setCaption('audio',mute?'×':'♪');el('audio').setAttribute('aria-pressed',String(!mute));if(mute)stopVoice();else{void audio?.resume();speak(currentCue(),false,3)}};
el('voice').onclick=()=>speak(currentCue(),true,3);
window.onkeydown=e=>{
 if(studying?.open)return
 if(!el('help').hidden){if(e.code==='Escape')closeHelp();else if(e.code==='Enter'){e.preventDefault();el('nextHelp').click()}return}
 if(e.repeat||!el('atlas').hidden)return;
 if(ending)return; if(e.key==='Escape'){if(active&&!ending)openMenu();else el('start').click();return}
 if(!active||viewing)return;
 if(e.code==='KeyH'&&!bonus)game.hint();if(e.code==='KeyB'&&!el('detour').hidden)switchTrail();
 if(['ArrowDown','Space','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();
 keys.add(e.code);if(e.code==='Space'||e.code==='ArrowUp')(beatInput("J"),controls().jump());
 if(e.code==='ArrowDown'||e.code==='KeyS')pressDown()
};
window.onkeyup=e=>{
 if(active&&!viewing&&!bonus&&['Space','ArrowUp'].includes(e.code)&&keys.has(e.code)&&game.s.v>4&&game.s.jumps)game.s.v*=.79;
 releaseDown(e.code)
};
// iOS focus changes are not pause requests. Release stale pointers and
// discard hidden time rather than opening a dialog on focus changes.
function clearPresses(){
 finishAimPress(false)
 for(const [button,pointer] of padPresses){
  padPresses.delete(button)
  button.classList.remove('pressed')
  if(button.hasPointerCapture(pointer))button.releasePointerCapture(pointer)
 }
 liftThumb();touch.reset();keys.clear();swipes.clear();target=null;pressedAt=-1;acc=0;prev=performance.now()
}
window.addEventListener('blur',clearPresses)
document.addEventListener('visibilitychange',clearPresses)
window.addEventListener('pageshow',clearPresses)

canvas.onpointerdown=e=>{
 if(!active||viewing||ending)return;
 e.preventDefault();canvas.setPointerCapture(e.pointerId);
 touch.begin(e.pointerId,e.clientX,e.clientY,performance.now(),game.s.x)
};
canvas.onpointermove=e=>{
 const act=touch.move(e.pointerId,e.clientX,e.clientY,w,!sideMode&&!bonus);
 if(act==='action'){
  swipes.add(e.pointerId)
  if(summitAiming())pressDown()
  else{beatInput('A');controls().down()}
 }
 else if(act)target=clamp(act.origin+act.dx/Math.min(w*.115,h*.156),-2.5,2.5)
};
canvas.onpointerup=e=>{
 const action=touch.end(e.pointerId,performance.now());
 if(swipes.delete(e.pointerId))finishAimPress(true);
 if(action==='jump'&&active)(beatInput("J"),controls().jump())
 if(!touch.driving())target=null
};
canvas.onlostpointercapture=canvas.onpointercancel=e=>{
 touch.cancel(e.pointerId);if(swipes.delete(e.pointerId))finishAimPress(false);if(!touch.driving())target=null
};
function resize(){clearPresses();lastPaint='';w=innerWidth;h=innerHeight;const d=Math.min(2,devicePixelRatio);canvas.width=w*d;canvas.height=h*d;ctx.setTransform(d,0,0,d,0,0)}
let lastPaint=''
// Blend only the playing field. Keep the live HUD, sound, input and physics running.
let painted:{run:object,scene:object,top:number,space:number,width:number,height:number}|undefined
let dissolve:{layer:HTMLCanvasElement,last:number,age:number}|undefined
function beginScene(ms:number,top:number,space:number){
 const scene=bonus||game
 if(!active||!painted||painted.run!==game||painted.width!==canvas.width||painted.height!==canvas.height)dissolve=undefined
 else if(painted.scene!==scene){
  const layer=document.createElement('canvas')
  layer.width=canvas.width
  layer.height=Math.round(painted.space*canvas.height/h)
  const brush=layer.getContext('2d')!
  brush.drawImage(canvas,0,painted.top*canvas.height/h,canvas.width,layer.height,0,0,layer.width,layer.height)
  dissolve={layer,last:ms,age:0}
 }
 painted=active?{run:game,scene,top,space,width:canvas.width,height:canvas.height}:undefined
}
function blendScene(ms:number,space:number){
 if(!dissolve)return
 const d=dissolve
 d.age+=Math.max(0,Math.min(ms-d.last,80));d.last=ms
 const t=Math.min(1,d.age/(matchMedia('(prefers-reduced-motion: reduce)').matches?160:520))
 ctx.save();ctx.globalAlpha=.92*(1-t)*(1-t)
 ctx.drawImage(d.layer,0,0,w,space);ctx.restore()
 if(t>=1)dissolve=undefined
}
resize();window.onresize=resize;
el('world').hidden=course.id>39;el('world').textContent='Mapa · '+course.world;el('world').onclick=()=>atlas(el('atlas'),entries,game.s.done&&game.s.lives?Math.min(39,course.id+1):course.id);
el('closeAtlas').onclick=()=>el('atlas').hidden=true;
// Keep a close view of the current object beside the spoken prompt. This canvas
// has no 3D frame, so the thumbnail survives occlusion and GPU context loss.
let previous='',impactUntil=0;
function setCaption(id:string,value:string){
 const element=el(id)
 if(element.textContent!==value)element.textContent=value
}
let studying:ReturnType<typeof studyScreen>|undefined,studyOwner:any
function studyingWord(){
 if(!active||viewing||bonus||game.s.done)return false
 if(fieldMode(course.id)){
  if(!travelled.has(game.s)&&!kit.exam&&game.task()[0]===journeyGuide[course.id][0])return false
  return fieldLesson(game,word=>speak(word,false,3))
 }
 if(studyOwner!==game){
  studying?.hide();studyOwner=game
  const model=recognition(game,studyDeck(course,meanings),emit)
  studying=studyScreen(model,es=>speak(es,false,3),()=>{clearPresses();acc=0},resumeSpeech)
 }
 return studying!.blocking()
}
function frame(ms:number){
 if(document.hidden){prev=ms;requestAnimationFrame(frame);return}
 if(studyingWord()){prev=ms;requestAnimationFrame(frame);return}
 if(active&&race){
  bankChanges()
  const before=race.s.event
  race.tick(Math.max(0,Math.min(.25,(ms-prev)/1000)))
  if(!before&&race.s.event&&!viewing&&ms>=priorityUntil&&race.s.time-spokenAt>=16){speak(race.s.title);spokenAt=race.s.time}
  if(ending&&!race.pending.length){ending=false;openMenu(true)}
 }
 const pace=(beginner&&!viewing?(ms<readUntil?.28:.64):1)*(active&&race?race.s.wave:1)
 acc+=Math.min(.08,(ms-prev)/1000)*pace;prev=ms;
 const {s}=game;
 const steer=touch.direction(performance.now(),w,assistedRoad());
 while(acc>=1/120){
  let axis=Number(keys.has('ArrowRight')||keys.has('KeyD'))-Number(keys.has('ArrowLeft')||keys.has('KeyA'));
  if(steer)axis=steer;
  if(axis)target=null;
  if(target!==null)axis=clamp((target-s.x)*3-s.vx*.07,-1,1);
  if(thumbId!==-1){
   const pos:any=controls().s
   const free=pos.tunnel||s.well||!assistedRoad()
   axis=free?lane:laneAxis(lane,pos.x,pos.vx)
  }
  // Repeat a held spin only on the ground. Never turn a held button into a midair slam.
  if(active&&!viewing&&course.id===0&&bonus&&'renderStage' in bonus&&(keys.has('ArrowDown')||swipes.size||keys.has('KeyS'))){
   const b=bonus.s as any
   if(!b.tunnel&&!b.y&&(b.z<=90||b.z>=117.1&&b.z<126||b.z>=151)&&b.cool<=0)bonus.down()
  }
  let held=!!swipes.size||keys.has('ArrowDown')||keys.has('KeyS')
  const pos=controls().s as any
  const steering=axis
  if(course.id===1&&assistedRoad()&&!bonus&&!s.n&&!axis&&s.carry==='bread'&&game.goal()?.move==='toss'&&target===null){
   axis=laneAxis(0,s.x,s.vx)
  }

  const driving=thumbId!==-1||steering||touch.driving()||keys.has('KeyW')||course.id!==0&&(keys.has('ArrowDown')||keys.has('KeyS')||swipes.size)
  if(ending||!viewing&&ms<impactUntil){}else if(active&&viewing)replayTick()
  else if(active&&(!assistedRoad()||driving||s.delay||bonus&&!bonus.tip||(controls() as any).s.v>0||(controls() as any).s.y>0))controls().step(1/120,axis,held);
  else if(active&&bonus&&(pos.wellOpening>0||pos.logTime>0||pos.fuse>0||pos.dyed>0&&pos.z<118)){
   pos.waitFuse=true;bonus.step(1/120,0,held);pos.waitFuse=false
  }
  acc-=1/120
  if(studyingWord())break
 }
 if(studying?.open){requestAnimationFrame(frame);return}
 if(dashboard){el("manual").hidden=!active||!viewing;for(const id of ["bot","strong","plain"])(el(id) as HTMLButtonElement).disabled=!!s.reported.length&&!s.done}
 if(active&&!bonus&&!viewing&&!ending)enterRoad();

 const label=bonus&&'renderStage' in bonus?bonus.tip:bonus&&'k' in bonus?bonus.trail.name+' · '+(bonus.index+1)+'/6':s.well?'El pozo':game.task()[0],prompt=bonus?bonus.tip:s.well?'Desliza hacia abajo sobre cada tabla.':game.task()[1];
 const pilot=active&&assistedRoad()
 document.body.classList.toggle('pilot',pilot)
 const runState=pilot&&bonus&&'renderStage' in bonus?bonus.s as any:null
 const belowLog=course.id===1&&runState&&[42,151,171].some(z=>z-runState.z<5&&z>runState.z-.5)
 const nearRock=course.id===0&&runState&&[9,15,22,52,66,86,124,155,180].some(z=>z-runState.z<3&&z>runState.z-.4)
 const washLane=course.id===0&&runState&&!runState.tunnel?runState.guide||0:0
 if(runState&&washLane&&runState.waiting)rail.classList.add('waiting')
 else rail.classList.remove('waiting')
 rail.removeAttribute('data-guide')
 const actionKey=document.querySelector<HTMLButtonElement>('#pad [data-key=ArrowDown]')!
 const stageAction=bonus&&'renderStage' in bonus?(bonus.s as any).actionLabel:''
 const actionName=belowLog?'Baja':course.id===0&&runState&&!runState.tunnel?(runState.y>.08?'Slam':runState.z>90&&runState.z<151&&!(runState.z>=117.1&&runState.z<126)?'Slide':'Gira'):stageAction||'Acción'
 if(actionKey.textContent!==actionName){actionKey.textContent=actionName;actionKey.setAttribute('aria-label',actionName)}
 actionKey.classList.toggle('ready',!!(belowLog||nearRock||washLane===1||washLane===3))
 const riverTask=pilot&&course.id===1&&!bonus&&s.n===0&&!s.awarded
 const duckReady=pilot&&course.id===1&&bonus?.tip.startsWith('Dale pan')
 const throwReady=riverTask&&s.carry==='bread'&&s.z>=16&&Math.abs(s.x)<1&&(!s.shot||Math.abs(s.aim)>=1)
 el('feed').hidden=!(duckReady||throwReady)
 el('go').hidden=true
 if(duckReady||throwReady)setCaption('feed','Dar pan')
 const expanded=performance.now()<expandedUntil
 const delayHint=!bonus&&s.stopReason||''
 const short=!bonus&&['azureRope'].includes(game.goal()?.art)?'Salta · cuerda azul':!bonus&&label==='fecha'?'14 de mayo':!bonus&&label==='ayer'?'Hoy es martes':!bonus&&label==='equivocarse'&&s.phase?'Farol del oeste':bonus?shortStage(prompt||journeyGuide[course.id][2]):s.well?prompt:pathCall(game,sideMode,course.id).replace(/^[^·]+ · /,'')
 const cue=expanded?prompt||short:delayHint||short
 const shown=[expanded,label,cue,!!bonus].join('|')
 if(previous!==shown){
  previous=shown
  const voice=el('voice')
  voice.classList.toggle('expanded',expanded)
  voice.replaceChildren()
  if(!bonus&&!s.well){
   const word=document.createElement('strong')
   word.textContent=label
   voice.append(word)
  }
  if(cue.trim().toLowerCase()!==label.toLowerCase()||bonus)voice.append(document.createTextNode(' '+cue))
  if(expanded&&!bonus){
   const translation=meanings[label]||meanings[label.replace(/^(el|la|los|las) /,'')]
   if(translation){const hint=document.createElement('em');hint.textContent=translation;voice.append(hint)}
  }
 }
 el('detour').hidden=viewing||!active||!bonus&&(s.awarded<4||s.trailStep===6||!!s.delay||workshop||s.timeTrial);setCaption('detour',bonus?'Regresar':'Secreto')
 el('hint').hidden=!!bonus||!s.hints;
 setCaption('hint','?');
 paintWallet(balance(),s.stats.lives)

 const top=active?Math.ceil(header.getBoundingClientRect().bottom)+3:0
 const space=Math.max(90,h-top)
 const anim:any=controls().s
 const stamp=[active,viewing,race?.s.event,Math.floor((race?.s.time||0)*10),top,s.n,anim.tx,anim.ttl,anim.tunnel,anim.phase,anim.v,visualTier,s.clock,anim.t,anim.z,anim.x,anim.tip,anim.done,anim.spin,anim.crumbs,anim.action,anim.gold,s.trace,dressed,active?Math.floor(ms/33):0].join('/')
 if(stamp!==lastPaint||!manualRoad&&active){
  lastPaint=stamp
  beginScene(ms,top,space)
  ctx.save();ctx.fillStyle='#09202b';ctx.fillRect(0,0,w,h)
  ctx.translate(0,top);ctx.beginPath();ctx.rect(0,0,w,space);ctx.clip();world("begin",ctx,w,space,course.id)
  if(bonus&&'renderStage' in bonus)bonus.renderStage(ctx,w,space)
  else if(bonus&&'k' in bonus)drawPassage(ctx,bonus,s,w,space)
  else if(sideMode)sideView(ctx,game,w,space)
  else vista(ctx,game,w,space)
  world("flush",ctx)
  if(active&&bonus&&anim.nearLabel&&anim.lastLabel!==anim.nearLabel){
   if(callout(anim.nearLabel))anim.lastLabel=anim.nearLabel
  }
  shadowTrail(ctx,w,space)
  blendScene(ms,space)
  if(active)paintBursts(ctx,w,space)
  if(active&&race?.s.event)paintMoment(ctx,race.s,w,space)
  ctx.restore()
 }
 el('meter').style.width=(sideMode?s.awarded/count:(s.well?s.secret:s.z)/(count*length))*100+'%';
 requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
document.querySelector('small')!.textContent='EL CAMINO　 /　 '+course.world.toUpperCase();
document.querySelectorAll('nav a')[course.id].classList.add('chosen');
document.querySelector('h1')!.textContent=course.name;
if(course===rampart){el('copy').textContent='Frena en los refugios de los lados. Salta los rodillos o espera a que pasen. Toca para lanzar desde la raya dorada.';el('start').textContent='Cruzar la muralla'}
if(course===lions){el('copy').textContent='Mantén Acción en el borde para esperar. Los arcos rojos indican el alcance de las garras. Salta o sube a la franja central. Toca para lanzar desde la línea dorada.';el('start').textContent='Pasar en silencio'}
if(course===valley){el('copy').textContent='Baja por la cueva de la izquierda o por el zigzag. En la arena esquiva el fuego, salta la onda y agáchate bajo las alas. Tras cada ataque salta y cae sobre el sello dorado.';el('start').textContent='Descender al valle'}
if(course===shadow){el('copy').textContent='Busca las luces en la niebla. Al cambiar la vista corre hacia ti. Salta lo que viene de abajo. En la grieta espera al verde con Acción.';el('start').textContent='Seguir las luces'}
if(course===fair){el('copy').textContent='Los puestos cambian de dirección al sonar la campana. Rebota hasta los toldos o pasa por debajo. En el carro compensa las curvas y salta las ruedas.';el('start').textContent='Visitar la feria'}
if(course===mine){el('copy').textContent='Mantén un lado para cambiar de vía. Acción frena. En el desvío de plata toma la derecha para competir y salta la rampa para adelantar.';el('start').textContent='Subir al carro'}
if(course===saltRoad){el('copy').textContent='El centro blanco resbala. Las orillas oscuras frenan. Mira las cintas para anticipar el viento. Mantén Acción para sujetarte o salta para evitar la ráfaga.';el('start').textContent='Rodear el pilar'}
if(course===meadow){el('copy').textContent='Las piedras exteriores son secas. Usa el centro cuando baje el agua. En la crecida corre hacia ti y salta por encima de la cerca a cualquiera de los lados.';el('start').textContent='Cruzar el prado'}
if(course===ravine){el('copy').textContent='Salta la cuerda o usa Acción para soltar la red azul. Pasa bajo la división o rebota en la caja. Evita el espejo de la ruta brillante.';el('start').textContent='Seguir la cuerda'}
if(course===enchanted){el('copy').textContent='Mantén Acción junto a la tierra blanda para esconderte. Evita el enjambre por la izquierda o salta con el resorte. Busca la sala bajo las cajas.';el('start').textContent='Seguir el claro'}
if(course===beulah){el('copy').textContent='Espera sobre la piedra con Acción. Cruza cuando se abra la flor o evita el agua por la baranda derecha. Las terrazas giran al terminar la cuenta.';el('start').textContent='Cruzar las flores'}
if(course===crossing){el('copy').textContent='Busca la balsa en las ondas claras. Mantén Acción al embarcar para cruzar en el transbordador. Toca para nadar o saltar de una balsa a otra. El arco azul guarda un fragmento.';el('start').textContent='Cruzar el río'}
if(course.id===4){el('copy').textContent='Arrastra para elegir un sendero. Toca para saltar y desliza hacia abajo para agacharte o actuar. Vigila las flechas del jardín. El violín pone en juego una vida.';el('start').textContent='Entrar al jardín'}
if(course.id===1){
 el('copy').textContent='Arrastra para navegar. Toca para saltar o lanzar pan. Desliza hacia abajo para frenar o bucear. Salta para volver a la superficie.';
 el('start').textContent='Cruzar el pantano'
}

if(sideMode){
 el('copy').textContent='Busca el objeto en la aldea. Usa ↓ para actuar, bajar o lanzar. Salta dos veces para alcanzar los techos. Si ves una flecha en el borde, ve en esa dirección.';
 el('start').textContent='Entrar en el mercado';if(course===twins){el('copy').textContent='Las puertas dobles cambian de sala con ↓. En azul las charolas son estables. En rojo corres más, pero las charolas se pliegan. Lleva objetos de un lado al otro.';el('start').textContent='Entrar a las salas'}
 if(course===forge){el('copy').textContent='El resplandor avisa antes de cada llamarada. Baja tras el muro con ↓ o salta por la pasarela. Golpea los bloques desde abajo. Pulsa ↓ para soltar la vasija.';el('start').textContent='Entrar al horno'}
 if(course===baths){el('copy').textContent='Usa ↓ para sumergirte y ↑ para volver a la superficie. Pulsa ↓ junto a la balsa al ver la luz verde. La corriente te lleva por debajo de las rejillas.';el('start').textContent='Explorar los baños'}
 if(course===rakeShop){el('copy').textContent='Las líneas muestran hasta dónde llega el rastrillo. Salta los dientes, usa los altillos o baja la palanca con ↓ para detener el mecanismo.';el('start').textContent='Entrar en el taller'}
 if(course===hillCross){el('copy').textContent='Mantén ↓ y pulsa ↑ para cargar el salto. Busca el caminito entre las viñas. Al llegar a la Cruz detente un momento. Después puedes saltar hasta la campana.';el('start').textContent='Subir a la Cruz'}
 if(course===sleepers){el('copy').textContent='Mantén Acción para evitar las cadenas. Las dos madrigueras están conectadas. Busca un contrapeso para apartar el anclaje.';el('start').textContent='Entrar en la hondonada'}
 if(course===difficulty){el('copy').textContent='Mantén un lado para avanzar. Toca para saltar, otra vez para subir más. Acción activa las cuerdas y permite bajar un escalón. En la vagoneta salta las rayas rojas.';el('start').textContent='Subir la colina'}
 if(course===arbor){el('copy').textContent='Las tablas rayadas ceden bajo tus pies. Salta antes de que caigan. Una respuesta correcta refuerza la próxima tabla. Acción baja un piso.';el('start').textContent='Explorar el cenador'}
 if(course===maul){el('copy').textContent='Salta las barreras del carro. En el puente activa ambas palancas en cualquier orden. Salta la onda, aléjate del peso y rebota sobre el cierre dorado.';el('start').textContent='Cruzar el barranco'}
 if(course===palace){el('copy').textContent='Pulsa Acción al llegar la cabina. Las escaleras funcionan siempre. Busca una ventana iluminada y detén la plataforma con el tope.';el('start').textContent='Visitar el palacio'}
 if(course===cavern){el('copy').textContent='Evita las sombras. Cruza la columna por arriba o usa la semilla para pasar por el túnel. Lleva la piedra hasta la viga.';el('start').textContent='Entrar en la cueva'}
 if(course===inn){el('copy').textContent='Pasa bajo las mesas o salta las charolas. Rebota sobre los sacos para llegar al desván. Lanza el balón antes de la red.';el('start').textContent='Entrar en la posada'}
 if(course===trial){el('copy').textContent='Salta cuando la onda roja alcance la baldosa. Rebota en el escalón de latón. El tercer golpe abre una escalera secreta.';el('start').textContent='Entrar al tribunal'}
 if(course===roofs){el('copy').textContent='Usa Acción en las ventanas y los toldos. Lleva el jarrón al balcón para abrir un atajo. Las palmeras quedan fuera del alcance de los chorros.';el('start').textContent='Subir a los techos'}
 if(course===garden){el('copy').textContent='Acción sube a la balsa. Toca para saltar al ver el muelle verde. Sumérgete con Acción en los tramos azules. La rueda abre el viaje de regreso.';el('start').textContent='Cruzar en balsa'}
 if(course===prison){el('copy').textContent='Usa las bases azules para dejar o recuperar la llave. Las cadenas rojas avisan de una onda. Salta cada pulso y activa el cierre de bronce. La última placa tiene dos golpes.';el('start').textContent='Abrir las celdas'}
 if(course===mounts){el('copy').textContent='Mantén Acción para frenar en el hielo. En el elevador espera a que las plataformas coincidan y toca para saltar. Evita las bolas de nieve.';el('start').textContent='Subir entre la nieve'}
 if(course===abyss){el('copy').textContent='Las plataformas con grietas se rompen. Puedes subir por los laterales de piedra. La red devuelve al último rellano. Usa la luz para distinguir la puerta real.';el('start').textContent='Cruzar el precipicio'}
 if(course===tombs){el('copy').textContent='Sigue las figuras talladas. El farol abre un pasillo temporal. Vuelve al centro por la galería alta y activa las dos cerraduras.';el('start').textContent='Encender el farol'}
 if(course===trellis){el('copy').textContent='Cae sobre las hamacas y toca cuando la tela se tense para rebotar más alto. Usa las cuerdas para subir por los postes.';el('start').textContent='Subir al cenador'}
 if(course===city){el('copy').textContent='Usa Acción en el elevador para subir un piso. Cruza las tres galerías, entrega el mensaje al anfitrión y camina hasta la luz detrás de las puertas.';el('start').textContent='Caminar hacia la luz'}
 if(course===dustHall){el('copy').textContent='Cuando parpadee la flecha, salta sobre la rejilla para subir con el aire. Evita el polvo por arriba o empuja el barril. Pulsa ↓ para actuar.';el('start').textContent='Entrar al desván'}
 if(course===interpreter){el('copy').textContent='Explora las tres plantas del patio. Salta dos veces para subir de piso o usa ↓ en la cadena. Pulsa ↓ para actuar. Mira a la izquierda y pulsa ↓ en un arco abierto para tomar un atajo.';el('start').textContent='Entrar al patio'}
 if(course===sinai){el('start').textContent='Subir al monte';el('copy').textContent='Mantén ↓ y pulsa ↑ para un gran salto. Usa ↓ junto a la cadena o al elevador para subir. Salta contra la pared y vuelve a saltar para impulsarte.'}
}
 const guide='Mantén el lado izquierdo o derecho para moverte. Toca para saltar, incluso con otro dedo. Usa Acción para interactuar.';
 el('gestures').textContent=sideMode?guide:'Arrastra para girar o mantén un lado. Toca para saltar. Desliza hacia abajo para frenar o usa Acción.';
 for(const btn of document.querySelectorAll<HTMLButtonElement>('#pad button[data-key]')){
  const code=btn.dataset.key!
  btn.onpointerdown=e=>{
   if(viewing||!active||padPresses.has(btn))return
   e.preventDefault();padPresses.set(btn,e.pointerId);btn.setPointerCapture(e.pointerId)
   btn.classList.add('pressed');keys.add(code);target=null
   if(code==='ArrowDown')pressDown()
   if(code==='Space'){beatInput('J');controls().jump()}
  }
  const release=(e:PointerEvent,launch:boolean)=>{
   if(e.pointerId!==padPresses.get(btn))return
   padPresses.delete(btn);btn.classList.remove('pressed')
   if(launch)releaseDown(code)
   else{
    keys.delete(code)
    if(code==='ArrowDown'){finishAimPress(false);pressedAt=-1}
   }
  }
  btn.onpointerup=e=>release(e,true)
  btn.onpointercancel=btn.onlostpointercapture=e=>release(e,false)
 }


paceMode(beginner)
if(course.id===0)el('gestures').textContent='Hold Run and slide left or right. Tap Jump or Acción with your other thumb.';else if(manualRoad)el('gestures').textContent='Hold center to advance, either side to steer. Release to stop. Tap to jump.'
el('watchNew').hidden=workshop
const [journeyWord,journeyName,journeyGoal]=journeyGuide[course.id]
if(!workshop){
 document.querySelector('article small')!.textContent='EL CAMINO   /   '+course.world.toUpperCase()
 el('copy').textContent=journeyName+' · '+journeyGoal
 el('start').textContent='Jugar camino'
 el('jumpIn').textContent='Jugar reto · '+journeyWord
 el('jumpIn').onclick=()=>{selected.set('reto','1');el('start').click()}
}
if(selected.has('reto')&&!workshop){if(!manualRoad)el('gestures').textContent=guide;el('start').textContent='Jugar reto';el('jumpIn').hidden=true}
if(workshop){el('jumpIn').hidden=true;document.querySelector('h1')!.textContent='Práctica · El taller';el('start').textContent='Practicar';el('copy').textContent='Cinco encargos del taller. La práctica no cambia tus estrellas.'}

choice()

el('start').textContent='▶ Play'
el('settings').onclick=()=>panel.classList.remove('launch')
