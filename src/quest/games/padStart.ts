import type { Dir, GameCtx, Scene, Session } from "../engine";
import { screen } from "./screen";
import { mountPower, recharge } from "./surge";
import { ring, slab, type G } from "./field";

type Pilot = "carriles" | "invasores" | "simon" | "zona";
const arrows = { left: "←", right: "→", up: "↑", down: "↓" };

export function controls(c: GameCtx, id: string, actions?: readonly [string, string?]) {
  const engine = (c as Session).engine;
  const root = document.createElement("div");
  root.id = "arcade-controls";
  root.dataset.game = id;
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
    #arcade-controls button {position:absolute;pointer-events:auto;touch-action:none;user-select:none;
      width:clamp(56px,15vw,74px);height:clamp(56px,15vw,74px);border-radius:38%;
      color:white;background:#223953ab;border:2px solid #b6eaff94;font:bold 30px system-ui;
      box-shadow:inset 0 -5px 0 #00122455; -webkit-tap-highlight-color:transparent}
    #arcade-controls button[data-held]{background:#18b69cde;transform:scale(.91);border-color:white}
    #arcade-controls button[data-ready]{background:#ffc93c;color:#14213d;border-color:#fff;animation:arcade-ready .7s infinite alternate}
    @keyframes arcade-ready{to{transform:scale(1.12)}}
    body:has(#arcade-controls) #pal-power{top:auto;right:50%;transform:translateX(50%);bottom:max(10px,env(safe-area-inset-bottom));min-width:56px;height:56px;font-size:24px;animation:none}
    body:has(#arcade-controls[data-game=simon]) #pal-power{right:max(10px,env(safe-area-inset-right));transform:none}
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
  function add(d: Input, side: "left" | "right", offset: boolean, high = false) {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.dir = d;
    b.textContent =
      d === "act"
        ? action[id]
        : id === "piramide"
          ? { left: "↖", right: "↘", up: "↗", down: "↙" }[d]
          : (id === "invasores" || id === "zona") && d === "up"
            ? "◎"
            : arrows[d];
    if (d !== "act" && actions && side === "right") b.textContent = actions[d === "up" ? 0 : 1] ?? arrows[d];
    b.style[side] =
      "calc(max(10px, env(safe-area-inset-" + side + ")) + " + (offset ? "clamp(56px,15vw,74px) + 6px" : "0px") + ")";
    b.style.bottom =
      "calc(max(10px, env(safe-area-inset-bottom)) + " + (high ? "clamp(56px,15vw,74px) + 6px" : "0px") + ")";
    const trigger = () => (d === "act" ? engine.scene?.act?.() : engine.scene?.dir?.(d));
    b.onpointerdown = (e) => {
      e.preventDefault();
      b.setPointerCapture(e.pointerId);
      pressed.set(e.pointerId, d);
      b.dataset.held = "";
      if (d !== "act") engine.dpadHeld.add(d);
      trigger();
      if (continuous && d !== "act") {
        taps[d] = c.t + 0.115;
        delete taps[({ up: "down", down: "up", left: "right", right: "left" } as const)[d]];
      }
    };
    b.onpointerup = b.onpointercancel = b.onlostpointercapture = (e) => release(e.pointerId);
    b.onclick = (e) => {
      if (!e.detail && !("pointerType" in e && e.pointerType)) trigger();
    };
    buttons.set(d, b);
    root.append(b);
  }
  if (id !== "simon") {
    add("left", "left", false);
    add("right", "left", true);
    const stack = id === "carriles" || !!actions?.[1];
    // Honda keeps its towers clear: both buttons sit side by side.
    const row = id === "honda";
    add("up", "right", row, stack && !row);
    if (action[id]) add("act", "right", true, true);
    if (stack) add("down", "right", false);
  }
  document.body.append(root);
  window.addEventListener("blur", clear);
  return () => {
    clear();
    if (continuous) c.held = held;
    root.remove();
    window.removeEventListener("blur", clear);
  };
}

type Preview = (g: G, i: number, x: number, y: number) => void;

function demo(g: G, id: Pilot, elapsed: number, preview?: Preview) {
  const t = (elapsed % 3.6) / 3.6;
  slab(g, 62, 295, 596, 412, "#09162bf5", 48);
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.font = "bold 52px system-ui";
  g.fillStyle = "#f9dd83";
  g.fillText(
    id === "simon" ? "🔊   ①  ②" : id === "zona" ? "🔊   ↔   ◎" : id === "invasores" ? "🔊   ↓   ⚡" : "↑     ↓     ↔",
    360,
    363,
  );
  if (id === "simon") {
    for (let i = 0; i < 4; i++) {
      const x = 159 + i * 134;
      preview?.(g, i, x, 492);
    }
    const current = t < 0.5 ? 1 : 3;
    ring(g, 159 + current * 134, 492, 58, "#72eed7");
    g.fillStyle = "#fff";
    g.fillText("👆", t < 0.5 ? 293 : 561, 572);
  } else {
    const ship = id === "invasores" || id === "zona";
    const x = 180 + Math.min(1, t * 1.8) * 350;
    if (ship) {
      for (const u of [180, 355, 530]) slab(g, u - 62, 432, 124, 34, "#50e8cb");
      ring(g, 530, 539, 65, "#ffe081", Math.max(0, t - 0.5) * 2);
      g.fillText("↓", 530, 407);
    } else {
      slab(g, 191, 548, 78, 36, "#e67a53");
      slab(g, 357, 437, 101, 78, "#38bc95");
    }
    g.fillText(
      ship ? "🚀" : "🏃",
      x,
      ship ? 539 : 535 - 85 * Math.max(0, Math.sin(t * 11)) + (x > 350 && x < 465 ? 30 : 0),
    );
  }
  g.fillStyle = "#72eed7";
  g.fillText("▶", 360, 650);
}

export function padStart(c: GameCtx, id: Pilot, scene: Scene & { preview?: Preview }): Scene {
  const { update, draw, down, act, dir, destroy, solve } = scene;
  const remove = controls(c, id);
  const unmount = mountPower(c, id, () => c.fx.confetti(c.W), true);
  const answer = c.answer;
  c.answer = function (...args) {
    answer.apply(c, args);
    if (args[0]) recharge(c);
  };
  const controller = Array.from(navigator.getGamepads?.() ?? []).some((p) => p?.connected);
  let elapsed = 0,
    ready = true;
  const panel = document.querySelector<HTMLElement>("#arcade-controls");
  if (panel) panel.dataset.demo = "";
  const start = () => {
    if (panel) delete panel.dataset.demo;
    ready = false;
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
    update(dt * 0.8);
  };
  scene.draw = (g) => {
    g.save();
    if (id !== "simon") {
      g.fillStyle = "#0b1128";
      g.fillRect(0, 0, 720, 1000);
      const reserve = id === "carriles" ? 156 : 88;
      const ratio = Math.min(1, Math.max(0.48, (0.84 - reserve / innerHeight) / (id === "carriles" ? 0.67 : 0.8)));
      g.translate(0, 160 * (1 - ratio));
      g.scale(1, ratio);
    }
    draw(g);
    g.restore();
    if (ready) demo(g, id, elapsed, scene.preview);
  };
  scene.destroy = () => {
    remove();
    unmount();
    c.answer = answer;
    destroy?.();
  };
  return screen(scene);
}
