import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import {
  newTrip,
  advance,
  startRound,
  type Trip,
} from "../../src/quest/immersive";
import { Game } from "../../src/quest/secret/game";
import {
  planAdventure,
  journeyDoor,
  locks,
  type Lesson,
} from "../../src/quest/secret/lesson";
import {
  bookmark,
  reopen,
  cityBookmark,
} from "../../src/quest/secret/bookmark";
import { Frontier, operate, mechanisms } from "../../src/quest/secret/front";
import {
  titles,
  foes,
  gameNames,
  sceneLevel,
  interior,
  regions,
} from "../../src/quest/secret/chapters";
import { pictured } from "../../src/quest/pictureRequests";
import { pool, studyChapter } from "../../src/quest/store";
import { newCard } from "../../src/quest/srs";
import { lights, breakable } from "../../src/quest/secret/vault";
const clips = JSON.parse(
  readFileSync("public/voice-clips/manifest.json", "utf-8"),
).clips.narrator;
const voiced = (es: string) => !!clips[es];
const novice = () => newCard();
export function chapterGame(t: Trip) {
  const n = sceneLevel(t);
  const pack = planAdventure(
    pool().filter((w) => pictured(w, voiced) && w.es.length <= 21),
    novice,
    null,
    n,
    voiced,
    !t.flags.inner,
  );
  if (t.chapter > 1) journeyDoor(t, pack.rounds, pool(), novice, voiced);
  return new Game(
    { ...pack, audio: { say() {}, fx() {}, stop() {} } } as unknown as Lesson,
    { hero: "girl", gear: () => 0 },
    t,
  );
}
function finish(v: Frontier, g: Game, key: string) {
  v.inspect(g, key);
  const seen = new Set<number>(),
    work = [{ s: v.state, p: [] as number[] }];
  for (const { s, p } of work) {
    if (seen.has(s)) continue;
    seen.add(s);
    for (const i of mechanisms[v.machine].keys()) {
      const a = operate(v.machine, s, i, v.seed),
        path = [...p, i];
      if (a.solved) {
        for (const j of path) v.use(g, j);
        assert(v.already, "mechanism opens " + key + " in " + v.n);
        v.closePanel(g);
        return;
      }
      work.push({ s: a.value, p: path });
    }
  }
  assert.fail("unreachable mechanism " + key + " in " + v.n);
}
function step(g: Game) {
  g.phase = "pull";
  for (let i = 0; i < 108; i++) g.tick(1 / 60);
}
function riverSaveChecks() {
  const t = newTrip(20);
  const front = chapterGame(t);
  step(front);
  t.town = bookmark(front)!;
  t.flags.inner = 1;
  const river = chapterGame(t);
  step(river);
  const globals = { window: globalThis.window, document: globalThis.document };
  try {
    Object.assign(globalThis, {
      window: Object.assign(new EventTarget(), { setInterval: () => 0 }),
      document: new EventTarget(),
    });
    const detach = cityBookmark(t).attach(river);
    river.leaveVault();
    assert(t.summit && river.phase === "cache", "save beside the final scroll");
    river.phase = "lost";
    river.tries = -1;
    river.checkpoint!();
    assert(
      !t.replay && t.flags.inner === 1 && t.snapshot === t.summit,
      "a miss at the river should return directly to the boss",
    );
    const saved = cityBookmark(t).saved;
    assert(saved, "the river rematch must open");
    const next = chapterGame(t);
    saved.resume(next);
    assert.equal(next.phase, "cache");
    detach();
    const release = cityBookmark(t).attach(next);
    next.phase = "win";
    next.checkpoint!();
    assert(
      t.flags.promenade && t.town && !cityBookmark(t).saved,
      "the peaceful walk must preserve the original shore for Road 40",
    );
    release();
    const city = chapterGame(t);
    step(city);
    assert(
      city.city instanceof Frontier &&
        city.city.quiet &&
        !city.city.cuts.length,
      "peaceful city has no locked passages",
    );
  } finally {
    Object.assign(globalThis, globals);
  }
  console.log(
    "ok the river retries at the scroll and keeps the return shore separate from the peaceful city",
  );
}
function canalChecks() {
  const t = newTrip(1);
  const g = chapterGame(t);
  step(g);
  const v = g.city!;
  v.inspect(g, "b");
  assert(!v.hatch, "the tunnel must be under the flour crate");
  t.discovered.push("empuja");
  t.flags.wordb = 1;
  assert(v.hatch, "the cellar should open a real escape route");
  v.embark(g);
  assert(v.below && !v.close);
  for (let i = 0; i < 3; i++) {
    const side = v.crossed ? 1 - v.callSide : v.callSide;
    const wanted = v.callWord(g);
    assert(voiced(wanted.es) && wanted.emoji);
    v.steerBoat(g, 1 - side);
    assert(
      !v.sailing && t.flags.canal === i + 1,
      "the wrong sluice must not skip the gate",
    );
    v.steerBoat(g, side);
    assert(v.sailing);
    const snap = bookmark(g);
    const saved = reopen(snap, 1, JSON.parse(JSON.stringify(t)));
    assert(saved, "resume on the moving boat");
    for (let j = 0; j < 260; j++) g.tick(1 / 60);
    assert.equal(t.flags.canal, i + 2);
  }
  assert(!v.saveNeighbor(g), "the prisoner needs a tool");
  t.flags.cuerda = 1;
  assert(v.saveNeighbor(g));
  const gold = g.company.coins;
  assert(
    !v.saveNeighbor(g) && gold === g.company.coins,
    "no farming the same rescue",
  );
  v.land(g, true);
  assert(!v.below && v.floor(v.x, v.z) && v.z < 4 * 4.55);
  assert(
    !v.hasKey,
    "a shortcut cannot replace the three games and ventilation",
  );
  console.log(
    "ok three navigable sluices, interrupted crossing, rescue, field shortcut and original locks",
  );
}
export function frontChecks() {
  canalChecks();
  riverSaveChecks();
  assert(
    !readFileSync("src/quest/secret/scene.ts", "utf-8").includes(
      'if (!lake && p === "fight") boss.scale.y',
    ),
    "wyvern squash would stretch every new guardian",
  );
  assert.equal(new Set(foes.slice(1)).size, 20);
  assert.equal(new Set(titles.slice(1)).size, 20);
  for (let n = 2; n <= 20; n++) {
    studyChapter(n);
    const t = newTrip(n),
      g = chapterGame(t);
    step(g);
    const v = g.city;
    assert(v instanceof Frontier);
    assert.equal(
      v.label(""),
      "",
      "walking in empty space should not offer the first portal",
    );
    assert.equal(v.close, undefined, "start clear of a prop");
    assert.equal(t.deck.length, locks[n - 1]);
    assert.equal(new Set(t.deck.map((d) => d[0])).size, t.deck.length);
    assert.equal(regions[n].gates.length, t.assigned.length);
    assert(t.assigned.every((id) => !!gameNames[id]));
    assert.equal(g.company.stops(g, v).length, 7);
    assert(v.marks.filter((m) => "BGMX".includes(m.kind)).length >= 26);
    assert.equal(lights(g, v).length, 12);
    assert(v.marks.filter(breakable).length >= 36);
    for (const m of v.marks)
      if (m !== v.start)
        assert(v.path(m).length, "unreachable " + m.kind + " in " + n);
    assert(!v.hasKey);
    if (n === 2) {
      for (const a of [
        "step",
        "tie",
        "release",
        "tie",
        "turn",
        "pick",
        "fill",
        "step",
        "lower",
        "raise",
        "release",
        "open",
      ] as const)
        v.waterMove(g, a);
      assert(v.water.handle && v.water.causeway);
    } else {
      for (const k of ["d", "e"]) {
        v.inspect(g, k);
        v.use(g, 0);
        v.closePanel(g);
      }
      finish(v, g, "f");
      for (let i = 0; i < t.assigned.length; i++) finish(v, g, "abc"[i]);
    }
    while (v.remaining > 0) v.empower(g);
    assert.equal(v.hasKey, !t.assigned.length);
    for (const id of t.assigned) {
      const q = startRound(t, id);
      assert(q);
      assert(advance(t, q, "lost"));
    }
    v.sync();
    assert(v.hasKey);
    const s = bookmark(g);
    const saved = reopen(s, 1, JSON.parse(JSON.stringify(t)));
    assert(saved, "frontier cannot reopen " + n);
    const g2 = new Game({ ...saved.lesson, audio: g.audio }, g.outfit, t);
    saved.resume(g2);
    assert(g2.city?.hasKey);
    assert.deepEqual(g2.pack.rounds, g.pack.rounds);
    if (interior[n]) {
      t.flags.inner = 1;
      const deep = chapterGame(t);
      step(deep);
      assert(deep.vault && !deep.city);
      assert(
        reopen(bookmark(deep), sceneLevel(t), t),
        "inner dungeon restore " + n,
      );
    }
    studyChapter();
    console.log(
      "ok chapter " +
        n +
        " reachable, equipped, games, help, saved words and inner return",
    );
  }
}
export function duelChecks() {
  for (let n = 2; n <= 20; n++) {
    const t = newTrip(n);
    if (interior[n]) t.flags.inner = 1;
    t.flags.vent = 1;
    const g = chapterGame(t);
    g.phase = "scroll";
    g.z = 0.3;
    g.start();
    assert.equal(
      g.text.includes("Soy Apolión"),
      n === 20,
      "only the final adversary identifies himself as Apolión",
    );
    let once = false,
      last = 0,
      answered = false,
      timer = 0;
    for (; timer < 60 * 330; timer++) {
      const state = String(g.phase);
      if (state === "win" || state === "lost") break;
      if (state === "fight") {
        if (g.vision) g.dispel(g.mirrors.indexOf(g.sigil));
        if (g.beat < last) once = false;
        last = g.beat;
        const respond = g.attack !== "rest" && g.counter <= 0;
        g.guard =
          respond &&
          ["fire", "gale", "howl", "sand"].includes(g.attack) &&
          g.beat > 0.75;
        if (respond && !once && g.beat > 0.84) {
          once = true;
          if (g.attack === "tail") g.evade("up");
          if (g.attack === "bite" || g.attack === "arrows") g.evade("down");
          if (g.canVent) g.vent();
          else if (g.attack === "bomb" || g.attack === "charge")
            g.evade(g.x > 0 ? "left" : "right");
        }
        if (!respond && timer % 9 === 0) g.strike();
      }
      if (state === "finish" || state === "gate") g.strike();
      if (g.choosing && ["question", "challenge", "door"].includes(state)) {
        if (state === "question") answered = true;
        const goal = state === "question" ? g.pack.solution : g.clue.word;
        g.choose(g.options.findIndex((w) => w.id === goal.id));
      }
      g.tick(1 / 60);
    }
    assert.equal(String(g.phase), "win", "duel " + n + " " + g.dragon);
    assert(answered && g.unlocked === locks[n - 1]);
    console.log(
      "ok staff, scripture and " +
        g.unlocked +
        " locks at " +
        n +
        " in " +
        Math.round(timer / 60) +
        " simulated seconds",
    );
  }
}
if (import.meta.main) {
  frontChecks();
  duelChecks();
}
