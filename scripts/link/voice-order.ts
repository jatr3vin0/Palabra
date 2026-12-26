// @ts-nocheck: a small tool run by bun, not a part of the app
// Which voice line is needed first (1 = the first road): the link sends its voice packs in this order. Writes ranks.json to $WORK.
const R=import.meta.dir+"/../../src/quest/";
const { ALL_WORDS, sentenceOf } = await import(R+"words"); const { STATIONS } = await import(R+"stations"); const { questLines } = await import(R+"corpus"); const { T } = await import(R+"spoken"); const { GAMES } = await import(R+"games"); const { ZONES } = await import(R+"hub");
const app=(await import(R+"data/app-lines.json")).default, ui=(await import(R+"data/ui-lines.json")).default, strings=JSON.parse(await Bun.file(process.env.PATHS+"/road-game/camino/STRINGS.json").text());
const rank:Record<string,number>={}; const set=(t:string,r:number)=>{ if(!(t in rank)||rank[t]>r) rank[t]=r };
for(const t of [...Object.values(T) as string[],...app,...ui]) set(t,0); for(const g of GAMES as any[]){set(g.name.es,0);set(g.howto.es,0)} for(const z of ZONES as any[]) set(z.say,0);
for(const s of STATIONS as any[]) set(s.es,0);
for(const w of ALL_WORDS as any[]){ const st=Math.max(1,w.st||60); set(w.es,st); const x=sentenceOf(w.id); if(x) set(x.es,st) }
for(const l of (await Bun.file(import.meta.dir+"/coach-lines.tsv").text()).split("\n")){const [t,o]=l.split("\t"); if(!o) continue; const m=/^(chapter|place|path|challenge|bonus) (\d+)/.exec(o); set(t,m?+m[2]:0)}
for(const t of strings) if(!(t in rank)) set(t,30);
for(const t of questLines()) if(!(t in rank)) set(t,/^¡Muy bien! Ganaste \d/.test(t)?1:70); // the first win comes in the first minutes
await Bun.write(process.env.WORK+"/ranks.json",JSON.stringify(rank));
const c:Record<number,number>={}; for(const r of Object.values(rank)) c[r]=(c[r]||0)+1; console.log(JSON.stringify(c));
