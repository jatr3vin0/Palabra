// node scripts/inspect/size-sheet.cjs folder [comparison-folder]
// A portable, zoomable contact sheet, plus a JPEG and detailed review strips.
const {chromium}=require("playwright"),fs=require("node:fs");
const [,,dir,other]=process.argv;
const games=JSON.parse(fs.readFileSync(dir+"/games.json"));
const photo=(folder,id,l)=>"data:image/jpeg;base64,"+fs.readFileSync(folder+"/"+id+"-"+l+".jpg").toString("base64");
const body=games.map(id=>`<section><strong>${id}</strong><div>${[1,5,10].map(l=>`<button title="${id} · ${l}"><span>${l}</span><img loading="lazy" alt="${id} · ${l}" src="${photo(dir,id,l)}" ${other?'data-other="'+photo(other,id,l)+'"':''}></button>`).join('')}</div></section>`).join('');
const html=`<!doctype html><meta charset=utf-8><meta name="viewport" content="width=device-width, initial-scale=1"><title>Palabra · 55 × 3</title>
<style>*{box-sizing:border-box}body{margin:0;background:#071426;color:#f6e6b4;font:700 15px system-ui}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,410px),1fr));gap:12px;padding:12px}
section{background:#11263e;padding:6px;border-radius:10px}strong{display:block;margin:0 0 6px 4px;text-transform:capitalize}
section div{display:flex;gap:2px}button{position:relative;background:none;color:#fff;border:0;padding:0;cursor:zoom-in;width:33.33%}img{display:block;width:100%;aspect-ratio:393/750;border-radius:6px}span{display:block;padding:2px 5px 5px;color:#ace3ed;font:bold 14px system-ui}
dialog{border:none;background:#081426;color:white;padding:8px;border-radius:12px;cursor:zoom-out}dialog::backdrop{background:#000c}dialog img{width:auto;max-height:75vh;max-width:88vw;margin:auto;object-fit:contain}
header{position:sticky;top:0;z-index:3;background:#10253f;padding:10px}header button,dialog button{min-height:44px;width:auto;cursor:pointer;font:bold 16px system-ui;color:#77e8e0;margin-left:20px}</style>
<header>Palabra · 55 × 3 ${other?'<button id="switcher">After · See before</button>':''}</header><main>${body}</main><dialog></dialog>
<script>
const zoom=document.querySelector('dialog'),swap=document.getElementById('switcher');
function change(image) {
 const temp=image.src;image.src=image.dataset.other;image.dataset.other=temp;
}
const label=before=>before?'Before · See after':'After · See before';
let alt=false;
if(swap)swap.onclick=()=>{
 for(const image of document.querySelectorAll('main img'))change(image);
 alt=!alt;swap.textContent=label(alt);
};
for(const button of document.querySelectorAll('main button'))button.onclick=()=>{
 const image=button.querySelector('img').cloneNode();
 image.loading='eager';zoom.textContent=button.title;
 if(swap){
  let before=alt;
  const toggle=document.createElement('button');toggle.textContent=label(before);
  toggle.onclick=e=>{e.stopPropagation();change(image);before=!before;toggle.textContent=label(before)};
  zoom.append(toggle);
 }
 zoom.append(image);zoom.showModal();
};
zoom.onclick=()=>zoom.close();
</script>`;
fs.writeFileSync(dir+"/levels.html",html);
(async()=>{const b=await chromium.launch();try{
 const p=await b.newPage({viewport:{width:2520,height:840}});
 await p.goto("file://"+require("path").resolve(dir+"/levels.html"));
 await p.evaluate(()=>Promise.all(Array.from(document.images,i=>{i.loading="eager";return i.decode()})));
 await p.addStyleTag({content:"#switcher{display:none}"});
 await p.screenshot({fullPage:true,type:"jpeg",quality:92,path:dir+"/levels.jpg"});
 await p.setViewportSize({width:1380,height:600});
 await p.addStyleTag({content:"header{display:none}"});
 for(let k=0;k<games.length;k+=12){
   await p.evaluate(k=>[...document.querySelectorAll("section")].forEach((s,i)=>s.hidden=i<k||i>=k+12),k);
   await p.screenshot({fullPage:true,type:"jpeg",quality:87,path:dir+"/sheet"+k+".jpg"});
 }
}finally{await b.close()}})();
