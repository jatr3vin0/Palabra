// Native Pointer Events. A short tap never also changes direction.
export function touchInput(){
 const touches=new Map<number,{x:number,y:number,start:number,dir:number,mode:string,origin:number,dragOnly:boolean}>();
 let axis=0;
 function begin(id:number,x:number,y:number,ms:number,origin:number,dragOnly=false){
  touches.set(id,{x,y,start:ms,dir:0,mode:'pending',origin,dragOnly})
 }
 function move(id:number,x:number,y:number,width:number,depth:boolean){
  const p=touches.get(id);
  if(!p)return;
  const dx=x-p.x,dy=y-p.y;
  if(p.mode==='action')return;
  if(dy>32&&dy>Math.abs(dx)*.84){p.mode='action';p.dir=0;return 'action'}
  if(p.dragOnly){
   if(Math.abs(dx)>14&&Math.abs(dx)>Math.abs(dy)){p.mode='hold';p.dir=Math.sign(dx)}
   else if(p.mode==='hold')p.dir=0
   return
  }
  if(Math.abs(dx)>10){
   p.mode=depth?'drag':'hold';
   p.dir=depth?0:(x>width/2?1:-1);
   if(depth)return {dx,origin:p.origin}
  }
 }
 function direction(ms:number,width:number,center=false){
  axis=0;
  for(const p of touches.values()){
   if(!p.dragOnly&&p.mode==='pending'&&ms-p.start>=130){p.mode='hold';p.dir=center&&Math.abs(p.x-width*.5)<width*.16?0:p.x<width*.5?-1:1}
   if(!axis&&p.mode==='hold')axis=p.dir
  }
  return axis
 }
 function end(id:number,ms:number){
  const p=touches.get(id);touches.delete(id);
  if(!p)return;
  if(p.mode==='pending'&&ms-p.start<150)return 'jump';
  if(p.mode==='action')return 'release'
 }
 return {begin,move,direction,end,driving:()=>[...touches.values()].some(p=>p.mode==='hold'||p.mode==='drag'),cancel:(id:number)=>touches.delete(id),reset:()=>touches.clear()}
}

// Closed-loop steering follows a selected lane without drifting into the wall.
export function laneAxis(lane:number,x:number,vx=0){
 return Math.min(1,Math.max(-1,(lane*1.66-x)*5.3-vx*.42))
}

