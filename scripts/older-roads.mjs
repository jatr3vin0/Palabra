// The roads come from another branch (scripts/build-paths.sh). An iPhone before iOS 16.4 does not know (?<=…) and (?<!…): one of them alone and no road opens there (30 Dec 2026).
//   node scripts/older-roads.mjs <road.gen.mjs>     says the same in the old way; a new one it does not know stops the build of the roads.
import fs from "node:fs";
const f = process.argv[2]; let t = fs.readFileSync(f, "utf8");
const same = [
  ["tip.split(/(?<=[.!?])\\s/)[0]", "tip.replace(/([.!?])\\s/,'$1\\0').split('\\0')[0]"],
  ["replace(/ (?=[%/])|(?<=\\/) /g,'')", "replace(/ (?=[%/])/g,'').replace(/\\/ /g,'/')"],
  ["String(data).split(/(?<=[.!])\\s+/)", "String(data).replace(/([.!])\\s+/g,'$1\\0').split('\\0')"],
  ["new RegExp('(?<!\\\\p{L})(?:'+k+')(?!\\\\p{L})','giu'),v+' '", "new RegExp('(^|[^\\\\p{L}])(?:'+k+')(?!\\\\p{L})','giu'),'$1'+v+' '"],
];
for (const [a, b] of same) t = t.split(a).join(b);
// Road 39: the island in the river is painted by the road itself, between the pieces of the ground: what still waits goes first (src/quest/roadart.ts, flushMarks), and its sand gets the evening light like all the ground.
const island = [
  ["c.save();shore(.34,.2);c.fillStyle='#6d4a2c';c.fill();shore(.34,0);c.fillStyle='#d9b878';c.fill();shore(.06,0);c.clip()", "painter .flush();c.save();shore(.34,.2);c.fillStyle='#312321';c.fill();shore(.34,0);c.fillStyle='#625759';c.fill();shore(.06,0);c.clip()"],
  ["if(first+q>-6)band(-3.4,3.4,first+q,1,'#77a861')\n    c.restore()", "if(first+q>-6)band(-3.4,3.4,first+q,1,'#77a861')\n    painter .flush();c.restore()"],
];
for (const [a, b] of island) { if (!t.includes(a) && !t.includes(b)) { console.error("older-roads: the island of road 39 has changed, look at it again:\n" + a); process.exit(1); } t = t.split(a).join(b); }
// Roads 12 and 18 run between two walls. A wall is painted straight on a glass of its own and laid down once, leaning (src/quest/roadart.ts, `wall`): so what stands behind it comes first, then the whole wall, then what is on the road.
const walls = [
  ["  if(painted&&painter .walled(s.level)&&i-z>-6)list.push({d:Math.max(0,i-z+1.5),paint:()=>painter .wall(c,s.level,side,i,z,project)})\n", ""],
  [" const list                            =[];\n function place(", " const list                            =[],walls=painted&&painter .walled(s.level);\n if(walls)list.push({d:900,paint:()=>{for(const side of [-1,1])painter .wall(c,s.level,side,z,project)}})\n function place("],
  ["  list.push({d,paint:()=>at(p.x,p.y,p.l*k/100,fn)})", "  list.push({d:walls&&Math.abs(x)>4.3?d+1000:d,paint:()=>at(p.x,p.y,p.l*k/100,fn)})"],
];
for (const [a, b] of walls) { const done = b ? t.includes(b) : !t.includes(".wall(c,s.level,side,i,z,project)"); if (done) continue; if (t.split(a).length !== 2) { console.error("older-roads: the walls of roads 12 and 18 have changed, look at them again:\n" + a); process.exit(1); } t = t.replace(a, () => b); }
// Road 33: three giant blue ropes lay under the first bridge for no reason, half of them behind the buttons; and the watchman on the upper bridge lost his head at the upper edge as soon as the player stood lower, phone sideways (W3-O1): he goes out softly before the edge reaches him.
const cliff = [
  [" if(s.paired&&s.abyss&&!s.n&&painter){\n  if(X(18)<W+size&&X(24)>-size){\n   for(let j=0;j<3;j++){\n    c.save();c.translate(X(18+j*.14),Y(2.31-j*.44));c.rotate(Math.PI/2)\n    painter.prop(c,'art:r-ropeblue',size*1.52,size*6,t);c.restore()\n   }\n  }\n", " if(s.paired&&s.abyss&&!s.n&&painter){\n"],
  ["c.save();c.translate(X(24.5),Y(6));c.scale(-1,1)\n   painter.prop(c,'cast:vigilante'", "c.save();c.translate(X(24.5),Y(6));c.scale(-1,1);c.globalAlpha=clamp((Y(6)-size*2.62)/(size*.5),0,1)\n   painter.prop(c,'cast:vigilante'"],
];
for (const [a, b] of cliff) { if (t.includes(a)) t = t.replace(a, () => b); else if (!t.includes(b)) { console.error("older-roads: the first bridge of road 33 has changed, look at it again:\n" + a); process.exit(1); } }
// The roads are built from path-doors. Keep their landing points and the
// lesson order. Use the existing three-lane coin flight between signs at
// the same stop, between gate choices, and after a missed landing.
const space = (from, to) => {
  if (t.includes(to)) return;
  if (t.split(from).length !== 2) throw Error("Road pacing source changed: " + from);
  t = t.replace(from, () => to);
};
space("const steps=Math.min(5,gates.length)", "const steps=Math.max(1,Math.min(5,gates.length))");
space("let gate=gates[0],turn=0,chain=0", "let gate=gates[0]??{options:[]},turn=0,chain=0");
space("const two=()=>gate.options.length===2", "const two=()=>s.phase!=='coins'&&gate.options.length===2");
space("s.speed=Math.max(1,s.speed);go('learn');call()", "s.speed=Math.max(1,s.speed);if(setup.spaced)cruise(16);else{go('learn');call()}");
space(" const call=()=>{\n  const gap=!s.calls", ` // A separate phase keeps replay, resume and steering from revealing
 // the next answer early. This clock only ticks when the player can steer.
 let until=0,caught=0,totalCoins=0
 function cruise(seconds){
  go('coins');s.speed=1;s.touched=false;until=s.t+seconds;caught=0
  bonus.length=0
  let lane=zig
  for(let at=1.5;at<seconds-.3;at+=.8+rnd()*.45){
   bonus.push({lane,at:s.t+at})
   lane=lane===0?(rnd()<.5?-1:1):0
  }
  totalCoins=bonus.length
 }
 const call=()=>{
  if(s.phase==='coins'||setup.free||s.phase==='enter'&&setup.lead>0)return
  const gap=!s.calls`);
space("if(s.phase==='enter'){s.speed=2.6", `if(s.phase==='coins'){
   if(bonus.length&&s.t>=bonus[0].at){
    const coin=bonus.shift()
    if(Math.abs(s.x-coin.lane)<.55){
     if(++caught%4===0)main.coins++
     setup.sfx('tick')
    }
   }
   if(s.t>=until){
    if(setup.free){go('over');finish();return}
    s.lane=0;s.touched=false;axisBefore=0
    go('learn');call()
   }
   return
  }
  if(s.phase==='enter'&&setup.lead>0){
   if(age>=.8)cruise(setup.lead)
   return
  }
  if(s.phase==='enter'){s.speed=2.6`);
space("if(delayed)for(const o of bonus)", "if(delayed||s.phase==='coins')for(const o of bonus)");
space("  }else{\n   // what to listen for", `  }else if(s.phase==='coins'){
   const y=width>height?299:258
   c.save();c.textAlign='center';c.font='900 46px system-ui'
   c.fillStyle='#070a2ccc';round(W/2-124,y-46,248,92,46);c.fill()
   c.fillStyle=warm;c.fillText('✦ '+caught+' / '+totalCoins,W/2,y+16);c.restore()
  }else if(!setup.free&&!(s.phase==='enter'&&setup.lead>0)){
   // what to listen for`);
space("function enterFlight(gates             ,finale        ){\n  if(!gates.length)return false", `function enterFlight(gates             ,finale        ,free=false){
  if(!gates.length&&!free)return false`);
space("const first=!!host.firstGate?.()", "const first=!free&&!!host.firstGate?.()");
space("gateway=portal(s,gates,{id:course.id,first,swift:light,finale,wait:cooldown", `gateway=portal(s,gates,{id:course.id,first,swift:light,finale,free,spaced:rhythm,lead:rhythm&&playTime<16?16-playTime:0,wait:cooldown`);
space("playTime=0\n    if(finale&&!s.lives)", "playTime=free?16:0\n    if(finale&&!s.lives)");
// Use the next stretch of the actual road when there is enough of it
// left. Decide once, after feedback, so an estimate cannot pull a child
// into a flight mid-jump. Counting stops with the simulation.
space("let playTime=0,turnWords", "let followRoad=false,playTime=0,turnWords");
space("if(!turnWords.length)playTime=0", `playTime=0
   followRoad=ahead()>18*(turns.length+1)`);
space("const ready=rhythm&&!extra", "const ready=rhythm&&!turnWords.length&&!extra");
space("if(light&&!finalFlight&&!extra&&!gateway&&s.awarded===tasks.length&&!s.done)recallFlight()", "if(light&&!finalFlight&&!extra&&!gateway&&!fork&&!turnWords.length&&s.awarded===tasks.length&&!s.done)recallFlight()");
space("if(rhythm&&!extra&&flash>=.6)", "if(rhythm&&!extra&&!hold&&!arriving&&flash>=.6)");
// Leave room for a jump or ferry to land before the next prompt.
// A fast arrival can leave more than one group due at the exit.
space("return far>22?far:base", "return Math.max(16.5,Math.min(base,18,far/2))");
space("playTime>=19.25&&ahead()<14", "playTime>=16.5&&ahead()<14");
space("function recallFlight(){\n  finalFlight=true", `function recallFlight(){
  if(rhythm&&turns.length>1){
   enterFlight(host.recall (turns.shift(),false),false)
   return
  }
  finalFlight=true`);
space("if(rhythm&&!extra&&turnWords.length&&!fork&&!gateway&&!s.done)ask(turnWords.shift() )", `if(rhythm&&!extra&&turnWords.length&&!fork&&!gateway&&!s.done){
   if(playTime<16&&(!followRoad||s.awarded===tasks.length))enterFlight([],false,true)
   else if(playTime>=16&&(s.awarded===tasks.length||!s.delay&&(side?landed():!s.y||playTime>=19.15)))ask(turnWords.shift())
  }`);
const left = [...t.matchAll(/.{0,60}\(\?<[=!].{0,40}/g)].map((m) => m[0]); if (left.length) { console.error("older-roads: an iPhone before iOS 16.4 cannot read this:\n" + left.join("\n")); process.exit(1); }
fs.writeFileSync(f, t);
