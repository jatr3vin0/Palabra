import { crossing as L } from "../../src/quest/spoken";
import { Scene, Texture, Vector3, InstancedMesh, Matrix4 } from "three";
import { effects } from "../../src/quest/secret/props";
import { readFileSync } from "node:fs";
import {
  validPosition,
  fieldLines,
  options,
  switchTool,
  nextMove,
  initial,
  goal,
  type Tool,
} from "../../src/quest/secret/fieldPuzzles";
import { routeClips } from "../../src/quest/secret/directions";
import { Game } from "../../src/quest/secret/game";
import { Vault, tile } from "../../src/quest/secret/vault";
import { reopen, bookmark } from "../../src/quest/secret/bookmark";
import { pool } from "../../src/quest/store";
import { newCard } from "../../src/quest/srs";
import { planAdventure, type Lesson } from "../../src/quest/secret/lesson";
import { Harbor } from "../../src/quest/secret/port";
import { Hollow } from "../../src/quest/secret/hollow";
import { Fair } from "../../src/quest/secret/fair";
import { River } from "../../src/quest/secret/river";
import { Dream } from "../../src/quest/secret/dream";
import { Ravine } from "../../src/quest/secret/ravine";
import { patron } from "../../src/quest/secret/pass";
import { womanCut } from "../../src/quest/secret/peregrinas";
import { voices11 as V } from "../../src/quest/secret/gardenPlan";

function tryGarden(pack: Lesson, check: (v: boolean, name: string) => void) {
  const ui = readFileSync("src/quest/secret/Crossing.tsx", "utf8");
  const recordings = JSON.parse(readFileSync("public/voice-clips/manifest.json", "utf8")).clips.narrator;
  check(
    patron[10] === "esperanza" &&
      readFileSync("public/hero/cast/" + patron[10] + ".webp").length > 0 &&
      ui.includes("K.castle,story.esperanza") &&
      ui.includes('"X","XI"'),
    "11 Hopeful at the portal, spoken introduction and XI medal",
  );
  check(
    Object.values(V).every(
      (t) => t === V.light || t === V.wake
        ? !!womanCut(t, "esperanza")
        : recordings[t] && readFileSync("public/voice-clips/" + recordings[t]).length > 0,
    ),
    "11 local recordings for every new utterance",
  );
  const css = readFileSync("src/quest/secret/garden.css", "utf8").replace(/\s/g, "");
  check(
    /\.sw-vision>div\{[^}]*display:flex/.test(css) && css.includes("justify-content:center"),
    "11 knight sigils share a row even with global flex buttons in landscape",
  );
  const lesson = { ...planAdventure(pool(), () => newCard(), "salmo", 11), audio: pack.audio };
  const fresh = () => new Game(lesson, { hero: "girl", gear: () => 0 });
  const g = fresh(),
    v = new Dream(false, lesson);
  g.vault = v;
  g.round = 1;
  g.phase = "vault";
  g.startRoute();
  const advance = (n: number) => {
    for (let i = 0; i < n * 50; i++) g.tick(0.02);
  };
  const hp = g.hp;
  advance(2);
  g.hidden = true;
  advance(40);
  g.hidden = false;
  g.paused = true;
  advance(32);
  g.paused = false;
  check(v.seconds === 26 && hp === g.hp, "11 pause and phone interruptions never cost time");
  v.readingMap = true;
  advance(12);
  v.readingMap = false;
  check(v.seconds === 26 && hp === g.hp, "11 studying the wide map is safe");
  v.wake(g);
  const start = g.hp;
  advance(25);
  check(v.night > 0.85 && start === g.hp, "11 dark before the first heart");
  advance(1.5);
  check(g.hp === start - 1, "11 at 26s exactly one heart is at stake");
  advance(5);
  check(g.hp === start - 2, "11 five more seconds cost another");
  const restored = fresh();
  reopen(bookmark(g), 11)?.resume(restored);
  check(restored.dream?.seconds === v.seconds, "11 the timer survives continuing");
  {
    const busy = { ...pack.audio, busy: true, dialogueBusy: true };
    const run = new Game({ ...lesson, audio: busy as Lesson["audio"] }, {hero:"boy",gear:()=>0});
    const lane = new Dream(false,lesson);
    run.vault=lane; run.phase="vault"; run.startRoute();
    lane.clock=10;
    lane.trade=lane.routeMarks[0].find(m=>m.kind==="e");
    lane.bargain(run,true);
    for(let i=0;i<81;i++)run.tick(.02);
    check(run.speaker==="esperanza" && run.text==="¡Un corazón para ti!",
      "11 help with the next puzzle waits for the heart response to finish");
  }
  const coin = v.routeMarks[3].find((m) => m.kind === "d")!;
  v.trade = coin;
  v.coins = 0;
  v.bargain(g, true);
  check(
    coin.done && v.coins === 7 && v.seconds <= 6,
    "11 Bubble gives seven coins in exchange for wakefulness even to a penniless pilgrim",
  );
  v.trade = v.routeMarks[7].find((m) => m.kind === "d");
  v.bargain(g, false);
  check(v.ward && v.seconds === 26, "11 resisting a second bower gives a ward and clears sleep");
  for (const flip of [false, true]) {
    const w = new Dream(flip, lesson);
    check(
      w.marks.filter((m) => m.kind === "Z").length === 12 &&
        w.marks.filter((m) => "GBXM".includes(m.kind)).length >= 38,
      "11 twelve hidden stars, thirty-eight or more creatures, mirrored " + flip,
    );
    check(
      w.marks.filter((m) => m.kind === "L").length === 5 && w.map.join("").split(":").length === 11,
      "11 five lamp shortcuts, mirrored " + flip,
    );
  }
  const prayer = fresh(),
    road = new Dream(true, lesson);
  prayer.phase = "vault";
  prayer.round = 1;
  prayer.vault = road;
  prayer.startRoute();
  road.remaining = 7;
  road.answer(prayer);
  check(
    road.remaining === 26 && road.calls === 0 && road.ward && road.hintTime > 0,
    "11 talking to Hopeful pushes back the mist, protects you and uncovers the cove",
  );
  road.clock = 9;
  prayer.tick(0.025);
  check(prayer.text === V.light, "11 Hopeful can finish speaking while a piece is active");
  road.remaining = 7;
  road.answer(prayer);
  check(road.remaining === 7 && road.calls === 0, "11 one voice cannot be spammed");
  const reload = fresh();
  reopen(bookmark(prayer), 11)?.resume(reload);
  check(reload.dream?.calls === 0, "11 continuing never generates extra rescues");
  check(
    ui.includes("marks.filter(m=>") && ui.includes("map(m=>g.castle?.isPart(m)?"),
    "9–11 map omits unexposed secrets and used supplies before choosing a shape",
  );
  for (const flip of [false, true]) {
    const side = fresh(),
      isles = new Dream(flip, lesson);
    side.phase = "vault";
    side.round = 1;
    side.vault = isles;
    side.startRoute();
    let coves = 0,
      doors = 0;
    for (const group of isles.routeMarks) {
      const lamp = group.find((m) => m.kind === "L");
      if (lamp) {
        const row = isles.row(isles.area(lamp)) - 5;
        const wasClosed = !isles.floor(isles.start.x, row * tile);
        isles.x = lamp.x;
        isles.z = lamp.z;
        isles.cooldown = 0;
        isles.act(side);
        if (wasClosed && lamp.done && isles.floor(isles.start.x, row * tile)) doors++;
      }
      const wall = group.find((m) => m.kind === "W");
      const item = group.find((m) => m.kind === "Z");
      if (!wall || !item) continue;
      isles.x = wall.x;
      isles.z = wall.z;
      isles.cooldown = 0;
      isles.hintTime = 0;
      const sealed =
        isles.hidden(item.x, item.z) && !isles.floor(wall.x + Math.sign(item.x - wall.x) * tile, wall.z);
      isles.act(side);
      const open = wall.done && isles.travel(item);
      isles.target = [];
      isles.cooldown = 0;
      isles.x = item.x;
      isles.z = item.z;
      isles.act(side);
      if (sealed && open && item.done) coves++;
    }
    check(
      coves === 12 && isles.secrets === 12 && side.feathers === 3,
      "11 both sides of every secret wall " + flip + " " + coves,
    );
    check(doors === 5, "11 all five lanterns physically raise their sunken causeways " + flip);
  }
  const duel = fresh();
  duel.phase = "fight";
  duel.dragon = 65;
  duel.tick(0.02);
  check(
    duel.vision && duel.veils === 1 && duel.dragon === 67 && duel.text === V.crown,
    "11 first dream interrupts combat at two thirds",
  );
  const wrong = duel.mirrors.indexOf(2);
  const blocks = duel.blocks;
  duel.dispel(wrong);
  duel.dispel(wrong);
  check(
    duel.vision && duel.mirrors[wrong] === -1 && duel.blocks === blocks - 1,
    "11 a shattered decoy cannot charge twice",
  );
  const saved = fresh();
  reopen(bookmark(duel), 11)?.resume(saved);
  check(
    saved.vision && saved.text === V.crown && saved.mirrors.join() === duel.mirrors.join(),
    "11 restore the illusion without reshuffling",
  );
  duel.dispel(duel.mirrors.indexOf(0));
  duel.dragon = 32;
  for (let frame = 0; frame < 10; frame++) duel.tick(0.02);
  check(duel.vision && duel.text === V.bell, "11 next dream calls for the bell");
  duel.dispel(duel.mirrors.indexOf(1));
  check(!duel.vision && duel.attack === "rest" && duel.counter > 1, "11 both visions grant a real opening");
}
export function exerciseRoutes(pack: Lesson, check: (v: boolean, name: string) => void) {
  tryGarden(pack, check);
  {
    const scene = new Scene(),
      fx = effects(scene, new Texture()),
      eye = new Vector3(0, 1, 0);
    fx.blast(0, 1, 0, 0xffd570, true, true);
    fx.step(0.01, eye);
    const chips = scene.children.find((o) => o instanceof InstancedMesh) as InstancedMesh;
    const transform = new Matrix4();
    let clear = true;
    for (let i = 0; i < chips.count; i++) {
      chips.getMatrixAt(i, transform);
      clear &&= transform.getMaxScaleOnAxis() < 0.1;
    }
    check(clear, "falling pottery never fills the camera or hides the recovered piece");
  }
  const recordings = JSON.parse(readFileSync("public/voice-clips/manifest.json", "utf8")).clips.narrator;
  check(
    readFileSync("src/quest/secret/lesson.ts", "utf8").includes("Object.values(fieldLines)") &&
      Object.values(fieldLines).every(
        (line) =>
          routeClips.has(line) ||
          (recordings[line] && readFileSync("public/voice-clips/" + recordings[line]).length > 0),
      ),
    "field instructions have local audio and are included in preloading",
  );
  for (const tool of ["glass", "stone", "wheel"] as Tool[])
    for (let p = 0; p < 3; p++) {
      const start = initial(tool, p);
      const states = new Set([start]);
      let fair = !goal(tool, p, start);
      for (const state of states) {
        if (goal(tool, p, state)) continue;
        for (let i = 0; i < options(tool, p); i++) states.add(switchTool(tool, p, state, i));
        let n = state,
          moves = 0;
        while (!goal(tool, p, n) && moves < 24) {
          const i = nextMove(tool, p, n);
          if (i < 0 || i >= options(tool, p)) break;
          n = switchTool(tool, p, n, i);
          moves++;
        }
        fair &&= goal(tool, p, n) && (state !== start || moves >= 3);
      }
      for (let code = 0; code < 64; code++)
        fair &&= validPosition(tool, p, code) === (states.has(code) && !goal(tool, p, code));
      check(
        fair,
        tool +
          " " +
          p +
          " takes at least three moves and can recover from every reachable position (" +
          states.size +
          ")",
      );
    }
  {
    const heard: string[] = [];
    const audio = { ...pack.audio, say: (t: string) => heard.push(t) } as unknown as Lesson["audio"];
    const g = new Game({ ...pack, audio, level: 2 }, { hero: "boy", gear: () => 0 });
    g.phase = "vault";
    g.vault = new Harbor(false, false, false, false, false);
    g.startRoute();
    for (const text of [L.follow, fieldLines.jar, fieldLines.box]) {
      heard.length = 0;
      for (let i = 0; i < 6; i++) {
        g.cue(text);
        g.cue("");
      }
      g.cue(text);
      g.repeat();
      check(
        heard.length === 2 && heard.every((t) => t === text),
        "only the first automatic call and deliberate replay speak " + text,
      );
    }
  }
  for (const flip of [false, true])
    for (const level of [1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 12])
      for (let hall = 1; hall <= (level === 1 ? 3 : 1); hall++) {
        const lesson = {
          ...planAdventure(pool(), () => newCard(), [5, 9].includes(level) ? "efesios" : "salmo", level),
          audio: pack.audio,
        };
        const g = new Game(lesson, { hero: "boy", gear: () => 0 });
        const v =
          level === 1
            ? new Vault(hall, flip, flip)
            : level === 12 ? new River(flip,lesson) : level === 11
              ? new Dream(flip, lesson)
              : level === 9
                ? new Ravine(flip, lesson)
                : level === 8
                  ? new Fair(flip, lesson)
                  : level === 7
                    ? new Hollow(flip)
                    : new Harbor(flip, level === 3, level === 4, level >= 5, level === 6);
        g.vault = v;
        g.round = hall;
        g.phase = "vault";
        g.startRoute();
        const route = v.route!;
        const tag = level + "." + hall + " " + flip;
        const clear = (x: number, z: number) => v.map[z][flip ? v.width - 1 - x : x] === ".";
        check(
          route.sites.every(([, , a, b, c, d]) => clear(a, b) && clear(c, d)),
          tag + " stands clear of walls, enemies and stalls",
        );
        const echoes: number[] = [];
        let actionable = true;
        let saved = true,
          handled = 0,
          separated = true,
          oldState = "";
        const dt = flip ? 0.065 : 0.05;
        let run = 0,
          longest = 0,
          time = 0,
          fights = 0,
          prior = "",
          moved = 0;
        const pt = (m: Vault) => [Math.round(m.x / tile), Math.round(m.z / tile)].join(",");
        for (let i = 0; i < 50000 && g.vault; i++) {
          if ((route.packed || route.done) && oldState !== JSON.stringify(route.save()) && !v.foe) {
            oldState = JSON.stringify(route.save());
            const after = new Game(lesson, g.outfit);
            reopen(bookmark(g), level)?.resume(after);
            saved &&= oldState === JSON.stringify(after.vault?.route?.save());
            if (route.open) saved &&= after.field?.open === true && after.field.hint === -1;
          }
          if (v.foe) {
            g.guard = v.enemyTime > 1.12 && !v.hit;
            if (!g.guard && i % 7 === 0) g.strike();
          } else if (g.field?.open) {
            const r = g.field;
            r.help(g);
            r.turn(g, r.hint);
            if (!r.open) handled++;
          } else if (g.seal) {
            if (!g.seal.busy && g.age > 0.4) {
              g.operate("hint");
              g.operate(g.seal.hinted);
            }
          } else if (g.puzzle) {
            if (g.choosing) g.choose(g.options.indexOf(g.clue.word));
          } else if (g.harbor?.device) {
            if (g.lock <= 0 && g.age > 0.32) {
              g.harbor.operate(g, "hint");
              g.harbor.operate(g, g.harbor.hinted);
            }
          } else if (g.fair?.trial) {
            if (g.fair?.trial.ready || g.fair?.trial.step === "choice") g.strike();
          } else if (
            !v.exitTime &&
            !g.harbor?.reveal &&
            !v.target.length &&
            v.cooldown <= 0 &&
            v.asleep <= 0
          ) {
            g.guard = false;
            if (g.field) {
              const r = g.field;
              if (r.near) {
                actionable &&= g.actionIcon === (r.packed ? "deliver" : "blade");
                if (r.packed)
                  separated &&= Math.hypot(r.goal.x - r.source.x, r.goal.z - r.source.z) >= tile * 2.8;
                g.strike();
              } else r.guide(g);
            } else if (v instanceof Ravine) {
              if (v.atFire) v.learn(g, v.pick);
              else if (v.doorReady) g.strike();
              else v.guide(g);
            } else if (v instanceof Fair) v.guide(g);
            else {
              const target =
                level === 1 ? v.marks.find((m) => !m.done && m.kind === v.objective) : g.harbor!.mission.mark;
              if (!target) break;
              if (v.close === target) g.strike();
              else if (!v.travel(target)) break;
            }
          }
          const hearing = v instanceof Dream && v.listening ? v.rings : -1;
          const x = v.x,
            z = v.z;
          g.tick(dt);
          if (v instanceof Dream && hearing >= 0 && v.rings > hearing) echoes.push(v.cueBell);
          time += dt;
          if (v.foe && prior !== "battle") fights++;
          const state = g.field?.open
            ? "task"
            : v.foe
              ? "battle"
              : g.ravine?.ambush
                ? "trap"
                : g.fair?.trial || g.harbor?.device || g.puzzle || g.seal
                  ? "task"
                  : v.count + v.objective + (g.field ? (g.field.packed ? "*" : "?") : "");
          if (prior !== state) {
            prior = state;
            run = 0;
          }
          if (!["battle", "trap", "task"].includes(state) && Math.hypot(v.x - x, v.z - z) > 0.001) {
            run += dt;
            moved += dt;
            longest = Math.max(longest, run);
          }
        }
        console.log(
          tag,
          g.vault ? "STUCK " + pt(v) + " " + prior + " " + g.harbor?.device : "ok",
          Math.round(time),
          Math.round(moved),
          fights,
          Math.round(longest * 10) / 10,
        );
        check(
          route.done === (level === 1 ? [1, 2, 1][hall - 1] : [0, 0, 2, 2, 2, 3, 3, 2, 2, 10, 0, 6, 8][level]) &&
            !g.vault &&
            separated &&
            saved &&
            handled === route.sites.filter(([, k]) => options(k, 0) > 0).length,
          tag + " carry between areas, reopen and finish",
        );
        if (v instanceof Dream) {
          check(
            echoes.join() ===
              [
                [0, 2, 1],
                [1, 0, 2, 0],
                [2, 0, 1, 2],
                [0, 2, 2, 1, 0],
                [1, 2, 0, 1, 0],
              ]
                .flat()
                .map((i) => (flip ? 2 - i : i))
                .join(),
            tag + " every flashed bell matches the required note, including repeats",
          );
          check(
            fights >= 20 &&
              time > 300 &&
              v.count === 17 &&
              lesson.scripture.reference.endsWith("(RVR1960)") &&
              lesson.rounds.length === 21,
            tag + " long route, encounters, real scripture and seventeen locks",
          );
        }
        if (v instanceof River) {
          check(v.count===18 && v.rescued===2 && fights>=20 && lesson.rounds.length===22 && lesson.solution.es==="escudo",tag+" both rescues, eighteen locks and shield of faith");
          check(v.marks.filter(m=>m.kind==="Z").length===12,tag+" twelve coves");
        }
        if (level === 9) check(moved >= 300 && fights >= 20, tag + " keeps the long road and its ambushes");
        check(actionable, tag + " always offers an attack or delivery control at each piece");
        check(longest > 0 && longest < 12, tag + " no 12s empty stretches on the main route");
      }
}
