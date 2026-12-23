import { AVAILABLE, FORWARD } from './route.js';
import { makeFogFair, makeSaltMeadow } from './fog-fair.js';
import { rememberStage } from './travel-progress.js';
import { makeTrail, STEP, FINISH } from './trail.js';
import type { Input, Signal } from './trail.js';
import { makeTrailArt } from './trail-art.js';
import { FIELD, UI, TRAIL_UI, PRACTICE_UI, POWER_UI, SWAMP_UI, HEDGE_UI, WALL_UI, HIGHLAND_UI, BOSS_UI, MID_UI, LATE_UI } from './strings.js';
import { makeDemoPractice, makeRoadPractice, spacedWordSigns } from './practice.js';
import { decks } from './practice-fixture.js';
import type { Reward, Word } from './practice.js';

const find = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const canvas = find<HTMLCanvasElement>('trail');
const stage = canvas.parentElement!;
const c = canvas.getContext('2d', { alpha: false })!;
import { buildSwamp } from './swamp.js';
import { makeValley } from './valley.js';
import { makeWallRun } from './wall-run.js';
import { buildHedges, FORK } from './hedges.js';
import { attachGateFork } from './gate-fork.js';
const stretch = Number(new URLSearchParams(location.search).get('tramo') ?? 0);
const swamp = stretch === 1;
const hedges = stretch === 4;
const walls = stretch === 11;
const lions = stretch === 17;
const apollyon = stretch === 19;
const market = stretch === 20 || stretch === 23 ? stretch : undefined;
const saltMeadow=stretch===27||stretch===29 ? stretch : undefined;
const firstTrailReward: Reward = saltMeadow===27 ? 'speed' : saltMeadow===29 ? 'reveal' : market===20 ? 'speed' : market===23 ? 'shield' : swamp ? 'reveal' : walls ? 'shield' : 'coins';
const terrain = swamp ? buildSwamp() : undefined;
const courseSpec = terrain?.spec ?? (hedges ? buildHedges().spec : walls ? makeWallRun() : lions || apollyon ? makeValley(38067,lions) : market ? makeFogFair(market,38067) : saltMeadow ? makeSaltMeadow(saltMeadow,38067) : undefined);
const roadUI = saltMeadow ? {...LATE_UI[saltMeadow], complete:LATE_UI[saltMeadow].win} : market ? {...MID_UI[market], complete:MID_UI[market].win} : lions ? {...HIGHLAND_UI[17],complete:HIGHLAND_UI[17].win,hint:BOSS_UI.lion} : apollyon ? {...HIGHLAND_UI[19],complete:HIGHLAND_UI[19].win,hint:BOSS_UI.guard} : walls ? WALL_UI : hedges ? HEDGE_UI : swamp ? SWAMP_UI : undefined;
const art = makeTrailArt(c,terrain?.pools,hedges,walls,stretch);
const deck = decks[FORWARD.has(stretch) && AVAILABLE.has(stretch) ? stretch : 0] as Word[];
const forkTarget = hedges ? deck.find(word=>word.es==='el escudo') : undefined;
let fork: ReturnType<typeof attachGateFork>;
let forkTalking = false;
let gateAttempts = 0;
const nextTrail = find<HTMLAnchorElement>('next-trail');
const cover = find('cover');
const start = find<HTMLButtonElement>('start');
const pauseButton = find<HTMLButtonElement>('pause');
const sound = find<HTMLButtonElement>('sound');
const gesture = find('gesture');
const progress = find<HTMLProgressElement>('progress');
const notice = find('notice');
const wordCard = find('word-card');
const recall = find('recall');
const learned = find('heard-count');
const choices = find('answers');
const vocabulary = makeDemoPractice(deck, () => {
  try {
    const saved = JSON.parse(localStorage.getItem('el-camino-palabras-v1-' + stretch) || '{}');
    return saved && typeof saved === 'object' ? saved : {};
  } catch { return {}; }
}, data => {
  try { localStorage.setItem('el-camino-palabras-v1-' + stretch,JSON.stringify(data)); }
  catch { /* Keep this session playable without storage. */ }
});
const trailSigns = spacedWordSigns(deck.length,courseSpec?.finish ?? FINISH,hedges ? [33,435,855,(FORK.sign+FORK.end)*.5] : [33,435,855]);
let lesson = makeRoadPractice(vocabulary.host, deck, speak, firstTrailReward,trailSigns);
let shownUntil = 0;
const rewardLine: Record<Reward,string> = {
  coins:PRACTICE_UI.coins, shield:PRACTICE_UI.shield, magnet:PRACTICE_UI.magnet, reveal:PRACTICE_UI.reveal, speed:POWER_UI.speed, wings:POWER_UI.wings,
};
const title = find('title');
const destination = find('destination');
const description = find('description');
const keys = new Set<string>();
type Gesture = { x: number; y: number; started: number; action: 'pending' | 'steer' | 'dive' | 'jump' | 'ignored'; steer: number };
const gestures = new Map<number, Gesture>();
const activeInput: Input = { steer: 0, brake: false, jump: false, dive: false };
let clock = 0;
let uptime = 0;
let mode = 'intro';
let girl = false;
let muted = false;
let jumpPressed = false;
let divePressed = false;
let audio: AudioContext | undefined;
let messageUntil = 0;
let introPrompt = false;
let trail = makeTrail(signal,courseSpec);
const frequencies: Record<Signal,[number,number,number]> = {
  'boss-warning':[220,340,.22], 'boss-opening':[490,720,.16], 'boss-counter':[240,600,.22], 'boss-clear':[510,950,.48], guard:[400,810,.15], jump:[255,480,.13], air:[410,730,.15], land:[150,83,.12], coin:[690,960,.09],
  wood:[210,115,.12], light:[520,1040,.37], hurt:[230,87,.26], lantern:[510,900,.24],
  win:[550,1100,.55], lose:[180,80,.48],
};
function unlock() {
  if (muted) return;
  const Factory = window.AudioContext ?? (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!audio && Factory) audio = new Factory();
  if (audio?.state === 'suspended') void audio.resume().catch(() => {});
}
function speak(message: string) {
  if (muted || !window.speechSynthesis) return;
  const phrase = new SpeechSynthesisUtterance(message);
  phrase.lang = 'es';
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(phrase);
}
function beep(type: Signal) {
  if (muted || audio?.state !== 'running') return;
  const [low, high, length] = frequencies[type];
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  const at = audio.currentTime;
  oscillator.type = type === 'wood' || type === 'land' ? 'triangle' : 'sine';
  oscillator.frequency.setValueAtTime(low, at);
  oscillator.frequency.exponentialRampToValueAtTime(high, at + length * .82);
  gain.gain.setValueAtTime(.0001, at);
  gain.gain.exponentialRampToValueAtTime(.044, at + .013);
  gain.gain.exponentialRampToValueAtTime(.0001, at + length);
  oscillator.connect(gain).connect(audio.destination);
  oscillator.onended = () => { gain.disconnect(); oscillator.disconnect(); };
  oscillator.start(at);
  oscillator.stop(at + length);
}
function say(line: string) {
  notice.textContent = line;
  messageUntil = trail.state.time + 2.5;
  notice.hidden = false;
  speak(line);
}
function signal(event: Signal) {
  beep(event);
  art.effect(trail, event);
  if (event === 'lantern') say(UI.checkpoint);
  if (event === 'light') say(UI.shard);
  if (event === 'hurt') say(UI.fell);
  if (event === 'boss-warning') say(BOSS_UI.warning);
  if (event === 'boss-opening') say(BOSS_UI.opening);
  if (event === 'boss-clear') say(BOSS_UI.won);
  if (event === 'win' || event === 'lose') {
    if (event === 'win') rememberStage(stretch);
    mode = event;
    show();
    speak(event === 'win' ? roadUI?.win ?? UI.win : UI.lose);
  }
}
function refreshHud() {
  const s = trail.state;
  find('lives').textContent = String(s.lives);
  find('coins').textContent = String(s.coins);
  find('shards').textContent = s.shards + '/3';
  progress.value = s.maxZ * 100 / trail.finish;
}
function show() {
  const playing = mode === 'playing';
  const asking = mode === 'recall';
  cover.hidden = playing || asking;
  recall.hidden = !asking;
  gesture.hidden = !playing;
  stage.toggleAttribute('data-playing', playing);
  pauseButton.hidden = !playing;
  find('stats').hidden = mode === 'intro';
  find('avatars').hidden = mode !== 'intro';
  nextTrail.hidden = mode !== 'win' || !AVAILABLE.has(stretch+1);
  nextTrail.href = (FORWARD.has(stretch+1) ? './perspective.html' : './demo.html') + '?tramo=' + (stretch+1);
  if (playing) {
    if (forkTalking) wordCard.hidden = false;
    return;
  }
  wordCard.hidden = notice.hidden = true;
  if (asking) return;
  clearInputs();
  title.textContent = mode === 'intro' ? roadUI?.title ?? UI.chapter : mode === 'paused' ? UI.pause : mode === 'win' ? roadUI?.win ?? UI.win : UI.lose;
  destination.textContent = roadUI?.title ?? FIELD;
  destination.hidden = !!roadUI && mode === 'intro';
  description.textContent = mode === 'intro' ? roadUI?.intro ?? TRAIL_UI.instructions : mode === 'paused' ? UI.short : mode === 'win' ? roadUI?.complete ?? TRAIL_UI.complete : UI.retry;
  start.textContent = mode === 'intro' ? UI.play : mode === 'paused' ? UI.continue : UI.again;
}
function resize() {
  const box = canvas.getBoundingClientRect();
  const factor = Math.min(1.5, window.devicePixelRatio || 1);
  canvas.width = Math.max(1, Math.round(box.width * factor));
  canvas.height = Math.max(1, Math.round(box.height * factor));
  art.resize(canvas.width,canvas.height);
  art.paint(trail,girl,lesson.marker(),fork?.art());
}
function clearInputs() {
  keys.clear();
  heldKeys.clear();
  gestures.clear();
  jumpPressed = divePressed = false;
}
function begin() {
  unlock();
  const isResume = mode === 'paused';
  if (!isResume) {
    if (terrain) for (const pool of terrain.pools) for (const log of pool.logs) log.touched = -30;
    if (courseSpec) for (const item of courseSpec.things) item.removed = false;
    trail = makeTrail(signal,courseSpec);
    vocabulary.begin(forkTarget ? [forkTarget.id] : []);
    forkTalking = false;
    fork = forkTarget ? attachGateFork(trail,forkTarget,deck,(gateAttempts++ + 2),vocabulary.host,{
      sign(word) {
        wordCard.hidden = false;
        shownUntil = Infinity;
        forkTalking = true;
        find('word-icon').textContent = '';
        find('word-label').textContent = word.es;
        notice.textContent = HEDGE_UI.warning;
        messageUntil = trail.state.time + 3.4;
        notice.hidden = false;
        speak(word.es);
      },
      hideSign() { forkTalking = false; wordCard.hidden = true; shownUntil = 0; updateLearned(); },
      prize() { say(HEDGE_UI.right); },
      fallen() { say(HEDGE_UI.wrong); },
      bypass() { say(HEDGE_UI.bypass); },
    }) : null;
    lesson = makeRoadPractice(vocabulary.host, deck, speak, firstTrailReward,trailSigns);
    shownUntil = 0;
    introPrompt = false;
    messageUntil = 0;
  }
  mode = 'playing';
  clock = uptime = 0;
  show();
  start.blur();
  if (!isResume) say(matchMedia('(pointer: coarse)').matches ? TRAIL_UI.run : TRAIL_UI.keyboard);
}
function pause() {
  if (mode !== 'playing') return;
  mode = 'paused';
  show();
  speak(UI.pause);
}
function presentVocabulary() {
  const event = lesson.advance(trail.state.z);
  if (!event) return;
  if (event.kind === 'heard') {
    updateLearned();
    find('word-icon').textContent = event.word.emoji;
    find('word-label').textContent = event.word.es;
    shownUntil = trail.state.time + 3.5;
    wordCard.hidden = false;
    return;
  }
  mode = 'recall';
  clearInputs();
  find('target-word').textContent = event.word.es;
  choices.replaceChildren();
  for (const [index, option] of event.options.entries()) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = option.emoji;
    button.setAttribute('aria-label', PRACTICE_UI.picture + ' ' + (index + 1));
    button.addEventListener('click', () => finishChoice(option.id));
    choices.append(button);
  }
  show();
  find('recall-replay').focus();
}
function finishChoice(id?: string) {
  if (mode !== 'recall') return;
  const result = lesson.answer(id);
  if (!result) return;
  const s = trail.state;
  if (result.reward === 'coins') s.coins += 8;
  else if (result.reward === 'shield') s.bubble = 1;
  else if (result.reward === 'magnet') s.magnet = 12;
  else if (result.reward === 'speed') s.speed = 4;
  else if (result.reward === 'reveal') {
    const next = trail.things.findLast(item => item.kind === 'shard' && !item.removed && item.z > s.z);
    s.reveal = next?.z ?? 0;
  }
  mode = 'playing';
  clock = uptime = 0;
  show();
  if (result.reward) say(rewardLine[result.reward]);
  else if (result.correct === false) say(PRACTICE_UI.missed);
}
function frame(now: number) {
  if (mode === 'playing') {
    uptime += clock ? Math.min(0.1, (now - clock) / 1000) : 0;
    clock = now;
    while (uptime >= STEP && mode === 'playing') {
      activeInput.steer = Number(keys.has('right')) - Number(keys.has('left'));
      activeInput.brake = keys.has('brake');
      for (const finger of gestures.values()) {
        if (finger.action === 'steer') activeInput.steer = finger.steer;
        else if (finger.action === 'dive') activeInput.brake = true;
      }
      activeInput.jump = jumpPressed;
      activeInput.dive = divePressed;
      jumpPressed = divePressed = false;
      trail.step(activeInput);
      if (mode === 'playing' && !trail.state.falling) {
        fork?.step();
        if (!forkTalking) presentVocabulary();
      }
      uptime -= STEP;
    }
    if (mode === 'playing' && !introPrompt && trail.state.z > (hedges ? 135 : swamp ? 85 : 106) && trail.state.z < (hedges ? 153 : swamp ? 104 : 135)) {
      introPrompt = true;
      say(roadUI?.hint ?? TRAIL_UI.gap);
    }
    if (messageUntil <= trail.state.time) notice.hidden = true;
    if (shownUntil <= trail.state.time) wordCard.hidden = true;
    art.paint(trail,girl,lesson.marker(),fork?.art());
    refreshHud();
  }
  requestAnimationFrame(frame);
}

const keyAction: Record<string,string> = {
  ArrowLeft:'left', KeyA:'left', ArrowRight:'right', KeyD:'right',
  Space:'jump', KeyW:'jump', ArrowUp:'jump', ArrowDown:'brake', KeyS:'brake',
};
const heldKeys = new Map<string,string>();
window.addEventListener('keydown', e => {
  if (e.code === 'Escape') { if (mode === 'recall') finishChoice(); else pause(); return; }
  const action = keyAction[e.code];
  if (mode !== 'playing' || !action) return;
  e.preventDefault();
  if (e.repeat) return;
  heldKeys.set(e.code,action);
  keys.add(action);
  if (action === 'jump') jumpPressed = true;
  if (action === 'brake') divePressed = true;
});
window.addEventListener('keyup', e => {
  const action = heldKeys.get(e.code);
  if (!action) return;
  heldKeys.delete(e.code);
  if (![...heldKeys.values()].includes(action)) keys.delete(action);
});
window.addEventListener('blur', clearInputs);
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
function cancelCallout(event: Event) {
  if (mode === 'playing' && event.cancelable) event.preventDefault();
}
stage.addEventListener('selectstart', cancelCallout);
stage.addEventListener('contextmenu', cancelCallout);
gesture.addEventListener('touchstart', cancelCallout, { passive: false });
gesture.addEventListener('pointerdown', event => {
  if (event.pointerType === 'mouse' || event.button !== 0 || mode !== 'playing') return;
  event.preventDefault();
  gesture.setPointerCapture(event.pointerId);
  const finger: Gesture = { x: event.clientX, y: event.clientY, started: performance.now(), action: 'pending', steer: 0 };
  for (const active of gestures.values()) {
    if (active.action !== 'steer') continue;
    finger.action = 'jump';
    jumpPressed = true;
    break;
  }
  gestures.set(event.pointerId, finger);
});
gesture.addEventListener('pointermove', event => {
  const finger = gestures.get(event.pointerId);
  if (!finger) return;
  const dx = event.clientX - finger.x;
  const dy = event.clientY - finger.y;
  if (finger.action === 'pending') {
    if (Math.abs(dx) >= 9 && Math.abs(dx) >= Math.abs(dy)) finger.action = 'steer';
    else if (dy >= 22) {
      finger.action = 'dive';
      divePressed = true;
    } else if (dy < -22) finger.action = 'ignored';
  }
  if (finger.action === 'steer') {
    finger.steer = Math.abs(dx) < 7 ? 0 : dx > 0 ? 1 : -1;
  }
});
gesture.addEventListener('pointerup', event => {
  const finger = gestures.get(event.pointerId);
  if (finger?.action === 'pending' && performance.now() - finger.started < 420
    && Math.hypot(event.clientX - finger.x, event.clientY - finger.y) < 12) jumpPressed = true;
  gestures.delete(event.pointerId);
});
function endGesture(event: PointerEvent) {
  gestures.delete(event.pointerId);
}
gesture.addEventListener('pointercancel', endGesture);
gesture.addEventListener('lostpointercapture', endGesture);

for (const [id, word] of [['boy',UI.boy],['girl',UI.girl]]) {
  const button = find<HTMLButtonElement>(id);
  button.textContent = word;
  button.addEventListener('click', () => {
    girl = id === 'girl';
    find('girl').setAttribute('aria-pressed',String(girl));
    find('boy').setAttribute('aria-pressed',String(!girl));
    art.paint(trail,girl,lesson.marker(),fork?.art());
    unlock();
    speak(word);
  });
}
nextTrail.textContent = SWAMP_UI.next;
find('recall-title').textContent = PRACTICE_UI.question;
find('skip').textContent = PRACTICE_UI.skip;
find('skip').addEventListener('click',() => finishChoice());
for (const id of ['word-replay','recall-replay']) {
  find(id).setAttribute('aria-label',PRACTICE_UI.listen);
  find(id).addEventListener('click',() => { unlock(); if (forkTalking && forkTarget) speak(forkTarget.es); else lesson.replay(); });
}
learned.setAttribute('aria-label',PRACTICE_UI.learned);
function updateLearned() {
  learned.textContent = vocabulary.count() + '/' + deck.length;
}
updateLearned();
sound.setAttribute('aria-label',UI.sound);
sound.addEventListener('click', () => {
  muted = !muted;
  sound.setAttribute('aria-pressed',String(!muted));
  sound.setAttribute('aria-label',muted ? UI.soundOff : UI.sound);
  if (muted) window.speechSynthesis?.cancel();
  else { unlock(); speak(UI.soundOn); }
});
pauseButton.setAttribute('aria-label',UI.pause);
pauseButton.addEventListener('click',pause);
start.addEventListener('click',begin);
find('classic').setAttribute('aria-label',TRAIL_UI.classic);
find('lives').setAttribute('aria-label',UI.life);
find('coins').setAttribute('aria-label',UI.coins);
find('shards').setAttribute('aria-label',UI.shards);
progress.setAttribute('aria-label',UI.progress);
function fitViewport() {
  const viewport = window.visualViewport;
  const root = document.documentElement;
  const width = Math.floor(Math.min(root.clientWidth, window.innerWidth, viewport?.width || window.innerWidth));
  const height = Math.floor(Math.min(window.innerHeight, viewport?.height || window.innerHeight));
  if (width <= 0 || height <= 0) return;
  root.style.setProperty('--visible-width', width + 'px');
  root.style.setProperty('--visible-height', height + 'px');
  root.style.setProperty('--visible-left', Math.max(0, viewport?.offsetLeft || 0) + 'px');
  root.style.setProperty('--visible-top', Math.max(0, viewport?.offsetTop || 0) + 'px');
  stage.toggleAttribute('data-short', height < 380);
}
window.visualViewport?.addEventListener('resize', fitViewport);
window.visualViewport?.addEventListener('scroll', fitViewport);
window.addEventListener('resize', fitViewport);
window.addEventListener('pageshow', fitViewport);
fitViewport();
new ResizeObserver(resize).observe(canvas);
show();
resize();
requestAnimationFrame(frame);
