// The game and its real lifecycle handlers. No WebGL or player save needed.
import { Game, boxZ } from "../../src/quest/secret/game";
import { Vault, tile } from "../../src/quest/secret/vault";
import { setup } from "../../src/quest/secret/Crossing";
import type { Lesson } from "../../src/quest/secret/lesson";
const page = Object.assign(new EventTarget(), { hidden: false });
Object.assign(globalThis, { window: new EventTarget(), document: page });
const pack = { audio: { say() {}, fx() {}, stop() {} } } as unknown as Lesson;
function fight() {
  const g = new Game(pack, { hero: "boy", gear: () => 7 });
  g.phase = "fight";
  g.attack = "rest";
  g.duration = 3.9;
  g.z = -3.8;
  g.bz = -8;
  return g;
}
const check = (ok: boolean, name: string) => {
  console.log(ok ? "ok" : "BAD", name);
  if (!ok) process.exitCode = 1;
};
const g = fight();
const input = setup(
  g,
  () => {},
  () => {},
);
window.dispatchEvent(new Event("blur"));
check(!g.paused, "a visible browser can lose focus without opening the pause menu");
page.hidden = true;
page.dispatchEvent(new Event("visibilitychange"));
const before = g.time;
g.tick(0.05);
check(g.time === before, "no blow lands on a hidden page");
page.hidden = false;
page.dispatchEvent(new Event("visibilitychange"));
g.tick(0.05);
check(!g.paused && g.time > before, "a transient interruption resumes on its own");
g.pause(true);
page.hidden = true;
page.dispatchEvent(new Event("visibilitychange"));
page.hidden = false;
page.dispatchEvent(new Event("visibilitychange"));
check(g.paused, "a manual pause belongs to the player");
input.close();
const a = fight();
a.strike();
check(a.move === "slash" && !a.go, "sword responds before moving into reach");
for (let i = 0; i < 13; i++) a.tick(1 / 60);
check(a.dragon < 100, "one opening strike reaches the opponent in a fifth of a second");
a.strike();
for (let i = 0; i < 22; i++) a.tick(1 / 60);
check(a.combo === 2, "a second tap chains into a follow-up");
const b = fight();
b.attack = "fire";
b.warn = 1.5;
b.aimZ = b.z;
b.strike();
for (let i = 0; i < 35; i++) b.tick(1 / 60);
check(b.dragon === 100, "a blind attack into a wind-up does not win");
check(boxZ[0] - boxZ.at(-1)! >= 120, "the journey between the first and last crates spans at least 120 metres");

// Exercise actual navigation, collisions, attacks and locks, including the
// reflected floor plans. No teleporting, damage overrides or shortcut exits.
function cross(level: number, mirror: boolean, gear: number) {
  const g = new Game(pack, { hero: gear ? "boy" : "girl", gear: () => gear });
  const v = new Vault(level, mirror, mirror);
  g.phase = "vault";
  g.round = level;
  g.vault = v;
  const goals = [v.want, "TTT", "123"][level - 1] + "D";
  const open = v.floor(v.x - Math.sin(v.yaw) * tile, v.z - Math.cos(v.yaw) * tile);
  let fights = 0;
  let fighting = false;
  for (let frame = 0; frame < 60 * 180 && g.vault; frame++) {
    if (v.foe) {
      if (!fighting) fights++;
      fighting = true;
      const warning = v.enemyTime > 1.17 && !v.hit;
      g.guard = warning && v.foe.kind !== "M";
      if (warning && !g.guard && g.move !== "jump") g.evade("up");
      if (!warning && frame % 8 === 0) g.strike();
    } else {
      fighting = false;
      g.guard = false;
      const dest = v.marks.find((m) => !m.done && m.kind === goals[v.count]);
      if (!dest) break;
      if (v.close === dest && v.cooldown <= 0) g.strike();
      if (!v.target.length && dest !== v.close && !v.exitTime) v.travel(dest);
    }
    g.tick(1 / 60);
    if (!v.floor(v.x, v.z)) break;
  }
  return { open, clear: g.visited === level && !g.vault && v.unlocked && fights > 0 };
}
for (const level of [1, 2, 3]) {
  const runs = [false, true].flatMap((mirror) => [0, 7].map((gear) => cross(level, mirror, gear)));
  check(
    runs.every((r) => r.open),
    "the entrance faces an open hall in dungeon " + level,
  );
  check(
    runs.every((r) => r.clear),
    "both heroes can fight, solve and leave dungeon " + level,
  );
}

const explorer = fight();
explorer.phase = "vault";
const room = (explorer.vault = new Vault(1));
const goblin = (room.foe = room.marks.find((m) => m.kind === "G")!);
goblin.x = room.x;
goblin.z = room.z - 2.5;
explorer.dx = 1;
for (let i = 0; i < 15; i++) explorer.tick(1 / 60);
check(room.x > room.start.x + 0.4 && room.foe === goblin, "a player can circle a nearby dungeon foe");
const fighter = fight();
fighter.strike();
fighter.guard = true;
check(
  fighter.guard && fighter.move === "none" && !fighter.queued,
  "raising the shield interrupts a swing immediately",
);

// Use the same starting position, attack sequence rules and input cadence
// for a player who ignores the warnings and one who reacts to them.
function afterScroll(gear: number) {
  const player = new Game(pack, { hero: "girl", gear: () => gear });
  player.z = 0.3;
  player.phase = "scroll";
  player.start();
  return player;
}
function playDuel(gear: number, listen: boolean) {
  const player = afterScroll(gear);
  let handled = false,
    lastBeat = 0;
  for (let i = 0; i < 60 * 95 && player.dragon > 0; i++) {
    if (player.phase === "fight") {
      if (player.beat < lastBeat) handled = false;
      lastBeat = player.beat;
      const respond = listen && player.attack !== "rest" && player.counter <= 0;
      player.guard = respond && player.attack === "fire" && player.beat > 0.75;
      if (respond && !handled && player.beat > 0.84) {
        handled = true;
        if (player.attack === "tail") player.evade("up");
        if (player.attack === "bite") player.evade("down");
        if (player.attack === "bomb") player.evade(player.x > 0 ? "left" : "right");
      }
      if (!respond && i % 9 === 0) player.strike();
    }
    player.tick(1 / 60);
  }
  return player;
}
check(playDuel(8, false).dragon === 100, "even the strongest sword cannot mash through the wyvern");
const steel = playDuel(7, true);
check(steel.dragon === 0 && steel.cycle >= 2, "the armored hero must answer at least two attack sequences");
check(playDuel(0, true).dragon === 0, "the unarmored hero can win by responding to each call");
