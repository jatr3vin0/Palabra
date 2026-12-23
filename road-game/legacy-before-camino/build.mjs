import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
const base = new URL('./', import.meta.url);
mkdirSync(new URL('dist', base), { recursive: true });
for (const name of readdirSync(new URL('src', base))) {
  if (!name.endsWith('.ts')) continue;
  const source = readFileSync(new URL('src/' + name, base), 'utf8');
  writeFileSync(new URL('dist/' + name.replace(/\.ts$/, '.js'), base), stripTypeScriptTypes(source));
}
await import('./campaign.mjs');
const { STRINGS } = await import('./dist/strings.js');
if (process.argv.includes('--check-strings')) await import('./check-strings.mjs');
else writeFileSync(new URL('STRINGS.json', base), JSON.stringify(STRINGS, null, 2) + '\n');

const words = JSON.parse(readFileSync(new URL('data/words-1000.json', base), 'utf8'));
const byTier = Array.from({ length: 10 }, (_, i) => words.filter(word => word.tier === i + 1).sort((a, b) => a.rank - b.rank));
const decks = Array.from({ length: 40 }, (_, stretch) =>
  byTier[Math.floor(stretch / 4)].filter((_, index) => index % 4 === stretch % 4)
    .map(({ rank, es, en, emoji }) => ({ id: String(rank), es, en, emoji })));
writeFileSync(new URL('dist/practice-fixture.js', base), 'export const decks = ' + JSON.stringify(decks) + ';\n');

// Single-file edition for phone testing, without a module server.
const modules=['level','physics','art','journey-copy','campaign','aventura'];
const body=modules.map(name=>readFileSync(new URL('dist/'+name+'.js',base),'utf8')
 .replace(/^import .*$/gm,'').replace(/^export /gm,'')).join('\n');
writeFileSync(new URL('dist/plain.html',base),readFileSync(new URL('aventura.html',base),'utf8')
 .replace('<script type="module" src="./dist/aventura.js"></script>',()=>'<script type="module">\n'+body+'\n</script>'));
import {withPilgrim} from './campaign-player.mjs';
writeFileSync(new URL('Palabra-Aventura.html',base),withPilgrim(readFileSync(new URL('dist/plain.html',base),'utf8')));
