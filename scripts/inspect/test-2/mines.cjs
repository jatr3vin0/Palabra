// Independent six by six Minesweeper reader. Use phone screenshots to
// calibrate tile centers, then sample their screen pixels.
// Solve local equations from the revealed numerals and uncovered zeroes.
module.exports=function mines(){
 const ctx=CanvasRenderingContext2D.prototype,draw=ctx.drawImage;
 let canvas;

 ctx.drawImage=function(im,...a){
  draw.call(this,im,...a);
  if(!this.canvas.isConnected||this.globalAlpha<.8||!window.readMines||!window.mapping)return;
  canvas=this;
 };
 window.readMines=keys=>{
  window.mapping=true;
  const cells=[];
  // The centers were measured on the end photos. The flag and splash
  // sprites make counting the number of images per row unreliable.
  if(!canvas)return;
  const g=canvas,cv=g.canvas,r=cv.getBoundingClientRect();
  const cal=innerWidth===741?[248,113,65.85,34.55]:innerWidth===375?[49,185,55.2,39.2]:null;
  if(!cal)return;
  const [x,y,w,h]=cal;
  for(let i=0;i<36;i++){
   const pos={x:Math.round(x+(i%6)*w),y:Math.round(y+Math.floor(i/6)*h)};
   const at={x:(pos.x-r.left)*cv.width/r.width,y:(pos.y-r.top)*cv.height/r.height};
   if(document.elementFromPoint(pos.x,pos.y)!==g.canvas)continue;
   const clue=keys.find(k=>/^[1-8]$/.test(k.s)&&Math.hypot(k.x-pos.x,k.y-pos.y)<12);
   const data=g.getImageData(Math.round(at.x)-10,Math.round(at.y)-7,21,15).data;
   let dark=0;
   for(let j=0;j<data.length;j+=4)dark+=Number(data[j]<79&&data[j+1]<64&&data[j+2]<78);
   cells.push({...pos,n:clue?Number(clue.s):dark>147?0:-1});
  }
  if(cells.length!==36)return;
  cells.sort((a,b)=>Math.abs(a.y-b.y)<4?a.x-b.x:a.y-b.y);
  const around=i=>cells.map((_,j)=>j).filter(j=>i!==j&&Math.abs(i%6-j%6)<=1&&Math.abs(Math.floor(i/6)-Math.floor(j/6))<=1);
  const mines=new Set(),safe=new Set();
  for(let pass=0;pass<6;pass++)cells.forEach(({n},i)=>{
   if(n<0)return;
   const side=around(i),need=n-side.filter(j=>mines.has(j)).length;
   const closed=side.filter(j=>cells[j].n<0&&!mines.has(j)&&!safe.has(j));
   if(!need)closed.forEach(j=>safe.add(j));
   else if(need===closed.length)closed.forEach(j=>mines.add(j));
  });
  return Array.from(safe,j=>cells[j]);
 };
};
