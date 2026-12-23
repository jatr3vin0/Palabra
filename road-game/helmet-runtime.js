let trial=Number(new URLSearchParams(location.search).get('game')==='forest'),tier=7;
function nextTier(step=1){
 tier=(tier+step+9)%9;
 el('cycle').textContent=el('pick').textContent='Casco '+tier+' ›';
}
nextTier(0);
el('cycle').onclick=el('pick').onclick=()=>nextTier();
function introTrial(){
 overlay('intro',trial?'La carrera':'El león',trial?'Corre entre los leones. Cambia de carril y salta las cajas.':'Encuentra al león y salta las barreras antes de que te alcance.', 'Jugar');
 for(const [i,id] of ['trail','race'].entries())el(id).classList.toggle('selected',i===trial);
}
el('trail').onclick=()=>{trial=0;introTrial()};
el('race').onclick=()=>{trial=1;introTrial()};
el('swap').onclick=()=>{trial=1-trial;mode='intro';start()};
window.addEventListener('keydown',e=>{if(!e.repeat&&e.code==='KeyH')nextTier()});
for(const key of ['sideBoy','rearBoy','sideHat','rearHat']){
 const input=el(key);
 input.onchange=async()=>{
  const file=input.files[0];if(!file)return;
  try{
   await loadSheet(key,await createImageBitmap(file));
   el('status').textContent='✓ '+file.name;
  }catch{el('status').textContent='Revisa el tamaño de la hoja.'}
 }
}

await loadPilgrim(embeddedSheets);
const portrait=el('portrait'),brush=portrait.getContext('2d');
function previewGear(){
 const f=[0,1,3,4,5,6][Math.floor(performance.now()/105)%6];
 brush.setTransform(1,0,0,1,0,0);brush.clearRect(0,0,320,320);brush.setTransform(.89,0,0,.89,17.6,34);
 brush.save();
 if(tier){
  const cy=[65,75,66,63,63,74,67,64][f];
  brush.beginPath();brush.rect(0,cy+27,320,260);brush.moveTo(193,cy);brush.ellipse(160,cy,33,32,0,0,Math.PI*2);brush.clip();
 }
 brush.drawImage(sheets.frontBoy[f],0,0,320,320);brush.restore();
 if(!tier)return;
 const [width,x,y]=fits.front[tier-1],w=width*1.87;
 brush.drawImage(sheets.frontHat[tier-1],160-w*x/320,[65,75,66,63,63,74,67,64][f]-w*y*.87/320+(tier===4||tier===5?5:-1),w,w*.87);
}
setInterval(()=>{if(!el('cover').hidden)previewGear()},100);
previewGear();
