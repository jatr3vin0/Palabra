// node scripts/inspect/size-sheet.cjs folder [comparison-folder]
// A portable, zoomable contact sheet, plus a JPEG and detailed review strips.
const {chromium}=require("playwright"),fs=require("node:fs");
const [,,dir,other]=process.argv;
const games=JSON.parse(fs.readFileSync(dir+"/games.json"));
const photo=(folder,id,l)=>"data:image/jpeg;base64,"+fs.readFileSync(folder+"/"+id+"-"+l+".jpg").toString("base64");
const body=games.map(id=>`<section><strong>${id}</strong><div>${[1,5,10].map(l=>`<button title="${id} · ${l}"><img src="${photo(dir,id,l)}" ${other?'data-other="'+photo(other,id,l)+'"':''}><span>${l}</span></button>`).join('')}</div></section>`).join('');
const html=`<!doctype html><meta charset=utf-8><meta name="viewport" content="width=device-width, initial-scale=1"><title>Palabra · 55 × 3</title>
<style>*{box-sizing:border-box}body{margin:0;background:#071426;color:#f6e6b4;font:700 15px system-ui}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,410px),1fr));gap:12px;padding:12px}
section{background:#11263e;padding:6px;border-radius:10px}strong{display:block;margin:0 0 6px 4px;text-transform:capitalize}
section div{display:flex;gap:2px}button{position:relative;background:none;color:#fff;border:0;padding:0;cursor:zoom-in;width:33.33%}img{display:block;width:100%;border-radius:6px}span{position:absolute;right:4px;bottom:4px;padding:2px 5px;border-radius:6px;background:#06233b}
dialog{border:none;background:#081426;color:white;padding:8px;border-radius:12px;cursor:zoom-out}dialog::backdrop{background:#000c}dialog img{width:auto;max-height:83vh;max-width:90vw}
header{position:sticky;top:0;z-index:3;background:#10253f;padding:10px}header button{width:auto;cursor:pointer;font:bold 16px system-ui;color:#77e8e0;margin-left:20px}</style>
<header>Palabra · 55 × 3 ${other?'<button id="switcher">After ⇄ Before</button>':''}</header><main>${body}</main><dialog></dialog>
<script>const zoom=document.querySelector('dialog');document.querySelectorAll('main button').forEach(b=>b.onclick=()=>{zoom.textContent=b.title;zoom.append(b.firstChild.cloneNode());zoom.showModal()});zoom.onclick=()=>zoom.close();
const swap=document.getElementById('switcher');let alt=false;if(swap)swap.onclick=()=>{for(const i of document.querySelectorAll('main img')){const s=i.src;i.src=i.dataset.other;i.dataset.other=s}alt=!alt;swap.textContent=alt?'Before ⇄ After':'After ⇄ Before'};</script>`;
fs.writeFileSync(dir+"/levels.html",html);
(async()=>{const b=await chromium.launch();try{
 const p=await b.newPage({viewport:{width:2520,height:840}});
 await p.goto("file://"+require("path").resolve(dir+"/levels.html"));
 await p.evaluate(()=>Promise.all(Array.from(document.images,i=>i.decode())));
 await p.screenshot({fullPage:true,type:"jpeg",quality:92,path:dir+"/levels.jpg"});
 await p.setViewportSize({width:1380,height:600});
 await p.addStyleTag({content:"header{display:none}"});
 for(let k=0;k<games.length;k+=12){
   await p.evaluate(k=>[...document.querySelectorAll("section")].forEach((s,i)=>s.hidden=i<k||i>=k+12),k);
   await p.screenshot({fullPage:true,type:"jpeg",quality:87,path:dir+"/sheet"+k+".jpg"});
 }
}finally{await b.close()}})();
