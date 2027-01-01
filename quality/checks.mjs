// THE LIST OF ALL PERMANENT CHECKS. One entry per check; nothing that is not in this list counts as tested, and every test that is worth keeping is in it.
//   id       its name (the names must also stand in quality/expected/checks.json, so that a check that disappears is missed)
//   proves   the RESULT it checks, in one sentence ("a button can be touched", not "the page opens")
//   area     the part of the program that is probably guilty when it is red (AREAS)
//   when     the areas whose change makes it necessary in QUICK (default: its own area). "always" = in every QUICK run
//   mode     quick < full < deep: the first mode in which it always runs
//   uses     what it depends on, for reusing an old result: src (source), program / pictures / sounds (the finished build), assets (recordings and paintings as files), roads (source of the 40 roads)
//   inputs   additional files or directories read through computed names or shell loops
//   cases    how its cases are counted in the output (default: the lines "ok"); the number it must reach stands in quality/expected/checks.json
//   end      what must stand in the output when it came to its end          fails  what counts as a fault, also when it ends with 0
//   people   the test meets the real start page (names, faces); all others go straight into the game (quality/direct.cjs)
//   verify   (text, expected) => what is wrong ("" = nothing)                alone  it measures time: nothing else runs beside it
import { AREAS } from "./areas.mjs";
const LINES = /^.*\S.*$/gm, JSONS = /^\{.*\}$/gm, I = "scripts/inspect", T = "scripts/inspect/test-4b";
const list = [], add = (id, area, proves, cmd, o = {}) => list.push({ id, area, proves, cmd, mode: "full", uses: ["program", "pictures"], limit: 300, when: [area], ...o });
const logic = (id, area, proves, cmd, o = {}) => add(id, area, proves, cmd, { mode: "quick", uses: ["src"], limit: 240, cases: LINES, ...o });
const last = (text, re) => { let r = null; for (const m of text.matchAll(re)) r = m; return r; };

// ---- the system itself, and what must exist --------------------------------------------------------------------------------------
logic("worlds-contract","worlds","Dressed pilots, real recall, guardian directions, independent rewards and playable relief.","bun scripts/inspect/worlds-contract.ts",{cases:/^ok /gm,inputs:["scripts/inspect/worlds-input.ts","src/quest/worlds","src/quest/games"]});
add("worlds-late","worlds","Eight correct answers followed by repeated wrong recalls cost the mission. Retry keeps the mistakes and section.","node scripts/inspect/worlds-browser.cjs",{env:{LATE:"1"},cases:/^ok late loss and retry /gm,limit:380,when:["worlds"],inputs:["scripts/inspect/worlds-browser.cjs"]});
add("worlds-recovery","worlds","A saved mission survives a discarded page and a lost graphics context.","node scripts/inspect/worlds-recovery.cjs",{cases:/^ok /gm,limit:180});
logic("age-storage","tests","Annual reporting reads the correct player's overflow save on a full phone and flags missing or conflicting copies.", "bun scripts/inspect/ages-storage.ts", { inputs: ["scripts/inspect/ages-report.ts"],when:["saving","tests"] });
add("first-retry","teaching","Every game uses one allowance on a word awaiting reintroduction, with no penalty on duplicate taps or extra credit.", "node scripts/inspect/first-retry.cjs", {cases:/^ok /gm,end:/^costs verified$/m,when:["games","teaching","engine"]});
add("return-to-play","engine","Calls, offline rotation, page restoration and loss of focus hold the board until a safe return, including during correction.", "node scripts/inspect/return-to-play.cjs", {cases:/^ok /gm,end:/^return complete$/m,fails:/^BAD.*/gm,limit:1000,when:["games","engine","pages"]});
add("return-roads","roads","All 40 roads pause on interruptions and can continue after rotating.", "node scripts/inspect/return-roads.cjs", {cases:/^ok /gm,end:/^roads returned$/m,fails:/^BAD.*/gm,limit:900,when:["roads","engine"]});
add("boards","games","All 240 boards display unstretched models and can be won. Slow frames keep the Spanish sequence and free play.", "node scripts/inspect/boards.cjs", { cases:/^ok /gm,end:/^boards complete$/m,fails:/^BAD.*/gm,limit:600,when:["games","engine","pictures"],inputs:["scripts/inspect/boards.cjs","scripts/qa/game-contract.cjs","scripts/boards/cast.py"] });
logic("worlds", "worlds", "Every 3D campaign has fifteen different worlds, tactics and opponents. All 270 missions can be won with controls, none by idling.", "bun scripts/inspect/worlds.ts", { cases: /^ok /gm, inputs: ["scripts/inspect/worlds-play.ts","scripts/inspect/worlds-repairs.ts","scripts/inspect/worlds.ts","scripts/inspect/worlds-input.ts","src/quest/worlds"], when: ["worlds","games","teaching"] });
add("worlds-flight","worlds","Flight 12 survives both kinds of correction and a pause, accepts keyboard replay, leaves play time after every answer and saves the win.", "node scripts/inspect/worlds-browser.cjs", { env:{ MISS:"1" }, cases:/^result win /gm,limit:660,when:["worlds"],inputs:["scripts/inspect/worlds-browser.cjs"] });
logic("worlds-tour","worlds","Six moving test scenes, true first-frame turns and separate radio timing.","bun scripts/inspect/worlds-tour.ts",{cases:/^ok /gm,inputs:["scripts/inspect/worlds-tour.ts"]});
add("worlds-phone","worlds","A fresh phone runs six different scenes, opens 42 radios, recovers after hiding and shows a one-screen report without writing a campaign.","node scripts/inspect/worlds-phone.cjs",{people:true,cases:/^ok /gm,limit:500,inputs:["scripts/inspect/worlds-phone.cjs"]});
add("worlds-yoke","worlds","The flight pad steers both ways in one drag, keeps steering during an action, and stops on release.","node scripts/inspect/worlds-yoke.cjs",{cases:/^ok /gm,limit:150,mode:"quick",inputs:["scripts/inspect/worlds-yoke.cjs"]});
add("worlds-people","worlds","An actual new player can enter the campaigns and sees the same profile after a reload. All selectors fit in six sizes.", "node scripts/inspect/worlds-people.cjs",{people:true,cases:/^ok /gm,limit:100,mode:"quick",inputs:["scripts/inspect/worlds-people.cjs"]});
add("worlds-hold","worlds","With steering held down in WebKit, simultaneous touches can answer three spaced questions and resume after a pause.","node scripts/inspect/worlds-browser.cjs",{env:{HOLD:"1",SMOKE:"1",WK:"1",LEVEL:"1"},cases:/^smoke ok /gm,limit:155,inputs:["scripts/inspect/worlds-browser.cjs"]});
add("worlds-views","worlds","All 270 missions render a visible hero and a nonblank world at the start, interception and finale in both orientations.","node scripts/inspect/worlds-views.cjs",{cases:/^ok /gm,uses:["src"],inputs:["scripts/inspect/worlds-input.ts","scripts/inspect/worlds-views.cjs","src/quest/worlds"],limit:900});
logic("inventory", "words", "Every game, level, road, stop, exam, word, spoken line and recording that must exist exists, exactly once", "node quality/run.mjs own inventory", { when: ["always"], uses: ["src", "assets"], cases: /^ok .*?(\d+) of/gm });
logic("registry", "tests", "Every old fault has a permanent check or a line for a person's eyes, and every check it names exists", "node quality/run.mjs own registry", { when: ["always"], cases: /^ok .*?(\d+)/gm });
logic("approved-pictures", "pictures", "Every picture of a word is the very painting somebody has looked at, and the picture sheet shows that painting", "python3 quality/approve.py check pictures", { inputs: ["quality/approved/pictures.tsv"], when: ["always"], uses: ["src", "assets"], cases: /^ok .*?(\d+)/gm, review: true });
logic("picture-prints", "pictures", "Every sheet of word pictures, small signs and road signs is one the game accepts", "python3 scripts/inspect/road-fingerprints.py --check", { when: ["always"], uses: ["src", "assets"], cases: /^ok (\d+) sheets/gm });
logic("approved-words", "words", "Every word, meaning and example sentence is the one somebody has read", "python3 quality/approve.py check words", { inputs: ["quality/approved/words.tsv"], when: ["always"], cases: /^ok .*?(\d+)/gm, review: true });
logic("self-test-runner", "tests", "The runner itself: a test that crashes, hangs, stops halfway, hides its faults or belongs to another build is never green", "node quality/selftest.mjs runner", { when: ["always"], uses: ["src"] , cases: undefined, limit: 120 });
add("self-test-logic", "tests", "Old real faults put into a copy of the source are found by the checks without a browser", "node quality/selftest.mjs logic", { uses: ["src", "assets"], cases: undefined, limit: 3000 });
add("self-test-pages", "tests", "Old real faults put into a copy of the finished program are found by the checks that play it", "node quality/selftest.mjs pages", { cases: undefined, limit: 1500, when: ["tests"] });
add("self-test-w4", "tests", "Worker 4: seven checks that once said \"all right\" to a broken program say so now (clock, second store, players, voice, help, memory, dark page)", `node ${I}/test-4/mislead.cjs`, { env: { PORT4: "{port}" }, cases: /^notices/gm, fails: /^(MISLEADING|UNDONE)\b.*/gm, limit: 1800, when: ["tests"] });

// ---- teaching, words, rewards: no browser -----------------------------------------------------------------------------------------
logic("types", "engine", "The program is free of type faults", "node_modules/.bin/tsc -p . --noEmit", { when: ["always"], cases: "exit" });
logic("words", "words", "5,000 words, each with a meaning, a recording and its own stop; no picture is shared", "bun scripts/check-words.ts", { when: ["always"], uses: ["src", "assets"], cases: /^(\d+) words/gm, end: / 0 problems/ });
logic("word-check", "words", "The 430 faults in words, pictures and sentences that worker 5 found stay repaired", "python3 scripts/vocab/build5000/word_check.py --strict", { when: ["words", "pictures", "voice"], uses: ["src", "assets"], cases: /= (\d+) of 430/g, end: /OPEN 0/ });
logic("sim-engine", "teaching", "Saving, hints, spacing, retries, roads and the return after 7 and 60 days bring the right words back", "bun scripts/sim-engine.ts", { when: ["always"] });
logic("sim-engage", "teaching", "Gifts, chests, streaks and coins are given as often as promised, never twice", "bun scripts/sim-engage.ts", { when: ["always"], cases: undefined, end: /ALL PASSED/ });
logic("sim-journey", "teaching", "Every profile gets playable packs on both sides of the first weekly road change", "bun scripts/sim-scenarios.ts journey 8 7", {
  cases: /^\w+ (?:exponential|power|harsh) 8 /gm,
  verify: (text) => {
    const missing = new Set(["steady", "quick", "slow", "age5", "guess", "fiveMin", "hour", "breaks", "sameGame"]
      .flatMap(player => ["exponential", "power", "harsh"].map(model => player + " " + model)));
    for (const row of text.trim().split("\n")) {
      const [player, model, day, , met, , , , , , , , asked] = row.trim().split(/\s+/);
      if (day !== "8") continue;
      if (!(+met > 0 && +asked > 0) || !missing.delete(player + " " + model)) return "invalid journey: " + row;
    }
    return missing.size ? "missing day 8: " + [...missing].join(", ") : "";
  }
});
logic("sim-srs", "teaching", "Forty questions a day teach many words that last, far more than the old way", "bun scripts/sim-srs.ts", { verify: (t) => { const n = [...t.matchAll(/│ 4 │ 365 │ (\d+) +│ (\d+)/g)].map((m) => +m[2]); return n.length < 2 ? "the table is not complete" : n[0] >= 240 && n[0] > n[1] * 4 ? "" : `after a year ${n[0]} words last (at least 240 expected), the old way ${n[1]}`; } });
logic("decent-letters", "games", "Chance never writes a rude word with the loose letters of the letter games, for every word of the game; no wrong tile gives itself away", "bun scripts/inspect/decent.ts", { cases: /(\d+) sets of wheels/g, end: /, 0 faults$/m, when: ["games", "words"] });
logic("behind-walls", "roads", "What stands behind the wall of a road stands wholly behind it", "bun scripts/inspect/behind-walls.ts", { cases: /(\d+) things/g, end: /, 0 faults$/m, when: ["roads"] });
logic("sim-scenarios", "teaching", "Steady, heavy, weak and casual learners all remember most of what they met", "bun scripts/sim-scenarios.ts", { cases: /^===/gm, verify: (t) => { const g = t.split(/^===/m).slice(1).map((s) => [s.slice(0, 40).trim(), +(last(s, /│ (\d+)%/g)?.[1] ?? NaN) || 0]), first = t.split(/^===/m).slice(1).map((s) => +([...s.matchAll(/│ (\d+)% +│ (\d+)%/g)].pop()?.[1] ?? 0)), low = first.findIndex((x, i) => x < (i === 2 ? 70 : 80)); return low < 0 ? "" : `${g[low]?.[0]}: only ${first[low]} % remembered`; } });
logic("sim-guess", "teaching", "Who only guesses gets no credit; who knows the word gets it", "bun scripts/sim-guess.ts", { verify: (t) => { const v = (n) => t.match(new RegExp(`^${n} exponential ([\\d.]+) ([\\d.]+)`, "m")); const g = v("guess"), e = v("easyOnly"), h = v("honest"); return !g || !e || !h ? "the table is not complete" : +g[1] > 1 || +g[2] > 1 ? `guessing makes ${g[2]} % of the words count as learned` : +e[2] > 0 ? "two easy cards are enough for credit" : +h[2] < 99 ? `an honest child gets only ${h[2]} %` : ""; } });
logic("sim-family", "teaching", "Five members of a family over a year: new words keep coming, and what was learned stays", "bun scripts/sim-family.ts", { limit: 400, verify: (t) => { // firm and new words for each VISIT; the simulated calendar is the same for every version of the game (scripts/sim-family.ts). The limits lie under the lowest of six different years
  for (const [who, firm, met] of [["five", 0.9, 1.08], ["six", 1.6, 1.7], ["eight", 3.8, 3.9], ["teen", 4.2, 4.35], ["adult", 4.5, 4.55]]) { const l = last(t, new RegExp(`^${who} +\\d+ +(\\d+) +(\\d+) +(\\d+) +\\d+ +(\\d+).*\\| (\\d+)$`, "gm")); if (!l) return `${who} is missing`; if (+l[2] !== 41) return `${who} stands at stop ${l[2]}, not 41`; if (+l[3] < met * l[1]) return `${who} met only ${l[3]} words in ${l[1]} visits`; if (+l[4] < firm * l[1]) return `${who}: only ${l[4]} words are firm after ${l[1]} visits`; if (+l[5] > 3) return `${who}: ${l[5]} visits without a new word`; } return ""; } });
logic("after-the-end", "teaching", "After the last stop the big button still leads to something new", "bun scripts/inspect/after-the-end.ts", { cases: undefined });
logic("signs", "roads", "Two signs on a road never mean the same, and none gives the answer away", "bun scripts/inspect/road-signs.cjs", { cases: /(\d+) pairs of signs/g, end: /faults: 0/, uses: ["src", "roads"], when: ["roads", "words"] });
logic("road-bar", "roads", "The bar over the 40 roads shows the asked word, its picture and its meaning rightly", "bun scripts/inspect/road-bar.cjs", { cases: /(\d+) bars looked at/g, end: /faults: 0/, uses: ["src", "roads"], when: ["roads", "words"] });
logic("ghost-cards", "teaching", "No chest gives a card that the album cannot show", "bun scripts/final/ghost-cards.mts", { cases: /(\d+) cards won/g, end: /, 0 that nobody can see/ });
logic("bank", "teaching", "The round before a game holds every word the game will ask", "bun scripts/qa/backpack-bank.cjs", {});
logic("save-heal", "saving", "A damaged or older save is healed without losing words, coins or gear", "bun scripts/inspect/test-4/heal.ts", { when: ["saving", "teaching"] });
logic("lessons-w1", "teaching", "Worker 1: credit only for what was asked, look-alikes apart, 45 orders with their right meaning, all 550 levels can be reached", "bash scripts/inspect/test-1/check-repairs.sh", { limit: 600, mode: "full", uses: ["src", "assets"], end: /SUITE COMPLETE/, when: ["teaching", "words"] });
logic("rewards-w4b", "teaching", "Worker 4B: exams, album, prices, collections and credit follow their rules", `bash ${T}/repair/suite.sh`, { inputs: [T], mode: "full", limit: 600, cases: /(\d+) verified cases/g, end: /catalog \d+ verified/, when: ["teaching"] });
logic("rewards-join", "teaching", "Worker 4B: the same rules hold after joining all the workers", `bun ${T}/repair/integration.mts`, { mode: "full", cases: / verified$/gm, when: ["teaching"] });
logic("direction-sides", "roads", "\"derecha\" stands on the right and \"izquierda\" on the left, on all 40 roads and on every size of board", "bun scripts/inspect/test-3/directions.cjs", { when: ["always"], cases: /(\d+) of 40 roads right/g, end: /, 0 faults/ });
logic("rules-w3", "roads", "Worker 3: directions and signs mean what they show", "bun scripts/inspect/test-3/rules.cjs", { mode: "full", when: ["roads", "words"] });
logic("voice", "voice", "Every spoken line has a checked recording of this very text, with the right strong syllable and its whole ending", "python3 scripts/voice-check.py --strict", { when: ["voice", "words"], uses: ["src", "assets"], cases: /listened to for swallowed ends: (\d+) of/g, end: /, 0 with a missing vowel/, limit: 900 });

// ---- pages ------------------------------------------------------------------------------------------------------------------------
add("first-minutes", "pages", "A new child gets from the title to the first road and game, touching only what it sees and answering only what it heard", `node ${I}/test-4/first-ten.cjs`, { env: { PORT4: "{port}" }, mode: "quick", limit: 480, when: ["pages", "teaching", "games", "engine", "roads"], end: /0 faults, 0 not finished/ });
add("all-pictures", "pictures", "Every one of the pictures is accepted and really painted by the game", `node ${I}/all-pictures.cjs`, { cases: /(\d+) words with a picture/g, end: /missing: 0/ });
add("lesson-cards", "teaching", "Each lesson card shows, says and writes the word, also after a miss", `node ${I}/lesson-cards.cjs`, { cases: /(\d+) pages looked at/g, end: /faults: 0/, when: ["teaching", "pages"], mode: "quick" });
add("way-out", "pages", "On every page and screen size there is a visible, touchable way out", `node ${I}/way-out.cjs`, { cases: /(\d+) pages looked at/g, end: /, (0 FAULTS|all fine)/, limit: 900 });
add("little-lesson", "teaching", "The lesson before a road and a game asks each new word and waits for the right card", "node scripts/qa/little-lesson.cjs", { cases: /asked:/g, limit: 600 });
add("backpack-guards", "teaching", "A word that was missed comes back; a word that was only shown gets no credit; no prompt gives the answer away", "node scripts/qa/backpack-guards.cjs", { when: ["teaching"], limit: 900 });
add("backpack-watch", "teaching", "The word round in real time: a miss is corrected, waits for the right card and is asked again", "node scripts/qa/backpack-watch.cjs", { cases: /^\d+ \S+ \d+ \d+ .* 0$/gm, limit: 900, when: ["teaching"] });
add("result-screen", "pages", "The page after a game shows every practised word, readable and touchable, with the right stars", "node scripts/qa/result-screen.cjs", { cases: /\[\]$/gm, limit: 2700 });
add("keep", "saving", "Whatever destroys the save, it comes back; erased stays erased; a file moves to another phone", `node ${I}/keep.cjs`, { mode: "quick", end: /KEEP: 0 with/ });
add("whole-words", "games", "Jugar opens the next activity and castle words stay whole on phones and tablets", `node ${I}/app-route.cjs && node ${I}/whole-words.cjs`, { mode: "quick", when: ["games", "pages", "worlds"], inputs: ["quality/expected/words.txt", "scripts/inspect/app-route.cjs", "scripts/inspect/whole-words.cjs"], end: /^whole words complete$/m });
add("players", "saving", "Several players on one phone never mix", `node ${I}/players.cjs`, { end: /: 0 bad/ });
add("names", "saving", "A family of six writes its names, finds its own faces at every start, both ways and on every size, and gets everything back after a lost store", `node ${I}/names.cjs`, { people: true, mode: "quick", limit: 900, when: ["saving", "pages"], uses: ["program", "pictures", "sounds"], end: /names: \d+ looked at: 0 bad\n*$/ });
add("slow-show", "pages", "The smith's show follows the clock: also at three pictures a second the way out is there within seconds", `node ${I}/slow-show.cjs`, { limit: 300, when: ["pages"], cases: /^ok +(chromium|webkit): /gm, end: /slow-show: 0 faults/, fails: /^BAD.*/gm });
for (const v of ["p", "l"]) add(`english-help-${v}`, "pages", `Each of the four steps of the English help does something else (under everything, only the words, after a tap, none), and the settings say and explain it, ${v === "p" ? "upright" : "sideways"}`, `node ${I}/english-help.cjs ${v}`, { limit: 300, when: ["pages", "teaching", "voice"], cases: /^ok +[pl] /gm, end: /english-help: 0 faults/, fails: /^FAULT.*/gm });
add("english-help-sizes", "pages", "On twelve phones and tablets the settings page has room for everything", `node ${I}/english-help.cjs sizes`, { limit: 300, when: ["pages"], cases: /^ok +sizes /gm, end: /english-help: 0 faults/, fails: /^FAULT.*/gm });
add("six-full", "saving", "Six players with 5,000 words each on one phone: no answer is lost when the game ends suddenly, nothing mixes, the store stops growing, start and saving stay quick", `node ${I}/six-full.cjs`, { limit: 600, when: ["saving"], cases: /^ok +(chromium|webkit): /gm, end: /six-full: 0 faults/, fails: /^FAULT.*/gm });
add("full-phone", "saving", "A full phone loses nothing", `node ${I}/full-phone.cjs`, {});
add("clock", "saving", "A wrong clock gives no second gift and loses no word", `node ${I}/clock.cjs`, {});
add("helping-hand", "games", "All 55 games help who does nothing", `node ${I}/helping-hand.cjs`, { cases: /(\d+) games, 0 without the help/g, when: ["games", "engine"] });
add("dark-page", "offline", "A file that does not arrive never leaves a dark page", `node ${I}/dark-page.cjs`, {
  cases: /road opens \| left behind: null/g,
  verify(text) {
    const scenarios = {"game file missing once":1, "game file missing twice":2, "style missing once":1, "roads missing once":1, "roads missing three times":3, "nothing missing":0};
    const rows = [...text.matchAll(/^(chromium|webkit) (.+?) \| game there: true \| page loads: \d+ \| requests: (\d+) \| road opens \| left behind: null$/gm)];
    for (const engine of ["chromium","webkit"]) for (const [name,losses] of Object.entries(scenarios)) {
      const matches = rows.filter(([,e,what]) => e === engine && what === name);
      if (matches.length !== 1 || (losses ? +matches[0][3] <= losses : +matches[0][3] !== 0))
        return "Missing recovery evidence for " + engine + " " + name;
    }
  },
});
add("silent-lesson", "teaching", "Without any sound the first lesson still comes to its end", `node ${I}/silent-lesson.cjs`, { limit: 600 });
logic("ahead-complete", "offline", "Everything the next roads and games can ask at any of the 41 stops is fetched while he looks at the map: after two minutes, a day and two weeks", "bun scripts/inspect/ahead-complete.ts", { when: ["offline", "teaching", "words"], cases: /^ok +stop/gm, end: /41 stops, \d+ words asked, 0 faults/ });
for (const k of [0, 14, 30, 39, 40]) add(`no-signal-${k}`, "offline", `Stop ${k + 1} works without signal once it was visited`, `node ${I}/no-signal.cjs ${k}`, { when: ["offline", "pictures"] });
for (const k of [1, 20, 40]) add(`campfire-${k}`, "roads", `Road ${k}: who lost goes on at the last campfire`, `node ${I}/campfire.cjs ${k}`, { end: /FAULTS 0/, when: ["roads", "saving"] });
add("armory-step", "pages", "The armory shows a new child the next step it can really take", `node ${I}/family/armory.cjs {out}`, { cases: /^PASS/gm, alone: true /* 24 of 24 right on a computer of its own, 2 of 8 stopped waiting beside three others that asked for 8 to 11 processors where there are 4 (30 Dec 2026) */ });
add("slow-pictures", "offline", "Slow pictures never become the written word", `node ${I}/family/network.cjs {out}`, { cases: LINES });
add("wire-retry", "games", "Conecta: after a miss the word can be heard again", `node ${I}/family/wire-retry.cjs {out}`, { cases: /"pass":true/g });
add("train-cue", "games", "Frases: two wagons never sound alike", `node ${I}/family/train-cue.cjs {out}`, { cases: /"wrong":0/g });
add("pwa", "offline", "The game can be installed, plays without signal, and a better recording reaches the player", `node ${I}/pwa.cjs {ownsite} 8216`, { end: /PWA: 0 with/, uses: ["program", "pictures", "sounds"], when: ["offline", "voice"], port: 8216 });
add("web-address", "offline", "The finished folder is one that Cloudflare Pages takes: number and size of files, a page for \"not found\", nothing foreign, no key", "node scripts/inspect/web-address.mjs {site}", { cases: /^ok /gm, end: /^web address: 7 looks, 0 faults/m, limit: 60 });
for (const v of ["who", "p", "l", "iphone"]) add(`home-steps-${v}`, "offline", { who: "Every phone gets the steps of its own browser to put Palabra on the home screen: before the game on an iPhone (every day, until he plays from the icon), once on Android, never on a computer", p: "Every step of it lies whole on the glass, upright, the finger on the button, every line with its recording", l: "The same sideways", iphone: "The same in the engine of the iPhone" }[v],
  `node ${I}/home-steps.cjs ${v === "iphone" ? "p" : v}`, { env: v === "iphone" ? { ENGINE: "webkit" } : {}, people: true, limit: 300, when: ["pages", "offline", "voice"], cases: /^ok /gm, end: /^home-steps: 0 faults/m, fails: /^BAD.*/gm });
// "How do I know whether I should go to the arrow or pick one of the three options" (the owner, 30 Dec 2026).
for (const [v, w] of [["p", "upright"], ["l", "sideways"]]) {
  add("one-by-one-" + v, "pages", `At all 41 stops one game is green, the others stay shut until a level of the one before is won, then the road; arrow, button and card say the same (${w})`, `node ${I}/one-by-one.cjs stops ${v}`, { cases: /^ok /gm, end: /^one-by-one stops \w: \d+ looks, 0 faults/m, fails: /^BAD.*/gm, limit: 300, when: ["pages", "engine", "teaching"], mode: v === "p" ? "quick" : "full" });
  add("first-evening-" + v, "teaching", `A new player goes from "Empezar" through the three games of the city onto the first road, with a small lesson before each and what his thumbs do before the road (${w})`, `node ${I}/one-by-one.cjs evening ${v}`, { cases: /^ok /gm, end: /^one-by-one evening \w: \d+ looks, 0 faults/m, fails: /^BAD.*/gm, limit: 300, when: ["pages", "engine", "teaching", "games"] });
}
// The first child of the family had an old iPhone, and the first game stopped (30 Dec 2026). Its engine plays in the container of an old Playwright (quality/old-engine.sh); old-code finds the same in a second without it.
logic("old-code", "pages", "An iPhone since iOS 15.4 can read the finished game: no word, no style that such a phone does not know", "node scripts/inspect/old-code.mjs {site}", { cases: /^ok /gm, end: /^old-code: \d+ looks, 0 faults/m, fails: /^BAD.*/gm, uses: ["program"] });
for (const [k, n] of [["first", "An old iPhone (iOS 15.4) plays from the first page to the end of the first game, and the game is saved"], ["pages", "Every page opens on an old iPhone"], ["games 0/2", "Half of the 55 games is played on an old iPhone"], ["games 1/2", "The other half of the 55 games is played on an old iPhone"], ["roads 0/2", "Half of the 40 roads runs on an old iPhone"], ["roads 1/2", "The other half of the 40 roads runs on an old iPhone"]])
  add("old-phone-" + k.replace(/ (\d)\/2/, (_, i) => "-" + (+i + 1)), k.split(" ")[0].replace("first", "pages"), n, `bash quality/old-engine.sh scripts/inspect/old-phone.cjs ${k}`, { people: k === "first", cases: /^ok /gm, end: /^old-phone \w+: \d+ looks, 0 faults/m, fails: /^BAD.*/gm, blocked: 4, limit: 1200, inputs: ["quality/old-engine.cjs", "quality/old-engine.sh"], when: ["pages", "games", "roads", "engine", "offline"] });
// "It would move one frame at a time" (the owner's son on an iPhone 7, 30 Dec 2026): everything opened and was right, and nothing asked how much work one picture is. B198.
for (const i of [0, 1, 2, 3]) for (const [v, size] of [["p", "375x647"], ["l", "667x375"]]) add(`speed-roads-${i + 1}-${v}`, "roads", `A quarter of the 40 roads asks little enough of an old phone in every picture, at full sharpness and at the lightest (${v === "p" ? "upright" : "sideways"})`, `node ${I}/speed.cjs roads ${i}/4`, { env: { SIZE: size }, cases: /^ok /gm, end: /^speed roads: 10 looked at, 0 faults/m, fails: /^BAD.*/gm, limit: 400, when: ["roads", "engine", "pictures"], mode: i || v === "l" ? "full" : "quick" });
for (const i of [0, 1, 2]) add(`speed-games-${i + 1}`, "games", "A third of the 55 games asks little enough of an old phone in every picture", `node ${I}/speed.cjs games ${i}/3`, { cases: /^ok /gm, end: /^speed games: \d+ looked at, 0 faults/m, fails: /^BAD.*/gm, limit: 400, when: ["games", "engine", "pictures"], mode: i ? "full" : "quick" });
add("speed-pages", "pages", "The map and the pages over it ask little enough of an old phone", `node ${I}/speed.cjs pages`, { cases: /^ok /gm, end: /^speed pages: \d+ looked at, 0 faults/m, fails: /^BAD.*/gm, limit: 300, when: ["pages", "engine", "pictures"] });
for (const [v, size] of [["p", "375x647"], ["l", "667x375"]]) add("speed-seams-" + v, "roads", `The pieces of the painted ground lie close together on the 15 running roads: no hair of grass across the road, no slit in the walls beside it (${v === "p" ? "upright" : "sideways"})`, `node ${I}/speed.cjs seams`, { env: { SIZE: size }, cases: /^ok /gm, end: /^speed seams: 17 looked at, 0 faults/m, fails: /^BAD.*/gm, limit: 500, when: ["roads", "pictures"] });
add("speed-memory", "engine", "Seven roads one after the other: the painted grounds of the last road are let go, the memory does not climb", `node ${I}/speed.cjs memory`, { cases: /^ok /gm, end: /^speed memory: 8 looked at, 0 faults/m, fails: /^BAD.*/gm, limit: 300, when: ["engine", "roads"] });
add("speed-belt", "engine", "A phone that shows too few pictures gets a lighter drawing and is remembered; every other phone keeps full sharpness for ever", `node ${I}/speed.cjs belt`, { cases: /^ok /gm, end: /^speed belt: 9 looked at, 0 faults/m, fails: /^BAD.*/gm, limit: 300, when: ["engine", "roads", "games"], alone: true });
add("old-phone-update", "offline", "The page \"there is a new version\" works on an old iPhone (iOS 15.4): the button, the bar, a broken line, without signal", "bash quality/suites/old-update.sh {ownsite}", { env: { PORT4: "{port}" }, people: true, cases: /^ok /gm, end: /^update-page: \d+ looks, 0 faults/m, fails: /^FAULT.*/gm, blocked: 4, limit: 1200, inputs: ["quality/old-engine.cjs", "quality/old-engine.sh", "scripts/pwa", "scripts/inspect/update-page.cjs", "scripts/inspect/test-4"], when: ["offline"], uses: ["program"] });
for (const [i, n] of ["a new iPhone, icon made before 30 Dec", "a new iPhone", "an old iPhone, icon made before 30 Dec", "a new iPhone on its side", "an old iPhone on its side"].entries()) add(`notch-${i + 1}`, "pages", `Nothing of the game lies under the clock, the camera or the line at the bottom: ${n}`, `node ${I}/notch.cjs ${i + 1}`, { cases: /^ok /gm, end: /^notch: \d+ looks, 0 faults/m, fails: /^BAD.*/gm, limit: 400, when: ["pages", "games", "roads", "engine", "offline"] });
add("new-recording", "offline", "A recording made again reaches a phone that has the old one", `node ${I}/new-recording.cjs {site}`, { cases: /^ok \{/gm, end: /installed: true,\s+updated: true,[\s\S]*after: \[ \d+, \d+, \d+ \]/, when: ["offline", "voice"], port: 8238, uses: ["program","sounds"] });
// A duplicated screenshot cannot replace a screen of the other size.
const screenCoverage = orientation => (text, expected) => {
  const missing = new Set([...expected.fixedScreens, ...expected.games.map(id=>"game-"+id)]
    .map(name=>name+"-"+orientation));
  for (const [,name] of text.matchAll(/^ok +([^ ]+) /gm)) {
    if (!missing.delete(name.replace(":","-"))) return "Unexpected or duplicate screen "+name;
  }
  if (missing.size) return "Missing screens "+[...missing].join(", ");
};
for (const v of ["p", "l"]) add(`screens-${v}`, "pages", `22 pages, all 55 games and 8 roads look as a person approved them, ${v === "p" ? "upright" : "sideways"}; none is empty`, `node quality/screens.cjs check ${v}`, { verify: screenCoverage(v), inputs: ["quality/approved/screens.tsv", "quality/approved/screens", "quality/expected/things.json", "quality/fonts.conf"], cases: /^ok /gm, review: true, limit: 900, when: ["pages", "pictures", "games", "roads", "engine"] });
add("exam-look", "pages", "The exam shows its whole question, both ways and on a small phone", `node ${I}/exam-look.cjs`, { cases: /then: result/g });
for (const [k, n] of [["pages", "Every page"], ["games", "Every one of the 55 games"], ["roads", "Every one of the 40 roads"]])
  add(`memory-${k}`, k, `${n} keeps to its memory while it stands open; the big map once took 14 GB in the iPhone engine`, `node ${I}/page-memory.cjs ${k}`, { cases: /^ok /gm, end: /^memory: \d+ places, 0 faults/m, blocked: 4, limit: 1500, when: [k] });
logic("credits", "pages", "Whoever gave us music, sounds, sentences, words or the voice is named in the settings", "node scripts/inspect/credits.mjs", { cases: /^ok /gm, end: /^credits: \d+, 0 faults/m });
logic("css-pictures", "pictures", "Every painting a style asks for is also found in the private phone link", "node scripts/inspect/css-pictures.mjs", { cases: /^ok /gm, end: /^css pictures: \d+ through cssUrl, 0 faults/m });
logic("endless-animations", "pages", "Whatever moves for ever only moves or fades: nothing is painted anew for every picture", "node scripts/inspect/endless.mjs", { cases: /^ok /gm, end: /^endless animations: \d+, 0 faults/m });
add("slow-tap", "roads", "A short tap on the pad of a road steps aside just as far on a phone that paints nothing for half a second", "node scripts/inspect/slow-tap.cjs", { cases: /^(?:ok|BAD) +\S+ \d+x\d+/gm, when: ["roads", "pages"] });
add("hud-first", "pages", "The row with hearts, notices and goal lies inside the glass from the first picture of the first game, also in the golden hour", "node scripts/inspect/hud-first.cjs", { cases: /^ok +\S+ \d+x\d+/gm, when: ["pages", "games"] });
add("chest-look", "pages", "What a chest shows is what it gives", "node scripts/final/chest-look.cjs", { limit: 500, when: ["pages", "teaching"] });
for (const who of ["new", "good", "struggling", "month"]) add(`backpack-paths-${who}`, "roads", `Before every one of the 40 roads each word is shown, and the road asks no other (${who === "month" ? "a child that comes back after a month" : who === "new" ? "a new child" : who + " learner"})`, `node scripts/qa/backpack-paths.cjs ${who}`, { limit: 900, uses: ["program", "pictures", "roads"], when: ["roads", "teaching"], cases: /"pass":true/g });
for (const v of ["p", "l"]) add(`picture-size-${v}`, "pictures", `In 54 games every picture that is an answer is big enough to see what it shows, ${v === "p" ? "upright" : "sideways"}, on the first and the last level`, `node ${I}/picture-size.cjs`, { env: { VIEW: v, LEVELS: "1,10" }, limit: 900, when: ["pictures", "games"], cases: /^ok .* points, /gm, end: /^picture sizes: \d+ games, 0 faults, 0 errors/m });
add("free-miss", "games", "The first miss on a quite new word is free, every other costs a heart, also in a backpack; and the game contract knows it", `node ${I}/free-miss.cjs`, { limit: 300, when: ["games", "engine", "teaching"], cases: /^ok /gm, end: /^free miss: \d+ games, 0 faults/m });
for (const v of ["p", "l"]) {
  add(`no-giveaway-${v}`, "games", "No game shows the answer beside the question", `node ${I}/no-giveaway.cjs`, { env: { VIEW: v }, limit: 2400, when: ["games", "engine"], cases: LINES });
  add(`sides-${v}`, "games", "Whoever hears \"derecha\" and steers to the right is right: the arrows are painted on their own side in every game", `node ${I}/sides.cjs`, { env: { VIEW: v }, limit: 2400, when: ["games", "engine"], cases: /^(?:ok|WRONG|NOTHING SEEN) /gm, end: /^0 of \d+ games wrong/m });
  add(`sides-many-${v}`, "games", "The same in EVERY question of whole games, three levels of each: some games were wrong only on every third board", `node ${I}/sides-many.cjs`, { env: { VIEW: v }, limit: 2400, when: ["games", "engine"], cases: /^(?:ok|WRONG|NOTHING SEEN) /gm, end: /^0 of \d+ games wrong/m });
  add(`sides-many-up-${v}`, "games", "\"arriba\" and \"sube\" are never below, \"abajo\" and \"baja\" never above the pictures of their column, in every question of whole games", `node ${I}/sides-many.cjs`, { env: { VIEW: v, WAY: "up" }, limit: 2400, when: ["games", "engine"], cases: /^(?:ok|WRONG|NOTHING SEEN) /gm, end: /^0 of \d+ games wrong/m });
  add(`sides-many-all-${v}`, "games", "A question made of four directions and one other word can be won in every game, and left and right are still right", `node ${I}/sides-many.cjs`, { env: { VIEW: v, WAY: "all", LEVELS: "7" }, limit: 1500, when: ["games", "engine"], cases: /^(?:ok|WRONG|NOTHING SEEN) /gm, end: /^0 of \d+ games wrong/m });
  add(`sides-up-${v}`, "games", "\"sube\" stands above and \"baja\" below in the four games that stack their answers", `node ${I}/sides.cjs capsulas modulo selva barriles`, { env: { VIEW: v, WAY: "up" }, limit: 600, when: ["games", "engine"], cases: /^(?:ok|WRONG) /gm, end: /^0 of 4 games wrong/m });
  add(`numbers-${v}`, "games", "No other digit stands on or beside the card of a number word", `node ${I}/numbers-alone.cjs`, { env: { VIEW: v }, limit: 2400, when: ["games", "engine"], cases: /^(?:ok|WRONG|NOTHING SEEN|ONE PLATE) /gm, end: /^0 of \d+ games wrong/m });
  add(`plates-long-${v}`, "games", "The longest meanings that cannot be divided stay whole and readable in all 55 games", `node ${I}/plates-clear.cjs`, { env: { VIEW: v, LEVELS: "2,6,10", WORDS: "longest" }, limit: 1500, when: ["games", "engine"], cases: LINES });
  add(`plates-${v}`, "games", "Written answers in all 55 games: none covers another, none is cut", `node ${I}/plates-clear.cjs`, { env: { VIEW: v, LEVELS: "1,2,3,4,5,6,7,8,9,10" }, limit: 1500, when: ["games", "engine"], cases: LINES });
}
add("turn-black", "engine", "Turning the phone never leaves a black board", `node ${I}/turn-black.cjs {games}`, { limit: 1500, when: ["engine"], cases: LINES });
add("help-fits", "pages", "The \"?\" page of all 55 games fits six phones: every button on the glass, none over another", `node ${I}/help-fits.cjs`, { limit: 1200, when: ["pages", "words"], cases: LINES });
add("hud-full", "engine", "With full armor and many coins no part of the row covers another", `node ${I}/hud-full.cjs`, { limit: 1500, when: ["engine", "pages"], cases: /^(\d+) rows/gm });
add("blanked", "words", "What cannot be heard is not written, and nothing that is needed is wiped", `node ${I}/blanked.cjs`, { limit: 1700, when: ["words", "engine"], cases: LINES });
for (const level of [1, 10]) add(`many-mistakes-${level}`, "games", `Level ${level} of every game comes to an end for a child in full armor who guesses, and stays about as long as it was announced`, `node ${I}/many-mistakes.cjs`, { env: { LEVEL: String(level) }, limit: 1500, when: ["games", "engine"], cases: /^(?:ok|WRONG) /gm, end: /^0 of \d+ games wrong/m });
add("memory", "engine", "Playing one game after the other does not fill the phone", `node ${I}/memory.cjs`, { limit: 900, when: ["engine"], cases: LINES, alone: true });

// ---- worker 1, 3, 4, 4B: their proofs of the repairs ------------------------------------------------------------------------------
for (const [f, p] of [["exam-repair", "The exam asks today's sentences and its report adds up"], ["resume", "A game that was left can be gone on with, and pays only once"], ["replay-repair", "Playing a level again never takes back a star"]]) add(`w1-${f}`, "teaching", p, `node ${I}/test-1/${f}.cjs`, { env: { CAPTURE: "1" }, cases: f === "resume" ? /^  width: /gm : LINES, prepare: `mkdir -p ${I}/test-1/local`, when: ["teaching", "pages"] });
add("w3-stress", "engine", "The road physics probes run from the start and all listed checkpoints", `node ${I}/test-3/stress.cjs`, { prepare: `mkdir -p ${I}/test-3/.work`, cases: /^\d+ /gm, end: /^40 /m, limit: 900, when: ["engine", "pages"] });
for (const [s, a, p] of [["family", "saving", "Children on one phone are told apart"], ["title", "pages", "The title and its two buttons fit every phone"], ["town", "pages", "Villages: the asked thing can be found and touched"], ["navigation", "pages", "From the map every page opens and leads back"], ["games", "games", "The repaired games look right on small phones"], ["movement", "roads", "The pilgrim stands, jumps and turns where the thumb says"], ["review", "teaching", "Practice shows the right words again"], ["golden", "teaching", "A golden word is reached honestly"], ["loss", "games", "A lost game shows why, and its missed word"], ["exam", "teaching", "The exam cannot be passed by guessing"], ["road", "roads", "The repaired places of the roads look right"]])
  add(`w3-${s}`, a, p, `node ${I}/test-3/repairs.cjs ${s}`, { env: { WIDTHS: "375,667,640", ...(s === "road" ? { SILENT: "1" } : {}) }, cases: LINES, limit: 900, prepare: `mkdir -p ${I}/test-3/.work`, when: [a], ...(s === "road" ? { alone: true } : {}) });
add("w3-papers", "words", "Every written paper is spoken and readable", `node ${I}/test-3/papers.cjs`, { cases: LINES, limit: 900 });
for (const [f, a, p] of [["storage", "saving", "The save survives a full, broken or blocked store"], ["damaged", "saving", "67 kinds of damage: the fullest copy comes back"], ["players", "saving", "Fifteen ways to mix up children: none works"], ["clock-rewards", "saving", "The clock cannot be used for gifts"], ["transactions", "saving", "Buying and winning count exactly once, also when the app is closed in the middle"], ["prefix", "saving", "Test builds and the real game never share a save"], ["network", "offline", "Slow, broken and missing network"], ["more", "saving", "Two windows, private mode, old programs"], ["turned", "engine", "Turning the phone in every page"], ["fewwords", "teaching", "Every game can be played with only a few known words"], ["performance", "engine", "Starts and plays quickly enough"]])
  add(`w4-${f}`, a, p, `node ${I}/test-4/${f}.cjs`, { env: { PORT4: "{port}" }, end: / 0 faults, 0 not finished/, limit: 900, when: [a, ...(f === "transactions" ? ["teaching"] : [])], alone: f === "performance" });
for (const s of [27, 34]) add(`journeys-${s}`, "saving", "Mixed journeys: exam, switch of player, loss of signal, second window, wrong clock, in one go", `node ${I}/test-4/combined.cjs`, { env: { SEEDS: `${s}-${s + 6}`, LEN: "40", PORT4: "{port}" }, end: / 0 faults, 0 not finished/, limit: 1500, when: ["saving", "teaching"] });
add("rewards-pages", "teaching", "Worker 4B: rollback, return, exam, collections, gifts, identity, rescue and late store, played on the pages", "bash quality/suites/rewards.sh {out}", { inputs: [T], limit: 1800, when: ["teaching", "saving"], uses: ["program", "pictures", "src"] });

// ---- worker 2: what the thumbs and eyes need --------------------------------------------------------------------------------------
const W2 = [["fuse", "Empuja: the fuse gives the time it shows"], ["notices", "A notice never covers an answer"], ["long-card", "Long words fit their card"], ["margins", "Nothing that must be read lies under the thumb buttons"], ["reach", "Every answer can be reached"], ["ferry", "The raft lands where it is painted"], ["lock", "A caught answer stays caught"], ["rails", "Barriles: the rails lead where they are painted"], ["guard-frame", "The spent piece of armor flashes in the first frame"], ["road-guard", "The same on the roads"], ["race", "Carrera: both bars tell the truth"], ["evade", "The enemies can be avoided"]];
for (const [f, p] of W2) add(`w2-${f}`, "games", p, `node ${I}/test-2/${f}.cjs`, { cases: JSONS, limit: 900, when: ["games", "engine"], env: f === "lock" ? { REPEAT: "1" } : {}, ...(f === "race" ? { alone: true } : {}) });
add("w2-margins-outer", "engine", "The same with the longest texts and the widest buttons", `node ${I}/test-2/margins.cjs`, { cases: JSONS, limit: 900, env: { EXTENDED: "1", OUTER: "1" }, mode: "deep", when: ["engine"] });
add("w2-margins-pulse", "engine", "The same while a button swells", `node ${I}/test-2/margins.cjs carrera zona invasores`, { cases: JSONS, limit: 900, env: { EXTENDED: "1", OUTER: "1", PULSE: "1" }, mode: "deep", when: ["engine"] });
add("w2-first-row", "games", "The first row of answers is complete when the word is said", `node ${I}/test-2/first-row.cjs rayo invasores simon zona bloques escuadron neon`, { cases: JSONS, env: { LEVELS: "4" }, limit: 900, when: ["games", "engine"] });
add("w2-contact", "games", "Aventura: what looks like a hit is a hit", `node ${I}/test-2/contact.cjs aventura`, { cases: JSONS, env: { PHOTO: "1" }, limit: 900 });
add("w2-edge", "games", "At the edge of the board nothing is cut", `node ${I}/test-2/edge.cjs serpiente bombas buscaminas empuja`, { cases: JSONS, limit: 900, when: ["games", "engine"] });
add("w2-plate-touch", "games", "The plate that is touched is the plate that counts", `node ${I}/test-2/plate-touch.cjs misiles burbujas selva modulo`, { cases: JSONS, env: { SIZES: "375x560,320x525,360x640,741x323" }, limit: 900, when: ["games", "engine"] });
add("w2-glow", "games", "The light never lies over the answer", `node ${I}/test-2/glow.cjs defensor justa selva`, { cases: JSONS, limit: 900, when: ["games", "engine"] });
add("w2-staged-tap", "games", "Eight games won with real touches only", `node ${I}/test-2/staged-tap.cjs defensor simon gemas burbujas`, { cases: JSONS, limit: 900, when: ["games", "engine"] });

// ---- all 55 games, all 40 roads ---------------------------------------------------------------------------------------------------
// A win in a different exercise, a replay or a summary line cannot stand
// in for the normal level. C (blind) and D (wrong) are negative controls.
function verifyGame(text, game, quick) {
  const seen = new Set();
  for (const line of text.split("\n")) {
    if (!line.trimStart().startsWith("{")) continue;
    let r;
    try { r = JSON.parse(line); } catch { return "a line of the result is broken"; }
    const { id, level, test, pack, floor, lane, sameSocket, mazeRoute } = r;
    const key = JSON.stringify([level, test, pack, floor, lane, sameSocket, mazeRoute]);
    if (id !== game || r.pass !== true || !Number.isInteger(level) || level < 1 || level > 10 ||
        !["A","B","C","D","E"].includes(test)) return "invalid game result " + line.slice(0, 160);
    if (seen.has(key)) return "duplicate game case " + key;
    seen.add(key);
    if (["A","B","E"].includes(test)) {
      if (r.win !== true || r.ended !== true || !(r.goal > 0 && r.progress >= r.goal) || r.wrong !== 0)
        return "no completed win " + key;
    } else if (test === "D") {
      if (r.win !== false || !r.ended || !(r.penalties > 0) || r.progress !== 0) return "wrong play did not lose " + key;
    } else if (!(r.rounds > 0) || (r.win !== false && !(r.luckyWin === true && Number.isInteger(r.winsIn40More) && r.winsIn40More >= 0 && r.winsIn40More < 2))) return "unplayed or winning blind case " + key;
  }
  for (let level = 1; level <= 10; level++) {
    // Independent inventory of the special cases in game-contract.cjs.
    // The same total can otherwise conceal a missing floor, lane or maze.
    const need = [["A","normal"]];
    if (game === "comecocos" && level === 9) need.push(["A","normal",null,null,null,"1222"]);
    if (!quick || [1,5,10].includes(level)) {
      need.push(["B","long"],["B","short"],["B","text"],["C","normal"],["D","normal"],["E","normal"]);
      if (["justa","invasores","neon","campanas","escuadron"].includes(game))
        for (const f of [0,1,2]) need.push(["C","normal",f]);
      if (["neon","invasores"].includes(game))
        for (const f of [0,1,2]) need.push(["C","normal",f,null,true]);
      if (["laberinto","selva","barriles"].includes(game))
        for (const f of game === "barriles" ? [1,2,3,4] : [1,2]) need.push(["C","normal",f]);
      if (["zona","carrera","escalada","bloques","columnas","pildoras","gemas","conecta"].includes(game))
        for (const lane of game === "conecta" ? [2] : [0,2]) need.push(["C","normal",null,lane]);
    }
    for (const [test, pack, floor, lane, socket, route] of need) {
      const key = JSON.stringify([level,test,pack,floor,lane,socket,route]);
      if (!seen.has(key)) return "missing " + game + " case " + key;
    }
  }
  return "";
}
export const games = (ids, quick = false) => ids.flatMap((g) => ["p", "l"].map((v) => ({ id: `game-${g}-${v}`, game: g, area: "games", proves: `${g}, ${v === "p" ? "upright" : "sideways"}: each of the ten levels can be won by answering rightly and only so; misses cost, nothing gets stuck`, cmd: `node scripts/qa/game-contract.cjs ${g}`, env: { VIEW: v, LEVELS: "1-10" }, mode: "full", uses: ["program"], limit: 900, when: ["games", "engine"], cases: /"pass":true/g, levels: 10, pool: "game",
  verify: t => verifyGame(t, g, quick) })));
export const roads = (n) => [...Array(n)].flatMap((_, i) => ["393x750", "741x323"].map((z) => ({ id: `road-${i + 1}-${z === "393x750" ? "p" : "l"}`, road: i + 1, area: "roads", proves: `Road ${i + 1}, ${z === "393x750" ? "upright" : "sideways"}: a child that follows the voice comes from the start to the end`, cmd: `node scripts/final/road.cjs ${i + 1} ${z} 0.15 1`, mode: "full", uses: ["program", "pictures"], limit: 400, when: ["roads", "engine"], cases: / WON /g, end: / WON /, pool: "road" })));

// ---- deep: long, random, many combinations ----------------------------------------------------------------------------------------
// A console line per migration is insufficient if the requested journey
// was never saved, or the second window still runs the old program.
function verifyUpdates(text) {
  const rows = text.split("\n").filter(s=>/^ok\s+\[/.test(s)).map(s=>s.replace(/^ok\s+/,"").trim());
  const count = prefix => rows.filter(s=>s.startsWith(prefix)).length;
  for (const v of ["v02","v03","v04","v05","v06","v07"]) {
    for (const [point,route] of [["a third of the road",12],["one stop before the end",39],["complete, every word",40]]) {
      const label = "[save-" + v + "] " + v + ", " + point + ":";
      const row = rows.find(s=>s.startsWith(label));
      if (count(label)!==1) return "Missing or repeated migration " + label;
      if (!/own card [1-9]\d* -> [1-9]\d*, words forgotten 0, coins 4321 -> \d+/.test(row) ||
          !row.includes("road "+route+" -> "+route+", armor 10 -> ")) return "Invalid migration state " + label;
    }
  }
  for (const name of ["game","lesson","armory","exam","road","who plays"]) {
    const label = "[plain] the update comes in the middle: "+name+" coins 3333 -> ";
    if (count(label)!==1 || !rows.find(s=>s.startsWith(label)).endsWith("second new")) return "Missing stable update for "+name;
  }
  for (const v of ["v07","v06","now"]) {
    if (count("[twotabs] old window of "+v+" next to the new program: the newer progress stays new window NEW,")!==1 ||
        count("[oldagain] "+v+":")!==1) return "Missing update version "+v;
  }
  for (const v of ["v07","now"]) {
    const start = "[halfway] "+v+": update half loaded, then no signal";
    if (count(start+":")!==1 || count(start+", and the browser's own cache was cleaned:")!==1 ||
        count("[fullcache] "+v+": 200000 bytes")!==1 ||
        count("[fullcache] "+v+": … and without signal")!==(v==="now"?2:1)) return "Missing offline update "+v;
  }
  if (count("[halfway] …and the road onward can be walked opens")!==4 ||
      count("[fullcache] now: 1000 bytes")!==1) return "Missing road or cache recovery";
  const once = ["[halfback]", "[copyhelps]", "[half] half an upload: the program is missing",
    "[half] half an upload: the program comes after",
    ...["up","side"].flatMap(v=>["the program is missing","as soon as","the sign is gone"].map(s=>"[noprogram] "+v+": "+s)),
    ...["small store newer","only the second room coins","only the second room,","the note is missing"].map(s=>"[conflict] both stores: "+s)];
  for (const prefix of once) if (count(prefix)!==1) return "Missing or repeated "+prefix;
}
add("reload-lost", "offline", "A page that is loaded again always comes, also when the browser loses the request, on a slow line and in the middle of an update", "bash quality/suites/reload.sh {ownsite} {out}", {
  inputs: ["scripts/inspect/test-4"], cases: /^(?:ok|FAULT) +(?:one|two|a line|reload) /gm, end: / times loaded again, 0 lost/, when: ["saving", "offline", "pages"], env: { PORT4: "{port}" },
});
// The owner, 30 Dec 2026: a button "download update" with its progress, as soon as the game is opened.
add("update-page", "offline", "A newer version shows its button when the game is opened, the bar is true, a broken line loses nothing, and nobody is asked in the middle of a game", "node scripts/inspect/update-page.cjs {ownsite}", {
  inputs: ["scripts/inspect/test-4", "scripts/pwa"], cases: /^(?:ok|FAULT) +/gm, end: /^update-page: \d+ looks, 0 faults/m, fails: /^FAULT.*/gm, when: ["saving", "offline", "pages"], env: { PORT4: "{port}" },
});
add("updates", "offline", "From the real older programs v02 to v07 to today's: nothing is lost, with and without signal", "bash quality/suites/updates.sh {ownsite} {out}", {
  inputs: ["scripts/inspect/test-4"], mode: "deep", limit: 3000, end: / 0 faults, 0 not finished/, when: ["saving", "offline"], env: { PORT4: "{port}" },
  verify: verifyUpdates,
});

// Count five-day checkpoints, not the sum 5 + 10 + ... + 365. The
// simulator can advance the calendar even when a filter excludes everyone.
const families = { A:["five","adult"], B:["six","teen"], C:["eight"] };
// Words after the year: about half of what a listening robot reached (docs/FAMILY-YEAR.md). Until 30 Dec 2026 nobody
// asked this question: a robot that tapped before each word was said ended a "green" year with 64 words (F-62).
const LEARNED = { five:100, six:170, eight:500, teen:220, adult:750 };
for (const [phone,players] of Object.entries(families)) add("family-year-"+phone, "teaching",
  "A year with phone "+phone+" of the family: nobody gets stuck, words keep coming, nothing is lost",
  "node "+I+"/family-year.cjs "+phone+" 365", {
    mode:"deep", limit:28800, cases:/^[ABC] day \d+ /gm, fails:/^.*\bFAULT\b.*/gm,
    verify: text => {
      const rows=text.trim().split("\n").map(s=>s.trim()).filter(s=>/^[ABC] (day |END )/.test(s));
      if (rows.length!==74 || rows.at(-1)!==phone+" END []") return "Missing or unclean end of year for "+phone;
      let total=0;
      for (let i=0;i<73;i++) {
        const prefix=phone+" day "+(i+1)*5+" ", games=/ (\d+) games \d+ s$/.exec(rows[i]);
        if (!rows[i].startsWith(prefix) || !games || Number(games[1])<total) return "Missing or out of order: "+prefix;
        total=Number(games[1]);
      }
      if (!total) return "No games played on "+phone;
      for (const player of players) {
        const end=new RegExp(player+": stop \\d+, words (\\d+)/").exec(rows[72]);
        if (!end) return "Missing family member "+player;
        if (Number(end[1])<LEARNED[player]) return player+" knows only "+end[1]+" words after a year, at least "+LEARNED[player]+" expected";
      }
    }
  });
add("wild-fingers", "engine", "Random touches, turning, sleeping and going back on four phones, four minutes each: nothing breaks, nothing shrinks, there is always a way back to the map", "bash quality/suites/wild.sh {out}", { mode: "deep", limit: 1500, cases: /^\d+x\d+ seed \d+ stop \d+: 0 faults/gm, fails: /^(FAULT|CRASH|\d+x\d+ seed \d+ stop \d+: [1-9]).*/gm, when: ["engine", "pages"] });
add("road-monkey", "roads", "Random thumbs on the roads: nobody is ever held for good", `node ${I}/road-monkey.cjs`, { mode: "deep", limit: 3000, cases: /^MONKEY .* PASS/gm, fails: /^MONKEY .* FAIL.*/gm, when: ["roads"] });
// Learning faults from the second independent review (Codex B, docs/LEARNING-REPAIRS.md).
logic("learning-evidence", "teaching", "Only an independent choice counts as learned, both waiting lines of old words get their turn, and an exam cannot be copied from the last one", "bash scripts/inspect/learning/check.sh", { inputs: ["scripts/inspect/learning", "scripts/inspect/independent-b"], uses: ["src", "assets"], when: ["teaching", "words", "roads", "saving"], cases: /^ok /gm, end: /Learning checks complete/, limit: 480 });
add("learning-scenes", "teaching", "Help, actions, cargo, retakes and arcade controls never turn into false evidence of learning", "bash scripts/inspect/learning/scenes.sh {out}", { inputs: ["scripts/inspect/learning", "scripts/inspect/independent-b"], uses: ["program", "pictures", "sounds"], when: ["teaching", "engine", "roads"], cases: /^ok /gm, end: /Learning scenes complete/, alone: true, limit: 1800 });
// Cross-cutting faults from the independent engineering review.
const independent = "scripts/inspect/independent-a";
// Count each required scenario once in each engine. A second Chromium
// trial cannot replace a missing WebKit trial, even with the same total.
// (A computer without WebKit says "Chromium only" in its report and is asked for Chromium alone; GitHub always has both.)
const bothBrowsers = labels => (text, expected) => {
  const names = [...labels].sort((a,b) => b.length - a.length); // "offline range" before "offline"
  for (const browser of expected?.engines ?? ["chromium", "webkit"]) {
    const prefix = "ok " + browser + " 0 ";
    const seen = new Set(text.split("\n").filter(row => row.startsWith(prefix))
      .map(row => names.find(label => row.startsWith(prefix + label + " "))));
    for (const label of labels) if (!seen.has(label)) return "Missing " + browser + " case " + label;
  }
};
const handoffChecks = bothBrowsers([
  ...["balance","receipt","restoredRoom","refused","localOnly","localEdit","supersededNote","queued","burst","delayed","erased"].map(s => "no journal / " + s),
  "picker sees a sibling's new purchase", "late switch cannot spend an outdated balance", "backup stays with original player while switching",
  "reader between claim and single retry", "reader between claim and group retry",
  "pending event with next reward", "pending event with later edit", "pending event with newer player data",
]);
const updateChecks = bothBrowsers([
  "overlapping audio ranges", "separate picture revisions", "empty narrator list online and offline", "empty recording and JSON picture recover",
  "recover media after HTML fallback", "offline range", "ok", "partial", "zero", "portal", "cut", "complete", "offline", "reconnected",
  "bad road retry preserves working script", "truncated road retry preserves working script",
  "installed road retries and repairs the offline copy", "wrong same-size script blocks update",
]);
add("independent-storage", "saving", "Overflow, atomic callbacks, restore files and completed reads survive in both engines", `node ${independent}/storage.mjs`, { uses: ["program","src"], when: ["saving"] });
add("independent-handoff", "saving", "Player picks, archives, refunds and overlapping rewards survive storage pressure and interruptions", `node ${independent}/handoff.mjs`, { verify: handoffChecks, when: ["saving","pages"], uses: ["program","src","pictures","sounds"] });
add("independent-restore", "saving", "The parent restores the exact copy selected, with its own history and a usable archive", `node ${independent}/restore.mjs`, {
  verify: bothBrowsers(["restore matches the confirmed snapshot","last selected file wins","legacy import never borrows prior words","damaged archive leaves sound copy available"]),
  when: ["saving","pages"], uses: ["program","pictures","sounds"]
});
add("independent-players", "saving", "A dismissed choice cannot switch children after speech finishes", `node ${independent}/players.mjs`, { when: ["saving","pages","voice"], uses: ["program","pictures","sounds"] });
add("independent-journeys", "engine", "A loading game and departing announcements cannot take over the next activity", `node ${independent}/journeys.mjs`, { when: ["pages","voice","engine"], uses: ["program","pictures","sounds"] });
add("independent-road", "roads", "A cold road opens after three interruptions even with no resource timing history", `node ${independent}/road.mjs`, {
  verify: bothBrowsers(["cold road","three interruptions","no timing history"]),
  when: ["roads","offline","engine"], uses: ["program","pictures","sounds"],
});
add("independent-update", "offline", "Program updates and retries preserve working files and overlapping requests share one download per revision", `node ${independent}/update.mjs`, { verify: updateChecks, env: { OWN_PORT: "{port}" }, when: ["offline"], uses: ["program","sounds","pictures"] });
add("independent-reader", "saving", "Reading storage cannot launch an installed game or repair progress before inspection", `node ${independent}/reader.cjs`, { env: { PORT4: "{port}" }, when: ["saving","offline"], uses: ["program","sounds","pictures"], end: /offline launch still uses the installed game/ });
add("independent-recording", "offline", "An activating worker cannot pass for its replacement and equal-length corruption is detected", `node ${independent}/recording.mjs`, { env: { OWN_PORT: "{port}" }, when: ["offline","voice"], uses: ["program","sounds"] });
add("independent-runner", "tests", "Real Conecta results survive strict accounting and corrupted runs fail", `node ${independent}/runner.mjs`, { mode: "deep", limit: 900 });
add("independent-reports", "tests", "Cached results, parallel reports and browser scenarios agree with the tested version and plan", `node ${independent}/reports.mjs`, { mode: "quick", uses: ["src"] });
add("independent-delivery", "tests", "A covered exit, wrong render, withdrawn approval or mismatched supplied site stops acceptance", `node ${independent}/delivery.mjs`, { inputs: ["quality/approved/screens/title-p.webp","quality/approved/screens.tsv","quality/expected"], mode: "deep", limit: 900 });
add("independent-reward", "tests", "A lost forge purchase fails the transaction check even after visible confirmation", `node ${independent}/reward.mjs`, { mode: "deep", limit: 500, env: { PORT4: "{port}" } });
logic("independent-trust", "tests", "Withdrawn approvals, altered workers and incomplete runs cannot authorize reuse or lower coverage", `node ${independent}/trust.mjs`, {
  inputs: ["quality/approved/words.tsv", "quality/expected/checks.json", "quality/approve.py", "quality/inventory.ts", "scripts/inspect/learning/check.sh"],
  cases: /^ok /gm, when: ["tests","words"]
});
logic("independent-coverage", "tests", "Screen, family and migration reports must prove each named case", `node ${independent}/coverage.mjs`, {
  inputs: ["quality/approved/screens.tsv", "quality/expected", `${independent}/updates.tsv`], cases: /^ok /gm, when: ["tests"]
});
// The second look at that fifth pass (29 Dec 2026), written without its tests.
add("second-restore", "saving", "Damaged copies of 37 kinds, a phone that dies in the middle, a full phone, a brother and an old window never lose or mix a journey", "node scripts/final/restore-road.mjs back", { env: { PORT4: "{port}" }, cases: /^ok /gm, end: /^second look: \d+ scenarios, 0 faults/m, limit: 1500, when: ["saving", "pages"], uses: ["program", "pictures", "sounds"] });
add("second-road", "roads", "A road opens after every kind of lost download, and an update with a late or missing road file leaves a whole game", "node scripts/final/restore-road.mjs road update", { env: { PORT4: "{port}" }, cases: /^ok /gm, end: /^second look: \d+ scenarios, 0 faults/m, limit: 1800, when: ["roads", "offline"], uses: ["program", "pictures", "sounds"], inputs: ["scripts/pwa/add.sh"] });
logic("second-runner", "tests", "25 other tricks to get a green for something that was not checked", "node scripts/final/challenge-runner.mjs", { cases: /^ok /gm, end: /^runner challenged: \d+ tricks, 0 worked/m, limit: 600, when: ["tests"] });
export const checks = list;
for (const c of list) for (const a of [c.area, ...c.when]) if (a !== "always" && !AREAS[a]) throw Error(`${c.id}: there is no area ${a}`);
