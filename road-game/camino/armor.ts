// The host owns story progress, equipment selection and tier tables.
// Numeric totals take priority over individual piece contributions.
export type RoadHelp={lives:number,shield:number,revive:number,hints:number,enemySlow:number,coinBonus:number};
export type ArmorInput={
 crossStoryComplete?:boolean;exam?:boolean;help?:Partial<RoadHelp>;
 pieces?:{beltHints?:number;shoeSpeedFactor?:number;breastplateHearts?:number;shieldSaves?:number;helmetRescues?:number;swordCoinFactor?:number;swordTier?:number}
};
function range(value:unknown,low:number,high:number,fallback=low){
 return typeof value==='number'&&Number.isFinite(value)?Math.max(low,Math.min(high,value)):fallback
}
export function roadBonuses(input:ArmorInput={}):Readonly<RoadHelp>{
 const base={lives:3,shield:0,revive:0,hints:input.exam?0:1,enemySlow:1,coinBonus:1};
 if(input.crossStoryComplete!==true||input.exam)return Object.freeze(base);
 const pieces=input.pieces??{},help=input.help??{};
 const sword=Math.floor(range(pieces.swordTier,0,8));
 const hints=1+Math.floor(range(pieces.beltHints,0,5))+(sword>=7?2:sword>=4?1:0);
 return Object.freeze({
  lives:Math.floor(range(help.lives,1,7,3+Math.floor(range(pieces.breastplateHearts,0,4)))),
  hints:Math.floor(range(help.hints,0,8,hints)),
  shield:Math.floor(range(help.shield??pieces.shieldSaves,0,5)),
  revive:Math.floor(range(help.revive??pieces.helmetRescues,0,3)),
  enemySlow:range(help.enemySlow??pieces.shoeSpeedFactor,.7,1,1),
  coinBonus:range(help.coinBonus??pieces.swordCoinFactor,1,2,1)
 })
}
export function equipment(input:ArmorInput={}){
 const stats=roadBonuses(input);
 return {stats,edge:false,royal:false,trailStep:0,extraCoins:0,lives:stats.lives,hints:stats.hints,shield:stats.shield,revive:stats.revive,trace:0,saveFx:0,saveType:'',enemyTime:0,settled:null as number|null}
}
type Gear=ReturnType<typeof equipment>;
export function useHint(s:Gear&{done:boolean,delay:number}){
 if(s.done||s.delay||s.trace>0||s.hints<=0)return false;
 s.hints--;s.trace=3;return true
}
export function spendProtection(s:Gear,reason:'mistake'|'fall'){
 const key=reason==='fall'?'revive':'shield';
 if(s[key]<=0)return false;
 s[key]--;s.saveType=key;s.saveFx=1.8;return true
}
type HeartWallet={n?:number;/** the step on which a stumble has cost a heart already */bruise?:string;tender?:boolean;paired?:boolean,clock?:number,recoverUntil?:number,answerHearts?:number,/** Seconds of safety after a portal or a door: a hit then costs no heart. */halo?:number,lives:number,shield:number,revive?:number,deaths?:number,done?:boolean,saveType?:string,saveFx?:number}
export function resolveHeartHit(s:HeartWallet,emit:(kind:string,data?:any)=>void,fall=false){
 if(s.done)return 'ended'
 if((s.halo??0)>0||!fall&&(s.clock??0)<(s.recoverUntil??0)){emit('guarded');return 'heart'}
 // Physical hits share a recovery window. Word decisions use wrongAnswer.
 if(s.paired&&s.clock!==undefined)s.recoverUntil=s.clock+3.5
 // One step costs one heart at most, not three: who stands before its obstacles and tries again gets up
 // free of charge until the step is done (road 25 took three hearts in ten seconds, one for each part).
 const step=String(s.n)
 if(s.paired&&s.bruise===step){emit('guarded');return 'heart'}
 const protection=fall&&(s.revive??0)>0?'revive':s.shield>0?'shield':null
 if(protection){
  s[protection]=(s[protection]??0)-1
  s.saveType=protection;s.saveFx=1.8
  emit('guarded',protection==='revive'?'Rescate':undefined)
  return protection
 }
 // A stumble costs hearts, but never the last one: only a wrong word can end the walk, on every road
 // (a beginner lost road 3 at the water before the first question, and road 25 by its third fall).
 if(s.tender&&s.lives===1)return 'heart'
 if(s.paired)s.bruise=step
 return takeHeart(s,emit)
}
// Coins alone cannot keep a guesser alive. A learner who can identify
// four out of five words earns the right to refill a lost heart again.
// The tunnels still award the heart visibly, and armor adds its own saves.
export function refillByEar(s:HeartWallet,id:number,paired:boolean){
 const cap=s.lives+(id<2?5:2)
 if(paired)s.answerHearts=cap
 const need=id<10?4:4+1.5*(id-9)/30
 let correct=0
 return ()=>{
  if(!paired||s.done||s.answerHearts===undefined||++correct<need)return
  correct-=need
  s.answerHearts=Math.min(cap,s.answerHearts+1)
 }
}
export function wrongAnswer(s:HeartWallet,emit:(kind:string,data?:any)=>void,word:string){
 if(s.done)return true
 // Only a vocabulary mistake reduces the maximum refill. A later
 // heart can still replace any heart lost to a fall or collision.
 if(s.answerHearts!==undefined)s.answerHearts=Math.max(0,s.answerHearts-1)
 return takeHeart(s,emit,word)==='ended'
}
function takeHeart(s:HeartWallet,emit:(kind:string,data?:any)=>void,answer?:string){
 if(!Number.isFinite(s.lives))return 'heart'
 s.lives=Math.max(0,s.lives-1)
 s.deaths=(s.deaths??0)+1
 if(answer!==undefined)emit('wrongAnswer',{word:answer,lives:s.lives})
 else emit('heartHit',{lives:s.lives})
 if(s.lives)return 'heart'
 s.done=true
 emit('lose')
 return 'ended'
}
export function tickGear(s:Gear,dt:number){
 s.enemyTime+=dt*s.stats.enemySlow;
 s.trace=Math.max(0,s.trace-dt);s.saveFx=Math.max(0,s.saveFx-dt)
}
export function settleCoins(s:Gear&{coins:number,spent?:number}){
 return s.settled??=Math.floor(Math.max(0,s.coins-(s.spent??0))*s.stats.coinBonus)
}

// Install on the final wallet (spreading equipment would discard accessors).
export function limitHearts(s:{lives:number,coins:number,answerHearts?:number},emit:(event:string,value?:any)=>void,remaining=Infinity){
 // Five hearts at most, or as many as the breastplate gives (up to seven).
 const most=Math.max(5,s.lives);let hearts=s.lives
 Object.defineProperty(s,'lives',{enumerable:true,get:()=>hearts,set(value:number){
  const next=Math.max(0,Math.min(most,s.answerHearts??Infinity,value,s.answerHearts===undefined?hearts+remaining:Infinity))
  if(s.answerHearts===undefined)remaining-=Math.max(0,next-hearts)
  hearts=next
  if(value>hearts){
   const gold=5*(value-hearts)
   s.coins+=gold
   emit('burst','♥ → +'+gold+' monedas')
  }
 }})
}
