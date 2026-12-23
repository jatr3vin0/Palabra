import { readFileSync, readdirSync } from 'node:fs';
import { STRINGS } from './dist/strings.js';

const lines = JSON.parse(readFileSync(new URL('STRINGS.json',import.meta.url),'utf8'));
const catalogue = new Set(lines);
const failures = [];
if (JSON.stringify(lines) !== JSON.stringify(STRINGS)) failures.push('STRINGS.json does not match the compiled catalogue.');

const { scenes } = await import('./dist/journey-copy.js');
const implementationTexts = new Set([
  ...scenes.map(row=>row[0]),
  'Enter', 'Space', 'Escape', 'px system-ui',
  'limewashed cottages','windy field','clouded mountain','stone halls',
  'This stretch is unavailable in the side view',
  'Only stretch 0 is available in this build','Canvas 2D is unavailable',
  'el escudo', // Demo deck lookup. The engine-supplied spoken word stays out of F5.
]);
const sourceLiteral = /(['"])((?:\\.|(?!\1)[^\\\r\n])*?)\1/g;
const naturalLine = /[áéíóúüñ¿¡]|^\p{L}{2,} +\p{L}{2,}|^\p{Lu}\p{Ll}{2,}$/iu;
const plainWord = /^\p{Lu}\p{Ll}{2,}$/u;
const spanishMark = /[áéíóúüñ¿¡]/iu;
const sentence = /^\p{L}{2,} +\p{L}{2,}/u;
for (const name of readdirSync(new URL('src/',import.meta.url)).filter(name=>name.endsWith('.ts'))) {
  const text = readFileSync(new URL('src/'+name,import.meta.url),'utf8');
  for (const literal of text.matchAll(sourceLiteral)) {
    const value = literal[2];
    if (implementationTexts.has(value) || catalogue.has(value) || !naturalLine.test(value)) continue;
    if (spanishMark.test(value) || sentence.test(value) || plainWord.test(value)) failures.push(name+': '+value);
  }
}
for (const name of ['demo.html','map.html','perspective.html']) {
  const raw = readFileSync(new URL(name,import.meta.url),'utf8').replace(/<!--[\s\S]*?-->/g,'');
  for (const part of raw.matchAll(/>([^<>]+)</g)) {
    const value = part[1].trim().replace(/\s+/g,' ');
    if (/\p{L}/u.test(value) && !catalogue.has(value)) failures.push(name+': '+value);
  }
}
if (failures.length) {
  console.error('Voice catalogue check failed:\n'+[...new Set(failures)].join('\n'));
  process.exitCode = 1;
} else console.log('Voice catalogue covers all registered copy and visible static labels.');
