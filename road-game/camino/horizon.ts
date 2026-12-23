import {ink} from './art.ts'
// Distant ridges are sampled in world space so the skyline drifts more slowly than the road.
export function dawn(c:CanvasRenderingContext2D,w:number,h:number,edge:number,z:number,water:boolean){
 const {poly,box,line,oval}=ink(c)
 const sky=c.createLinearGradient(0,0,0,edge)
 sky.addColorStop(0,water?'#102639':'#233951');sky.addColorStop(.6,water?'#456c7e':'#a26766')
 sky.addColorStop(.88,water?'#efba82':'#ffbd73');sky.addColorStop(1,'#ffdf9e')
 c.fillStyle=sky;c.fillRect(0,0,w,edge+2)
 const r=Math.min(edge*.115,w*.07),x=w*.69,y=edge*.765
 const sun=c.createRadialGradient(x,y,r*.7,x,y,r*4.9)
 sun.addColorStop(0,'#fffdd6');sun.addColorStop(.08,'#ffe796');sun.addColorStop(.29,'#ffba509f');sun.addColorStop(1,'#ffbd4a00')
 c.fillStyle=sun;c.fillRect(0,0,w,edge)
 for(let i=0;i<20;i++){
  const a=w*(.5+.53*Math.sin(i*117)),b=edge*(.5+.21*Math.sin(i*11))
  oval(a,b,r*(1+i%5),r*.065,'#ffdb9938')
 }
 for(let k=0;k<3;k++){
  const points=[-4,edge+2]
  for(let a=-4;a<w+6;a+=5){
   const u=a/w*9+z*.001*(k+1)+k*2
   points.push(a,edge*(.81+.069*k+.057*Math.sin(u*1.6)+.025*Math.cos(u*3)+.012*Math.sin(u*8)+.007*Math.cos(u*26)))
  }
  poly((water?['#50677d83','#235261b0','#173841']:['#9f586c83','#593850b0','#402c40'])[k],...points,w+6,edge+2)
  if(k===1&&!water){
   for(let i=-7;i<=7;i++){
    const a=w*.37+i*r*.44-z*.04,b=edge-r*(.45+2*Math.exp(-i*i*.09)+.55*Math.cos(i*54))
    box(a,b,r*.44,edge-b,'#553549');poly('#452a40',a-r*.07,b,a+r*.21,b-r*(i%3?.38:1),a+r*.5,b)
    box(a+r*.25,b+r*.2,r*.06,r*.16,'#ffca74')
   }
  }
 }
 if(water)for(let j=0;j<46;j++){
  const a=(j*w/44-z*.12+w)%w,l=r*(1+Math.cos(j*73))*(.45+Math.abs(a/w-.5)*3)
  for(let k=0;k<3;k++)poly('#173844',a-l*.24,edge-k*l*.18,a,edge-(k*.19+.76)*l,a+l*.2,edge-k*.18*l)
 }
 const haze=c.createLinearGradient(0,edge*.87,0,edge*1.15)
 haze.addColorStop(0,'#ffcc8f00');haze.addColorStop(.46,water?'#9acebaab':'#ffb76c81');haze.addColorStop(1,'#ffdfab00')
 c.fillStyle=haze;c.fillRect(0,edge*.87,w,edge*.3)
}
export function lightRoad(c:CanvasRenderingContext2D,w:number,h:number,start:number,wet:boolean){
 const g=c.createLinearGradient(w*.1,start,w*.78,h)
 g.addColorStop(0,wet?'#5ecab56b':'#ffd88777');g.addColorStop(.4,'#ffa24c21');g.addColorStop(1,wet?'#032942b5':'#291735a1')
 c.fillStyle=g;c.fillRect(0,start,w,h-start)
 const v=c.createLinearGradient(0,0,w,0)
 v.addColorStop(0,'#1016279c');v.addColorStop(.46,'#22193500');v.addColorStop(.62,'#ffe4a812');v.addColorStop(1,'#07122999')
 c.fillStyle=v;c.fillRect(0,start,w,h-start)
}
