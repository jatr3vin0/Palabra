import assert from "node:assert/strict";
import { Run, idle } from "../../src/quest/worlds/run";
import { ids } from "../../src/quest/worlds/chart";
import { drive } from "./worlds-input";

export function checkPlay() {
  const faults: string[] = [];
  const layouts = new Set<string>();
  // The jump control alone cannot explain a runner standing in thin air.
  const bridge = new Run("aventura", 1);
  for (let f = 0; f < 42; f++) bridge.step(1 / 30, { ...idle(), x: 1 });
  if (Math.abs(bridge.x - bridge.ledge) > 1.9 && !bridge.fallTime) faults.push("walked off bridge");
  const traffic = new Run("carrera", 4);
  for (let j = 0; j < 480; j++) traffic.step(1 / 30, drive(traffic));
  if (!traffic.boostPads) faults.push("no speed strip reached");
  // Crossing the fire on the way to a refill cannot put it out.
  const heli = new Run("defensor", 1);
  heli.age = heli.span * 0.39;
  heli.t = 22;
  heli.inv = 0;
  heli.x = -3.51;
  heli.z = 2.22;
  heli.step(1 / 30, idle());
  if (!heli.recoil || heli.total) faults.push("flew through the fire without water");
  for (const id of ids) {
    const orders = new Set<string>();
    for (let n = 1; n <= 15; n++) {
      const s = new Run(id, n, false, 184721);
      let room = s.room,
        legs = 0,
        crossings = 0,
        hands = 0;
      const moves = new Set<number>(),
        order: number[] = [];
      const saveRoom = () => {
        if (!room) return;
        const sig = room.links.map((a) => a.slice().sort().join(",")).join("/");
        assert(!layouts.has(sig), "Repeated maze " + n);
        layouts.add(sig);
      };
      saveRoom();
      for (let j = 0; j < 12400 && !s.ended; j++) {
        if (!s.duel.active) {
          const phase = s.stage * 3 + s.phase;
          if (s.task !== undefined) {
            order[phase] = s.task;
            moves.add(s.task);
          }
          if (s.carrying) hands++;
        }
        const u = drive(s);
        if (u.down) s.trigger(u.x, u.z);
        s.step(1 / 30, u);
        if (room !== s.room) {
          room = s.room;
          saveRoom();
          legs++;
        }
        if (s.hasKey) crossings++;
      }
      if (!s.won) faults.push("unfinished " + id + " " + n);
      if (id === "laberinto") {
        if (!legs || !crossings || !s.opened) faults.push("no exit " + n);
      } else if (id !== "selva" && id !== "carrera") {
        if (moves.size < 3 || order.length !== 15) faults.push(id + " missing changes " + n);
        orders.add(order.join("/"));
      }
      if (["defensor", "meteoros", "capsulas"].includes(id) && !hands) faults.push(id + " no delivery " + n);
    }
    if (orders.size && orders.size !== 15) faults.push("same order " + id);
  }
  const neon = new Run("neon", 1);
  for (let j = 0; j < 420; j++) neon.step(1 / 30, { ...idle(), fire: true });
  if (neon.total > 1) faults.push("stationary pulse farming " + neon.total);
  assert.deepEqual(faults, []);
  console.log("Courses completed, distinct maze layouts", layouts.size);
}
if (import.meta.main) checkPlay();
