import {readFileSync} from 'node:fs';
const read=name=>readFileSync(new URL(name,import.meta.url));
export function withPilgrim(html){
 const assets={sideBoy:3536,rearBoy:3535,sideHat:3557,rearHat:3558};
 const embedded=Object.fromEntries(Object.entries(assets).map(([key,n])=>[key,read('helmet-assets/'+n+'.webp').toString('base64')]));
 const replacements=[
 ['</style>',`#cover{place-content:safe center}#cover article{max-width:min(94vw,480px)}
 #helmet{font:inherit;background:#263e53;color:#ffe7ae;border:1px solid #ffe7ae66;border-radius:12px;padding:7px 10px;margin:0 8px 8px 0}
 #nextStretch{display:block;margin:10px auto 0;background:#ffce80;color:#34283b}
 #nextStretch[hidden]{display:none}
 </style>`],
 ['<button id="start">','<select id="helmet" hidden aria-label="Casco opcional"><option value="0">Sin casco</option>'+Array.from({length:8},(_,i)=>'<option value="'+(i+1)+'">Casco '+(i+1)+'</option>').join('')+'</select><button id="start">'],
 ['</article>','<button hidden id="nextStretch">Siguiente tramo →</button></article>'],
 ['window.onresize=resize;',read('pilgrim.js').toString()+'\n'+read('campaign-player.js').toString()+'\nwindow.onresize=resize;'],
 ['<script type="module">','<script type="application/json" id="pilgrimArt">'+JSON.stringify(embedded)+'</script><script type="module">'],
 ["routes.hidden=state!=='intro';","routes.hidden=state!=='intro'; syncOutfitMenu();"],
 ["heroArt(ctx,hero,0,0,time,'boy');", "if(robeActive())costume('side',!!hero.floor,Math.abs(hero.vx)>5,hero.facing);else heroArt(ctx,hero,0,0,time,'boy');"],
 ["rect(x-21,y-52,15,53,", "if(robeActive()){ctx.save();ctx.translate(x,y);ctx.scale(1.45,1.45);costume('rear',!air,!stun,1);ctx.restore()}else{rect(x-21,y-52,15,53,"],
 ["rect(x-26,y-58,52,6,'#eba457');","rect(x-26,y-58,52,6,'#eba457');}"],
 ['  heroArt(ctx,{...hero,facing:',`  if(robeActive()){
    ctx.save();ctx.translate(lane+100,455-rise);
    costume('side',!air,keys.has('left')||keys.has('right'),keys.has('left')?-1:1);ctx.restore();
  }else heroArt(ctx,{...hero,facing:`]
 ];
 for(const [needle,value] of replacements){
  if(!html.includes(needle))throw Error('Missing player hook '+needle);
  html=html.replace(needle,()=>value);
 }
 return html;
}
