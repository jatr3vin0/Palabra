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
const left = [...t.matchAll(/.{0,60}\(\?<[=!].{0,40}/g)].map((m) => m[0]); if (left.length) { console.error("older-roads: an iPhone before iOS 16.4 cannot read this:\n" + left.join("\n")); process.exit(1); }
fs.writeFileSync(f, t);
