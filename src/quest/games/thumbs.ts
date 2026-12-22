import { onInterrupt } from "./interrupt";
import { mobile } from "./screen";
import type { GameCtx, Scene, Dir } from "../engine";

// This belongs to the scene. No synthetic keys, persistent preferences or global engine changes.
type Pad = { run?:boolean; x: number; y: number; wide: number; showGear?: (slot: string) => void; equip?: () => void };
const pads = new WeakMap<GameCtx, Pad>();
const neutral: Pad = { x: 0, y: 0, wide: 1 };
export const axes = (c: GameCtx) => pads.get(c) ?? neutral;
export function redirectEquip(c: GameCtx, equip: () => void) {
  const pad = pads.get(c);
  if (pad) pad.equip = equip;
}
const actions = {
  aventura: ["Jump","Use","Run"],
  barriles: ["Jump","Grab"],
  tuberias: ["Jump"],
  comando: ["Jump"],
  capsulas: ["Equip"],
  defensor: ["Pulso", "Salto"],
  modulo: ["Launch", "Swap", "Charge"],
  selva: ["Jump", "Duck", "Aim"],
  zona: ["Bomb"],
  justa: ["Flap", "Dive"],
  pompas: ["Jump", "Blow"],
  nieve: ["Jump", "Fire"],
  arcoiris: ["Jump", "Cast"],
  vuelo: [],
};
type Id = keyof typeof actions;
export function thumbs<S extends Scene>(c: GameCtx, id: Id, scene: S): S {
  if (!mobile()) return scene;
  const pad: Pad = { ...neutral };
  pads.set(c, pad);
  const analog = ["capsulas", "defensor", "modulo"].includes(id);
  const jump = ["selva", "nieve", "arcoiris", "pompas"].includes(id);
  // The landscape pad replaces the old five-key strip on platform stages.
  // Map gestures back through the same vertical scale as the world.
  const floorScale = () => (jump && pad.wide > 1 ? 1000 / 875 : 1);
  if (jump)
    for (const key of ["down", "move", "up"] as const) {
      const action = scene[key];
      if (action) scene[key] = (p) => action({ ...p, y: p.y / floorScale() });
    }
  const draw = scene.draw,
    destroy = scene.destroy;
  let cleanup: (() => void) | undefined;
  function mount(canvas: HTMLCanvasElement) {
    const frame = canvas.parentElement;
    if (!frame) return;
    const box = document.createElement("div"),
      style = document.createElement("style");
    box.id = "pal-thumbs";
    if (id === "comando") box.classList.add("clear-aim");
    if (id === "selva") box.classList.add("canopy-pad");
    if (id === "zona") box.classList.add("review-pad");
    if(["aventura","barriles","tuberias","comando"].includes(id))box.classList.add("review-pad");
    const stick = document.createElement("div"),
      knob = document.createElement("i");
    stick.id = "pal-stick";
    stick.setAttribute("aria-label", "Joystick");
    stick.append(knob);
    const buttons = document.createElement("div");
    if (actions[id].length) box.append(stick, buttons);
    style.textContent = `
 #pal-thumbs[hidden],#pal-thumbs.apolion button:not(:first-child){display:none!important}
 #pal-thumbs{position:fixed;inset:0;z-index:1100;pointer-events:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
 #pal-stick,#pal-thumbs button{touch-action:none;pointer-events:auto;-webkit-tap-highlight-color:transparent;box-sizing:border-box;box-shadow:0 4px 14px #04081e66,inset 0 0 0 3px #ffffff12}
 #pal-stick{position:absolute;left:max(12px,env(safe-area-inset-left));bottom:calc(17% + env(safe-area-inset-bottom));width:92px;aspect-ratio:1;border-radius:50%;border:2px solid #99ecff91;background:radial-gradient(circle,#23334955 47%,#85edff77 49%,#06133399 51%);display:grid;place-items:center}
 #pal-stick i{display:block;border-radius:50%;width:42%;aspect-ratio:1;background:radial-gradient(circle at 36% 20%,#eaffff,#50dacc 52%,#15899f);box-shadow:0 4px 8px #0006;pointer-events:none}
 #pal-thumbs>div+div{position:absolute;right:max(12px,env(safe-area-inset-right));bottom:calc(17% + env(safe-area-inset-bottom));display:flex;flex-direction:column-reverse;align-items:center;gap:9px}
 #pal-thumbs button{font:800 14px/1 system-ui;color:#d5fcff;background:#15344cde;border:1px solid #59e5d5;border-radius:32px;padding:0 10px;min-width:78px;min-height:46px}
 #pal-thumbs button:first-child{background:#ffcd67;color:#142036;border-color:#fff1bd;min-height:56px}
 #pal-thumbs button.waiting{color:#b9d9e5;background:#163249c9;border-color:#6d98a8}
 #pal-thumbs button[data-slot]::after{content:attr(data-slot);display:block;font-size:12px;font-weight:700;line-height:1.3}
 #pal-thumbs button:active,#pal-thumbs button.pressed{transform:scale(.93);filter:brightness(1.2)}
 #pal-thumbs.wide #pal-stick{width:var(--pad);bottom:max(18px,env(safe-area-inset-bottom));left:var(--edge)}
 #pal-thumbs.wide>div+div{bottom:max(18px,env(safe-area-inset-bottom));right:var(--edge);width:var(--pad)}
 #pal-thumbs.wide button{width:min(100%,102px)}
 #pal-stick{opacity:.42;box-shadow:0 1px 3px #0006;background:radial-gradient(circle,#15254033 45%,#b5fff699 47%,#18345364 50%);border-color:#edffff}
 #pal-stick:active{opacity:.78}
 #pal-thumbs button,#pal-thumbs button.waiting{background:#0b1b3294;color:#fff;text-shadow:0 1px 3px #071627;border:1px solid #cefff7a8;box-shadow:0 2px 5px #02163151;opacity:.76}
 #pal-thumbs button:first-child:not(.waiting){background:#73532080;border:2px solid #ffda85;color:white}
 #pal-thumbs button.waiting{opacity:.59}
 #pal-thumbs.wide #pal-stick,#pal-thumbs.wide>div+div{bottom:max(12.3%,env(safe-area-inset-bottom))}
 #pal-thumbs.wide.platform #pal-stick,#pal-thumbs.wide.platform>div+div{bottom:max(10px,env(safe-area-inset-bottom))}
 #pal-thumbs.wide button{width:min(100%,90px);min-height:43px}
 #pal-thumbs.wide button:first-child{min-height:50px}
 #pal-thumbs.wide.clear-aim>div+div{right:auto;left:calc(var(--edge) + var(--pad) + 14px)}
 #pal-thumbs.review-pad #pal-stick,#pal-thumbs.review-pad>div+div{bottom:max(10px,env(safe-area-inset-bottom))}
 #pal-thumbs.canopy-pad:not(.wide) #pal-stick,#pal-thumbs.canopy-pad:not(.wide)>div+div{bottom:max(10px,env(safe-area-inset-bottom))}
 #pal-thumbs.canopy-pad:not(.wide)>div+div{flex-direction:row-reverse;gap:6px}
 #pal-thumbs.canopy-pad:not(.wide) button{min-width:61px;min-height:48px;padding:0 7px}
  `;
    document.head.append(style);
    document.body.append(box);
    let finger = -1,
      vertical = 0,
      charge = -1;
    let jumpFinger = -1, runFinger = -1, useFinger = -1;
    const held = new Set<Dir>();
    // Local held directions keep diagonal steering independent of the keyboard.
    const original = c.held;
    c.held = function (d) {
      return (d==="down" && useFinger>=0) || (d==="up" && jumpFinger>=0) || held.has(d) || original.call(c, d);
    };
    function reset() {
      jumpFinger=runFinger=useFinger=-1;
      pad.run=false;
      finger = -1;
      vertical = 0;
      pad.x = pad.y = 0;
      held.clear();
      knob.style.transform = "";
      if (charge >= 0) scene.up?.({ x: 610, y: 925 });
      charge = -1;
      for (const b of Array.from(buttons.children)) b.classList.remove("pressed");
    }
    function layout() {
      reset();
      const w = window.innerWidth,
        h = window.innerHeight;
      const wide = w > h && w >= 480 && h <= 720;
      box.classList.toggle("wide", wide);
      box.classList.toggle("platform", jump);

      const size = Math.max(84, Math.min(120, h * 0.29, w * 0.15)),
        edge = Math.max(14, Math.min(32, w * 0.035));
      const expand = wide ? Math.max(1, w / (h * 0.72)) : 1;
      box.style.setProperty("--edge", "max(" + edge + "px,env(safe-area-inset-left),env(safe-area-inset-right))");
      box.style.setProperty("--pad", size + "px");

      pad.wide = expand;
      if (!wide && !["aventura","barriles","tuberias","comando","capsulas","defensor","modulo","selva","zona","justa"].includes(id)) box.style.display = "none";
      else box.style.display = "";
    }
    function steer(e: PointerEvent) {
      if (e.pointerId !== finger) return;
      const b = stick.getBoundingClientRect(),
        r = b.width * 0.31;
      const x = (e.clientX - b.left - b.width / 2) / r,
        y = (e.clientY - b.top - b.height / 2) / r;
      // Keep deliberate diagonals but reject small sideways thumb drift.
      const u = Math.abs(x) < Math.abs(y) * 0.145 ? 0 : x,
        v = Math.abs(y) < Math.abs(x) * 0.145 ? 0 : y,
        len = Math.hypot(u, v),
        travel = Math.min(1, Math.max(0, (len - 0.075) / 0.925)),
        gain = (travel * (analog ? 0.64 + 0.36 * travel : 1)) / Math.max(0.001, len);
      pad.x = u * gain;
      pad.y = v * gain;
      knob.style.transform = "translate(" + pad.x * r + "px," + pad.y * r + "px)";
      if (!analog) {
        held.clear();
        if (Math.abs(pad.x) > 0.26) held.add(pad.x < 0 ? "left" : "right");
        const v = Math.abs(pad.y) > 0.6 ? Math.sign(pad.y) : 0;
        if (v) {
          const d = v < 0 ? "up" : "down";
          held.add(d);
          if (v !== vertical) scene.dir?.(d);
        }
        vertical = v;
      }
    }
    stick.onpointerdown = (e) => {
      if (finger !== -1) return;
      e.preventDefault();
      finger = e.pointerId;
      stick.setPointerCapture(finger);
      steer(e);
    };
    stick.onpointermove = steer;
    stick.onlostpointercapture =
      stick.onpointercancel =
      stick.onpointerup =
        (e) => {
          if (finger === e.pointerId) {
            finger = -1;
            vertical = 0;
            pad.x = pad.y = 0;
            held.clear();
            knob.style.transform = "";
          }
        };
    for (const [i, title] of actions[id].entries()) {
      const btn = document.createElement("button");
      btn.textContent = title;
      buttons.append(btn);
      if (id === "capsulas")
        pad.showGear = (slot) => {
          if (btn.dataset.slot === slot) return;
          btn.classList.toggle("waiting", !slot);
          btn.dataset.slot = slot;
          btn.setAttribute("aria-label", slot ? "Equip " + slot : "Equip • collect a capsule");
        };
      btn.onpointerdown = (e) => {
        if (c.over) return;
        e.preventDefault();
        btn.setPointerCapture(e.pointerId);
        btn.classList.add("pressed");
        if(id==="aventura"){
          if(i===2){runFinger=e.pointerId;pad.run=true;return}
          if(i===1){useFinger=e.pointerId;scene.dir?.("down");return}
          jumpFinger=e.pointerId;
        }
        if (id === "justa" && i === 0) jumpFinger = e.pointerId;
        if (id === "selva" && i === 1) {
          useFinger = e.pointerId;
          scene.dir?.("down");
          return;
        }
        if (id === "aventura" || id === "comando" || id === "tuberias") scene.dir?.("up");
        else if (id === "barriles" && i) scene.down?.({x:360,y:955});
        else if (jump && i === 0) scene.dir?.("up");
        else if (id === "justa" && i) scene.dir?.("down");
        else if (id === "defensor" && i) scene.down?.({ x: 105, y: 930 });
        else if (id === "capsulas" && pad.equip) pad.equip();
        else if (id === "modulo" && i) {
          if (i === 2) charge = e.pointerId;
          scene.down?.({ x: i === 1 ? 360 : 610, y: 925 });
        } else scene.act?.();
      };
      btn.onlostpointercapture =
        btn.onpointercancel =
        btn.onpointerup =
          (e) => {
            btn.classList.remove("pressed");
            if(jumpFinger===e.pointerId)jumpFinger=-1;
            if(runFinger===e.pointerId){pad.run=false;runFinger=-1}
            if(useFinger===e.pointerId)useFinger=-1;
            if (charge === e.pointerId) {
              scene.up?.({ x: 610, y: 925 });
              charge = -1;
            }
          };
    }
    layout();
    window.addEventListener("resize", layout);
    const detach = onInterrupt(reset);
    return () => {
      window.removeEventListener("resize", layout);
      detach();
      c.held = original;

      style.remove();
      box.remove();
      pads.delete(c);
    };
  }
  scene.draw = (g) => {
    if (!cleanup && !c.over) cleanup = mount(g.canvas);
    if (c.over && cleanup) {
      cleanup();
      cleanup = undefined;
    }
    if (jump && pad.wide > 1) g.scale(1, floorScale());
    draw(g);
  };
  scene.destroy = () => {
    cleanup?.();
    cleanup = undefined;
    destroy?.();
  };
  return scene;
}
