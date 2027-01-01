import { gameRoom, type Pack } from "./pack";
/**
 * Engine + Session.
 *
 * ENGINE   — canvas loop, DPR scaling, unified pointer/keyboard/swipe input.
 * SESSION  — the ONE contract every mini-game plugs into (GameCtx). A game
 *            draws and moves things; the session owns rounds, lives, hints,
 *            armor perks, mastery recording, rewards and spoken feedback.
 *            Perks only change play (lives/hints/speed) — recording a word is
 *            always the truth, and an assisted (hinted) answer is not scored.
 */
import { emoReady } from "./emo";
import { artComing, artPic, warmArt } from "./art";
import { heroComing, steer } from "./hero";
import { picFailed, picHere, picsComing, warmPics } from "./pictos";
import gameArt from "./data/gameart.json";
import { sharp, watchSpeed } from "./speed";
import { stage } from "./stage";
import { FX, isSide, shuffle, sided, type Look } from "./draw";
import { boardMeter } from "./games/boardMeter";
import { boardBreak, mounting } from "./games/relief";
import { objectKind, type ObjectKind } from "./objects";
import { drawItem, newFrame } from "./draw";
import { playPerks } from "./bag";
import { perks } from "./armor";
import { preload, preloadSoon, rightSound, sound, warmSounds, type SoundName, type SoundOpts } from "./sound";
import gameSounds from "./data/gamesounds.json"; // scripts/sfx/gamesounds.py
import { GENERAL, KITS, type Kit } from "./games/soundkits";
import { byEar, markSeen, clash, pickWords, pool, record, S, stageOf } from "./store";
import type { Word } from "./words";
import { heardText } from "./heard";
import { hushCaption, onBoard, told } from "./games/caption";
import { onAnswer } from "./engage/bridge";
import { notifyUserGesture, speakSpanish, stopSpeaking } from "~/lib/voice";

export const DW = 720;
export const DH = 1000;
export const PLAY = { x: 0, y: 175, w: DW, h: DH - 175 };

export type Pt = { x: number; y: number };
export type Dir = "up" | "down" | "left" | "right";
/** w2p: hear/read Spanish → pick the picture · p2w: see the picture → pick the Spanish · w2e: Spanish → pick the English · e2w: English → pick the Spanish. */
export type Mode = "w2p" | "p2w" | "w2e" | "e2w";
export type Round = {
  target: Word; options: Word[]; mode: Mode;
  /** THE PLATES OF ONE QUESTION LOOK ALIKE: the word that is asked has no painting, so every plate shows its meaning (item()). Otherwise the only written plate among paintings is the answer. */
  ink?: boolean;
  /** "derecha" or "izquierda" lies on this board and stands on its own side: the game must not turn the plates round. */
  sides?: boolean;
};
export type Prompt = { say: string; es?: string; emoji?: string; en?: string; sub?: string; /** already answered right: the bar says so until the next word is called */ done?: boolean };
export type Hud = { lives: number; maxLives: number; progress: number; goal: number; score: number; hints: number; combo: number; /** blows the shield can still take · falls the helmet can still undo */ shield: number; revive: number };
export type Practiced = { id: string; es: string; en: string; emoji: string; right: number; wrong: number; hadHelp?: boolean };
export type Result = { goal?: number; progress?: number; win: boolean; correct: number; wrong: number; score: number; stars: number; coins: number; practiced: Practiced[] };
export type Solution = Pick<Word, "id" | "es" | "en" | "emoji">;
export type Hooks = { correction?(w: Solution | null): void; prompt(p: Prompt | null): void; hud(h: Hud): void; finish(r: Result): void };

export interface Scene {
  update(dt: number): void;
  draw(g: CanvasRenderingContext2D): void;
  /** Start or Enter keeps the current position during an unanswered call. */
  listening?(): boolean;
  resume?(): void;
  down?(p: Pt): void;
  move?(p: Pt): void;
  up?(p: Pt): void;
  /** Abandon a drag without committing its release action. */
  cancel?(p: Pt): void;
  typed?(event: KeyboardEvent): void;
  dir?(d: Dir): void;
  act?(): void;
  hint?(): void;
  replay?(): void;
  /** Test/QA: perform (or locate) the correct action. Returns a point to click, or does it itself. */
  solve?(): (Pt & { to?: Pt }) | void;
  destroy?(): void;
  /** QA only: expose internal state to test scripts. */
  dbg?(): unknown;
}

export interface GameCtx {
  readonly pack?: Pack;
  readonly cruising: boolean;
  readonly playLeft: number;
  readonly W: number;
  readonly H: number;
  readonly PLAY: typeof PLAY;
  t: number;
  speed: number;
  /** The Shoes alone (1 = none, .7 = the best): in games that set their own pace, what threatens the player runs at this rate. */
  readonly calm: number;
  lives: number;
  goal: number;
  /** Level of this run (1 = first time); games may use it to scale difficulty. */
  readonly level: number;
  readonly combo: number;
  progress: number;
  over: boolean;
  fx: FX;
  ptr: { x: number; y: number; down: boolean };
  assisted: boolean;
  hintOn: boolean;
  pool(): Word[];
  /** Unlocked words that have an honest picture (for games that draw the picture themselves). */
  picPool(): Word[];
  deferCall?(text: string): boolean;
  round(n: number, o?: { mode?: Mode; speak?: boolean; from?: Word[] }): Round;
  setPrompt(p: Prompt): void;
  say(text: string): void;
  /** `soft`: a miss still counts for learning (and is spoken) but costs no life — for games where a stray bounce is not a real choice. */
  answer(correct: boolean, x: number, y: number, word?: { id: string; es: string; en: string; emoji: string }, soft?: boolean, choices?: number): void;
  /** Lose a life to a hazard (car, collision) — never marks a word wrong. */
  arcadePoints(value: number): void;
  hurt(x: number, y: number): void;
  /** Level games end themselves (at the flag) instead of when progress reaches the goal. */
  resumeExam?(answers: readonly boolean[]): void;
  manualEnd: boolean;
  /** Scene has met all its own win conditions and is only celebrating. */
  celebrating?: boolean;
  /** Extra coins collected in play (platformer coins), added to the reward. */
  extraCoins: number;
  /** End the game now (used by exams, which decide pass/fail themselves). */
  finish(win: boolean): void;
  item(g: CanvasRenderingContext2D, w: Word, mode: Mode, x: number, y: number, size: number, o?: { hl?: number; alpha?: number; tint?: string; box?: number; /** the card under it is light already: no board of its own */ bare?: boolean }): void;
  held(d: Dir): boolean;
  /** One of the general sounds (each game's kit says which recording that is: games/soundkits.ts) or any recording by its name (data/sfx.json). */
  sfx(k: GameSound, o?: SoundOpts): void;
}

export interface GameDef {
  action?: boolean;
  id: string;
  mechanic: string;
  name: { es: string; en: string };
  icon: string;
  howto: { es: string; en: string };
  goal: number;
  theme?: string;
  dpad?: boolean;
  /** Exams: no hints, no armor effects, never loses lives. */
  exam?: boolean;
  swipe?: boolean;
  /** Holding a direction repeats it (grid movers). */
  repeat?: boolean;
  make(ctx: GameCtx): Scene;
}

// ---------------------------------------------------------------- engine
/**
 * What is held down. A very quick tap goes down and up between two pictures of a slow phone: it stays held until one picture has seen it, so no press is ever lost.
 * One place for the 55 games, the 40 roads, the thumb buttons and the keyboard.
 */
export class Held<T> extends Set<T> {
  private unseen = new Set<T>();
  private lifted = new Set<T>();
  add(v: T): this { this.unseen?.add(v); this.lifted?.delete(v); return super.add(v); }
  delete(v: T): boolean { if (!this.unseen.has(v)) return super.delete(v); this.lifted.add(v); return true; }
  clear(): void { this.unseen.clear(); this.lifted.clear(); super.clear(); }
  /** Down right now, for the thumb and not only for the picture. */
  still(v: T): boolean { return this.has(v) && !this.lifted.has(v); }
  /** The game has looked at it: from now on letting go counts at once. */
  seen(): void { this.unseen.clear(); for (const v of this.lifted) super.delete(v); this.lifted.clear(); }
}

export class Engine {
  private meter=boardMeter();
  g: CanvasRenderingContext2D;
  scene: Scene | null = null;
  scale = 1;
  dpr = 1;
  t = 0;
  ptr = { x: DW / 2, y: DH / 2, down: false };
  keys = new Held<string>();
  dpadHeld = new Held<Dir>();
  swipe = false;
  repeatKeys = false;
  session: Session | null = null;
  private raf = 0;
  private last = 0;
  private finger: number | null = null;
  private unfocused = false;
  private returnPanel?: HTMLDialogElement;

  private dismissReturn(): void {
    this.returnPanel?.remove();
    this.returnPanel = undefined;
    this.unfocused = false;
    this.last = performance.now();
  }

  // A phone call may first take focus, then hide the page or leave it
  // in the back/forward cache. Do not turn coming back into a shot.
  private suspendGame(): void {
    const session = this.session;
    session?.flushWin();
    if (!session || session !== this.session || session.over || this.returnPanel) return;
    if (this.onSuspend) { this.onSuspend(); return; }
    if (document.body.dataset.palHelp) return;
    this.meter?.tick(0, false, false);
    const panel = this.returnPanel = document.createElement("dialog");
    panel.setAttribute("aria-label", "Pausa");
    panel.style.cssText = "position:fixed;inset:0;width:100%;height:100%;max-width:none;max-height:none;padding:0;border:0;margin:0;background:rgba(4,13,45,.68);display:grid;place-items:center;z-index:1800";
    const play = document.createElement("button");
    play.setAttribute("aria-label", "Seguir");
    play.dataset.returnGame = "";
    play.type = "button";
    play.style.cssText = "display:grid;place-items:center;width:112px;height:112px;border-radius:50%;border:4px solid #fff;background:linear-gradient(#ffe95c,#ffb31c);box-shadow:0 7px #ce6419,0 12px 36px #02194590;touch-action:manipulation";
    const triangle = document.createElement("span");
    triangle.style.cssText = "border:23px solid transparent;border-left:36px solid #0d2752;border-right:0;margin-left:9px;pointer-events:none";
    play.append(triangle);
    play.onclick = () => {
      if (document.hidden || this.returnPanel !== panel || session !== this.session) return;
      this.dismissReturn();
      notifyUserGesture();
      session.repeatAfterCall();
    };
    panel.oncancel = (e) => { e.preventDefault(); play.click(); };
    panel.append(play);
    document.body.append(panel);
    if (typeof panel.showModal === "function") panel.showModal();
    else { panel.open = true; play.focus(); }
    stopSpeaking();
  }
  private sx = 0;
  private sy = 0;
  private st = 0;
  private offs: Array<() => void> = [];
  /** NO GAME STARTS BEFORE ITS PICTURES ARE THERE. While `gate` is set, the first picture of the game is painted again and again under a cover (that asks for everything it shows), nothing moves and no touch counts. */
  /** true once the first picture of the game is complete (the inspector waits for it) */
  get ready(): boolean { return !this.gate; }
  private gate: { from: number; /** real time: 7 s after the last picture that came, 30 s at most */ till: number; end: number; last: number; frames: number; most: number; open: number } | null = null;
  private coming(): number { return artComing() + picsComing() + (heroComing() ? 1 : 0) + (emoReady() ? 0 : 1); }
  private cover(g: CanvasRenderingContext2D, now: number): void {
    const q = this.gate!, left = this.coming(), W = this.canvas.width, H = this.canvas.height; q.frames++; q.most = Math.max(q.most, left); if (left < q.last) q.till = Date.now() + 7000; q.last = left;
    if (!q.open && ((q.frames > 2 && !left) || Date.now() > Math.min(q.till, q.end))) { q.open = now; this.session?.warm(); warmArt(((gameArt as Record<string, string[]>)[this.session?.def.id ?? ""] ?? [])); }
    const fade = q.open ? 1 - (now - q.open) / 220 : now - q.from < 160 ? 0 : 1; // a phone that has everything shows no cover at all
    if (q.open && fade <= 0) { this.gate = null; return; }
    if (fade <= 0) return;
    const u = Math.min(W, H) / 100, d = g.createLinearGradient(0, 0, 0, H); d.addColorStop(0, "#1c3a74"); d.addColorStop(1, "#0b1838");
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = fade; g.fillStyle = d; g.fillRect(0, 0, W, H);
    const im = artPic(this.session?.def.exam ? "art/e-exam" : `art/icon-${this.session?.def.id}`), k = 38 * u * (1 + 0.04 * Math.sin(now / 240)); if (im) { const h = (k * im.naturalHeight) / im.naturalWidth; g.drawImage(im, W / 2 - k / 2, H / 2 - h / 2 - 4 * u, k, h); }
    const w = 40 * u, y = H / 2 + 24 * u, part = q.most ? 1 - left / q.most : 1; g.lineCap = "round"; g.lineWidth = 3 * u;
    for (const [c, e] of [["rgba(255,255,255,.22)", 1], ["#ffd24a", Math.max(0.04, part)]] as const) { g.strokeStyle = c; g.beginPath(); g.moveTo(W / 2 - w / 2, y); g.lineTo(W / 2 - w / 2 + w * e, y); g.stroke(); }
    g.globalAlpha = 1;
  }

  constructor(public canvas: HTMLCanvasElement, private readonly onSuspend?: () => void) {
    steer.x = () => (this.held("left") ? -1 : this.held("right") ? 1 : 0); // the hero looks where the thumb sends him (hero.ts, heading)
    this.g = canvas.getContext("2d", { alpha: false })!;
    // Inside a game, only text that can be heard is drawn (heard.ts).
    const write = this.g.fillText.bind(this.g), outline = this.g.strokeText.bind(this.g);
    (this.g as CanvasRenderingContext2D & { always?: typeof write }).always = write; // an answer is always written (draw.ts, writer)
    this.g.fillText = (t, ...at) => { const s = this.session ? heardText(String(t)) : String(t); if (s) write(s, ...at); };
    this.g.strokeText = (t, ...at) => { const s = this.session ? heardText(String(t)) : String(t); if (s) outline(s, ...at); };
    const on = (el: EventTarget, ev: string, fn: (e: never) => void) => {
      el.addEventListener(ev, fn as EventListener);
      this.offs.push(() => el.removeEventListener(ev, fn as EventListener));
    };
    // A touch released on the map can mount a menu before the browser
    // dispatches its compatibility click. That click belongs to the canvas.
    let fromCanvas = false;
    const remember = (e: PointerEvent) => {
      if (e.isPrimary) fromCanvas = e.target === canvas && e.pointerType === "touch";
    };
    const guard = (e: MouseEvent) => {
      if (!fromCanvas || !e.detail) return; // keyboard and assistive actions
      fromCanvas = false;
      if (e.target !== canvas) { e.preventDefault(); e.stopImmediatePropagation(); }
    };
    window.addEventListener("pointerdown", remember, true);
    window.addEventListener("click", guard, true);
    this.offs.push(() => window.removeEventListener("pointerdown", remember, true),
      () => window.removeEventListener("click", guard, true));
    on(canvas, "pointerdown", (e: PointerEvent) => {
      notifyUserGesture();
      if (document.hidden || this.returnPanel || this.session?.correcting || (this.gate && !this.gate.open) || this.finger != null) return;
      if (e.isTrusted) canvas.setPointerCapture?.(e.pointerId);
      this.finger = e.pointerId;
      const p = this.toL(e);
      this.ptr = { ...p, down: true };
      this.sx = p.x;
      this.sy = p.y;
      this.st = performance.now();
      this.scene?.down?.(p);
    });
    on(canvas, "pointermove", (e: PointerEvent) => {
      if (this.finger !== e.pointerId && (this.finger != null || e.pointerType !== "mouse" || e.buttons)) return;
      const p = this.toL(e);
      this.ptr.x = p.x;
      this.ptr.y = p.y;
      this.scene?.move?.(p);
    });
    const up = (e: PointerEvent) => {
      if (e.pointerId !== this.finger) return;
      this.finger = null;
      const p = this.toL(e);
      this.ptr.down = false;
      if (this.swipe) {
        const dx = p.x - this.sx, dy = p.y - this.sy;
        if (performance.now() - this.st < 600 && Math.max(Math.abs(dx), Math.abs(dy)) > 36) {
          this.scene?.dir?.(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up");
        }
      }
      this.scene?.up?.(p);
    };
    on(canvas, "pointerup", up);
    // iOS cancels a touch when switching apps or turning the device.
    // A cancelled drag, a second finger or a press on the loading cover
    // must never be turned into a new swipe, shot or answer.
    const cancel = (e?: PointerEvent) => {
      if (this.finger == null || (e && e.pointerId !== this.finger)) return;
      this.finger = null;
      this.ptr.down = false;
      const scene = this.scene;
      if (scene?.cancel) scene.cancel(this.ptr);
      else scene?.up?.(this.ptr); // scenes whose release only clears a hold
    };
    on(canvas, "pointercancel", cancel);
    on(canvas, "lostpointercapture", cancel);
    on(window, "resize", () => cancel());
    const interrupt = () => {
      this.keys.clear();
      this.dpadHeld.clear();
      this.padDirs.clear();
      this.padBtn = this.padPower = false;
      this.padRepeat = 0;
      cancel();
    };
    on(window, "blur", () => {
      interrupt();
      this.unfocused = !!this.session;
      this.meter?.tick(0, false, false);
    });
    const focus = () => {
      if (!this.unfocused) return;
      this.unfocused = false;
      this.last = performance.now();
    };
    on(window, "focus", focus);
    on(window, "pageshow", focus);
    on(window, "pointerdown", focus);
    on(window, "palabra:pause", interrupt);
    on(document, "visibilitychange", () => {
      interrupt();
      if (document.hidden) this.suspendGame();
      else focus();
    });
    on(window, "pagehide", () => {
      window.dispatchEvent(new Event("palabra:pause"));
      this.suspendGame();
    });
    on(window, "keydown", (e: KeyboardEvent) => {
      notifyUserGesture();
      if (document.hidden || this.returnPanel || this.unfocused || this.session?.correcting || (this.gate && !this.gate.open) || document.body.dataset.palHelp) return;
      if (e.key === "Enter" && this.scene?.listening?.()) {
        e.preventDefault();
        if (!e.repeat) this.scene.resume?.();
        this.keys.add(e.key);
        return;
      }
      this.scene?.typed?.(e);
      if (e.defaultPrevented) return;
      const d = KEYDIR[e.key];
      if (d) {
        e.preventDefault();
        if (!this.keys.still(e.key) || this.repeatKeys) this.scene?.dir?.(d);
        this.keys.add(e.key);
      } else if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        if (!this.keys.still(e.key)) this.scene?.act?.();
        this.keys.add(e.key);
      }
    });
    on(window, "keyup", (e: KeyboardEvent) => this.keys.delete(e.key));
  }
  toL(e: PointerEvent): Pt {
    const r = this.canvas.getBoundingClientRect();
    return { x: stage.l + ((e.clientX - r.left) * (stage.r - stage.l)) / r.width, y: stage.t + ((e.clientY - r.top) * (stage.b - stage.t)) / r.height };
  }
  setScale(s: number): void {
    this.scale = s;
    this.dpr = sharp();
    const width = Math.round(DW * s * this.dpr), height = Math.round(DH * s * this.dpr);
    if (this.canvas.width === width && this.canvas.height === height) return;
    this.canvas.width = width; this.canvas.height = height;
    if (this.raf) this.paint(performance.now()); // a new size empties the board: draw it again at once, or the phone shows one black picture while he turns it (worker 1, 28 Dec 2026)
  }
  /** The board as it stands now. Changes nothing in the game. */
  private paint(now: number): void {
    const g = this.g;
    g.setTransform(this.scale * this.dpr, 0, 0, this.scale * this.dpr, 0, 0);
    newFrame(); this.scene?.draw(g);
    this.session?.fx.draw(g);
    if (this.gate) this.cover(g, now);
  }
  setScene(sc: Scene | null): void {
    this.dismissReturn();
    this.meter?.reset();
    this.scene?.destroy?.();
    this.scene = sc;
    this.gate = sc && this.session ? { from: performance.now(), till: Date.now() + 7000, end: Date.now() + 30000, last: 0, frames: 0, most: 0, open: 0 } : null;
    this.finger = null;
    this.keys.clear();
    this.dpadHeld.clear();
    this.ptr.down = false;
  }
  held(d: Dir): boolean {
    if (this.dpadHeld.has(d)) return true;
    if (this.padDirs.has(d)) return true;
    for (const k of this.keys) if (KEYDIR[k] === d) return true;
    return false;
  }
  /** Physical gamepad (handheld, Bluetooth pad): D-pad or left stick = directions, A/B/X/Start = act. Same paths as keyboard, so every game works with it. */
  private padDirs = new Set<Dir>();
  private padBtn = false;
  private padPower = false;
  private padRepeat = 0;
  pollPad(dt: number): void {
    const gp = typeof navigator !== "undefined" && navigator.getGamepads ? Array.from(navigator.getGamepads()).find((x) => x && x.connected) : undefined;
    if (!gp) { this.padDirs.clear(); this.padBtn = this.padPower = false; return; }
    const b = (i: number) => !!gp.buttons[i]?.pressed;
    const ax = gp.axes[0] ?? 0, ay = gp.axes[1] ?? 0;
    const now = new Set<Dir>();
    if (b(12) || ay < -0.55) now.add("up");
    if (b(13) || ay > 0.55) now.add("down");
    if (b(14) || ax < -0.55) now.add("left");
    if (b(15) || ax > 0.55) now.add("right");
    const act = b(0) || b(1) || b(2) || b(3) || b(9);
    const power = b(4) || b(5);
    if (now.size || act || power) notifyUserGesture();
    if (power && !this.padPower) document.getElementById("pal-power")?.click();
    this.padPower = power;
    this.padRepeat -= dt;
    const fresh = [...now].filter((d) => !this.padDirs.has(d));
    if (fresh.length) this.padRepeat = 0.28;
    else if (this.repeatKeys && now.size && this.padRepeat <= 0) this.padRepeat = 0.14;
    const fire = fresh.length ? fresh : this.repeatKeys && this.padRepeat === 0.14 ? [...now] : [];
    for (const d of fire) this.scene?.dir?.(d);
    if (act && !this.padBtn) {
      if (b(9) && this.scene?.listening?.()) this.scene.resume?.();
      else this.scene?.act?.();
    }
    this.padDirs = now;
    this.padBtn = act;
  }
  start(): void {
    if (this.raf) return;
    this.last = performance.now();
    if (document.hidden) this.suspendGame();
    const loop = (now: number) => {
      if (this.session && (this.returnPanel || this.unfocused || document.hidden)) {
        this.last = now;
        this.raf = requestAnimationFrame(loop);
        return;
      }
      const dt = Math.max(0, Math.min(0.05, (now - this.last) / 1000));
      this.last = now;
      const wait = (this.gate && !this.gate.open) || document.body.dataset.palHelp; // the pictures are still coming, or the help page is open
      this.t += dt;
      if (!wait) {
        if (this.session?.correcting) this.session.advanceCorrection(dt);
        else { this.session?.tick(dt); this.pollPad(dt); this.scene?.update(dt); }
      }
      this.dpadHeld.seen(); this.keys.seen();
      this.session?.fx.update(dt);
      this.paint(now);
      if(this.meter && this.session && mounting(this.session.def.id))
        this.meter.tick(now,!wait&&!this.session.correcting,this.session.over);
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
    this.offs.push(watchSpeed(() => this.setScale(this.scale)));
  }
  stop(keepVoice = false): void {
    this.dismissReturn();
    this.meter?.hide();
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.offs.forEach((f) => f());
    this.offs = [];
    this.scene?.destroy?.();
    if (!keepVoice) stopSpeaking();
  }
}
const KEYDIR: Record<string, Dir> = {
  ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right",
  w: "up", s: "down", a: "left", d: "right", W: "up", S: "down", A: "left", D: "right",
};

// ---------------------------------------------------------------- sfx
let ac: AudioContext | null = null;
function tone(f: number, d: number, type: OscillatorType = "sine", v = 0.12, delay = 0, slide = 0): void {
  try {
    ac ??= new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    if (ac.state !== "running") void ac.resume(); // iOS suspends it after a call, a lock or an app switch
    const t0 = ac.currentTime + delay;
    const o = ac.createOscillator(), gn = ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t0);
    if (slide) o.frequency.linearRampToValueAtTime(f + slide, t0 + d);
    gn.gain.setValueAtTime(v, t0);
    gn.gain.exponentialRampToValueAtTime(0.001, t0 + d);
    o.connect(gn).connect(ac.destination);
    o.start(t0);
    o.stop(t0 + d + 0.02);
  } catch {
    /* audio unavailable */
  }
}
export type GameSound = "good" | "bad" | "pop" | "flip" | "tick" | "win" | "jump" | SoundName;
let kit: Kit = GENERAL;
/** The recordings of the game that begins now (undefined: the general ones, for map, menus and roads). */
export function useKit(id?: string): void { kit = { ...GENERAL, ...(id ? KITS[id] : undefined) }; warmSounds(); preload([...Object.values(kit), "note", "sparkle", "wrong", "thud", "boombig", "warp", "gong", "giantfall", "confetti", "bell", "levelup", "cheer", "shatter", "gate", "flap", "key", "harp", "swoop"] as string[]); if (id) preloadSoon((gameSounds as Record<string, string[]>)[id] ?? []); }
const BIG: Record<string, (o?: SoundOpts) => boolean> = {
  crash: (o) => sound("thud", { ...o }), celebrate: (o) => sound("sparkle", { vol: 0.8, ...o }), guard: (o) => sound("guard", { ...o }), forge: (o) => sound("anvil", { ...o }), coin: (o) => sound("coin", { ...o }), roar: () => { sound("ogre", { pitch: -4, vol: 0.7, delay: 0.12 }); return sound("growl", { pitch: -6 }); }, warp: (o) => sound("warp", { ...o }), shatter: (o) => sound("shatter", { ...o }),
};
export function sfx(k: string, o?: SoundOpts): void {
  if (S().muted) return;
  if (k === "good" ? rightSound(1) : BIG[k] ? BIG[k](o) : sound((kit as Record<string, string>)[k] ?? k, o)) return; // a recording; the old tones only until the file has arrived
  if (k === "crash") {
    tone(160, .55, "sawtooth", .18, 0, -126);
    tone(91, .72, "sine", .31, .015, -59);
    for (let i = 0; i < 7; i++) tone(970 + i * 307, .15, "square", .025, i * .024, -785);
  } else if (k === "celebrate") {
    [392, 494, 587, 784, 988, 1175].forEach((f, i) => tone(f,.32,"triangle",.13,i*.062));
    tone(196,.5,"sine",.18,0,196);
  } else if (k === "guard") { // steel takes the blow
    [1320, 1980, 2790].forEach((f, i) => tone(f, .5 - i * .1, "triangle", .1 - i * .02, i * .012)); tone(240, .16, "square", .07, 0, -120);
  } else if (k === "forge") { // hammer on glowing steel
    [1760, 2640, 3520, 4700].forEach((f, i) => tone(f, .62 - i * .12, "triangle", .11 - i * .02, i * .008, -40)); tone(150, .14, "square", .13, 0, -70);
  } else if (k === "roar") { // a lion: a deep rough growl that swells and falls
    [[62, .02], [83, .0], [124, .05], [171, .1]].forEach(([f, at], i) => { tone(f, .5, "sawtooth", .16 - i * .03, at, f * .7); tone(f * 1.7, .85, "sawtooth", .15 - i * .03, at + .42, -f * 1.1); }); tone(46, 1.2, "square", .1, 0, -12);
  } else if (k === "coin") { tone(988, .08, "square", .06); tone(1319, .3, "square", .06, .08);
  } else if (k === "warp") {
    tone(110, .95, "sawtooth", .05, 0, 760); tone(220, .95, "sine", .16, 0, 1100);
    for (let i = 0; i < 6; i++) tone(880 + i * 190, .22, "sine", .045, .25 + i * .09, 240);
  } else if (k === "shatter") {
    for (let i = 0; i < 8; i++) tone(1250 + (i * 577) % 1900, .24, "triangle", .06, i * .022, -160);
    [523, 784, 1047, 1568].forEach((f, i) => tone(f, .42, "triangle", .11, .06 + i * .07)); tone(98, .5, "sine", .26, 0, -40);
  } else if (k === "good") { tone(660, 0.12, "triangle"); tone(990, 0.2, "triangle", 0.12, 0.09); }
  else if (k === "bad") tone(190, 0.28, "sawtooth", 0.09, 0, -90);
  else if (k === "pop") tone(520, 0.08, "square", 0.06, 0, 200);
  else if (k === "flip") tone(420, 0.06, "triangle", 0.07);
  else if (k === "tick") tone(800, 0.04, "square", 0.04);
  else if (k === "jump") tone(300, 0.14, "sine", 0.09, 0, 260);
  else if (k === "win") [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.28, "triangle", 0.12, i * 0.12));
}

// ---------------------------------------------------------------- session
/** How often a word that has a picture is answered with pictures once it is known (new words: always). Owner: more pictures than words. */
const PICTURES = 0.85;
const spelt = (w: Word) => w.es;
/** Games whose answers stand one above the other: there "arriba" lies on top (sided). */
const TALL = new Set(["capsulas", "modulo", "selva", "vuelo"]); // (Selva counts its branches from the ground up)
/** Games whose answers lie about in both ways: there both rules hold at once (placed). */
const LIES = new Set(["buscaminas", "empuja", "comecocos", "conecta", "tunel", "simon", "comando", "bandejas", "serpiente", "bombas"]);
export class Session implements GameCtx {
  readonly W = DW;
  readonly H = DH;
  readonly PLAY = PLAY;
  t = 0;
  readonly calm: number;
  speed: number;
  lives: number;
  maxLives: number;
  goal: number;
  progress = 0;
  score = 0;
  combo = 0;
  over = false;
  fx = new FX();
  assisted = false;
  hintOn = false;
  manualEnd = false;
  celebrating = false;
  extraCoins = 0;
  hintsLeft: number;
  cur: Word | null = null;
  private displayed = "";
  private curMode: Mode = "w2p";
  private curStage: 0 | 1 | 2 | 3 = 3;
  private recent: string[] = [];
  scene: Scene;
  correct = 0;
  wrong = 0;
  private shield: number;
  private revive: number;
  private coinBonus: number;
  private endAt = 0;
  private endWin = false;
  private done = false;
  private correction?: { word: Solution; age: number; shown: boolean; ended?: number };
  private nextCall = 0;
  get playLeft(): number { return this.over ? 0 : Math.max(0, this.nextCall - this.t); }
  get cruising(): boolean { return this.playLeft > 0; }
  private readonly returns = new Map<string, number>();
  get correcting(): boolean { return !!this.correction; }

  // Independent clock. The crash particles still run, the world and the
  // results countdown do not. A late audio callback owns only its own card.
  advanceCorrection(dt: number): void {
    const card = this.correction;
    if (!card) return;
    card.age += dt;
    if (!card.shown && card.age >= .38) {
      card.shown = true;
      this.hooks.correction?.(card.word);
      speakSpanish(card.word.es, undefined, () => { card.ended = card.age; });
    }
    if (card.age < 1.95 || (card.age < 9 && (card.ended === undefined || card.age < card.ended + .48))) return;
    this.hooks.correction?.(null);
    this.correction = undefined;
    if (this.over) return;
    if (this.afterCorrection) { const say = this.afterCorrection; this.afterCorrection = undefined; say(); }
  }
  repeatAfterCall(): void {
    if (this.over || this.cruising) return;
    if (this.correction) {
      // A cancelled audio callback belongs to the old card. A non-reader
      // needs a complete repeat before the answer is dismissed.
      this.correction = { word: this.correction.word, age: .38, shown: false };
    } else if (this.scene.replay) this.scene.replay();
    else if (this.displayed && this.curMode !== "e2w") this.say(this.displayed);
  }
  private afterCorrection?: () => void;
  deferCall(text: string): boolean {
    if (!this.correction) return false;
    if (text !== this.correction.word.es) this.afterCorrection = () => this.say(text);
    return true;
  }
  private readonly objectKind?: ObjectKind;
  private pictureRun = 0;
  private practiced = new Map<string, Practiced>();

  constructor(public engine: Engine, public def: GameDef, private hooks: Hooks, private focus: Word[] | null = null, public level = 1, private readonly taught?: Word[], public readonly pack?: Pack) {
    if (!def.exam) this.objectKind = objectKind(def.id);
    const p = def.exam ? perks() : playPerks(def.id);
    this.speed = this.calm = def.exam ? 1 : p.slow;
    this.lives = this.maxLives = def.exam ? 3 : p.lives;
    this.hintsLeft = def.exam ? 0 : p.hints;
    this.shield = def.exam ? 0 : p.shield;
    this.revive = def.exam ? 0 : p.revive;
    this.coinBonus = def.exam ? 1 : p.coinBonus;
    this.goal = gameRoom(def,level);
    if (!def.exam) this.speed = Math.min(1.8, this.speed * (1 + 0.06 * (level - 1))); // …and faster
    engine.session = this; hushCaption();
    useKit(def.id); this.bursts();
    engine.swipe = !!def.swipe;
    engine.repeatKeys = !!def.repeat;
    this.scene = def.make(this);
    engine.setScene(this.scene);
    this.pushHud();
  }
  /** The pictures of the next minutes, fetched quietly once the game is on: the words that come soonest first. */
  warm(): void { warmPics(pickWords(24, this.pool()).map((w) => w.emoji)); }
  get ptr() {
    return this.engine.ptr;
  }
  /** The words in play: a village's words when the child came from one, otherwise everything unlocked. */
  pool(): Word[] {
    if (this.taught) return this.taught;
    return this.focus && this.focus.length >= 5 ? this.focus : pool();
  }
  picPool(): Word[] {
    const pictures = this.pool().filter(w => w.emoji);
    const good = pictures.filter(w => !picFailed(w.emoji));
    return good.length >= 14 ? good : pictures;
  }
  held(d: Dir): boolean {
    return this.engine.held(d);
  }
  item(g: CanvasRenderingContext2D, w: Word, mode: Mode, x: number, y: number, size: number, o?: { hl?: number; alpha?: number; tint?: string; box?: number; /** the card under it is light already: no board of its own */ bare?: boolean }): void {
    if (this.pack && !this.pack.forms.has(w.es)) w=this.pack.find(w.es);
    // A picture, or the meaning; never the Spanish word itself: that is the answer (29 Dec 2026: Deletrea showed the word to be spelled, Parejas the same word twice).
    if (mode === "w2p" || (mode === "w2e" && this.pack)) mode = w.emoji && !picFailed(w.emoji) && !this.boards.get(w)?.ink ? "w2p" : "w2e";
    drawItem(g, w, mode, x, y, size, o, this.objectKind, this.t, mounting(this.def.id));
  }
  sfx(k: GameSound, o?: SoundOpts): void {
    this.noisy = this.t;
    if (k === "good") rightSound(this.combo) || sfx(k); else sfx(k, o);
  }
  private noisy = -1;
  /** Something burst on the field and the game was silent about it: the game's own "hit" is heard. */
  private bursts(): void {
    const burst = this.fx.burst;
    this.fx.burst = (x, y, color, n) => { burst.call(this.fx, x, y, color, n); if (!this.over && this.t - this.noisy > 0.06) { this.noisy = this.t; sfx("hit"); } };
  }
  say(text: string): void {
    if (this.deferCall(text)) return;
    if (text !== this.cur?.es) told(text);
    speakSpanish(text);
  }
  setPrompt(p: Prompt): void {
    if(this.pack && p.say && !this.pack.forms.has(p.say)) p={say:this.pack.prompt(p.say)};
    if (p.say && this.cruising) this.nextCall = this.t; // a question ends the free play: hearts, hints and the voice count again (no game may ask in the middle of it, this is the net under all 55)
    this.displayed = p.say;
    // An effect icon after a pickup must not bring back a dead speaker
    // or suggest another question during flight.
    this.hooks.prompt((this.cruising || this.def.exam) && !p.say ? null : p);
  }
  round(n: number, o: { mode?: Mode; speak?: boolean; from?: Word[] } = {}): Round {
    // The last few targets rest, so one word is never asked every other question (a missed word still returns soon after).
    const avoid = this.recent.slice(-4);
    const subset = o.from && this.taught ? o.from.filter(w => this.taught!.some(t => t.id === w.id && t.es === w.es)) : o.from;
    const allowed = subset && (subset.length >= n || !this.taught) ? subset : this.pool();
    const good = allowed.filter(w => !picFailed(w.emoji));
    const all = good.filter(w => w.emoji).length >= n ? good : allowed;
    const now = all.filter((w) => !w.emoji || picHere(w.emoji)); // a word whose picture is still on its way waits a little, unless it would be missed
    const src = now.filter((w) => w.emoji).length >= n + 6 ? now : all;
    const pics = src.filter((w) => w.emoji);
    const asked = o.mode === "w2p" || o.mode === "p2w";
    // The learning engine picks the target (due and failed words first, new words paced in); options are other words, never a duplicate meaning or picture.
    const draw = (from: Word[]) => {
      const ws0 = pickWords(n, from, avoid);
      return ws0.length < n ? pickWords(n, from) : ws0;
    };
    const bank = asked ? pics : src;
    const due = [...this.returns].find(([,at])=>at<=this.correct+this.wrong);
    let ws = this.pack ? this.pack.deal(n,avoid,this.goal-this.progress,due?.[0],o.from) : draw(bank);
    // Recall a miss with unrelated choices in between. Fixed boards can
    // already have recovered the word, in which case its ticket is gone.
    if (!this.pack && this.returns.size) {
      for (const [id, due] of this.returns) {
        if (due > this.correct + this.wrong) continue;
        const retry = bank.find(w => w.id === id);
        if (!retry) continue;
        const rest = pickWords(n - 1, bank.filter(w => !clash(w, retry)));
        if (rest.length + 1 < ws.length) continue;
        ws = [retry, ...rest];
        this.returns.delete(id);
        break;
      }
    }
    // A target that has a picture is asked with pictures, at every stage and every station (owner, 24 Dec: "more pictures than words"): it gets picture-only company.
    if (!this.pack && !asked && ws[0]?.emoji && n > 1) {
      const t = ws[0];
      const rest = pickWords(n - 1, pics.filter((w) => !clash(w, t)), [...avoid, t.id]);
      if (rest.length === n - 1) ws = [t, ...rest];
    }
    const allPic = ws.every((w) => w.emoji && !picFailed(w.emoji));
    const target = ws[0];
    const st = this.pack?.sentences.length ? 1 : stageOf(target.id) || (this.pack ? 1 : 0);
    const r01 = Math.random();
    // PICTURE-FIRST: new words are met as a picture + sound (no written word); then sound → picture; then picture → written
    // word; only then plain written Spanish ⇄ English. Words with no honest picture are met as word + meaning.
    let mode: Mode;
    if (o.mode) mode = o.mode;
    else if (allPic) mode = st <= 2 || r01 < PICTURES ? "w2p" : "p2w"; // now and then picture → written word, so reading grows too; English never: the picture says it
    else mode = st <= 1 ? "w2e" : r01 < 0.5 ? "w2e" : "e2w";
    if (!allPic && (mode === "w2p" || mode === "p2w")) mode = mode === "w2p" ? "w2e" : "e2w";
    if (!this.def.exam && !byEar(target.id)) mode = allPic ? "w2p" : "w2e";
    // A market serves three customers. A circuit asks for four, a fifth socket is disconnected. Everywhere else one word is asked.
    const active = this.def.id==="bandejas" ? 3 : this.def.id==="conecta" ? 4 : n;
    const pictured = (w: Word) => !!w.emoji && !picFailed(w.emoji), called = this.def.id==="bandejas" || this.def.id==="conecta" ? ws.slice(0, active) : this.def.id === "parejas" ? [] : [target];
    const backpack = !!this.pack && !this.pack.sentences.length, ink = backpack ? !called.every(pictured) : mode === "w2e";
    if (backpack && !allPic) mode = ink ? "w2e" : "w2p"; // one stranger without a painting among the others shows its meaning
    // Keep the reading exercise, but never deal it in place of either
    // of the first two playable picture rounds or twice in a short burst.
    if (this.objectKind && allPic && !o.mode && n >= 2) {
      if (mode === "p2w" && this.pictureRun < 2) mode = "w2p";
      this.pictureRun = mode === "w2p" ? this.pictureRun + 1 : 0;
    }
    this.cur = target; onBoard(ws.map((w) => w.es), n === 1); // (one at a time out of many: the others stay on the board)
    this.recent.push(target.id);
    this.curStage = st;
    this.assisted = false;
    this.hintOn = false;
    this.setPrompt(
      mode === "w2p"
        ? st === 0 ? { say: target.es, emoji: target.emoji } : st === 1 ? { say: target.es } : { say: target.es, es: target.es }
        : mode === "w2e"
          ? { say: target.es, es: st > 0 && target.es === target.en ? undefined : target.es, en: st === 0 ? target.en : undefined } // the meaning is shown only at the first, unscored meeting: later it IS the answer
          : mode === "p2w"
            ? { say: target.es, emoji: target.emoji }
            : { say: target.es, sub: target.en },
    );
    this.curMode = mode;
    // English → Spanish: speaking the Spanish now would give the answer away; it is spoken once answered.
    if (o.speak !== false && mode !== "e2w") this.say(target.es);
    ws = this.pack && active<n ? [...sided(shuffle(ws.slice(0,active)),spelt),...ws.slice(active)] : sided(shuffle(ws),spelt,ws.length,TALL.has(this.def.id));
    if (this.def.id === "selva") ws.reverse();
    const round: Round = { target, options: ws, mode, ink, sides: ws.some((w) => isSide(w.es, TALL.has(this.def.id)) || (LIES.has(this.def.id) && isSide(w.es, true))) };
    for (const w of ws) {
      if (w === target || this.boards.get(w)?.target !== w) this.boards.set(w, round);
    }
    return round;
  }
  answer(correct: boolean, x: number, y: number, word?: { id: string; es: string; en: string; emoji: string }, soft = false, choices?: number): void {
    if (this.over || this.correcting) return;
    const w = word ?? this.cur;
    if (this.pack && (!w || !this.pack.targets.some(t=>t.es===w.es && t.id===w.id))) {
      this.pack.outside.push(w?.es ?? "(empty)");
      return;
    }
    // A backpack presents a first encounter as a stage-one round. Check the
    // actual word before the pack records this answer, even on a fixed board
    // where it may differ from the latest target. Exams have their own rules.
    if (!correct && w && !this.def.exam && this.freeMiss && stageOf(w.id) === 0) soft = true;
    const forced = correct && choices === 1; // the last one left: nothing was recalled
    const cleanReview = !!w && !forced && !!this.pack?.cleanReview(w);
    const practice = !!this.pack && (!w || !this.pack.independent(w) || !!this.pack.sentences.length);
    const reviewed = (!!w && !!this.pack?.answer(w,correct,this.assisted || forced)) || forced;
    if (w && !this.def.exam && this.displayed === w.es) {
      this.displayed = "";
      this.hooks.prompt(null);
    }
    // A word's first meeting hands the child the answer (picture or gloss shown): it counts as "seen", not as a score.
    const meet = !!w && w === this.cur && this.curStage === 0 && (this.curMode === "w2p" || this.curMode === "w2e");
    if (meet) soft = true;
    // One mistake on a brand-new word is forgiven per game. After that every wrong answer costs a heart, new word or not.
    if (soft && !correct && !this.def.exam) {
      soft = this.freeMiss;
      this.freeMiss = false;
    }
    if (w) {
      if (meet) markSeen(w.id);
      else {
        const board = this.boards.get(w as Word);
        const offered = choices ?? board?.options.length ?? 0;
        if (this.pack?.sentences.length) this.pack.sentence(w.es,correct,this.assisted,offered);
        else record(w.id, correct, this.assisted || reviewed, offered, board?.mode === "w2p" && offered >= 2 && !["parejas","deletrea","adivina","ahorcado","crucigrama","frases"].includes(this.def.id), board?.mode === "p2w");
      }
      onAnswer(w.id, correct, { game: this.def.id, recallGap: this.pack?.recallGap(w.id), practice: practice || (!correct && reviewed), assisted: this.assisted || (!!reviewed && !cleanReview), exam: !!this.def.exam, meet });   // engagement layer: ladder, drops, miles, league
      if (correct) this.returns.delete(w.id);
      if (!meet) {
        const pr = this.practiced.get(w.es) ?? { id: w.id, es: w.es, en: w.en, emoji: w.emoji, right: 0, wrong: 0 };
        if (correct) pr.right++;
        else pr.wrong++;
        this.practiced.set(w.es, pr);
      }
    }
    this.noisy = this.t;
    if (!correct) sfx("crash");
    if (correct) {
      this.correct++;
      this.progress++;
      this.combo++;
      this.score += 10 + Math.min(this.combo, 10) * 2;
      if (!this.def.exam) this.fx.burst(x, y, "#ffd93d", 18, !!mounting(this.def.id));
      // Early on the written word appears only now, after the child has matched the sound to the picture.
      const reveal = w && !this.def.exam && (meet || this.curStage <= 1) ? w.es : null;
      if (!this.def.exam) this.fx.popup(x, y - 20, this.combo >= 3 ? `¡x${this.combo}!` : reveal ?? "¡Bien!", "#ffffff");
      if (!rightSound(this.combo)) sfx("good");
      if (!this.scene.replay && this.curMode === "e2w" && w) this.say(w.es);
      // A single lit board can ask for several answers. The next round
      // clears both flags together when it removes the visual cue.
      this.assisted = this.hintOn;
      if (this.progress >= this.goal && !this.manualEnd) this.finishIn(0.9, true);
    } else {
      this.wrong++;
      this.combo = 0;
      if (soft) { if (!this.def.exam) this.fx.popup(x, y - 20, "Casi…", "#ffd1a1"); sfx("bad"); } else this.loseLife(x, y);
      if (w && !this.def.exam) {
        this.returns.set(w.id, this.correct + this.wrong + 2);
        this.correction = { word: w, age: 0, shown: false };
        if (w.emoji) warmPics([w.emoji]);
      }
    }
    if (this.def.action && !this.over && this.progress < this.goal) {
      this.displayed = "";
      this.hooks.prompt(null);
      // Delay the next deal, never the level. There is no hidden question,
      // second world, clock rewind or input handoff when the break ends.
      // Long rounds with repeated corrections still get the full 15s minimum.
      const gap = mounting(this.def.id) ? boardBreak(this.def.id) : this.wrong >= 3 ? 15 : 16;
      this.nextCall = this.t + gap;
    }
    this.pushHud();
  }
  private get bonusActive(): boolean {
    return this.nextCall > 0 && this.t < this.nextCall + .65;
  }
  arcadePoints(value: number): void {
    // Physical rewards across the boundary belong to the bonus, even if
    // the next question is being dealt on this frame.
    if (!this.bonusActive) this.score += value;
    else if (value >= 10) this.extraCoins++;
  }
  hurt(x: number, y: number): void {
    if (this.over || this.correcting) return;
    if (this.bonusActive) {
      // Allow the pilot to exit the last dodge before hazards rearm.
      // The bonus stretch can cost treasure, never a heart or Spanish credit.
      this.extraCoins = Math.max(0, this.extraCoins - 1);
      this.fx.burst(x, y, "#ff6748", 25);
      this.sfx("ouch");
      return;
    }
    this.combo = 0;
    this.noisy = this.t;
    // The same law as on the 40 roads: while a game is still new (levels 1 to 3) a stumble never takes the last heart,
    // only a wrong word can end it. It costs treasure and the streak, and he can feel and hear it.
    if (this.level <= 3 && this.lives === 1 && this.shield <= 0 && !this.def.exam) {
      this.extraCoins = Math.max(0, this.extraCoins - 1);
      this.fx.burst(x, y, "#ff6748", 16);
      sfx("ouch");
    } else this.loseLife(x, y, "ouch");
    this.pushHud();
  }
  // A scene may keep several formations alive. A later draw, hint or
  // prefetch must not change the evidence for a still-flying target.
  private boards = new WeakMap<Word, Round>();
  private freeMiss = true;
  private loseLife(x: number, y: number, heard: GameSound = "bad"): void {
    if (this.shield <= 0) sfx(heard); // the shield rings by itself: Guards.tsx
    if (this.shield > 0) {
      this.shield--;
      this.fx.burst(x, y, "#8fd8ff", 18); // the shield itself leaps out: Guards.tsx
      return;
    }
    this.lives--;
    this.fx.burst(x, y, "#ff6b6b", 10);
    this.fx.popup(x, y - 20, "💔", "#ff6b6b");
    if (this.lives <= 0) {
      if (this.revive > 0) {
        this.revive--;
        this.lives = 1;
        this.fx.burst(x, y, "#ffe27a", 26);
      } else this.finishIn(0.9, false);
    }
  }
  useHint(): boolean {
    if (this.hintsLeft <= 0 || this.over || this.hintOn || this.correcting || this.cruising) return false;
    this.hintsLeft--;
    this.hintOn = true;
    this.assisted = true;
    this.scene.hint?.();
    this.pushHud();
    return true;
  }
  // A late recall is still a real decision. Never farm positive memory,
  // loot or streaks by cycling the same eight targets.
  reviewHits = 0;
  reviewMisses = 0;
  reviewAnswer(r: Round, correct: boolean) {
    const w = r.target;
    if (this.over || this.correcting || !this.manualEnd || this.progress < this.goal ||
      !this.pack?.targets.some(t => t.id === w.id) || r.options.length < 2) return;
    const pr = this.practiced.get(w.es) ?? {id:w.id, es:w.es, en:w.en, emoji:w.emoji, right:0, wrong:0};
    if (correct) {
      pr.right++; this.reviewHits++; sfx("good");
    } else {
      pr.wrong++; this.wrong++; this.reviewMisses++; this.combo=0;
      this.pack.missed.add(w.es);
      record(w.id,false,false,r.options.length,r.mode==="w2p",r.mode==="p2w");
      onAnswer(w.id,false,{game:this.def.id,practice:true});
      this.loseLife(360,482);
    }
    this.practiced.set(w.es,pr);
    this.pushHud();
  }
  // Save the lesson state, never the engine/canvas or callbacks. A correction
  // resumes from its beginning. Failed sections refill lives without erasing errors.
  flightState() {
    return {progress:this.progress,correct:this.correct,wrong:this.wrong,score:this.score,
      reviewHits:this.reviewHits, reviewMisses:this.reviewMisses,combo:this.combo,
      lives:this.lives,shield:this.shield,revive:this.revive,freeMiss:this.freeMiss,
      recent:this.recent, cur:this.cur,curMode:this.curMode,curStage:this.curStage,
      assisted:this.assisted,practiced:[...this.practiced],returns:[...this.returns],
      correction:this.correction?.word,playLeft:this.playLeft};
  }
  restoreFlight(a: ReturnType<Session["flightState"]>, retry:boolean) {
    this.progress=a.progress; this.correct=a.correct; this.wrong=a.wrong;
    this.score=a.score; this.reviewHits=a.reviewHits; this.reviewMisses=a.reviewMisses;
    this.combo=retry?0:a.combo;
    if(!retry){this.lives=a.lives; this.shield=a.shield; this.revive=a.revive}
    this.freeMiss=a.freeMiss; this.recent=a.recent; this.cur=a.cur; this.curMode=a.curMode;
    this.curStage=a.curStage; this.assisted=a.assisted;
    for(const [k,p] of a.practiced)this.practiced.set(k,p);
    for(const [k,d] of a.returns)this.returns.set(k,d);
    if(a.correction&&!retry)this.correction={word:a.correction,age:0,shown:false};
    this.nextCall=this.t+a.playLeft;
    this.pushHud();
  }
  // If the page goes away in the half-second result animation, pay the
  // already-decided outcome exactly once. Never infer a win on exit.
  flushFlight(): void {
    if(this.manualEnd && this.over && !this.done) { this.endAt=this.t; this.tick(0); }
  }
  /** Restore the counters without replaying rewards, mistakes or word credit. */
  resumeExam(answers: readonly boolean[]) {
    if (!this.def.exam || this.correct || this.wrong) return;
    for (const ok of answers) {
      if (ok) {
        this.correct++; this.progress++; this.combo++;
        this.score += 10 + Math.min(this.combo, 10) * 2;
      } else { this.wrong++; this.combo = 0; }
    }
  }
  hud(): Hud {
    return { lives: Math.max(0, this.lives), maxLives: this.maxLives, progress: this.progress, goal: this.goal, score: this.score, hints: this.hintsLeft, combo: this.combo, shield: this.shield, revive: this.revive };
  }
  pushHud(): void {
    this.hooks.hud(this.hud());
  }
  finish(win: boolean): void {
    this.finishIn(0.5, win);
  }
  private finishIn(sec: number, win: boolean): void {
    if (this.over) return;
    this.over = true;
    if (!this.def.exam && this.progress < this.goal) win = false;
    this.endWin = win;
    this.endAt = this.t + sec;
    if (win) {
      sfx("win");
      this.fx.confetti(DW);
    } else sfx("lose", { delay: 0.25 });
  }
  // Never infer a victory from score alone. Some scenes still require a
  // boss or a complete board. Use the same once-only settlement as tick.
  flushWin(): void {
    if (this.done) return;
    if (!this.over && this.celebrating && this.progress >= this.goal) this.finishIn(0, true);
    if (this.over && this.endWin) {
      this.endAt = this.t;
      this.tick(0);
    }
  }
  /** Games with their own end rule (e.g. timer) call this. */
  end(win: boolean): void {
    if (!this.over) this.finishIn(0.6, win);
  }
  tick(dt: number): void {
    this.t += dt;
    if (this.over && !this.done && this.t >= this.endAt) {
      this.done = true;
      const right = this.correct + this.reviewHits;
      const acc = right + this.wrong ? right / (right + this.wrong) : 0;
      const stars = !this.endWin ? 0 : acc >= 0.9 ? 3 : acc >= 0.7 ? 2 : 1;
      const base = this.endWin ? 6 + stars * 3 : Math.min(4, this.correct);
      this.hooks.finish({
        goal: this.goal, progress: this.progress, win: this.endWin, correct: this.correct, wrong: this.wrong, score: this.score, stars,
        coins: Math.round(base * this.coinBonus) + Math.min(40, this.extraCoins), practiced: [...this.practiced.values()],
      });
    }
  }
}

export type { Look };
