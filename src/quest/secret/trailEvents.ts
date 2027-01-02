import type { City } from "./city";
import type { Game } from "./game";
import { tile } from "./vault";

export const safePlaces = [4, 6, 7, 8, 12, 13, 17];
export type Feature = {
  x: number;
  z: number;
  id: string;
  kind: "fire" | "drop" | "lion" | "heart" | "purse" | "ward";
  time: number;
  side?: number;
};
export function features(v: City) {
  const n = v.trip.chapter,
    inside = !!v.flags.district;
  const list: Feature[] = [];
  if (v.flags.promenade) return list;
  function add(x: number, z: number, kind: Feature["kind"], side?: number) {
    list.push({
      x,
      z,
      kind,
      side,
      time: 0,
      id: (inside ? "roomTrail" : "trail") + list.length,
    });
  }
  if (inside && n === 9) {
    add(12 * tile - 2.05, 16 * tile, "lion", -1);
    add(12 * tile + 2.05, 13 * tile, "lion", 1);
    return list;
  }
  const good = safePlaces.includes(n);
  const paths = v.marks
    .filter(
      (m) =>
        (m.kind === "H" || m.kind === "V") &&
        Math.hypot(m.x - v.start.x, m.z - v.start.z) > 9,
    )
    .sort((a, b) => b.z - a.z);
  const num = good ? 4 : inside ? 6 : 5;
  for (let i = 0; i < num && i < paths.length; i++) {
    const m = paths[Math.floor(((i + 0.34) * paths.length) / num)];
    const x = Math.round(m.x / tile) * tile,
      z = Math.round(m.z / tile) * tile;
    add(
      x,
      z,
      good
        ? (["purse", "heart", "ward", "purse"] as const)[i]
        : n === 15 || n === 2 || i % 2
          ? "drop"
          : "fire",
    );
  }
  return list;
}
export function retired(v: City, p: Feature) {
  return (
    !!v.flags[p.id] ||
    (p.kind === "lion" &&
      !!(v.trip.room?.signal || v.trip.room?.[p.side === -1 ? "a" : "b"]))
  );
}
export function walk(v: City, g: Game, dt: number) {
  if (
    v.exitTime ||
    v.asleep > 0 ||
    v.panel ||
    v.below ||
    v.above ||
    g.suspended ||
    v.foe ||
    g.company.open ||
    g.errands.open
  )
    return;
  for (const p of v.trail) {
    if (retired(v, p)) continue;
    const distance = Math.hypot(p.x - v.x, p.z - v.z);
    const good = ["purse", "heart", "ward"].includes(p.kind);
    const lion = p.kind === "lion";
    const danger = lion ? 1.54 : 1.75;
    if (distance > (good ? 1.45 : lion ? 2.55 : 3.25)) {
      if (p.time) {
        p.time = 0;
        g.changed++;
      }
      continue;
    }
    if (!good) {
      if (!p.time) {
        g.audio.fx("chain", 0.65);
        g.changed++;
      }
      p.time += dt;
      if (
        p.time < (lion ? 0.46 : v.trip.room?.greed ? 0.45 : 0.77) ||
        distance > danger
      )
        continue;
    }
    v.flags[p.id] = 1;
    if (good) {
      if (p.kind === "ward" && !g.company.ward) g.company.ward = true;
      else if (p.kind !== "heart" || !g.heal()) {
        g.company.coins += 3;
        g.signal("coin", 3);
      }
      g.audio.fx("key");
      g.flash = 0.13;
    } else if (g.move === "jump" || g.consumeGuard() || g.company.absorb()) {
      g.signal("block");
      g.audio.fx("block");
      g.company.coins += 2;
    } else {
      g.hp = Math.max(0, g.hp - 1);
      g.hurt = 0.5;
      g.shake = 0.22;
      g.audio.fx("ouch");
      if (p.kind === "drop") {
        const at = v.respawn;
        v.x = at.x;
        v.z = at.z;
        v.yaw = at.yaw;
        v.target = [];
        v.picked = undefined;
        g.dx = g.dz = 0;
      }
      if (!g.hp) {
        v.asleep = 1.46;
        v.target = [];
        v.picked = undefined;
      }
    }
    g.burst = {
      x: p.x,
      y: 1,
      z: p.z,
      color: good ? 0xffde63 : 0xff641d,
      wood: false,
    };
    g.changed++;
    g.checkpoint?.();
    return;
  }
}
