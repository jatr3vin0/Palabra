import {pathCall} from './feedback.ts'
import {actionClip,clipFor,voiceBank} from './speech.ts'
import {fieldMode,fieldCourse,fieldLesson} from './field.ts'
import {studyScreen,recognition,studyDeck} from './recognition.ts'
declare const HOST_GLOSS:Record<string,string>
import {stages,journeyGuide} from './stages.ts'
import {entries} from './courses.ts'
import {platform} from './side.ts'
import {run,clamp} from './route.ts'
import {sideView} from './side-view.ts'
import {vista} from './vista.ts'
import {passage,drawPassage} from './passage.ts'
import {touchInput,laneAxis} from './touch.ts'
import {ink,world} from './art.ts'
import type {PracticeHost} from './practice.ts'
export type SfxName = "good" | "bad" | "pop" | "flip" | "tick" | "win" | "jump";
export interface RoadConfig {
  stretch: number;
  seed: number;
  difficulty: number;
  beginner?: boolean;
  fromEs: string; toEs: string;
  toLandscape: string;
  isBoss: boolean;
  help: { lives: number; shield: number; revive: number; hints: number; enemySlow: number; coinBonus: number };
  hero: { stage: number; gender: "boy" | "girl"; sprite?: HTMLImageElement | null };
  words?: Array<{ es: string; en: string; emoji: string }>;
  host: PracticeHost & { speak(es: string): void; sfx(name: SfxName): void };
}
export interface RoadResult {
  win: boolean; stars: 0 | 1 | 2 | 3; coins: number; shards: number; deaths: number; seconds: number; wordsHeard: string[];
}
export interface RoadGame {
  start(): void; pause(): void; resume(): void; destroy(): void;
  setScale(cssPixelsPerLogical: number): void;
  input: { setLeft(v: boolean): void; setRight(v: boolean): void; setJump(v: boolean): void; setDown(v: boolean): void };
  state(): { lives: number; maxLives: number; progress: number; coins: number; shards: number };
}

declare function preparePilgrim():Promise<void>
export function createRoadGame(canvas:HTMLCanvasElement,cfg:RoadConfig,onDone:(r:RoadResult)=>void):RoadGame {
 const course=fieldCourse(entries[cfg.stretch]);
 if(!course)throw new RangeError('stretch');
 const side=!('words' in course);
 const tasks='words' in course?course.words:course.sections.flatMap(z=>z.words);
 const context=canvas.getContext('2d')!,{box,text}=ink(context);
 const {host}=cfg,heard=new Set<string>(),pending=new Map<string,string[]>(),touch=touchInput();
 let id:string|undefined,frame=0,running=false,started=false,dead=false,previous=0,acc=0,seconds=0,scale=1;
 let left=false,right=false,jumping=false,down=false,target:number|null=null;
 let seenStage=false,extra:ReturnType<typeof passage>|ReturnType<typeof stages[number]>|null=null;
 const kit={crossStoryComplete:true,help:cfg.help};
 const game:any='words' in course?run(course,cfg.seed,notify,kit):platform(course,cfg.seed,notify,kit);
 const s=game.s;s.hero=cfg.hero;
 const bank=voiceBank(entries)
 const say=(line:string)=>{const clip=clipFor(bank,line);if(clip)host.speak(clip)}
 if(fieldMode(course.id))s.engaged=true
 const study=fieldMode(course.id)?{open:false,hide(){},blocking(){
  if(!seenStage&&game.task()[0]===journeyGuide[course.id][0])return false
  return fieldLesson(game,say)
 }}:studyScreen(recognition(game,studyDeck(course,HOST_GLOSS),notify),say,()=>{clear();acc=0},()=>{if(!s.done){say(game.task()[0]);say(actionClip(game.task()))}})
 if(course.id>=1&&cfg.hero.gender==='boy'&&typeof preparePilgrim==='function')void preparePilgrim().catch(()=>{});
 const signals:Record<string,SfxName>={pitch:'tick',bell:'good',bad:'bad',jump:'jump',win:'win',good:'good',coin:'tick',gem:'flip',wood:'pop',buzz:'bad',pop:'pop',water:'pop'};
 function stars(){return s.shards===3&&s.deaths<=1?3:s.pickedCoins>=.7*game.total?2:1}
 function notify(kind:string,data?:any){
  if(dead)return;
  if(kind==='report'){
   const [n,value]=data,es=tasks[n][0];
   if(value===null){
    s.trace=0;heard.add(es);
    if(!pending.get(es)?.length){
     for(const word of host.nextWords(tasks.length-n)){
      const queue=pending.get(word.es)||[];
      if(!queue.includes(word.id))queue.push(word.id);
      pending.set(word.es,queue)
     }
    }
    id=pending.get(es)?.[0]
   }
   if(id!==undefined)host.report(id,value);
   if(value===true)pending.get(es)?.shift()
  }
  if(course.id===2&&extra&&kind==='callout'&&['¡Fuego!','¡Huevo!','Lanza'].includes(data))say(data)
  if(kind==='speak'&&(!fieldMode(course.id)||extra||data!==game.task()[1]))say(extra?data:game.task()[0]);
  if(signals[kind])host.sfx(signals[kind]);
  if(kind==='win'||kind==='lose'){
   const win=kind==='win';pause();
   onDone({win,stars:win?stars():0,coins:win?s.settled:0,shards:s.shards,deaths:s.deaths,seconds,wordsHeard:[...heard]})
  }
 }
 let thumb=-1,lane=0
 const dock=course.id===0
 const steerLane=(x:number)=>x<120?-1:x<240?0:1
 function clear(){thumb=-1;lane=0;left=right=down=jumping=false;target=null;touch.reset();swipes.clear()}
 function pause(){running=false;study.hide();cancelAnimationFrame(frame);clear()}
 function resume(){if(!started||running||dead||s.done)return;running=true;previous=performance.now();frame=requestAnimationFrame(tick)}
 function detour(){
  clear();extra=extra||s.trailStep===6?null:passage(s,notify,()=>{extra=null;if(s.trailStep<6)detour();else{clear();say(game.task()[0])}});
  say(extra?.tip||game.task()[0])
 }
 const swipes=new Set<number>(),controls=()=>extra||game;
 const input={
  setLeft(v:boolean){if(running&&!study.open)left=v},setRight(v:boolean){if(running&&!study.open)right=v},
  setJump(v:boolean){if(!running||study.open)return;if(v&&!jumping)controls().jump();else if(!v&&jumping&&!extra&&s.jumps&&s.v>4)s.v*=.79;jumping=v},
  setDown(v:boolean){if(!running||study.open)return;if(v&&!down)controls().down();down=v}
 };
 const abort=new AbortController(),options={signal:abort.signal},oldStyle=canvas.style.touchAction;
 canvas.style.touchAction='none';
 const pos=(e:PointerEvent)=>{const r=canvas.getBoundingClientRect();return [(e.clientX-r.left)/scale,(e.clientY-r.top)/scale]};
 const available=()=>!!extra||s.awarded>=4&&s.trailStep!==6&&!s.delay;
 canvas.addEventListener('pointerdown',e=>{
  if(!running)return;e.preventDefault();canvas.setPointerCapture(e.pointerId);
  const [x,y]=pos(e);
  if(dock&&y>=890){
   if(x<360){thumb=e.pointerId;lane=steerLane(x);target=null}
   else if(x<540)controls().jump()
   else {swipes.add(e.pointerId);controls().down()}
   return
  }
  if(available()&&x<182&&(dock?y>=110&&y<175:y>902)){detour();return}
  if(y<175)return; if(y<310){if(x>588&&!extra)game.hint();else say(extra?.tip||game.task()[0]);return}
  touch.begin(e.pointerId,x,y,performance.now(),s.x)
 },options);
 canvas.addEventListener('pointermove',e=>{
  if(!running)return;
  const [x,y]=pos(e);if(e.pointerId===thumb){lane=steerLane(x);return}const a=touch.move(e.pointerId,x,y,720,!side&&!extra);
  if(a==='action'){swipes.add(e.pointerId);controls().down()}else if(a)target=clamp(a.origin+a.dx/83,-2.5,2.5)
 },options);
 canvas.addEventListener('pointerup',e=>{if(e.pointerId===thumb)thumb=-1;swipes.delete(e.pointerId);if(running&&touch.end(e.pointerId,performance.now())==='jump')controls().jump()},options);
 for(const type of ['pointercancel','lostpointercapture'] as const)canvas.addEventListener(type,e=>{if(e.pointerId===thumb)thumb=-1;touch.cancel(e.pointerId);swipes.delete(e.pointerId)},options);
 function tick(ms:number){
  if(!running)return;
  if(!extra&&study.blocking()){previous=ms;frame=requestAnimationFrame(tick);return}
  acc+=clamp((ms-previous)/1000,0,.085)*(cfg.beginner===false?1:.64);previous=ms;
  const manual=course.id<2&&(!extra||'renderStage' in extra)
  let axis=touch.direction(ms,720,manual)||Number(right)-Number(left);
  if(axis)target=null;
  while(acc>=1/120&&running){
   const b=controls().s as any
   let held=down||!!swipes.size
   if(dock&&held&&extra&&'renderStage' in extra&&!b.tunnel&&!b.y&&(b.z<=90||b.z>=117.1&&b.z<126||b.z>=151)&&b.cool<=0)extra.down()
   let move=thumb!==-1?(!manual||b.tunnel||s.well?lane:laneAxis(lane,b.x,b.vx)):target===null?axis:clamp((target-s.x)*3-s.vx*.07,-1,1);
   const laundry=dock&&extra&&'renderStage' in extra&&b.guide&&!b.tunnel

   if(manual&&thumb===-1&&!touch.driving()&&!left&&!right&&(dock&&!laundry||!down&&!swipes.size)&&!s.delay&&(!extra||extra.tip)&&(controls() as any).s.v<=0&&!(controls() as any).s.y){target=null;acc=0;break}
   seconds+=1/120;controls().step(1/120,move,held);acc-=1/120
   if(!extra&&study.blocking()){frame=requestAnimationFrame(tick);return}
  }
  if(!running)return;
  if(!seenStage&&game.task()[0]===journeyGuide[course.id][0]&&!s.delay&&!extra){
   clear();seenStage=true
   extra=stages[course.id](s,notify,()=>{extra=null;clear();if(!fieldMode(course.id))say(game.task()[0])})
  }
  context.save();context.setTransform(canvas.width/720,0,0,canvas.height/1000,0,0);
  const sceneHeight=dock?715:825
  context.save();context.translate(0,175);context.beginPath();context.rect(0,0,720,sceneHeight);context.clip();world("begin",context,720,sceneHeight,course.id);if(extra&&'renderStage' in extra)extra.renderStage(context,720,sceneHeight);else if(extra&&'k' in extra)drawPassage(context,extra,s,720,sceneHeight);else if(side)sideView(context,game,720,sceneHeight);else vista(context,game,720,sceneHeight);world("flush",context);context.restore();context.translate(0,175);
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
   if(available()){box(10,-65,165,61,'#183c4b',13);text(extra?'Regresar':'Secreto',92,-26,25)}
  }else if(manual)text('Mantén para avanzar · Toca para saltar · Acción para interactuar',360,155,18,'#ffdf81')
  if(!dock&&available()){box(13,739,160,73,'#142f36ef',16);text(extra?'Regresar':'Secreto',93,783,24)}
  context.restore();frame=requestAnimationFrame(tick)
 }
 return {input,pause,resume,start(){if(dead||started)return;started=true;resume();game.reveal();if(fieldMode(course.id))study.blocking()},
  destroy(){if(dead)return;pause();dead=true;abort.abort();canvas.style.touchAction=oldStyle},
  setScale(value){if(value>0)scale=value;clear()},
  state:()=>({lives:s.lives,maxLives:Math.max(s.stats.lives,s.lives),progress:s.awarded/tasks.length,coins:s.coins-(s.spent||0),shards:s.shards})}
}
