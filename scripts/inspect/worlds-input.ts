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
  if (c) return { ...idle(), aim: true, x: c.x, z: c.z, down: c.action && c.inside, fire: c.action && c.inside };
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
      u.x = t % 12 < 6 ? 4.1 : -4.1;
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
      const blocked = foes.some((b) => Math.abs(b.z - z + 1.6) < 0.6 && Math.abs(b.x + b.vx * 0.16 - x) < 1.43);
      u.z = blocked || u.x ? 0 : -1;
      break;
    }
    case "aventura":
      fire = q.z > 7.92 && q.z < 9;
      break;
    case "laberinto": {
      const sign = Math.sign(q.z - z);
      const wall = s.walls
        .filter((a) => a.x < 0 && sign * (a.z - z) > -0.68 && sign * (q.z - a.z) > 0.5)
        .sort((a, b) => sign * (a.z - b.z))[0];
      if (wall) {
        u.x = wall.w - 5 + 1.14;
        u.z = Math.abs(x - u.x) < 0.47 ? wall.z + sign * 1.03 : z;
      }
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
      fire = s.latched && Math.sin(s.swing) > s.branch + 0.06 && Math.cos(s.swing) > 0;
      break;
  }
  if (fire && s.cool <= 0 && s.fireAt <= 0) u.down = true;
  return u;
}
