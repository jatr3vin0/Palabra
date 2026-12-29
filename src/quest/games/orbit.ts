// CONTRACT fixed: [] swappable: [three mining bearings]
import { art, scene } from "./paint";
import { across, more, stage } from "../stage";
import { navigate } from "./listening";
import { controls } from "./padStart";
import { onSurge } from "./surge";
import { guided } from "./coach";
import type { GameCtx, GameDef, Dir, Pt, Round } from "../engine";
import { clamp, rowCard } from "../draw";
import { oval, line, ring, retain, type G } from "./field";
export const meteoros: GameDef = {
  id: "meteoros",
  mechanic: "drift-shooter",
  name: { es: "Lluvia de Meteoros", en: "Meteor Drift" },
  icon: "☄️",
  theme: "night",
  goal: 8,
  howto: {
    es: "Rompe las rocas. Apunta al mineral nombrado para recuperar un salto.",
    en: "Break the rocks. Face named minerals to restore an emergency jump.",
  },
  make: (c) => guided(c, "meteoros", () => orbit(c, true)),
};
/** The field is as wide as the screen: rocks and ship fly out at the real edge of the glass and come back on the other side. */
const wide = () => stage.r - stage.l;
const H = 560,
  top = 208,
  pi = Math.PI;
type Body = Pt & { vx: number; vy: number };
type Rock = Body & { family?: Round; beamed?: boolean; size: number; phase: number };
type Bolt = Body & { life: number; hostile: boolean; wrapped: boolean };
const wrap = (x: number, w: number) => x - w * Math.floor(x / w);
const gap = (x: number, w: number) => wrap(x + w / 2, w) - w / 2;
const near = (a: Pt, b: Pt) => Math.hypot(gap(b.x - a.x, wide()), gap(b.y - a.y, H));
const radius = (r: Rock) => [19, 35, 57][r.size];
function move(a: Body, dt: number) {
  a.x = across(a.x + a.vx * dt);
  a.y = wrap(a.y + a.vy * dt, H);
}
function text(g: G, t: string, x: number, y: number, size = 26, col = "#fff7ce") {
  g.fillStyle = col;
  g.font = "900 " + size + "px system-ui";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(t, x, y);
}
export function orbit(c: GameCtx, radio = false) {
  c.manualEnd = true;
  const level = (c as GameCtx & { level?: number }).level ?? 1;
  const [land, mineral, raider, impact] = ([
    ["space","asteroid","hoverer","brick"],
    ["peaks","icerock","jetwhite","glass"],
    ["planet","crystal","alien1a","glock"],
    ["mine","ironball","jetred","metal"],
    ["deep","gemblue","mothship1","bubbles"],
    ["sunset","gemorange","beeplane","block"],
    ["volcano","redrock","alien3a","boom"],
    ["station","spaceshield","shipviolet","zapbig"],
    ["night","gemviolet","alien2a","sleigh"],
    ["cyber","r-manastar","bossalien","anvil"],
  ] as const)[level - 1];
  const ship: Body = { x: 360, y: H / 2, vx: 0, vy: 0 },
    rocks: Rock[] = [],
    shots: Bolt[] = [];
  let wave = 0,
    t = 0,
    angle = -pi / 2,
    desired = angle,
    push = 0,
    button = -1,
    shooting = true,
    cool = 0,
    immune = 0,
    dead = 0,
    clear = 0,
    warp = 3,
    hits = 0,
    splits = 0,
    cross = 0,
    raids = 0,
    saucer = 0,
    hostile = 0,
    captured = 0, needed = 0, finale = 0, freeze = 0, mend = 0,
    repairs = 0, chain = 0, spent = 0,
    guard = false, entry = 0, fireIn = 0, guardX = 360, guardY = H/2;
  const fullLives = c.lives;
  const quota = () => Math.ceil(wave * c.goal / 3);
  let call: Round | undefined,
    delay = 1.65,
    warm = 0,
    lock = 0,
    selected = -1;
  const remove = controls(c, "meteoros", ["▲", "✧"]);
  const zone = Math.floor((level - 1) / 2);
  const tint = ["#3dfbe4", "#fba2ff", "#ffd27a", "#87e0ff", "#ff9764"][zone];
  let chosen = -1,
    gravity = 0,
    shards = 0,
    spin = 0,
    volley = 0;
  const crystals: Pt[] = [];
  const soundAt = new Map<string, number>();
  function cue(key: Parameters<GameCtx["sfx"]>[0], x = ship.x, vol = 0.48, ms = 145) {
    const now = performance.now();
    if (now - (soundAt.get(key) ?? -Infinity) < ms) return;
    soundAt.set(key, now);
    c.sfx(key, { pan: clamp((x - 360) / 540, -1, 1), vol });
  }
  function place() {
    const edge = ship.y < H / 2 ? H - 92 : 97;
    crystals.length = 0;
    for (let i = 0; i < 3; i++) crystals.push({ x: 78 + i * 282, y: edge + (i === 1 ? ((level % 3) - 1) * 26 : 0) });
    selected = -1;
    lock = 0;
  }
  type Salvage = Body & { ttl: number };
  let active: Round | undefined,
    wreck: Salvage | undefined,
    tow: Salvage | undefined,
    loose = false,
    jam = 0,
    shock = 0,
    sx = 0,
    sy = 0,
    families = 0,
    saves = 0;
  const repel = (p: Pt) => {
    shock = 0.83;
    sx = p.x;
    sy = p.y;
    for (const r of rocks)
      if (near(r, p) < 260) {
        const a = Math.atan2(gap(r.y - p.y, H), gap(r.x - p.x, wide()));
        r.vx = 112 * Math.cos(a);
        r.vy = 112 * Math.sin(a);
      }
  };
  function drift(a: Salvage | undefined, dt: number) {
    if (!a) return;
    move(a, dt);
    a.ttl -= dt;
    if (near(ship, a) < 44) {
      // Both visible rescue pods are cargo, never a second hidden vocabulary test.
      warp++;
      immune = Math.max(immune, 3);
      saves++;
      cue("power", a.x);
      c.fx.burst(a.x, a.y + top, "#82fff2", 14);
      return;
    }
    if (a.ttl > 0) return a;
  }
  function bearing(p: Pt) {
    return Math.atan2(p.y - ship.y, p.x - ship.x);
  }
  // At the end of each belt the carrier launches its last two mines.
  // Break the armor with normal flight, then collapse it at the beacon.
  function siege(dt: number) {
    if (!guard) {
      guard = true;
      entry = 1;
      fireIn = 2.4;
      guardX = ship.x < 360 ? 558 : 162;
      guardY = H/2;
      needed = Math.max(needed,captured+wave+1);
      cue("engine",guardX,0.6);
      for (const side of [-1,1]) {
        rocks.push({x:guardX, y:guardY+side*64, vx:(360-guardX)*0.28,
          vy:side*84, size:2, phase:side*wave});
      }
    }
    entry = Math.max(0,entry-dt);
    guardY = H/2 + 28*Math.sin(t*1.8);
    if (call || level === 1) return;
    fireIn -= dt;
    if (fireIn <= 0) {
      fireIn = 2.7;
      const a = Math.atan2(ship.y-guardY,ship.x-guardX);
      const spread = level >= 9 ? 2 : level >= 5 ? 1 : 0;
      for (let j=-spread; j<=spread; j++) {
        shots.push({x:guardX,y:guardY,vx:152*Math.cos(a+j*0.42),vy:152*Math.sin(a+j*0.42),
          hostile:true,wrapped:false,life:2.1});
      }
      cue("swoop",guardX,0.52);
    }
  }
  function salvage(dt: number) {
    if (!radio || c.progress >= quota()) return;
    // Break real debris before the last lock. The tractor cannot mine a
    // sealed belt by tapping through calls. Its last charge folds the field.
    if (c.progress === quota()-1) {
      siege(dt);
      if (!call && (entry || (captured < needed && rocks.length))) return;
    }
    if (!call) {
      delay -= dt;
      if (c.cruising || delay > 0) return;
      place();
      chosen = -1;
      active = call = c.round(3);
      retain(shots, (s) => s.hostile);
      warm = 3.8 * c.speed;
      const r = rocks.find((v) => !v.family && v.size === 2) ?? rocks.find((v) => !v.family);
      if (r) r.family = call;
      lock = 0;
      selected = -1;
    }
    if (chosen < 0 && Math.abs(ship.y - crystals[0].y) < 147) place();
    warm -= dt;
    const i =
      chosen >= 0
        ? chosen
        : crystals.findIndex((p, k) => {
            const delta = Math.abs(gap(bearing(p) - angle, 2 * pi));
            return (
              delta < 0.16 &&
              crystals.every((other, j) => j === k || Math.abs(gap(bearing(other) - angle, 2 * pi)) > delta)
            );
          });
    if (selected !== i) {
      lock = 0;
      selected = i;
    }
    if (chosen >= 0) {
      warm = 0;
      desired = bearing(crystals[i]);
      if (Math.abs(gap(desired - angle, 2 * pi)) > 0.22) return;
    }
    // Steering and automatic fire never submit a word. Commit with a tap
    // or the action button once the sight rests on a beacon.
    if (chosen < 0 || i < 0) return;
    lock += dt;
    if (lock < 0.28) return;
    const w = call.target,
      ok = call.options[i] === w;
    c.answer(ok, ship.x, ship.y + top);
    chosen = -1;
    c.setPrompt({ say: "", sub: ok ? "✧" : "↺" });
    call = active = undefined;
    delay = ok ? 2.85 : 1.35;
    if (ok) {
      warp += 2;
      if (++chain === 3 && c.lives < fullLives && repairs < 2) {
        c.lives++;
        mend = 1.4;
        repairs++;
      }
      immune = 2.5;
      jam = 5;
      repel(crystals[i]);
      gravity = 1.25;
      shards = 4 + Math.min(c.combo, 4);
      volley = 0;
      c.fx.burst(sx, sy + top, tint, 32);
      if (c.progress >= quota()) {
        finale = 1.45;
        freeze = 0.06;
        spent = rocks.length;
        guard = false;
        shots.length = 0;
        tow = wreck = undefined;
        saucer = 0;
        cue("warp",sx,0.65);
      }
    } else {
      dead = 1.2;
      chain = 0;
      gravity = shards = 0;
      warp = Math.max(0, warp - 1);
      c.fx.burst(ship.x, top + ship.y, "#ff8036", 42);
    }
  }
  function restart() {
    let best = -1;
    for (let i = 1; i <= 5; i++)
      for (let j = 1; j <= 5; j++) {
        const p = { x: i * 120, y: (j * H) / 6 };
        let closest = 400 - Math.hypot(p.x - 360, p.y - H / 2);
        for (const r of rocks) closest = Math.min(closest, near(r, p) - radius(r));
        if (closest > best) {
          best = closest;
          ship.x = p.x;
          ship.y = p.y;
        }
      }
    ship.vx = ship.vy = 0;
    immune = 1.8;
    push = 0;
  }
  function spawn() {
    wave++;
    gravity = shards = 0;
    rocks.length = shots.length = 0;
    tow = wreck = active = undefined;
    saucer = 0;
    hostile = 5;
    warp = 3;
    const count = 2 + wave + Math.floor(level / 4);
    captured = 0;
    guard = false;
    needed = Math.min(count * 5, 5 + wave*2 + level);
    delay = 1.65;
    hostile = level === 1 ? 1e4 : level === 5 || level >= 8 ? 2.2 : 5;
    for (let i = 0; i < count; i++) {
      const a = (i * 2 * pi) / count + wave * 0.32 + level * 0.28,
        b = a + pi + 0.35 * Math.sin(i * 7 + wave) + (zone === 1 ? (i % 2 ? 1 : -1) * 0.85 : 0);
      const side = i%2 ? 1 : -1;
      const lane = (i+0.5)/count;
      let x = 360 + Math.cos(a)*294, y = H/2 + Math.sin(a)*(H/2-55);
      let vx = Math.cos(b)*(44+i*6), vy = Math.sin(b)*(44+i*6);
      switch(level) {
        case 2: x = 360+side*242; y=lane*H; vx=-side*58; vy=side*12; break;
        case 3: x=720*lane; y=H/2+side*202; vx=side*65; vy=-side*20; break;
        case 4: x=360+side*205; y=H*(1-lane); vx=-side*35; vy=side*90; break;
        case 5: vx=-98*Math.sin(a); vy=76*Math.cos(a); break;
        case 6: x=720*lane; y=75+110*Math.abs(lane-0.5); vy=60+8*i; vx=0; break;
        case 7: x=360+side*255; y=lane*H; vx=-side*95; vy=-42; break;
        case 8: x=720*lane; y=H/2+side*195; vx=side*96; vy=-side*65; break;
        case 9: vx=-side*90*Math.sin(a); vy=side*90*Math.cos(a); break;
        case 10: vx=-128*Math.sin(a); vy=102*Math.cos(a); break;
      }
      rocks.push({
        x, y, vx, vy,
        size: 2,
        phase: i,
      });
    }
    restart();
  }
  spawn();
  function jump() {
    if (warp && !dead && !clear && !finale) {
      warp--;
      const beacon = rocks.find((r) => r.family && r.family === active);
      restart();
      if (beacon) {
        ship.x = across(beacon.x + 96);
        ship.y = beacon.y;
        immune = 1.8;
      } else if (call) {
        place();
      }
      cue("flip");
    } else if (!warp) cue("switch");
  }
  function hurt() {
    // Listening is safe. Between calls the pilot must avoid impacts.
    if (immune || dead || clear || call || t < 5 * c.speed) return;
    dead = 1.2;
    if (active) {
      wreck = { ...ship, vx: ship.vx * 0.2 + 12, vy: ship.vy * 0.2, ttl: 12 };
    }
    c.hurt(ship.x, top + ship.y);
    c.fx.burst(ship.x, top + ship.y, "#ffb879", 19);
  }
  function crack(i: number, s: Bolt) {
    const r = rocks[i];
    rocks.splice(i, 1);
    hits++;
    captured++;
    cue(r.size === 2 ? "boom" : r.size === 1 ? "pop" : impact, r.x, r.size === 2 ? 0.65 : 0.43);
    c.fx.burst(r.x, top + r.y, "#eecc98", 9);
    if (r.family) {
      if (active === r.family) jam = 5;
      if (!r.size && !rocks.some((o) => o.family === r.family) && !r.beamed) {
        families++;
        warp++;
        cue("coins", r.x);
      }
      if (s.wrapped) {
        immune = Math.max(immune, 2);
        c.extraCoins += 2;
      }
    }
    if (!r.size) return;
    splits++;
    if (s.wrapped) cross++;
    const a = Math.atan2(s.vy, s.vx) + pi / 2;
    for (const side of [-1, 1]) {
      const dx = side * Math.cos(a),
        dy = side * Math.sin(a);
      rocks.push({
        x: across(r.x + dx * 29),
        y: wrap(r.y + dy * 29, H),
        vx: r.vx * 0.68 + dx * 93,
        vy: r.vy * 0.68 + dy * 93,
        phase: t + side,
        family: r.family,
        beamed: r.beamed,
        size: r.size - 1,
      });
    }
  }
  function fire() {
    if (cool || dead || clear || c.over) return;
    const dx = Math.cos(angle),
      dy = Math.sin(angle);
    shots.push({
      x: ship.x + dx * 17,
      y: ship.y + dy * 17,
      vx: dx * 531 + ship.vx,
      vy: dy * 531 + ship.vy,
      life: 1.06,
      hostile: false,
      wrapped: false,
    });
    cool = jam > 0 ? 0.167 : 0.238;
    cue(jam > 0 ? "zapbig" : "zap", ship.x, 0.32, 265);
  }
  function tick(dt: number) {
    t += dt;
    mend = Math.max(0,mend-dt);
    if (finale > 0) {
      finale = Math.max(0,finale-dt);
      spin += dt*7;
      const f = Math.min(1,dt*5);
      guardX += (sx-guardX)*f;
      guardY += (sy-guardY)*f;
      for (const r of rocks) {
        r.x += (sx-r.x)*f;
        r.y += (sy-r.y)*f;
      }
      if (!finale) {
        c.extraCoins += Math.min(5,spent);
        c.fx.burst(sx,sy+top,tint,58);
        cue(wave===3 ? "boombig" : "boom",sx,0.8);
        rocks.length = 0;
        gravity = shards = 0;
        clear = 1.5;
        if (wave===3) c.fx.confetti(720);
      }
      return;
    }
    if (clear) {
      clear = Math.max(0, clear - dt);
      if (!clear) {
        if (wave === 3) c.finish(c.progress >= c.goal);
        else spawn();
      }
      return;
    }
    if (dead) {
      dead = Math.max(0, dead - dt);
      if (!dead) restart();
      return;
    }
    cool = Math.max(0, cool - dt);
    immune = Math.max(0, immune - dt);
    const key = +(button === 2 || c.held("right")) - +(button === 0 || c.held("left"));
    if (key && gap(desired - angle, 2 * pi) * key < dt * 4.7) desired = angle + key * dt * 4.7;
    angle += clamp(gap(desired - angle, 2 * pi), -dt * 6, dt * 6);
    if (c.held("up") || button === 1) push = 0.12;
    if (push > 0) {
      push -= dt;
      ship.vx += Math.cos(angle) * dt * 273;
      ship.vy += Math.sin(angle) * dt * 273;
      const limit = Math.max(1, Math.hypot(ship.vx, ship.vy) / 296);
      ship.vx /= limit;
      ship.vy /= limit;
    }
    move(ship, dt);
    shock -= dt;
    jam -= dt;
    wreck = drift(wreck, dt);
    if (loose) tow = drift(tow, dt);
    else if (tow) {
      tow.x = 720 - saucer * 160 - 102;
      tow.y = 118;
    }
    for (const r of rocks)
      if (r.family && (r.x + r.vx * dt < stage.l || r.x + r.vx * dt >= stage.r || r.y + r.vy * dt < 0 || r.y + r.vy * dt >= H))
        r.beamed = true;
    salvage(dt);
    if (dead || finale) return;
    if (shooting) fire();
    spin += dt * 6;
    if (gravity > 0) {
      gravity = Math.max(0, gravity - dt);
      for (const r of rocks) {
        const a = Math.atan2(gap(sy - r.y, H), gap(sx - r.x, wide()));
        r.vx += dt * 160 * Math.cos(a);
        r.vy += dt * 160 * Math.sin(a);
        const speed = Math.max(1, Math.hypot(r.vx, r.vy) / 185);
        r.vx /= speed;
        r.vy /= speed;
      }
    } else if (shards > 0 && (volley -= dt) <= 0) {
      const a = angle + (shards % 2 ? -1 : 1) * 0.13;
      shots.push({
        x: ship.x,
        y: ship.y,
        vx: Math.cos(a) * 650,
        vy: Math.sin(a) * 650,
        wrapped: false,
        hostile: false,
        life: 1.42,
      });
      shards--;
      volley = 0.14;
      cue("swish", ship.x, 0.35, 220);
    }
    for (const r of rocks) {
      move(r, dt);
      if (level === 6 && r.size > 0) r.x = across(r.x + dt*55*Math.cos(t*2+r.phase));
      if (zone === 4 && r.size === 0) {
        const a = t * 2 + r.phase;
        r.x = across(r.x + dt * 48 * Math.sin(a));
        r.y = wrap(r.y + dt * 48 * Math.cos(a), H);
      }
      if (near(ship, r) < radius(r) + 12) hurt();
    }
    if (dead) return;
    hostile -= dt;
    if (hostile <= 0 && !guard) {
      hostile = zone >= 2 ? 5.2 : 6.8;
      saucer = 4.4;
      raids++;
      cue("jet", 0, 0.5);
      if (active) {
        if (raids % 2 === 1) {
          loose = false;
          tow = { x: stage.l - 80, y: 118, vx: 32, vy: 14, ttl: 9 };
        }
      }
    }
    if (saucer > 0) {
      saucer -= dt;
      if (saucer <= 0 && !loose) tow = undefined;
      if (saucer <= 3.45 && saucer + dt > 3.45) {
        const x = 720 - saucer * 160,
          y = 96,
          theta = raids % 2 ? Math.random() * pi : Math.atan2(ship.y - y, ship.x - x) + (jam > 0 ? 1.2 : 0);
        if (zone >= 3)
          for (const j of [-1, 1])
            shots.push({
              x,
              y,
              vx: 170 * Math.cos(theta + j * 0.35),
              vy: 170 * Math.sin(theta + j * 0.35),
              hostile: true,
              wrapped: false,
              life: 2.6,
            });
        shots.push({
          x,
          y,
          vx: 183 * Math.cos(theta),
          vy: 183 * Math.sin(theta),
          life: 3.1,
          hostile: true,
          wrapped: false,
        });
      }
    }
    for (const s of shots) {
      s.life -= dt;
      const ox = s.x,
        oy = s.y;
      move(s, dt);
      if (Math.abs(ox - s.x) > 300 || Math.abs(oy - s.y) > 300) s.wrapped = true;
      if (s.hostile) {
        if (near(ship, s) < 24) {
          hurt();
          s.life = 0;
        }
        continue;
      }
      // Crystals accept only a tractor lock. Stop stray fire at the near rim.
      if (call && crystals.some(p => Math.hypot(p.x - s.x, p.y - s.y) < 62)) {
        s.life = 0;
        continue;
      }
      if (tow && !loose && saucer > 0 && s.x > tow.x + 12 && s.x < tow.x + 83 && Math.abs(s.y - 108) < 18) {
        loose = true;
        s.life = 0;
        cue("chain", s.x);
        continue;
      }
      if (saucer > 0 && near(s, { x: 720 - saucer * 160, y: 96 }) < 36) {
        cue("shatter", s.x);
        c.fx.burst(720 - saucer * 160, 96 + top, "#dc62ac", 16);
        saucer = 0;
        if (!loose) tow = undefined;
        s.life = 0;
        immune = Math.max(immune, 1);
        c.extraCoins += 2;
        continue;
      }
      for (let i = rocks.length - 1; i >= 0; i--)
        if (near(s, rocks[i]) <= radius(rocks[i]) + 5) {
          crack(i, s);
          s.life = 0;
          break;
        }
    }
    retain(shots, (s) => s.life > 0);
    if (!rocks.length && (!radio || c.progress >= quota())) {
      clear = 1.5;
      cue("confetti", 360, 0.72);
      for (let j = 0; j < 7; j++) c.fx.burst(100 + j * 86, top + H / 2 + Math.sin(j * 2) * 130, tint, 30);

    }
  }
  function update(dt: number) {
    if (freeze>0) { freeze -= dt; return; }
    const n = Math.ceil(dt * c.speed * 112);
    for (let i = 0; i < n && !c.over; i++) tick((c.speed * dt) / n);
  }
  function point(p: Pt) {
    desired = Math.atan2(p.y - top - ship.y, p.x - ship.x);
  }
  function solve() {
    if (dead || clear || finale || c.over) return;
    let best = Infinity,
      turn = angle,
      threat = false;
    for (const r of rocks) {
      const dx = gap(r.x - ship.x, wide()),
        dy = gap(r.y - ship.y, H),
        dist = Math.hypot(dx, dy),
        lead = dist / 531;
      const a = Math.atan2(dy + (r.vy - ship.vy) * lead, dx + (r.vx - ship.vx) * lead);
      const cost = dist - radius(r) + Math.abs(gap(a - angle, 2 * pi)) * 28;
      if (cost < best) {
        best = cost;
        turn = a;
      }
      if (dist - radius(r) < 58) threat = true;
    }
    if (immune < 0.32 && (threat || shots.some((s) => s.hostile && near(s, ship) < 75)) && warp) {
      jump();
      return;
    }
    if (call && warm < 1.4) {
      const i = call.options.indexOf(call.target);
      desired = bearing(crystals[i]);
      if (selected === i) chosen = i;
    } else desired = turn;
    shooting = true;
  }
  function down(p: Pt) {
    point(p);
    if (!call && gravity > 0.25) gravity = 0.25;
    shooting = true;
  }
  navigate(c, (word) => {
    const i = call?.options.indexOf(word) ?? -1;
    if (i < 0) return;
    if (chosen < 0) {
      chosen = i;
      cue("tick");
    }
    immune = Math.max(immune, 0.25);
    desired = bearing(crystals[i]);
    shooting = true;
  });
  function draw(g: G) {
    g.fillStyle = ["#0c1831", "#21102e", "#2f2135", "#0b2d3c", "#381629"][zone];
    g.fillRect(0, 0, 720, 1000);
    const painted = scene(g, land, [0, 0, 3, 0, 1][zone], { scroll: -t * 4 });
    g.fillStyle = "#05082055";
    g.fillRect(stage.l,top-50,wide(),H+150);
    text(g, "◆ " + wave + " / 3", 101, 183);
    art(g,mineral,285,183,36);
    text(g, Math.min(captured,needed)+" / "+needed,378,183);
    art(g,raider,610,184,51);

    g.save();
    g.translate(0, top);
    g.beginPath();
    g.rect(stage.l, 0, wide(), H);
    g.clip();
    for (let i = 0; i < (painted ? 0 : more(76)); i++) oval(g, across(i * 149), (i * 321 + t * 4) % H, 2, 2, "#a3ceff88");
    if (gravity > 0) {
      oval(g, sx, sy, 82, 82, "#0a0a1c");
      for (let j = 0; j < 6; j++) {
        const radius = 20 + ((spin * 30 + j * 24) % 141);
        ring(g, sx, sy, radius, tint + "90", 0.8);
        oval(g, sx + radius * Math.cos(spin + j), sy + radius * Math.sin(spin + j), 8, 8, "#fff6be");
      }
    }
    for (const r of rocks) {
      const rad = radius(r);
      for (let k = -1; k <= 1; k++)
        for (let j = -1; j <= 1; j++) {
          const x = r.x + k * wide(),
            y = r.y + j * H;
          if (x < stage.l - rad || x > stage.r + rad || y < -rad || y > H + rad) continue;
          g.save();
          g.translate(x, y);
          g.rotate(t * 0.5 + r.phase);
          if (art(g, mineral, 0, 0, rad * 2.1)) { g.restore(); if (r.family) ring(g, x, y, rad * 0.72, "#80ffcf"); continue; }
          g.beginPath();
          for (let l = 0; l < 11; l++) {
            const a = (l * 2 * pi) / 11,
              len = rad * (0.95 + 0.13 * Math.sin(l * 53 + r.phase));
            g.lineTo(Math.cos(a) * len, Math.sin(a) * len);
          }
          g.closePath();
          g.fillStyle = ["#af664a", "#965246", "#79505b"][r.size];
          g.fill();
          g.strokeStyle = "#ffbc82";
          g.lineWidth = 3;
          g.stroke();
          line(g, -rad * 0.74, -rad * 0.32, -rad * 0.46, -rad * 0.65, "#ffdaac", rad * 0.13);
          line(g, rad * 0.6, rad * 0.5, rad * 0.3, rad * 0.7, "#39263c", rad * 0.16);
          oval(g, -rad * 0.33, rad * 0.25, rad * 0.31, rad * 0.25, "#44293d88");
          oval(g, rad * 0.29, -rad * 0.27, rad * 0.21, rad * 0.18, "#44293d88");
          g.restore();
          if (r.family) ring(g, x, y, rad * 0.72, "#80ffcf");
        }
    }
    if (guard) {
      const rad = 54 + 6*wave;
      art(g,raider,guardX,guardY,rad*1.72,{rot:Math.sin(t*3)*0.13});
      if (!call) {
        ring(g,guardX,guardY,rad+entry*40,tint,Math.min(1,(needed-captured)/(wave+1)));
        if (level>1 && fireIn < 1.4) line(g,guardX,guardY,ship.x,ship.y,"#ff947488",4);
      }
      for(let j=0;j<Math.min(6,captured);j++){
        const a=t*2+j*pi/3;
        art(g,mineral,guardX+rad*Math.cos(a),guardY+rad*Math.sin(a),25,{rot:a});
      }
    }
    if (saucer > 0) {
      if (!art(g, raider, 720 - saucer * 160, 96, 62, { rot: Math.sin(t * 5) * 0.1 })) oval(g, 720 - saucer * 160, 99, raids % 2 ? 37 : 24, 10, "#dc62ac");
    }
    for (const s of shots) oval(g, s.x, s.y, s.hostile ? 10 : 5, s.hostile ? 10 : 5, s.hostile ? "#ff6691" : "#99fef6");
    if (tow && !loose) line(g, tow.x, tow.y, tow.x + 102, 96, "#90fff7", 4);
    if (shock > 0) ring(g, sx, sy, (0.84 - shock) * 316, "#7dfde7");
    for (const a of [wreck, tow])
      if (a) {
        ring(g, a.x, a.y, 37, a === wreck ? "#fc9e66" : "#9ff0fa");
        if (!art(g, "capsule", a.x, a.y, 44, { rot: Math.sin(t * 2) * 0.4 })) ring(g, a.x, a.y, 19, "#ffd971");
      }
    if (!dead) {
      const travel = Math.hypot(ship.vx, ship.vy);
      if (travel > 22) line(g, ship.x, ship.y, ship.x + ship.vx * 0.35, ship.y + ship.vy * 0.35, "#64f0ef82", 3);
      for (const s of shots) if (!s.hostile && s.wrapped) ring(g, s.x, s.y, 10, "#ffe086");
    }
    if (!dead) {
      g.save();
      g.translate(ship.x, ship.y);
      if (!painted) oval(g, 0, 0, 34, 34, "#090f2b");
      for (let j = 0; j < shards; j++) {
        const a = spin + (j * 2 * pi) / shards;
        oval(g, Math.cos(a) * 54, Math.sin(a) * 54, 9, 9, tint);
        oval(g, Math.cos(a) * 54 - 2, Math.sin(a) * 54 - 2, 4, 4, "#fff");
      }
      g.rotate(angle);
      line(g, -12, 0, -29 - 5 * Math.cos(t * 30), 0, "#ffac3f", 10);
      if (immune) ring(g, 0, 0, 37, "#5dffd6", Math.min(1, immune / 2.5));
      if (push > 0) line(g, -17, 0, -42, 0, "#ff985f", 11);
      if (!art(g, "shiphero", 0, 0, 76, { rot: Math.PI / 2 })) {
        for (const side of [-1, 1]) line(g, 23, 0, -19, side * 17, "#9cf7ff", 8);
        line(g, -15, 0, 14, 0, "#48b4ff", 12);
      }
      g.restore();
    }
    if (finale) {
      const f = finale/1.45;
      line(g,ship.x,ship.y,sx,sy,tint,5+f*8);
      art(g,raider,guardX,guardY,Math.max(4,(wave===3?175:124)*f),{rot:(1-f)*4});
      ring(g,guardX,guardY,120*f,tint);
      for(let j=0;j<6;j++) {
        const a=spin+j*pi/3;
        art(g,mineral,guardX+96*f*Math.cos(a),guardY+96*f*Math.sin(a),32*f+4,{rot:a});
      }
    }
    if (mend) art(g,"pwheart",ship.x,clamp(ship.y-90,42,H-42),52);
    if (call) {
      const centers = crystals.map(p => p.x);
      call.options.forEach((w, i) => {
        const p = crystals[i];
        ring(g, p.x, p.y, 61, "#ffce61", 1 - Math.max(0, warm) / (3.8*c.speed));
        if (i === selected || i === chosen) {
          line(g, ship.x, ship.y, p.x, p.y, "#7affe677", 6);
          ring(g,p.x,p.y,59,"#ffdf67",chosen>=0 ? lock/0.28 : 1);
        }
        c.item(g, w, call!.mode, p.x, p.y, 98, rowCard(centers, c.hintOn && w === call!.target));
      });
    }
    if (clear || dead) text(g, clear ? "✓" : "✹", 360, H / 2, 74);
    if (!shooting) text(g, "Ⅱ", ship.x, ship.y - 50, 36);
    g.restore();
    text(g, "✧ " + warp, 360, 835, 32, tint);
  }
  onSurge(c, () => {
    warp++;
    jam = 8;
    immune = 5;
  });
  return {
    destroy: remove,
    draw,
    update,
    solve,
    down,
    move(p: Pt) {
      if (button < 0 && c.ptr.down) point(p);
    },
    up() {
      button = -1;
    },
    dir(d: Dir) {
      if (d === "down") jump();
      else if (d === "up") push = 0.28;
      else desired = angle + (d === "left" ? -0.14 : 0.14);
    },
    act() {
      if (call) {
        if (selected >= 0 && chosen < 0) chosen = selected;
        shooting = true;
        cue("tick");
        return;
      }
      if (shards) {
        gravity = 0;
        volley = 0;
        c.sfx("jump");
      } else {
        shooting = !shooting;
        cue(shooting ? "switch" : "lever");
      }
    },
    dbg: () => ({
      ship,
      height: H,
      crystals,
      desired,
      warm,
      lock,
      immune,
      live: !!call, selected, chosen, finale, captured, needed, guard,
      clear,
      bolts: shots,
      angle,
      shooting,
      wave,
      hits,
      families,
      jam,
      saves,
      shock,
      loose,
      splits,
      cross,
      dead,
      warp,
      raids,
      left: rocks.length,
      rocks,
      shots: shots.length,
    }),
  };
}
