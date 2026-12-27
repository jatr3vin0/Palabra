import {resolveHeartHit} from './armor.ts'
import type {Zone} from './side.ts'

// The same object supplies the painted position, contact and one-time reward.
type Patrol={x:number,taken:boolean,art:string,home?:number,span?:number}
export function patrol(p:Patrol,time:number,pace:number){
 if(p.taken)return
 p.home??=p.x
 p.x=p.home+(p.span??.84)*Math.sin(time*pace+p.home)
}

type Player=Parameters<typeof resolveHeartHit>[0]&{
 clock:number,enemyTime:number,paired:boolean,picking:boolean,jumpHeld:boolean,recoverUntil:number,
 x:number,y:number,v:number,jumps:number,ground?:boolean,slam?:boolean,body?:number
}
export function encounters(s:Player,send:(kind:string,data?:any)=>void,award:(amount:number)=>void,rear:boolean){
 let chain=0,airborne=false
 function floor(){
  chain=0;airborne=false
 }
 function prize(amount:number){
  // Reward the next catch after a bounce, not each coin in a single stack.
  if(airborne&&chain&&s.clock-lastCatch>.12){
   amount+=Math.min(3,chain);send('bell')
   lastCatch=s.clock
  }
  award(amount)
 }
 let lastCatch=-1
 function breakOpen(p:Patrol,value:number){
  if(p.taken||s.picking||s.done)return
  p.taken=true
  send('wood',{box:true,above:p.art==='bonusBrick'&&s.v>0})
  prize(value)
 }
 function rebound(){
  s.v=rear?(s.jumpHeld?9.1:6.2):(s.jumpHeld?15:9)
  if(rear)s.slam=false
  else s.ground=false
  s.jumps=1
  airborne=true
 }
 function bumped(p:Patrol,bottom:number,old:number,head:number){
  if(s.v<=0||old+head>bottom+.1||s.y+head<bottom)return false
  breakOpen(p,3)
  return true
 }
 function enemy(p:Patrol,feet:number,old:number,close:boolean){
  if(p.taken||s.picking||s.done)return
  const dy=s.y-feet,top=rear?.73:.93
  if(!close||dy<-.48)return
  // Descending *onto* a head is different from brushing past on the way up.
  if(dy>top)return
  if((s.v<0&&old-feet>=top-.16)||s.slam&&old>feet+.18||(s.body??1)>1.5){
   p.taken=true
   if((s.body??1)<=1.5)rebound()
   send('pop')
   if(chain)send('bell')
   award(3+Math.min(3,chain++));lastCatch=s.clock
   return
  }
  if(s.v>0&&dy>.35)return
  // A protected child sees the shield knock the monster away.
  if((s.halo??0)>0){p.taken=true;send('guarded');return}
  if(s.clock<s.recoverUntil)return
  // A collision spends this hazard. Backtracking never costs a second hit.
  p.taken=true
  floor()
  hurt()
 }
 function hurt(){
  if(s.picking||s.done||s.clock<s.recoverUntil||(s.halo??0)>0)return
  resolveHeartHit(s,send)
 }
 return {floor,prize,breakOpen,bumped,rebound,enemy,hurt}
}

// Use sheltered spans of permanent ledges. Never put a patrol on a hole,
// a starting position, a word prop, an action mark or a changing platform.
export function sideSites(a:Zone,index:number){
 const marks=a.words.flatMap(w=>w[3].map(([x,y])=>[x,y]))
 const occupied=[a.spawn,...marks,...a.props.map(([x,y])=>[x,y])]
 const ledges=[[0,a.width,0],...a.shelves.filter(r=>!r[3])]
 const spots:{x:number,y:number,score:number}[]=[]
 for(const [l,r,y] of ledges){
  for(let x=Math.ceil(l+1.25);x<=r-1.25;x++){
   if(!y&&a.pits?.some(([u,v])=>u<x+1.5&&v>x-1.5))continue
   if(Math.abs(x-a.spawn[0])<6&&Math.abs(y-a.spawn[1])<2)continue
   if(occupied.some(([u,h])=>Math.abs(h-y)<1.65&&Math.abs(u-x)<2.3))continue
   if(a.shelves.some(([u,v,h])=>h>y&&h<y+2.6&&u<x+1.1&&v>x-1.1))continue
   const distance=Math.min(...marks.map(([u,h])=>Math.abs(u-x)+Math.abs(h-y)*3))
   spots.push({x,y,score:Math.abs(distance-4)+Math.abs(x/a.width-(.25+(index%4)*.14))})
  }
 }
 spots.sort((a,b)=>a.score-b.score)
 const sites:{x:number,y:number,art:string}[]=[]
 function add(art:string,high=false){
  const p=spots.find(({x,y})=>!sites.some(q=>Math.abs(q.x-x)<6&&Math.abs(q.y-y)<4)
   &&(!high||!occupied.some(([u,h])=>Math.abs(u-x)<1.45&&Math.abs(h-y-2.65)<1.6)
    &&!a.shelves.some(([u,v,h])=>h>y&&h<y+4.25&&u<x+1&&v>x-1)))
  if(p)sites.push({x:p.x,y:p.y+(high?2.65:0),art})
 }
 if(!a.props.some(p=>p[2]==='sackMob'))add(index%2?'bug':'sackMob')
 add('bonusBrick',true)
 if(!a.props.some(p=>p[2]==='crate')&&index%2===0)add('crate')
 return sites
}
