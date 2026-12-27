// A second, continuous run on the same course. Keep it between bursts so the
// child can finish a manoeuvre on the next pass. Never let it own a lesson,
// a heart, a second set of controls or the main level's finish line.
import type { GameCtx, Scene } from "../engine";
import { ascent } from "./ascent";
import { chime } from "./belfry";
import { canopy } from "./canopy";
import { crossing } from "./carrier";
import { mine } from "./burrow";
import { flight } from "./capsulas";
import { siege } from "./citadel";
import { chase } from "./classic";
import { glide } from "./glide";
import { delta } from "./delta";
import { ferry } from "./ferry";
import { frost } from "./frost";
import { garden } from "./garden";
import { outpost } from "./outpost";
import { lagoon } from "./lagoon";
import { orchard } from "./orchard";
import { orbit } from "./orbit";
import { kitchen } from "./kitchen";
import { prism } from "./prism";
import { ravine } from "./ravine";
import { passage } from "./relay";
import { mission } from "./squadron";
import { skyline } from "./skyline";
import { patrol } from "./valley";
import { garden as spores } from "./spores";
import { roost } from "./roost";
import { vault } from "./vault";
import { descent } from "./vortex";
import { swarm } from "./swarm";
import { jade } from "./jade";
import { art, scene } from "./paint";
import { runner, slab, oval, line } from "./field";

// Games whose ordinary physics and free-play modes already exist.
const runs: Record<string, (c: GameCtx) => Scene> = {
  escalada: ascent,
  campanas: chime,
  selva: canopy,
  aviones: crossing,
  excava: mine,
  capsulas: flight,
  rayo: siege,
  comecocos: chase,
  vuelo: glide,
  zona: delta,
  calle: ferry,
  nieve: frost,
  laberinto: garden,
  invasores: outpost,
  pompas: lagoon,
  serpiente: orchard,
  meteoros: orbit,
  hamburguesa: kitchen,
  arcoiris: prism,
  carriles: ravine,
  modulo: passage,
  escuadron: mission,
  misiles: skyline,
  defensor: patrol,
  ciempies: spores,
  justa: roost,
  bombas: vault,
  tunel: descent,
  neon: swarm,
  piramide: jade,
};
const lands: Record<string, string> = {
  aventura: "meadow",
  carrera: "sunset",
  barriles: "castle",
  tuberias: "waterworks",
  comando: "ruins",
  piedras: "water",
  honda: "desert",
  ladrillos: "castle",
  flipper: "night",
};
export function freeRun(id: string) {
  if (lands[id]) return (c: GameCtx) => rush(c, id);
  return runs[id];
}

// Courses with a word attached to every obstacle need a separate physical goal.
// Steer through oil, jump rolling hazards, shoot the flying targets or keep a
// second ball in play. Only collected coins travel back to the level.
function rush(c: GameCtx, id: string): Scene {
  const car = id === "carrera",
    paddle = id === "ladrillos" || id === "flipper",
    shoot = id === "honda" || id === "comando";
  let x = 360,
    aim = x,
    y = 752,
    vy = 0,
    t = 0,
    blink = 0,
    shot = 0,
    sx = 0,
    sy = 0,
    vx = 0,
    ballX = 360,
    ballY = 510,
    bx = 226,
    by = 375;
  const dots = Array.from({ length: 8 }, (_, i) => ({
    x: 0,
    y: 0,
    hit: false,
    bad: !shoot && !paddle && i % 3 === 2,
  }));
  const clamp = (n: number) => Math.min(654, Math.max(66, n));
  function act(tx = aim, ty = 285) {
    if (shoot && !shot) {
      shot = 1;
      sx = x;
      sy = 674;
      vx = (840 * (tx - x)) / Math.max(104, 674 - ty);
      c.sfx("pop");
    } else if (!car && !shoot && !paddle && y >= 752) {
      vy = -820;
      c.sfx("jump");
    } else if (paddle && by > 0 && ballY > 555 && Math.abs(ballX - x) < 135)
      by = -525;
  }
  function catchAt(u: number, v: number, bad: boolean) {
    if (bad) {
      if (blink > 0) return;
      c.hurt(u, v);
      blink = 0.7;
    } else {
      c.extraCoins++;
      c.sfx("coin");
    }
    c.fx.burst(u, v, bad ? "#ff6836" : "#ffed72", 26);
  }
  return {
    dir(d) {
      if (d === "left" || d === "right")
        aim = clamp(aim + (d === "left" ? -164 : 164));
      else act();
    },
    act,
    down(p) {
      aim = clamp(p.x);
      act(p.x, p.y);
    },
    move(p) {
      if (c.ptr.down) aim = clamp(p.x);
    },
    update(dt) {
      t += dt;
      blink -= dt;
      if (c.held("left") !== c.held("right"))
        aim = clamp(x + (c.held("left") ? -85 : 85));
      x += Math.sign(aim - x) * Math.min(Math.abs(aim - x), 740 * dt);
      vy += dt * 1900;
      y = Math.min(752, y + vy * dt);
      if (y === 752) vy = 0;
      if (shot) {
        sx += vx * dt;
        sy -= 840 * dt;
        if (sy < 135) shot = 0;
      }
      if (paddle) {
        ballX += bx * dt;
        ballY += by * dt;
        if (ballX < 42 || ballX > 678) {
          ballX = Math.max(42, Math.min(678, ballX));
          bx = -bx;
        }
        if (ballY < 212) by = Math.abs(by);
        if (ballY > 706 && ballY < 758 && by > 0 && Math.abs(ballX - x) < 115) {
          bx = 3.9 * (ballX - x);
          by = -425;
          c.sfx("pop");
          catchAt(ballX, ballY, false);
        }
        if (ballY > 855) {
          catchAt(ballX, 790, true);
          ballY = 475;
          ballX = 360;
          bx = -202;
        }
      }
      for (let i = 0; i < dots.length; i++) {
        const dot = dots[i],
          old = dot.y;
        if (paddle || shoot) {
          dot.x = 114 + 164 * (i % 4) + 53 * Math.sin(t * 1.8 + i);
          dot.y = 277 + Math.floor(i / 4) * 142 + 32 * Math.sin(t * 2 + i);
          if (
            !dot.hit &&
            (paddle || shot) &&
            Math.hypot(
              dot.x - (paddle ? ballX : sx),
              dot.y - (paddle ? ballY : sy),
            ) < 66
          ) {
            dot.hit = true;
            catchAt(dot.x, dot.y, false);
            shot = 0;
            if (paddle) by = -by;
          }
        } else if (car) {
          dot.y = ((t * 318 + i * 243) % 1944) - 982;
          if (dot.y < old) dot.hit = false;
          dot.x = 156 + 204 * ((i + c.level) % 3);
          if (
            !dot.hit &&
            Math.abs(dot.x - x) < 88 &&
            Math.abs(dot.y - y) < 82
          ) {
            dot.hit = true;
            catchAt(dot.x, dot.y, dot.bad);
          }
        } else {
          const last = dot.x;
          dot.x = 850 - ((t * 358 + i * 322) % 2576);
          if (dot.x > last) dot.hit = false;
          dot.y = dot.bad ? 711 : i % 2 ? 553 : 686;
          if (
            !dot.hit &&
            Math.abs(dot.x - x) < 68 &&
            Math.abs(dot.y - (y - 58)) < 78
          ) {
            dot.hit = true;
            catchAt(dot.x, dot.y, dot.bad);
          }
        }
      }
      if ((shoot || paddle) && dots.every((d) => d.hit))
        for (const d of dots) d.hit = false;
    },
    draw(g) {
      g.fillStyle = "#0a2548";
      g.fillRect(-800, -700, 2400, 2100);
      scene(g, lands[id], 0, { scroll: car || shoot || paddle ? 0 : t * 80 });
      if (car) {
        slab(g, 48, 170, 624, 915, "#172437", 18);
        for (const u of [252, 464])
          for (let j = -1; j < 10; j++) {
            const v = 160 + j * 96 + ((t * 318) % 96);
            line(g, u, v, u, v + 47, "#fff4a1", 6);
          }
      } else if (!paddle) slab(g, -5, 750, 730, 22, "#2b554b", 9);
      for (const d of dots)
        if (!d.hit && d.y > 175 && d.x > -40) {
          if (
            !art(
              g,
              d.bad ? (car ? "r-oil" : "barrel") : "coin",
              d.x,
              d.y,
              d.bad ? 88 : 72,
              { rot: d.bad && !car ? -t * 4 : 0 },
            )
          )
            oval(g, d.x, d.y, 30, 30, d.bad ? "#fa4d42" : "#ffcc39");
        }
      if (shot) line(g, sx, sy, sx - vx * 0.045, sy + 38, "#fff9a2", 13);
      if (paddle) {
        slab(g, x - 92, 730, 184, 35, "#045079", 18);
        slab(g, x - 88, 728, 176, 22, "#5df8ff", 10);
        oval(g, ballX, ballY, 24, 24, "#f9fafb");
      } else if (blink < 0 || Math.cos(t * 38) > 0) {
        if (car) art(g, "rocketcar", x, y, 138);
        else runner(g, x, y, t, "#18bbb6", { size: 1.44, vy, face: 1 });
      }
    },
  };
}
