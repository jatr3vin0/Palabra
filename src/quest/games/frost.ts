import { plinth, token } from "./relief";
import { across, more, stage } from "../stage";
import { art, fill, scene, who } from "./paint";
import { navigate, reading } from "./listening";
import { controls } from "./padStart";
import { onSurge } from "./surge";
import { effect, guided } from "./coach";

import type { GameCtx, GameDef, Dir, Pt, Round } from "../engine";
import { T } from "../spoken";
import { clamp } from "../draw";
import { oval, runner, slab, ring, line, retain, type G } from "./field";
export const nieve: GameDef = {
  id: "nieve",
  mechanic: "snow-roll",
  name: { es: "Alud de palabras", en: "Word Avalanche" },
  icon: "❄️",
  theme: "night",
  goal: 8,
  howto: {
    es: "Lanza nieve. Empuja las bolas. El paquete indicado duplica tu fuerza.",
    en: "Throw snow. Push snowballs. The named package doubles your power.",
  },
  make: (c) => guided(c, "nieve", () => frost(c, true)),
};
type Ice = { left: number; right: number; y: number };
type Foe = {
  x: number;
  ice: Ice;
  dir: number;
  snow: number;
  max: number;
  thaw: number;
  gone: boolean;
  timer: number;
  hp?: number;
  angry?: boolean;
  mark?: boolean;
  attack?: number;
};
type Ball = Pt & { dx: number; dy: number; life: number; hits: number; marked?: boolean };
type Flake = Pt & { speed: number; life: number };
const floor = 843;
const drawText = (g: G, t: string, x: number, y: number, s = 25, col = "#f6fcff") => {
  g.font = "900 " + s + "px system-ui";
  g.fillStyle = col;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(t, x, y);
};
export function frost(c: GameCtx, radio = false) {
  c.manualEnd = true;
  const remove = controls(c, "nieve", ["↑", "↓"]);
  let read = 0;
  const level = (c as GameCtx & { level?: number }).level ?? 1;
  const land = ["snow","camp","cave","mine","peaks","castle","jungle","station","volcano","palace"][level-1];
  const terrain = ["platsnow","platwood","platstone","platwood","platcloud","platstone","platgrass","platsteel","platlava","platbrass"][level-1];
  const guard = ["penguin","r-wolf","bat","horned1","snowman","pbknight","owlred1","robot1","horned3","horned2"][level-1];
  const cuts = [[1,-1,1],[2,2,2],[-2,2,-2],[3,-1,3],[0,3,-3],[-3,-2,2],[1,3,-2],[-1,-3,3],[3,-3,0],[-3,1,3]][level-1];
  const zone = Math.floor((level - 1) / 2);
  const sky = ["#162544", "#103d51", "#241849", "#432548", "#411627"][zone];
  const ridge = ["#274872", "#266779", "#543d83", "#713960", "#802b43"][zone];
  const scaleY = () => stage.wide ? .77 : .89;
  const offsetY = () => stage.wide ? 119 : 65;
  const screenY = (y: number) => offsetY()+scaleY()*y;
  const size = (b: Ball) => 39 + Math.min(24, 7 * b.hits);
  let gust = 0,
    gustY = 0,
    kick = false,
    locked = -1;
  const hero = { x: 360, y: floor, vx: 0, vy: 0, dir: 1 };
  const ice: Ice[] = [],
    foes: Foe[] = [],
    snow: Flake[] = [],
    shots: Flake[] = [],
    rolls: Ball[] = [],
    loot: Pt[] = [];
  let round = 0,
    ground = 0,
    hold = 0,
    tap = 0,
    walking = 0,
    jump = 0,
    down = 0,
    firing = false,
    clock = 0,
    blink = 0,
    throwTime = 0,
    retry = 0,
    clear = 0,
    chain = 0,
    thaws = 0,
    launches = 0,
    shield = false,
    falls = 0;
  const stages = 5;
  let splitReady=false;
  let chase:Foe|undefined, stop=0, combo=0, repairs=0;
  const finalCall=()=>round===stages && c.progress===c.goal-1;
  const emergency = () => finalCall() && foes.length===0;
  let supply: Round | undefined,
    boost = 0,
    voice = 0,
    shelf = 0;
  const boxes: Pt[] = [];
  const colors = [T.powerRed, T.powerBlue, T.goldBell, T.pigmentGreen],
    weather = [T.windF, T.hailF, T.snowStorm];
  let potion: (Pt & { kind: number; ttl: number }) | undefined,
    power = -1,
    duration = 0,
    ride: Ball | undefined,
    gate = false,
    saves = 0;
  const quota = () => Math.floor((round * c.goal) / stages);
  const nextCue = { stepsnow: 0, shatter: 0, coin: 0, land: 0, glass: 0, block: 0, drip: 0, roll: 0 };
  function iceSound(name: keyof typeof nextCue, x: number, vol = 0.45) {
    const now = performance.now();
    if (nextCue[name] > now) return;
    nextCue[name] = now + (name === "stepsnow" ? 310 : 165);
    c.sfx(name, { vol, pan: (x - 360) / 400 });
  }
  // Spread supplies across the ledge. A pilot camping one post must move
  // to a different picture after two deliveries, even across stage changes.
  let lastPost = -1, run = 0, post = -1;
  function stock(r: number) {
    if (c.cruising || !radio || supply || c.progress >= quota()) return;
    locked = -1;
    chase=undefined;
    kick = false;
    supply = c.round(3);
    read = 3.2;
    firing = false;
    shelf = r;
    const bar = ice[r];
    boxes.length = 0;
    for (const x of [bar.left + 78, (bar.left + bar.right) / 2, bar.right - 78]) boxes.push({ x, y: bar.y - 36 });
    post = supply.options.indexOf(supply.target);
    if (!supply.sides && post === lastPost && run >= 2) {
      const other = (post + 1 + Math.floor(Math.random() * 2)) % 3;
      [boxes[post], boxes[other]] = [boxes[other], boxes[post]];
      post = other;
    }
    // Count successful deliveries only. A miss cannot replenish a mined-out post.
    voice = 2;
  }
  function grab() {
    if (!supply || ground <= 0) return;
    for (let i = 0; i < boxes.length; i++) {
      const b = boxes[i];
      if (Math.abs(b.y - hero.y + 36) > 18 || Math.abs(hero.x - b.x) > 43) continue;
      const w = supply.target,
        ok = w === supply.options[i];
      locked = -1;
      c.answer(ok, b.x, screenY(b.y - 55), w);
      stop=0.055;
      combo=ok ? combo+1 : 0;
      splitReady=ok;
      if (ok) {
        run=post===lastPost ? run+1 : 1;
        lastPost=post;
        if(combo>=3 && repairs<2 && c.lives<((c as GameCtx & {maxLives?: number}).maxLives ?? 3)){
          c.lives++; combo=0; repairs++;
          c.sfx("power");
          c.fx.burst(hero.x,screenY(hero.y-32),"#ff839b",12);
        }
        if(c.progress===c.goal) {
          c.sfx("thunder",{vol:0.6});
          for(const ledge of ice) c.fx.burst(360,screenY(ledge.y-32),"#c6ffff",28);
          for(let i=1;i<=3;i++) rolls.push({x:360,y:ice[i].y,dx:i%2?504:-504,dy:0,life:2,hits:3,marked:false});
        }
        boost = 10;
        gust = 1.1;
        gustY = ice[shelf].y - 32;
        for (const a of foes)
          if ((a.ice === ice[shelf] || (combo>=3 && a.ice===ice[shelf-1])) && !a.gone) {
            a.snow = a.max;
            a.thaw = 6;
            c.fx.burst(a.x, screenY(gustY), "#72ddff", 14);
          }
        shots.length = 0;
        c.sfx("wind", { vol: 0.55 });
        blink = Math.max(2, blink);
        shield = true;
        c.fx.burst(b.x, screenY(b.y), "#fff25e", 15);
      } else {
        boost = 0;
        blink = 2.4;
        c.fx.burst(b.x, screenY(b.y), "#ff7544", 27);
      }
      supply = undefined;
      voice = 2.5;
      break;
    }
  }
  function start() {
    chase=undefined;
    hero.x = 360;
    hero.y = floor;
    hero.vx = hero.vy = 0;
    hero.dir = 1;
    blink = 3.65;
    ground = 0.12;
    hold = walking = jump = down = throwTime = 0;
    firing = false;
  }
  function setup() {
    round++;
    gust = 0;
    start();
    ice.length = foes.length = snow.length = shots.length = rolls.length = loot.length = 0;
    for (let i = 0; i < 4; i++) {
      const side=i ? cuts[(i+round-2)%3]*(round%2 ? 1 : -1) : 0;
      const cut=Math.abs(side)*68;
      const bar={left:15+(side>0 ? cut:0), right:705-(side<0 ? cut:0), y:floor-i*159};
      ice.push(bar);
      const n = level===1 && round===1 ? 1 : i === 0 ? 2 : i === 3 || i === (round % 2) + 1 || level >= 6 ? 2 : 1;
      for (let j = 0; j < n; j++) {
        const boss = i === 3 && !j && (round === stages || round === 3 || (round===1 && (level===5 || level===10)));
        foes.push({
          x: bar.left + (bar.right - bar.left) * (n === 1 ? (i ? 0.5 : 0.15) : j ? 0.83 : 0.17),
          ice: bar,
          dir: j ? -1 : 1,
          snow: 0,
          max: boss ? 6 : 3,
          hp: boss ? (level===10 && round===stages ? 4 : round===1 ? 2 : 3) : 1,
          attack: (level + round) % 3,
          angry: zone >= 2 && i === zone - 1 && !j,
          mark: i === 2 && !j,
          thaw: 0,
          gone: false,
          timer: 2 + i * 0.53 + j,
        });
      }
    }
    shelf = 0;
    boost = 0;
    supply = undefined;
    voice = 0.85;
    shelf = 2;
    ride = potion = undefined;
    gate = false;
    duration = 0;
    power = -1;splitReady=false;
    saves = 0;
  }
  setup();
  function damage() {
    if (clock<5*c.speed || blink > 0 || clear || retry || c.over) return;
    blink = 1.6;
    if (shield) {
      shield = false;
      effect(c, "guard", hero.x, screenY(hero.y - 30));
      c.sfx("guard");
      return;
    }
    c.hurt(hero.x, screenY(hero.y - 30));
    retry = 0.85;
  }
  function launch(a: Foe) {
    stop=0.05;
    if ((a.hp ?? 1) > 1) {
      a.hp!--;
      a.snow = 0;
      a.dir *= -1;
      blink = 1.7;
      a.x = a.dir > 0 ? a.ice.left + 42 : a.ice.right - 42;
      c.sfx("ogre");
      return;
    }
    a.gone = true;
    launches++;
    rolls.push({ x: a.x, y: a.ice.y, dx: hero.dir * 504, dy: 0, life: 3.1, hits: 0, marked: a.mark });
    if(splitReady){
      splitReady=false;
      rolls.push({x:a.x,y:a.ice.y,dx:-hero.dir*504,dy:0,life:2.2,hits:0,marked:false});
      c.fx.burst(a.x,screenY(a.ice.y-36),"#8de9ff",14);
    }
    loot.push({ x: a.x, y: a.ice.y - 36 });
    iceSound("roll", a.x, 0.6);
  }
  function fire() {
    if (read || clear || retry || c.over) return;
    if (supply) {
      if (locked < 0)
        locked = boxes.reduce(
          (best, b, i) => (Math.abs(b.x - hero.x) < Math.abs(boxes[best].x - hero.x) ? i : best),
          0,
        );
      if (Math.abs(boxes[locked].x - hero.x) < 43) grab();
      return;
    }
    if (throwTime > 0) {
      kick = true;
      return;
    }
    kick = false;
    for (const a of foes)
      if (!a.gone && a.snow >= a.max && Math.abs(a.x - hero.x) < 83 && Math.abs(a.ice.y - hero.y) < 55) {
        launch(a);
        throwTime = 0.26;
        return;
      }
    const close = foes.find((a) => !a.gone && Math.abs(a.ice.y - hero.y) < 43 && Math.abs(a.x - hero.x) < 79);
    if (close) hero.dir = Math.sign(close.x - hero.x) || hero.dir;
    snow.push({ x: hero.x, y: hero.y - 32, speed: hero.dir * 540, life: power === 2 ? 0.98 : 0.55 });
    throwTime = 0.205;
    c.sfx("tick", { vol: 0.36 });
  }
  function roll(dt: number) {
    for (const b of rolls) {
      b.life -= dt;
      b.x += b.dx * dt;
      if (b.x < 28 || b.x > 692) {
        iceSound("block", b.x);
        b.dx = -b.dx;
        b.x = clamp(b.x, 28, 692);
      }
      const before = b.y;
      b.dy += dt * 1520;
      b.y += dt * b.dy;
      for (const bar of ice)
        if (before <= bar.y && b.y >= bar.y && b.x >= bar.left && b.x <= bar.right) {
          if (b.dy > 200) { falls++; iceSound("land", b.x); }
          b.dy = 0;
          b.y = bar.y;
        }
      for (const a of foes)
        if (!a.gone && a.max <= 3 && Math.abs(b.y - a.ice.y) < 53 && Math.abs(b.x - a.x) < size(b) + 20) {
          a.gone = true;
          b.hits++;
          c.extraCoins += b.hits;
          if (b.hits >= 2 && radio && !supply && voice<=0) { c.say(b.hits >= 3 ? T.snowThree : T.chargeTwo); voice=1.8*c.speed; }
          if (b.hits >= 1) {
            potion = { x: a.x, y: a.ice.y - 32, kind: b.marked ? 3 : (round + launches) % 4, ttl: 6 };
            if (radio && !supply && b.hits === 1 && voice<=0) { c.say(colors[potion.kind]); voice=1.8*c.speed; }
          }
          chain = Math.max(chain, b.hits);
          loot.push({ x: a.x, y: a.ice.y - 30 });
          iceSound("shatter", a.x, 0.62);
          c.fx.burst(a.x, screenY(a.ice.y - 33), "#cafbff", 18 + b.hits * 4);

          if (b.hits >= 2) shield = true;
        }
    }
    retain(rolls, (b) => b.life > 0);
  }
  function update(dt: number) {
    if (c.over) return;
    if(stop>0){stop-=dt;return;}
    dt *= c.speed;
    if (read > 0) {
      read = reading(c, read - dt);
      return;
    }
    clock += dt;
    gust = Math.max(0, gust - dt);
    if (locked >= 0 && supply) travelTo(locked);
    voice -= dt;
    boost -= dt;
    blink -= dt;
    throwTime -= dt;
    if (clear) {
      clear -= dt;
      if (clear <= 0) {
        clear = 0;
        if (round === stages) c.finish(c.progress >= c.goal);
        else setup();
      }
      return;
    }
    if (retry) {
      retry -= dt;
      if (retry <= 0) {
        retry = 0;
        start();
      }
      return;
    }
    if (chase && !supply) {
      if(chase.gone || !foes.includes(chase)) chase=undefined;
      else {
        const dy=chase.ice.y-hero.y, dx=chase.x-hero.x;
        const cross=Math.abs(dy)>45;
        const aim=cross ? 360-hero.x : dx;
        if(Math.abs(aim)> (cross ? 28 : 104)) steer(aim<0?"left":"right");
        else walking=0;
        if(cross && ground>0 && Math.abs(aim)<104) steer(dy<0?"up":"down");
        if(!cross) {
          hero.dir=dx<0?-1:1;
          if(chase.snow>=chase.max && throwTime<=0) {launch(chase);throwTime=0.26;}
          else if(Math.abs(dx)<292 && throwTime<=0) fire();
        }
      }
    }
    walking -= dt;
    if ((duration -= dt) <= 0) power = -1;
    if (potion) {
      potion.ttl -= dt;
      if (Math.hypot(potion.x - hero.x, potion.y - hero.y + 32) < 55) {
        duration = 7;
        power = potion.kind;
        potion = undefined;
        c.sfx("power");
      } else if (potion.ttl <= 0) potion = undefined;
    }
    if (ride && (ride.life <= 0 || jump > 0 || down > 0)) {
      ground = 0.12;
      ride = undefined;
    }
    jump -= dt;
    ground -= dt;
    down -= dt;
    const d = Number(c.held("right")) - Number(c.held("left")) || hold || (walking > 0 ? tap : 0);
    if (d) hero.dir = d;
    hero.vx += (d * (power === 0 ? 402 : 302) - hero.vx) * Math.min(1, dt * (d ? 13 : 8));
    hero.x = clamp(hero.x + hero.vx * dt, 24, 696);
    if (jump > 0 && (ground > 0 || (power === 3 && hero.y > 355))) {
      hero.vy = -765;
      ground = jump = 0;
      c.sfx("jump", { vol: 0.48 });
    }
    const old = hero.y;
    hero.vy += dt * 1510;
    hero.y += hero.vy * dt;
    if (hero.vy >= 0)
      for (const bar of ice)
        if (
          (down <= 0 || bar.y === floor) &&
          old <= bar.y &&
          hero.y >= bar.y &&
          hero.x >= bar.left &&
          hero.x <= bar.right
        ) {
          if (hero.vy > 180) iceSound("land", hero.x);
          else if (Math.abs(hero.vx) > 65) iceSound("stepsnow", hero.x, 0.32);
          hero.vy = 0;
          hero.y = bar.y;
          ground = 0.11;
        }
    if (!ride && hero.vy >= 0 && down <= 0)
      ride = rolls.find((b) => Math.abs(hero.x - b.x) < 43 && old <= b.y - 66 && hero.y >= b.y - 78);
    if (ride) {
      hero.x = ride.x;
      hero.y = ride.y - 2 * size(ride) + 4;
      hero.vy = 0;
      ground = 0.12;
      if (!gate && Math.abs(hero.x - 360) < 39) {
        gate = true;
        c.extraCoins += 5;
        shield = true;
        boost = 6;
        c.sfx("gate");
        c.fx.popup(360, screenY(hero.y - 80), "+5", "#fff");
        if (radio && !supply && voice<=0) {c.say(T.gateF);voice=1.8*c.speed;}
      }
    }
    if (!supply && !ride && voice <= 0 && c.progress < quota() && (!finalCall() || !foes.length)) {
      stock(emergency()?2:shelf===1?2:1);
      if (supply) return;
    }
    if ((firing || kick) && !supply) fire();
    for (const p of snow) {
      p.x += dt * p.speed;
      p.life -= dt;
      for (const a of foes)
        if (!a.gone && a.snow < a.max && Math.abs(a.ice.y - 32 - p.y) < 40 && Math.abs(p.x - a.x) < 40) {
          p.life = 0;
          a.snow = Math.min(a.max, a.snow + (boost > 0 || power === 1 ? 2 : 1));
          a.thaw = a.snow === a.max ? 5 - (3 - (a.hp ?? 3)) * 0.8 : 2.2;
          iceSound(a.snow === a.max ? "glass" : "stepsnow", p.x);
          c.fx.burst(p.x, screenY(p.y), "#faffff", 8);
          break;
        }
    }
    retain(snow, (p) => p.life > 0);
    roll(dt);
    retain(foes, (a) => !a.gone);
    for (const a of foes) {
      if (a.snow) {
        if (radio && !supply && a.snow === a.max && a.thaw > 1.3 && a.thaw - dt <= 1.3 && voice <= 0) {
          c.say(T.thaw);
          voice = 1.7;
        }
        a.thaw -= dt;
        if (a.thaw <= 0) {
          if (a.snow === a.max) iceSound("drip", a.x);
          a.angry = true;
          a.snow--;
          a.thaw = 0.5;
          thaws++;
        }
      }
      if (a.snow >= a.max) continue;
      if (supply && a.ice===ice[shelf]) continue;
      // Creatures slow down while a word is up, but they still walk and still bite.
      const surge=(level===3||level===4||level>=8) && Math.sin(clock*2.3+a.ice.y)>0.6;
      const stride=surge?1.42:1;
      a.x += stride*c.calm*(supply ? 0.45 : 1) * dt * a.dir * (a.snow ? 22 : (a.angry ? 120 : 70) + level * 4 + round * 6);
      if (a.x > a.ice.right - 33) a.dir = -1;
      if (a.x < a.ice.left + 33) a.dir = 1;
      if (!a.snow && Math.abs(hero.y - a.ice.y) < 51 && Math.abs(hero.x - a.x) < 42 && !(supply && locked >= 0)) damage();
      if (supply) continue;
      if (a.max > 3 && a.timer > 1 && a.timer - dt*c.calm <= 1 && !a.snow && radio && voice<=0) { c.say(weather[a.attack ?? 0]); voice=1.8*c.speed; }
      if (a.max > 3 && !a.snow && (a.timer -= dt*c.calm) <= 0) {
        c.sfx(!a.attack ? "whoosh" : a.attack === 2 ? "growl" : "wind", { vol: 0.55 });
        if (!a.attack) {
          a.dir = hero.x > a.x ? 1 : -1;
          a.x = clamp(a.x + a.dir * 110, a.ice.left + 40, a.ice.right - 40);
        } else if (a.attack === 2 && foes.length < 8) foes.push({ ...a, hp: 1, max: 3, dir: -a.dir });
        else {
          shots.push({ x:a.x, y:a.ice.y-26, speed:hero.x>a.x?161:-161,life:3 });
          if(level>=8) shots.push({x:a.x,y:a.ice.y-26,speed:hero.x>a.x?-114:114,life:3});
        }
        a.attack = ((a.attack ?? 0) + 1) % 3;
        a.timer = 2.9;
      }
    }
    for (const p of shots) {
      p.x += dt * p.speed;
      p.life -= dt;
      p.y += dt * 167*c.calm;
      if (foes.some((a) => a.snow === a.max && Math.hypot(p.x - a.x, p.y - a.ice.y + 33) < 42)) {
        p.life = 0;
        if (++saves % 2 === 0) shield = true;
        iceSound("block", p.x);
        continue;
      }
      if (!(supply && locked >= 0) && Math.hypot(p.x - hero.x, p.y - hero.y + 32) < 31) {
        p.life = 0;
        damage();
      }
    }
    retain(shots, (p) => p.life > 0);
    for (const p of loot)
      if (Math.hypot(p.x - hero.x, p.y - hero.y + 34) < 50) {
        p.y = 0;
        if (chain >= 2 && c.extraCoins < stages) c.extraCoins++;
        iceSound("coin", p.x);
      }
    retain(loot, (p) => p.y > 0);
    if (!foes.length && (!radio || c.progress >= quota())) {
      clear = 1.45;
      c.sfx("sleigh");
      for (let j = 1; j <= 6; j++) c.fx.burst(100 * j, 360 + (j % 2) * 166, "#9eeaff", 22);
    }
  }
  function steer(d: Dir) {
    if (d === "up") jump = 0.22;
    else if (d === "down") {
      down = 0.23;
      ground = 0;
    } else {
      walking = 0.15;
      hero.dir = tap = d === "left" ? -1 : 1;
    }
  }
  function plan(i: number) {
    if (read || retry || clear) return;
    if (supply) {
      const bx = boxes[i],
        dy = bx.y + 36 - hero.y,
        dx = (Math.abs(dy) > 50 ? 360 : bx.x) - hero.x;
      return {
        dx: Math.abs(dx - hero.vx * 0.09) > 13 ? Math.sign(dx - hero.vx * 0.09) : 0,
        dy: ground > 0 && Math.abs(dy) > 50 ? Math.sign(dy) : 0,
        fire: ground > 0 && Math.abs(dx) < 39 && Math.abs(dy) < 17,
      };
    }
    let best = Infinity,
      t: Foe | undefined;
    for (const a of foes) {
      if (a.gone) continue;
      const score = Math.abs(hero.x - a.x) + 4 * a.ice.y - a.snow * 48;
      if (score < best) {
        best = score;
        t = a;
      }
    }
    if (!t) return;
    const dx = t.x - hero.x,
      dy = t.ice.y - hero.y;
    const fire = Math.abs(dy) < 43 && Math.abs(dx) < 322 && throwTime <= 0;
    return {
      // Throw from range. Close for the kick only when the foe is frozen.
      dx: Math.abs(dx) > (t.snow >= t.max || Math.abs(dy) > 43 ? 36 : 136) || fire ? (dx < 0 ? -1 : 1) : 0,
      dy: ground > 0 && Math.abs(dy) > 62 ? Math.sign(dy) : 0,
      fire,
    };
  }
  navigate(
    c,
    (word) => {
      const i = supply?.options.indexOf(word) ?? -1;
      if (i >= 0 && locked !== i) travelTo(i);
    },
    (word) => {
      locked = supply?.options.indexOf(word) ?? -1;
      firing = kick = false;
      read = reading(c, 0);
    },
  );
  function pilot() {
    travelTo(supply ? supply.options.indexOf(supply.target) : 0);
  }
  function travelTo(goal: number) {
    const p = plan(goal);
    walking = 0;
    if (p?.dx) steer(p.dx < 0 ? "left" : "right");
    if (p?.dy) steer(p.dy < 0 ? "up" : "down");
    if (p?.fire) fire();
  }
  function draw(g: G) {
    g.fillStyle = sky;
    g.fillRect(0, 0, 720, 1000);
    const painted = scene(g, land, [0, 4, 3, 1, 2][zone]);
    for (let i = 0; !painted && i < more(11); i++) {
      const x = across(i * 149);
      g.fillStyle = i % 2 ? "#203b62" : ridge;
      g.beginPath();
      g.moveTo(x - 230, 870);
      g.lineTo(x, 220 + (i % 11) * 45);
      g.lineTo(x + 192, 870);
      g.fill();
    }
    for (let i = 0; i < more(110); i++)
      oval(g, across(i * 273 + 12 * Math.sin(clock + i)), 200 + ((i * 97 + clock * 48) % 669), 2, 2, "#cceaffaa");
    g.save();
    g.translate(0, offsetY());
    g.scale(1, scaleY());
    for (const a of ice) {
      const parts = Math.max(1, Math.round((a.right - a.left) / 190)), w = (a.right - a.left) / parts;
      let full=true;
      plinth(g,a.left,a.y+20,a.right-a.left,22,5,15);
      for(let i=0;i<parts;i++) if(!fill(g,terrain,a.left+i*w-1,a.y-12,w+2,62)) full=false;
      if(full) continue;
      slab(g, a.left, a.y, a.right - a.left, 23, "#417ec3");
      for (let x = a.left + 19; x < a.right - 9; x += 53)
        line(g, x, a.y, x, a.y + 23 + Math.abs(Math.sin(x) * 22), "#639cdb", 9);
      slab(g, a.left, a.y - 6, a.right - a.left, 15, "#dafaff");
    }
    if(potion) art(g,"e-flask",potion.x,potion.y,52);
    if (power >= 0) slab(g, 16, 229, duration * 50, 9, ["#fc535c", "#58a8ff", "#ffdb55", "#58ffaa"][power], 4);
    if (gust > 0) {
      g.save();
      g.globalAlpha = gust * 0.76;
      slab(g, 0, gustY - 41, 720, 82, "#73e8ff66", 8);
      for (let j = 0; j < 30; j++) {
        const x = (j * 83 + clock * 610) % 784;
        line(g, x - 63, gustY + j * 3 - 44, x, gustY + j * 3 - 44, "white", 3);
      }
      g.restore();
    }
    if (!gate && rolls.length) art(g,"doorgold",360,rolls[0].y-55,94);
    if (boost > 0) drawText(g, "❄ ×2", 359, 258, 26, "#ffec8a");
    for (const p of loot) drawText(g, "✦", p.x, p.y, 41, "#ffde6d");
    for (const a of foes) {
      const x = a.x,
        y = a.ice.y - 33;
      if(supply && a.ice===ice[shelf]) continue;
      oval(g, x, y + 23, 30, 9, "#162243");
      if(chase===a) ring(g,x,y,46,"#ffdf75",4);
      const pic = a.max>3 && (level===5 || level===10) ? art(g,level===5?"dragonblue":"dragonviolet",x,y+34,125,{at:1,flip:a.dir<0}) : a.max > 3 ? who(g, a.timer < 0.8 ? "ogro-7" : "ogro-1", x, y + 34, 136, clock, { flip: a.dir < 0 } as never) : art(g, a.angry ? "horned3" : a.mark ? "horned2" : guard, x, y + 34, 82, { at: 1, flip: a.dir < 0 });
      const fur = a.max > 3 ? "#a473f6" : a.angry ? "#ff8b29" : a.mark ? "#4476b8" : "#d84b61";
      if (!pic) {
      for (const k of [-1, 1]) {
        oval(g, x + k * 18, y - 23, 9, 12, fur);
        oval(g, x + k * 15, y + 22, 13, 8, "#343454");
      }
      oval(g, x, y, 29, 30, fur);
      oval(g, x, y + 13, 15, 9, "#fff0ce");
      oval(g, x, y + 9, 6, 4, "#382844");
      for (const k of [-1, 1]) {
        oval(g, x + 11 * k, y - 4, 10, 11, "#fff");
        oval(g, x + 11 * k + 4 * a.dir, y - 4, 4, 5, "#282141");
      }
      }

      if (a.max > 3)
        drawText(
          g,
          a.timer < 1 ? ["⇢", "☄", "✦✦"][a.attack ?? 0] : "♛ " + a.hp,
          clamp(x, 72, 648),
          y - 54,
          32,
          "#ffda61",
        );
      if (a.snow) {
        if (radio && !supply && a.thaw < 1.3 && a.snow === a.max) drawText(g, "!", x, y - 60, 32, "#ffc580");
        oval(g, x, y + 22 - (a.snow / a.max) * 22, 34, 10 + (23 * a.snow) / a.max, "#dcf7ff");
        ring(g, x, y, 37, a.thaw < 1.25 ? "#ffa05d" : "#9be4ff", a.snow === a.max ? a.thaw / 5 : a.snow / a.max);
        if (a.snow === a.max) drawText(g, "↔", x, y, 33, "#315784");
      }
    }
    for (const a of rolls) {
      const r = size(a);
      for (let j = 1; j <= 5; j++) oval(g, a.x - j * a.dx * 0.026, a.y - 10 - j * 2, 22 - j * 3, 11, "#c7f8ff88");
      if (token(g,47,a.x,a.y-r,r*2.22,clock*8*Math.sign(a.dx))||art(g, "snowball", a.x, a.y - r, r * 2.2, { rot: clock * 9 * Math.sign(a.dx || 1) })) continue;
      oval(g, a.x, a.y - r, r, r, "#bfe2ff");
      oval(g, a.x, a.y - r - 5, r - 6, r - 7, "white");
      line(g, a.x, a.y - 37, a.x + 26 * Math.cos(clock * 15), a.y - 37 + 26 * Math.sin(clock * 15), "#75c2f4", 9);
    }
    if(splitReady)for(const dir of [-1,1])token(g,47,hero.x+dir*28,hero.y-81,31,dir*clock);
    for (const p of snow) if (!token(g,47,p.x,p.y,34,clock*8) && !art(g, "snowball", p.x, p.y, 34, { rot: clock * 8 })) oval(g, p.x, p.y, 13, 13, "#fff");
    for (const p of shots) oval(g, p.x, p.y, 14, 14, "#ff9864");
    if (!retry) {
      g.save();
      g.translate(hero.x, hero.y);
      const zoom = stage.wide ? .83 : 1.18;
      g.scale(zoom * hero.dir, zoom);
      runner(g, 0, 0, Math.abs(hero.vx) > 40 ? clock : 0, "#eeaf3f", { vy: hero.vy });
      g.restore();
      if (shield || blink > 0) ring(g, hero.x, hero.y - 53*zoom, 58*zoom, shield ? "#ffc853" : "#bafeff99");
    }
    if (supply && emergency()) art(g,"icerock",360,ice[3].y-48,106);
    if (supply)
      for (let i = 0; i < supply.options.length; i++) {
        const b = boxes[i],
          w = supply.options[i];
        art(g,"ice",b.x,b.y-46,99);
        line(g, b.x, b.y - 12, b.x, b.y + 25, "#ffcf73", 4);
        c.item(g, w, supply.mode, b.x, b.y - 51, 96, { box: 100, hl: +(c.hintOn && w === supply.target) });
      }
    g.restore();
    slab(g, 0, 160, 720, 54, "#14213d", 0);
    drawText(g, "❄ " + round + " / " + stages, 110, 187);
    drawText(g, "◉ " + foes.length, 352, 187);
    drawText(g, "✦ × " + chain, 599, 187);
    if (clear || retry) {
      slab(g, 134, 400, 452, 78, "#1b2141");
      drawText(g, clear ? "✦ ✓ ✦" : "↶", 360, 439, 31);
    }
  }
  onSurge(c, () => {
    shield = true;
    boost = 12;
    blink = 3;
  });
  return {
    draw,
    update,
    solve: pilot,
    dir(d: Dir) {
      chase=undefined;
      locked = -1;
      steer(d);
    },
    plan,
    act: fire,
    down(p: Pt) {
      chase=undefined;
      if (supply) {
        locked = -1;
        steer(p.x > hero.x ? "right" : "left");
        return;
      }
      for (const a of foes)
        if (!a.gone && a.snow >= a.max && Math.hypot(p.x - a.x, p.y - screenY(a.ice.y - 33)) < 47) {
          hero.dir = a.x < hero.x ? -1 : 1;
          launch(a);
          return;
        }
      let nearest=63;
      for(const a of foes) {
        const delta=Math.hypot(p.x-a.x,p.y-screenY(a.ice.y-33));
        if(!a.gone && delta<nearest) {nearest=delta;chase=a;}
      }
      if(chase) {hero.dir=chase.x<hero.x?-1:1;return;}
      if (p.y < 880) {
        hero.dir = p.x > hero.x ? 1 : -1;
        fire();
        firing = true;
        return;
      }
      fire();
      firing = true;
    },
    up() {
      hold = 0;
      firing = false;
    },
    destroy: remove,
    dbg: () => ({
      read,
      hero,
      foes,
      ice,
      snow,
      rolls,
      thaws,
      round,
      launches,
      chain,
      falls,
      shield,
      supply,
      boxes,
      boost,
    }),
  };
}
