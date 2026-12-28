import {clamp} from './route.ts'
import {ink,type Painter} from './art.ts'
import {type PortalOption} from './portal.ts'

// Screen coordinates shared by the scene, steering hit test and hero.
// Side roads grow a pair of small ledges. In perspective the two pickups
// approach down the lanes together. Neither position depends on the answer.
export function pickupLayout(w:number,h:number,age:number,side:boolean){
 const wide=w>h,near=1-(1-clamp(age/.6,0,1))**2
 const depth=side?1:.76+.24*near
 const size=Math.min(wide?112:128,w*.29,h*(wide?.264:.295))*depth
 const span=(wide?Math.min(w*.167,150):w*.232)*depth
 const floor=Math.max((wide?74:145)+size,h*(wide?.525:side?.515:.58))-(side?0:1-near)*h*.072
 return {size,span,half:size*.55,y:floor-size*.5}
}

export function drawPickup(c:CanvasRenderingContext2D,art:Painter,road:number,room:number,
 option:PortalOption,size:number,side:boolean,age:number,elapsed:number,lit:boolean,collected:boolean){
 const unit=size*.31
 const fall=lit?0:clamp(elapsed/.38,0,1)
 if(fall>=1)return
 const take=collected?clamp(elapsed/.45,0,1):0
 const rise=1-clamp(age/.23,0,1)
 const bob=Math.sin(age*3.6)*size*.028
 c.save()
 c.globalAlpha=1-rise
 c.translate(0,size*rise*.28)
 // Anchor the two paintings to the same material as this stretch.
 c.save()
 c.globalAlpha*=1-Math.max(fall,take)
 if(side)art.slab(c,-size*.605,size*.48,size*1.21,unit*.56,unit,road,0,room)
 c.fillStyle='#21132c60'
 c.beginPath();c.ellipse(0,size*.48,size*.38,size*.068,0,0,Math.PI*2);c.fill()
 // A matched pair of pulsing rings separates pickups from houses,
 // trees or other scenery depicting the same thing.
 const pulse=.5+.5*Math.sin(age*4)
 c.lineWidth=size*.048;c.strokeStyle='#392239ab'
 c.stroke()
 c.lineWidth=size*.024;c.strokeStyle='#fff3a4';c.stroke()
 c.strokeStyle='#ffdf70';c.lineWidth=size*.016;c.globalAlpha*=1-pulse
 c.beginPath();c.ellipse(0,size*.48,size*(.38+.14*pulse),size*(.068+.038*pulse),0,0,Math.PI*2);c.stroke()
 c.restore()
 const glow=c.createRadialGradient(0,0,0,0,0,size*.72)
 glow.addColorStop(0,lit?'#fff484':'#fffdeaed')
 glow.addColorStop(.53,lit?'#ffdc58c9':'#fff5c687')
 glow.addColorStop(1,'#ffec9600')
 c.globalAlpha*=1-fall
 c.fillStyle=glow;c.fillRect(-size,-size,2*size,2*size)
 if(lit){
  const ripple=size*(.48+.065*Math.sin(8*age))
  c.lineWidth=3;c.strokeStyle='#fff8ad'
  c.beginPath();c.ellipse(0,size*.47,ripple,size*.09,0,0,Math.PI*2);c.stroke()
  for(let i=0;i<9;i++){
   const a=i*Math.PI*2/9+age*.48,r=size*(.49+take*.29)
   c.save();c.translate(Math.cos(a)*r,Math.sin(a)*r)
   c.fillStyle=i%2?'#ffcf48':'#fffdea'
   c.rotate(a);c.fillRect(-2,-4,4,8);c.restore()
  }
 }
 c.translate(0,bob+size*(fall*fall-.3*take))
 c.rotate(fall*.72)
 c.globalAlpha*=1-take*take
 // On a miss keep the answer intact for the spoken correction.
 option.paint(c,0,0,size*(1+.14*Math.sin(take*Math.PI)-.8*take*take))
 c.restore()
}

// A timed target can be several screens away. Show its actual painting,
// the direction to take now and the time remaining together below the HUD.
// A pause fills up, a race counts down. Never called during a word choice.
export function drawObjective(c:CanvasRenderingContext2D,art:Painter,w:number,h:number,t:number,
 target:string,dir:string,remaining:number,duration:number,progress:number){
 const pulse=.5+.5*Math.sin(t*5),timed=remaining>0,waiting=progress>=0
 const size=clamp(h*.09,41,52),half=size*(timed?1.65:1.15)
 const edge=timed&&remaining<2?'#ff9471':waiting?'#77ffe3':'#ffe78c'
 c.save();c.translate(w/2,(w>h?68:72)+size*.5)
 c.shadowColor='#09132366';c.shadowBlur=6
 c.beginPath();c.roundRect(-half,-size*.5,2*half,size,size*.46)
 c.fillStyle='#0b203aed';c.fill();c.shadowBlur=0
 c.strokeStyle=edge;c.lineWidth=2;c.stroke()
 const facing=dir==='left'?-1:1
 c.save();c.translate(facing*(half-size*.59),size*.335)
 // Flags, calendar pages, numbers and letter blocks are drawn by
 // the road sign painter. They have no standalone sprite.
 if(/^[@#]|^[A-Z]$/.test(target)){
  c.scale(size/126,size/126)
  ink(c).draw(target.length===1?'#'+target:target,t)
 }else if(!art.prop(c,target,size*.82,size*.70,t)){
  c.scale(size/160,size/160)
  ink(c).draw(target,t)
 }
 c.restore()
 c.translate(facing*(half-size*1.67),0)
 if(dir==='down'||dir==='hold'){
  c.save();c.translate(0,size*.35)
  art.prop(c,dir==='hold'?'art:e-handup':'art:e-tap',size*.79,size*.74,t)
  c.restore()
 }else if(!waiting){
  c.save();c.rotate(dir==='up'?-Math.PI/2:dir==='drop'?Math.PI/2:dir==='left'?Math.PI:0)
  c.translate(size*(pulse-.5)*.13,0);c.strokeStyle=edge
  c.lineCap=c.lineJoin='round';c.lineWidth=4;c.globalAlpha=.57+.43*pulse
  for(const x of [-.16,.09]){
   c.beginPath();c.moveTo(size*(x-.06),-size*.17);c.lineTo(size*(x+.10),0);c.lineTo(size*(x-.06),size*.17);c.stroke()
  }
  c.restore()
 }
 if(timed||waiting){
  if(timed)c.translate(-facing*size*1.08,0)
  c.lineWidth=3;c.lineCap='round'
  c.beginPath();c.arc(0,0,size*.33,0,2*Math.PI);c.strokeStyle='#fff4';c.stroke()
  c.beginPath();c.arc(0,0,size*.33,-Math.PI/2,Math.PI*(2*clamp(timed?remaining/duration:progress,0,1)-.5))
  c.strokeStyle=edge;c.stroke()
  c.fillStyle='#fff'
  if(waiting){
   for(const x of [-.12,.04])c.fillRect(x*size,-size*.136,.08*size,.272*size)
  }else{
   c.font='900 '+Math.round(size*.46)+'px system-ui';c.textAlign='center';c.textBaseline='middle'
   c.fillText(String(Math.ceil(remaining)),0,0)
  }
 }
 c.restore()
}
