import { makeFogFair, makeSaltMeadow } from './fog-fair.js';
import { makeValley } from './valley.js';
import { makeWallRun } from './wall-run.js';
import { buildHedges, FORK } from './hedges.js';
import { buildSwamp } from './swamp.js';
import { makeTrail, STEP } from './trail.js';
import type { Input, Signal } from './trail.js';
import { makeTrailArt } from './trail-art.js';
import { attachGateFork } from './gate-fork.js';
import { makeRoadPractice, spacedWordSigns } from './practice.js';
import type { Word } from './practice.js';
import { BOSS_UI, HEDGE_UI, PRACTICE_UI, UI } from './strings.js';
import type { RoadConfig, RoadGame, RoadResult, SfxName } from './road.js';

const WIDTH = 720;
const HEIGHT = 1000;
const voices: Partial<Record<Signal,SfxName>> = {
  'boss-warning':'tick','boss-opening':'flip','boss-counter':'good','boss-clear':'win', jump:'jump', air:'flip', land:'tick', coin:'pop', wood:'pop', light:'good',
  guard:'good', lantern:'good', hurt:'bad', win:'win', lose:'bad',
};
const keyboard: Record<string, 'left' | 'right' | 'jump' | 'down'> = {
  ArrowLeft:'left', KeyA:'left', ArrowRight:'right', KeyD:'right',
  Space:'jump', ArrowUp:'jump', KeyW:'jump', ArrowDown:'down', KeyS:'down',
};

export function createForwardRoad(canvas: HTMLCanvasElement, cfg: RoadConfig, onDone: (r: RoadResult) => void): RoadGame {
  const context = canvas.getContext('2d', { alpha:false });
  if (!context) throw new Error('Canvas 2D is unavailable');
  const c = context;
  const swamp = cfg.stretch === 1 ? buildSwamp() : undefined;
  const hedge = cfg.stretch === 4 ? buildHedges() : undefined;
  const walls=cfg.stretch===11;
  const lions=cfg.stretch===17, apollyon=cfg.stretch===19;
  const market=cfg.stretch===20||cfg.stretch===23?cfg.stretch:undefined;
  const saltMeadow=cfg.stretch===27||cfg.stretch===29?cfg.stretch:undefined;
  const art = makeTrailArt(c,swamp?.pools,!!hedge,walls,cfg.stretch,cfg.seed);
  const controller = new AbortController();
  const keyCodes = new Set<string>();
  const held = { left:false, right:false, jump:false, down:false };
  const input: Input = { steer:0, brake:false, jump:false, dive:false };
  const stream: Word[] = [];
  const pictures: Word[] = [];
  const spoken: string[] = [];
  const multiplier = Math.min(2,Math.max(1,cfg.help.coinBonus));
  let practice: ReturnType<typeof makeRoadPractice> | undefined;
  let fork: ReturnType<typeof attachGateFork>;
  let card: Word | undefined;
  let cardUntil = 0;
  let banner = '';
  let bannerUntil = 0;
  let forkWord = false;
  let decision: { word: Word; options: Word[] } | undefined;
  let selected = 0;
  let raf = 0;
  let now = 0;
  let buffer = 0;
  let jump = false;
  let dive = false;
  let active = false;
  let started = false;
  let disposed = false;
  const trial = makeTrail(signal,swamp?.spec ?? hedge?.spec ?? (walls ? makeWallRun(cfg.seed) : lions || apollyon ? makeValley(cfg.seed,lions) : market ? makeFogFair(market,cfg.seed) : saltMeadow ? makeSaltMeadow(saltMeadow,cfg.seed) : undefined),cfg.help);

  function remember(phrase: string) {
    if (!spoken.includes(phrase)) spoken.push(phrase);
    cfg.host.speak(phrase);
  }
  function request(n: number) {
    const available = cfg.host.nextWords?.(n) ?? [];
    for (const word of available) {
      stream.push(word);
      if (!pictures.some(p => p.id === word.id)) pictures.push(word);
    }
  }
  function showBanner(line: string) {
    banner = line;
    bannerUntil = trial.state.time + 2.3;
    cfg.host.speak(line);
  }
  function signal(event: Signal) {
    const sound = voices[event];
    if (sound) cfg.host.sfx(sound);
    art.effect(trial,event);
    if (event === 'lantern') showBanner(UI.checkpoint);
    if (event === 'light') showBanner(UI.shard);
    if (event === 'boss-warning') showBanner(BOSS_UI.warning);
    if (event === 'boss-opening') showBanner(BOSS_UI.opening);
    if (event === 'boss-clear') showBanner(BOSS_UI.won);
    if (event !== 'win' && event !== 'lose') return;
    const s = trial.state;
    const win = event === 'win';
    const total = trial.things.filter(item=>item.kind === 'coin').length;
    const stars = !win ? 0 : s.shards === 3 && s.deaths <= 1 ? 3 : s.pickups >= total * 0.7 ? 2 : 1;
    if (win) cfg.host.speak(cfg.toEs);
    active = false;
    onDone({ win,stars,coins:Math.floor(s.coins*multiplier),shards:s.shards,deaths:s.deaths,seconds:s.time,wordsHeard:spoken.slice() });
  }
  function installPractice() {
    request(3);
    const host = {
      nextWords(n:number) {
        if (stream.length < n) request(n-stream.length);
        return stream.splice(0,n);
      },
      report(id:string,outcome:boolean|null) { cfg.host.report?.(id,outcome); },
    };
    const target = hedge && pictures.length >= 3 ? stream.shift() : undefined;
    if (target) {
      fork = attachGateFork(trial,target,pictures,cfg.seed,host,{
        sign(word) { card=word;cardUntil=Infinity;forkWord=true;remember(word.es); },
        hideSign() { card=undefined;forkWord=false; },
        fallen() { showBanner(HEDGE_UI.wrong); },
        prize() { showBanner(HEDGE_UI.right); },
        bypass() { showBanner(HEDGE_UI.bypass); },
      });
      if (!fork) stream.unshift(target);
    }
    practice = makeRoadPractice(host,pictures,remember,market===20||saltMeadow===27?'speed':market===23?'shield':saltMeadow===29?'reveal':'coins',
      spacedWordSigns(25,trial.finish,hedge ? [33,435,855,(FORK.sign+FORK.end)*.5] : [33,435,855]));
  }
  function nextPractice() {
    if (forkWord) return;
    const event = practice?.advance(trial.state.z);
    if (event?.kind === 'heard') {
      card = event.word;
      cardUntil = trial.state.time + 3.4;
    } else if (event?.kind === 'choice') {
      decision = event;
      selected = 0;
      clearInput();
    }
  }
  function choose(option?: string) {
    if (!decision) return;
    const result = practice?.answer(option);
    if (!result) return;
    decision = undefined;
    const s = trial.state;
    if (result.reward === 'coins') s.coins += 8;
    if (result.reward === 'shield') s.bubble = 1;
    if (result.reward === 'magnet') s.magnet = 12;
    if (result.reward === 'speed') s.speed = 4;
    if (result.reward === 'reveal') s.reveal = trial.things.findLast(item=>item.kind==='shard'&&!item.removed&&item.z>s.z)?.z ?? 0;
    if (result.correct === false) showBanner(PRACTICE_UI.missed);
    else if (result.correct) showBanner(PRACTICE_UI.correct);
    clearInput();
    buffer = 0;
  }
  function paint() {
    art.paint(trial,cfg.hero.gender === 'girl',practice?.marker(),fork?.art(),cfg.hero.sprite);
    const width = canvas.width;
    const height = canvas.height;
    const scale = width / WIDTH;
    c.save();
    c.scale(scale,height/HEIGHT);
    if (card && (trial.state.time < cardUntil || decision)) {
      c.fillStyle = '#30283de9';
      c.beginPath();
      c.roundRect(180,300,360,58,14);
      c.fill();
      c.fillStyle = '#f5dfba';
      c.font = '700 28px system-ui';
      c.textAlign = 'center';
      c.fillText((forkWord ? '' : card.emoji + '  ') + card.es,360,339,335);
    }
    if (banner && trial.state.time < bannerUntil) {
      c.fillStyle = '#30283de9';
      c.fillRect(86,190,548,46);
      c.fillStyle = '#f5dfba';
      c.font = '600 20px system-ui';
      c.textAlign = 'center';
      c.fillText(banner,360,220,524);
    }
    if (decision) {
      c.fillStyle = '#272033ee';
      c.beginPath();
      c.roundRect(82,420,556,238,18);
      c.fill();
      c.textAlign = 'center';
      c.fillStyle = '#f5dfba';
      c.font = '700 29px system-ui';
      c.fillText(decision.word.es,360,468,500);
      for (const [i,option] of decision.options.entries()) {
        c.fillStyle = i === selected ? '#93775a' : '#4b4059';
        c.fillRect(144 + i*150,502,132,72);
        c.font = '38px system-ui';
        c.fillText(option.emoji,210+i*150,552);
      }
      c.fillStyle = '#f5dfba';
      c.font = '600 21px system-ui';
      c.fillText(PRACTICE_UI.skip,360,623,478);
    }
    c.restore();
  }
  function isHeld(which: typeof keyboard[string]) {
    if (held[which]) return true;
    for (const code of keyCodes) if (keyboard[code] === which) return true;
    return false;
  }
  function frame(time: number) {
    if (!active || disposed) return;
    buffer += now ? Math.min(.1,(time-now)/1000) : 0;
    now = time;
    while (active && buffer >= STEP) {
      buffer -= STEP;
      if (decision) continue;
      input.steer = Number(isHeld('right')) - Number(isHeld('left'));
      input.brake = isHeld('down');
      input.jump = jump;
      input.dive = dive;
      jump = dive = false;
      trial.step(input);
      if (active && !trial.state.falling) {
        fork?.step();
        if (active) nextPractice();
      }
    }
    if (disposed) return;
    paint();
    if (active) raf = requestAnimationFrame(frame);
  }
  function clearInput() {
    keyCodes.clear();
    held.left = held.right = held.jump = held.down = false;
    jump = dive = false;
  }
  function update(which: typeof keyboard[string], value: boolean) {
    if (decision && value) {
      if (which === 'left') selected = Math.max(0,selected-1);
      if (which === 'right') selected = Math.min(decision.options.length-1,selected+1);
      if (which === 'jump') choose(decision.options[selected]?.id);
      if (which === 'down') choose();
      return;
    }
    if (value && !held[which]) {
      if (which === 'jump') jump = true;
      if (which === 'down') dive = true;
    }
    held[which] = value;
  }
  function pause() { active = false; cancelAnimationFrame(raf);clearInput(); }
  function resume() {
    if (disposed || active || trial.state.done || !started) return;
    active = true; now = buffer = 0; raf = requestAnimationFrame(frame);
  }
  window.addEventListener('keydown',e=>{
    const action = keyboard[e.code];
    if (!action || !active) return;
    e.preventDefault();
    if (e.repeat) return;
    if (decision) { update(action,true);return; }
    keyCodes.add(e.code);
    if (action === 'jump') jump = true;
    if (action === 'down') dive = true;
  },{signal:controller.signal});
  window.addEventListener('keyup',e=>{ keyCodes.delete(e.code); },{signal:controller.signal});
  window.addEventListener('blur',clearInput,{signal:controller.signal});
  canvas.addEventListener('pointerdown',e=>{
    if (!decision || !active) return;
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX-rect.left)/rect.width*WIDTH;
    const y = (e.clientY-rect.top)/rect.height*HEIGHT;
    if (y >= 502 && y <= 574) {
      const index = Math.floor((x-144)/150);
      if (decision.options[index] && x-(144+index*150) < 132) choose(decision.options[index].id);
    } else if (y >= 590 && y < 656 && x >= 82 && x <= 638) choose();
    else if (y > 430 && y < 478) practice?.replay();
  },{signal:controller.signal});

  const api: RoadGame = {
    start() {
      if (started || disposed) return;
      started = true;
      cfg.host.speak(cfg.fromEs);
      installPractice();
      resume();
    },
    pause,resume,
    destroy() { if (!disposed) {pause();disposed=true;controller.abort();} },
    setScale(scale) {
      if (disposed || scale <= 0) return;
      const dpr = Math.min(1.5,scale*Math.min(window.devicePixelRatio || 1,2));
      const w=Math.max(1,Math.round(WIDTH*dpr)), h=Math.max(1,Math.round(HEIGHT*dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width=w;
        canvas.height=h;
      }
      art.resize(w,h);
      paint();
    },
    input:{
      setLeft:value=>update('left',value),
      setRight:value=>update('right',value),
      setJump:value=>update('jump',value),
      setDown:value=>update('down',value),
    },
    state() {
      const s = trial.state;
      return { lives:s.lives,maxLives:trial.maxLives,progress:Math.min(1,s.maxZ/trial.finish),
        coins:Math.floor(s.coins*multiplier),shards:s.shards };
    },
  };
  api.setScale(canvas.clientWidth/ WIDTH || 1);
  return api;
}
