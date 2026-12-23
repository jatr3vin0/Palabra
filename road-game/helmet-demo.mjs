import {readFileSync,writeFileSync} from 'node:fs';
const read=f=>readFileSync(f,'utf8');
let html=read('dist/plain.html');
function patch(a,b){
 if(!html.match(typeof a==='string'?{[Symbol.match]:s=>s.includes(a)}:a))throw Error(String(a));
 html=html.replace(a,()=>b)
}
patch("heroArt(ctx,hero,0,0,time,'boy');","costume('side',!!hero.floor,Math.abs(hero.vx)>5,hero.facing);");
patch(/rect\(x-21,y-52,[\s\S]*?'#eba457'\);/,"ctx.save();ctx.translate(x,y);ctx.scale(1.45,1.45);costume('rear',!air,!stun,1);ctx.restore();");
patch('stretch=Number(routes.value);slot=mode===\'intro\'&&stretch===-1?sampleStart:0;', "bonus=false;stretch=trial?17:-1;slot=trial?0:14;");
patch("active=true;mode='play';","if(trial&&mode!=='pause')enterBonus();active=true;mode='play';");
patch('function advanceWord(){', "function advanceWord(){overlay('win','¡Muy bien!', '🪙 '+coins,'Otra vez');return;");
patch('routes.hidden=state!==\'intro\';','routes.hidden=true;');
const embedded=Object.fromEntries(Object.entries({sideBoy:3536,rearBoy:3535,frontBoy:3551,sideHat:3557,rearHat:3558,frontHat:3559}).map(([key,n])=>[key,readFileSync("helmet-assets/"+n+".webp").toString("base64")]));
patch('window.onresize=resize;','const embeddedSheets='+JSON.stringify(embedded)+';'+read('pilgrim.js')+'\n'+read('helmet-runtime.js')+'\nwindow.onresize=resize;');
patch("resize();setup();overlay('intro',ui.title,ui.intro,ui.play);","resize();setup();introTrial();");
patch("el('menu').onclick=()=>{bonus=false;overlay('intro',ui.title,ui.intro,ui.play);};","el('menu').onclick=()=>{bonus=false;introTrial()};");
patch("+(slot+1)+'/'+total()", "+'  🦁'");
patch("if(bonus){drawBonus();return;}", "if(bonus){el('score').textContent='🪙 '+coins+'  •  '+progress+'/5';drawBonus();return;}");
patch('<section id="cover">',read('helmet-controls.html')+'<section id="cover">');
patch('<select id="routes">',read("helmet-panel.html")+'<select id="routes">');
writeFileSync('Cascos.html',html);
