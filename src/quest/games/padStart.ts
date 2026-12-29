import { emoText } from "../emo";
import type { Dir, GameCtx, Scene, Session } from "../engine";
import { pace, playHelp } from "./playHelp";
import { screen } from "./screen";
import { stage } from "../stage";
import { mountPower, recharge } from "./surge";
import { ring, runner, slab, type G } from "./field";
import { art, fill } from "./paint";
import { flying, POSES, running } from "../hero";

type Pilot = "carriles" | "invasores" | "simon" | "zona";
/** A thick arrow that never depends on the phone's font (the same one the paths use). */
const arrow = (turn: number) =>
  `<svg viewBox="0 0 48 48" style="transform:rotate(${turn}deg)"><path d="M24 6 42 26H31v16H17V26H6z" fill="currentColor" stroke="currentColor" stroke-width="4" stroke-linejoin="round"/></svg>`;

const signs: Record<string, number | undefined> = { "↑": 0, "↓": 180, "↗": 45, "↙": -135, "⤒": 0, "↥": 0 };

export function controls(c: GameCtx, id: string, actions?: readonly [string, string?]) {
  const engine = (c as Session).engine;
  const root = document.createElement("div");
  root.id = "arcade-controls";
  root.dataset.game = id;
  // A stacked action key covers the third feed rail or missile station
  // on short portrait phones. Keep both actions in the bottom row.
  if (["bloques", "columnas", "gemas", "pildoras", "misiles"].includes(id)) root.dataset.rails = "";
  const action: Record<string, string> = {
    bombas: "✦",
    piramide: "◆",
    hamburguesa: "✦",
    excava: "◎",
    arcoiris: "🌈",
    pompas: "◉",
    nieve: "❄",
    selva: "◎",
    barriles: "✋",
  };
  type Input = Dir | "act";
  // A quick touch can begin and end between animation frames. Keep a
  // short movement pulse for continuous axes without repeating menu steps.
  const taps: Partial<Record<Dir, number>> = {};
  const held = c.held;
  const continuous = ["barriles", "tuberias", "comando", "aventura", "justa", "neon", "defensor"].includes(id);
  if (continuous) c.held = (d) => held.call(c, d) || (taps[d] ?? 0) > c.t;
  const pressed = new Map<number, Input>();
  const buttons = new Map<Input, HTMLButtonElement>();
  const style = document.createElement("style");
  style.textContent = `
    body[data-screen]:not([data-screen=play]) #arcade-controls{display:none}
    #arcade-controls {position:fixed;inset:0;pointer-events:none;z-index:1106}
    body:has(#arcade-controls){--pad:clamp(72px,20.5vw,96px);--low:max(10px,env(safe-area-inset-bottom))}
    @media(orientation:landscape){body:has(#arcade-controls){--pad:clamp(72px,27vh,96px)}}
    #arcade-controls button {position:absolute;pointer-events:auto;touch-action:none;user-select:none;-webkit-user-select:none;display:grid;place-items:center;
      width:var(--pad);height:var(--pad);border-radius:30px;
      color:white;background:#0b1747a8;border:2px solid #cff6ffb3;font:900 36px/1 system-ui;
      box-shadow:0 0 18px #50dcff59; -webkit-tap-highlight-color:transparent}
    #arcade-controls button svg{width:52%;height:52%}
    #arcade-controls button[data-kind=left]{border-radius:30px 0 0 30px;border-right-width:1px}
    #arcade-controls button[data-kind=right]{border-radius:0 30px 30px 0;border-left-width:1px}
    #arcade-controls button[data-kind=act]{background:#f5ab00e0;border-color:#fff3c4}
    #arcade-controls button[data-kind=jump]{background:#10c98ae0;border-color:#d8fff0;color:#06281c}
    #arcade-controls button[data-held]{background:#18b69cde;transform:scale(.91);border-color:white}
    #arcade-controls button[data-ready]{background:#ffc93c;color:#14213d;border-color:#fff;animation:arcade-ready .7s infinite alternate}
    @keyframes arcade-ready{to{transform:scale(1.12)}}
    body:has(#arcade-controls) #pal-power{top:auto;right:calc((100vw - 3*var(--pad) - 80px)/2 + var(--pad) + 10px);bottom:calc(var(--low) + (var(--pad) - 60px)/2);min-width:60px;height:60px;font-size:28px;animation:none}
    @media(orientation:landscape){body:has(#arcade-controls) #pal-power{right:auto;left:calc(10px + var(--pad)/2 + var(--pad)/2 - 30px);bottom:calc(var(--low) + var(--pad) + 12px)}}
    @media(orientation:portrait){
      /* Four keys share the bottom row with the 60px power key. Keep their full height. */
      body:has(#arcade-controls[data-rails]){--pad:clamp(44px,25vw - 28px,96px);--rail-height:clamp(72px,20.5vw,96px)}
      #arcade-controls[data-rails] button{height:var(--rail-height)}
      #arcade-controls[data-rails] [data-dir=up]{right:calc(max(10px,env(safe-area-inset-right)) + var(--pad) + 8px)!important;bottom:var(--low)!important}
      body:has(#arcade-controls[data-rails]) #pal-power{right:calc(50vw - 30px);bottom:calc(var(--low) + (var(--rail-height) - 60px)/2)}
    }
    body:has(#arcade-controls[data-game=simon]) #pal-power{left:auto;right:max(10px,env(safe-area-inset-right));transform:none}
  `;
  root.append(style);
  function release(pointer: number) {
    const d = pressed.get(pointer);
    pressed.delete(pointer);
    if (!d || [...pressed.values()].includes(d)) return;
    if (d !== "act") engine.dpadHeld.delete(d);
    buttons.get(d)!.removeAttribute("data-held");
  }
  function clear() {
    for (const pointer of pressed.keys()) release(pointer);
    for (const d of Object.keys(taps) as Dir[]) delete taps[d];
  }
  function trigger(d: Input) {
    if (d === "act") engine.scene?.act?.();
    else engine.scene?.dir?.(d);
  }
  function press(pointer: number, d: Input) {
    pressed.set(pointer, d);
    buttons.get(d)!.dataset.held = "";
    if (d !== "act") engine.dpadHeld.add(d);
    trigger(d);
    if (continuous && d !== "act") {
      taps[d] = c.t + 0.115;
      delete taps[({ up: "down", down: "up", left: "right", right: "left" } as const)[d]];
    }
  }
  function add(d: Input, side: "left" | "right", offset: boolean, high = false) {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.dir = d;
    const own = d === "act" ? action[id] : actions && side === "right" ? actions[d === "up" ? 0 : 1] : (id === "invasores" || id === "zona") && d === "up" ? "◎" : undefined;
    // An own sign (fire, freeze, turn) is an amber action button, a jump is green; plain directions stay blue: the same code as in the paths.
    const turn = own === undefined ? (id === "piramide" ? { left: -45, right: 135, up: 45, down: -135 } : { left: -90, right: 90, up: 0, down: 180 })[d as Dir] : signs[own];
    const jump = own === "⤒" || own === "↥";
    b.dataset.kind = jump ? "jump" : own !== undefined && turn === undefined ? "act" : d === "left" || d === "right" ? d : "move";
    if (turn === undefined) emoText(b, own!);
    else b.innerHTML = arrow(turn);
    b.setAttribute("aria-label", { left: "Izquierda", right: "Derecha", up: jump ? "Salta" : turn === undefined ? "Acción" : "Arriba", down: "Abajo", act: "Acción" }[d]);
    b.style[side] = "calc(max(10px, env(safe-area-inset-" + side + ")) + " + (offset ? "var(--pad)" + (side === "right" ? " + 8px" : "") : "0px") + ")";
    b.style.bottom = "calc(var(--low) + " + (high ? "var(--pad) + 8px" : "0px") + ")";
    b.onpointerdown = (e) => {
      e.preventDefault();
      if (e.isTrusted) b.setPointerCapture(e.pointerId);
      press(e.pointerId, d);
    };
    // Keep capture on the original button. A thumb can reverse across the
    // seam without releasing its hold or retriggering the other thumb.
    b.onpointermove = (e) => {
      const current = pressed.get(e.pointerId);
      if (!current || current === "act") return;
      const other = ({ left: "right", right: "left", up: "down", down: "up" } as const)[current];
      if (current === "up" || current === "down") {
        // Two action keys (jump/fire, rotate/drop) aren't a movement axis.
        if (id !== "carriles" && (actions?.[0] !== "↑" || actions[1] !== "↓")) return;
      }
      const button = buttons.get(other);
      if (!button?.contains(document.elementFromPoint(e.clientX, e.clientY))) return;
      release(e.pointerId);
      press(e.pointerId, other);
    };
    b.onpointerup = b.onpointercancel = b.onlostpointercapture = (e) => release(e.pointerId);
    b.onclick = (e) => {
      if (!e.detail && !("pointerType" in e && e.pointerType)) trigger(d);
    };
    buttons.set(d, b);
    root.append(b);
  }
  if (id !== "simon") {
    add("left", "left", false);
    add("right", "left", true);
    const stack = id === "carriles" || !!actions?.[1];
    if (stack || action[id]) root.dataset.rows = "2";
    add("up", "right", false, stack);
    if (action[id]) add("act", "right", true, true);
    if (stack) add("down", "right", false);
  }
  document.body.append(root);
  const interrupts = ["blur", "palabra:pause", "resize"];
  for (const event of interrupts) window.addEventListener(event, clear);
  document.addEventListener("visibilitychange", clear);
  return () => {
    clear();
    if (continuous) c.held = held;
    root.remove();
    for (const event of interrupts) window.removeEventListener(event, clear);
    document.removeEventListener("visibilitychange", clear);
  };
}

type Preview = (g: G, i: number, x: number, y: number, row: readonly number[]) => void;
const drumRow = (spacing: number) => [-1.5, -0.5, 0.5, 1.5].map(i => 360 + i * spacing);
const shortRow = drumRow(134), wideRow = drumRow(228);

function demo(g: G, id: Pilot, elapsed: number, preview?: Preview) {
  const t = (elapsed % 3.6) / 3.6;
  // The demo uses an isotropic scale. On short phones the original four
  // columns left less than 40 CSS pixels per meaning, even with the sides empty.
  const drums = id === "simon" && stage.wide ? wideRow : shortRow;
  const width = drums[3] - drums[0] + (drums[1] - drums[0]) + 60;
  slab(g, 360 - width / 2, 295, width, 412, "#09162bf5", 48);
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.font = "bold 52px system-ui";
  g.fillStyle = "#f9dd83";
  g.fillText(
    id === "simon" ? "🔊   ①  ②" : id === "zona" ? "🔊   ↔   ◎" : id === "invasores" ? "🔊   ↔   ◎" : "",
    360,
    363,
  );
  if (id === "simon") {
    for (let i = 0; i < 4; i++) {
      preview?.(g, i, drums[i], 492, drums);
    }
    const current = t < 0.5 ? 1 : 3;
    ring(g, drums[current], 492, 58, "#72eed7");
    g.fillStyle = "#fff";
    g.fillText("👆", drums[current], 572);
  } else {
    const ship = id === "invasores" || id === "zona";
    const x = 180 + Math.min(1, t * 1.8) * 350;
    // The same painted things as in the game itself.
    if (ship) {
      const hit = t > 0.82;
      [180, 355, 530].forEach((u, i) => { if (!art(g, id === "zona" ? "hoverer" : `alien${i + 1}a`, u, 450, i === 2 && hit ? 104 : 84, { alpha: i === 2 && hit ? 0.35 : 1 })) slab(g, u - 62, 432, 124, 34, "#50e8cb"); });
      ring(g, 530, 450, 56, "#ffe081", Math.max(0, t - 0.4) * 2.4);
      if (t > 0.62 && !hit) slab(g, 526, 556 - ((t - 0.62) / 0.2) * 100, 8, 26, "#fff6a8", 4);
      if (!art(g, id === "zona" ? "jetblue" : "shiphero", x, 580, 92)) g.fillText("🚀", x, 580);
    } else {
      const X = 130 + t * 460, jump = Math.sin(Math.PI * Math.min(1, Math.max(0, (X - 175) / 150))), low = X > 375 && X < 520;
      if (!fill(g, "log", 205, 570, 92, 32)) slab(g, 205, 570, 92, 32, "#e67a53");
      if (!fill(g, "platwood", 392, 442, 116, 56)) slab(g, 392, 442, 116, 56, "#38bc95");
      runner(g, X, 604 - 84 * jump, 0, "demo", { size: 1.05, face: 1, pose: jump > 0.02 ? flying(X < 235 ? -300 : X < 265 ? 0 : 300) : low ? POSES.crouch : running(elapsed) });
      g.fillStyle = "#f9dd83"; g.fillText("↑", 251, 508); g.fillText("↓", 450, 415);
    }
  }
  g.fillStyle = "#72eed7";
  g.fillText("▶", 360, 650);
}

export function padStart(c: GameCtx, id: Pilot, scene: Scene & { preview?: Preview }): Scene {
  const { update, draw, down, act, dir, destroy, solve } = scene;
  const remove = controls(c, id);
  const unmount = mountPower(c, id, () => c.fx.confetti(c.W), true);
  const unhelp = playHelp(c);
  const answer = c.answer;
  c.answer = function (...args) {
    answer.apply(c, args);
    if (args[0]) recharge(c);
  };
  const controller = Array.from(navigator.getGamepads?.() ?? []).some((p) => p?.connected);
  let elapsed = 0,
    fading = 0,
    ready = true;
  const panel = document.querySelector<HTMLElement>("#arcade-controls");
  if (panel) panel.dataset.demo = "";
  const start = () => {
    if (panel) delete panel.dataset.demo;
    ready = false;
    // An explicit controller start should immediately hand over the controls.
    fading = controller ? 0 : 0.22;
  };
  scene.act = () => (ready ? start() : act?.());
  scene.dir = (d) => (ready ? start() : dir?.(d));
  scene.down = (p) => (ready ? start() : down?.(p));
  scene.solve = () => {
    if (!ready) return solve?.();
  };
  scene.update = (dt) => {
    if (ready) {
      elapsed += dt;
      if (!controller && elapsed >= 3.6) start();
      return;
    }
    if (fading > 0) {
      const used = Math.min(dt, fading);
      fading -= used;
      dt -= used;
      if (!dt) return;
    } // the example is gone before anything moves: it never lies on the first answers
    update(dt * pace());
  };
  scene.draw = (g) => {
    g.save();
    if (id !== "simon") {
      g.fillStyle = "#0b1128";
      g.fillRect(0, 0, 720, 1000);
      const reserve = id === "carriles" ? 156 : 88;
      const ratio = stage.wide ? 1 : Math.min(1, Math.max(0.48, (0.84 - reserve / innerHeight) / (id === "carriles" ? 0.67 : 0.8)));
      g.translate(0, 160 * (1 - ratio));
      g.scale(1, ratio);
    }
    draw(g);
    g.restore();
    if (ready || fading > 0) {
      g.save();
      g.globalAlpha = ready ? 1 : fading / 0.22;
      const m = g.getTransform();
      const fit = Math.min(m.a, m.d);
      g.translate(360, 500);
      g.scale(fit / m.a, fit / m.d);
      g.translate(-360, -500);
      demo(g, id, elapsed, scene.preview);
      g.restore();
    }
  };
  scene.destroy = () => {
    remove();
    unmount();
    unhelp?.();
    c.answer = answer;
    destroy?.();
  };
  return screen(scene, id);
}
