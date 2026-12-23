import { isLateRoad, isMountain, makeLateRoad } from './late-roads.js';
import { isMidroad, makeMidroad } from './midroads.js';
import { backdrop, coinArt, crateArt, disc, fieldArt, hazardArt, heroArt, lampArt, makeArt, platformArt, props, skyArt } from './art.js';
import { hazardPhase, hazardX, makeLevel, random, rockY, SECTION, SECTIONS, STEP } from './level.js';
import { createForwardRoad } from './forward-road.js';
import { makePowers } from './power.js';
import { makeHighland } from './highlands.js';
import { makeEncounter } from './encounter.js';
import { makeCross } from './cross.js';
import { makeRoom } from './rooms.js';
import { makeInterpreter } from './interpreter.js';
import { makeSinai } from './sinai.js';
import { makeVillage } from './village.js';
import type { Level } from './level.js';
import { advance, makeRunner } from './physics.js';
import type { PracticeHost, Reward } from './practice.js';
import { BOSS_UI, MARKET_UI, SUMMIT_UI, DISTRICTS, POWER_UI, UI } from './strings.js';
export { STRINGS } from './strings.js';

export type SfxName = "good" | "bad" | "pop" | "flip" | "tick" | "win" | "jump";
export interface RoadConfig {
  stretch: number;
  seed: number;
  difficulty: number;
  fromEs: string; toEs: string;
  toLandscape: string;
  isBoss: boolean;
  help: { lives: number; shield: number; revive: number; hints: number; enemySlow: number; coinBonus: number };
  hero: { stage: number; gender: "boy" | "girl"; sprite?: HTMLImageElement | null };
  words?: Array<{ es: string; en: string; emoji: string }>;
  host: PracticeHost & { speak(es: string): void; sfx(name: SfxName): void };
}
export interface RoadResult {
  win: boolean; stars: 0 | 1 | 2 | 3; coins: number; shards: number; deaths: number; seconds: number; wordsHeard: string[];
}
export interface RoadGame {
  start(): void; pause(): void; resume(): void; destroy(): void;
  setScale(cssPixelsPerLogical: number): void;
  input: { setLeft(v: boolean): void; setRight(v: boolean): void; setJump(v: boolean): void; setDown(v: boolean): void };
  state(): { lives: number; maxLives: number; progress: number; coins: number; shards: number };
}

type Particle = { x: number; y: number; vx: number; vy: number; t: number; max: number; color: string };
type Options = { left: boolean; right: boolean; jump: boolean; pressed: boolean; down: boolean };
export function makeSimulation(cfg: RoadConfig, onDone: (result: RoadResult) => void) {
  const cliffs = isMountain(cfg.stretch) || cfg.stretch === 3 || cfg.stretch === 14 || cfg.stretch === 15;
  const highland = cfg.stretch === 13 || cfg.stretch === 14 || cfg.stretch === 15 || cfg.stretch === 16 || cfg.stretch === 18 ? cfg.stretch : undefined;
  const room = cfg.stretch >= 6 && cfg.stretch <= 10 ? cfg.stretch as 6|7|8|9|10 : undefined;
  const cross = cfg.stretch === 12;
  const level: Level = isLateRoad(cfg.stretch) ? makeLateRoad(cfg.stretch,cfg.seed) : isMidroad(cfg.stretch) ? makeMidroad(cfg.stretch,cfg.seed) : highland ? makeHighland(highland,cfg.seed) : cross ? makeCross(cfg.seed) : room ? makeRoom(room,cfg.seed) : cfg.stretch === 5 ? makeInterpreter(cfg.seed) : cliffs ? makeSinai(cfg.seed) : cfg.stretch === 2 ? makeVillage(cfg.seed) : makeLevel(cfg.seed, Math.max(0, Math.min(1, cfg.difficulty)));
  const player = makeRunner(110, level.lamps[0].y);
  const fxRandom = random(cfg.seed ^ 0x36ba);
  const maxLives = 3 + Math.max(0, Math.floor(cfg.help.lives));
  const slow = Math.min(1, Math.max(0.7, cfg.help.enemySlow));
  const multiplier = Math.max(1, Math.min(2, cfg.help.coinBonus));
  const particles: Particle[] = Array.from({ length: 96 }, () => ({ x: 0, y: 0, vx: 0, vy: 0, t: 0, max: 0, color: '' }));
  let particleIndex = 0;
  const totalCoins = level.coins.filter(coin => coin.kind === 0).length;
  const wordSpots = cfg.words?.length ? [2620, 2 * SECTION + 545, 5 * SECTION + 545].map((x, i) => ({
    x, y: (level.platforms.find(p => !p.extra && x >= p.x && x < p.end)?.y ?? 709) - 48,
    word: cfg.words![i % cfg.words!.length], taken: false,
  })) : [];
  const wordsHeard: string[] = [];
  const view = { time: 0, checkpoint: 0, lives: maxLives, shards: 0, pickups: 0, deaths: 0,
    crates: 0, progress: 0, camera: 0, previousCamera: 0, rise: 0, previousRise: 0, shake: 0, flash: 0, notice: '', noticeTime: 0,
    word: '', bundle: false, charged: false, invulnerable: 0, complete: false,
  };
  let shield = Math.max(0, Math.floor(cfg.help.shield));
  let revive = Math.min(1, Math.max(0, Math.floor(cfg.help.revive)));
  let respawn = 0;
  let baleWarned = false;
  let rockWarned = false;
  let rakeWarned = false;
  let cartBell = -1;
  let cartIntro = false;
  let groundRef = level.lamps[0].y;
  let fireWarned = false;
  let jumpShown = false;
  let airShown = false;
  let poundShown = false;
  let downWasHeld = false;
  let charge = 0;
  let chargeShown = false;
  view.bundle = cross;
  let boss = level.arena ? makeEncounter(cfg.seed,encounterEvent) : undefined;
  let bossStarted = false;
  let arenaSpoken = false;
  function encounterEvent(event: 'warn'|'attack'|'guard'|'hit'|'counter'|'complete') {
    if (event === 'hit') {
      fail(false);
      if (respawn) {
        boss = makeEncounter(cfg.seed,encounterEvent);
        bossStarted = false;
        arenaSpoken = false;
      }
    } else if (event === 'warn') {
      cfg.host.sfx('tick');
      if (!arenaSpoken) { tell(cfg.stretch===24?MARKET_UI.gavel:BOSS_UI.warning,true); arenaSpoken=true; }
    } else if (event === 'counter') {
      cfg.host.sfx('good');
      view.shake = 7;
    } else if (event === 'complete') tell(BOSS_UI.won,true);
  }
  let bonusCoins = 0;
  const powers = makePowers();
  function burst(x: number, y: number, count: number, color: string, force: number) {
    for (let i = 0; i < count; i++) {
      const part = particles[particleIndex];
      particleIndex = (particleIndex + 1) % particles.length;
      part.x = x;
      part.y = y;
      part.vx = (fxRandom() - 0.5) * force;
      part.vy = -fxRandom() * force * 0.7;
      part.t = part.max = 0.26 + fxRandom() * 0.46;
      part.color = color;
    }
  }
  function tell(es: string, speak: boolean, image = '') {
    view.notice = es;
    view.word = image;
    view.noticeTime = image ? 2.8 : 2.2;
    if (speak) cfg.host.speak(es);
  }
  const awarded = () => Math.floor((view.pickups + bonusCoins) * multiplier);
  function finish(win: boolean) {
    view.complete = true;
    const stars = win ? view.shards === 3 && view.deaths <= 1 ? 3 : view.pickups / totalCoins >= 0.7 ? 2 : 1 : 0;
    cfg.host.sfx(win ? 'win' : 'bad');
    if (win) {
      if (view.bundle) {
        view.bundle = false;
        burst(player.x,player.y - 25,26,'#f7d6a0',260);
      }
      cfg.host.speak(cfg.toEs);
    }
    onDone({ win, stars, coins: awarded(), shards: view.shards, deaths: view.deaths, seconds: view.time, wordsHeard: wordsHeard.slice() });
  }
  function fail(pit: boolean) {
    if (respawn || view.complete || !pit && view.invulnerable > 0) return;
    burst(player.x, player.y - 22, 20, '#e7a681', 200);
    view.shake = 9;
    const poweredProtection = !pit && powers.protectedHit();
    if (!pit && (poweredProtection || shield > 0)) {
      if (!poweredProtection) shield--;
      view.invulnerable = 1.15;
      view.flash = 0.35;
      cfg.host.sfx('flip');
      return;
    }
    powers.reset();
    view.deaths++;
    view.lives--;
    if (view.lives <= 0 && revive) {
      revive--;
      view.lives = 1;
    }
    if (view.lives <= 0) finish(false);
    else {
      tell(UI.fell, true);
      cfg.host.sfx('bad');
      respawn = 0.42;
    }
  }
  function step(input: Options) {
    if (view.complete) return;
    view.time += STEP;
    powers.tick(STEP);
    view.invulnerable = Math.max(0, view.invulnerable - STEP);
    view.noticeTime = Math.max(0, view.noticeTime - STEP);
    view.flash = Math.max(0, view.flash - STEP);
    view.shake = Math.max(0, view.shake - 30 * STEP);
    for (const part of particles) {
      if (part.t <= 0) continue;
      part.x += part.vx * STEP;
      part.y += part.vy * STEP;
      part.vy += 325 * STEP;
      part.t -= STEP;
    }
    if (respawn > 0) {
      respawn -= STEP;
      if (respawn <= 0) {
        respawn = 0;
        const lamp = level.lamps[view.checkpoint];
        Object.assign(player, makeRunner(lamp.x, lamp.y));
        view.camera = view.previousCamera = Math.max(0, lamp.x - 225);
        view.invulnerable = 1.3;
      }
      return;
    }
    const pound = input.down && !downWasHeld;
    downWasHeld = input.down;
    if (cliffs) {
      const floor = level.platforms.find(p => !p.extra && player.x >= p.x && player.x < p.end + 106);
      if (floor) groundRef = floor.y;
      view.previousRise = view.rise;
      view.rise += (Math.max(0,709 - groundRef) - view.rise) * 0.043;
    }
    for (const lift of level.lifts ?? []) {
      const before = lift.platform.y;
      lift.platform.y = lift.lower - (0.5 - Math.cos(view.time * 1.25 + lift.phase) * 0.5) * lift.travel;
      if (player.floor === lift.platform) player.y += lift.platform.y - before;
    }
    for (const slider of level.sliders ?? []) {
      const prior = slider.platform.x;
      slider.platform.x = slider.center + Math.sin(view.time*1.32 + slider.phase)*slider.radius - slider.width*.5;
      slider.platform.end = slider.platform.x + slider.width;
      if (player.floor === slider.platform) player.x += slider.platform.x-prior;
    }
    for (const tray of level.trays ?? []) {
      const phase = (view.time+tray.phase)%3.8;
      tray.platform.enabled = player.floor === tray.platform || phase > .95;
    }
    if (pound && player.floor) {
      const lever = level.levers?.find(item => !item.on && Math.abs(item.x - player.x) < 55 && Math.abs(item.y - player.y) < 35);
      if (lever) {
        lever.on = true;
        lever.bridge.enabled = true;
        burst(lever.x,lever.y - 33,12,'#ebc194',135);
        cfg.host.sfx('good');
        if (lever.effect === 'dust') {
          for (const cloud of level.dust ?? []) if (cloud.x >= lever.x && cloud.x < lever.x+690) cloud.washed=true;
        }
        tell(lever.effect === 'dust' ? UI.clearDust : lever.effect === 'water' ? UI.drain : lever.effect === 'mist' ? SUMMIT_UI.mist : UI.bridge,true);
      }
    }
    for(const rail of level.crumble ?? []) {
      const p=rail.platform;
      if(player.floor===p && rail.clock<0) rail.clock=0;
      if(rail.clock>=0){
        rail.clock+=STEP;
        p.enabled=rail.clock<.79;
        if(!p.enabled&&player.floor===p)player.floor=null;
        if(rail.clock>2.2){rail.clock=-1;p.enabled=true;}
      }
    }
    const canCharge = cross || cfg.stretch===14;
    if (canCharge && player.floor && input.down) {
      charge = Math.min(.55,charge + STEP);
      view.charged = charge >= .48;
      if (!chargeShown && view.charged) {
        chargeShown = true;
        cfg.host.sfx('tick');
      }
    } else if (canCharge && !player.floor && !input.pressed) {
      charge = 0;
      view.charged = false;
    } else if (canCharge && charge > 0 && !input.pressed) {
      charge = Math.max(0,charge - STEP * .7);
      view.charged = charge >= .48;
    }
    const action = advance(player, level.platforms, input.left, input.right, input.jump, input.pressed, pound, powers.time.speed > 0 ? 1.24 : 1, powers.time.wings > 0, charge >= .48 ? 1.26 : 1);
    if (action === 1) { charge=0;view.charged=false; }
    const arena=level.arena;
    if (arena && boss && boss.state.phase!=='complete' && player.x>=arena.from) {
      bossStarted=true;
      if(player.x>arena.to-12){player.x=arena.to-12;player.vx=0;}
      const middle=arena.lanes[1];
      const lane=player.x<middle-105 ? 0 : player.x>middle+105 ? 2 : 1;
      const wasOpening=boss.state.phase==='opening';
      boss.step(STEP,{lane,height:(arena.y-player.y)/65,guard:false,
        counter: (action===2||action===4) && Math.abs(player.x-arena.lanes[boss.state.lane])<76});
      if(!wasOpening && boss.state.phase==='opening')tell(BOSS_UI.opening,true);
    }
    const key=level.promiseKey;
    if(key && key.gate>0){
      if(!key.taken && Math.abs(player.x-key.x)<34){
        key.taken=true;
        tell(SUMMIT_UI.key,true);
        cfg.host.sfx('good');
        burst(key.x,player.y-50,18,'#ffda83',163);
      }
      if(player.x>=key.gate){
        if(key.taken){
          tell(SUMMIT_UI.lock,true);
          cfg.host.sfx('flip');
          key.gate=0;
        } else {
          player.x=key.gate-1;
          player.vx=0;
        }
      }
    }
    if (action === 3) {
      cfg.host.sfx('flip');
      burst(player.x, player.y - 18, 12, '#dff1ce', 138);
    }
    if (action === 4) {
      cfg.host.sfx('tick');
      burst(player.x, player.y, 14, '#e4b582', 177);
      view.shake = 6;
    }
    if (action === 1) {
      cfg.host.sfx('jump');
      burst(player.x, player.y - 2, 7, '#d1a48c', 113);
    }
    if (action === 2) burst(player.x, player.y, 6, '#d1a48c', 96);
    view.previousCamera = view.camera;
    const target = Math.max(0, Math.min(level.finish - 470, player.x - 228 + player.vx * 0.12));
    view.camera += (target - view.camera) * 0.095;
    view.progress = Math.max(view.progress, player.x / level.finish);
    if (cfg.help.hints > 0) {
      if (!jumpShown && player.x > 180) {
        jumpShown = true;
        tell(cross ? UI.charge : UI.crate, true);
      }
      if (!airShown && player.x > 1010) {
        airShown = true;
        tell(UI.double, true);
      }
      if (!poundShown && player.x > 1975) {
        poundShown = true;
        tell(UI.poundHelp, true);
      }
    }
    const upcoming = level.lamps[view.checkpoint + 1];
    if (upcoming && player.x >= upcoming.x) {
      view.checkpoint++;
      burst(upcoming.x, upcoming.y - 82, 32, '#f6d691', 210);
      cfg.host.sfx('good');
      tell(UI.checkpoint, true);
    }
    for (const crate of level.crates) {
      if (crate.broken || Math.abs(player.x - crate.x) > (action === 4 ? 66 : 35)) continue;
      const top = crate.y - 46;
      const stomp = player.py <= top && player.y >= top && player.y <= crate.y + 5;
      const slam = action === 4 && Math.abs(player.y - crate.y) < 12;
      if (!stomp && !slam) continue;
      crate.broken = true;
      view.crates++;
      bonusCoins += crate.style === 2 ? 8 : crate.style === 1 ? 4 : 2;
      const fragment = crate.style === 2 ? level.coins.find(coin => coin.kind === 1 && coin.x === crate.x) : undefined;
      if (fragment && !fragment.taken) {
        fragment.taken = true;
        view.shards++;
        tell(UI.shard, true);
        burst(fragment.x, fragment.y, 23, '#d2f3b2', 205);
      }
      cfg.host.sfx(crate.style ? 'good' : 'pop');
      burst(crate.x, crate.y - 20, 20, '#dfaa74', 250);
      burst(crate.x, crate.y - 27, 8, '#ffe09b', 172);
      view.shake = crate.style ? 7 : 4;
      if (!player.diving && action !== 4) {
        player.y = top;
        player.vy = crate.style ? -670 : -475;
        player.floor = null;
        player.airJump = true;
        player.cut = true;
      }
    }
    for (const power of level.powers ?? []) {
      if (power.taken || Math.abs(power.x - player.x) > 30 || Math.abs(power.y - player.y + 36) > 36) continue;
      power.taken = true;
      powers.give(power.kind);
      cfg.host.sfx('good');
      burst(power.x,power.y,15,'#f2d59b',150);
      tell(POWER_UI[power.kind],true);
    }
    for (const coin of level.coins) {
      const magnet = powers.time.magnet > 0;
      if (coin.kind || coin.taken || Math.abs(coin.x - player.x) > (magnet ? 132 : 24) || Math.abs(coin.y - player.y + 42) > (magnet ? 95 : 44)) continue;
      coin.taken = true;
      view.pickups++;
      cfg.host.sfx('pop');
      burst(coin.x, coin.y, 5, '#ffd78b', 145);
    }
    for (const spot of wordSpots) {
      if (spot.taken || Math.abs(spot.x - player.x) > 29 || Math.abs(spot.y - player.y + 42) > 55) continue;
      spot.taken = true;
      if (!wordsHeard.includes(spot.word.es)) wordsHeard.push(spot.word.es);
      tell(spot.word.es, true, spot.word.emoji);
      cfg.host.sfx('good');
    }
    for (const h of level.hazards) {
      if (h.dead || Math.abs(h.x - player.x) > 300) continue;
      if (h.type === 1 && !fireWarned && h.x > player.x + 115) {
        fireWarned = true;
        tell(UI.ember, true);
      }
      if (h.type === 4 && !rakeWarned && h.x > player.x + 130) {
        rakeWarned = true;
        tell(UI.rake, true);
      }
      if (h.type === 3 && !rockWarned && h.x > player.x + 120) {
        rockWarned = true;
        tell(UI.rock, true);
      }
      if (h.type === 2 && !baleWarned && h.x > player.x + 120) {
        baleWarned = true;
        tell(UI.bale, true);
      }
      const x = hazardX(h, view.time, slow);
      const phase = hazardPhase(h, view.time, slow);
      if (h.type === 5 || h.type === 6) {
        if (phase < .20 && cartBell !== h.x) { cfg.host.sfx('tick'); cartBell=h.x; }
        if (phase > 1 && cartBell === h.x) cartBell=-1;
        if (!cartIntro && h.x>player.x+120) { cartIntro=true; tell(h.type===5?MARKET_UI.cart:UI.rock,true); }
        if (phase>=.86&&phase<2.48&&Math.abs(x-player.x)<38&&player.y>h.y-49&&player.y<h.y+20) fail(false);
        continue;
      }
      if (h.type === 3) {
        if (phase >= 1.3 && phase <= 2.55 && Math.abs(x-player.x) < 35
          && player.y > rockY(h.y,phase) - 20 && player.y - 66 < rockY(h.y,phase) + 21) fail(false);
        continue;
      }
      if (h.type === 4) {
        if (phase >= 1.1 && phase < 2.92 && Math.abs(x-player.x) < 39 && player.y > h.y - 32 && player.y < h.y + 26) fail(false);
        continue;
      }
      if (h.type === 1 && (phase < 0.85 || phase >= 1.65) || h.type === 2 && (phase < 0.8 || phase > 3.02)) continue;
      if (Math.abs(x - player.x) > (h.type === 0 ? 32 : 34) || player.y < h.y - (h.type === 1 ? 62 : 32) || player.y - 66 > h.y) continue;
      if (h.type === 0 && player.vy > 80 && player.py <= h.y - 24) {
        h.dead = true;
        player.vy = -535;
        player.cut = true;
        burst(x, h.y - 19, 17, '#cab4d1', 172);
        view.shake = 4;
        cfg.host.sfx('pop');
      } else fail(false);
    }
    if (player.y > (cliffs ? groundRef + 235 : 940)) fail(true);
    if (!respawn && player.x >= level.finish && player.y < 792 && !view.complete) finish(true);
  }
  function reward(kind: Reward) {
    if (kind === 'coins') bonusCoins += 8;
    if (kind !== 'coins' && kind !== 'reveal') powers.give(kind);
  }
  return { player, view, level, particles, wordSpots, slow, step, reward, powers, boss:()=>bossStarted ? boss?.state : undefined,
    state: () => ({ lives: view.lives, maxLives, progress: Math.min(1, view.progress), coins: awarded(), shards: view.shards }),
  };
}

const KEYS: Record<string, keyof Omit<Options, 'pressed'>> = {
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'jump', KeyW: 'jump', Space: 'jump', ArrowDown: 'down', KeyS: 'down',
};
const PORTRAIT_VIEW = { width: 720, height: 1000, top: 0 };
const WIDE_VIEW = { width: 1240, height: 700, top: 158 };
const blank = (): Options => ({ left: false, right: false, jump: false, pressed: false, down: false });
export function createRoadGame(canvas: HTMLCanvasElement, cfg: RoadConfig, onDone: (r: RoadResult) => void): RoadGame {
  if (cfg.stretch === 0 || cfg.stretch === 1 || cfg.stretch === 4 || cfg.stretch === 11 || cfg.stretch === 17 || cfg.stretch === 19 || cfg.stretch === 20 || cfg.stretch === 23 || cfg.stretch === 27 || cfg.stretch === 29) return createForwardRoad(canvas,cfg,onDone);
  return createRoadGameView(canvas, cfg, onDone, () => false);
}

type PreviewPractice = {
  afterStep(x: number, reward: (kind: Reward) => void): void;
  marker(): { x: number; emoji: string } | undefined;
};
/** Standalone demo framing. The host entry point always uses the portrait contract. */
export function createRoadGameView(canvas: HTMLCanvasElement, cfg: RoadConfig, onDone: (r: RoadResult) => void, isWide: () => boolean, practice?: PreviewPractice): RoadGame {
  if (!isLateRoad(cfg.stretch) && !isMidroad(cfg.stretch) && cfg.stretch !== 0 && cfg.stretch !== 2 && cfg.stretch !== 3 && cfg.stretch !== 18 && !(cfg.stretch>=12 && cfg.stretch<=16) && !(cfg.stretch >= 5 && cfg.stretch <= 10)) throw new RangeError('This stretch is unavailable in the side view');
  const c = canvas.getContext('2d', { alpha: false });
  if (!c) throw new Error('Canvas 2D is unavailable');
  const ctx = c;
  const art = makeArt(cfg.stretch === 2,(cfg.stretch === 3 || cfg.stretch===14 || cfg.stretch===15),cfg.stretch >= 5 && cfg.stretch <= 10,cfg.stretch);
  const controller = new AbortController();
  const keyboard = blank();
  const external = blank();
  const controls = blank();
  const keySet = new Set<string>();
  const simulation = makeSimulation(cfg, result => {
    running = false;
    onDone(result);
  });
  const { player, view, level } = simulation;
  let frame = 0;
  let running = false;
  let started = false;
  let destroyed = false;
  let last = 0;
  let accumulation = 0;
  let viewport = isWide() ? WIDE_VIEW : PORTRAIT_VIEW;
  let dprScale = 1;
  let district = 0;
  let previousDistrict = 0;
  let districtTransition = 1;
  function paint(alpha: number) {
    const time = view.time;
    const { width, top, height } = viewport;
    const originalCamera = view.previousCamera + (view.camera - view.previousCamera) * alpha;
    const cam = Math.max(0, originalCamera - (width - 720) * 0.35);
    const x = player.px + (player.x - player.px) * alpha;
    const y = player.py + (player.y - player.py) * alpha;
    const section = Math.min(SECTIONS - 1, Math.max(0, Math.floor((cam + 280) / SECTION)));
    if (section !== district) {
      previousDistrict = district;
      district = section;
      districtTransition = 0;
    }
    const shake = view.shake ? Math.sin(time * 122) * view.shake * 0.45 : 0;
    const scaleY = canvas.height / height;
    ctx.setTransform(dprScale, 0, 0, scaleY, 0, -top * scaleY);
    if (districtTransition < 1) {
      backdrop(ctx, art, cam, previousDistrict, time, width);
      ctx.globalAlpha = districtTransition;
      skyArt(ctx, art, section, width);
      ctx.globalAlpha = 1;
      districtTransition = Math.min(1, districtTransition + 0.07);
    } else backdrop(ctx, art, cam, section, time, width);
    ctx.save();
    const rise = view.previousRise + (view.rise - view.previousRise) * alpha;
    ctx.translate(shake, shake * 0.36 + rise);
    for (const p of level.platforms) props(ctx, p, cam, time, width, cfg.stretch === 2, (cfg.stretch === 3 || cfg.stretch===14 || cfg.stretch===15), cfg.stretch >= 5, cfg.stretch);
    for (const p of level.platforms) platformArt(ctx, art, p, cam, width);
    for (const lift of level.lifts ?? []) {
      const x = lift.platform.x - cam;
      if (x > width || x < -130) continue;
      ctx.strokeStyle = '#735969';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x + 18,lift.lower-lift.travel-45);
      ctx.lineTo(x + 18,lift.lower+23);
      ctx.moveTo(x + 104,lift.lower-lift.travel-45);
      ctx.lineTo(x + 104,lift.lower+23);
      ctx.stroke();
    }
    for (const lever of level.levers ?? []) {
      const x = lever.x - cam;
      if (x < -25 || x > width + 25) continue;
      const y = lever.y;
      ctx.fillStyle = '#6c4f56';
      ctx.fillRect(x-19,y-11,38,11);
      ctx.strokeStyle = '#ebb475';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(x,y-9);
      ctx.lineTo(x + (lever.on ? 13 : -14),y-37);
      ctx.stroke();
      disc(ctx,x + (lever.on ? 13 : -14),y-38,7,7,lever.on ? '#dce8a9' : '#e7b87c');
      if (!lever.on) {
        ctx.textAlign = 'center';
        ctx.font = '600 21px system-ui';
        ctx.fillStyle = '#f4dcaf';
        ctx.fillText('↓',x,y-54);
      }
    }
    for(const rail of level.crumble ?? []) {
      const p=rail.platform, x=p.x-cam;
      if(rail.clock<.24 || rail.clock>.83 || x>width || p.end-cam<0) continue;
      ctx.strokeStyle='#6e4c49';ctx.lineWidth=3;ctx.beginPath();
      ctx.moveTo(x+25,p.y);ctx.lineTo(x+43,p.y+9);ctx.lineTo(x+37,p.y+17);ctx.stroke();
    }
    const arena=level.arena, boss=simulation.boss();
    if(arena && boss && boss.phase!=='complete' && arena.to-cam<width+180){
      const ox=arena.lanes[boss.lane]-cam, y=arena.y;
      const warning=boss.phase==='warning', opening=boss.phase==='opening';
      if(warning||opening){
        const glow=26+Math.sin(time*11)*7;
        disc(ctx,ox,y-5,glow*1.8,9,opening?'#fbe4a889':'#f1a26d77');
        if(opening){ctx.fillStyle='#fff2b9';ctx.font='700 28px system-ui';ctx.textAlign='center';ctx.fillText('↓',ox,y-23);}
      }
      const mx=arena.to-cam-42;
      const ground=y-(opening?0:Math.sin(time*4)*8);
      const judge=cfg.stretch===24, giant=cfg.stretch===30;
      disc(ctx,mx,ground-61,giant?73:53,giant?89:70,judge?'#623b50':giant?'#596273':'#9a655c');
      if(judge){
        const hand=ground-(warning?156:boss.phase==='attack'?27:92);
        ctx.strokeStyle='#aa785e';ctx.lineWidth=9;ctx.beginPath();ctx.moveTo(mx-36,ground-63);ctx.lineTo(mx-69,hand);ctx.stroke();
        ctx.fillStyle='#d6ac7b';ctx.fillRect(mx-90,hand-13,48,20);
      }
      disc(ctx,mx-6,ground-133,38,33,'#ad7d6c');
      disc(ctx,mx-15,ground-137,4,5,'#402e3a');disc(ctx,mx+11,ground-137,4,5,'#402e3a');
      ctx.fillStyle='#584257';ctx.fillRect(mx-32,ground-106,66,65);
      ctx.fillStyle='#e4af76';ctx.font='700 21px system-ui';ctx.textAlign='center';
      ctx.fillText(judge?MARKET_UI.judge:giant?SUMMIT_UI.giant:BOSS_UI.maul,mx,ground-177);
      for(let i=0;i<3;i++)disc(ctx,mx-23+i*23,ground-192,6,6,i<boss.round?'#837176':'#f5a78b');
      if(warning){
        ctx.fillStyle='#6c4d57';ctx.fillRect(mx-46,ground-207,92,4);
        ctx.fillStyle='#ecc180';ctx.fillRect(mx-46,ground-207,92*Math.min(1,boss.time/1.08),4);
      }
      if(boss.phase==='attack'){
        ctx.fillStyle='#f3aa837c';
        ctx.fillRect(arena.from-cam,y-17,arena.to-arena.from,14);
      }
    }
    const key=level.promiseKey;
    if(key){
      const floor=level.platforms.at(-1)!.y;
      const x=key.x-cam, door=key.gate-cam;
      if(!key.taken && x>-35 && x<width+35){
        const y=floor-65+Math.sin(time*5)*7;
        disc(ctx,x,y,27,26,'#ffe2a748');
        ctx.strokeStyle='#ffd58a';ctx.lineWidth=4;
        ctx.beginPath();ctx.arc(x-7,y,7,0,Math.PI*2);ctx.moveTo(x,y);ctx.lineTo(x+19,y);ctx.lineTo(x+19,y+8);ctx.moveTo(x+12,y);ctx.lineTo(x+12,y+6);ctx.stroke();
      }
      if(key.gate && door>-70 && door<width+70){
        ctx.fillStyle='#473e50';ctx.fillRect(door-13,floor-200,42,200);
        ctx.strokeStyle='#a1978f';ctx.lineWidth=4;
        for(let i=0;i<4;i++){ctx.beginPath();ctx.moveTo(door-10+i*10,floor-194);ctx.lineTo(door-10+i*10,floor-8);ctx.stroke();}
        disc(ctx,door+6,floor-57,10,12,'#e0b678');
      }
    }
    for (let i = 0; i < level.lamps.length; i++) {
      const lamp = level.lamps[i];
      if (lamp.x > cam - 90 && lamp.x < cam + width + 90) lampArt(ctx, lamp.x - cam, lamp.y, i <= view.checkpoint, time);
    }
    if (level.finish - cam < width + 130) {
      const x=level.finish-cam+34;
      const y=level.platforms.findLast(p=>!p.extra)?.y ?? 709;
      if (cfg.stretch === 12) {
        disc(ctx,x,y-92,63,79,'#ffe5ab48');
        ctx.fillStyle='#805e51';
        ctx.fillRect(x-8,y-171,16,171);
        ctx.fillRect(x-49,y-129,98,18);
        lampArt(ctx,x-92,y,true,time);
      } else fieldArt(ctx,x,y,time);
    }
    for (const h of level.hazards) {
      if (!h.dead && h.x > cam - 170 && h.x < cam + width + 170) hazardArt(ctx, h, cam, time, simulation.slow);
    }
    for (const crate of level.crates) {
      if (!crate.broken && crate.x >= cam - 33 && crate.x <= cam + width + 30) crateArt(ctx, crate, cam, time);
    }
    for (const power of level.powers ?? []) {
      const x = power.x - cam;
      if (power.taken || x < -40 || x > width+40) continue;
      const y = power.y + Math.sin(time*5)*5;
      disc(ctx,x,y,26,26,'#edca7d58');
      disc(ctx,x,y,17,17,power.kind === 'shield' ? '#9ec5ac' : '#eac988');
      ctx.font='700 20px system-ui';
      ctx.textAlign='center';
      ctx.fillStyle='#553e49';
      ctx.fillText(power.kind === 'star' ? '✦' : power.kind === 'speed' ? '»' : power.kind === 'wings' ? '↟' : power.kind === 'magnet' ? '∩' : '◈',x,y+7);
    }
    for (const coin of level.coins) {
      if (!coin.taken && coin.x - cam > -30 && coin.x - cam < width + 30) coinArt(ctx, coin, cam, time);
    }
    const sign = practice?.marker();
    if (sign && sign.x >= cam && sign.x <= cam + width) {
      const sx = sign.x - cam;
      const floor = level.platforms.find(p => !p.extra && sign.x >= p.x && sign.x < p.end);
      const sy = (floor?.y ?? 709) - 94;
      ctx.fillStyle = '#69554c';
      ctx.fillRect(sx - 4,sy,8,92);
      disc(ctx,sx,sy,29,29,'#e8d4aa');
      ctx.font = '27px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText(sign.emoji,sx,sy + 9);
    }
    for (const spot of simulation.wordSpots) {
      if (spot.taken || spot.x < cam - 35 || spot.x > cam + width + 35) continue;
      disc(ctx, spot.x - cam, spot.y, 24, 24, '#bde8b884');
      ctx.textAlign = 'center';
      ctx.font = '26px system-ui';
      ctx.fillText(spot.word.emoji, spot.x - cam, spot.y + 8);
    }
    if (y < 934 && (view.invulnerable <= 0 || Math.floor(time * 14) % 2 === 0)) {
      if (simulation.powers.hasShield() || simulation.powers.time.star > 0) {
        disc(ctx,x-cam,y-50,37,54,simulation.powers.time.star > 0 ? '#f4d19b52' : '#a9ddbe53');
      }
      if (view.charged) disc(ctx,x-cam,y-10,35,9,'#fbd29570');
      heroArt(ctx, player, x - cam, y, time, cfg.hero.gender, cfg.hero.sprite);
      if (view.bundle) {
        disc(ctx,x-cam-player.facing*22,y-44,13,18,'#8b624f');
        disc(ctx,x-cam-player.facing*26,y-48,9,10,'#a97b61');
      }
    }
    for (const p of simulation.particles) {
      if (p.t <= 0) continue;
      ctx.globalAlpha = p.t / p.max;
      disc(ctx, p.x - cam, p.y, p.t * 5 + 1, p.t * 4 + 1, p.color);
    }
    for (const cloud of level.dust ?? []) {
      if (cloud.washed || cloud.x < cam-230 || cloud.x > cam+width+230) continue;
      const phase=(time+cloud.phase)%5;
      if (phase < .62 || phase > 3.6) continue;
      ctx.globalAlpha = phase < 1.2 ? .32 : phase > 2.8 ? .28 : .52;
      for(let j=0;j<6;j++){
        const offset = ((phase-.62)*128+j*35)%209;
        disc(ctx,cloud.x-cam-138+offset,cloud.y-34- j*13,42+j*13,16+j*5,'#b19b866b');
      }
    }
    ctx.globalAlpha = 1;
    ctx.restore();
    if (cfg.help.hints > 0 && view.progress < 0.13 && Math.floor(time * 2) % 2 === 0) {
      ctx.fillStyle = '#ffe1a3';
      ctx.font = '36px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText('➜', Math.min(width - 50, x - cam + 99), y - 102);
    }
    if (view.noticeTime > 0) {
      ctx.globalAlpha = Math.min(1, view.noticeTime * 4);
      ctx.font = '600 21px system-ui';
      const noticeWidth = Math.min(630, ctx.measureText(view.notice).width + 54);
      const noticeTop = top + (top ? 151 : 216);
      ctx.fillStyle = '#292235e8';
      ctx.beginPath();
      ctx.roundRect((width - noticeWidth) / 2, noticeTop, noticeWidth, view.word ? 105 : 48, 16);
      ctx.fill();
      ctx.textAlign = 'center';
      if (view.word) {
        ctx.font = '42px system-ui';
        ctx.fillText(view.word, width / 2, noticeTop + 56);
      }
      ctx.font = '600 21px system-ui';
      ctx.fillStyle = '#fff0cf';
      ctx.fillText(view.notice, width / 2, noticeTop + (view.word ? 85 : 31), 602);
      ctx.globalAlpha = 1;
    }
    if (view.flash > 0) {
      ctx.fillStyle = '#e8f2c166';
      ctx.fillRect(0, Math.max(175, top), width, height);
    }
  }
  function loop(now: number) {
    if (!running || destroyed) return;
    accumulation += last ? Math.min(0.1, (now - last) / 1000) : 0;
    last = now;
    while (running && accumulation >= STEP) {
      controls.left = keyboard.left || external.left;
      controls.right = keyboard.right || external.right;
      controls.jump = keyboard.jump || external.jump;
      controls.down = keyboard.down || external.down;
      controls.pressed = keyboard.pressed || external.pressed;
      keyboard.pressed = external.pressed = false;
      simulation.step(controls);
      if (practice && player.floor && !view.complete) practice.afterStep(player.x,simulation.reward);
      accumulation -= STEP;
    }
    if (destroyed) return;
    paint(Math.max(0, Math.min(1, accumulation / STEP)));
    if (running) frame = requestAnimationFrame(loop);
  }
  function change(key: keyof Omit<Options, 'pressed'>, input: Options, value: boolean) {
    if (key === 'jump' && value && !input.jump) input.pressed = true;
    input[key] = value;
  }
  function clear() {
    keySet.clear();
    Object.assign(keyboard, blank());
    Object.assign(external, blank());
  }
  function resume() {
    if (running || destroyed || !started || view.complete) return;
    running = true;
    last = accumulation = 0;
    frame = requestAnimationFrame(loop);
  }
  function pause() {
    running = false;
    cancelAnimationFrame(frame);
    clear();
  }
  window.addEventListener('keydown', event => {
    const key = KEYS[event.code];
    if (!key || !running || event.target instanceof HTMLButtonElement && event.code === 'Space') return;
    event.preventDefault();
    keySet.add(event.code);
    change(key, keyboard, true);
  }, { signal: controller.signal });
  window.addEventListener('keyup', event => {
    const key = KEYS[event.code];
    if (!key || !keySet.delete(event.code)) return;
    event.preventDefault();
    change(key, keyboard, Array.from(keySet).some(code => KEYS[code] === key));
  }, { signal: controller.signal });
  window.addEventListener('blur', clear, { signal: controller.signal });
  const api: RoadGame = {
    start() {
      if (started || destroyed) return;
      started = true;
      cfg.host.speak(cfg.fromEs);
      resume();
    },
    pause, resume,
    destroy() { pause(); destroyed = true; controller.abort(); },
    setScale(cssPixelsPerLogical) {
      if (!(cssPixelsPerLogical > 0) || destroyed) return;
      const scale = Math.min(1.55, cssPixelsPerLogical * Math.min(window.devicePixelRatio || 1, 2.2));
      viewport = isWide() ? WIDE_VIEW : PORTRAIT_VIEW;
      const w = Math.max(1, Math.round(viewport.width * scale));
      const h = Math.max(1, Math.round(viewport.height * scale));
      if (canvas.width !== w) canvas.width = w;
      if (canvas.height !== h) canvas.height = h;
      dprScale = w / viewport.width;
      paint(1);
    },
    input: {
      setLeft: value => change('left', external, value),
      setRight: value => change('right', external, value),
      setJump: value => change('jump', external, value),
      setDown: value => change('down', external, value),
    },
    state: simulation.state,
  };
  api.setScale(canvas.clientWidth ? canvas.clientWidth / viewport.width : 1);
  return api;
}
