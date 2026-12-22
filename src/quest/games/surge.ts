import type { GameCtx } from "../engine";
import type { LessonId } from "./lessons";
export const specials: Record<LessonId, [string, string]> = {
  aventura: ["Safe passage", "Block contact damage for six seconds."],
  carrera: ["Clear road", "Sweep away traffic and start a speed boost."],
  deletrea: ["Cold lock", "Hold the boulder back and speed up your jumps."],
  frases: ["Relay", "Restore the signal and pause decay."],
  parejas: ["Panorama", "Reveal the remaining cards briefly."],
  conecta: ["Stabilizer", "Show every route and delay nightfall."],
  bandejas: ["Brake", "Freeze all three belts and patience for nine seconds."],
  bloques: ["Excavator", "Cut away the bottom row."],
  columnas: ["Shaft", "Clear the tallest column."],
  pildoras: ["Remedy", "Remove a germ and settle loose halves."],
  gemas: ["Prism", "Shatter the most common color."],
  burbujas: ["Undertow", "Clear the lowest occupied row."],
  barriles: ["Drum break", "Clear rolling drums and shield your climb."],
  tuberias: ["Shockwave", "Stun every shell on the floor."],
  comando: ["Force field", "Block contact damage for six seconds."],
  capsulas: ["Wing burst", "Clear incoming fire and call two escort pods for eight seconds."],
  escalada: ["Air dash", "Phase through hazards and recharge the air pulse."],
  campanas: ["Star guard", "Restore armor and wing guns."],
  excava: ["Turbo drill", "Get a fast drill, a helmet and three extra pumps."],
  selva: ["Coolant", "Vent all heat, recharge rapid fire and get a protective coat."],
  aviones: ["Flying squad", "Clear incoming fire and summon both wing planes."],
  honda: ["Calm skies", "Stop the wind and add two shots."],
  simon: ["Second chance", "Bank a shield and get extra time during your turn."],
  rayo: ["Flare", "Sweep enemy fire and hit vulnerable enemies."],
  comecocos: ["Ghost chase", "Turn the tables on pursuers for eight seconds."],
  adivina: ["Supply cache", "Bank three tokens for clue purchases."],
  crucigrama: ["Ink refill", "Refill ink and bank enough credit for the next hint."],
  zona: ["Jammer", "Restore shields and disrupt the next attack."],
  empuja: ["Star margin", "Add five moves to the star target for this room."],
  calle: ["Time bank", "Add eight seconds to this crossing or the next one between trips."],
  nieve: ["Blizzard", "Recharge double freeze and shield yourself."],
  laberinto: ["Ghost walk", "Clear the alarm and walk through guards under a shield."],
  vuelo: ["Wind tunnel", "Open the current and next gates wider and charge a shield."],
  piramide: ["Time lock", "Freeze hazards and bank a shield."],
  hamburguesa: ["Spice rack", "Refill pepper and shield the chef."],
  pompas: ["Tidal wave", "Sweep sparks away and expand your bubble chain."],
  ladrillos: ["Wide return", "Grow a wide paddle for the next rally."],
  meteoros: ["Warp drive", "Bank a jump and jam saucer aim while protected."],
  serpiente: ["Shed skin", "Shed up to six tail segments and slow down."],
  invasores: ["Bunker repair", "Restore every bunker and clear incoming fire."],
  arcoiris: ["Low tide", "Drop the water and freeze its rise."],
  piedras: ["Sure footing", "Cancel reversed steering and gain extra footing time."],
  carriles: ["Safety suit", "Clear pressure and armor up for the next collision."],
  modulo: ["Orb sweep", "Clear incoming orbs and refill the shield."],
  justa: ["Sky guard", "Recharge flight protection and a shield."],
  ahorcado: ["Rope rescue", "Add two lengths of rope or bank them between rescues."],
  misiles: ["Air supply", "Resupply each surviving base."],
  ciempies: ["Purify", "Remove poison, restore your barrier and start rapid fire."],
  escuadron: ["Solar flare", "Sweep incoming fire and start the triple laser."],
  buscaminas: ["Sonar scan", "Add fifteen seconds and briefly expose safe cells near the cursor."],
  neon: ["Shock pulse", "Blast nearby enemies and add an emergency charge."],
  flipper: ["Safety net", "Recharge the ball saver and reset tilt."],
  defensor: ["Rescue pulse", "Sweep nearby raiders, clear shots and reset your jump."],
  bombas: ["Blast suit", "Carry two bombs and protect yourself from a hit."],
  tunel: ["Tunnel flare", "Shield the ship and fire three beams. Shoot named fuel to reload the clear."],
};

type Power = { activate: () => void; refill?: () => void };
const powers = new WeakMap<GameCtx, Power>();
export function onSurge(c: GameCtx, activate: () => void) {
  powers.set(c, { activate });
}
export function recharge(c: GameCtx) {
  powers.get(c)?.refill?.();
}

// The charge belongs to one run. An unused charge carries across waves but never stacks.
export function mountPower(c: GameCtx, id: LessonId, announce: (name: string) => void) {
  const power = powers.get(c);
  if (!power || typeof document === "undefined") return () => powers.delete(c);
  const [name, description] = specials[id],
    button = document.createElement("button"),
    toolbar = document.getElementById("toolbar"),
    style = document.createElement("style");
  let ready = true;
  button.id = "pal-power";
  if (id === "buscaminas") button.classList.add("pal-survey-power");
  button.type = "button";
  button.title = name + " · " + description + " (Shift)";
  style.textContent = `
 #pal-power,body.testing #toolbar #pal-power{touch-action:manipulation;pointer-events:auto;min-height:44px;font:900 12px/1 system-ui;cursor:pointer;min-width:64px;padding:0 8px;border:1px solid #ffe6a1;border-radius:22px;color:#251437;background:linear-gradient(#fff29f,#ffad45);box-shadow:0 0 14px #ffbb4255;white-space:nowrap;text-shadow:none}
 #pal-power:disabled,body.testing #toolbar #pal-power:disabled{background:#12253ddd;color:#bcd3ec;border-color:#456287;box-shadow:none;cursor:default}
 body>#pal-power{position:fixed;z-index:1105;right:max(6px,env(safe-area-inset-right));top:18%}
 #toolbar #pal-power{margin-left:4px}
 @media(orientation:landscape) and (max-height:720px){body.testing:has(.pal-display) #toolbar #pal-power{position:absolute;left:max(7px,env(safe-area-inset-left));top:calc(48px + env(safe-area-inset-top));min-height:44px}}
 body.testing:has(.pal-display) #toolbar #pal-power.pal-survey-power{position:static}
 @media(max-width:420px){#toolbar:has(#pal-power) #playing{font-size:11px}}
 @media(prefers-reduced-motion:no-preference){#pal-power:not(:disabled){animation:power-ready .38s ease-out}@keyframes power-ready{45%{transform:scale(1.1);box-shadow:0 0 24px #ffae45}}}
 `;
  document.head.append(style);
  if (toolbar) toolbar.insertBefore(button, document.getElementById("playing"));
  else document.body.append(button);
  function show() {
    button.disabled = !ready;
    button.textContent = ready ? "⚡ Super" : "◇ Match";
    button.setAttribute("aria-label", ready ? "Super · " + name : "Make a match to recharge");
  }
  power.refill = () => {
    if (!ready) {
      ready = true;
      show();
    }
  };
  function activate() {
    if (!ready || c.over || document.body.dataset.palHelp) return;
    ready = false;
    show();
    power!.activate();
    announce(name);
    c.sfx("jump");
    button.blur();
  }
  function key(e: KeyboardEvent) {
    if (e.key === "Shift" && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) activate();
  }
  button.onclick = activate;
  window.addEventListener("keydown", key);
  show();
  return () => {
    window.removeEventListener("keydown", key);
    button.remove();
    style.remove();
    powers.delete(c);
  };
}

// Keep the middle of the lane readable and the outer light inside the board.
const beams = new Set<LessonId>([
  "capsulas",
  "modulo",
  "escuadron",
  "defensor",
  "aviones",
  "rayo",
  "invasores",
  "ciempies",
  "zona",
  "misiles",
  "campanas",
  "meteoros",
  "neon",
  "tunel",
]);
const scan = new Set<LessonId>([
  "buscaminas",
  "adivina",
  "empuja",
  "ahorcado",
  "crucigrama",
  "simon",
  "laberinto",
  "serpiente",
  "comecocos",
]);
export function drawSurge(g: CanvasRenderingContext2D, id: LessonId, t: number) {
  g.save();
  g.beginPath();
  g.rect(0, 231, 720, 650);
  g.clip();
  const horizontal = id === "capsulas" || id === "modulo" || id === "defensor";
  const glow = beams.has(id) ? "#ffd579" : scan.has(id) ? "#5efcd4" : "#96dbff";
  g.strokeStyle = glow;
  g.globalAlpha = 0.63 * (1 - t);
  g.lineWidth = 6;
  if (beams.has(id)) {
    g.translate(360, 550);
    if (horizontal) g.rotate(Math.PI / 2);
    for (let i = -9; i <= 9; i++) {
      const pos = 340 - 1100 * t + ((i * i * 37) % 280);
      g.fillStyle = glow + "77";
      g.fillRect(i * 39 - 4, pos, 8, 200);
      g.fillStyle = "#fff6df";
      g.fillRect(i * 39 - 1, pos, 2, 110);
    }
  } else if (scan.has(id)) {
    const y = 235 + 650 * t;
    g.fillStyle = "#35ffbd25";
    g.fillRect(0, y - 80, 720, 80);
    g.fillStyle = glow;
    g.fillRect(0, y, 720, 4);
    for (let i = 0; i < 720; i += 40) g.fillRect(i, y - 12, 2, 12);
  } else {
    g.translate(360, 540);
    const r = 590 * (1 - (1 - t) ** 2);
    for (let i = 0; i < 12; i++) {
      g.rotate(Math.PI / 6);
      g.beginPath();
      g.moveTo(r, -24);
      g.lineTo(r + 35, 0);
      g.lineTo(r, 24);
      g.stroke();
    }
  }
  g.restore();
}

// A festival triggers the actual scene ability without spending a banked charge.
export function festival(c: GameCtx) {
  powers.get(c)?.activate();
}
