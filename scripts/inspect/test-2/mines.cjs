// Independent six by six Minesweeper reader. Find the largest rows of
// equally spaced visible tile centers, then sample their screen pixels.
// Solve local equations from the revealed numerals and uncovered zeroes.
module.exports=function mines(){
 const ctx=CanvasRenderingContext2D.prototype,draw=ctx.drawImage;
 let frame,tiles=[];
 function fresh(){tiles=[];requestAnimationFrame(fresh)}
 requestAnimationFrame(fresh);
 ctx.drawImage=function(im,...a){
  draw.call(this,im,...a);
  if(!this.canvas.isConnected||this.globalAlpha<.8||!window.readMines||!window.mapping)return;
  const [x,y,w,h]=a.slice(-4);
  const at=this.getTransform().transformPoint({x:x+w*.5,y:y+h*.5});
  const r=this.canvas.getBoundingClientRect();
  const pos={x:Math.round(r.left+at.x*r.width/this.canvas.width),y:Math.round(r.top+at.y*r.height/this.canvas.height)};
  const screen=innerWidth>innerHeight;
  if(Math.abs(pos.x-(screen?413:innerWidth/2))>(screen?184:innerWidth*.41))return;
  if(pos.y<(screen?102:160)||pos.y>(screen?299:innerHeight*.77))return;
  if(!tiles.some(k=>Math.hypot(k.pos.x-pos.x,k.pos.y-pos.y)<8))tiles.push({at,g:this,pos});
 };
 window.readMines=keys=>{
  window.mapping=true;
  const cells=[];
  for(const {g,at,pos} of tiles){
   if(document.elementFromPoint(pos.x,pos.y)!==g.canvas)continue;
   const row=tiles.filter(t=>Math.abs(t.pos.y-pos.y)<4);
   if(row.length!==6)continue;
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
