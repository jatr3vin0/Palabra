// A small independent crate-pushing player for the first single-character
// rooms. Read board pixels at the phone coordinates calibrated on batch d.
// Recognise stone/ice, brown boxes and stars. Re-plan after each step since
// a charged crate may slide and additional gates may open.
module.exports=function crates(){
 const proto=CanvasRenderingContext2D.prototype,draw=proto.drawImage;
 let pilgrim;
 proto.drawImage=function(im,...args){
  draw.call(this,im,...args);
  if(!this.canvas.isConnected||this.globalAlpha<.8||args.length!==8||!(im instanceof HTMLCanvasElement))return;
  const [x,y,w,h]=args.slice(-4);
  if(w<=0||h/w<1.12||h/w>1.32)return;
  pilgrim={g:this,p:this.getTransform().transformPoint({x:x+w/2,y:y+h*.97}),at:Date.now()};
 };
 window.observeDepot=(keys)=>{
  if(!pilgrim||Date.now()-pilgrim.at>250)return;
  const {g,p}=pilgrim,cv=g.canvas,r=cv.getBoundingClientRect();
  const cal={375:[43,181,48,40],430:[50,222,55,62],741:[241,107,57.3,33]}[innerWidth];
  if(!cal)return;
  const [left,top,dx,dy]=cal;
  const xy=i=>({x:left+dx*(i%7),y:top+dy*Math.floor(i/7)});
  const pos=(x,y)=>Math.round((x-left)/dx)+7*Math.round((y-top)/dy);
  const me=pos(r.left+p.x*r.width/cv.width,r.top+p.y*r.height/cv.height-dy*.34);
  if(!document.elementFromPoint(xy(me).x,xy(me).y)?.isSameNode(cv))return;
  const tile=i=>{
   const {x,y}=xy(i),out=[0,0,0];
   const u=(x-r.left)*cv.width/r.width,v=(y-r.top)*cv.height/r.height;
   const k=Math.round(dy*.73*cv.height/r.height);
   const rgb=g.getImageData(Math.round(u-k/2),Math.round(v-k/2),k,k).data;
   for(let j=0;j<rgb.length;j+=4)for(let t=0;t<3;t++)out[t]+=rgb[j+t]/(k*k);
   return out;
  };
  const wall=tile(5),boxes=[],stars=[],walls=[];
  for(let i=0;i<49;i++){
   if(i%7===0||i%7===6||i<7||i>=42){walls.push(i);continue}
   if(i===me)continue;
   const color=tile(i),[red,green,blue]=color;
   if(color.every((v,k)=>Math.abs(wall[k]-v)<14))walls.push(i);
   else if(keys.some(k=>k.s==='✓'&&Math.hypot(k.x-xy(i).x,k.y-xy(i).y)<18)){
    boxes.push(i);stars.push(i);
   }
   else if(red-green>28&&red-green<64&&green-blue>16&&red>118&&red<159&&green<114&&blue<84)boxes.push(i);
   else if(red>133&&red<173&&green>116&&green<153&&red-green>8&&red-green<26&&blue<131)stars.push(i);
  }
  const undo={x:left+dx*.43,y:top+dy*6};
  const reset={x:left+dx*4.68,y:top+dy*6};
  return {me,boxes,stars,walls,undo,reset};
 };
 window.crateMove=({me,boxes,stars,walls})=>{
  if(stars.length!==2||boxes.length!==2||walls.includes(me))return;
  const seen=new Set(),queue=[{p:me,b:boxes}];
  for(const row of queue){
   for(const [step,d] of [[-7,'up'],[-1,'left'],[7,'down'],[1,'right']]){
    const p=row.p+step;
    if(walls.includes(p)||p<0||p>=49)continue;
    const b=row.b.slice(),j=b.indexOf(p);
    if(j!==-1){
     if(walls.includes(p+step)||b.includes(p+step))continue;
     b[j]=p+step;
    }
    const first=row.first||d;
    if(stars.every(s=>b.includes(s)))return first;
    const tag=(p*49+Math.min(...b))*49+Math.max(...b);
    if(!seen.has(tag)){seen.add(tag);queue.push({p,b,first})}
   }
  }
 };
}
