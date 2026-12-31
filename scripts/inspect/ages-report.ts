// @ts-nocheck — Bun command line tool. Use the same criteria as the in-app counters.
import { BY_ID } from "../../src/quest/words";
import { learned, MASTERED_BOX } from "../../src/quest/srs";
import { readFileSync } from "node:fs";
// Read the persisted observations, never the robot's own estimate of familiarity.
const read = (path) => readFileSync(path, "utf8");
function totals(cards) {
  let met = 0,
    known = 0,
    strong = 0,
    right = 0,
    wrong = 0;
  for (const [id, c] of Object.entries(cards)) {
    if (!BY_ID[id]) continue;
    if (c.right > 0 || c.prepared) met++;
    if (learned(c)) {
      known++;
      if (c.box >= MASTERED_BOX) strong++;
    }
    right += c.right || 0;
    wrong += c.wrong || 0;
  }
  return { met, known, strong, right, wrong };
}
// See box.ts. Full phones move entries to the copies store. If the phone
// stopped midway through a write, let the app reconcile it before certifying.
export function readYearEntry(origin, key) {
  const name = "palabra.quest." + key + ".v1";
  const small = origin.localStorage.find((v) => v.name === name)?.value;
  const copies = origin.indexedDB
    ?.find((v) => v.name === "palabra-keep")
    ?.stores.find((v) => v.name === "copies");
  const big = copies?.records.find((v) => v.key === "over|" + name)?.value;
  if (small == null && big == null) throw Error("missing " + name);
  if (small != null && big != null && big !== small)
    throw Error("conflicting copies of " + name);
  return JSON.parse(small ?? big);
}
function report(path) {
  const rows = read(path)
    .trim()
    .split("\n")
    .map((s) => JSON.parse(s));
  const id = path.split("/").pop().split(".")[0],
    save = JSON.parse(read(path.replace(/[^/]+$/, "state-" + id + ".json")));
  const records = rows.filter((v) => v.record);
  const visits = rows.filter((v) => v.name && v.did && !v.fault);
  const ended = !!rows.at(-1).end;
  const faults = rows.filter((v) => v.fault).map((v) => v.fault);
  const games = {},
    roads = {},
    events = {},
    retries = [],
    series = [],
    cards = {};
  const delay = [7, 30].map((days) => ({ days, clean: 0, attempts: 0 }));
  let longest = 0,
    previous = 0,
    minutes = 0,
    finished = null,
    last = 0,
    lost = 0;
  function count(key) {
    events[key] = (events[key] || 0) + 1;
  }
  for (const [i, v] of visits.entries()) {
    const r = records[i],
      day = v.day + 1;
    if (r?.day !== v.day || r.record !== v.name || v.stops == null)
      throw Error("missing or mismatched observation " + path + " " + day);
    longest = Math.max(longest, day - previous - 1);
    previous = day;
    if (v.dead) count("unclean exit");
    for (const a of v.did) {
      if (typeof a === "string") {
        count(a);
        continue;
      }
      if (a.left) {
        count(a.left === "lesson" ? "left lesson" : "left play");
        continue;
      }
      if (a.road == null && !a.id) continue;
      const road = a.road != null;
      // Earlier traces used the furthest station as the index on replay.
      // Keep those attempts, but never invent a 41st road.
      const key = road
        ? a.road > 40
          ? "Road replay"
          : "Road " + a.road
        : a.id + " " + a.level;
      const item = ((road ? roads : games)[key] ??= {
        won: 0,
        lost: 0,
        skipped: 0,
        streak: 0,
        worst: 0,
      });
      if (road ? a.won : a.win) {
        item.won++;
        item.streak = 0;
      } else if (road ? a.lives === 0 : a.ended) {
        item.lost++;
        lost++;
        item.streak++;
        if (item.streak > item.worst) {
          item.worst = item.streak;
          item.day = day;
        }
      } else item.skipped++;
    }
    minutes += r.ms / 60000;
    for (const [k, c] of Object.entries(r.changed)) {
      const old = cards[k];
      if (
        BY_ID[k] &&
        old?.right > 0 &&
        (c.right > old.right || c.wrong > old.wrong)
      ) {
        for (const b of delay)
          if (c.last - old.last >= 86400000 * b.days) {
            b.attempts++;
            if (c.right > old.right && c.wrong === old.wrong) b.clean++;
          }
      }
      cards[k] = c;
    }
    last = totals(cards);
    if (!finished && v.route === 40 && v.stops === 123) finished = day;
    series.push({ day, stop: v.route + 1, lamps: v.stops, ...last });
  }
  const stored = (k) => readYearEntry(save.phone.origins[0], k);
  const s = stored("save"),
    endCards = stored("mastery");
  if (
    ended &&
    (save.day !== 364 ||
      records.length !== visits.length ||
      visits[0].day !== 0 ||
      new Set(visits.map((v) => v.day)).size !== visits.length)
  )
    throw Error("incomplete year " + path);
  const final = ended ? totals(endCards) : last;
  const confirmed =
    ended &&
    s.route === 40 &&
    Object.keys(s.stops).length === 41 &&
    Object.values(s.stops).every((n) => n === 3);
  if (ended && Boolean(finished) !== confirmed)
    throw Error("completion and save disagree " + path);
  const summary = (items) => {
    const pairs = Object.entries(items);
    for (const [key, a] of pairs) if (a.worst) retries.push({ key, ...a });
    return {
      distinct: pairs.length,
      won: pairs.reduce((n, [, a]) => n + a.won, 0),
      lost: pairs.reduce((n, [, a]) => n + a.lost, 0),
      skipped: pairs.reduce((n, [, a]) => n + a.skipped, 0),
      cleared: pairs.filter(([, a]) => a.won > 0).length,
    };
  };
  const gamesPlayed = summary(games),
    roadsPlayed = summary(roads);
  if (roads["Road replay"]?.won) roadsPlayed.cleared--;
  if (roads["Road replay"]) roadsPlayed.distinct--;
  retries.sort((a, b) => b.worst - a.worst || b.lost - a.lost);
  return {
    id,
    day: save.day + 1,
    ended,
    confirmed,
    finished,
    visits: visits.length,
    first: series[0],
    final,
    matched: ended && JSON.stringify(final) === JSON.stringify(last),
    longest,
    minutes: Math.round(minutes),
    games: gamesPlayed,
    roads: roadsPlayed,
    events,
    delay,
    lost,
    retries,
    faults,
    found: rows.at(-1).found,
    series,
  };
}
if (import.meta.main)
  console.log(JSON.stringify(process.argv.slice(2).map(report)));
