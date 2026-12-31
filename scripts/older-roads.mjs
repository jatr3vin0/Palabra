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
const left = [...t.matchAll(/.{0,60}\(\?<[=!].{0,40}/g)].map((m) => m[0]); if (left.length) { console.error("older-roads: an iPhone before iOS 16.4 cannot read this:\n" + left.join("\n")); process.exit(1); }
fs.writeFileSync(f, t);
