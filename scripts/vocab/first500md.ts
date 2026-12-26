// @ts-nocheck: a small tool run by bun, not a part of the app
/** Writes docs/FIRST-500.md from the engine's own data (never by hand, so it can not lie): bun scripts/vocab/first500md.ts */
const mem = new Map<string, string>(); Object.assign(globalThis, { localStorage: { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) } });
const { ALL_WORDS } = await import("../../src/quest/words"), { STATIONS } = await import("../../src/quest/stations"), { roadPlan, howWords, HOW } = await import("../../src/quest/lesson"), { stationGames } = await import("../../src/quest/kits"), { GAME_BY_ID } = await import("../../src/quest/games");
const { clips } = (await import("../../public/voice-clips/manifest.json")).default as unknown as { clips: Record<string, Record<string, string>> }, heard = new Set(Object.values(clips).flatMap((c) => Object.keys(c)));
const { writeFileSync } = await import("node:fs");
const WHY: Record<number, string> = {
  1: "His thumbs first: right, left, jump, run. Then what every game asks of him: touch, listen, look, yes, no. Only after that the things he sees on the first road, hello and goodbye.",
  2: "The next four movements (duck, spin, up, down), the praise he will hear all the time (muy bien), and what he is given here: coins, belt, breastplate. Then bread, tree, sheep, bridge: things a picture says at once.",
  3: "The hands: open, take, push, choose, look for; the heart and the life he can lose; go in (so \"entra en la casa\" is clear). The sword, the key and the load are named on this road, when he gets them.",
  4: "Longer orders (wait, move, cross, keep going, break, catch) and the first warning: cuidado. The shield is named here. Thank you, good night, bed, plate, dog, moon.",
  5: "The orders of the action games (step on, hit, collect, carry), up and down, fast and slow. The road adds the tools it uses: map, lamp, bandage, drum.",
  6: "Fly, let go, join, greet; here; big and small. Father, sorry, day and morning come from the road.",
  7: "Walk, pull, dig, aim, shoot, dodge, come: now every order of the 55 games is known. Shoes and prize. Mom, dad, sister and the baby.",
  8: "I, you, he, she, I want: his first own sentences. In and out, game and winning. Then the body and eat, drink, sleep: what a small child says first.",
  9: "Numbers one to ten (points, lives and coins are spoken from here on) and the helmet. Clothes, farm animals, happy and sad, grandparents.",
  10: "What the games say all the time: again, ready, forward, back, word, letter, number. Then the table: cup, glass, spoon, soup, rice, juice; and open, close, play, read.",
  11: "The numbers to sixteen and the days of the week the road uses. Food of a Mexican market, opposites (new and old, full and empty, tall and short), the first verbs as one looks them up.",
  12: "To twenty, the weather, the house from the kitchen to the roof, the street with its cars, who does what (teacher, farmer, king, soldier).",
  13: "Where things are: near, far, on, under, between. The rest of the body, and the forty verbs that carry nearly every sentence.",
};
const say = (w: { es: string }) => heard.has(w.es) || heard.has(w.es.replace(/^(el|la|los|las) /, "")), out: string[] = [];
let n = 0, noPic = 0, noVoice = 0; const known = new Set<string>();
for (let i = 0; n < 500; i++) {
  const list = ALL_WORDS.filter((w) => w.st === i + 1), road = new Set(roadPlan(i).words), a = n + 1; n += list.length;
  const cell = (w: (typeof list)[number]) => { const p = !!w.emoji, v = say(w); if (!p) noPic++; if (!v) noVoice++; known.add(w.es); return `**${w.es}** ${w.en}${p ? "" : " (in English: no honest picture)"}${v ? "" : " (being recorded)"}`; };
  const first = list.filter((w) => !road.has(w.es)), k = first.findIndex((w) => list.indexOf(w) > list.findIndex((x) => road.has(x.es)) && road.size > 0), lead = k < 0 ? first : first.slice(0, k), more = k < 0 ? [] : first.slice(k);
  out.push(`## Stop ${i + 1}: ${STATIONS[i].es} (words ${a} to ${n})`, "", `*Why these:* ${WHY[i + 1] ?? ""}`, "", `- **First, to play:** ${lead.map(cell).join(" · ")}`, `- **On the road, each one shown when he meets the thing:** ${list.filter((w) => road.has(w.es)).map(cell).join(" · ") || "none"}`);
  if (more.length) out.push(`- **And what every beginner needs:** ${more.map(cell).join(" · ")}`);
  const g = stationGames(STATIONS[i]).map((id: string) => { const h = howWords(id), late = h.filter((w) => !known.has(w.es)).map((w) => w.es); return `${GAME_BY_ID[id]?.name.es} (${HOW[id]})${late.length ? `, shown in its own lesson: ${late.join(", ")}` : ""}`; });
  out.push(`- **The games here and the words that explain them:** ${g.join(" · ")}`, "");
}
writeFileSync("docs/FIRST-500.md", `# THE FIRST 500 WORDS

Written by a machine from the engine's own data: \`bun scripts/vocab/first500md.ts\`. The hand-made order behind it: \`scripts/vocab/build5000/basics.txt\` and \`first500.txt\`.

The rule (owner, 26 Dec): *"those words should be very basic, and also teach a player the basics of the game."* So each stop begins with the words that play the game, then come the things of its road, shown when he meets them, and then what every beginner needs: things one can see and touch first, ideas later.

A new word is never thrown at him: before a road or a game he is shown at most a few new ones (picture, sound, English), he finds them once himself, and only then they are asked.

Words here: ${n} · shown with their English instead of a picture (soy, está, por qué... no picture says them honestly): ${noPic} · waiting for their recording: ${noVoice}

${out.join("\n")}`);
console.log(`docs/FIRST-500.md: ${n} words, without picture ${noPic}, without recording ${noVoice}`);
