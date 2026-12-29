// Controlled per-visit budgets. Real pack selection, store, Session.round/answer;
// no navigation, game-specific input, premium equipment or inferred human scores.
import {
  reset,
  st,
  lessonFor,
  introduce,
  session,
  clock,
  tick,
  epoch,
  day,
  hosts,
  practice,
  rng,
  avg,
  round2,
} from "./model.mjs";
import { ALL_WORDS, TWIN } from "~/quest/words";
import { learned } from "~/quest/srs";
import { comeback } from "~/quest/bag";
import { countAtLeast } from "~/quest/engage/mastery";
const profiles = {
  // days attended out of 7, packs, print access, probability of random response,
  // initial half-life (days), gain, starting inventory, extra absences (zero-based, end exclusive)
  five: [4, 1, 0, 0.13, 1.2, 2, 0, []],
  six: [5, 2, 0.35, 0.37, 1.5, 2.1, 0, []],
  eight: [6, 3, 0.9, 0.05, 3.5, 2.7, 0, []],
  teen: [
    4,
    4,
    1,
    0.04,
    4,
    2.8,
    0,
    [
      [15, 33],
      [73, 95],
      [220, 250],
    ],
  ],
  adult: [7, 4, 1, 0.025, 5, 3, 0, []],
  struggle: [5, 2, 0.7, 0.18, 0.75, 1.65, 0, []],
  return: [6, 3, 1, 0.04, 4, 2.8, 320, [[45, 106]]],
};
const header = [
  "who",
  "scale",
  "seed",
  "policy",
  "day",
  "visits",
  "packs",
  "newIDs",
  "met",
  "learned",
  "strong",
  "peak4Plus",
  "asks",
  "avgPerWord",
  "p95Reps",
  "maxReps",
  "mostAsked",
  "avgHosts",
  "avgCueKinds",
  "avgFoilSets",
  "avgReviewDays",
  "avgLateDays",
  "cold",
  "coldRight",
  "delayed",
  "delayedRight",
  "noDelayed",
  "refreshChecks",
  "gradedWarm",
  "due",
  "late7",
  "late30",
  "oldestDays",
  "oldest",
  "ungraded",
  "repeated20",
  "hardIDs",
  "hardAsks",
  "hardLearned",
  "easyIDs",
  "easyAsks",
  "easyLearned",
  "noNewVisits",
  "longestDry",
  "wins",
  "maxDue",
  "repeats",
  "avgPositions",
  "failDebt",
  "late30Strong",
  "sameCueStrong",
  "hours",
  "last30New",
];
const detailed = process.argv.includes("--detail");
if (detailed)
  header.push(
    "ungraded30",
    "ungradedAge",
    "stalled",
    "unplayed",
    "missedNew",
    "delayedFromMemory",
    "swaps",
    "packsWithGrade",
  );
console.log(header.join("\t"));
for (const job of process.argv.slice(2).filter((a) => a !== "--detail")) {
  const [who, f, sd, policy = "base"] = job.split(":");
  const scale = +f,
    seed = +sd;
  const [freq, units, reads, slip, base, gain, initial, away] = profiles[who];
  const random = rng(seed),
    attend = rng(seed + 1027),
    difficulty = rng(91);
  const key = (w) => TWIN[w.id] ?? w.id;
  const hard = new Set(ALL_WORDS.filter((w) => difficulty() < 0.3).map(key));
  const data = new Map();
  // The only synthetic history is a stable inventory at entry for the returning profile.
  reset(seed, policy === "early" ? 1 : 40);
  function track(w) {
    const id = key(w);
    if (!data.has(id))
      data.set(id, {
        w,
        born: Date.now(),
        h: base * scale * (hard.has(id) ? 0.52 : 1.3),
        last: Date.now(),
        asked: 0,
        hosts: new Set(),
        kinds: new Set(),
        sets: new Set(),
        positions: new Set(),
        cold: 0,
        delayed: 0,
      });
    return data.get(id);
  }
  if (initial) {
    for (let i = 0; i < initial; i++) {
      const w = ALL_WORDS[i];
      st.introduceForm(w);
      Object.assign(st.rec(w.id), {
        box: 6,
        parked: false,
        challenge: true,
        right: 9,
        firstDay: epoch - 100 * day,
        firstSuccessAt: epoch - 100 * day,
        otherDay: true,
        firstGame: "before",
        otherGame: true,
        ear: true,
        streak: 9,
        last: epoch - (35 - (i % 35)) * day,
        due: epoch + (i % 35) * day,
      });
      Object.assign(track(w), { h: scale * (hard.has(key(w)) ? 32 : 96), last: st.rec(w.id).last });
    }
  }
  const starts = data.size;
  let visits = 0,
    packs = 0,
    cold = 0,
    coldRight = 0,
    delayed = 0,
    delayedRight = 0,
    warm = 0,
    gradedWarm = 0,
    wins = 0,
    dry = 0,
    noNew = 0,
    maxDry = 0,
    maxDue = 0,
    repeats = 0,
    ms = 0;
  const gaps = [],
    late = [],
    news = [];
  let fromMemory = 0,
    swaps = 0,
    sessionsWithGrade = 0;
  const unplayed = new Set(),
    missedNew = new Set();
  for (let d = 0; d < 365; d++) {
    clock(epoch + d * day);
    const paused = away.some(([lo, hi]) => d >= lo && d < hi);
    const comes = attend() < freq / 7 || !d || away.some((a) => a[1] === d);
    const before = data.size;
    if (!paused && comes) {
      visits++;
      const begin = Date.now();
      for (let u = 0; u < units; u++) {
        const packStart = Date.now(),
          id = hosts[packs++ % hosts.length];
        const l = lessonFor(id),
          p = l.pack;
        if (policy === "reserve") {
          // Separate stress test. Reserve one slot only beyond a month.
          // Include cards which entered a lesson and never received a grade.
          // Compare within this panel of ordinary games, not sentence/date packs.
          const calendar =
            /^(el |la )?(lunes|martes|miércoles|jueves|viernes|sábado|domingo|enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre|hoy|ayer|mañana|calendario|fecha|semana|mes|día|año|reloj|hora|minuto|segundo)$/;
          const queue = [...data.values()]
            .map((t) => ({ w: t.w, d: st.rec(t.w.id).due || t.born }))
            .filter((x) => x.d < Date.now() - 30 * day && !st.rec(x.w.id).refresh)
            .sort((a, b) => a.d - b.d);
          const j = p.words.findLastIndex((w) => !p.fresh.includes(w) && !st.rec(w.id).refresh);
          const z = queue[0]?.w;
          if (
            j >= 0 &&
            z &&
            !p.words.some(
              (w) => key(w) === key(z) || st.clash(w, z) || (calendar.test(w.es) && calendar.test(z.es)),
            )
          ) {
            p.forms.delete(p.words[j].es);
            p.words[j] = z;
            p.forms.set(z.es, [z]);
            swaps++;
          }
        }
        if (policy === "oldest") {
          // Re-rank already eligible, compatible overdue words only. No extra time or card.
          const old = [...data.values()]
            .map((t) => t.w)
            .filter((w) => st.rec(w.id).due > 0 && st.rec(w.id).due < Date.now() - 7 * day)
            .sort((a, b) => st.rec(a.id).due - st.rec(b.id).due)[0];
          const j = p.words.findLastIndex((w) => !p.fresh.includes(w) && !st.rec(w.id).refresh);
          if (
            j >= 0 &&
            old &&
            !st.rec(old.id).refresh &&
            !p.words.some((w) => w.id === old.id || st.clash(w, old))
          ) {
            p.forms.delete(p.words[j].es);
            p.words[j] = old;
            p.forms.set(old.es, [old]);
          }
        }
        const shown = new Set(l.items.map(key)),
          probed = new Set();
        introduce(l);
        for (const w of l.items) {
          track(w).last = Date.now();
          tick(4300);
        }
        const predict = (kind, w, opts, n, i) => {
          const t = track(w),
            v = key(w),
            c = st.rec(w.id),
            picture = !!w.emoji;
          const gap = (Date.now() - t.last) / day;
          const print = kind === "p2w" || kind === "w2e" || !picture;
          // Probability of answering from simulated memory, otherwise choose uniformly
          // among the visible alternatives. The hidden key is used only in scoring.
          const know = (print ? reads : 1) * (1 - slip) * 2 ** (-gap / t.h);
          const retrieved = random() < know;
          const ok = retrieved || opts[Math.floor(random() * opts.length)] === w;
          t.asked++;
          t.hosts.add(id);
          t.kinds.add(kind === "p2w" ? "spelling" : picture ? "picture" : "meaning");
          t.sets.add(
            opts
              .filter((z) => z !== w)
              .map((z) => z.es)
              .sort()
              .join("|"),
          );
          t.positions.add(opts.indexOf(w));
          const first = !probed.has(v);
          probed.add(v);
          if (!first) repeats++;
          if (first && shown.has(v) && !p.fresh.includes(w) && n > 1) {
            warm++;
            if (c.refresh === "shown") gradedWarm++;
          }
          if (first && !shown.has(v) && n > 1) {
            cold++;
            coldRight += +ok;
            t.cold++;
            gaps.push(gap);
            if (c.due && c.due <= Date.now()) late.push((Date.now() - c.due) / day);
            if (gap >= 1) {
              delayed++;
              fromMemory += +retrieved;
              delayedRight += +ok;
              t.delayed++;
            }
          }
          // Immediate repetition only resets the last trace. At most one strength
          // change per item/pack, no access to application box or correct-answer history.
          if (first && !shown.has(v) && n > 1 && gap > 0.25) {
            t.h =
              ok && !(policy === "strict" && !retrieved)
                ? Math.min(365, t.h * gain)
                : Math.max(base * 0.65 * scale, t.h * 0.55);
          }
          t.last = Date.now();
          tick((kind === "find" || kind === "recap" ? 2600 : 7500) + (ok ? 0 : 2300));
          if (policy === "aid" && !first && ["recap", "find"].includes(kind))
            return { ok: true, guided: true };
          return { ok };
        };
        practice(p, predict);
        const { s, log } = session(id, p);
        while (!s.over) {
          const r = s.round(3, { speak: false }),
            { ok } = predict(r.mode, r.target, r.options, r.options.length, 0);
          s.answer(ok, 0, 0);
          if (s.correcting) s.advanceCorrection(10);
          s.tick(9);
        }
        if (detailed) {
          if (p.words.some((w) => st.rec(w.id).last >= packStart && st.rec(w.id).right + st.rec(w.id).wrong))
            sessionsWithGrade++;
          for (const w of p.fresh) {
            if (!p.asked.has(w.es)) unplayed.add(key(w));
            if (!p.first.get(w.es)?.right) missedNew.add(key(w));
          }
        }
        s.tick(1);
        wins += +log.result.win;
        comeback(id, log.result.win);
        tick(16000);
      }
      ms += Date.now() - begin;
      dry = data.size === before ? dry + 1 : 0;
      maxDry = Math.max(maxDry, dry);
      noNew += +(dry > 0);
    }
    news.push(data.size - before);
    const all = [...data.values()];
    const due = all
      .filter((t) => {
        const c = st.rec(t.w.id);
        return c.due > 0 && c.due <= Date.now();
      })
      .sort((a, b) => st.rec(a.w.id).due - st.rec(b.w.id).due);
    const past = (n) => due.filter((t) => Date.now() - st.rec(t.w.id).due > n * day);
    maxDue = Math.max(due.length, maxDue);
    if (![7, 30, 90, 365, ...(initial ? [45, 106, 107, 120] : [])].includes(d + 1)) continue;
    all.sort((a, b) => b.asked - a.asked);
    const total = (a) => a.reduce((n, t) => n + t.asked, 0),
      strong = (t) => learned(st.rec(t.w.id)) && st.rec(t.w.id).box >= 5;
    const group = (h) => {
      const a = all.filter((t) => hard.has(key(t.w)) === h);
      return [a.length, total(a), a.filter((t) => learned(st.rec(t.w.id))).length];
    };
    const row = [
      who,
      scale,
      seed,
      policy,
      d + 1,
      visits,
      packs,
      data.size - starts,
      st.metCount(),
      st.learnedCount(),
      st.strongCount(),
      countAtLeast(4),
      total(all),
      avg(all.map((t) => t.asked)),
      all[Math.floor(all.length * 0.05)]?.asked,
      all[0].asked,
      all[0].w.es,
      ...["hosts", "kinds", "sets"].map((k) => avg(all.map((t) => t[k].size))),
      avg(gaps),
      avg(late),
      cold,
      coldRight,
      delayed,
      delayedRight,
      all.filter((t) => !t.delayed).length,
      warm,
      gradedWarm,
      due.length,
      past(7).length,
      past(30).length,
      due.length ? round2((Date.now() - st.rec(due[0].w.id).due) / day) : 0,
      due[0]?.w.es ?? "-",
      all.filter((t) => {
        const c = st.rec(t.w.id);
        return !c.right && !c.wrong;
      }).length,
      all.filter((t) => t.asked > 20).length,
      ...group(true),
      ...group(false),
      noNew,
      maxDry,
      wins,
      maxDue,
      repeats,
      avg(all.map((t) => t.positions.size)),
      due.filter((t) => !st.rec(t.w.id).streak).length,
      past(30).filter(strong).length,
      all.filter((t) => strong(t) && t.kinds.size === 1).length,
      round2(ms / 36e5),
      news.slice(-30).reduce((s, n) => s + n, 0),
    ];
    if (detailed) {
      const zero = all.filter((t) => !st.rec(t.w.id).right && !st.rec(t.w.id).wrong);
      row.push(
        zero.filter((t) => Date.now() - t.born >= 30 * day).length,
        Math.floor(Math.max(0, ...zero.map((t) => (Date.now() - t.born) / day))),
        zero.filter((t) => !t.cold).length,
        zero.filter((t) => unplayed.has(key(t.w))).length,
        zero.filter((t) => missedNew.has(key(t.w))).length,
        fromMemory,
        swaps,
        sessionsWithGrade,
      );
    }
    if (row.length !== header.length) throw Error("columns");
    console.log(row.join("\t"));
  }
}
