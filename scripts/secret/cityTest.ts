import { strict as assert } from "node:assert";
import { readFileSync, existsSync } from "node:fs";
import { City, cityPlan, sites } from "../../src/quest/secret/city";
import {
  advance,
  newTrip,
  roadNumber,
  schemes,
  startRound,
} from "../../src/quest/immersive";
import { GAMES } from "../../src/quest/games";
import { Game, boxZ } from "../../src/quest/secret/game";
import { planAdventure, type Lesson } from "../../src/quest/secret/lesson";
import { pool } from "../../src/quest/store";
import { newCard } from "../../src/quest/srs";
import { bookmark, reopen } from "../../src/quest/secret/bookmark";
import { lights, breakable } from "../../src/quest/secret/vault";
import { Pace } from "../../src/quest/secret/quality";
export function cityChecks() {
  const clips = JSON.parse(
    readFileSync("public/voice-clips/manifest.json", "utf-8"),
  ).clips.narrator;
  const voiced = (word: string) =>
    !!clips[word] && existsSync("public/voice-clips/" + clips[word]);
  for (const [, word] of Object.values(sites))
    assert(voiced(word), "city audio missing for " + word);
  assert.deepEqual(schemes.flat().sort(), GAMES.map((g) => g.id).sort());
  assert.deepEqual(
    schemes.map((a) => a.length),
    [...Array(18).fill(3), 1, 0],
  );
  for (let n = 1; n <= 20; n++) {
    assert.equal(roadNumber(n, false), n);
    assert.equal(roadNumber(n, true), 20 + n);
  }
  for (const order of [
    [0, 1, 2],
    [0, 2, 1],
    [1, 0, 2],
    [1, 2, 0],
    [2, 0, 1],
    [2, 1, 0],
  ]) {
    const trip = newTrip(1);
    for (const i of order) {
      const id = schemes[0][i];
      assert(!startRound(trip, id));
      trip.discovered.push(id);
      const q = startRound(trip, id)!;
      assert(q);
      assert(advance(trip, q, "quit"));
      assert(!trip.done.includes(id));
      const t = startRound(trip, id)!;
      assert(advance(trip, t, i ? "won" : "lost"));
      assert(!advance(trip, t, "lost"));
    }
    assert.equal(trip.done.length, 3);
    trip.replay = true;
    const id = schemes[0][order[1]];
    advance(trip, startRound(trip, id)!, "quit");
    assert(trip.replay);
    advance(trip, startRound(trip, id)!, "lost");
    assert(!trip.replay);
  }
  const v = new City(newTrip(1));
  assert(cityPlan.every((x) => x.length === v.width));
  assert(v.marks.filter((m) => "BGM".includes(m.kind)).length >= 20);
  for (const m of v.marks) {
    if (m !== v.start)
      assert(v.path(m)?.length, "unreachable " + m.kind + " " + m.index);
  }
  assert.equal(v.boardEnabled, false, "an idle city has no active word");
  const candle = v.marks.find((m) => m.kind === "g")!;
  assert(v.solid(candle.x, candle.z), "camera cannot enter the candle");
  v.flags.g = 1;
  assert(!v.solid(candle.x, candle.z), "taking the candle clears its pedestal");
  for (const [x, z, id] of [
    [14, 16, "empuja"],
    [8, 11, "u"],
  ] as const) {
    assert(!v.floor(x * 4.55, z * 4.55));
    if (id === "u") v.flags.u = 1;
    else v.trip.discovered.push(id);
    v.sync();
    for (const col of [x - 1, x, x + 1])
      assert(
        v.floor(col * 4.55, z * 4.55),
        "a shortcut must change the walkable street",
      );
  }
  for (const lose of [false, true]) {
    const town = newTrip(1);
    const pack = {
      ...planAdventure(pool(), () => newCard(), null, 1, voiced, true),
      audio: { say() {}, fx() {}, stop() {} },
    } as unknown as Lesson;
    const game = new Game(pack, { hero: "girl", gear: () => 0 }, town);
    game.phase = "pull";
    const tick = (n = 1) => {
      for (let i = 0; i < n; i++) game.tick(1 / 60);
    };
    tick(118);
    const district = game.city!;
    assert(district);
    assert.equal(district.hintSite, "g");
    // Keep the city above the encounter, breakable and treasure counts
    // of the old ravine (33 / 28 / 19) and castle (37 / 32 / 19).
    const foes = district.marks.filter((m) => "BGMXF".includes(m.kind));
    assert(foes.length > 37 && new Set(foes.map((m) => m.kind)).size >= 5);
    assert(district.marks.filter(breakable).length > 32);
    assert(lights(game, district).length > 19);
    assert.equal(game.company.stops(game, district).length, 8);
    const old = JSON.parse(bookmark(game)!);
    assert.equal(old.room.done.length, 73 + district.extraSites);
    old.room.done.length = 73;
    old.room.done[41] = true;
    assert(
      reopen(JSON.stringify(old), 1, town),
      "preserve the original city save",
    );
    const met = new Set<string>();
    for (const id of "gfecadb") {
      district.inspect(game, id);
      assert(district.boardEnabled);
      const b = district.board(game);
      assert(voiced(b.word.es) && b.choices.every((w) => w.emoji));
      met.add(b.word.id);
      district.answer(game, b.choices.indexOf(b.word));
      assert.equal(game.company.word, b.word.es);
      if (id === "f") {
        district.use(game, 0);
        assert(!town.flags.vent);
      } else {
        if (id === "a" || id === "b") district.use(game, 0);
        district.use(game, id === "c" ? district.weak : id === "a" ? 1 : 0);
      }
      district.closePanel(game);
    }
    assert.equal(new Set(town.discovered).size, 3);
    assert(!district.hasKey);
    district.inspect(game, "f");
    district.use(game, 0);
    district.use(game, 0);
    district.closePanel(game);
    for (const id of town.discovered)
      advance(town, startRound(town, id)!, "lost");
    assert(district.hasKey && met.size === 7);
    assert.equal(district.hintSite, "D");
    assert(
      pack.rounds.slice(boxZ.length).every((b) => met.has(b.word.id)),
      "all novice door answers were taught in the city",
    );
    district.inspect(game, "c");
    district.climb(game);
    assert(district.above);
    for (const x of [6, 11, 16]) {
      district.x = x * 4.55;
      district.light(game);
      district.light(game);
    }
    assert.equal(district.fireCount, 3);
    district.descend(game);
    assert(!district.above);
    // Helping can pay off even if the player already met Evangelista.
    const doSite = (k: string, i = 0) => {
      district.inspect(game, k);
      district.use(game, i);
      district.closePanel(game);
    };
    for (const piece of district.bronze) {
      const m = district.marks.find((m) => m.index === piece && breakable(m))!;
      district.x = m.x;
      district.z = m.z + 1.4;
      district.yaw = 0;
      district.cooldown = 0;
      district.act(game);
      assert(m.done);
    }
    assert.equal(district.shards, 4);
    doSite("r");
    assert(
      town.flags.alarm &&
        district.marks.filter((m) => m.kind === "F").every((m) => m.done),
    );
    const bonus = game.company.coins;
    doSite("r");
    assert.equal(game.company.coins, bonus);
    if (lose) doSite("h");
    doSite("p");
    doSite("q", 1);
    game.hp = game.skills.lives + game.bonus;
    doSite("h");
    assert(!town.flags.meal);
    game.hp = 1;
    doSite("h");
    assert.equal(
      game.hp,
      3,
      "Piedad saves bread regardless of discovery order",
    );
    game.hp = 1;
    doSite("h");
    assert.equal(game.hp, 1);
    game.hp = 3;
    doSite("s");
    doSite("w");
    assert(!town.flags.s && !town.flags.w);
    for (const [col, row, word] of [
      [8, 15, "cuerda"],
      [16, 19, "martillo"],
    ] as const) {
      const m = district.marks.find(
        (m) => m.index === row * 23 + col && "VH".includes(m.kind),
      )!;
      district.x = m.x;
      district.z = m.z + 1.42;
      district.yaw = 0;
      district.cooldown = 0;
      district.act(game);
      assert(m.done && town.flags[word] && voiced(word));
      assert.equal(game.company.word, word);
      const g2 = new Game(pack, game.outfit, town);
      reopen(bookmark(game), 1, town)!.resume(g2);
      assert.equal(
        g2.company.word,
        word,
        "found tool retains its power after reload",
      );
    }
    doSite("s");
    doSite("w");
    assert(town.flags.w && town.flags.s);
    const restored = reopen(bookmark(game), 1, town);
    assert(restored);
    district.x = district.exit.x;
    district.z = district.exit.z + 2;
    district.cooldown = 0;
    district.act(game);
    tick(108);
    assert.equal(String(game.phase), "cache");
    let last = 0,
      acted = false,
      blocked = false,
      read = false,
      finished = false;
    for (let i = 0; i < 150 * 60; i++) {
      const phase = String(game.phase);
      if (phase === "win" || phase === "lost") break;
      if (phase === "scroll") {
        game.start();
        read = true;
      }
      if (phase === "gate" || phase === "cache" || phase === "finish")
        game.strike();
      if (phase === "fight") {
        if (game.beat < last) acted = false;
        last = game.beat;
        const answer = game.attack !== "rest" && game.counter <= 0;
        game.guard = answer && game.attack === "fire" && game.beat > 0.75;
        if (answer && !acted && game.beat > 0.84) {
          acted = true;
          if (game.attack === "tail") game.evade("up");
          if (game.attack === "bite") game.evade("down");
          if (game.attack === "bomb")
            assert(
              game.warn >= 2.59,
              "restored bell must warn of a dive early",
            );
          if (game.attack === "bomb" && !lose) {
            game.vent();
            assert(game.risingAir);
            assert(!game.canVent);
          } else if (game.attack === "bomb")
            game.evade(game.x > 0 ? "left" : "right");
        }
        if (game.parry > 0) blocked = true;
        if (!answer && i % 9 === 0) game.strike();
      }
      if (
        (phase === "question" || phase === "challenge" || phase === "door") &&
        game.choosing
      ) {
        const right = game.options.indexOf(
          phase === "question" ? pack.solution : game.clue.word,
        );
        assert(right >= 0);
        if (phase === "question") finished = true;
        game.choose(lose && phase === "door" ? (right + 1) % 3 : right);
      }
      tick();
    }
    assert.equal(String(game.phase), lose ? "lost" : "win");
    assert(read && finished && blocked);
    if (!lose) {
      assert.equal(game.unlocked, 7);
      town.departure = true;
      assert(!startRound(town, "camino-21"));
      advance(town, startRound(town, "camino-1")!, "won");
      assert.equal(town.unlock, 2);
      advance(town, startRound(town, "camino-21")!, "won");
      assert(town.returning && !town.departure);
    }
  }
  const p = new Pace();
  for (let i = 0; i < 190; i++) p.tick(44);
  assert.equal(p.tier, 4);
  console.log(
    "ok city route, registered games, roads, six orders, replay and slow device",
  );
}
if (import.meta.main) cityChecks();
