import {pickupLayout,drawPickup,drawObjective} from './pickups.ts'
import {spendProtection,wrongAnswer,refillByEar} from './armor.ts'
import type {PortalOption,PortalGate} from './portal.ts'
import {pathCall} from './feedback.ts'
import {actionClip,clipFor,voiceBank} from './speech.ts'
import {fieldMode,fieldCourse,fieldLesson} from './field.ts'
import {cardStyle,studyScreen,recognition,studyDeck} from './recognition.ts'
declare const HOST_GLOSS:Record<string,string>
import {stages,journeyGuide} from './stages.ts'
import {entries} from './courses.ts'
import {platform} from './side.ts'
import {run,clamp} from './route.ts'
import {sideView} from './side-view.ts'
import {vista} from './vista.ts'
import {passage,drawPassage,treasureHunt} from './passage.ts'
import {cue,chapter,passages,coachTalk,sign,type Press} from './coach.ts'
import {director} from './director.ts'
import {setSigns,setPainter,type Painter} from './art.ts'
import {burst,clearBursts,coinHome,paintBursts} from './feedback.ts'
import {length} from './route.ts'
import {touchInput,laneAxis} from './touch.ts'
import {ink,world} from './art.ts'
import {heroSpot,rest,wear,gesture,gesturing,gestureStep} from './costume.ts'
import {TALL,emptySigns,signLog,heroBox} from './art.ts'
import {portal,portalArrival} from './portal.ts'
import type {PracticeHost} from './practice.ts'
export type SfxName = "good" | "bad" | "pop" | "flip" | "tick" | "win" | "jump" | "warp" | "shatter" | "crash";
/** word: the Spanish word being played · task: what to do now · call: urgent, now · near: the name of a thing beside the hero */
export type Say = 'word' | 'task' | 'call' | 'near';
export interface RoadConfig {
  stretch: number;
  seed: number;
  difficulty: number;
  beginner?: boolean;
  fromEs: string; toEs: string;
  toLandscape: string;
  isBoss: boolean;
  help: { lives: number; shield: number; revive: number; hints: number; enemySlow: number; coinBonus: number };
  hero: { stage: number; gender: "boy" | "girl"; sprite?: HTMLImageElement | null; paint?: (c: CanvasRenderingContext2D, p: { view: "side" | "act" | "rear" | "front"; f: number; wave?: number }, t: number) => boolean };
  /** The app's painter: the land, the ground and every thing as paintings (art.ts, Painter). Without it the road draws itself. */
  art?: Painter;
  words?: Array<{ es: string; en: string; emoji: string }>;
  /** he goes on from a campfire (task number) that he reached after so many seconds of play */ from?: { n: number; t: number };
  host: PracticeHost & { runs?:string[][]; /** he has come to a campfire: true = he knows his words and may go on from here next time */ camp?(n:number,seconds:number):boolean; introduce?(es:string):void; stripChanged?():void; practice?(id:string,ok:boolean,assisted:boolean):void; recall?(words:string[],weakest:boolean):PortalGate[];pair?(es:string,other:string,met:string[]):PortalOption[]; speak(es: string, how?: Say, done?: () => void, current?: () => boolean): void; sfx(name: SfxName): void; /** everything that is seen and should be heard: the page plays its own recordings (steps, tools, what broke) instead of the few general sounds */ heard?(kind: string, info?: { grip?: string; data?: unknown; side?: boolean }): void;
    /** Is there a recording of this exact line? Full-frame paths only write what can be heard. */
    voiced?(es: string): boolean;
    /** the page shows the instructions itself, piece by piece with pictures: the chapter cards leave their sentence to it */ strip?: boolean };
  /** The page draws its own buttons over the scene (paths without a built-in button row). */
  pads?: boolean;
  /** Full frame: the path fills a w x h logical screen of any shape. The page draws hearts, words and buttons over it. */
  view?: { w: number; h: number };
}
export interface RoadResult {
  win: boolean; stars: 0 | 1 | 2 | 3; coins: number; shards: number; deaths: number; seconds: number; wordsHeard: string[];
}
export interface RoadGame {
  start(): void; pause(): void; resume(): void; destroy(): void;
  setScale(cssPixelsPerLogical: number): void;
  input: { setLeft(v: boolean): void; setRight(v: boolean): void; setJump(v: boolean): void; setDown(v: boolean): void };
  state(): { /** the campfires of this road: task number, + when it burns for him */ fires: string; /** where the hero stands (feet, screen points) and how big a drawing unit is */ heroX: number; heroY: number; heroK: number; /** how tall he is on the screen */ heroH: number; shield: number; revive: number; lives: number; maxLives: number; progress: number; coins: number; shards: number; task: number; tasks: number; portals: number[]; picking:boolean; portal: boolean; twoLanes:boolean; waiting: boolean; cards: boolean; row: boolean;
    /** What the page shows around the scene (full frame). */
    word: string; known: boolean; /** a word met for the first time: its picture leaps out while it is said */ fresh: boolean; line: string; press: string; grip: string; busy: boolean; scene: string; steer: boolean; secret: boolean; inside: boolean; hints: number };
  /** The page's own buttons for the bonus room, a hint and "say it again". */
  secret(): void; hint(): void; again(): void;
  /** Path 1 walks while the thumb rests on the pad: -1, 0 (straight on) or 1. null = thumb lifted. */
  steer(lane: number | null): void;
  /** The screen changed shape. */
  frame(w: number, h: number): void;
  /** Test hook: the lane of the right gate while a portal is open. */
  solvePortal(): number | null;
  /** Test hook: the running parts, for scripted play. */
  debug(): any;
}

/** The Spanish words of a path, in order. The page uses them to line up its own word records. */
export function pathWords(n:number):string[]{const c:any=entries[n];return (c.words??c.sections.flatMap((z:any)=>z.words)).map((w:any)=>w[0])}
/** Tasks that begin a section after the first (a natural pause between two rooms), without the one that opens the path's big challenge. */
export function portalStops(course:any,guide:string[]):number[]{
 const all=course.words??course.sections.flatMap((z:any)=>z.words)
 const starts=course.words?[5,10,15,20]:course.sections.map((_:any,i:number)=>course.sections.slice(0,i).reduce((n:number,z:any)=>n+z.words.length,0)).slice(1)
 return starts.filter((n:number)=>n<all.length&&all[n][0]!==guide[0])
}
declare function preparePilgrim():Promise<void>
export function createRoadGame(canvas:HTMLCanvasElement,cfg:RoadConfig,onDone:(r:RoadResult)=>void):RoadGame {
 const course=fieldCourse(entries[cfg.stretch]);
 if(!course)throw new RangeError('stretch');
 const side=!('words' in course);
 const tasks='words' in course?course.words:course.sections.flatMap(z=>z.words);
 Object.assign(gesture,{grip:"",age:9,side:1,shown:0,pressed:0})
 wear(cfg.hero.paint??null);setPainter(cfg.art??null)
 const context=canvas.getContext('2d')!,{box,text}=ink(context);
 const {host}=cfg,heard=new Set<string>(),ids=new Map<string,string>(),helped=new Set<string>(),touch=touchInput();
 let view=cfg.view?{...cfg.view}:null
 const show=view?director(canvas,()=>view!,(es,done)=>say(es,'call',done),name=>host.sfx(name as SfxName),!!host.strip,course.id):null
 let frame=0,running=false,started=false,dead=false,previous=0,acc=0,seconds=0,scale=1;
 let left=false,right=false,jumping=false,down=false,target:number|null=null;
 let seenStage=false,extra:ReturnType<typeof passage>|ReturnType<typeof treasureHunt>|ReturnType<typeof stages[number]>|null=null;
 const kit={crossStoryComplete:true,help:cfg.help};
 const game:any='words' in course?run(course,cfg.seed,notify,kit):platform(course,cfg.seed,notify,kit);
 const s=game.s;s.hero=cfg.hero;
 const bank=voiceBank(entries)
 const heardLine=(line:string)=>!!host.voiced?.(line)
 const say=(line:string,how:Say='word',done?:()=>void)=>{
  if(host.runs&&(!fork||how!=='word')){done?.();return}
  const clip=host.runs||heardLine(line)?line:clipFor(bank,line)
  if(!clip){done?.();return}
  // The child may finish the action while a previous clip is playing.
  // Keep the word and any required completion callback.
  const n=s.n,phase=s.phase
  const current=how==='task'&&!done&&!extra?()=>!s.done&&s.n===n&&s.phase===phase&&!gateway&&!extra:undefined
  host.speak(clip,how,done,current)
 }
 const pairs=!!view&&!!host.pair
 const pace=[2.32,2.48,2.24,2.16,2.31,2.51,2.39,2.4,2.43,2.36,2.42,2.45,2.42,2.48,2.48,2.75,2.58,2.41,2.32,2.52,2.62,2.46,2.4,2.51,2.45,2.46,2.59,2.63,2.59,2.66,2.73,2.49,2.55,2.67,2.56,2.62,2.73,2.53,2.52,2.74][course.id]
 const light=pairs&&!!pace&&!!host.recall
 const deck=light?host.nextWords(tasks.length).map(w=>w.es):[]
 const runs=host.runs
 const rhythm=!!runs
 const turns=runs?.map(group=>group.slice())??[]
 const runCount=turns.length
 const lessonIds=host.nextWords(tasks.length)
 if(rhythm)for(const w of lessonIds)ids.set(w.es,w.id)
 let playTime=0,turnWords:string[]=[],flown=false
 // Aim at the safe landings beside the long climbs, ferry and jump
 // sequences. Never open a pair while the child is still airborne.
 const landings:Record<number,number[]>={
  3:[17.8,17.8,16.6,17.8,17.8,17.8,17.8],
  9:[18.6,18.6,18.6,18.6,18,17.2,17.5],
  14:[19.5,19,19,19,18,17,17],
  22:[17.1]
 }
 let added=0,played=0,stamp=0,seen=0
 const planned=runs?.reduce((n,group)=>n+group.length,0)??0
 // The words belong to the whole road. By the clock alone a slow walker had answered everything
 // after three minutes and played the second half without a word of Spanish. So the walker's own
 // speed tells how long the road still is, and the questions are spread over that time.
 // Some roads count only four long stages: the time already spent inside the present one is taken off, or the estimate
 // grows while he walks and all the time left over piles up before the last flight (road 4: 90 s without a question).
 const ahead=()=>{if(s.awarded/tasks.length<.12||played<30)return 0;const each=stamp/s.awarded;return (tasks.length-s.awarded)*each-Math.min(played-stamp,each*.85)}
 // The second half of a road is a little longer than the first (measured on all 40): 1.13.
 const spare=()=>turns.length>1&&deck.length>=5?Math.min(4-added,Math.floor((22-planned)/2)-added):0
 const spread=()=>Math.min(70,1.13*ahead()/Math.max(1,turns.length+Math.max(0,spare())))
 const interval=()=>{const base=landings[course.id]?.[runCount-turns.length]??18,far=spread();return far>22?far:base}
 // A slow walker gets old words again in between (at most 24 questions on a road, the extra landings at the exit included). Each extra pair
 // must be old, spaced and already tried. The last group stays for the exit.
 function lateReview(){
  if(ahead()<26&&s.awarded/tasks.length>.5||deck.length<5)return
  // Never the word just asked and never one spoken a moment ago. All the rest is a wish, not a wall:
  // with six words in the lesson no pair was ever "rested" enough, and road 25 went two minutes without a question.
  const most=ahead()/turns.length>35?4:3,last=recent[recent.length-1]
  const tired=(w:string)=>Number(recent.includes(identity(w)))+Number(turns[0].includes(w))
  const pair=deck.filter(w=>shownHere.has(w)&&count(w)<most&&!cooldown(w)&&identity(w)!==last)
   .sort((a,b)=>tired(a)-tired(b)||Number(missedWords.has(b))-Number(missedWords.has(a))||count(a)-count(b)).slice(0,2)
  if(pair.length===2){turns.unshift(pair);added++}
 }
 // Match each course's native distance to eight stretches of action.
 const actionRate=[
  1,1.06,1.21,1.052,1.136,1.271,1.193,1.184,1.068,1.064,
  1.088,1.14,1.056,1.128,1.027,1.431,1.113,1.179,.988,1.271,
  1.228,1.2,1.144,1.237,1.157,1.052,1.315,1.273,1.216,1.332,
  1.34,1.355,1.342,1.395,1.259,1.313,1.362,1.365,1.436,1.427
 ][course.id]??1
 const starter=!rhythm&&light&&course.id<5&&deck.length>0&&deck.length<tasks.length
 const plan=tasks.map((task,n)=>starter?deck[n%deck.length]:task[0])
 const targetWord=()=>rhythm?(fork?lesson.es:''):plan[s.n]??game.task()[0]
 const heardCount=new Map<string,number>()
 function countWord(w:string){heardCount.set(w,(heardCount.get(w)??0)+1)}
 const count=(w:string)=>heardCount.get(w)??0
 const upcoming=(w:string)=>starter&&plan.slice(s.n,s.n+5).includes(w)
 const drum=()=>light&&course.id===4&&!extra&&game.goal()?.art==='drum'
 const onFoot=()=>light&&side&&!extra&&!cross()&&(s.n>0||course.id===2||course.id===3||s.forge)&&!s.cart&&!s.loop&&!s.pair&&!['spell','waveJump'].includes(game.goal()?.[3])
 const spelling=()=>light&&side&&!extra&&game.goal()?.[3]==='spell'
 const starLift=()=>light&&side&&!extra&&game.goal()?.[3]==='rescue'
 const firstLift=()=>starLift()&&s.tombs&&!s.n
 const welcome=()=>light&&s.city&&!extra&&!s.n
 const lifeline=()=>light&&s.crossing&&!extra&&(!s.n||s.n===8)
 const orchard=()=>light&&s.flowers&&!extra&&(!s.n||s.n===19)
 const canopy=()=>light&&s.trellis&&!extra&&!s.n
 const owlSong=()=>light&&s.woods&&!extra&&(!s.n||s.n===10)
 const netLeap=()=>light&&s.ravine&&!extra&&(!s.n||s.n===11||s.n===20)
 const cliffMail=()=>light&&s.abyss&&!extra&&!s.n
 const lookout=()=>light&&s.mounts&&!extra&&!s.n
 const crank=()=>light&&s.prison&&!extra&&!s.n
 const tremor=()=>light&&!extra&&(s.prison||s.city)&&game.goal()?.[3]==='quake'
 const fenceRun=()=>light&&s.meadow&&!extra&&!s.n
 const lambFerry=()=>light&&s.garden&&!extra&&(!s.n||s.loop)
 const saltSlide=()=>light&&s.saltRoad&&!extra&&!s.n
 const updraft=()=>light&&s.mine&&!extra&&!s.n
 const siding=()=>light&&s.mine&&!extra&&s.n>=5&&s.n<=9&&s.z-s.n*length<4.6
 const windowLift=()=>light&&s.roofs&&!s.n&&!extra
 const trialJump=()=>light&&s.trial&&!s.n&&!extra
 const hammer=()=>light&&s.trial&&!extra&&game.goal()?.[3]==='gavel'
 const fetchBalloon=()=>light&&s.fair&&!s.n&&!extra
 const supper=()=>light&&s.inn&&!s.n&&!extra
 const echoThrow=()=>light&&s.cavern&&!s.n&&!extra
 const twilight=()=>light&&s.fog&&!s.n&&!extra
 const seller=()=>light&&s.valley&&!s.n&&!extra
 const sealFight=()=>light&&s.valley&&!!s.arena&&!extra
 const balcony=()=>light&&s.palace&&!s.n&&!extra
 const watchful=()=>light&&s.lions&&!s.n&&!extra
 const warning=()=>light&&s.maul&&!s.n&&!extra
 const letterRun=()=>light&&s.arbor&&!s.n&&!extra
 const soaring=()=>light&&s.peak&&s.n===tasks.length-1&&!extra
 const roofLift=()=>light&&s.peak&&!s.n&&!extra
 const guideChild=()=>light&&s.roots&&!s.n&&!extra
 const echoHill=()=>light&&s.hill&&!s.n&&!extra
 const cross=()=>light&&s.hill&&s.n===tasks.length-1&&!extra
 const zero=()=>light&&s.wall&&!s.n&&!extra
 const tune=()=>light&&s.work&&!s.n&&!extra
 const lily=()=>light&&s.bath&&!s.n&&!extra
 const seedRun=()=>light&&s.forge&&!s.n&&!extra
 const hanging=()=>light&&s.twins&&!s.n&&!extra
 const candle=()=>light&&s.dust&&s.n===0&&!extra
 const runway=()=>light&&s.court&&s.n===0&&!extra
 const courier=()=>light&&course.id===4&&s.n===0&&!extra
 if(light)seenStage=true
 if(side)s.finishAfterFlight=light
 s.paired=pairs
 // Keep the two introductory roads forgiving without letting coin
 // pickups pay for guessing every sign. Falls are still recoverable.
 // Coins still heal physical hits. On short sets the visible hearts
 // themselves are the budget for mistakes. No hidden accuracy test.
 const refill=refillByEar(s,course.id,pairs)
 if(rhythm)s.answerHearts=s.lives
 s.tender=light
 let heardRight=0
 const credit=()=>{
  if(!rhythm){refill();return}
  // Knowing words brings hearts back: every fourth right answer (every fifth on the last twenty roads),
  // never above the hearts of the start. Simulated on the 17 questions of a road: who knows 8 of 10
  // words wins 2 roads of 3 (before: 1 of 3), who guesses still loses 97 of 100.
  const start=s.stats.lives,need=course.id<20?4:5
  if(++heardRight%need===0&&(s.lives<start||s.answerHearts<start)){
   s.answerHearts=Math.min(start,s.answerHearts+1)
   if(s.lives<start)s.lives++
   host.sfx('good')
  }
 }
 if(pairs||fieldMode(course.id))s.engaged=true
 let cards:ReturnType<typeof recognition>|undefined
 // THE CAMPFIRES. Two places of every road (on a side view the beginning of a room, where everything is as new). Whoever loses or leaves
 // later goes on from there and not from the first step. The page lights the fire (host.camp), and only for one who knows his words.
 const places=side?course.sections.map((_,i)=>course.sections.slice(0,i).reduce((n,z)=>n+z.words.length,0)).slice(1):tasks.map((_,i)=>i)
 const camps=new Set<number>(rhythm&&host.camp?[.4,.7].map(f=>places.reduce((a,b)=>Math.abs(b-f*tasks.length)<Math.abs(a-f*tasks.length)?b:a)):[])
 const fires=[...camps].map(n=>({n,lit:false}))
 let hushed=false
 function goOn(n:number,time:number){
  if(!fires.some(f=>f.n===n))return
  hushed=true
  for(let i=0;i<n&&s.n<n&&!s.done;i++){const was=s.n;game.bypass();if(s.n===was)break}
  hushed=false
  s.awarded=seen=s.n;played=stamp=time;s.deaths=0
  // The questions of the first part have been answered already. Their words count as met.
  const gone=Math.max(0,Math.min(turns.length-3,Math.round(s.n/tasks.length*runCount)))
  for(const w of turns.splice(0,gone).flat())shownHere.add(w)
  for(const f of fires)if(f.n<=s.n){f.lit=true;camps.delete(f.n)}
 }
 // Portals: one word from the host's own list at every section change (see portal.ts). The path itself stands still meanwhile.
 const stops=new Set(rhythm?[]:starter?[8,12,16,20,23]:light?[8,12,16,tasks.length-6,tasks.length-3,tasks.length-1]:host.gate||host.gates?portalStops(course,journeyGuide[course.id]):[])
 const marks=rhythm?Array.from({length:runCount},(_,i)=>Math.round((i+1)*tasks.length/runCount)):[...stops]
 let asked=0,gateway:ReturnType<typeof portal>|null=null,arrival=0,arriving=false,warm=0,streak=0,easing=1,flash=1
 // The first moments in a new place are safe: nobody loses a heart to something they could not see coming.
 const shelter=(time:number)=>{const own=s as {halo?:number};own.halo=Math.max(own.halo??0,time)}
 /** He has moved or jumped at least once: until then the first shelter waits for him (measured 25 Dec: on roads 14, 18, 20 and 23 a heart was gone before anybody could play). */
 let touched=false
 const useHint=game.hint
 game.hint=()=>{const used=useHint();if(used)helped.add(targetWord());return used}
 let finalFlight=false
 const missedWords=new Set<string>()
 const spokenAt=new Map<string,number>()
 const recent:string[]=[],deferred=new Map<string,PortalGate>()
 const identity=(es:string)=>ids.get(es)??es
 function remember(id:string){recent.push(id);if(recent.length>3)recent.shift()}
 const wallTime=()=>performance.now()/1000
 function cooldown(es:string){return light?Math.max(0,20.2+(spokenAt.get(identity(es))??-99)-wallTime()):0}
 function recallFlight(){
  finalFlight=true
  if(rhythm){
   const group=turns.shift()
   if(!group||!enterFlight(host.recall!(group,false),true))endAttempt()
   return
  }
  // The last five words were previewed in the middle of the road.
  // Their next appearance was a safe physical try. Now win the escape.
  const review=deck.filter(w=>count(w)<3||missedWords.has(w))
  const older=deck.filter(w=>!review.includes(w)&&!cooldown(w)&&!recent.includes(identity(w)))
  const needed=host.recall!(review,true)
  const extra=host.recall!(older,true).slice(0,Math.max(0,5-needed.length))
  const final=[...needed,...extra]
  if(!enterFlight(final,true)&&side)game.finish()
 }
 function endAttempt(){
  if(s.done)return
  s.lives=0;s.done=true;notify('lose')
 }
 function openGateway(){
  stops.delete(s.n)
  const until=s.n
  const met=light?deck.filter(w=>shownHere.has(w)&&!upcoming(w)&&!recent.includes(identity(w))&&cooldown(w)<=.5&&(starter||count(w)<3||missedWords.has(w)))
    .sort((a,b)=>count(a)-count(b)||Number(missedWords.has(b))-Number(missedWords.has(a))||(spokenAt.get(identity(a))??0)-(spokenAt.get(identity(b))??0)).slice(0,5)
    :[...new Set(plan.slice(asked,until))]
  const tunnel=!light||s.n===8||s.n===16||s.n===tasks.length-3
  const one=host.gates?null:host.gate?.(),gates=host.gates?tunnel?host.gates(met):[]:one?[one]:[]
  asked=until
  if(light)gates.push(...host.recall!(met.filter(es=>!gates.some(g=>g.es===es)),false))
  if(light){
   // Two spellings can refer to one card. Keep the engine's pick once,
   // carrying it across the next physical section if it is too recent.
   for(const g of gates)deferred.set(g.id??identity(g.es),g)
   gates.length=0
   for(const [id,g] of deferred){
    if(recent.includes(id)||cooldown(g.es)>.5||upcoming(g.es))continue
    gates.push(g);deferred.delete(id)
   }
  }
  return enterFlight(gates,false)
 }
 function enterFlight(gates:PortalGate[],finale:boolean){
  if(!gates.length)return false
  clear();study.hide();acc=0
  let shot:HTMLCanvasElement|null=null
  try{shot=document.createElement('canvas');shot.width=canvas.width;shot.height=canvas.height;shot.getContext('2d')!.drawImage(canvas,0,0)}catch{shot=null}
  const first=!!host.firstGate?.()
  function watch(g:PortalGate){
   const reply=g.answer
   g.answer=right=>{
    if(rhythm)heard.add(g.es)
    countWord(g.es);remember(g.id??identity(g.es))
    streak=right?streak+1:0
    if(!right)missedWords.add(g.es)
    else{missedWords.delete(g.es);if(!g.fresh)credit()}
    reply(right)
   }
   return g
  }
  for(const g of gates)watch(g)
  // Keep the five closing moves together. At each landing choose an
  // eligible target, never one of the preceding three decisions.
  function reserve(at:number){
   if(rhythm){
    // The exit wants two right answers. A miss there costs one heart, like everywhere, and brings one
    // more word (first the ones missed before, never the one just shown), as long as there are hearts.
    // Before, one slip at the end lost the whole road with two hearts still left.
    if(!finale||gates.length>=5)return
    const just=gates[at-1]?.es
    const next=deck.filter(w=>w!==just&&shownHere.has(w)&&!gates.slice(at).some(g=>g.es===w))
     .sort((a,b)=>Number(cooldown(a)>2)-Number(cooldown(b)>2)||Number(missedWords.has(b))-Number(missedWords.has(a))||count(a)-count(b)||cooldown(a)-cooldown(b))
    const more=next.length?host.recall!([next[0]],false)[0]:undefined
    return more?watch(more):undefined
   }
   const pool=deck.filter(w=>shownHere.has(w)&&!upcoming(w)&&!cooldown(w)&&!recent.includes(identity(w))&&!gates.slice(at).some(g=>g.es===w))
   const next=pool.length?host.recall!([pool[0]],false)[0]:undefined
   return next&&watch(next)
  }
  function arrange(at:number){
   if(!light||rhythm)return
   const tail=finale?gates.length-5:gates.length
   const end=at<tail?tail:gates.length
   let best=-1,wait=Infinity
   for(let j=at;j<end;j++){
    const g=gates[j],delay=cooldown(g.es)
    if(recent.includes(g.id??identity(g.es))||delay>=wait)continue
    best=j;wait=delay
    if(!wait)break
   }
   if(best<0||wait>2){
    const next=reserve(at)
    if(next){gates.splice(at,0,next);return}
   }
   if(best>at)gates.splice(at,0,...gates.splice(best,1))
  }
  arrange(0)
  gateway=portal(s,gates,{id:course.id,first,swift:light,finale,wait:cooldown,arrange,reserve:light?reserve:undefined,intro:!rhythm&&first&&view&&heardLine(coachTalk.portal)?coachTalk.portal:'',streak,maxLives:s.stats.lives,shot,say:(es,done)=>{spokenAt.set(identity(es),wallTime());host.speak(es,'word',done)},sfx:name=>host.sfx(name as SfxName),lose:notify},()=>{
   gateway=null;cards?.rest();clear();acc=0
   if(dead||s.done)return
   if(rhythm){
    playTime=0
    if(finale&&!s.lives){endAttempt();return}
   }
   arriving=!rhythm&&!finale;flash=warm=0;arrival=0;easing=0;before=place();shelter(1.6)
   if(finale&&side){
    if(s.awarded===tasks.length){game.finish();return}
    s.finishAfterFlight=false
   }
   if(view&&(finale||rhythm)){
    // Dissolve the last painted frame over the road, including the mid-flight return.
    if(finale)flash=1
    last=Object.assign(document.createElement('canvas'),{width:canvas.width,height:canvas.height})
    last.getContext('2d')!.drawImage(canvas,0,0)
    melting=1;meltFrom=performance.now()
    if(!side)target=s.x
   }
   if(view&&side&&!light&&heardLine(game.zone().name)){sceneName=game.zone().name;sceneTime=2.6;say(sceneName,'call')}
   if(!pairs)say(game.task()[0])
  })
  return true
 }
 cardStyle.heardOnly=!!cfg.view
 /** Tasks where several things can be taken and only one is the word. */
 const chosen=new Set<number>(tasks.flatMap((t:any,i:number)=>t[3].some((p:any)=>Array.isArray(p)?p[3]==='wrong':p.move==='miss')?[i]:[]))
 // THE LESSON, without stopping (full frame): when a new word comes up it is said, its picture leaps into the words panel and the world slows down for a breath.
 // It is asked later in the action itself: in the choice the level makes with it, and at the next portal.
 // Road and task numbers are zero-based. These props already represent
 // their word. Keep the picture through collection instead of turning it
 // into a different object. Unlisted tasks use the word-to-prop reveal.
 const literal:Record<number,number[]>={
  0:[0,1,4,5,6,9,10,11,13,15,16,17,18,20,23,24],
  1:[0,2,3,5,9,13,14,15,16,17,18,24],
  2:[1,2,3,4,5,10,11,12,14,15,17,21],
  3:[2,7,8,10,18],4:[0,1,3,6,7,8,9,11,13,14,15,16,17,18,22],
  5:[0,2,3,4,8,9,11,13,14,15,16,23],6:[4,5,9,12,14,15],7:[4,8,15,17],
  8:[2,8,9,12,17],9:[3,5,6,15,20],10:[1,3,7,11,12,17],
  11:[1,2,3,4,5,6,7,9,10,11,14,15,19,20],12:[21],13:[17],
  17:[1,6,11],19:[1,6,11],20:[5],21:[4],22:[2],24:[6],25:[2,5,15],
  26:[10],27:[2,4,13],29:[3],37:[23],38:[6],
 }
 const lesson={n:-1,es:'',at:-99,fresh:false},shownHere=new Set<string>()
 // An answer belongs to the word, never to a jump or a button. The two signs
 // share one clock and one layout, independent of the position of the prop.
 type Sign=PortalOption & {turn?(c:CanvasRenderingContext2D,art:string,size:number):boolean}
 let fork:null|{options:Sign[],art:string,age:number,reading:number,readyAt:number,repeat:number,pending:number,launch:number,answer:number,ok:boolean,hint:boolean,last?:boolean}=null
 function speakFork(){
  const f=fork
  if(!f)return
  const seq=++f.reading
  f.readyAt=f.repeat=Infinity
  spokenAt.set(identity(lesson.es),wallTime())
  say(lesson.es,'word',()=>{if(seq===f.reading){f.readyAt=f.age+.81;f.repeat=f.age+3}})
 }
 function choose(i:number){
  const f=fork
  if(!running||!f||f.answer>=0||!f.options[i]||f.age<.25)return
  // A child's early tap counts once both signs are visible. The last
  // direction wins until the voice has finished and the quiet beat passes.
  if(f.launch<0)f.pending=i
 }
 function contact(){
  const f=fork!
  f.answer=f.age;f.ok=f.options[f.pending].right
  const id=ids.get(lesson.es)
  if(rhythm){
   heard.add(lesson.es)
  }
  countWord(lesson.es);remember(id??lesson.es)
  if(id!==undefined){
   if(lesson.fresh)host.practice?.(id,f.ok,f.hint)
   else host.report(id,f.ok,f.hint)
  }
  helped.delete(lesson.es)
  if(!f.ok){
   missedWords.add(lesson.es)
   if(lesson.fresh){say(lesson.es);return}
   if(spendProtection(s,'mistake'))notify('guarded')
   // As in the tunnel, let the correct picture and the voice land
   // before the loss screen takes the last mistake away.
   else if(s.lives===1)f.last=true
   else wrongAnswer(s,notify,lesson.es)
   say(lesson.es)
  }else{if(!lesson.fresh&&!f.hint)credit();host.sfx('flip')}
 }
 // Only a word without a usable painting needs a written sign.
 const collecting=()=>!!(rhythm&&cfg.art&&fork&&!fork.options[0].label)
 function placeSigns(w:number,h:number){
  if(collecting())return pickupLayout(w,h,fork!.age,side)
  const wide=w>h,size=Math.min(106,w*.265,h*.29)
  const written=!!fork?.options[0].label
  const half=written?Math.min(wide?105:121,w*(wide?.146:.228)):size*.51
  const span=wide?Math.min(w*.16,124):w*(written?.249:.232)
  let y=h*.456
  // Jump under the sign. A fixed symmetric layout leaves room for a
  // landing, and never moves the target in response to steering.
  if(wide)y=Math.max(78+size*.54,h*.395)
  else y=Math.max(152+size*.54,h*.402)
  return {size,span,y,half}
 }
 function flight(w:number,h:number){
  const f=fork!
  const {size,span,y}=placeSigns(w,h)
  const start=f.launch<0?0:clamp((f.age-f.launch)/.38,0,1)
  const back=f.answer<0?0:clamp((f.age-f.answer)/.46,0,1)
  const approach=clamp(f.age/.55,0,1)
  return {x:w*.5+(f.pending===1?span:-span),y:y+size*(collecting()?.22:f.options[0].label?.39:.51),pickup:collecting(),runner:!side,
   start,back,approach,clock:f.age,k:canvas.width/w,w,h}
 }
 function paintSigns(c:CanvasRenderingContext2D,w:number,h:number){
  const f=fork
  if(!f||!f.age)return
  const {size,span,y,half}=placeSigns(w,h)
  const elapsed=f.answer<0?0:f.age-f.answer,turn=clamp((elapsed-(f.ok?0:.65))/.48,0,1)
  const appear=clamp(f.age*4,0,1)
  f.options.forEach((o,i)=>{
   const right=o.right,lit=right&&(f.hint||f.answer>=0),drop=right?0:clamp(elapsed*2.8,0,1)
   if(collecting()){
    c.save();c.translate(w/2+(i?span:-span),y)
    drawPickup(c,cfg.art!,course.id,s.room,o,size,side,f.age,elapsed,lit,right&&f.answer>=0&&f.ok)
    c.restore()
    return
   }
   const flip=right?turn:0
   c.save()
   c.globalAlpha=appear*(1-drop)*(1-clamp((flip-.78)/.22,0,1))
   c.translate(w/2+(i?span:-span),y+size*(drop*drop+.4*(1-appear))+Math.sin(f.age*3)*3)
   c.rotate(Math.sin(f.age*3)*.035+drop*.6)
   c.scale(f.art?Math.abs(Math.cos(flip*Math.PI)):1,1)
   const r=o.label?size*.39:size*.51
   c.shadowColor=lit?'#ffde53':'#120e24aa';c.shadowBlur=lit?25:12;c.shadowOffsetY=lit?0:6
   c.beginPath();c.roundRect(-half,-r,half*2,r*2,size*.16)
   const edge=c.createLinearGradient(0,-r,0,r)
   edge.addColorStop(0,'#fffbe1');edge.addColorStop(.5,'#e6ad57');edge.addColorStop(1,'#93502e')
   c.fillStyle=lit?'#ffec72':edge;c.fill()
   c.shadowColor='transparent';c.lineWidth=lit?5:2;c.strokeStyle=lit?'#fffbd2':'#582f26';c.stroke()
   if(o.label){
    c.fillStyle='#fff6d9';c.beginPath();c.roundRect(4-half,4-r,half*2-8,r*2-8,size*.13);c.fill()
    if(o.day){
     c.fillStyle='#af3539';c.beginPath();c.roundRect(4-half,4-r,half*2-8,15,[10,10,0,0]);c.fill()
     for(const x of [-.64,.64]){c.fillStyle='#47364c';c.beginPath();c.roundRect(x*half-3,-r-3,6,15,3);c.fill()}
    }
    o.paint(c,0,0,half*2-17)
   }else if(!f.art||flip<.5||!o.turn?.(c,f.art,size*.83))o.paint(c,0,0,size*.92)
   c.restore()
  })
 }
 function waitForChoice(dt:number){
  const f=fork!
  if(!f.age){
   if(f.options.some(o=>o.failed?.())){
    // A sheet failed all retries. Never ask for a blind guess or lock the road.
    fork=null;s.picking=false;s.flight=null;clear();say(lesson.es);return
   }
   if(!f.options.every(o=>o.ready?.()!==false))return
   const id=ids.get(lesson.es)
   if(id!==undefined&&lesson.fresh)host.report(id,null,false)
   speakFork()
  }
  gestureStep(dt,false)
  f.age+=dt
  if(f.answer<0){
   // Sliding the direction pad across a boundary keeps the run going.
   // A held thumb may change its mind until take-off.
   if(f.launch<0&&f.age>.25&&left!==right)f.pending=right?1:0
   if(f.launch>=0){
    if(f.age-f.launch>=.38&&f.age>=f.readyAt)contact()
   }else if(f.pending>=0&&f.age>=f.readyAt-.38){
    f.launch=f.age
    host.heard?.('jump',{side})
   }else if(f.age>=f.repeat)speakFork()
   return
  }
  if(f.age<f.readyAt||f.age-f.answer<(f.ok?.48:1.13))return
  if(f.last){wrongAnswer(s,notify,lesson.es);return}
  fork=null;s.picking=false;s.flight=null;clear();s.trace=0;lesson.at=seconds-LESSON
  arriving=false;warm=0;shelter(.9)
  if(rhythm){
   if(!turnWords.length)playTime=0
   return
  }
  const runLesson=starter&&course.id===0&&s.n===1
  const glimpse=light&&!starter&&s.n>=5&&s.n<10
  const es=runLesson?'corre':glimpse?plan[plan.length-10+s.n]:
   light&&!starter&&s.n>=10?plan.slice(0,s.n).find(w=>count(w)===2&&!cooldown(w)):undefined
  if(es){
   const option=host.pair!(es,'',[...shownHere]).find(o=>o.right)
   if(option){
    if(runLesson||glimpse)host.introduce?.(es)
    countWord(es)
    returning={option,es,at:wallTime(),until:wallTime()+9}
    host.stripChanged?.()
    speakReturn(returning)
   }
  }
  if(!side&&game.goal())target=game.goal().x
 }
 function teach(){
  if(s.done||extra||gateway||stops.has(s.n)||lesson.n===s.n)return
  if(rhythm){lesson.n=s.n;return}
  ask(targetWord())
 }
 function ask(es:string){
  returning=undefined
  lesson.fresh=es!==lesson.es&&!shownHere.has(es)&&!host.knows?.(es)
  lesson.n=s.n;lesson.es=es;lesson.at=seconds
  if(pairs){
   lastCue=cue('')
   const points=game.task()[3],wrong=points.find((p:any)=>side?p[3]==='wrong':p.move==='miss')
   const options=host.pair!(es,side?wrong?.[2]||'':wrong?.art||'',[...shownHere])
   if(options.length===2){
    clear()
    s.picking=true
    const prop=rhythm?'':side?game.goal()[2]:points.find((p:any)=>p.move!=='miss'&&p.z===wrong?.z)?.art??game.goal()?.art
    fork={options,art:options[0].label||game.task()[0]===es&&literal[course.id]?.includes(s.n)?'':prop,age:0,reading:0,readyAt:Infinity,repeat:Infinity,pending:-1,launch:-1,answer:-1,ok:false,hint:false}
   }
  }
  shownHere.add(es)
  if(!fork)say(es)
 }
 const chooses=()=>chosen.has(s.n)
 const LESSON=2.4,breath=()=>{if(rhythm)return 1;const age=seconds-lesson.at;return lesson.fresh&&!extra&&age<LESSON?1-.45*Math.sin(Math.PI*clamp(age/LESSON,0,1)):1}
 const study=view?{open:false,hide(){},blocking(){teach();return !!fork}}:fieldMode(course.id)?{open:false,hide(){},blocking(){
  if(!seenStage&&game.task()[0]===journeyGuide[course.id][0])return false
  return fieldLesson(game,say)
 }}:studyScreen(cards=recognition(game,studyDeck(course,HOST_GLOSS),notify,Math.random,es=>!!host.knows?.(es)),say,()=>{clear();acc=0},()=>{if(!s.done){say(game.task()[0]);say(actionClip(game.task()))}},host.leave&&(()=>host.leave!()))
 if(!cfg.hero.paint&&course.id>=1&&cfg.hero.gender==='boy'&&typeof preparePilgrim==='function')void preparePilgrim().catch(()=>{});
 const signals:Record<string,SfxName>={dove:'flip',pitch:'tick',bell:'good',bad:'bad',jump:'jump',win:'win',good:'good',coin:'tick',gem:'flip',wood:'pop',buzz:'bad',pop:'pop',water:'pop'};
 function stars(){return s.shards===3&&s.deaths<=1?3:s.pickedCoins>=.7*game.total?2:1}
 let pineUntil=0
 function notify(kind:string,data?:any){
  if(kind==='effect'&&data==='rest'&&twilight())pineUntil=wallTime()+.7
  if(dead||hushed)return;
  if(kind==='autoPress')gesturing(lastCue.grip||'✋',toward())
  if(kind==='hinted')helped.add(data)
  // a greeting made without the Action button (a jump beside a friend) is still a greeting: he waves when it comes out right
  if(kind==='effect'&&(data==='wave'||data==='shake')||kind==='report'&&data[1]===true&&!data[2]&&lastCue.grip==='👋'){if(gesture.grip!=='👋'&&gesture.grip!=='🤝')gesturing(data==='shake'?'🤝':'👋',toward())}
  if(!pairs&&kind==='missedPast'&&ids.has(data))host.report(ids.get(data)!,false)
  if(kind==='report'){
   const [n,value,skill]=data,es=tasks[n][0];
   if(!ids.size)for(const word of host.nextWords(tasks.length))if(!ids.has(word.es))ids.set(word.es,word.id)
   if(value===null){s.trace=0;if(!rhythm)heard.add(plan[n]??es)}
   // A fall or a crash is not a Spanish mistake: it costs a heart, never the word.
   const id=ids.get(es)
   // Without cards a finished task proves the word only when the player had to choose by it.
   if(id!==undefined&&!skill&&!pairs){host.report(id,view&&!fieldMode(course.id)&&value===true&&!chosen.has(n)?null:value,helped.has(es));if(value===true)helped.delete(es)}
  }
  if(view){
   // Full frame: the coach speaks every instruction (see coaching), so only urgent calls are left to say here.
   if(kind==='callout'&&extra){const call=heardLine(data)?data:String(data).split(/(?<=[.!])\s+/).reverse().find(heardLine);if(call&&wallTime()-(toldAt.get(call)??-99)>=20){toldAt.set(call,wallTime());say(call,'call')}}
   if(!pairs&&kind==='speak'&&!extra&&data!==game.task()[1])say(game.task()[0])
   effects(kind,data)
  }else
  if(course.id===2&&extra&&kind==='callout'&&['¡Fuego!','¡Huevo!','Lanza'].includes(data))say(data)
  if(!view&&kind==='speak'&&(!fieldMode(course.id)||extra||data!==game.task()[1]))say(extra?data:game.task()[0]);
  if(host.heard)host.heard(kind,{grip:lastCue.grip,data});else if(signals[kind])host.sfx(signals[kind]);
  if(kind==='win'||kind==='lose'){
   const win=kind==='win';pause();
   onDone({win,stars:win?stars():0,coins:win?s.settled:0,shards:s.shards,deaths:s.deaths,seconds,wordsHeard:[...heard]})
  }
 }
 let thumb=-1,lane=0
 const dock=course.id===0,row=dock&&!view
 const steerLane=(x:number)=>x<120?-1:x<240?0:1
 // Walking into a question must not choose for the child. Choosing a
 // sign must not walk off a ledge or answer the next sign either.
 let releaseLeft=false,releaseRight=false,idle=0,clearedAt=0
 // A finger that simply stays on the arrow is taken up again a good second after the question: before, it was ignored for ever
 // and the hero stood still under a pressed, lit arrow (road 25).
 const stillHeld=()=>!fork&&!gateway&&!s.picking&&!s.delay&&wallTime()-clearedAt>1.1
 function clear(){
  s.stuck=false;idle=0;releaseLeft||=left;releaseRight||=right;clearedAt=wallTime()
  thumb=-1;lane=0;left=right=down=jumping=false;target=null;touch.reset();swipes.clear()}
 function pause(){returning=undefined;if(fork&&fork.launch<0)fork.pending=-1;running=false;study.hide();cancelAnimationFrame(frame);clear()}
 function resume(){if(!started||running||dead||s.done)return;running=true;if(fork?.age&&(fork.launch<0||fork.readyAt===Infinity))speakFork();if(gateway)gateway.call();previous=performance.now();frame=requestAnimationFrame(tick)}
 function detour(){
  if(rhythm&&view){
   clear();lastCue=cue('');acc=0;show?.iris(null)
   extra=extra||s.trailStep===6?null:treasureHunt(s,notify,detour)
   if(!extra)shelter(.9)
   return
  }
  if(show&&!show.busy()){const inside=!!extra||s.trailStep===6;show.iris(inside||s.trailStep?null:{es:coachTalk.secret,art:['🗝️','⭐']})}
  clear();extra=extra||s.trailStep===6?null:passage(s,notify,()=>{extra=null;if(s.trailStep<6)detour();else{clear();say(game.task()[0])}});
  if(!view)say(extra?.tip||game.task()[0]);else if(!extra)say(game.task()[0])
 }
 const swipes=new Set<number>(),controls=()=>extra||game;
 /** Where the one he speaks to stands, on a road seen from behind. */
 const toward=()=>{const b=!side&&!extra?game.goal():null,x=b?b.x-(b.art==='woman'||b.art==='wave'?.78:0)-s.x:0;return Math.abs(x)>.12?Math.sign(x):0} // .78: these two are drawn beside the spot (graphics/world.js)
 /** The Action button. He does what its picture shows, whether or not something is near. */
 /** Steps while he runs, the landing after a jump, and the sound of what his hands do. */
 let footAt=0,stepped=0,wasUp=0,pressedAt=0,handsAt=0
 function footsteps(dt:number){
  if(!host.heard)return
  const h=controls().s as any,up=(h.y??0)>.12||h.ground===false
  // A fast stretch must not compress a held action into a rattle.
  if(gesture.pressed!==pressedAt){
   pressedAt=gesture.pressed
   const now=wallTime()
   if(now>=handsAt){handsAt=now+.23;host.heard('act',{grip:gesture.grip})}
  }
  if(up)wasUp+=dt;else{if(wasUp>.16)host.heard('land',{side:heroSpot.dir!==0});wasUp=0}
  if(!up&&heroSpot.run&&!h.delay&&!s.done&&!show?.busy()&&!gateway){if((stepped+=dt)>.29&&wallTime()>=footAt){stepped=0;footAt=wallTime()+.15;host.heard('step',{side:heroSpot.dir!==0})}}else stepped=.2
 }
 function act(){gesturing(lastCue.grip||'✋',toward());if(onFoot())game.padDown();else controls().down()}
 // While the lights help, a jump under a high ledge is strong enough for it (the first rooms use
 // the free double jump, and a beginner stood under that ledge for ever).
 const against=()=>s.race>0||game.raceStart()||s.wallTime>0&&game.goal()?.[3]==='rush' // against the clock the lights are on at once
 const guided=()=>light&&side&&!extra&&(!cross()||game.goal()?.[3]==='release')&&(!!led&&led===stepKey||against())&&!s.cart&&!s.loop&&!s.pair
 const input={
  setLeft(v:boolean){if(!v||releaseLeft&&stillHeld())releaseLeft=false;if(!releaseLeft&&running&&!study.open){if(v&&!left&&fork)choose(0);left=v}},setRight(v:boolean){if(!v||releaseRight&&stillHeld())releaseRight=false;if(!releaseRight&&running&&!study.open){if(v&&!right&&fork)choose(1);right=v}},
  setJump(v:boolean){if(!running||study.open||fork)return;if(v&&!jumping){if(onFoot()||guided())game.padJump();else controls().jump()}else if(!v&&jumping&&!extra){if(side){if(!onFoot()&&!guided())game.releaseJump()}else if(s.jumps&&s.v>4)s.v*=.79}jumping=v},
  setDown(v:boolean){if(!running||study.open||fork)return;if(v&&!down)act();down=v}
 };
 const abort=new AbortController(),options={signal:abort.signal},oldStyle=canvas.style.touchAction;
 window.addEventListener('blur',clear,options)
 canvas.style.touchAction='none';
 const pos=(e:PointerEvent)=>{const r=canvas.getBoundingClientRect();return [(e.clientX-r.left)/scale,(e.clientY-r.top)/scale]};
 const high=dock||!!cfg.pads // the bonus-room button sits in the top strip when buttons cover the bottom corner
 // The big challenge has no way out at first (leaving it by accident would be one more unexplained cut); after a while it can be skipped.
 let stageTime=0
 const available=()=>view&&extra&&!('k' in extra)?stageTime>75:!!extra||s.awarded>=4&&s.trailStep!==6&&!s.delay;
 canvas.addEventListener('pointerdown',e=>{
  if(!running)return;e.preventDefault();canvas.setPointerCapture(e.pointerId);
  const [x,y]=pos(e);
  if(show?.busy()){show.tap();return}
  if(gateway){gateway.pointer(...(view?gateway.view(x,y):[x,y]) as [number,number],true);return}
  if(view&&fork){
   const {span,size,half,y:cy}=placeSigns(view.w,view.h),dx=x-view.w/2
   if(Math.abs(y-cy)<size*.68&&Math.abs(Math.abs(dx)-span)<Math.min(span-2,half+12))choose(dx>0?1:0)
   return
  }
  if(arrival>.45)arriving=false
  if(view){touch.begin(e.pointerId,x,y,performance.now(),s.x,side||!!extra&&'targets' in extra);return}
  if(row&&y>=890){
   if(x<360){thumb=e.pointerId;lane=steerLane(x);target=null}
   else if(x<540)controls().jump()
   else {swipes.add(e.pointerId);act()}
   return
  }
  if(available()&&x<182&&(high?y>=110&&y<175:y>902)){detour();return}
  if(y<175)return; if(y<310){if(x>588&&!extra)game.hint();else say(extra?.tip||game.task()[0]);return}
  touch.begin(e.pointerId,x,y,performance.now(),s.x)
 },options);
 canvas.addEventListener('pointermove',e=>{
  if(!running||fork)return;
  const [x,y]=pos(e);if(gateway){if(e.buttons||e.pointerType==='touch')gateway.pointer(...(view?gateway.view(x,y):[x,y]) as [number,number],false);return}if(e.pointerId===thumb){lane=steerLane(x);return}const a=touch.move(e.pointerId,x,y,view?.w??720,!side&&!extra);
  if(a==='action'){swipes.add(e.pointerId);act()}else if(a)target=clamp(a.origin+a.dx/(view?Math.min(83,view.w*.115):83),-2.5,2.5)
 },options);
 canvas.addEventListener('pointerup',e=>{if(e.pointerId===thumb)thumb=-1;swipes.delete(e.pointerId);if(running&&touch.end(e.pointerId,performance.now())==='jump')controls().jump()},options);
 for(const type of ['pointercancel','lostpointercapture'] as const)canvas.addEventListener(type,e=>{if(e.pointerId===thumb)thumb=-1;touch.cancel(e.pointerId);swipes.delete(e.pointerId)},options);

 function scenery(c:CanvasRenderingContext2D,w:number,h:number){
  c.save();c.beginPath();c.rect(0,0,w,h);c.clip();world("begin",c,w,h,course.id)
  if(extra&&'renderStage' in extra)extra.renderStage(c,w,h);else if(extra&&'targets' in extra)extra.draw(c,w,h);else if(extra&&'k' in extra&&'index' in extra)drawPassage(c,extra,s,w,h);else if(side)sideView(c,game,w,h);else vista(c,game,w,h)
  world("flush",c);c.restore()
 }
 // ---- full frame: scene changes, the coach and the small signs ----------------------------------
 const place=()=>{const b=controls().s as any;return {b,x:b.x,y:b.y||0,z:b.z||0,door:['room','mirror','cellar','tunnel'].map(k=>k==='room'?(b===s&&!side?0:b.room||0):!!b[k])}}
 let hearts=s.lives,againAt=-99
 let before=place(),sceneName='',sceneTime=0
 /** After every step: did the hero jump to another spot, or did the picture change? Then the director shows how. */
 function cut(){
  const was=before,now=before=place()
  if(!show||show.busy())return !!show?.busy()
  if(was.b!==now.b)return false
  const changed=now.door.findIndex((d,i)=>d!==was.door[i])
  if(changed>=0){
   show.iris();const line=changed?passages[['room','mirror','cellar','tunnel'][changed]]?.[now.door[changed]?0:1]:side&&now.b===s?game.zone().name:''
   if(line&&!(changed===1&&now.b===s))say(line,'call')
   return true
  }
  const far=Math.abs(now.x-was.x)>1.1||Math.abs(now.y-was.y)>1.1||Math.abs(now.z-was.z)>1.5
  if(far&&s.lives<hearts&&seconds-againAt>20){againAt=seconds;say(coachTalk.again,'call')}
  hearts=s.lives
  if(far)show.glide(now.b,[was.x,Math.max(was.y,-1),was.z],[now.x,now.y,now.z])
  return far
 }
 // Test hook: a recorded run is fed through the real loop, so scene changes, speech and pictures can be checked as a player meets them.
 let script:null|{main:number[][],stage:number[][]}=null
 function play(){
  for(;;){
   if(!extra&&(stops.has(s.n)||study.blocking()))return // a word card holds the road still: a recorded step must wait for it, or the run falls out of step
   const rows=extra&&!('k' in extra)?script!.stage:script!.main,row=rows[0]
   if(!row){script=null;return}
   if(row[0]===0){controls().jump();rows.shift()}else if(row[0]<0){act();rows.shift()}
   else{row[0]--;const [n,axis,hold]=row;if(!n)rows.shift();controls().step(1/120,axis,!!hold);return}
  }
 }
 let pendingCue='',pendingAt=0,pendingX=0,pendingY=0,pendingZ=0
 let spoken='',still=0,quiet=0,lastCue=cue('Avanza'),nearSaid='',plain=0
 const toldAt=new Map<string,number>()
 function near(){
  if(side)return game.task()[3].some((p:any)=>Math.abs(p[0]+(s.pushed||0)-s.x)<1.4&&Math.abs(p[1]-s.y)<2.2)
  return game.task()[3].some((b:any)=>{const d=b.z+s.n*length-s.z;return d>-1&&d<7})
 }
 /** One instruction at a time, always spoken: when it changes, and again when the player seems stuck. */
 // A ride or a jump finishes before a sign can take the controls.
 const landed=()=>s.ground&&!s.travel&&!s.boat&&!s.cart&&!s.loop&&!s.pair&&!s.ladder&&!s.belt&&!s.projectile&&!s.buffer
 // A child who needed the lights keeps them until this errand is done (letting go at the first
 // step left the player standing again: twelve side roads never ended). Needing them often makes
 // them come sooner, an errand done alone makes them wait again.
 let stepKey='',best=Infinity,led='',needed=0
 function checkProgress(dt:number){
  const key=s.room+'-'+s.n+'-'+s.phase
  const goal=game.goal()
  // A higher floor in the wrong direction or walking against a wall is
  // not progress. Ignore moving scenery and use the real, unscaled clock.
  const x=side?(goal[3]==='toss'||goal[3]==='push'?goal[4]:goal[0]):goal.x
  const gap=side?Math.hypot(x-s.x,goal[1]-s.y):Math.hypot(x-s.x,goal.z+s.n*length-s.z)
  if(key!==stepKey){needed=stepKey&&led===stepKey?Math.min(3,needed+1):Math.max(0,needed-1);led=''}
  if(key!==stepKey||s.delay||(!side||landed())&&gap<best-.24){
   stepKey=key;best=gap;idle=0
  }else idle+=dt
  // Against the clock the lights come on at once: two seconds of waiting were half of the time.
  const race=side&&(s.race>0||s.ghost>0||s.wallTime>0)
  s.stuck=idle>=(race?.5:5-needed)&&(!side||landed())
  // On something bouncy he never stands still, and the lights never came: he bounced up and down for ever (road 33).
  if(s.stuck||side&&idle>=6.5-needed&&!s.travel&&!s.boat&&!s.cart&&!s.loop&&!s.pair&&!s.ladder&&!s.belt&&!s.projectile)led=key
 }
 function objective(w:number,h:number){
  if(!cfg.art||!rhythm||extra||gateway||returning||s.done||s.delay||s.picking)return
  if(sealFight()){
   const landing=s.arena>=2
   drawObjective(context,cfg.art,w,h,s.clock,landing?'crest':'fire',
    landing?'up':['left','up','hold'][s.counters],0,0,-1)
   return
  }
  const g=game.goal()
  if(!g)return
  const waiting=side&&(g[3]==='wait'||g[3]==='release')&&Math.abs(g[0]-s.x)<1.23&&Math.abs(g[1]-s.y)<1.1
  const race=side&&s.race>0,clock=side&&s.wallTime>0&&g[3]==='rush'
  const urgent=race||clock||side&&game.raceStart()
  if(!urgent&&!waiting&&!s.stuck)return
  const keys=lastCue.press
  // Aim across a gap first, jump at takeoff, then operate the prop.
  const dir=waiting?'pause':keys.includes('up')?'up':keys.includes('left')?'left':keys.includes('right')?'right':
   keys.includes('hold')?'hold':keys.includes('down')?(side&&s.y>g[1]+.94?'drop':'down'):
   urgent?(Math.abs(s.x-g[0])<.72?'drop':s.x>g[0]?'left':'right'):''
  if(!dir)return
  drawObjective(context,cfg.art,w,h,s.clock,side?g[2]:g.art,dir,
   (race?s.race:clock?s.wallTime:0)/actionRate,(race?g[4]||3:7)/actionRate,waiting?s.charge/(g[4]||.38):-1)
 }
 function coaching(dt:number){
  if(s.done||show?.busy()||gateway||study.open||fork)return
  if(returning&&wallTime()>=returning.until){returning=undefined;host.stripChanged?.()}
  if(extra&&'targets' in extra){lastCue={es:'',press:extra.guide(),grip:''};return}
  const word=extra?'':targetWord(),now=cue(extra?extra.tip||'':pathCall(game,side,course.id),word)
  if(!extra&&!near())now.press=now.press.filter(p=>p==='left'||p==='right'||p==='up'&&/Salta/.test(now.es))
  if(pairs&&!extra&&!side){
   const b=game.goal()
   if(b?.move==='press')now.press=b.z+s.n*length-s.z<=1.8?['down']:now.press.filter(p=>p!=='down')
   if(course.id===1&&b?.move==='toss'&&b.z+s.n*length-s.z<=5&&!now.press.includes('down'))now.press.push('down')
   if(b?.move==='press'&&game.task()[3].some((p:any)=>p.move==='miss'&&p.z===b.z))now.press=now.press.filter(p=>p!=='down')
  }
  // Show the thumb cue immediately. A short automatic follow-through
  // (milk smashing the boxes, for instance) needs no second command.
  if(light&&!extra){
   const move=side?game.goal()?.[3]:game.goal()?.move
   if(side&&s.cart&&move==='railRun'){
    const near=s.rails.some((x:number)=>x>=s.x-.38&&x-s.x<4.8)
    now.press=near&&s.ground?['up']:[]
   }
   if(fetchBalloon()){
    now.es=s.phase===1?'Libera el globo.':''
    now.press=s.phase===1&&s.z>=12.99?['down']:[]
   }
   if(supper()){
    now.es=s.boat&&s.x>=22||s.phase===2?'Comparte el pan.':''
    now.press=s.phase===2&&Math.abs(s.x-35)<1.18?['down']:[]
   }
   if(echoThrow()){
    const ready=s.phase&&Math.abs(s.x-25)<1.34&&s.ground&&!s.projectile
    now.press=ready?['down']:!s.phase&&s.ground&&!s.y?['up']:[]
    now.es=s.projectile?'':s.phase?'Lanza desde la raya.':s.y>=3?'':'Salta a la roca.'
   }
   if(twilight()){
    now.es=s.phase?'':'Espera bajo el pino.'
    now.press=[]
   }
   if(seller()){
    now.es=s.phase?'La tienda vende imanes.':''
    now.press=[]
   }
   if(balcony()){
    now.es=s.phase&&!s.ladder?'Sube en la cabina.':''
    now.press=s.ladder?[]:s.phase===2&&Math.abs(s.x-15)<1.05?['down']:['right']
   }
   if(watchful()){
    now.es=s.phase?'Atrae las cinco monedas.':'Pasa por el centro.'
    now.press=!s.phase?[]:s.x<.48?['right']:s.x>1.6?['left']:[]
   }
   if(warning()){
    now.es=s.phase===1?'Recoge el papel.':s.phase===2?'Entrega la carta a la paloma.':''
    now.press=s.ground&&s.y<2?['up']:['right']
   }
   if(side&&s.maul&&move==='waveJump'){
    const ready=s.shock&&s.shock-s.x<5
    now.es=ready?'':'Espera la onda roja.'
    now.press=ready?['up']:[]
   }
   if(letterRun()){
    now.es=s.phase?'Dásela a la paloma.':''
    now.press=s.ground&&(s.y<1||s.y<3&&s.x>10||s.phase&&s.y<5&&s.x>16)?['up']:['right']
   }
   if(soaring()){
    now.es=s.travel||s.phase?'Entra al refugio.':'Usa la capa para volar.'
    if(!s.phase&&!s.travel&&!now.press.length)now.press=['right']
   }
   if(roofLift()){
    now.es=s.phase?'Rebota en la estrella.':''
    now.press=s.ground&&(s.phase?s.x>16:s.y<1)?['up']:['right']
   }
   if(guideChild()){
    now.es=!s.phase?'':s.phase===1?'Sube por la cadena.':'Llévalo a la bandera.'
    now.press=s.ladder?[]:s.phase===1&&Math.abs(s.x-23)<1.08?['down']:['right']
   }
   if(echoHill()){
    now.es=s.phase?'Salta a la bandera.':'Salta dos veces con la niña.'
    const atJump=s.ground&&(s.phase?s.x>=13.3:s.y<1||Math.abs(s.x-8)<1)
    now.press=atJump?['up']:['right']
   }
   if(cross()){
    now.es=s.burden?'Espera dos segundos sin moverte.':'Camina a la luz.'
    now.press=s.burden&&Math.abs(s.x-106)<1.25?[]:['right']
   }
   if(zero()){
    now.es=move==='jump'?'Salta al cero.':''
    now.press=move==='jump'&&game.goal().z-s.z<2.65&&!s.y?['up']:[]
   }
   if(tune()){
    now.es=s.phase?'Sintoniza la pantalla.':'Sube'
    now.press=s.y<1&&game.goal()[0]-s.x<6?['up']:['right']
   }
   if(lily()){
    now.es=s.boat||move==='serve'?'Entrega la carta al cartero.':'Sube a la balsa.'
    now.press=s.boat?[]:move==='board'&&!s.y&&s.x>6?['up']:['right']
   }
   if(seedRun()&&!s.phase){now.es='';now.press=['right']}
   if(hanging()){
    const close=move==='serve'&&Math.abs(s.x-game.goal()[0])<7
    now.press=close&&!s.y?['up']:[s.x>game.goal()[0]?'left':'right']
    now.es=move==='serve'?'Cuélgalo en el marco.':'Entra en la sala roja.'
   }
   if(candle()){
    if(!s.phase){now.es='';now.press=[]}
    // Call the candle during the last rolls, before take-off.
    if(move==='push'&&s.pushed>6.9||move==='light'){
     now.es='Enciende la vela.'
     if(move==='light')now.press=s.ground&&s.y<1?['up']:[]
    }
   }
   if(runway()){
    // The bell launches the plane almost immediately. Call the
    // destination while the child is approaching, not after takeoff.
    now.press=now.press.filter(p=>p!=='down')
    now.es=s.boat||move==='walk'?'':'Sube al avión.'
   }
   if(courier()){
    now.grip='✋'
    if(move==='deliver')now.es='Dáselo a la paloma.'
    else now.es=''
   }
   if(drum()){
    now.es='Salta al tambor.'
    now.press=['up']
   }
   const automaticBread=course.id===1&&s.n===0&&!s.phase
   // Announce the throw as soon as the bread is in hand. Only light
   // its button at throwing distance, after the child has heard it.
   // A second drum comes immediately after the first. Its lit button
   // carries the rhythm. A repeated instruction would mask the beat.
   const secondBeat=s.phase>0&&(side
    ?move==='bounce'&&game.task()[3].slice(0,s.phase).some((b:any)=>b[3]==='bounce')
    :move==='slam'&&game.task()[3].slice(0,s.phase).some((b:any)=>b.move==='slam'))
   if(!move||automaticBread||secondBeat||returning||!side&&s.phase>0&&!now.press.length&&move!=='toss'&&!courier()&&!zero()&&!watchful()&&!seller()&&!fetchBalloon())now.es=''
  }
  if(spelling()){
   const [x,,tile]=game.goal()
   now.es=tile==='S'?'Busca la letra S.':tile==='L'?'Toma la letra L.':tile==='U'?'Toma la letra U.':
    tile==='Z'?'Completa la palabra luz con la letra Z.':'Completa la palabra sur con la letra R.'
   now.press=tile==='U'||Math.abs(x-s.x)>.68?['right']:['down']
  }
  if(starLift()){
   const [x,y]=game.goal()
   now.press=s.projectile?[]:Math.abs(x-s.x)<.84&&Math.abs(y-s.y)<.9?['down']:now.press.filter(p=>p!=='down')
   if(firstLift())now.es=s.phase?'Libera el otro globo.':'Libera el primer globo.'
  }
  if(welcome()){
   now.press=s.phase===1&&s.ground&&Math.abs(s.x-19)<.74?['up']:[]
   now.es=s.phase===1?'Salta dos veces con el rey.':''
  }
  if(lifeline()){
   const b=game.goal(),line=b?.art==='azureRope',gap=b?b.z+s.n*length-s.z:99
   if(line)now.grip="✋"
   now.press=line&&gap<1.1?['down']:b?.move==='jump'&&gap<1.68&&!s.y?['up']:[]
   now.es=line?'Tira de la cuerda.':''
  }
  if(orchard()){
   const b=game.goal(),watering=b?.after==='splash'
   if(watering)now.grip='💧'
   now.press=watering&&b.z+s.n*length-s.z<=1.02?['down']:[]
   now.es=watering?'Riega la flor.':''
  }
  if(canopy()){
   now.press=s.sag?['up']:[]
   now.es=s.phase===2&&s.y===4?'Rebota más alto.':''
  }
  if(owlSong()){
   const b=game.goal(),bell=b?.art==='bell',close=bell&&b.z+s.n*length-s.z<(s.n?1.94:1.15)
   now.press=close&&!s.y?[s.n?'up':'down']:[]
   now.es=!bell?'':!s.n?'Toca la campana.':s.phase&&s.fx<.94?'Salta a la otra.':''
  }
  if(netLeap()){
   const b=game.goal(),net=b?.art==='net'
   now.press=net&&b.z+s.n*length-s.z<1.95&&!s.y?['up']:[]
   now.es=net?(!s.n?'Salta la primera red.':s.n===11&&s.phase===2?'Salta la segunda red.':''):''
  }
  if(cliffMail()){
   now.press=s.phase===2&&s.ground&&s.x>=17.12?['up']:[]
   now.es=s.phase===2?'Salta a la piedra.':''
  }
  if(lookout()){
   now.press=!s.phase&&Math.abs(s.x-14)<.7?['down']:[]
   now.es=s.phase?'':'Mira por el telescopio.'
  }
  if(crank()){
   now.es=s.phase?'Baja la palanca.':'Empuja la caja.'
   now.press=s.phase&&Math.abs(s.x-28)<.66?['down']:[]
  }
  if(tremor()){
   now.press=s.shock>=1.16&&s.ground?['up']:[]
   now.es=s.shock&&!s.pulses?'Salta la onda.':''
  }
  if(fenceRun()){
   const rail=game.goal()?.move==='jump'
   now.press=rail&&s.z>13.12&&!s.y?['up']:[]
   now.es=rail?'Salta la cerca.':''
  }
  if(lambFerry()){
   now.press=s.loop>4.23?['up']:[]
   now.es=s.loop>1?'Salta al muelle.':!s.n&&s.phase===1&&!s.loop?'Sube a la balsa.':''
  }
  if(saltSlide()){
   const patient=game.goal()?.move==='heal'
   now.press=patient&&s.z>=16.77&&Math.abs(s.x-1.5)<.94&&s.held<=.34&&!s.brake?['down']:[]
   now.es=patient?'Cura al herido.':''
  }
  if(updraft()){
   now.press=!s.phase&&s.z>=6.48&&!s.y?['up']:[]
   now.es=s.phase?'':'Salta la vía.'
  }
  if(siding()){
   now.press=s.z-s.n*length>1.64&&!s.y?['up']:[]
   now.es=''
  }
  if(windowLift()){
   const ready=Math.abs(game.goal()[0]-s.x)<1&&s.ground&&!s.ladder
   now.press=ready&&s.phase!==1&&!s.charge?['down']:[]
   now.es=!s.phase?'Abre la ventana.':s.phase===1?'Toma la venda.':'Venda al herido.'
  }
  if(trialJump()){now.es=s.phase===2?'Lleva la medicina al enfermo.':'';now.press=[]}
  if(hammer()){now.press=s.shock>=1.18?['up']:[];now.es=s.shock>0?'Salta la onda.':''}
  if(sealFight()){
   const jump=s.arena>=2
   const firstSeal=!s.counters&&s.arena>1&&s.x<-.8
   now.es=firstSeal?'Salta sobre el sello.':jump?'':['¡Izquierda!','Salta la onda.','¡Agáchate!'][s.counters]
   now.press=jump?['up']:s.counters===0?['left']:s.counters===1?['up']:['down']
  }
  // The lit controls respond on the first frame. If he's already
  // following them, don't narrate a move that will end mid-sentence.
  // Give the full instruction on hesitation. Set pieces have their
  // own approach time and get the call up front.
  if(light&&!extra&&!sealFight()&&!hammer()&&!trialJump()&&!windowLift()&&!updraft()&&!saltSlide()&&!lambFerry()&&!fenceRun()&&!crank()&&!tremor()&&!spelling()&&!lookout()&&!cliffMail()&&!firstLift()&&!netLeap()&&!owlSong()&&!canopy()&&!orchard()&&!lifeline()&&!welcome()&&s.n>0&&!soaring()&&!cross()&&!(s.maul&&game.goal()?.[3]==='waveJump')){
   const key=s.n+'|'+s.phase+'|'+now.es
   if(pendingCue!==key||Math.abs(s.x-pendingX)+Math.abs(s.y-pendingY)+Math.abs((s.z||0)-pendingZ)>.28){
    pendingCue=key;pendingAt=wallTime();pendingX=s.x;pendingY=s.y;pendingZ=s.z||0
   }
   if(wallTime()-pendingAt<1.15)now.es=''
  }
  // After landing, point the walking pad at the prop. Lighting the
  // middle lane for a side pickup used to steer a child off course.
  if(light&&!extra&&course.id<2&&game.goal()){
   const step=game.goal(),x=step.x,gap=step.z+s.n*length-s.z
   if(step.move==='dive')now.press=gap<4&&!s.dive?['down']:[]
   if(step.move==='surface')now.press=gap<3.5&&!s.y?['up']:[]
   now.press=now.press.filter(p=>p!=='left'&&p!=='right')
   if(Math.abs(x)>.83)now.press.push(x<0?'left':'right')
  }
  // A missed jump can leave the runner between lanes. Keep the
  // physical button visible alongside steering, even on the second
  // or third jump in a row, until the obstacle has actually passed.
  if(light&&!side&&!extra&&s.n&&!s.arena&&game.goal()){
   const b=game.goal(),gap=b.z+s.n*length-s.z
   if(gap<=3.6){
    const keys=now.press.filter(p=>p==='left'||p==='right')
    // A set piece can have its own cue on just one step. Never
    // let that hide a preceding hand while the runner waits.
    if(b.move==='press'&&gap<1&&!game.task()[3].some((p:any)=>p.move==='miss'&&p.z===b.z))now.press=[...keys,'down']
    if(b.move==='jump'||b.move==='surface')now.press=s.y>.35?keys:[...keys,'up']
    if(b.move==='duck'||b.move==='dive'||b.move==='heal')now.press=[...keys,'hold']
    if(b.move==='toss')now.press=Math.abs(s.x-b.x)<1?[...keys,'down']:keys
   }
  }
  // Special actions used to replace the direction cue entirely.
  // Show the missing lane even on the first obstacle or after a turn.
  if(rhythm&&!side&&!extra&&course.id>=2&&!s.arena&&game.goal()){
   const b=game.goal(),dx=b.x-s.x
   if(b.z+s.n*length-s.z<4.6&&Math.abs(dx)>.84&&!(b.move==='eitherRail'&&Math.abs(s.x)<.68)){
    now.press=now.press.filter(p=>p!=='left'&&p!=='right')
    now.press.push(dx<0?'left':'right')
   }
  }
  // Chests and breakable props can stand beyond the last task.
  // Signal the hand on approach and keep it lit while blocked.
  if(light&&!extra&&!side&&!s.y&&game.pickups.some((p:any)=>!p.taken&&p.z>=s.z-.54&&p.z<=s.z+3.4&&Math.abs(p.x-s.x)<.8&&['chest','stump','crate'].includes(p.art))){
   if(!now.press.includes('down'))now.press.push('down')
  }
  if(onFoot()&&!((hammer()||tremor())&&Math.abs(game.goal()[0]-s.x)<1.2&&Math.abs(game.goal()[1]-s.y)<.95)){
   now.press=game.padCues()
   if(game.breakAhead()&&!game.jumpGuide()){
    now.press.push('hold')
    now.grip=''
   }
   if(game.jumpGuide()&&!(game.goal()[3]==='bounce'&&now.press.includes('up'))){now.es='';now.grip=''}
   if(game.goal()[3]==='bounce'&&!s.ground)now.es=''
  }
  if(light&&side&&s.pair)now.press=s.pair===1?['up']:[]
  if(light&&side&&!extra){
   now.press=now.press.filter(p=>p!=='right'&&p!=='left')
   if(s.stuck&&!s.ground)s.stuck=false
   if(against()||s.stuck||led&&led===stepKey)for(const p of game.padCues())if(!now.press.includes(p))now.press.push(p)
  }
  if(rhythm){now.es='';lastCue=now;return}
  lastCue=now
  const b=controls().s as any,label=String(b.nearLabel||'').toLowerCase()
  if(!pairs&&label&&label!==nearSaid){nearSaid=label;if(heardLine(label)&&!now.es.toLowerCase().includes(label))say(label,'near')}
  const key=word+'|'+now.es
  if(key!==spoken){still+=dt;if(still<(light?.015:.12))return;spoken=key;still=quiet=0
   if(light&&!extra&&!sealFight()&&!hammer()&&!trialJump()&&!windowLift()&&!updraft()&&!saltSlide()&&!lambFerry()&&!fenceRun()&&!crank()&&!tremor()&&!spelling()&&!lookout()&&!cliffMail()&&!firstLift()&&!netLeap()&&!owlSong()&&!canopy()&&!orchard()&&!lifeline()&&!welcome()&&(returning||!game.goal()||(s.n>=5||side)&&!now.press.length&&!supper()&&!echoThrow()&&!runway()&&!lily()&&!soaring()&&!(side&&s.maul&&game.goal()?.[3]==='waveJump')))return
   if(!now.es||now.es==='Sigue adelante.'&&plain++>1)return
   if(wallTime()-(toldAt.get(now.es)??-99)<20)return
   toldAt.set(now.es,wallTime());say(now.es,'task');return}
  still=0;quiet+=dt
  if(quiet>9){quiet=0;if(word)say(word);if(now.es)say(now.es,'task')}
 }
 const hero={x:0,y:0,k:1} // where the hero stood in the last picture of the path (a portal draws the hero too)
 let lostAt=-9
 function effects(kind:string,data?:any){
  const w=view!.w,h=view!.h,k=w/canvas.width,at={u:clamp(hero.x*k/w,.1,.9),v:clamp((hero.y-50*hero.k)*k/h,.15,.85)}
  // RED MEANS ONE THING: a heart is gone. A bump that costs no heart is a small star; a bump while the hero is protected shows the shield.
  if(kind==='heartHit'||kind==='wrongAnswer'){lostAt=seconds;burst('hit','',at)}
  else if(kind==='impact'||kind==='bad'){if(seconds-lostAt>.3)burst(((s as {halo?:number}).halo??0)>0?'guarded':'bump','',at)}
  else if(kind==='guarded')burst('guarded','',at)
  else if(kind==='coin')burst('coin','',at)
  else if(kind==='report'&&data[1]===true)burst('win','',at)
  else if(kind==='gem')burst('gold','',at)
  else if(kind==='pop')burst('bump','',{...at,v:clamp(hero.y*k/h,.15,.85)})
  else if(kind==='wood'&&data?.box)burst('bump','',{...at,v:clamp((hero.y-(data.above?105:8)*hero.k)*k/h,.12,.87)})
  else if(kind==='good'||kind==='bell')burst('contact','',at)
 }
 const shown=(text:string)=>sign(text,line=>heardLine(line)||heardLine(line.toLowerCase()))
 // MELT. The story chooses the scenery (which task, which phase, is the monster beaten…), so the world could flip in one frame and feel like a teleport.
 // Whenever the story changes, the new picture is compared with the last one; if they are far apart the last one melts away over it. One rule for all 40 paths.
 const STILL=new Set(['x','y','z','v','vx','clock','time','coins','pickedCoins','jumps','buffer','grace','brake','held','hit','slow','loft','hop','fx','elapsed','enemyTime','delay','halo','trail','sprint','sampleUntil','ground','back','engaged'])
 let story='',last:HTMLCanvasElement|null=null,mini:HTMLCanvasElement|null=null,melting=0,meltFrom=0
 const storyNow=()=>{let k='';for(const [name,v] of Object.entries(s)){if(STILL.has(name))continue;k+=typeof v==='boolean'?+v:typeof v==='string'?name==='effect'||name==='carry'?v:'':typeof v==='number'?name==='n'||name==='phase'||name==='counters'?v:+(v>0):'';k+=','}return k}
 const glance=(from:HTMLCanvasElement)=>{mini??=Object.assign(document.createElement('canvas'),{width:24,height:24});const g=mini.getContext('2d')!;g.drawImage(from,0,0,24,24);return g.getImageData(0,0,24,24).data}
 function melt(draw:()=>void,w:number,h:number){
  const now=storyNow(),turned=story!==''&&now!==story&&!show!.busy();story=now
  if(turned&&!melting){
   last??=document.createElement('canvas')
   if(last.width!==canvas.width||last.height!==canvas.height){last.width=canvas.width;last.height=canvas.height}
   last.getContext('2d')!.drawImage(canvas,0,0)
  }
  draw()
  if(turned&&!melting){
   const a=glance(last!),b=glance(canvas);let far=0
   for(let i=0;i<a.length;i+=4)far+=Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])
   if(far/(a.length*.75)>16){melting=1;meltFrom=performance.now()}
  }
  if(show!.busy())melting=0
  if(melting){
   const t=clamp((performance.now()-meltFrom)/550,0,1),alpha=1-t*t*(3-2*t)
   if(alpha<=0)melting=0
   else{context.save();context.globalAlpha=alpha;context.drawImage(last!,0,0,w,h);context.restore()}
  }
 }
 let blind=false // test hook: skip the drawing to reach a later moment quickly
 type Echo={option:PortalOption,es:string,at:number,until:number}
 let returning:Echo|undefined
 function speakReturn(e:Echo){
  spokenAt.set(identity(e.es),wallTime())
  e.until=wallTime()+9
  say(e.es,'word',()=>{e.until=Math.max(e.at+1.24,wallTime())})
 }
 function ribbon(c:CanvasRenderingContext2D,w:number,h:number){
  if(!returning)return
  const t=(wallTime()-returning.at)/1.24
  if(t>=1)return
  const river=course.id===1
  const x=w*.5+(river?-1:1)*Math.sin(t*Math.PI)*Math.min(w*.27,142),y=h*(.32+.27*t),size=Math.min(h*.18,78)
  c.save();c.globalAlpha=Math.min(1,t*8,(1-t)*6)
  const aura=c.createRadialGradient(x,y,0,x,y,size)
  aura.addColorStop(0,'#fffde1');aura.addColorStop(.48,river?'#70fce8cc':'#ffd54dba');aura.addColorStop(1,'#ffae0000')
  c.fillStyle=aura;c.fillRect(x-size,y-size,size*2,size*2)
  if(returning.option.label){
   const width=Math.min(w*.414,190)
   c.fillStyle='#fff6d9';c.beginPath();c.roundRect(x-width/2,y-21,width,42,12);c.fill()
   c.strokeStyle='#cf923c';c.lineWidth=3;c.stroke()
   if(returning.option.day){
    c.fillStyle='#a63733';c.beginPath();c.roundRect(x-width/2+2,y-21,width-4,11,6);c.fill()
   }
   returning.option.paint(c,x,y,width-14)
  }else returning.option.paint(c,x,y,size)
  c.restore()
 }
 function paint(){
  if(blind)return
  const {w,h}=view!
  context.save();context.setTransform(canvas.width/w,0,0,canvas.height/h,0,0)
  if(fork)s.flight=flight(w,h)
  setSigns(shown)
  try{melt(()=>show!.draw(context,()=>scenery(context,w,h)),w,h)}finally{setSigns(null)}
  hero.x=heroSpot.x;hero.y=heroSpot.y;hero.k=heroSpot.k;{const px=w/canvas.width;heroBox.x=hero.x*px;heroBox.y=hero.y*px;heroBox.h=TALL*hero.k*px}coinHome.x=w-46;coinHome.y=48
  if(!show!.busy()){
   paintBursts(context,w,h,heroBox)
   if(sceneTime>0){const a=Math.min(1,sceneTime*2,(2.6-sceneTime)*3),wideView=w>h,size=wideView?Math.min(h*.1,w*.42*1.7/sceneName.length):Math.min(w*.085,w*1.62/sceneName.length),titleY=wideView?h*.9:h*.36;context.globalAlpha=Math.max(0,a);context.font='900 '+size+'px system-ui';context.textAlign='center';context.lineJoin='round';context.lineWidth=size*.26;context.strokeStyle='#0a0826';context.strokeText(sceneName,w/2,titleY);context.fillStyle='#ffffff';context.fillText(sceneName,w/2,titleY);context.globalAlpha=1}
  }
  const halo=Math.max(s.halo??0,s.recoverUntil-s.clock)
  if(halo>0&&!show!.busy()&&hero.k){const px=w/canvas.width,size=74*hero.k*px,beat=1+.05*Math.sin(halo*14);context.globalAlpha=Math.min(.75,halo*1.4);context.strokeStyle='#9ff6ff';context.lineWidth=3;context.beginPath();context.ellipse(hero.x*px,hero.y*px-size*.8,size*.8*beat,size*beat,0,0,Math.PI*2);context.stroke();context.globalAlpha=1}
  if(!rhythm&&flash<.6)portalArrival(context,flash,course.id,w,h)
  if(fork&&!show!.busy())paintSigns(context,w,h)
  else if(light&&!show!.busy()){objective(w,h);ribbon(context,w,h)}
  context.restore()
 }
 function tick(ms:number){
  if(!running)return;
  // A portal fades in real time, even on a slow phone or while a
  // question holds the physics clock. Never cover the first jump.
  if(view&&flash<.6)flash+=Math.max(0,ms-previous)/1000
  if(show?.busy()){const dt=clamp((ms-previous)/1000,0,.05);previous=ms;acc=0;show.step(dt);paint();if(!show.busy()){before=place();shelter(1)}frame=requestAnimationFrame(tick);return}
  if(rhythm&&!extra&&turnWords.length&&!fork&&!gateway&&!s.done)ask(turnWords.shift()!)
  const ready=rhythm&&!extra&&!gateway&&!fork&&!s.done&&s.awarded<tasks.length&&playTime>=interval()
    &&(side?landed():!s.y||playTime>=19.15)&&!s.delay
  if(camps.size&&!extra&&!gateway&&!fork&&!s.done&&camps.has(s.n)){camps.delete(s.n);const fire=fires.find(f=>f.n===s.n)!;if(host.camp!(s.n,played)){fire.lit=true;host.sfx('good')}}
  if(ready&&spare()>0&&ahead()/turns.length>24)lateReview()
  else if(ready&&turns.length===1&&added<Math.min(4,Math.floor((22-planned)/2))&&(ahead()>24||playTime<19.3))lateReview()
  if(ready&&turns.length>1){
   const group=turns.shift()!
   if(turns.length===3&&!flown&&group.every(w=>shownHere.has(w))&&deck.length>=4){
    flown=true;enterFlight(host.recall!(group,false),false)
   }else{
    turnWords=group
    ask(turnWords.shift()!)
   }
  }
  // The last flight belongs to the end of the road, within its last steps.
  if(ready&&!fork&&!gateway&&turns.length===1&&playTime>=19.25&&ahead()<14)recallFlight()
  if(light&&!finalFlight&&!extra&&!gateway&&s.awarded===tasks.length&&!s.done)recallFlight()
  if(!gateway&&!extra&&stops.has(s.n)&&!s.done)openGateway()
  if(gateway){
   const dt=clamp((ms-previous)/1000,0,.05),turn=touch.direction(ms,view?.w??720,false)||Number(right)-Number(left);previous=ms
   gateway.step(dt,turn)
   if(gateway){context.save();if(view){context.setTransform(canvas.width/view.w,0,0,canvas.height/view.h,0,0);gateway.draw(context,view.w,view.h)}else{context.setTransform(canvas.width/720,0,0,canvas.height/1000,0,0);gateway.draw(context)}context.restore()}
   if(running)frame=requestAnimationFrame(tick);return
  }
  // While a word card is open the path stands still behind it. It is still drawn for a moment, so the card never opens over an empty screen or the portal's flash.
  if(left||right||down||jumping||thumb!==-1||touch.driving())pineUntil=0
  const hold=!extra&&study.blocking()||wallTime()<pineUntil
  if(fork){
   waitForChoice(clamp((ms-previous)/1000,0,.05));previous=ms;acc=0
   if(running){paint();frame=requestAnimationFrame(tick)}return
  }
  if(hold){if(warm>=50){previous=ms;frame=requestAnimationFrame(tick);return}warm++}
  if(arriving){
   arrival+=clamp((ms-previous)/1000,0,.05)
   if(!hold&&arrival>.45&&(left||right||jumping||down||thumb!==-1||touch.driving()))arriving=false // never while the screen is still white
  }else if(easing<1&&!hold)easing=Math.min(1,easing+clamp((ms-previous)/1000,0,.05)*1.1)
  if(light&&!extra&&!hold&&!s.done&&game.goal())checkProgress(clamp((ms-previous)/1000,0,.05))
  if(rhythm&&!extra&&flash>=.6){const dt=clamp((ms-previous)/1000,0,.05);playTime+=dt;played+=dt;if(s.awarded!==seen){seen=s.awarded;stamp=played}}
  // Slow the last double jump and lift on the peak so the final
  // flight doesn't arrive on the heels of the last pair.
  const pace=course.id===14&&turns.length===1?actionRate*.84:actionRate
  acc+=clamp((ms-previous)/1000,0,.085)*(rhythm&&!extra?pace:welcome()?(s.phase===1?(s.echo?1.13:.92):1.86):lifeline()?(game.goal()?.art==="azureRope"?1.14:1.86):orchard()?(game.goal()?.after==="splash"?1.05:1.97):canopy()?(s.phase===2?(s.ground?.67:1.04):1.99):owlSong()&&game.goal()?.art==="bell"?(s.n?1.4:1.16):owlSong()?1.94:netLeap()&&game.goal()?.art==="net"?(!s.n?1.03:1.42):netLeap()?1.91:firstLift()?(s.projectile?.86:s.phase?1.72:1.02):cliffMail()?(s.phase===2?.78:1.43):lookout()?(s.phase?1.26:1.02):spelling()?(s.phase===4?.41:.63):crank()?(s.phase?1.08:1.87):tremor()&&s.shock?.82:fenceRun()?(game.goal()?.move==="jump"?1.04:1.67):lambFerry()?(s.loop?1.57:s.phase===1?1.12:1.68):saltSlide()?(s.phase===1?1.11:1.64):updraft()?(s.phase?1.91:1.15):siding()?.92:windowLift()?(!s.phase?.64:s.phase===1?1.84:1.13):hammer()&&s.shock?.74:trialJump()?(s.phase===2?1.02:1.61):fetchBalloon()?(s.phase===1?1.09:1.52):supper()?(s.boat?1.67:1.39):echoThrow()?(s.projectile?.72:s.phase?1.68:1.02):light&&s.fog&&!extra&&s.n>=15&&s.n<20&&s.z-s.n*length<4.1?.91:twilight()?(s.phase?1.76:1.14):seller()?(s.phase?1.42:1.17):sealFight()?(s.arena<2?(s.counters===2?.74:.59):1.1):balcony()?(s.ladder?1.27:.91):watchful()?(s.z<4.44?.68:1.15):warning()?1.04:light&&s.maul&&!extra&&game.goal()?.[3]==='waveJump'?.61:light&&s.maul&&!extra&&game.goal()?.[3]==='retreat'?.92:letterRun()?1.14:light&&s.arbor&&s.n===23&&s.phase===4?.94:light&&side&&s.cart&&!extra?1.04:roofLift()?1.08:soaring()?(s.travel?1.17:s.phase?1.42:.88):guideChild()?1.12:echoHill()?.75:cross()&&(s.charge||!s.burden)?1:zero()&&s.phase===1?1.21:tune()?(s.phase&&s.x<21?1.44:.83):lily()?(!s.phase?.42:s.boat?1.64:.97):seedRun()?1.26:hanging()?(!s.phase?.31:s.phase===2?1.57:.71):candle()?1.61:runway()&&!s.boat&&s.phase<2?(s.phase?.98:.82):drum()&&!s.phase?.69:courier()&&s.phase===1?1.14:light&&!extra?pace:cfg.beginner===false?1:.64)*(arriving||hold?0:(.35+.65*easing)*breath());previous=ms;if(hold)acc=0
  const manual=course.id<2&&(!extra||'renderStage' in extra)
  let axis=touch.direction(ms,view?.w??720,manual)||Number(right)-Number(left);
  if(axis)target=null;
  while(acc>=1/120&&running){
   const b=controls().s as any
   let held=down||!!swipes.size
   if(dock&&held&&extra&&'renderStage' in extra&&!b.tunnel&&!b.y&&(b.z<=90||b.z>=117.1&&b.z<126||b.z>=151)&&b.cool<=0)extra.down()
   let move=thumb!==-1?(!manual||b.tunnel||s.well?lane:laneAxis(lane,b.x,b.vx)):target===null?axis:clamp((target-s.x)*3-s.vx*.07,-1,1);
   if(sealFight()&&s.arena>=2&&!axis&&thumb===-1)move=clamp((game.seal()-s.x)*3-s.vx*.07,-1,1)
   if(light&&s.lions&&!extra&&target!==null&&!s.phase&&s.z-s.n*length<4.44&&thumb===-1&&!axis){
    move=clamp(-s.x*3-s.vx*.07,-1,1)
   }
   const laundry=dock&&extra&&'renderStage' in extra&&b.guide&&!b.tunnel

   // Carry the leap into the approach. Picking a sign already steers
   // the pilgrim: a new press is only needed to change course.
   const coasting=light&&!side&&!extra&&target!==null
   if(!rhythm&&!script&&!coasting&&manual&&thumb===-1&&!touch.driving()&&!left&&!right&&(dock&&!laundry||!down&&!swipes.size)&&!s.delay&&(!extra||extra.tip)&&(controls() as any).s.v<=0&&!(controls() as any).s.y){target=null;acc=0;rest.on=true;break}
   rest.on=false;seconds+=1/120;acc-=1/120;touched||=!!script||left||right||jumping||down||thumb!==-1||target!==null;if((s as any).halo>0&&(touched||seconds>12))(s as any).halo-=1/120;stageTime=extra&&!('k' in extra)?stageTime+1/120:0
   if(light&&!side&&!extra&&course.id>=2&&!s.arena&&(game.goal()?.move==='toss'||watchful()&&s.phase&&game.goal())){
    // Catch the throwing line when steering towards it so the
    // thumb can release and throw without overshooting the cart.
    const dx=game.goal().x-s.x
    if(Math.abs(dx)<1.05&&(!move||move*dx>0))move=clamp(dx*3-s.vx*.07,-1,1)
   }
   // Give a late release a small catch at the target, as for a throw.
   if(rhythm&&!side&&!extra&&course.id>=2&&!s.arena&&game.goal()){
    const b=game.goal(),dx=b.x-s.x
    if(b.z+s.n*length-s.z<3.6&&Math.abs(dx)<.9&&move*dx>0)move=clamp(dx*3-s.vx*.07,-1,1)
   }
   // The two drumheads trade sides. Carry the rebound across even
   // when a player releases the arrow between the two jumps.
   if(drum()&&thumb===-1&&!axis)move=clamp((game.goal().x-s.x)*3-s.vx*.07,-1,1)
   // Tapes store the resolved physics axis for each step. Running a
   // second idle thumb over it also brakes the hero at every ledge.
   s.jumpHeld=jumping
   if(side)s.helped=guided()
   if(script){play();if(!script)break}
   else controls().step(1/120,side&&!extra?game.padAxis(view?axis:move):move,held)
   if(coasting&&courier()&&s.phase>0&&!game.goal())target=null
   if(coasting&&s.phase>0&&game.goal()){
    // The current carries the bread to the ducks. Let the child make
    // the throw when the Action button lights, without a second steer.
    const followDove=courier()&&game.goal().move==='deliver'
    target=lifeline()||orchard()||owlSong()||netLeap()||fenceRun()||saltSlide()||updraft()||fetchBalloon()||twilight()||zero()||seller()||watchful()||followDove||course.id===1&&game.goal().move==='toss'?game.goal().x:null
   }
   if(light&&!extra&&!finalFlight&&s.awarded===tasks.length)break
   gestureStep(1/120,held)
   if(view)footsteps(1/120)
   if(!s.done&&!(!extra&&stops.has(s.n))&&cut())break
   if(!extra&&(stops.has(s.n)&&!s.done||study.blocking())){frame=requestAnimationFrame(tick);return}
  }
  if(!running)return;
  // A last button press can cross the room boundary before the next
  // physics step. Never let an iris take the bar away from a choice.
  if(!fork&&!seenStage&&game.task()[0]===journeyGuide[course.id][0]&&!s.delay&&!extra){
   clear();seenStage=true
   show?.iris(chapter(course.id))
   extra=stages[course.id](s,notify,()=>{extra=null;clear();if(show&&!s.done&&!dead)show.iris({es:coachTalk.won,art:['🏆','⭐'],good:true});if(!pairs&&(view||!fieldMode(course.id)))say(game.task()[0])})
  }
  if(view){
   sceneTime=Math.max(0,sceneTime-1/60);coaching(1/60);paint()
   frame=requestAnimationFrame(tick);return
  }
  context.save();context.setTransform(canvas.width/720,0,0,canvas.height/1000,0,0);
  context.clearRect(0,0,720,175)
  const sceneHeight=dock?715:825
  context.save();context.translate(0,175);scenery(context,720,sceneHeight);context.restore();context.translate(0,175);
  box(10,10,700,120,'#142f36ed',18);text(extra?('k' in extra?extra.trail.name:course.name):game.task()[0],320,43,25,'#ffdf81');
  if(!extra&&s.hints)text('Pista '+s.hints,647,40,19);
  let line='',y=73;context.font='800 19px system-ui';
  for(const word of (extra?.tip||(fieldMode(course.id)?pathCall(game,side,course.id):actionClip(game.task()))).split(' ')){
   if(context.measureText(line+word).width>658){text(line,360,y,19);line='';y+=23}
   line+=word+' '
  }
  text(line,360,y,19);
  if(dock){
   const b=controls().s as any
   const label=extra&&'renderStage' in extra&&!b.tunnel?(b.y>.08?'Slam':b.z>90&&b.z<151&&!(b.z>=117.1&&b.z<126)?'Slide':'Spin'):'Acción'
   box(0,715,720,110,'#09202b')
   for(const [i,name] of ['←','↑','→','↑',label].entries()){
    const x=i<3?i*120:360+(i-3)*180,w=i<3?120:180
    box(x+4,722,w-8,91,i===3?'#66e7d8':i===4?'#ffc365':i===lane+1&&thumb!==-1?'#128476':'#214963',17)
    if(i===3)box(x+w/2-11,784,22,3,'#142536')
    text(name,x+w/2,778,27,i<3?'#ffffff':'#142536')
   }
  }else if(manual)text('Mantén para avanzar · Toca para saltar · Acción para interactuar',360,155,18,'#ffdf81')
  if(high&&available()){box(10,-65,165,61,'#183c4b',13);text(extra?'Regresar':'Secreto',92,-26,25)}
  if(!high&&available()){box(13,739,160,73,'#142f36ef',16);text(extra?'Regresar':'Secreto',93,783,24)}
  if(arriving){context.setTransform(canvas.width/720,0,0,canvas.height/1000,0,0);portalArrival(context,arrival,course.id)}
  context.restore();frame=requestAnimationFrame(tick)
 }
 return {input,pause,resume,start(){if(dead||started)return;started=true;if(cfg.from&&rhythm)goOn(cfg.from.n,cfg.from.t);shelter(rhythm?10*actionRate:6);resume();game.reveal();if(!view&&fieldMode(course.id))study.blocking()},
  destroy(){if(dead)return;pause();dead=true;abort.abort();canvas.style.touchAction=oldStyle},
  setScale(value){if(value>0)scale=value;clear()},
  frame(w,h){if(view){view.w=w;view.h=h;clear()}},
  secret(){if(running&&!fork&&!show?.busy()&&!gateway&&!study.open&&available())detour()},
  hint(){
   if(fork){if(running&&fork.age&&fork.launch<0&&!fork.hint&&game.hint()){fork.pending=-1;fork.hint=true;speakFork()}return}
   if(running&&!extra&&!show?.busy()&&!study.open)game.hint()},
  again(){if(!running||study.open)return;if(fork){if(fork.age)speakFork();return}if(gateway){gateway.call();return}if(returning){speakReturn(returning);return}if(!extra)say(targetWord());if(lastCue.es)say(lastCue.es,'task')},
  steer(v){if(!running||study.open||show?.busy())return;if(gateway){if(v!==null)gateway.pointer(120+240*(v+1),700,false);return}if(fork){if(v)choose(v>0?1:0);return}if(v===null)thumb=-1;else{thumb=-2;lane=v;target=null}},
  state:()=>({fires:fires.map(f=>f.n+(f.lit?'+':'-')).join(' '),heroX:Math.round(hero.x*(view?view.w/canvas.width:1)),heroY:Math.round(hero.y*(view?view.w/canvas.width:1)),heroK:hero.k*(view?view.w/canvas.width:1),heroH:TALL*hero.k*(view?view.w/canvas.width:1),shield:s.shield+(s.pathShield||0),revive:s.revive,lives:s.lives,maxLives:Math.max(s.stats.lives,s.lives),progress:s.awarded/tasks.length,coins:s.coins-(s.spent||0),shards:s.shards,task:s.n,tasks:tasks.length,portals:marks,picking:!!fork,portal:!!gateway,twoLanes:!!gateway?.two(),waiting:arriving&&!fork,cards:study.open,row,
   word:extra?'':returning?.es??targetWord(),known:returning?true:fork?lesson.fresh||fork.hint||fork.answer>=0:!!extra||s.phase>0||!!s.trace||!!view&&(!chooses()||lesson.fresh&&seconds-lesson.at<LESSON+1.2),fresh:!extra&&!returning&&lesson.fresh&&(fork?fork.age<1.2:seconds-lesson.at<LESSON),line:rhythm||fork||returning?'':lastCue.es,card:show?.act()?.es||'',cardArt:show?.act()?.art||0,press:fork?'':lastCue.press.join(' '),grip:fork?'':lastCue.grip,busy:!!show?.busy(),scene:extra?'k' in extra?'secret':'chapter':'',steer:course.id<2&&!(extra&&!('renderStage' in extra)),secret:!fork&&available()&&!show?.busy(),inside:!!extra,hints:extra?0:s.hints}),
  solvePortal:()=>gateway?gateway.solve():null,
  debug:()=>({game,s,cards,targetWord,playTime:()=>playTime,stage:()=>extra,portal:()=>gateway,director:show,cue:()=>lastCue,script(main:number[][],stage:number[][]){script={main:main.map(r=>[...r]),stage:stage.map(r=>[...r])}},playing:()=>!!script,blind(v:boolean){blind=v},emptySigns:()=>[...emptySigns],hiddenSigns:(bar?:{left:number,right:number,bottom:number}|null)=>{signLog.watch=true;if(bar!==undefined)signLog.bar=bar;return [...signLog.seen].filter(([t,n])=>n[0]>=12&&n[1]>n[0]*.4).map(([t,n])=>t+' ('+Math.round(100*n[1]/n[0])+'% of '+n[0]+' frames, at '+n[3]+','+n[2]+')')},gesture:()=>gesture,heroLong:()=>TALL*heroSpot.long*(view?view.w/canvas.width:1)})}
}
