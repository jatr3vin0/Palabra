import { random } from './level.js';
                                        

const starts = [0, 6900, 13800, 20700, 27600, 34500, 41400];
const grade = [
  [0,0,0,-30,-53,-25,0,25,0,0],
  [0,0,-26,-53,-32,-61,-40,0,25,0],
  [0,25,0,0,-38,-67,-36,-13,0,0],
  [0,0,-35,-65,-92,-68,-50,-24,0,0],
  [0,-25,-44,-32,0,25,0,0,-25,0],
  [0,0,-32,-50,-18,0,23,0,-24,0],
  [0,-27,-53,-72,-51,-29,0,-25,0,0],
];
const alley = [
  [0,62,0,82,0,0,72,0,62,0],
  [0,84,64,88,0,63,0,73,68,0],
  [0,80,0,61,87,72,0,0,88,0],
  [0,71,85,68,86,0,74,50,0,0],
  [0,0,86,0,75,62,0,82,75,0],
  [0,58,0,75,67,0,86,0,68,0],
  [0,70,85,88,69,0,74,78,0,0],
];
export function makeVillage(seed        )        {
  const pick = random(seed ^ 0x33573a);
  const platforms                     = [];
  const coins                 = [];
  const crates                  = [];
  const hazards                   = [];
  const lamps                 = [];
  for (let chapter = 0; chapter < starts.length; chapter++) {
    const start = starts[chapter];
    lamps.push({ x: start + 108, y: 709 });
    for (let plot = 0; plot < 10; plot++) {
      const x = start + plot * 690;
      const y = 709 + grade[chapter][plot];
      const gap = alley[chapter][plot] && alley[chapter][plot] + Math.floor(pick() * 10);
      const end = x + 690 - gap;
      platforms.push({ x, end, y, section: chapter, extra: false });
      for (let j = 0; j < 5; j++) coins.push({ x: x + 103 + j * 55, y: y - (j % 2 ? 53 : 38), kind: 0, taken: false });
      if (gap) {
        const nextY = 709 + grade[chapter][plot+1];
        for (let j = 0; j < 3; j++) coins.push({ x: end - 37 + (gap + 70) * j / 2, y: y + (nextY - y) * j / 2 - (j === 1 ? 98 : 57), kind: 0, taken: false });
      }
      if (plot === 3 || plot === 7) {
        platforms.push({ x: x + 78, end: x + 219, y: y - 91, section: chapter, extra: true });
        platforms.push({ x: x + 233, end: x + 443, y: y - 175, section: chapter, extra: true });
        const secret = plot === 3 && [1,3,5].includes(chapter);
        crates.push({ x: x + 328, y: y - 175, style: secret ? 2 : 1, broken: false });
        if (secret) coins.push({ x: x + 328, y: y - 251, kind: 1, taken: false });
        else for (let i = 0; i < 4; i++) coins.push({ x: x + 248 + 54 * i, y: y - 214, kind: 0, taken: false });
      } else if (plot === 5 && chapter >= 2 && chapter % 2 === 0) {
        hazards.push({ x: x + 320, y, phase: pick() * 3.8, type: 2, dead: false });
      } else if (plot === 2 && chapter > 0) {
        hazards.push({ x: x + 333, y, phase: pick() * 3.8, type: 0, dead: false });
      } else if (plot !== 0) crates.push({ x: x + 441, y, style: plot % 3 === 0 ? 1 : 0, broken: false });
    }
  }
  return { platforms, coins, crates, hazards, lamps, finish: 47980 };
}
