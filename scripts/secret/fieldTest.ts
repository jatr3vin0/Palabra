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
import { Ravine } from "../../src/quest/secret/ravine";
export function exerciseRoutes(pack: Lesson, check: (v: boolean, name: string) => void) {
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
    for (const level of [1, 2, 3, 4, 5, 6, 7, 8, 9])
      for (let hall = 1; hall <= (level === 1 ? 3 : 1); hall++) {
        const lesson = {
          ...planAdventure(pool(), () => newCard(), [5, 9].includes(level) ? "efesios" : "salmo", level),
          audio: pack.audio,
        };
        const g = new Game(lesson, { hero: "boy", gear: () => 0 });
        const v =
          level === 1
            ? new Vault(hall, flip, flip)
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
          } else if (!v.exitTime && !g.harbor?.reveal && !v.target.length && v.cooldown <= 0 && v.asleep <= 0) {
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
          const x = v.x,
            z = v.z;
          g.tick(dt);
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
          route.done === (level === 1 ? [1, 2, 1][hall - 1] : [0, 0, 2, 2, 2, 3, 3, 2, 2, 10][level]) &&
            !g.vault &&
            separated &&
            saved &&
            handled === route.sites.filter(([, k]) => options(k, 0) > 0).length,
          tag + " carry between areas, reopen and finish",
        );
        if (level === 9) check(moved >= 300 && fights >= 20, tag + " keeps the long road and its ambushes");
        check(actionable, tag + " always offers an attack or delivery control at each piece");
        check(longest > 0 && longest < 12, tag + " no 12s empty stretches on the main route");
      }
}
