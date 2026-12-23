// Standalone progression uses the route number until a host story flag is available.
let tier=0,artReady=false;
const wearsRobe=n=>n<0||n>=13;
const robeActive=()=>artReady&&wearsRobe(mode==='intro'?Number(routes.value):stretch);
const helmetMenu=el('helmet');
function syncOutfitMenu(){
 const n=mode==='intro'?Number(routes.value):stretch;
 helmetMenu.hidden=!artReady||!wearsRobe(n)||!['intro','pause'].includes(mode);
 el('nextStretch').hidden=mode!=='win'||stretch<0||stretch>=campaign.groups.length-1;
}
routes.onchange=syncOutfitMenu;
helmetMenu.onchange=()=>{tier=Number(helmetMenu.value)};
el('nextStretch').onclick=()=>{
 if(mode!=='win'||stretch<0||stretch>=campaign.groups.length-1)return;
 routes.value=String(stretch+1);mode='intro';bonus=false;start();
};
if(typeof Image!=='undefined'){
 loadPilgrim(JSON.parse(el('pilgrimArt').textContent)).then(()=>{
  artReady=true;syncOutfitMenu();
 }).catch(error=>console.warn('Using basic character',error));
}
