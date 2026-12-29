// Arma la Frase: the sentence train. Hook the word wagons in the order you hear them while the bridge
// crumbles behind the last one. A finished sentence gives full steam and the train leaps the canyon.
import { emoji } from "../draw";
import { paintObject } from "../objects";
import { pieces } from "../gloss";
import { isPic, picWanted } from "../pictos";
import { pictureOf } from "../words";
import { pieceUp } from "../syllables";
import { stage } from "../stage";
import { art, fill, floor, hasArt, scene, squeeze } from "./paint";
import { mission, onSurge } from "./review";
import type { GameDef } from "../engine";
import { shuffle } from "../draw";
import { PHRASES, type Word } from "../words";
import { line, oval, ring, runner, slab, tau, type G } from "./field";
import { debris, dread, poly, sky, text } from "./art";
/** The word whose painting says the phrase. */
const PIC: Record<string, string> = {
  "ph-dios-amor": "amor",
  "ph-casa-blanca": "casa",
  "ph-tengo-pan": "pan",
  "ph-luz-buena": "luz",
  "ph-me-llamo": "me llamo",
  "ph-buenos-dias": "buenos días",
  "ph-tengo-agua": "agua",
  "ph-gracias-dios": "gracias",
  "ph-peregrino": "peregrino",
  "ph-camino-largo": "camino",
};
const LOOK = [
  { sky: ["#8fd3f0", "#f7ecc6", "#d9a066"], far: "#d08a5a", near: "#a85f3c", yard: "#6b4a3a" },
  { sky: ["#6fb7a0", "#e9f2c4", "#5f8f5a"], far: "#6fa06a", near: "#3f7048", yard: "#3a4a36" },
  { sky: ["#b9d4ec", "#ffffff", "#8fa8c4"], far: "#c4d6e8", near: "#7f98b4", yard: "#46566e" },
  { sky: ["#5a3a6a", "#f08a5a", "#3a2444"], far: "#8a4a5a", near: "#4f2c46", yard: "#35203a" },
  { sky: ["#060a1c", "#26346a", "#04060f"], far: "#1c2850", near: "#101832", yard: "#0c1226" },
];
const LANDS = ["desert", "station", "jungle", "lagoon", "snow", "mine", "volcano", "peaks", "night", "palace"];
const YARDS = ["desert", "wood", "earth", "water", "snow", "metal", "lava", "clouds", "night", "marble"];
const PAINT = ["#e2574c", "#2f9fd0", "#3fae6a", "#c77ae0", "#e08a2e", "#d64f8a"];
type Wagon = {
  s: string;
  picture: string;
  labelX: number;
  x: number;
  y: number;
  row: number;
  phase: number;
  used: boolean;
  shake: number;
  color: string;
  fly: number;
  fx: number;
  fy: number;
};
const rail = 478;
const labelOffset = 92 * 1.02;
export const frases: GameDef = mission({
  id: "frases",
  mechanic: "sentence-builder",
  name: { es: "Arma la Frase", en: "Build the Sentence" },
  icon: "🚂",
  howto: { es: "Escucha la frase. Toca las palabras en orden.", en: "Listen to the sentence. Tap the words in order." },
  goal: 8,
  theme: "meadow",
  make(c) {
    c.manualEnd = true;
    const level = (c as typeof c & { level?: number }).level ?? 1,
      zone = Math.min(4, Math.floor((level - 1) / 2)),
      look = LOOK[zone],
      bits = debris(),
      phrases = PHRASES.map((p) => ({ ...p, emoji: pictureOf(PIC[p.id] ?? ""), cat: "phrase" }));
    let ph: Word = phrases[0],
      words: string[] = [],
      tiles: Wagon[] = [],
      train: Wagon[] = [],
      lost: Wagon | undefined,
      bell = false,
      shield = false,
      warning = false,
      recoil = 0,
      filled = 0,
      cursor = 0,
      keyed = false,
      called = 0,
      cooling = 0,
      wait = 0,
      whole = 0,
      success = false,
      round = 0,
      danger = 0,
      shown = 0,
      hold = 0,
      t = 0,
      roll = 0,
      speed = 1,
      swap = 5,
      direction = 1,
      clickAt = -1,
      shake = 0,
      red = 0,
      enter = 0, // the first train stands ready: the game waits for the first tap, nothing may be half way in
      gone = 0,
      dist = 0,
      perfect = 0;
    const pending: Wagon[] = [];
    const puffs: { x: number; y: number; age: number }[] = [];
    const rowY = (r: number) => (tiles.length > 4 ? 660 + r * 148 : 745 + r * 190);
    const big = () => (tiles.length > 4 ? 236 : 262);
    function spawn() {
      const list = phrases.filter((p) => p.es.split(" ").length <= 3 + Math.floor((level - 1) / 3) + Math.floor(c.progress / 3)),
        focus = (c as unknown as { focus?: Word[] }).focus,
        rd = c.round(3, {
          from: c.pack ? c.pack.targets : focus?.length && focus.length >= 5 ? c.pool() : list.length >= 6 ? list : phrases,
          speak: false,
        });
      ph = rd.target;
      called = c.t;
      words = ph.es.split(" ");
      // One word alone (a beginner who has no sentence yet): its real syllables, "re co ge dor"; a word of one syllable, its letters.
      const cargo = c.pack?.sentences.length === 1 && c.pack.words.includes(ph);
      const cut = !cargo && words.length === 1 && ph.es.length > 2;
      if (cut) { words = pieceUp(ph.es, 3); if (words.length === 1) words = ph.es.length < 6 ? [...ph.es] : ph.es.match(/.{1,2}/gu)!; }
      while (words.length > 5) words.splice(4, 2, words[4] + " " + words[5]);
      filled = cursor = 0;
      train = [];
      lost = undefined;
      pending.length = 0;
      bell = warning = false;
      cooling = 0;
      success = false;
      danger = Math.min(danger, 0.1);
      enter = gone++ ? 1 : 0;
      roll = 0; // every word starts in view
      swap = 3.4;
      direction = 1;
      // The cargo is the listening decision. Show the translation
      // and the sign during the leap, or whenever help is requested.
      c.setPrompt({ say: ph.es, en: /^yo tengo /i.test(ph.es) ? undefined : ph.en });
      c.say(ph.es);
      // A listener cannot tell Tengo from tengo, a final period, "cómo" from "como" or, in Mexico, "va" from "ba" and "ce" from "se": such a wagon is never the wrong one.
      // Only the spare wagons are compared. The sentence keeps its spelling, its accents and every required wagon, also one that comes twice.
      const cars = words.slice();
      const sound = (s: string) => s.normalize("NFC").toLowerCase().replace(/\p{P}/gu, "").trim().replace(/[áéíóú]/g, (v) => "aeiou"["áéíóú".indexOf(v)])
        .replace(/ll/g, "y").replace(/v/g, "b").replace(/z|c(?=[ei])/g, "s").replace(/g(?=[ei])/g, "j").replace(/(^|[^c])h/g, "$1").replace(/qu(?=[ei])|c(?!h)/g, "k");
      const taken = new Set(words.map(sound));
      const add = (s: string) => {
        const key = sound(s);
        if (!key || taken.has(key)) return false;
        taken.add(key);
        cars.push(s);
        return true;
      };
      const others = rd.options.filter((w) => w.id !== ph.id);
      if (cargo) {
        // Hear one part and hook it. The train motion, bridge, hints and
        // rewards continue. Never borrow a new noun to make up the set.
        for (const w of shuffle([...c.pack!.words])) if (cars.length<3) add(w.es);
      } else if (cut) {
        // Among syllables a whole word would give itself away: the spare wagon carries a syllable too, as long as the real ones.
        const letters = words.every((w) => w.length === 1), whole = sound(ph.es);
        others.flatMap((w) => w.es.split(" ").flatMap((x) => (letters ? [...x] : pieceUp(x, 3)))).filter((x) => !whole.includes(sound(x)))
          .sort((a, b) => Math.abs(a.length - words[0].length) - Math.abs(b.length - words[0].length)).some(add);
      } else {
        for (const w of others) if (w.es.split(" ").some(add)) break;
        for (const w of others) if (cars.length < 3) add(w.es);
      }
      const paint = shuffle(PAINT.slice());
      // Carry the same painting from the spoken strip onto the freight.
      // Resolve distractors too. Function words stay intact, without borrowing
      // the noun's picture or disclosing which wagon is next.
      const picture = (s: string) => {
        if (cargo && s !== "tengo") {
          const icon = c.pack?.words.find(w=>w.es===s)?.emoji;
          if (icon) return icon;
        }
        if (cut) return ""; // "yo" in "su-yo" is a sound, not "I"
        if (s === "tengo") {
          picWanted(pictureOf("regalo"));
          return pictureOf("yo");
        }
        const part = pieces(ph.es).find(p => p.es === s || p.es.endsWith(" " + s));
        const icon = part ? part.pic : pieces(s).find(p => p.es === s)?.pic;
        if (!icon || !isPic(icon)) return "";
        picWanted(icon);
        return icon;
      };
      tiles = shuffle(cars).map((s, i) => ({
        s, picture: picture(s), labelX: 0,
        x: 0,
        y: 0,
        row: Math.floor(i / 2),
        phase: i % 2 ? 1 : -1,
        used: false,
        shake: 0,
        color: paint[i % paint.length],
        fly: 0,
        fx: 0,
        fy: 0,
      }));
      if (cars.length % 2) tiles[tiles.length - 1].phase = 0;
      for (const q of tiles) q.y = rowY(q.row);
      place();
    }
    // Rows roll in opposite directions from level 3.
    function place() {
      for (const q of tiles) {
        if (q.used) continue;
        // Each siding has stopping buffers. A wagon never leaves the
        // glass or swaps underneath a finger on its way to the train.
        const phase = roll * 0.018;
        const wave = Math.sin(phase + (level >= 6 ? q.row * 1.4 : 0));
        const shift = level < 3 ? 0 : level === 3 ? wave :
          (q.row % 2 ? -1 : 1) * (level === 5 ? wave ** 3 : wave);
        q.x = 360 + q.phase * 176 + shift * (q.phase ? 29 : 130);
        q.y = rowY(q.row);
      }
    }
    spawn();
    const width = () => Math.min(150, 540 / Math.max(1, words.length)),
      slot = (i: number) => 172 + (i + 0.5) * width(),
      tail = () => 150 + train.length * width();
    function done(ok: boolean) {
      pending.length = 0;
      c.answer(ok, 360, 380, ph, undefined, new Set(tiles.map(t => t.s)).size);
      success = ok;
      if (ok) {
        round++;
        danger = 0;
        if (++perfect % 3 === 0) {
          c.extraCoins += 3;
          c.sfx("coins", { vol: 0.53 });
        }
        c.fx.burst(300, 420, "#ffe37a", 40);
        if (round >= c.goal) c.fx.confetti(c.W);
      } else {
        perfect = 0;
        shake = 0.6;
        red = 1;
      }
      wait = whole = ok ? (round >= c.goal ? 3.4 : 2.3) : 1.9;
      // The strip and coupled wagons already show the Spanish. Keep the meaning on one line.
      c.setPrompt({ say: "", en: ph.en });
    }
    function hook(q: Wagon) {
      if (q.used || pending.includes(q)) return;
      if (cooling > 0) {
        pending.push(q);
        if (t >= clickAt) {
          c.sfx("tick", { vol: 0.42 });
          clickAt = t + 0.16;
        }
        return;
      }
      q.fx = q.x;
      q.fy = q.y;
      q.fly = 0.001;
      if (q.s !== words[filled]) {
        lost = q;
        q.used = true;
        cooling = 0.6;
        return done(false);
      }
      q.used = true;
      train.push(q);
      filled++;
      cooling = 0.42;
      danger = Math.max(0, danger - 0.24);
      c.sfx("slide", { vol: 0.45, pan: (q.x - 360) / 510 });
      if (filled >= words.length) done(true);
    }
    onSurge(c, () => {
      hold = 9;
      danger = 0;
    });
    function wagon(g: G, q: Wagon, x: number, y: number, w: number, dim = false) {
      const h = Math.min(92, w * 0.46),
        k = w / 200;
      q.labelX = x;
      if (fill(g, "wagon", x - w * 0.55, y - h * 1.62, w * 1.1, h * 1.72)) { // the word stands on its side board
        if (dim) { g.save(); g.globalAlpha *= 0.6; slab(g, x - w * 0.5, y - h * 1.6, w, h * 1.55, "#0c1430", 8); g.restore(); }
        slab(g, x - w * 0.485, y - h * 1.58, w * 0.97, 9 * k + 3, dim ? "#20263f" : q.color, 4);
        const center = y - h * 1.02;
        const badge = q.picture && !dim && w >= 210 && picWanted(q.picture)
          ? Math.min(w * 0.25, h * 0.74 / Math.max(1, squeeze(g))) : 0;
        if (badge) {
          const left = x - w * 0.43;
          paintObject(g, q.picture, "train", left + badge / 2, center, h * .71, c.t, false);
          if (q.s === "tengo") paintObject(g, pictureOf("regalo"), "train", left + badge*.78, center + h*.18, h*.45, c.t, false);
        }
        g.font = "900 40px system-ui";
        const room = w * 0.82 - badge;
        const size = Math.min(46 * Math.max(0.62, k), (room * 40) / Math.max(1, g.measureText(q.s).width));
        q.labelX = x + badge / 2;
        text(g, q.s, q.labelX, center, size, dim ? "#dbe2ff" : "#4a2430", dim ? "#1a2038" : "#ffffff");
        return;
      }
      for (const j of [-1, 1]) {
        oval(g, x + j * w * 0.29, y - 9 * k, 17 * k, 17 * k, "#20151c");
        oval(g, x + j * w * 0.29, y - 9 * k, 7 * k, 7 * k, "#c9c4b0");
      }
      line(g, x - w * 0.54, y - 20 * k, x + w * 0.54, y - 20 * k, "#20151c", 8 * k);
      slab(g, x - w * 0.47, y - 20 * k - h, w * 0.94, h, "#00000055", 9 * k);
      slab(g, x - w * 0.47, y - 23 * k - h, w * 0.94, h, dim ? "#2b3352" : q.color, 9 * k);
      slab(g, x - w * 0.5, y - 29 * k - h, w, 11 * k, dim ? "#20263f" : "#ffffff55", 5 * k);
      slab(g, x - w * 0.42, y - 14 * k - h, w * 0.84, h - 17 * k, dim ? "#39436a" : "#fff3d4", 7 * k);
      g.font = "900 40px system-ui";
      const size = Math.min(44 * Math.max(0.62, k), (w * 0.76 * 40) / Math.max(1, g.measureText(q.s).width));
      text(g, q.s, x, y - 21 * k - h / 2, size, dim ? "#dbe2ff" : "#4a2430", dim ? "#1a2038" : "#ffffff");
    }
    function engine(g: G, x: number, y: number) {
      for (const [j, r] of [
        [-52, 15],
        [-20, 15],
        [22, 24],
        [58, 24],
      ]) {
        oval(g, x + j, y - r, r, r, "#20151c");
        oval(g, x + j, y - r, r * 0.68, r * 0.68, "#c0392f");
        const a = t * 8 * speed;
        line(g, x + j - Math.cos(a) * r * 0.6, y - r + Math.sin(a) * r * 0.6, x + j + Math.cos(a) * r * 0.6, y - r - Math.sin(a) * r * 0.6, "#ffd86a", 3);
      }
      poly(g, "#ffb03c", x - 72, y - 6, x - 100, y - 6, x - 72, y - 40);
      slab(g, x - 72, y - 86, 104, 50, "#2b3f66", 22);
      slab(g, x - 74, y - 80, 12, 38, "#ffd86a", 5);
      oval(g, x - 78, y - 62, 11, 11, "#fff7c8");
      for (const j of [-38, -4]) slab(g, x + j, y - 87, 6, 52, "#ffd86a", 2);
      poly(g, "#20151c", x - 60, y - 84, x - 64, y - 124, x - 34, y - 124, x - 38, y - 84);
      slab(g, x - 70, y - 132, 42, 12, "#c0392f", 5);
      slab(g, x + 18, y - 118, 62, 84, "#c0392f", 8);
      slab(g, x + 28, y - 106, 42, 36, "#ffe9a0", 5);
      g.save();
      g.beginPath();
      g.rect(x + 28, y - 116, 42, 46);
      g.clip();
      g.translate(x + 49, y - 54);
      g.scale(-0.62, 0.62);
      runner(g, 0, 0, 0, "driver", { friend: true });
      g.restore();
      slab(g, x + 10, y - 128, 78, 14, "#7a2320", 6);
    }
    // The crossing is clear of choices during a leap. Ring once to brace
    // the next bridge. No bell can answer a word or complete a crossing.
    const crossing = () => 1 - wait / whole;
    const bellX = () => 360 + (level >= 4 ? 196 * Math.sin(crossing() * Math.PI * (level >= 8 ? 2 : 1) + round * Math.PI) : 0);
    const bellY = () => 774 + (level >= 8 ? Math.cos(crossing() * tau) * 69 : 0);
    function ringBell() {
      if (!success || level < 2 || bell || wait <= 0 || c.over) return;
      bell = shield = true;
      c.extraCoins++;
      c.sfx("bell", { vol: 0.57, pan: (bellX() - 360) / 400 });
      c.fx.burst(bellX(), bellY(), "#ffdb47", 28);
    }
    return {
      update(dt) {
        if (recoil > 0) { recoil -= dt; return; }
        t += dt;
        cooling = Math.max(0, cooling - dt);
        hold = Math.max(0, hold - dt);
        shake = Math.max(0, shake - dt);
        red = Math.max(0, red - dt);
        enter = Math.max(0, enter - dt * 1.6);
        dist += dt * 170 * speed;
        bits.update(dt);
        shown += (danger - shown) * Math.min(1, dt * 5);
        const target = wait > 0 && success ? 5 : wait > 0 ? 0.2 : 1 + filled * 0.35;
        speed += (target - speed) * Math.min(1, dt * 4);
        for (const q of tiles) if (q.fly && q.fly < (q === lost ? 3 : 1)) {
          const was = q.fly;
          q.fly = Math.min(q === lost ? 3 : 1, q.fly + dt * 2.6);
          if (was < 1 && q.fly >= 1) {
            if (q === lost) c.sfx("metal", { vol: 0.65 });
            else c.sfx("pop", { vol: 0.58, pan: (slot(train.indexOf(q)) - 360) / 490 });
          }
          if (q === lost && was < 2.1 && q.fly >= 2.1) c.sfx("woodbig");
        }
        if (Math.random() < dt * (4 + speed * 5)) puffs.push({ x: 0, y: 0, age: 0 });
        for (let i = puffs.length - 1; i >= 0; i--) if ((puffs[i].age += dt) > 1.1) puffs.splice(i, 1);
        if (pending.length && cooling <= 0) {
          const q = pending.shift()!;
          if (tiles.includes(q) && !q.used && wait <= 0) hook(q);
        }
        if (wait > 0) {
          if (success) {
            if (wait > whole * 0.78 && wait - dt <= whole * 0.78) c.sfx("jump", { vol: 0.54 });
            if (wait > whole * 0.26 && wait - dt <= whole * 0.26) {
              c.sfx(level === 5 ? "sleigh" : level === 10 ? "gate" : "landwood");
              bits.add(124, rail, level === 5 ? "#d5faff" : "#ffd677", 22, 1);
              recoil = 0.056 * c.speed;
              shake = 0.23;
            }
          }
          if ((wait -= dt) > 0 || c.over) return;
          wait = 0;
          if (round >= c.goal) c.finish(c.progress >= c.goal);
          else spawn();
          return;
        }
        roll += direction * dt * (34 + level * 5);
        place();
        if (zone >= 3 && (swap -= dt) <= 0) {
          swap = 5.5 - level * 0.2;
          direction *= -1;
          c.sfx("flip", { vol: 0.48 });
        }
        // mission already applies level pace and the Shoes. The bridge
        // cannot collapse while listening or while a coupling is in flight.
        if (hold <= 0 && filled && cooling <= 0 && c.t - called >= 5) danger += dt / (27 - level * 1.1 - (round >= c.goal - 1 ? 4 : 0));
        if (danger < 0.78) warning = false;
        else if (!warning) {
          warning = true;
          c.sfx("plank", { vol: 0.5, pan: 0.45 });
        }
        if (danger >= 1) {
          danger = 0.3;
          red = 1;
          shake = 0.6;
          bits.add(tail(), rail, "#8a5a34", 20, 1.3);
          recoil = 0.064 * c.speed;
          if (shield) {
            shield = false;
            red = danger = 0;
            c.sfx("metal");
            c.fx.burst(tail(), rail, "#66eeff", 24);
          } else {
            c.sfx("woodbig");
            c.hurt(tail(), 420);
          }
        }
      },
      draw(g) {
        g.save();
        if (shake > 0) g.translate(Math.sin(t * 71) * shake * 15, Math.cos(t * 83) * shake * 11);
        const land = scene(g, LANDS[level - 1], 0, { bottom: 620, scroll: t * 26 });
        if (!land) sky(g, ...look.sky);
        const far = t * 26,
          went = wait > 0 && success ? 1 - wait / whole : 0;
        if (land) {
          // (the painted land rolls by)
        } else if (zone === 4) for (let i = 0; i < 34; i++) oval(g, (i * 137) % 720, 120 + ((i * 71) % 260), 2, 2, "#ffffffaa");
        else oval(g, 470, 220, 44, 44, "#fff7d8cc");
        if (!land) for (let i = -1; i < 5; i++) {
          const x = i * 210 + (far % 210);
          poly(g, look.far, x - 30, 520, x + 26, 330 + ((i + 5) % 2) * 26, x + 130, 330 + ((i + 5) % 2) * 26, x + 190, 520);
        }
        if (!land) for (let i = -1; i < 4; i++) {
          const x = i * 290 + ((far * 2.2) % 290);
          poly(g, look.near, x, 610, x + 40, 420, x + 150, 420, x + 176, 610);
        }
        // Bridge: it falls away from the right. While leaping there is a gap in the middle.
        const front = 748 - shown * Math.max(40, 748 - tail() - 26),
          gapAt = -260 + went * 1300,
          last = round >= c.goal && went > 0;
        if (level === 5) {
          for (let i = 0; i < 7; i++) {
            const x = (i * 137 + dist * 0.32) % 980 - 130;
            art(g, "ice", x, rail + 12 + 18 * Math.sin(i), 110 + (i % 3) * 39, { at: 1 });
          }
        }
        if (level === 10) {
          const gate = 396 + (last ? Math.max(0, went - 0.36) * 900 : 0);
          art(g, "r-sungate", gate, rail, 248, { at: 1 });
          if (last) for (let i = 0; i < 12; i++)
            art(g, "e-gold", (i * 151 + dist * 0.27) % 820 - 50, 192 + ((i * 101 + t * 172) % 240), 51);
        }
        // One trestle stands under every `per` planks; upright they are wider apart, so that one storey reaches the ground.
        const q0 = squeeze(g), per = q0 < 1 ? 5 : 4, span = per * 32, tall = q0 < 1 ? span * q0 * 0.99 + 6 : 150;
        for (let i = 0; i < 25 + 2 * per; i++) {
          const x = (i - per) * 32 + (dist % span) - 40,
            broken = !(wait > 0 && success) && x > front,
            hole = went > 0 && Math.abs(x - gapAt) < (last ? 190 : 120),
            drop = broken ? (x - front) * 1.4 + 8 : 0;
          if (hole || drop > 180) continue;
          g.save();
          g.translate(x, rail + drop);
          if (broken) g.rotate(drop * 0.02);
          if (hasArt("trestle")) { if (i % per === 0) { g.save(); g.beginPath(); g.rect(-span / 2 - 6, -8, span + 12, 170); g.clip(); fill(g, "trestle", -span / 2 - 2, -12, span + 4, tall); g.restore(); } line(g, -17, 0, 17, 0, "#c9c4b0", 6); g.restore(); continue; }
          slab(g, -13, 4, 26, 11, "#7a4b2e", 3);
          line(g, -17, 0, 17, 0, "#c9c4b0", 6);
          if (!broken && i % 4 === 0) line(g, 0, 16, 0, 130, "#5a3622", 11);
          g.restore();
        }
        if (!(wait > 0 && success) && shown > 0.05)
          for (let i = 0; i < 4; i++) oval(g, front + 14 + i * 18, rail + 20 + ((t * 90 + i * 40) % 90), 7, 7, "#c9a07a99");
        // Train
        const leap = went > 0.22 && went < 0.74 ? Math.sin(((went - 0.22) / 0.52) * Math.PI) * (last ? 120 : 74) : 0,
          off = enter * 420 - (went > 0.82 ? (went - 0.82) * 4200 : 0);
        g.save();
        g.translate(off, -leap);
        const big0 = Math.min(158, 172 * q0), locoX = 180 - big0 / (2 * q0), puffX = locoX - (big0 / q0) * 0.24; // it ends where the first wagon begins
        for (const p of puffs) oval(g, puffX + p.age * (60 + speed * 34), rail - big0 * 0.86 - p.age * 74, 12 + p.age * 24, 12 + p.age * 24, "#ffffff" + (p.age < 0.5 ? "bb" : "55"));
        if (!art(g, "loco", locoX, rail + 6 + Math.sin(t * 22) * 1.2, big0, { at: 1 })) engine(g, 110, rail);
        for (let i = 0; i < words.length; i++) {
          const x = slot(i),
            q = train[i];
          if (q && q.fly >= 1) wagon(g, q, x, rail, width() * 0.97);
          else if (!went) {
            g.setLineDash([9, 8]);
            g.strokeStyle = i === filled && !wait ? "#ffe37a" : "#ffffff88";
            g.lineWidth = 4;
            const w = width() * 0.86,
              h = width() * 0.46;
            g.strokeRect(x - w / 2, rail - 18 - h, w, h);
            g.setLineDash([]);
          }
          if (c.hintOn && i === filled && !wait) text(g, words[i], x, rail - 18 - width() * 0.23, Math.min(26, width() * 0.26), "#ffe37a");
        }
        g.restore();
        if (shield && !wait) art(g, "shieldball", 118, rail + 41, 64);
        if (speed > 3) for (let i = 0; i < 9; i++) line(g, ((i * 173 + t * 1500) % 900) - 120, 150 + i * 34, ((i * 173 + t * 1500) % 900) - 10, 150 + i * 34, "#ffffff66", 4);
        // Yard
        if (!floor(g, YARDS[level - 1], stage.l, 590, stage.r - stage.l, stage.b - 590, { size: 380, dim: 0.16 })) slab(g, -20, 590, 760, 430, look.yard, 0);
        line(g, -20, 590, 740, 590, "#00000055", 8);
        const rows = Math.ceil(tiles.length / 2);
        for (let r = 0; r < rows; r++) {
          for (let i = 0; i < 16; i++) slab(g, i * 50 - 22, rowY(r) + 1, 22, 10, "#00000055", 3);
          line(g, -20, rowY(r) + 2, 740, rowY(r) + 2, "#a9a493", 6);
        }
        // Tunnels sit behind the sidings from level 5.
        if (zone === 2 || zone === 3)
          for (let r = 0; r < rows; r++) {
            const x = r % 2 ? stage.l - 22 : stage.r + 22, // the wagons come out of them at the edges; never over a word that stands still
              y = rowY(r);
            if (art(g, "tunnel", x, y + 8, 158, { at: 1 })) continue;
            slab(g, x - 74, y - 122, 148, 126, look.near, 40);
            slab(g, x - 74, y - 122, 148, 22, "#ffffff3a", 12);
            for (const k of [-1, 1]) oval(g, x + k * 68, y - 52, 12, 54, "#160d18");
          }
        // Wagons in the air
        for (const q of tiles) {
          if (!q.fly || (q !== lost && q.fly >= 1)) continue;
          const f = Math.min(1, q.fly),
            X = q === lost ? slot(filled) : slot(train.indexOf(q)),
            w = big() + (width() - big()) * f;
          g.save();
          g.translate(q.fx + (X - q.fx) * f + (q.fly > 1 ? (q.fly - 1) * 190 : 0), q.fy + (rail - q.fy) * f - Math.sin(f * Math.PI) * 90 + (q.fly > 1 ? (q.fly - 1) ** 2 * 620 - (q.fly - 1) * 260 : 0));
          // Keep the suspension upright so the freight stays readable
          // throughout the lift. A rejected car bounces off the buffer.
          g.translate(0, -Math.sin(f * tau) * 13);
          wagon(g, q, 0, 0, w);
          g.restore();
        }
        // A car flying up from the bottom track goes behind selectable cars.
        g.save();
        if (!wait) {
          // Settle the ink quickly as the engine arrives, keeping every
          // choice readable and tappable from the first frame.
          g.globalAlpha *= 1 - 0.34 * Math.max(0, enter * 4 - 3);
          for (const q of tiles) {
            if (q.used) continue;
            if (pending.includes(q)) slab(g, q.x - big() / 2, q.y + 4, big(), 7, "#64ffec", 3);
            wagon(g, q, q.x, q.y, big());
            if ((keyed && tiles[cursor] === q) || (c.hintOn && q.s === words[filled])) ring(g, q.x, q.y - labelOffset, 112, keyed ? "#ffffff" : "#ffe37a");
          }
        } else if (success && level >= 2) {
          const x = bellX(), y = bellY();
          if (!bell) {
            g.save();
            g.translate(x, y);
            g.scale(1 / q0, 1);
            ring(g, 0, 0, 97 + 7 * Math.sin(8 * t), "#fff8cb");
            g.restore();
          }
          art(g, bell ? "e-gold" : "bell", x, y, 168);
        }
        g.restore();
        if (ph.emoji && (wait > 0 || c.hintOn || !c.pack?.sentences.length)) {
          const y = stage.wide ? stage.free + 64 : 160; // sideways under the word bar, which has two lines here
          const q = Math.max(1, squeeze(g)), w = 112 / q; // a square sign on every glass
          slab(g, 644 - w / 2, y, w, 112, "#6b452b", 16 / q);
          slab(g, 644 - w / 2 + 6 / q, y + 6, w - 12 / q, 100, "#fff6dc", 12 / q);
          emoji(g, ph.emoji, 644, y + 57, stage.wide ? 80 : 78);
        }
        bits.draw(g);
        dread(g, Math.max(red * 0.75, !wait && shown > 0.62 ? 0.28 + 0.12 * Math.sin(t * 9) : 0));
        g.restore();
      },
      dir(d) {
        keyed = true;
        const step = d === "left" || d === "up" ? -1 : 1;
        for (let i = 1; i <= tiles.length; i++) {
          const j = (((cursor + step * i) % tiles.length) + tiles.length) % tiles.length;
          if (!tiles[j].used) {
            cursor = j;
            return;
          }
        }
      },
      act() {
        if (wait > 0) return ringBell();
        keyed = true;
        const q = tiles[cursor];
        if (!c.over && wait <= 0 && q && !q.used) hook(q);
      },
      down(p) {
        keyed = false;
        if (c.over) return;
        if (wait > 0) {
          if (Math.abs(p.x - bellX()) <= (stage.wide ? 68 : 129) && Math.abs(p.y - bellY()) <= 110) ringBell();
          return;
        }
        const q = tiles.find(a => !a.used && Math.abs(p.x - a.x) <= big() * 0.55 && Math.abs(p.y - (a.y - 74)) <= 74);
        if (q) hook(q);
      },
      replay() {
        if (wait <= 0) c.say(ph.es);
      },
      solve() {
        if (c.t - called < 4) return;
        const q = tiles.find((a) => !a.used && a.s === words[filled]);
        if (q && cooling <= 0 && wait <= 0) hook(q);
      },
      dbg: () => ({ cursor, words, tiles: tiles.map((q) => ({ s: q.s, used: q.used, x: q.labelX, y: q.y - labelOffset })), filled, wait, cooling, danger, round, age: c.t - called }),
    };
  },
});
