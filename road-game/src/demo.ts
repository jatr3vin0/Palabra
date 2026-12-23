import { rememberStage } from './travel-progress.js';
import { createRoadGameView } from './road.js';
import type { RoadConfig, RoadGame, RoadResult, SfxName } from './road.js';
import { CITY, FIELD, SWAMP_UI, VILLAGE_UI, PRACTICE_UI, POWER_UI, ROOM_UI, CROSS_UI, WALL_UI, HIGHLAND_UI, MID_UI, LATE_UI, UI, SINAI_UI, HEDGE_UI, INTERPRETER_UI } from './strings.js';
import type { Reward } from './practice.js';
import { makeDemoPractice, makeRoadPractice, spacedWordSigns } from './practice.js';
import { decks } from './practice-fixture.js';
import { FORWARD, STATIONS, AVAILABLE } from './route.js';

const byId = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const canvas = byId<HTMLCanvasElement>('world');
const cover = byId('cover');
const hud = byId('hud');
const controls = byId('controls');
const primary = byId<HTMLButtonElement>('primary');
const pauseButton = byId<HTMLButtonElement>('pause');
const sound = byId<HTMLButtonElement>('sound');
const results = byId('results');
const next = byId<HTMLAnchorElement>('road-next');
const avatars = byId('avatars');
const chapter = byId('chapter');
const description = byId('description');
const title = byId('title');
const buttons = ['left','right','jump','pound'].map(id => byId<HTMLButtonElement>(id));
const track = document.querySelector<HTMLElement>('.track')!;
const progressFill = track.firstElementChild as HTMLElement;
let game: RoadGame | undefined;
let gender: RoadConfig['hero']['gender'] = 'boy';
let mode: 'intro' | 'active' | 'paused' | 'done' | 'recall' = 'intro';
let muted = false;
let audio: AudioContext | undefined;
let lastCoin = 0;
const stretch = Number(new URLSearchParams(location.search).get('tramo') ?? 0);
const cross = stretch === 12;
const market = MID_UI[stretch as keyof typeof MID_UI] ?? LATE_UI[stretch as keyof typeof LATE_UI];
const highlands = [13,14,15,16,18].includes(stretch) ? HIGHLAND_UI[stretch as keyof typeof HIGHLAND_UI] : undefined;
const room = ROOM_UI[stretch as keyof typeof ROOM_UI];
const halls = stretch === 5;
const cliffs = stretch === 3;
const village = stretch === 2;
const roadUI = market ?? highlands ?? (cross ? CROSS_UI : room ?? (halls ? INTERPRETER_UI : cliffs ? SINAI_UI : village ? VILLAGE_UI : undefined));
const from = market || highlands ? STATIONS[stretch] : cross ? WALL_UI.title : room ? stretch === 6 ? INTERPRETER_UI.title : ROOM_UI[(stretch-1) as keyof typeof ROOM_UI].title : halls ? HEDGE_UI.title : cliffs ? VILLAGE_UI.title : village ? SWAMP_UI.title : CITY;
const wordCard = byId('road-word');
const recall = byId('road-recall');
const wordDeck = decks[market || highlands || cross || room ? stretch : halls ? 5 : cliffs ? 3 : 2];
const learning = makeDemoPractice(wordDeck, () => {
  try { return JSON.parse(localStorage.getItem('el-camino-palabras-v1-' + stretch) ?? '{}') || {}; }
  catch { return {}; }
}, value => {
  try { localStorage.setItem('el-camino-palabras-v1-' + stretch, JSON.stringify(value)); }
  catch { /* Continue with session memory. */ }
});
const firstReward: Reward = stretch===31||stretch===32 ? 'wings' : stretch===33||stretch===28 ? 'reveal' : stretch===30 ? 'shield' : stretch===25 ? 'speed' : stretch===24 ? 'wings' : stretch===26 ? 'shield' : stretch===22 ? 'reveal' : stretch===21 ? 'coins' : stretch === 14 ? 'speed' : stretch === 15 || stretch === 18 ? 'shield' : cross ? 'wings' : stretch === 6 || stretch === 8 || stretch === 10 ? 'speed' : stretch === 9 ? 'wings' : 'coins';
let practice = makeRoadPractice(learning.host,wordDeck,speak,firstReward,spacedWordSigns(wordDeck.length,1110,[33,435,855]));
const ROAD_SCALE = (market ? stretch===30 ? 68550 : stretch>=28 ? 65240 : stretch===24 ? 63740 : 60930 : highlands ? stretch===16 ? 58940 : 54880 : 47980) / 1110;
let wordUntil = 0;
let choose: (id?: string) => void = () => {};
const controlsBridge = {
  marker() {
    const mark = practice.marker();
    return mark && { x:mark.z * ROAD_SCALE, emoji:mark.word.emoji };
  },
  afterStep(x: number, reward: (kind: Reward) => void) {
    const event = practice.advance(x / ROAD_SCALE);
    if (!event) return;
    if (event.kind === 'heard') {
      wordCard.firstElementChild!.textContent = event.word.emoji + ' ' + event.word.es;
      wordCard.hidden = false;
      wordUntil = performance.now() + 3500;
      return;
    }
    wordCard.hidden = true;
    mode = 'recall';
    clearTouches();
    game?.pause();
    const answers = byId('road-answers');
    answers.replaceChildren();
    byId('road-target').textContent = event.word.es;
    for (const [index,option] of event.options.entries()) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = option.emoji;
      button.setAttribute('aria-label', PRACTICE_UI.picture + ' ' + (index + 1));
      button.addEventListener('click',() => choose(option.id));
      answers.append(button);
    }
    choose = id => {
      const result = practice.answer(id);
      if (!result) return;
      if (result.reward) {
        reward(result.reward);
        sfx('good');
        const name = result.reward === 'coins' ? PRACTICE_UI.coins : result.reward === 'reveal' ? PRACTICE_UI.reveal : POWER_UI[result.reward];
        wordCard.firstElementChild!.textContent = name;
        wordUntil = performance.now() + 1800;
        wordCard.hidden = false;
        speak(name);
      }
      if (result.correct === false) speak(PRACTICE_UI.missed);
      mode = 'active';
      showMode();
      game?.resume();
    };
    showMode();
    byId('road-replay').focus();
  }
};
const landscape = matchMedia('(orientation: landscape)');
function fit() {
  game?.setScale(canvas.clientWidth / (landscape.matches ? 1240 : 720));
}
const tones: Record<SfxName, [number,number,number,number]> = {
  good: [520, 950, 0.16, 0.05], bad: [245, 108, 0.21, 0.045], pop: [710, 1090, 0.075, 0.029],
  flip: [480, 790, 0.12, 0.04], tick: [660, 760, 0.06, 0.028], win: [523, 1046, 0.55, 0.055],
  jump: [260, 430, 0.11, 0.033],
};
function unlockAudio() {
  if (muted) return;
  const Audio = window.AudioContext ?? (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (Audio && !audio) audio = new Audio();
  if (audio?.state === 'suspended') void audio.resume().catch(() => {});
}
function sfx(name: SfxName) {
  if (muted || audio?.state !== 'running') return;
  const at = audio.currentTime;
  if (name === 'pop' && at < lastCoin + 0.04) return;
  if (name === 'pop') lastCoin = at;
  const [from, to, duration, volume] = tones[name];
  const o = audio.createOscillator();
  const gain = audio.createGain();
  o.type = name === 'bad' ? 'triangle' : 'sine';
  o.frequency.setValueAtTime(from, at);
  o.frequency.exponentialRampToValueAtTime(to, at + duration * 0.8);
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(volume, at + 0.013);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
  o.connect(gain).connect(audio.destination);
  o.onended = () => { o.disconnect(); gain.disconnect(); };
  o.start(at);
  o.stop(at + duration);
}
function speak(es: string) {
  if (muted || !('speechSynthesis' in window)) return;
  const speech = new SpeechSynthesisUtterance(es);
  speech.lang = 'es';
  speech.rate = 0.94;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(speech);
}
function configure() {
  const seed = Number(new URLSearchParams(location.search).get('semilla') ?? 38067);
  game?.destroy();
  learning.begin();
  practice = makeRoadPractice(learning.host,wordDeck,speak,firstReward,spacedWordSigns(wordDeck.length,1110,[33,435,855]));
  wordCard.hidden = true;
  game = createRoadGameView(canvas, {
    stretch: roadUI ? stretch : 0, seed: Number.isFinite(seed) ? seed : 38067, difficulty: market ? .59+(stretch-20)*.022 : highlands ? 0.38+(stretch-13)*.03 : cross ? 0.35 : room ? 0.20+(stretch-6)*0.025 : halls ? 0.18 : cliffs ? 0.12 : village ? 0.09 : 0.04,
    fromEs: from, toEs: roadUI?.title ?? FIELD,
    toLandscape: market ? market.title : highlands ? highlands.title : cross ? CROSS_UI.title : room ? room.title : halls ? 'stone halls' : cliffs ? 'clouded mountain' : village ? 'limewashed cottages' : 'windy field', isBoss: stretch===16 || stretch===24 || stretch===30,
    help: { lives: 0, shield: 0, revive: 0, hints: 1, enemySlow: 1, coinBonus: 1 },
    hero: { stage: 1, gender }, host: { speak, sfx, ...learning.host },
  }, complete, () => landscape.matches, roadUI ? controlsBridge : undefined);
  fit();
}
function showMode() {
  const active = mode === 'active';
  hud.hidden = mode === 'intro';
  cover.hidden = active || mode === 'recall';
  recall.hidden = mode !== 'recall';
  if (!active) wordCard.hidden = true;
  pauseButton.hidden = !active;
  buttons.forEach(b => { b.disabled = !active; });
  controls.setAttribute('aria-hidden', String(!active));
  avatars.hidden = mode !== 'intro';
  results.hidden = mode !== 'done';
  if (mode !== 'done') next.hidden = true;
  if (mode === 'intro') {
    title.textContent = roadUI?.title ?? UI.game;
    chapter.textContent = roadUI ? from : UI.chapter;
    description.textContent = roadUI?.intro ?? UI.intro;
    primary.firstElementChild!.textContent = UI.play;
  } else if (mode === 'paused') {
    title.textContent = UI.pause;
    chapter.textContent = UI.game;
    description.textContent = UI.short;
    primary.firstElementChild!.textContent = UI.continue;
  }
}
function complete(result: RoadResult) {
  if (result.win && roadUI) rememberStage(stretch);
  mode = 'done';
  next.hidden = !result.win || !roadUI || !AVAILABLE.has(stretch+1);
  next.href = (FORWARD.has(stretch+1) ? './perspective.html' : './demo.html') + '?tramo=' + (stretch+1);
  next.textContent = SWAMP_UI.next;
  clearTouches();
  title.textContent = result.win ? roadUI?.win ?? UI.win : UI.lose;
  chapter.textContent = result.win ? roadUI?.title ?? FIELD : from;
  description.textContent = result.win ? '' : UI.retry;
  primary.firstElementChild!.textContent = UI.again;
  results.textContent = '★'.repeat(result.stars) + '☆'.repeat(3 - result.stars);
  results.setAttribute('aria-label', UI.stars + ' ' + result.stars);
  const facts = document.createElement('small');
  const seconds = Math.floor(result.seconds);
  facts.textContent = '◉ ' + result.coins + '   ·   ◈ ' + result.shards + '/3   ·   ◷ '
    + Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
  results.append(facts);
  showMode();
  if (!result.win) speak(title.textContent);
}
function pause() {
  if (mode !== 'active') return;
  mode = 'paused';
  clearTouches();
  game?.pause();
  showMode();
  speak(UI.pause);
}
primary.addEventListener('click', () => {
  unlockAudio();
  if (mode === 'paused') game?.resume();
  else {
    if (mode === 'done') configure();
    game?.start();
  }
  mode = 'active';
  primary.blur();
  showMode();
});
pauseButton.addEventListener('click', pause);
sound.addEventListener('click', () => {
  muted = !muted;
  if (muted) window.speechSynthesis?.cancel();
  else { unlockAudio(); speak(UI.soundOn); }
  sound.setAttribute('aria-pressed', String(!muted));
  sound.setAttribute('aria-label', muted ? UI.soundOff : UI.sound);
});
sound.setAttribute('aria-label', UI.sound);
pauseButton.setAttribute('aria-label', UI.pause);
buttons.forEach((button, i) => button.setAttribute('aria-label', [UI.left, UI.right, UI.jump, UI.pound][i]));
track.setAttribute('aria-label', UI.progress);
byId('life-meter').setAttribute('aria-label', UI.life);
byId('coin-meter').setAttribute('aria-label', UI.coins);
byId('shard-meter').setAttribute('aria-label', UI.shards);
const choices = avatars.querySelectorAll<HTMLButtonElement>('[data-hero]');
choices.forEach(choice => {
  const name = choice.dataset.hero === 'girl' ? UI.girl : UI.boy;
  choice.lastElementChild!.textContent = name;
  choice.addEventListener('click', () => {
    gender = choice.dataset.hero === 'girl' ? 'girl' : 'boy';
    configure();
    for (const button of choices) button.setAttribute('aria-pressed', String(button === choice));
    unlockAudio();
    speak(name);
  });
});
const touches = new Map<number, number>();
function updateTouches() {
  buttons.forEach((button, i) => {
    let held = false;
    for (const value of touches.values()) if (value === i) held = true;
    button.classList.toggle('active', held);
    if (i === 0) game?.input.setLeft(held);
    if (i === 1) game?.input.setRight(held);
    if (i === 2) game?.input.setJump(held);
    if (i === 3) game?.input.setDown(held);
  });
}
function clearTouches() {
  touches.clear();
  updateTouches();
}
controls.addEventListener('selectstart', event => event.preventDefault());
controls.addEventListener('touchstart', event => {
  if (mode === 'active' && event.cancelable) event.preventDefault();
}, { passive: false });
buttons.forEach((button, i) => {
  button.addEventListener('pointerdown', event => {
    if (event.button !== 0 || mode !== 'active') return;
    event.preventDefault();
    touches.set(event.pointerId, i);
    button.setPointerCapture(event.pointerId);
    updateTouches();
  });
  button.addEventListener('pointermove', event => {
    if (i >= 2 || !touches.has(event.pointerId)) return;
    const under = document.elementFromPoint(event.clientX, event.clientY)?.closest('button');
    touches.set(event.pointerId, under === buttons[0] ? 0 : under === buttons[1] ? 1 : -1);
    updateTouches();
  });
  function release(event: PointerEvent) {
    touches.delete(event.pointerId);
    updateTouches();
  }
  button.addEventListener('pointerup', release);
  button.addEventListener('pointercancel', release);
  button.addEventListener('lostpointercapture', release);
  button.addEventListener('contextmenu', event => event.preventDefault());
});
new ResizeObserver(fit).observe(canvas);
landscape.addEventListener('change', fit);
window.addEventListener('blur', clearTouches);
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
window.addEventListener('keydown', e => { if (e.code === 'Escape') pause(); });
setInterval(() => {
  if (!game || mode === 'intro') return;
  if (wordUntil <= performance.now()) wordCard.hidden = true;
  const live = game.state();
  byId('lives').textContent = String(live.lives);
  byId('coins').textContent = String(live.coins);
  byId('shards').textContent = live.shards + '/3';
  progressFill.style.transform = 'scaleX(' + live.progress + ')';
  track.setAttribute('aria-valuenow', String(Math.round(live.progress * 100)));
}, 100);
byId('road-question').textContent = PRACTICE_UI.question;
byId('road-skip').textContent = PRACTICE_UI.skip;
byId('road-skip').addEventListener('click',() => choose());
for (const button of [wordCard.lastElementChild!,byId('road-replay')]) {
  button.setAttribute('aria-label',PRACTICE_UI.listen);
  button.addEventListener('click',() => { unlockAudio(); practice.replay(); });
}
configure();
showMode();
