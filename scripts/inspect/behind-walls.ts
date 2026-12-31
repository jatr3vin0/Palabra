// WHAT STANDS BEHIND A WALL STANDS WHOLLY BEHIND IT (31 Dec 2026, F-81: the foot of a castle came out under the wall, on the side of the player, on road 12).
//   bun scripts/inspect/behind-walls.ts
import { roadPainter as p } from "../../src/quest/roadart";
let n = 0, roads = 0; const bad: string[] = [];
for (let r = 0; r < 40; r++) { if (!p.walled(r)) continue; roads++;
  for (let i = 0; i < 660; i += 3) for (const side of [-1, 1]) { const e = p.edge(r, i, side); if (!e || e[1] <= 4.3) continue; const wide = +(e[0].replace(/^~[^~]*~/, "").split(":")[2] ?? 0); n++;
    if (!wide) bad.push(`road ${r + 1}: how wide is ${e[0]}?`); else if (e[1] - (wide * e[2]) / 200 < 4.3) bad.push(`road ${r + 1}, step ${i}: ${e[0]} reaches through the wall`); } }
console.log(bad.slice(0, 8).join("\n")); console.log(`behind the walls: ${roads} roads, ${n} things, ${bad.length} faults`); process.exit(bad.length || roads < 2 || n < 100 ? 1 : 0);
