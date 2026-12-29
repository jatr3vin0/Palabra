// Read the visible prompt and rasterized paintings. drawImage supplies candidate
// crops, never labels or targets. Compare visible pixels to public art templates.
// No session, debug, plate metadata, clock changes or internal inputs here.
module.exports=function eyes(dictionary){
 const draw=CanvasRenderingContext2D.prototype.drawImage;
 const write=CanvasRenderingContext2D.prototype.fillText;
 const templates=[];
 let drawings=0, frames=0, painted=[], letters=[], stamp=0;
 function next(t){stamp=t;frames++;requestAnimationFrame(next)}
 requestAnimationFrame(next);
 function signature(im,x=0,y=0,size=192){
  const cv=document.createElement('canvas');cv.width=cv.height=12;
  const g=cv.getContext('2d');draw.call(g,im,x,y,size,size,0,0,12,12);
  return g.getImageData(0,0,12,12).data;
 }
 window.reference=async()=>{
  if(window.learningAudio){
   const sp=new Image();sp.src='/hero/emo.webp';await sp.decode();
   templates.push({word:'🔊',sig:signature(sp,0,128,128)});
  }
  const pages=[...new Set(dictionary.map(w=>w[1]))];
  await Promise.all(pages.map(async page=>{
   const im=new Image();im.src='/pictos/s'+page+'.webp';await im.decode();
   for(const [word,key,i] of dictionary)if(key===page)templates.push({word,sig:signature(im,i%3*192,Math.floor(i/3)*192)});
  }));
 };
 const point=(g,x,y)=>g.getTransform().transformPoint({x,y});
 CanvasRenderingContext2D.prototype.drawImage=function(im,...a){
  draw.call(this,im,...a);
  if(this.canvas.isConnected&&im instanceof HTMLCanvasElement&&([216,192].includes(im.width)||(im.width===128&&window.learningAudio))&&a.length===4&&this.globalAlpha>.55){
   drawings++;
   const [x,y,w,h]=a, inset=im.width===216?1/18:0;
   const tl=point(this,x+w*inset,y+h*inset),br=point(this,x+w*(1-inset),y+h*(1-inset));
   painted.push({tl,br,g:this,stamp});
   if(painted.length>80)painted.splice(0,40);
  }
 };
 CanvasRenderingContext2D.prototype.fillText=function(s,x,y,...rest){
  write.call(this,s,x,y,...rest);
  if(this.canvas.isConnected&&this.globalAlpha>.65&&(/^[a-záéíóúüñ]{1,14}$/i.test(s)||/^[↑↓→⇣⋔━♨»](\s+[0-4]\/4)?$/.test(s))){
   letters.push({s,g:this,p:point(this,x,y),stamp});
   if(letters.length>160)letters.splice(0,80);
  }
 };
 // Bright, painted board markers on the current frame only.
 const arcs=[],arc=CanvasRenderingContext2D.prototype.arc;
 CanvasRenderingContext2D.prototype.arc=function(x,y,...rest){
  arc.call(this,x,y,...rest);
  if(this.canvas.isConnected&&this.globalAlpha>.65&&
     ['#6dfff1','#ffda69','#ffbb46','#56ebef','#5ff9ef','#fff2ba','#ffea89',
      '#ffd255','#ffda67','#74fffe','#a8ffda','#87ffdd','#ffda6a','#ffdf8a','#fff4a1','#fff693',
      '#ffdc5b','#ffea66','#61fff6','#ff3046','#e4a2ff','#ffdb66','#ffe077','#ffdc64',
      '#44ffdc','#ff8cea','#febe53','#84aaff','#f7ff67','#ff9253','#ff633d','#ff7d46',
      '#87f9ff','#ffa05d','#9be4ff','#ffdf75'].includes(this.strokeStyle)){
   arcs.push({color:this.strokeStyle,g:this,p:point(this,x,y),stamp,
    side:point(this,x+rest[0],y),base:point(this,x,y+rest[0])});
   if(arcs.length>120)arcs.splice(0,60);
  }
 };
 const shown=e=>e&&e.checkVisibility({checkOpacity:true,checkVisibilityCSS:true})&&e.getBoundingClientRect().width>0;
 function location(g,x,y){
  const r=g.canvas.getBoundingClientRect();
  x=Math.round(r.left+x*r.width/g.canvas.width);y=Math.round(r.top+y*r.height/g.canvas.height);
  if(document.elementFromPoint(x,y)===g.canvas)return {x,y};
 }
 window.readGlass=()=>{
  const prompt=document.querySelector('[data-ask]'),goal=document.querySelector('[data-goal]');
  const ask=shown(prompt)?prompt.innerText.trim():'';
  const progress=shown(goal)?goal.innerText.match(/\d+\/\d+/)?.[0]:'';
  const recent=a=>a.stamp===stamp;
  const icons=[],keys=[],controls={};
  for(const {tl,br,g} of painted.filter(recent).reverse()){
   const xy=location(g,(tl.x+br.x)/2,(tl.y+br.y)/2);
   if(!xy||icons.some(k=>Math.hypot(k.x-xy.x,k.y-xy.y)<15))continue;
   const w=br.x-tl.x,h=br.y-tl.y;if(w<10||h<10)continue;
   const cv=document.createElement('canvas');cv.width=cv.height=12;
   const ctx=cv.getContext('2d');draw.call(ctx,g.canvas,tl.x,tl.y,w,h,0,0,12,12);
   const D=ctx.getImageData(0,0,12,12).data;
   let best=94,word;
   for(const t of templates){
    let d=0,n=0;
    for(let i=0;i<D.length;i+=4)if(t.sig[i+3]>210){
     n++;d+=Math.abs(D[i]-t.sig[i])+Math.abs(D[i+1]-t.sig[i+1])+Math.abs(D[i+2]-t.sig[i+2]);
    }
    if(n>=8&&d/n<best){best=d/n;word=t.word}
   }
   if(word)icons.push({...xy,word});
  }
  for(const {g,s,p} of letters.filter(recent).reverse()){
   const xy=location(g,p.x,p.y);
   if(xy&&!keys.some(k=>Math.hypot(k.x-xy.x,k.y-xy.y)<12))keys.push({...xy,s});
  }
  for(const e of document.querySelectorAll('#arcade-controls button,#pal-power'))if(shown(e)){
   const r=e.getBoundingClientRect();controls[e.dataset.dir||e.id]={x:r.left+r.width/2,y:r.top+r.height/2};
  }
  const markers=arcs.filter(recent).map(({color,g,p,side,base})=>{
   const xy=location(g,p.x,p.y);if(!xy)return;
   const w=Math.abs(side.x-p.x),h=Math.abs(base.y-p.y);
   if(w<1||h<1)return;
   const ink=[1,3,5].map(i=>parseInt(color.slice(i,i+2),16));
   const data=g.getImageData(Math.round(p.x-w-2),Math.round(p.y-h-2),Math.ceil(w*2+5),Math.ceil(h*2+5)).data;
   let found=0;
   for(let i=0;i<data.length;i+=4){
    if(Math.abs(data[i]-ink[0])+Math.abs(data[i+1]-ink[1])+Math.abs(data[i+2]-ink[2])<54)found++;
    if(found>6)return {color,...xy,r:Math.floor(w)};
   }
  }).filter(Boolean);
  return {ask,progress,icons,keys,markers,controls,heard:window.heard,frames,drawings,candidates:painted.filter(recent).length};
 };
}
