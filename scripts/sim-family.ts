// @ts-nocheck: a small tool run by bun, not a part of the app
/**
 * THE FAMILY OF FIVE, words only (owner, 28 Dec 2026): how many words does each age meet and learn in a year, with the REAL lesson, pack and store of the game?
 *   bun scripts/sim-family.ts [days=365] [seed=1] [who]
 * The mistakes are those of scripts/inspect/family-year.cjs (which plays the real screens). A model, not a person: it finds an engine that stands still, not the exact number.
 */
import * as st from "../src/quest/store";
import { lessonFor } from "../src/quest/lesson";
import { nextStep } from "../src/quest/loop";
import { countWin } from "../src/quest/loop";
import { STATIONS, STATION_COUNT } from "../src/quest/stations";
import { stationLevelKey, reviewOnly, LEVELS } from "../src/quest/kits";
import { startSession } from "../src/quest/engage/director";
import { ALL_WORDS } from "../src/quest/words";
import { isNew, struggling } from "../src/quest/srs";
const TWINLESS = ALL_WORDS;
const WHO = {
  five: { day: .55, min: [4, 9], err: .55, keep: .75, reads: 0 }, six: { day: .6, min: [6, 13], err: .48, keep: .8, reads: .3 }, eight: { day: .72, min: [10, 22], err: .36, keep: .88, reads: .9 },
  teen: { day: .38, min: [10, 28], err: .25, keep: .85, reads: 1 }, adult: { day: .85, min: [12, 20], err: .3, keep: .95, reads: 1 },
};
const days = +(process.argv[2] ?? 365), seed0 = +(process.argv[3] ?? 1), DAY = 864e5, START = Date.UTC(2027, 0, 9, 15);
const rng = (seed) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
console.log("player  day visits stop met  learned firm strong | right% asked | new/10 visits, last 30 days | longest without a new word (visits)");
for (const [name, P] of Object.entries(WHO)) {
  if (process.argv[4] && process.argv[4] !== name) continue;
  st.resetAll(); const R = rng(seed0 * 77 + name.length), C = rng(seed0 * 577 + name.length); /* C: the calendar, a chance of its own. With one chance for days and answers every small change of the program gave the child another number of visits ("607 words" was only a year of 128 visits), 29 Dec 2026 */ Math.random = rng(seed0 * 991 + name.length); let now = START; Date.now = () => now;
  let asked = 0, right = 0, visits = 0, dry = 0, longest = 0, before = 0; const marks = [];
  const miss = (w, mode, n, parts) => { if (parts) return parts.filter((x) => miss(x, mode, n)).length > parts.length / 3; const c = st.rec(w.id); let k = Math.min(1, ((c.right || 0) + 1) / 4); if (c.last) { const d = (now - c.last) / DAY; if (d > 3) k *= P.keep ** (Math.log2(d / 3) + 1); } if (mode === "p2w" && R() > P.reads) return R() > 1 / n; return R() < P.err * (1 - k) + +(process.env.SLIP ?? .03); };
  const cards = () => Object.values(TWINLESS).map((w) => st.rec(w.id)).filter((c) => !isNew(c)), met = () => cards().length;
  const round = (id, road, level, station) => {
    const room0 = st.lessonRoom(), l = lessonFor(id, { road, level }); if (!l?.pack) return true; const p = l.pack; if (process.env.GAMES && now > START + (days - process.env.GAMES) * DAY) console.log("      lesson", id, "room before", room0, "after", st.lessonRoom(), "new:", p.fresh.map((w) => w.es + (isNew(st.rec(w.id)) ? "" : "(card)")).join(), "stuck on", struggling(cards()), "newDay", st.S().newDay); let hearts = road != null ? 4 : 3, free = road == null;
    for (const w of [...l.basics, ...l.items]) { st.introduceForm(w); now += 5000; } if (l.basics.length) st.S().basics = 1;
    startSession(id, { available: [id], pool: st.pool().map((w) => w.id) }, now);
    if (p.words.length > new Set([...l.basics, ...l.items]).size) for (const w of [...p.review]) { let ok = !miss(w, "w2p", 6); p.practice(w, ok, Math.min(6, p.words.length)); now += 3500; }
    if (road != null) st.startRoadBank(p.words); const recent = [], returns = new Map(); let good = 0, bad = 0; const goal = road != null ? 22 : p.room;
    for (let q = 0; q < goal * 2 && good < goal && (road == null || q < 24); q++) {
      const due = [...returns].find(([, at]) => at <= good + bad), n = road != null ? 2 : Math.min(4, p.targets.length), ws = p.deal(n, recent.slice(-4), goal - good, due?.[0]), w = ws[0]; st.noteBoard(ws);
      const mode = st.stageOf(w.id) >= 3 && w.emoji && st.rec(w.id).ear && R() > .85 ? "p2w" : "w2p", ok = !miss(w, mode, n, p.sentences.length ? p.forms.get(w.es) : undefined), reviewed = p.answer(w, ok); recent.push(w.id); asked++; right += ok; now += road != null ? 12000 : 7500;
      if (p.sentences.length) p.sentence(w.es, ok, false, n); else if (st.stageOf(w.id)) st.record(w.id, ok, reviewed, n, mode === "w2p"); else st.markSeen(w.id);
      if (ok) { good++; returns.delete(w.id); } else { bad++; returns.set(w.id, good + bad + 2); if (free) free = false; else if (--hearts < 1) return false; }
    }
    return true;
  };
  for (let day = 0; day < days; day++) {
    const [come, hour, stay] = [C(), C(), C()]; if (day && come > P.day) continue; visits++; now = START + day * DAY + hour * 4 * 36e5; const end = now + (P.min[0] + stay * (P.min[1] - P.min[0])) * 6e4, was = met();
    while (now < end) {
      const n = nextStep(); let won;
      if (n.kind === "road") { st.setNoNew(false); won = round("camino-" + (n.k + 1), n.k); if (won) st.S().route = n.k + 1; }
      else { st.setNoNew(reviewOnly(STATIONS[n.i])); won = round(n.game, undefined, n.level); if (won) { countWin(n.i); (st.S().cleared ??= {})[stationLevelKey(STATIONS[n.i].id, n.game, n.level)] = 3; } }
      now += 40000; if (process.env.GAMES && day >= days - +process.env.GAMES) console.log("   ", day, n.kind, n.game ?? n.k, "stop", (n.i ?? n.k) + 1, "level", n.level, won ? "won" : "lost", "met", met(), "no new here:", n.kind === "game" && reviewOnly(STATIONS[n.i]), "room", st.lessonRoom());
    }
    const m = met(); if (m === was) { dry++; longest = Math.max(longest, dry); } else dry = 0;
    marks.push(m); if ([0, 6, 29, 59, 89, 179, 269, 364].some((d) => day >= d && d > before - 1 && (before = d + 1, true)) || day === days - 1) {
      const cs = cards(), last = marks.slice(-30); 
      console.log(name.padEnd(6), String(day + 1).padStart(4), String(visits).padStart(5), String(st.S().route + 1).padStart(5), String(m).padStart(4), String(st.learnedCount()).padStart(6), String(cs.filter((c) => c.box >= 3).length).padStart(5), String(cs.filter((c) => c.box >= 5).length).padStart(5), " |", (100 * right / asked).toFixed(0) + "%", asked, " |", ((last.at(-1) - last[0]) / last.length * 10).toFixed(1), " |", longest);
    }
  }
  // Report the existing state even if the final day was missed. No visit,
  // RNG draw, new review or extra time is added.
  if(days === 365 && before < 365) {
    const cs = cards(), last = marks.slice(-30);
    console.log(name, days, visits, st.S().route+1, met(), st.learnedCount(), cs.filter(c=>c.box>=3).length, cs.filter(c=>c.box>=5).length, "|", (100*right/asked).toFixed(0)+"%",asked,"|",((last.at(-1)-last[0])/last.length*10).toFixed(1),"|",longest);
  }
  if (process.env.WHY) {
    const ws = ALL_WORDS.filter((w) => !isNew(st.rec(w.id))), by = (f) => { const o = {}; for (const w of ws) { const k = f(st.rec(w.id), w); o[k] = (o[k] ?? 0) + 1; } return JSON.stringify(o); };
    console.log("room now", st.lessonRoom(), "refresh", by((c) => c.refresh ?? "-"), "parked", by((c) => String(!!c.parked)), "active", by((c) => (c.box < 2 ? "active" : "later") + (c.streak === 0 && c.wrong ? " struggling" : "") + (c.due <= now ? " due" : "")));
    console.log("waiting:", ws.filter((w) => st.rec(w.id).refresh).slice(0, 30).map((w) => `${w.es}[${w.emoji ? "pic" : "no picture"} last ${Math.round((now - st.rec(w.id).last) / DAY)}d ${st.rec(w.id).refresh} box ${st.rec(w.id).box}]`).join(", "));
    console.log("active:", ws.filter((w) => st.rec(w.id).box < 2 && !st.rec(w.id).parked).slice(0, 20).map((w) => `${w.es}[${w.emoji ? "pic" : "no picture"} last ${Math.round((now - st.rec(w.id).last) / DAY)}d right ${st.rec(w.id).right} wrong ${st.rec(w.id).wrong} streak ${st.rec(w.id).streak} box ${st.rec(w.id).box}]`).join(", "));
  }
}
