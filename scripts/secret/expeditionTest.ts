import { strict as assert } from "node:assert";
import {
  newTrip,
  canVisit,
  advance,
  startRound,
  enterNext,
} from "../../src/quest/immersive";
import { studyChapter } from "../../src/quest/store";
import { chapterGame } from "./frontierTest";
import { Frontier } from "../../src/quest/secret/front";
import { PortalPanel } from "../../src/quest/secret/PortalPanel";
import { Travel, StreetMap } from "../../src/quest/secret/CityHud";
import { renderToStaticMarkup } from "react-dom/server";
export function expeditionChecks() {
  const defects: string[] = [];
  for (let n = 2; n <= 20; n++) {
    studyChapter(n);
    const t = newTrip(n),
      g = chapterGame(t);
    g.phase = "pull";
    g.age = 1.55;
    g.tick(0.03);
    const v = g.city as Frontier;
    v.inspect(g, "g");
    for (let i = 0; i < 32; i++) v.use(g, 0);
    if (v.remaining === 0) defects.push("lamp " + n);
    v.closePanel(g);
    if (n === 16) {
      t.flags.inner = t.flags.vent = 1;
      const duel = chapterGame(t);
      duel.phase = "fight";
      for (const hp of [97, 53, 17]) {
        duel.dragon = hp;
        (duel as any).prepare();
        if (![duel.attack, ...duel.pattern].includes(duel.weakness))
          defects.push("unreachable counter " + hp);
      }
    }
  }
  studyChapter();
  const t = newTrip(1);
  for (let n = 1; n <= 20; n++) {
    t.cleared = t.departure = true;
    const menu = renderToStaticMarkup(Travel({ trip: t }));
    if (n > 1 && !menu.includes('data-destination="1"'))
      defects.push("hidden destinations " + n);
    if (n < 20) {
      assert(advance(t, startRound(t, "camino-" + n)!, "won"));
      assert(enterNext(t));
    }
  }
  for (let origin = 1; origin <= 20; origin++) {
    const ready = structuredClone(t);
    if (origin !== 20)
      assert(
        advance(ready, startRound(ready, "camino-" + (20 + origin))!, "won"),
      );
    ready.departure = true;
    for (let to = 1; to <= 20; to++) {
      if (origin === to) continue;
      const trip = structuredClone(ready);
      assert(canVisit(trip, to));
      const road = "camino-" + (20 + to);
      for (const fail of ["lost", "quit"] as const) {
        assert(advance(trip, startRound(trip, road)!, fail));
        assert.equal(trip.chapter, origin);
        assert(trip.departure);
      }
      const ticket = startRound(trip, road)!;
      assert(!startRound(trip, road));
      assert(advance(trip, ticket, "won"));
      assert.equal(trip.chapter, to);
      assert(!trip.departure);
      assert(!advance(trip, ticket, "won"));
    }
  }
  assert.deepEqual(defects, []);
  worldChecks();
  testBoons();
}

import { places } from "../../src/quest/secret/places";
import { station, direction } from "../../src/quest/secret/encounters";
import { safePlaces, walk } from "../../src/quest/secret/trailEvents";
import { bookmark, reopen } from "../../src/quest/secret/bookmark";
import { breakable, tile } from "../../src/quest/secret/vault";
function enter(n: number, room = false) {
  const t = newTrip(n);
  studyChapter(n);
  if (room) {
    t.flags.district = t.flags.repaired = t.flags.vent = 1;
    t.done = t.discovered = t.assigned.slice();
  }
  const g = chapterGame(t);
  g.phase = "pull";
  g.age = 1.55;
  g.tick(0.03);
  if (room) t.flags.lit = t.deck.length;
  return { t, g, v: g.city as Frontier };
}
export function worldChecks() {
  const shapes = new Set<string>();
  let foes = 0,
    loot = 0,
    danger = 0,
    help = 0;
  for (let n = 1; n <= 20; n++) {
    for (const room of places[n] ? [false, true] : [false]) {
      const { t, g, v } = enter(n, room);
      assert(v);
      const fire = v.trail,
        good = safePlaces.includes(n);
      assert(fire.length > 0, "events " + n);
      assert.equal(new Set(fire.map((p) => p.x + "," + p.z)).size, fire.length);
      const chart = (sight: number) =>
        renderToStaticMarkup(StreetMap({ v, sight }));
      assert(!chart(0).includes("data-trail"));
      const visible = chart(45);
      assert.equal(
        visible.match(/data-trail/g)?.length,
        fire.length,
        "reveal the trail in " + n,
      );
      for (const event of fire) {
        const { v: site, g: player } = enter(n, room);
        const point = site.trail.find((p) => p.id === event.id)!;
        assert(site.floor(point.x, point.z));
        site.x = point.x;
        site.z = point.z;
        const coins = player.company.coins;
        if (point.kind === "ward") player.company.ward = true;
        if (point.kind === "heart") player.hp--;
        const life = player.hp;
        walk(site, player, 1);
        assert(site.flags[point.id], n + "/" + point.id);
        assert(
          !renderToStaticMarkup(StreetMap({ v: site, sight: 45 })).includes(
            'data-trail="' + point.id + '"',
          ),
        );
        if (point.kind === "ward") {
          assert(player.company.ward);
          assert(player.company.coins > coins, "spare shield must pay out");
          const empty = enter(n, room);
          empty.v.x = point.x;
          empty.v.z = point.z;
          walk(empty.v, empty.g, 1);
          assert(empty.g.company.ward);
        } else if (point.kind === "purse")
          assert.equal(player.company.coins, coins + 3);
        else if (point.kind === "heart") assert.equal(player.hp, life + 1);
        else {
          assert.equal(player.hp, life - 1);
          if (point.kind === "drop") assert.equal(site.z, site.respawn.z);
        }
        const after = [player.hp, player.company.coins];
        site.x = point.x;
        site.z = point.z;
        walk(site, player, 1);
        assert.deepEqual([player.hp, player.company.coins], after);
      }
      const p = fire[0];
      assert(v.floor(p.x, p.z));
      const hp = g.hp,
        before = g.company.coins;
      v.x = p.x;
      v.z = p.z;
      walk(v, g, 0.1);
      if (good) {
        assert.equal(g.company.coins, before + 3);
        walk(v, g, 0.5);
        assert.equal(g.company.coins, before + 3);
        help += fire.length;
      } else {
        assert.equal(g.hp, hp);
        assert(v.warningTrap);
        const { v: guarded, g: hero } = enter(n, room);
        guarded.x = p.x;
        guarded.z = p.z;
        hero.guard = true;
        walk(guarded, hero, 1);
        assert.equal(hero.hp, hp, "shielded on " + n);
        assert(guarded.flags[p.id]);
        walk(v, g, 0.9);
        assert.equal(g.hp, hp - 1);
        assert(v.flags[p.id]);
        assert(v.floor(v.x, v.z));
        danger += fire.length;
      }
      if (!room) continue;
      puzzleGraph(n);
      const layout = v.map.map((l) => l.replace(/[^#]/g, ".")).join("/");
      assert(!shapes.has(layout));
      shapes.add(layout);
      assert(v.place && v.place.name);
      assert(!v.hasKey);
      assert.equal(v.marks.filter((m) => "BGMX".includes(m.kind)).length, 20);
      assert.equal(v.marks.filter(breakable).length, 26);
      assert.equal(g.company.stops(g, v).length, 7);
      foes += 20;
      loot += 26;
      for (const m of v.marks) {
        if (m !== v.start) assert(v.path(m).length, "path " + n + " " + m.kind);
      }
      assert.equal(v.hasKey, false);
      for (const key of Object.keys(v.place.labels)) {
        const node = v.marks.find((m) => m.kind === key)!;
        assert(v.floor(node.x, node.z) && v.label(key));
      }
      const visit = (k: string, i = 0) => {
        const m = v.marks.find((m) => m.kind === k)!;
        v.x = m.x;
        v.z = m.z + tile * 0.32;
        v.yaw = 0;
        assert(v.floor(v.x, v.z));
        v.cooldown = 0.6; // The first visible tap after a saved game.
        assert.equal(v.close?.kind, k, "reachable action in " + n);
        v.act(g);
        assert.equal(v.panel, k);
        const step = station(n, k, v.memory);
        assert(step.choices[i], n + " " + k + " " + step.line);
        v.use(g, i);
        if (v.glint > 0 && g.company.word) {
          const markup = renderToStaticMarkup(
            PortalPanel({ g, v, close() {}, clear() {}, update() {} }),
          );
          assert(
            markup.includes('data-power="' + g.company.power + '"'),
            "show the effect of the word in " + n,
          );
        }
        v.closePanel(g);
        const snap = bookmark(g);
        assert(snap);
        const clone = structuredClone(t);
        const saved = reopen(snap, 1, clone);
        assert(saved, "reopen station " + n + " " + k);
        const next = chapterGame(clone);
        saved.resume(next);
        assert.deepEqual((next.city as Frontier).memory, v.memory);
        assert.equal(next.city?.x, v.x);
        assert.equal(next.company.word, g.company.word);
      };
      if (n === 5) {
        visit("a");
        assert(v.memory.dust);
      }
      if (n === 18) {
        visit("g");
        assert(v.paceFactor < 1);
      }
      if (n === 15) {
        visit("a");
        visit("d");
        visit("d");
        visit("d");
        assert.equal(v.memory.weight, 3);
        visit("d", 1);
        visit("q");
      }
      if (n === 17) {
        visit("g");
        visit("a", 1);
        visit("d");
      }
      if (n === 6) {
        visit("b");
        visit("b");
        assert(!v.memory.still);
      }
      if (n === 13) {
        visit("q");
      }
      for (let j = 0; j < 15 && !v.hasKey; j++) {
        const [k] = direction(n, v.memory);
        assert.equal(k, v.hintSite);
        assert(v.clue);
        visit(k, n === 5 && k === "a" ? 1 : 0);
      }
      assert(v.hasKey, "no exit in " + n);
      assert(v.memory.words > 0 && g.company.word);
      assert.equal(v.hintSite, "D");
      if (n === 7) {
        assert(v.paceFactor > 1);
        visit("e");
      }
      if (n === 6) visit("d");
      if (n === 5) visit("p");
      if (n === 18) visit("q");
      const end = v.exit;
      v.x = end.x;
      v.z = end.z + 1.2;
      v.cooldown = 0.6; // The first visible tap after a saved game.
      v.act(g);
      assert(v.exitTime > 0, "exit " + n);
      g.tick(0.04);
      g.leaveVault();
      assert.equal(g.phase, "cache");
      const another = enter(n, true);
      for (let i = 0; i < 16 && !another.v.hasKey; i++) {
        const k = another.v.hintSite;
        another.v.inspect(another.g, k);
        another.v.use(another.g, n === 5 && k === "a" ? 1 : 0);
        another.v.closePanel(another.g);
      }
      assert(another.v.hasKey, "hint only " + n);
      console.log(
        "district",
        n,
        places[n].name,
        "saved",
        t.room.words,
        "stops",
      );
    }
  }
  assert.equal(shapes.size, 8);
  studyChapter();
  console.log(
    "district totals",
    foes,
    loot,
    "pressure/refuge features",
    danger,
    help,
  );
}
if (import.meta.main) expeditionChecks();

// Trigger the combat states that the staff-only route is allowed to miss.
function testBoons() {
  for (const n of [5, 6, 7, 9, 13, 15, 17, 18]) {
    const run = (powered: boolean) => {
      const t = newTrip(n);
      t.flags.district = t.flags.vent = 1;
      t.room.done = 1;
      if (powered)
        Object.assign(t.room, {
          patient: 1,
          garden: 1,
          rescue: 1,
          a: 1,
          b: 1,
          ally: 1,
          cart: 1,
        });
      const g = chapterGame(t);
      g.phase = "fight";
      g.hp = 2;
      g.dragon = 80;
      g.pattern = [n === 13 ? "rest" : g.weakness];
      const control = g as unknown as {
        telegraph: () => void;
        damage: () => void;
      };
      control.telegraph();
      if (n === 6 || n === 9 || n === 15) {
        g.vent();
        assert(g.risingAir);
      }
      if (n !== 13) control.damage();
      return {
        warn: g.warn,
        hp: g.hp,
        damage: 80 - g.dragon,
        window: g.counter,
        rest: g.duration,
      };
    };
    const pair = run(false),
      extra = run(true);
    if (n === 5 || n === 6 || n === 18)
      assert(extra.hp > pair.hp, "protect or heal " + n);
    if (n === 7 || n === 17) assert(extra.warn > pair.warn, "warning " + n);
    if (n === 9) assert(extra.window > pair.window);
    if (n === 15 || n === 18)
      assert(extra.damage > pair.damage, "counter " + n);
    if (n === 13) assert(extra.rest > pair.rest);
  }
}

// Explore the state graph, including taking the bait, skipping stations and
// going back to undo a move. A hint must still lead out after every mistake.
function puzzleGraph(n: number) {
  type State = Record<string, number>;
  type Edge = [number, number];
  const canonical = (s: State) =>
    JSON.stringify(Object.entries(s).sort(([a], [b]) => a.localeCompare(b)));
  const states: State[] = [{}],
    ids = new Map([[canonical({}), 0]]);
  const hinted: Edge[] = [],
    all: Edge[] = [],
    rewards: Edge[] = [];
  const exits = new Set<number>();
  for (let from = 0; from < states.length; from++) {
    assert(from < 10000, "unbounded puzzle " + n);
    const s = states[from],
      next = direction(n, s)[0];
    if (s.done) exits.add(from);
    for (const k of Object.keys(places[n].labels)) {
      for (const action of station(n, k, s).choices) {
        if (action.disabled) continue;
        const moved = { ...s, ...action.changes },
          key = canonical(moved);
        if (!ids.has(key)) {
          ids.set(key, states.length);
          states.push(moved);
        }
        const to = ids.get(key)!;
        if (to === from) continue;
        all.push([from, to]);
        if (k === next) hinted.push([from, to]);
        if (action.gift) rewards.push([from, to]);
      }
    }
  }
  const ancestors = (targets: Set<number>, edges: Edge[]) => {
    let old = -1;
    while (old !== targets.size) {
      old = targets.size;
      for (const [from, to] of edges) if (targets.has(to)) targets.add(from);
    }
    return targets;
  };
  assert.equal(
    ancestors(exits, hinted).size,
    states.length,
    "stranded after a choice in " + n,
  );
  for (const [from, to] of rewards)
    assert(
      !ancestors(new Set([from]), all).has(to),
      "repeatable reward in " + n,
    );
  console.log("puzzle", n, states.length, "states", all.length, "actions");
}
