import { Run, idle } from "../../src/quest/worlds/run";
export function drive(s: Run) {
  if (s.duel.active) {
    const g = s.duel.target;
    return {
      aim: true,
      x: g.x,
      z: g.z,
      down: g.action && g.inside && g.open,
      fire: g.action && g.inside && g.open,
    };
  }
  const { id, x, z, target: q, t, foes } = s;
  const u = idle();
  u.aim = true;
  u.x = q.x;
  u.z = q.z;
  let fire = false;
  const c = s.course;
  if (c)
    return { ...idle(), aim: true, x: c.x, z: c.z, down: c.action && c.inside, fire: c.action && c.inside };
  switch (id) {
    case "aviones":
    case "escuadron": {
      const ahead = foes.filter((b) => b.z < z - 0.2 && b.z > 0).sort((a, b) => b.z - a.z)[0];
      u.x = s.dogfight && s.rule === 11 && s.heat > 0.42 ? s.safeX : s.boss ? s.weakX : (ahead?.x ?? s.lane);
      u.z = 10.7;
      fire = id === "aviones" && s.cool === 0;
      break;
    }
    case "carrera":
      // Read traffic in the three lanes. A car jammed against the rail no longer earns passes.
      u.x = [-3.12, 0, 3.12]
        .map((lane) => ({
          lane,
          score:
            Math.abs(lane - x) * 0.24 +
            foes.reduce(
              (sum, b) =>
                sum + (Math.abs(lane - b.x) < 1.64 && b.z < z + 1.5 ? Math.max(0, 14 - (z - b.z)) : 0),
              0,
            ),
        }))
        .sort((a, b) => a.score - b.score)[0].lane;
      u.fire = true;
      break;
    case "carriles":
      u.x = foes.find((b) => b.z < 10)?.x ?? 0;
      fire = foes.some((b) => b.z > 7.6 && b.z < 9);
      break;
    case "defensor":
    case "tunel":
      u.fire = true;
      break;
    case "calle": {
      u.aim = false;
      u.x = Math.abs(s.crossing - x) > 1 ? Math.sign(s.crossing - x) : 0;
      const blocked = foes.some(
        (b) => Math.abs(b.z - z + 1.6) < 0.6 && Math.abs(b.x + b.vx * 0.16 - x) < 1.43,
      );
      u.z = blocked || u.x ? 0 : -1;
      break;
    }
    case "aventura":
      fire = q.z > 7.92 && q.z < 9;
      break;
    case "laberinto": {
      // Solve from visible barriers independently of the in-game hint.
      const r = s.room!,
        w = 9.6 / r.cols,
        d = 10.9 / r.rows;
      const id = (x: number, z: number) => Math.floor((x + 4.8) / w) + r.cols * Math.floor((z - 0.55) / d);
      const X = (i: number) => -4.8 + ((i % r.cols) + 0.5) * w,
        Z = (i: number) => 0.55 + (Math.floor(i / r.cols) + 0.5) * d;
      const start = id(x, z),
        dest = id(q.x, q.z);
      const back: number[] = [];
      back[dest] = dest;
      const queue = [dest];
      for (const i of queue) {
        if (i === start) break;
        for (const j of [i - 1, i + 1, i - r.cols, i + r.cols]) {
          if (j < 0 || j >= r.cols * r.rows || back[j] !== undefined || Math.abs(X(j) - X(i)) > w + 0.01)
            continue;
          if (
            s.walls.some(
              (a) =>
                Math.abs(a.x - (X(i) + X(j)) / 2) < a.w / 2 && Math.abs(a.z - (Z(i) + Z(j)) / 2) < a.d / 2,
            )
          )
            continue;
          queue.push(j);
          back[j] = i;
        }
      }
      const next = back[start];
      const target =
        (Math.abs(X(start) - x) > 0.28 && X(start) === X(next)) ||
        (Math.abs(Z(start) - z) > 0.28 && Z(start) === Z(next))
          ? start
          : next;
      u.x = X(target);
      u.z = Z(target);
      break;
    }
    case "piedras":
      fire = !s.active;
      break;
    case "honda":
      fire = true;
      break;
    case "meteoros":
      u.x = q.x - s.vx * 0.39;
      u.z = q.z - s.vz * 0.39;
      break;
    case "neon":
      u.x = Math.cos(t);
      u.z = 6 + Math.sin(t);
      u.fire = true;
      break;
    case "capsulas":
      u.z = foes.find((b) => b.x > -3.45)?.z ?? 6;
      fire = foes.some((b) => b.x > -1.8 && b.x < 0.5);
      break;
    case "comando":
      u.z = 7;
      u.fire = true;
      break;
    case "zona":
      u.z = q.z + 4.5;
      u.fire = true;
      break;
    case "flipper":
      u.aim = false;
      u.x = u.z = 0;
      u.fire = s.magnet ? s.flipCue : s.ball.z > 8 && s.ball.vz > 0;
      break;
    case "selva":
      fire =
        !s.pan &&
        s.latched &&
        Math.sin(s.swing) > s.branch + (s.perch.kind === 2 ? 0.17 : 0.06) &&
        Math.cos(s.swing) > 0;
      break;
  }
  if (fire && s.cool <= 0 && s.fireAt <= 0) u.down = true;
  return u;
}
