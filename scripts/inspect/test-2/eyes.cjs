// Read the visible prompt and rasterized paintings. drawImage supplies candidate
// crops, never labels or targets. Compare visible pixels to public art templates.
// No session, debug, plate metadata, clock changes or internal inputs here.
module.exports=function eyes(dictionary){
 const draw=CanvasRenderingContext2D.prototype.drawImage;
 const write=CanvasRenderingContext2D.prototype.fillText;
 const templates=[],sprites=[];let figure;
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
  if(im instanceof HTMLCanvasElement&&a.length===8&&a[7]/a[6]>1.12&&a[7]/a[6]<1.32&&this.canvas.isConnected&&this.globalAlpha>.8){
   figure={stamp,g:this,p:point(this,a[4]+a[6]/2,a[5]+a[7]*.72)};
  }
  if(this.canvas.isConnected&&this.globalAlpha>.8&&im instanceof HTMLImageElement){
   // Edges of painted pipe caps and the centers of figures standing on a
   // platform. No sprite name, source URL, hidden hitbox or game data.
   const [x,y,w,h]=a.slice(-4);
   if((a.length===8&&y===0)||(a.length===4&&Math.abs(y+h)<.01)){
    sprites.push({stamp,g:this,edge:a.length===8,at:point(this,x+w/2,y),
     foot:point(this,x+w/2,y+h),mid:point(this,x+w/2,y+h/2)});
    if(sprites.length>180)sprites.splice(0,90);
   }
  }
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
  if(this.canvas.isConnected&&this.globalAlpha>.65&&(/^[a-záéíóúüñ]{1,14}$/i.test(s)||/^[1-8✓◎⇐⇒⇓↻↑↓→⇣⇧↔⋔━♨»✦←](\s+[0-4]\/4)?$/.test(s))){
   letters.push({s,ink:this.fillStyle,g:this,p:point(this,x,y),stamp});
   if(letters.length>160)letters.splice(0,80);
  }
 };
 // Bright, painted board markers on the current frame only.
 const arcs=[];
 for(const name of ['arc','ellipse']){
 const arc=CanvasRenderingContext2D.prototype[name];
 CanvasRenderingContext2D.prototype[name]=function(x,y,...rest){
  arc.call(this,x,y,...rest);
  const [rx,ry,from,to]=name==='arc'?[rest[0],rest[0],rest[1],rest[2]]:[rest[0],rest[1],rest[3],rest[4]];
  if(this.canvas.isConnected&&this.globalAlpha>.65&&
     ['#eefaff','#ffba63','#ffce84','#6dfff1','#ffda69','#ffbb46','#56ebef','#78ffdb','#5ff9ef','#fff2ba','#ffea89',
      '#9beeff99','#ffd255','#ffda67','#74fffe','#a8ffda','#87ffdd','#ffda6a','#ffdf8a','#fff4a1','#fff693',
      '#ffdc5b','#ffea66','#61fff6','#ff3046','#e4a2ff','#ffdb66','#ffe077','#ffdc64',
      '#44ffdc','#ff8cea','#febe53','#84aaff','#f7ff67','#ff9253','#ff633d','#ff7d46',
      '#85ffd3','#7dffd8','#ffea87','#5cffef','#8effbf','#ff7637','#ffef92','#ffdf54','#ff8e67','#76ffe4','#008f7f','#87f9ff','#ffa05d','#9be4ff','#ffdf75'].includes(this.strokeStyle)){
   arcs.push({color:this.strokeStyle,sweep:Math.abs(to-from),g:this,p:point(this,x,y),stamp,
    side:point(this,x+rx,y),base:point(this,x,y+ry)});
   if(arcs.length>120)arcs.splice(0,60);
  }
 };
 }
 const shown=e=>e&&e.checkVisibility({checkOpacity:true,checkVisibilityCSS:true})&&e.getBoundingClientRect().width>0;
 function location(g,x,y){
  const r=g.canvas.getBoundingClientRect();
  x=Math.round(r.left+x*r.width/g.canvas.width);y=Math.round(r.top+y*r.height/g.canvas.height);
  if(document.elementFromPoint(x,y)===g.canvas)return {x,y};
 }
 window.readGlass=(id)=>{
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
  for(const {g,s,p,ink} of letters.filter(recent).reverse()){
   const xy=location(g,p.x,p.y);
   if(xy&&!keys.some(k=>Math.hypot(k.x-xy.x,k.y-xy.y)<12)){
    const key={...xy,s};
    if(id==='adivina' && (ink==='#4a2f5a'||ink==='#ffffff')){
     // Confirm a dark or locked glyph is visible through the rolling shutter.
     // A large O or D may have no ink at all in its center.
     const r=window.wideInk?18:10;
     const pixels=g.getImageData(Math.round(p.x)-r,Math.round(p.y)-r,2*r+1,2*r+1).data;
     const rgb=[1,3,5].map(i=>parseInt(ink.slice(i,i+2),16));
     // The moving lamp gives visible dark letters a warm tint. Test
     // the same pixels against a small range of lit ink samples.
     const colors=[rgb];
     if(window.litInk&&ink==='#4a2f5a')
      for(const a of [.06,.12,.18])
       colors.push(rgb.map((v,i)=>v*(1-a)+[255,233,160][i]*a));
     let dots=0;
     for(let i=0;i<pixels.length&&dots<4;i+=4)
      if(colors.some(c=>Math.abs(pixels[i]-c[0])+Math.abs(pixels[i+1]-c[1])+Math.abs(pixels[i+2]-c[2])<35))dots++;
     if(dots>3)key.dial=true;
    }
    // Read only the visible ink of the tiles on the spelling wheel.
    if(id==='crucigrama'&&['#7a2a1a','#4a2f5a'].includes(ink)){
     const pixels=g.getImageData(Math.round(p.x)-12,Math.round(p.y)-12,25,25).data;
     const rgb=[1,3,5].map(i=>parseInt(ink.slice(i,i+2),16));
     for(let i=0;i<pixels.length;i+=4)
      if(Math.abs(pixels[i]-rgb[0])+Math.abs(pixels[i+1]-rgb[1])+Math.abs(pixels[i+2]-rgb[2])<36){
       key.wheel=true;key.on=ink==='#7a2a1a';break;
      }
    }
    keys.push(key);
   }
  }
  for(const e of document.querySelectorAll('#arcade-controls button,#pal-power'))if(shown(e)){
   const r=e.getBoundingClientRect();controls[e.dataset.dir||e.id]={x:r.left+r.width/2,y:r.top+r.height/2};
  }
  const markers=arcs.filter(recent).map(({color,g,p,side,base,sweep})=>{
   const xy=location(g,p.x,p.y);if(!xy)return;
   const w=Math.abs(side.x-p.x),h=Math.abs(base.y-p.y);
   if(w<1||h<1)return;
   const ink=[1,3,5].map(i=>parseInt(color.slice(i,i+2),16));
   const data=g.getImageData(Math.round(p.x-w-2),Math.round(p.y-h-2),Math.ceil(w*2+5),Math.ceil(h*2+5)).data;
   let found=0;
   for(let i=0;i<data.length;i+=4){
    if(Math.abs(data[i]-ink[0])+Math.abs(data[i+1]-ink[1])+Math.abs(data[i+2]-ink[2])<(color.length>7?130:54))found++;
    if(found>6)return {color,...xy,r:Math.floor(w),sweep};
   }
  }).filter(Boolean);
  const shapes=[];
  if(['vuelo','nieve','pompas'].includes(id))
   for(const {edge,at,foot,mid,g} of sprites.filter(recent)){
    const pos=edge?at:mid,xy=location(g,pos.x,pos.y);
    if(!xy||edge!==(id==='vuelo'))continue;
    const pixels=g.getImageData(Math.round(mid.x)-4,Math.round(mid.y)-4,9,9).data;
    let light=0,dark=255;
    for(let i=0;i<pixels.length;i+=4){
     light=Math.max(light,pixels[i]);dark=Math.min(dark,pixels[i]);
    }
    if(light-dark>=13)shapes.push({...xy,size:(foot.y-at.y)*g.canvas.getBoundingClientRect().height/g.canvas.height});
   }
  let pilot;
  if(figure&&recent(figure)&&id==='selva'){
    const {g,p}=figure,crop=g.getImageData(Math.round(p.x)-6,Math.round(p.y)-6,12,12).data;
    let lo=255,hi=0;
    for(let i=0;i<crop.length;i+=4){lo=Math.min(lo,crop[i]);hi=Math.max(hi,crop[i])}
    if(hi-lo>25)pilot=location(g,p.x,p.y);
  }
  let lever;
  if(id==='adivina'&&window.readHandle){
   // Sample visible pixels of the lever face below the letters, never
   // the underlying animation or whether any particular wheel is spinning.
   const g=letters.find(recent)?.g;
   if(g){
    const b=g.canvas.getBoundingClientRect();
    const x=Math.round(g.canvas.width*(innerWidth*.5-b.x)/b.width);
    const y=Math.round(g.canvas.height*(innerHeight*.89-b.y)/b.height);
    const pixels=g.getImageData(x-66,y-10,132,20).data;
    let blue=0,green=0;
    for(let j=0;j<pixels.length;j+=4){
     const [r,g,b]=[pixels[j],pixels[j+1],pixels[j+2]];
     if(Math.abs(r-38)+Math.abs(g-84)+Math.abs(b-148)<28)blue++;
     if(Math.abs(r-20)+Math.abs(g-130)+Math.abs(b-96)<28)green++;
    }
    lever=blue>70?'brake':green>70?'key':'wait';
   }
  }
  return {ask,progress,pilot,lever,shapes,icons,keys,markers,controls,heard:window.heard,frames,drawings,candidates:painted.filter(recent).length};
 };
}
