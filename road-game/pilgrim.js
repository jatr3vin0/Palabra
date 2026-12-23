const sheets={};
async function loadSheet(key,im){
   const rows=key.endsWith('Hat')||key==='frontBoy'?2:4;
   if(Math.abs(im.width/im.height-4/rows)>.04)throw Error();
   const s=Math.min(360,Math.round(im.width/4));
   sheets[key]=Array.from({length:4*rows},(_,i)=>{
    const cell=document.createElement('canvas');cell.width=cell.height=s;
    const g=cell.getContext('2d');
    g.drawImage(im,(i%4)*im.width/4,Math.floor(i/4)*im.height/rows,im.width/4,im.height/rows,0,0,s,s);
    const pixels=g.getImageData(0,0,s,s),d=pixels.data;
    for(let k=0;k<d.length;k+=4){
     const x=k/4%s,y=Math.floor(k/4/s),pink=Math.min(d[k],d[k+2])-d[k+1];
     if(Math.min(x,y,s-x,s-y)<s*.011||pink>96)d[k+3]=0;
     else if(pink>32)d[k+3]*=(96-pink)/64;
    }
    g.putImageData(pixels,0,0);
    if(key==='sideHat'&&i<3){
     // The far cheek plate belongs behind the face.
     g.scale(s/320,s/320);g.globalCompositeOperation='destination-out';
     g.fill(new Path2D([
       'M167 189 L224 186 L229 218 L282 220 L282 300 L199 300 L188 226 Z',
       'M174 183 Q208 149 230 178 L244 213 L275 221 L275 303 L215 302 L204 216 Q174 204 174 183',
       'M163 183 L222 176 L240 221 L275 222 L275 300 L205 300 L191 221 Q169 209 163 183'
     ][i]));
    }
    return cell;
   });
   im.close?.();
}
// Coordinates in 256-unit cells. X, Y, helmet scale, tilt in radians.
const sideHeads=[[150,57],[151,62],[146,57],[151,54],[147,57],[148,60],[147,57],[146,57],[122,51],[150,79,.91,.15],[124,51],[140,60,.90,.19],[128,57,.9,.1]];
const backY=[50,53,54,50,51,54,53,50,49,82,52,68,61];
const runs={side:[0,2,3,6,5,7],rear:[0,6,3,1]};
function costume(view,grounded,running,dir,pose){
 const back=view==='rear',frames=runs[view];
 const velocity=bonus?-fall:hero.vy;
 const f=pose??(!grounded?(velocity<-160?10:velocity<130?11:12):running?frames[Math.floor(time*frames.length*1.65)%frames.length]:8);
 const sprite=sheets[view+'Boy']?.[f],hat=sheets[view+'Hat']?.[tier-1];
 if(!sprite)return;
 const [a,b,k=back?.71:.9,tilt=0]=back?[128,backY[f]]:sideHeads[f];
 ctx.save();ctx.scale(back?1:dir,1);
 ctx.scale(1.12,1.12);
 const dy=back&&grounded?2:0;
 ctx.translate(0,dy);
 ctx.save();
 if(hat){
  const x=(a-128)*112/256,y=b*112/256-108;
  const radius=back?10.5:13;
  ctx.beginPath();ctx.rect(-56,y+9,112,108);ctx.rect(-56,-108,56+x-20,112);ctx.rect(x+20,-108,36-x,112);
  ctx.moveTo(x+radius,y);ctx.ellipse(x,y,radius,13,0,0,Math.PI*2);
  if(!back&&tier<4)ctx.rect(x,y-1,20,14);
  ctx.clip();
 }
 ctx.drawImage(sprite,-56,-108,112,112);ctx.restore();
 ctx.translate((a-128)*112/256,b*112/256-108);
 ctx.rotate(tilt);ctx.scale(k,k);
 if(hat){

  const [base,x,y]=fits[view][tier-1];
  const w=base*(back?.81:tier<4?.82:.79);
  const h=w*(back?.92:.85);
  const lift=back?2.6:tier<4?5.4+([10,11].includes(f)?1.7:0):3.6;
  ctx.drawImage(hat,-w*x/320+(back?0:tier<4?.7:1.5),-h*y/320-lift,w,h);
 }
 ctx.restore();
}
// Per-tier dome diameter and attachment origin in a 320-unit cell.
// Wing and halo extents vary independently of the fit.
const fits={
 side:[[69,158,160],[70,156,157],[70,158,159],[71,157,162],[78,170,162],[78,172,160],[79,169,163],[80,170,177]],
 rear:[[68,160,157],[71,160,158],[70,160,158],[72,160,160],[79,160,169],[79,160,165],[80,160,165],[81,160,179]],
 front:[[67,160,157],[69,160,157],[68,160,157],[70,160,160],[78,160,171],[78,160,166],[78,160,171],[79,160,181]]
};
async function loadPilgrim(embeddedSheets){
await Promise.all(Object.entries(embeddedSheets).map(async ([key,data])=>{
 const img=new Image();
 img.src='data:image/webp;base64,'+data;
 await img.decode();
 await loadSheet(key,img);
}));
}
