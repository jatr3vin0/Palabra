import type { Round } from "~/quest/engine";
import type { Mission } from "./mission";
import { tau, limit } from "./world";
import { drawPic, picFailed } from "~/quest/pictos";
import { voicePhase, lineHeard } from "~/lib/voice";

const navy = "#042142",
  gold = "#ffcd36",
  cyan = "#57fcff",
  good = "#38ffc0",
  red = "#ff4247";
const shield = new Path2D("M0 -1L.88 -.71Q.93 .46 0 1Q-.93 .46 -.88 -.71ZM0 -.66V.6Q.55 .14 .54 -.45Z");
const bolt = new Path2D("M.06 -1H.78L.2 -.15H.66L-.47 1L-.19 .18H-.72Z");
const heart = new Path2D("M0 9 C-20 -4 -6 -15 0 -7 C6 -15 20 -4 0 9");
const spark = new Path2D("M0 -1L.19 -.24 1 0 .19 .24 0 1 -.19 .24 -1 0 -.19 -.24Z");
const arrow = new Path2D("M-1 .4L0 -.55 1 .4 .98 .85 0 .23 -.98 .85Z");
const clampText = (s: string, n: number) => Math.max(9, Math.min(n, (n * 11) / Math.max(s.length, 1)));
export class Cockpit {
  g: CanvasRenderingContext2D;
  w = 0;
  h = 0;
  u = 0;
  dpi = 0;
  private tier = 0;
  private halos = new Map<string, HTMLCanvasElement>();
  bits = Array.from({ length: 210 }, () => ({ x: 0, y: 0, a: 0, v: 0, c: "", ttl: 0, size: 0 }));
  next = 0;
  blasts = Array.from({ length: 14 }, () => ({ x: 0, y: 0, age: 1, scale: 1, color: "" }));
  boom = 0;
  shots = Array.from({ length: 32 }, () => ({ x: 0, y: 0, u: 0, v: 0, ttl: 0, hot: false }));
  sn = 0;
  beat = 0;
  last = 0;
  lastY = 0;
  ok = false;
  t = 0;
  constructor(public canvas: HTMLCanvasElement) {
    this.g = canvas.getContext("2d")!;
  }
  resize(w: number, h: number, tier: number) {
    this.tier = tier;
    // The radio pictures keep at least 1.5x density on a retina phone,
    // even at the lowest 3D setting. CSS hit areas never change.
    const dpi = Math.min(devicePixelRatio, tier >= 2 ? 1.5 : 2, Math.sqrt(2000000 / w / h));
    if (this.w === w && this.h === h && this.dpi === dpi) return;
    this.dpi = dpi;
    this.w = w;
    this.h = h;
    this.u = Math.min(w, h);
    this.canvas.width = Math.round(w * dpi);
    this.canvas.height = Math.round(h * dpi);
    this.g.setTransform(dpi, 0, 0, dpi, 0, 0);
  }
  burst(x: number, y: number, c: string, n: number) {
    if (n > 15) {
      const f = this.blasts[this.boom++ % this.blasts.length];
      f.x = x;
      f.y = y;
      f.age = 0;
      f.scale = Math.min(0.28, 0.004 * n);
      f.color = c;
    }
    const count = this.tier < 2 ? n : Math.ceil(n * 0.55);
    for (let i = 0; i < count; i++) {
      const b = this.bits[this.next++ % this.bits.length];
      b.x = x;
      b.y = y;
      b.a = Math.random() * tau;
      b.v = 0.13 + Math.random() * 0.74;
      b.c = i % 4 === 0 ? "#fff" : i % 3 === 0 ? gold : c;
      b.ttl = 0.31 + Math.random() * 0.55;
      b.size = (0.006 + Math.random() * 0.026) * (n < 9 ? 0.48 : 1);
    }
  }
  failed?: { r: Round; i: number };
  pick(m: Mission, i: number, right: boolean, r: Round) {
    this.failed = right ? undefined : { r, i };
    this.beat = 0.92;
    this.last = m.px(i);
    this.lastY = m.py(i);
    this.ok = right;
    this.burst(this.last, this.lastY, right ? good : red, 42 + (right ? m.streak * 5 : 0));
  }
  clearShots() {
    for (const s of this.shots) s.ttl = 0;
  }
  fire(m: Mission, x: number, y: number, hit: boolean) {
    const count = m.power ? Math.min(4, m.rank + 1) : m.rank;
    for (let i = 0; i < count; i++) {
      const s = this.shots[this.sn++ % this.shots.length],
        d = (i - (count - 1) / 2) * 0.17;
      s.x = m.x + (d * m.craft) / this.w;
      s.y = m.y - 0.042;
      s.u = x + d * (hit ? 0.022 : 0.267);
      s.v = y;
      s.ttl = 0.143;
      s.hot = !!m.power;
    }
  }
  private rect(x: number, y: number, w: number, h: number, r: number, c: string, edge = "", width = 1.5) {
    const g = this.g;
    g.beginPath();
    g.roundRect(x, y, w, h, r);
    g.fillStyle = c;
    g.fill();
    if (edge) {
      g.lineWidth = width;
      g.strokeStyle = edge;
      g.stroke();
    }
  }
  private line(x: number, y: number, x2: number, y2: number, c: string, n: number) {
    const g = this.g;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x2, y2);
    g.lineWidth = n;
    g.strokeStyle = c;
    g.stroke();
  }
  private orb(x: number, y: number, r: number, fill: string | CanvasGradient, edge = "", width = 1) {
    const g = this.g;
    g.beginPath();
    g.arc(x, y, r, 0, tau);
    g.fillStyle = fill;
    g.fill();
    if (edge) {
      g.strokeStyle = edge;
      g.lineWidth = width;
      g.stroke();
    }
  }
  private text(t: string, x: number, y: number, size: number, color: string, width: number) {
    const g = this.g;
    g.fillStyle = color;
    g.textBaseline = "middle";
    g.textAlign = "center";
    g.font = "900 " + size + "px system-ui";
    const len = g.measureText(t).width;
    if (len > width) g.font = "900 " + (size * width) / len + "px system-ui";
    g.fillText(t, x, y);
  }
  private mark(path: Path2D, x: number, y: number, size: number, c: string, rot = 0) {
    const g = this.g;
    g.save();
    g.translate(x, y);
    g.rotate(rot);
    g.scale(size, size);
    g.fillStyle = c;
    g.fill(path);
    g.restore();
  }
  private glow(x: number, y: number, r: number, c: string) {
    const g = this.g;
    if (this.tier) {
      // Reuse the same soft light for exhaust, explosions and pickups.
      let tile = this.halos.get(c);
      if (!tile) {
        tile = document.createElement("canvas");
        tile.width = tile.height = 96;
        const ctx = tile.getContext("2d")!;
        const gradient = ctx.createRadialGradient(48, 48, 0, 48, 48, 48);
        gradient.addColorStop(0, c);
        gradient.addColorStop(1, c.slice(0, 7) + "00");
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, 96, 96);
        this.halos.set(c, tile);
      }
      g.drawImage(tile, x - r, y - r, 2 * r, 2 * r);
      return;
    }
    const v = g.createRadialGradient(x, y, 0, x, y, r);
    v.addColorStop(0, c);
    v.addColorStop(1, c.slice(0, 7) + "00");
    this.orb(x, y, r, v);
  }
  private air(m: Mission) {
    const { w, h, u, t, g } = this;
    const x = m.x * w,
      y = m.y * h,
      d = m.craft * (1 - 0.55 * m.landing);
    if (m.landing < 0.4) {
      for (const sign of [-1, 1]) {
        const a = m.bank + (m.rolling ? tau * (1 - m.rolling / 0.72) : 0);
        const sx = x + sign * d * 0.14 * Math.cos(a),
          sy = y + d * 0.135 - sign * d * 0.14 * Math.sin(a);
        const tail = d * (0.17 + 0.048 * Math.sin(45 * t) + (m.power ? 0.22 : 0)),
          bend = d * m.bank * 0.105;
        const q = m.power ? "#ffac28" : "#14f6ff";
        this.glow(sx, sy, d * 0.14, q + "b8");
        for (const [color, r] of [
          [q, 0.038],
          ["#fffff1", 0.017],
        ] as const) {
          g.beginPath();
          g.moveTo(sx - d * r, sy);
          g.lineTo(sx + bend, sy + tail);
          g.lineTo(sx + d * r, sy);
          g.fillStyle = color;
          g.fill();
        }
      }
    }
    if (m.turbo) {
      const z = limit(m.turbo),
        sw = u * 0.22;
      g.globalAlpha = z;
      this.glow(x, y, sw * 1.5, "#ff872376");
      for (let j = 0; j < m.rank; j++) {
        const px = x + (j - (m.rank - 1) * 0.5) * u * 0.048;
        this.mark(arrow, px, y - d * 0.36 - u * (1 - z) * 0.25, u * 0.021, navy);
        this.mark(arrow, px, y - d * 0.36 - u * (1 - z) * 0.25 - 1.5, u * 0.017, gold);
      }
      g.globalAlpha = 1;
    }
    if (m.inv || m.rolling) {
      const k = m.inv ? good : cyan;
      this.orb(x, y, d * 0.51, k + "1a", k + "8a", 2);
      g.beginPath();
      g.arc(x, y, d * 0.53, t * 4, t * 4 + 2.4);
      g.strokeStyle = k;
      g.lineWidth = 4;
      g.stroke();
    }
    if (m.power || m.rolling) {
      g.beginPath();
      for (let i = 0; i < (this.tier >= 2 ? 13 : 22); i++) {
        const s = (t * 1.6 + i * 0.349) % 1,
          a = i * 2.4;
        const v = Math.cos(a) * s * w * 0.81,
          z = Math.abs(Math.sin(a)) * s * h * 0.87;
        g.moveTo(0.5 * w + v, h * 0.28 + z);
        g.lineTo(0.5 * w + v * 1.09, h * 0.28 + z * 1.09);
      }
      g.strokeStyle = "#f2fff852";
      g.lineWidth = u * 0.004;
      g.stroke();
    }
    if (m.w.rain > 0.015) {
      g.globalAlpha = m.w.rain;
      g.beginPath();
      for (let i = 0; i < (this.tier >= 2 ? 32 : 65); i++) {
        const q = (i * 0.761 + t * 1.42) % 1,
          xp = w * ((i * 0.618034 - 0.06 * q + 1) % 1);
        g.moveTo(xp, q * h);
        g.lineTo(xp - 5, q * h + u * 0.06);
      }
      g.strokeStyle = "#cbf6ff66";
      g.lineWidth = 1.12;
      g.stroke();
      g.globalAlpha = 1;
    }
    if (m.objective && m.leg === 3) {
      const k = limit(m.wave / 2.54),
        v = h * (0.2 + k * 0.57);
      g.globalAlpha = m.waveHit ? 0 : 0.9;
      for (const [a, b] of [
        [0, m.gap - 0.148],
        [m.gap + 0.148, 1],
      ]) {
        this.rect(a * w, v - h * 0.045, (b - a) * w, h * 0.09, 5, "#ff002650");
        this.line(a * w, v, b * w, v, "#ef2848", 12);
        this.line(a * w, v, b * w, v, "#ffad32", 6);
        this.line(a * w, v, b * w, v, "#ffffff", 2);
      }
      this.line(m.gap * w, v, m.gap * w, h * 0.84, "#16f7b336", u * 0.127);
      this.orb(m.gap * w, v, u * 0.092, "#04cf8d2d", good, 4);
      this.mark(arrow, m.gap * w, v, u * 0.044, "#defff7");
      g.globalAlpha = 1;
    }
    if (m.objective && m.leg === 1 && !m.collected) {
      const xx = m.hoopX * w,
        yy = m.hoopY * h,
        r = u * (0.024 + 0.103 * m.hoopY);
      this.orb(xx, yy, r, "#ffaa003a", "#ad5c12", r * 0.225);
      this.orb(xx, yy, r, "transparent", "#ffcf22", r * 0.16);
      this.orb(xx, yy, r * 0.906, "transparent", "#fffeca", r * 0.04);
      this.mark(spark, xx + r * Math.cos(t * 4), yy + r * Math.sin(t * 4), r * 0.37, "#fffeb9");
      this.mark(arrow, xx, yy, r * 0.48, "#fffab4");
    }
    if (m.phase === "boss") {
      const live = m.left && (!m.right || m.x < m.bossX) ? -1 : m.right ? 1 : 0;
      const goalX = (m.bossX + live * m.port) * w;
      if (Math.abs(goalX - x) > m.span * w * 0.42) {
        const dir = Math.sign(goalX - x);
        this.mark(arrow, x + dir * d * 0.48, y, u * 0.032, navy, (dir * Math.PI) / 2);
        this.mark(arrow, x + dir * d * 0.48, y - 2, u * 0.027, gold, (dir * Math.PI) / 2);
      }
      const bossY = m.bossY * h,
        ww = m.bossWidth;
      // On a short landscape screen the old bar crossed the engine sights.
      // The radio is gone now, so use its space between lives and pause.
      const left = Math.min(w * 0.354, 154 * Math.min(1.16, u / 390)) + 22;
      const width = Math.min(w * 0.45, w - left - 83);
      const barX = Math.max(left, (w - width) * 0.5);
      this.rect(barX, 29, width, 10, 5, navy, "#eef4ff92");
      this.rect(barX + 2, 31, ((width - 4) * (m.left + m.right + m.core)) / m.bossTotal, 6, 3, red);
      for (const side of [-1, 0, 1]) {
        const active = side < 0 ? m.left : side > 0 ? m.right : !m.left && !m.right;
        const pos = side < 0 ? m.leftRing : side > 0 ? m.rightRing : { x: m.bossX * w, y: m.bossY * h };
        const px = pos.x,
          y = pos.y;
        if (!active) {
          if (side) {
            this.orb(px, y, ww * 0.075, "#021936df");
            for (let j = 0; j < 6; j++) {
              const q = (t * 0.92 + j * 0.157) % 1;
              this.orb(px + ww * 0.064 * Math.sin(q * 6), y - ww * q * 0.17, ww * (0.034 + 0.056 * q), "#2b1a2555");
            }
            this.glow(px, y, ww * 0.078, "#ff3c16ac");
          }
          continue;
        }
        const aligned = Math.abs(px - x) < m.span * w * 0.42;
        this.orb(px, y, ww * (0.089 + 0.009 * Math.sin(t * 9)), "#ffb30026", aligned ? good : gold, 3);
        this.mark(arrow, px, y + ww * 0.129, ww * 0.042, aligned ? good : gold);
      }
      if (m.warning >= 0) {
        for (const v of m.targets) {
          const xx = v * w;
          this.rect(xx - w * 0.039, bossY, w * 0.078, h - bossY, 10, "#ff24243e");
          this.line(xx, bossY, xx, h, "#ff705cbb", 2);
          this.mark(arrow, xx, h * 0.56, u * 0.028, "#ffca5f", Math.PI);
        }
      }
    }
    if (m.phase === "deck") {
      const sx = m.deckX * w;
      for (let i = 0; i < 3; i++) this.mark(arrow, sx, h * (0.55 + i * 0.081 - 0.04 * ((t * 2) % 1)), u * 0.05, good);
      this.orb(sx, h * 0.73, u * 0.096, "#41ff8259", good, 3);
      g.beginPath();
      g.arc(sx, h * 0.73, u * 0.108, -tau * 0.25, tau * (limit(m.lock / 0.84) - 0.25));
      g.strokeStyle = gold;
      g.lineWidth = 5;
      g.stroke();
    }
    for (const a of m.missiles) {
      const x = w * a.x,
        y = h * a.y,
        r = u * 0.022;
      this.line(x, y, x - a.dx * w * 0.09, y - a.dy * h * 0.09, "#fc301baf", r);
      this.orb(x, y, r * 1.13, red, "#781029", 2);
      this.orb(x, y, r * 0.62, "#ffed67", "#fff", 1);
    }
  }
  private sparks(dt: number) {
    const { g, w, h, u } = this;
    for (const a of this.shots) {
      if (a.ttl <= 0) continue;
      const k = limit(1 - a.ttl / 0.143),
        l = Math.max(0, k - 0.28);
      a.ttl -= dt;
      const x = w * (a.x + (a.u - a.x) * k),
        y = h * (a.y + (a.v - a.y) * k);
      const x2 = w * (a.x + (a.u - a.x) * l),
        y2 = h * (a.y + (a.v - a.y) * l);
      this.line(x, y, x2, y2, a.hot ? "#ffab22" : "#27dfff", u * 0.013);
      this.line(x, y, x2, y2, "#ffffff", u * 0.005);
    }
    for (const f of this.blasts) {
      if (f.age >= 1) continue;
      f.age += dt * 1.39;
      const x = f.x * w,
        y = f.y * h,
        r = u * f.scale,
        k = Math.min(1, f.age),
        fire = f.color.startsWith("#ff");
      g.globalAlpha = (1 - k) ** 1.5;
      const tint = fire ? "#ff5615" : f.color;
      this.glow(x, y, r * (1.4 + k), tint);
      this.orb(x, y, r * (0.39 + k * 1.27), "transparent", fire ? "#ffcd50" : "#f3ffff", 3);
      for (let i = 0; i < (this.tier >= 2 ? 5 : 9); i++) {
        const q = i * 2.4,
          xx = x + r * k * Math.cos(q),
          yy = y + r * k * Math.sin(q) - k * k * 0.42 * r;
        this.glow(xx, yy, r * 0.69, fire ? (i % 2 ? "#ffc73a" : "#ff7320") : f.color);
        this.orb(xx, yy, r * 0.34 * (1 - k), fire ? "#ffed9a" : "#eaffef");
      }
      this.glow(x, y, r * 0.73, "#ffffff");
      g.globalAlpha = 1;
    }
    for (const b of this.bits) {
      if (b.ttl <= 0) continue;
      b.ttl -= dt;
      b.x += (Math.cos(b.a) * b.v * dt * u) / w;
      b.y += (Math.sin(b.a) * b.v * dt * u) / h;
      b.v *= Math.exp(-dt * 3.5);
      g.globalAlpha = limit(b.ttl * 3);
      this.mark(spark, b.x * w, b.y * h, u * b.size, b.c, b.ttl * 5);
    }
    g.globalAlpha = 1;
    if (this.beat > 0) {
      const x = this.last * w,
        y = this.lastY * h,
        k = this.beat;
      this.beat -= dt;
      const color = this.ok ? good : red;
      g.globalAlpha = k;
      this.glow(x, y, u * 0.37, color + "a8");
      this.orb(x, y, u * (0.13 + (1 - k) * 0.21), "transparent", color, 6);
      if (!this.ok) {
        this.line(x - 20, y - 20, x + 20, y + 20, "#fff", 9);
        this.line(x + 20, y - 20, x - 20, y + 20, "#fff", 9);
      }
      g.globalAlpha = 1;
    }
  }
  private canopy = (() => {
    const image = document.createElement("canvas"),
      d = 320;
    image.width = d * 1.2;
    image.height = d * 0.5;
    const g = image.getContext("2d")!;
    g.translate(0.6 * d, d);
    for (let n = 0; n < 5; n++) {
      const a = Math.PI * (1 + n / 5),
        b = a + Math.PI / 5;
      const k = d * 0.56;
      g.beginPath();
      g.moveTo(Math.cos(a) * k, -k);
      g.lineTo(Math.cos(a) * k, -k + Math.sin(a) * d * 0.36);
      g.ellipse(0, -k, k, d * 0.36, 0, a, b);
      g.lineTo(Math.cos(b) * k, -k);
      g.quadraticCurveTo(((Math.cos(a) + Math.cos(b)) * k) / 2, -k - 0.072 * d, Math.cos(a) * k, -k);
      const canopy = g.createLinearGradient(0, -d * 0.57, 0, -d * 0.93);
      canopy.addColorStop(0, n % 2 ? "#ffc761" : "#af2707");
      canopy.addColorStop(0.5, n % 2 ? "#fffbd1" : "#ff620c");
      canopy.addColorStop(1, n % 2 ? "#ffffff" : "#ffdc61");
      g.fillStyle = canopy;
      g.fill();
    }
    return image;
  })();
  private mine(x: number, y: number, d: number) {
    for (let j = 0; j < 8; j++) {
      const a = (j * Math.PI) / 4;
      this.line(x, y, x + Math.cos(a) * d * 1.23, y + Math.sin(a) * d * 1.23, navy, d * 0.19);
    }
    this.orb(x, y, d, "#17284c", red, 2);
    this.orb(x, y, d * 0.78, "#375275", navy, 2);
    this.orb(x, y, d * 0.36, red, "#fff3cf", 1.5);
  }
  private cargo(m: Mission) {
    const { w, h, g, t, u } = this,
      r = m.round!,
      d = m.bubble;
    for (let i = 0; i < r.options.length; i++) {
      const x = m.px(i) * w,
        y = m.py(i) * h,
        lit = m.selected === i || (m.c.hintOn && r.target === r.options[i]);
      const edge = lit ? gold : "#d2ffff";
      g.save();
      g.translate(x, y);
      const approach = 0.83 + 0.17 * limit(m.age * 2.5);
      g.scale(approach, approach);
      if (m.cargo === 0) {
        for (const a of [-1, 1]) this.line(a * d * 0.54, -d * 0.57, a * d * 0.3, 0, navy, 1.6);
        g.drawImage(this.canopy, -0.6 * d, -d, 1.2 * d, 0.5 * d);
      } else if (m.cargo === 4) {
        for (const sign of [-1, 1]) {
          this.line(sign * d * 0.54, -d * 0.32, sign * d * 0.12, d * 0.54, "#02516f", 4);
          this.line(sign * d * 0.54, -d * 0.32, 0, -d * 0.69, sign < 0 ? gold : cyan, 6);
          this.line(
            sign * d * 0.11,
            d * 0.51,
            sign * d * 0.17 + Math.sin(t * 5 + i) * d * 0.08,
            d * 0.81,
            "#ff7849",
            3,
          );
        }
      } else if (m.cargo === 5) {
        this.mine(0, 0, d * 0.5);
      } else if (m.cargo === 6) {
        this.glow(0, 0, d * 0.74, "#44dfff80");
        for (const v of [-1, 1]) {
          this.line(-d * 0.32, v * d * 0.47, d * 0.32, v * d * 0.47, navy, d * 0.105);
          this.line(-d * 0.27, v * d * 0.47, d * 0.27, v * d * 0.47, cyan, d * 0.035);
        }
        this.orb(0, -d * 0.57, d * 0.055, gold);
      } else if (m.cargo === 1) {
        // Wake and rescue line.
        for (const a of [-1, 1]) this.line(a * d * 0.25, d * 0.54, a * d * 0.44, d * 1.01, "#c4ffff8a", 4);
        if (m.selected === i) this.line(0, 0, m.x * w - x, m.y * h - y, gold, 4);
      } else {
        for (let j = 0; j < 4; j++) {
          const a = t * 0.66 + j * Math.PI * 0.5;
          g.beginPath();
          g.arc(0, 0, d * 0.598, a, a + 1.1);
          g.lineWidth = 4;
          g.strokeStyle = lit ? gold : "#ff4e34";
          g.stroke();
        }
      }
      const painted = r.mode === "w2p" && r.options[i].emoji && !picFailed(r.options[i].emoji) && !r.ink;
      if (!painted) {
        this.orb(0, 3, d * 0.538, "#002f54ad");
        this.orb(0, 0, d * 0.527, lit ? "#fffcc9" : "#f9fffded", navy, 3);
        this.orb(0, 0, d * 0.495, "transparent", edge, lit ? 5 : 2);
      } else {
        this.glow(0, 0, d * 0.69, lit ? "#ffed4bff" : "#eaffffdf");
        if (m.cargo === 0) {
          this.line(-d * 0.31, d * 0.37, d * 0.31, d * 0.37, navy, d * 0.092);
          this.line(-d * 0.3, d * 0.352, d * 0.3, d * 0.352, gold, d * 0.046);
          for (const a of [-1, 1]) this.line(a * d * 0.33, d * 0.37, a * d * 0.434, -d * 0.33, "#123455", 1.5);
        }
        if (lit) this.orb(0, 0, d * 0.526, "#ffffbb30", gold, 4);
      }
      m.c.item(g, r.options[i], r.mode, 0, 0, d * (painted ? 0.876 : 0.72), {
        box: d * 0.87,
        bare: true,
        hl: lit ? 1 : 0,
      });
      if (m.steered && m.selected < 0 && m.aim === i)
        this.mark(arrow, 0, d * (0.65 + 0.031 * Math.sin(t * 6)), d * 0.127, navy);
      if (m.steered && m.selected < 0 && m.aim === i)
        this.mark(arrow, 0, d * (0.64 + 0.031 * Math.sin(t * 6)), d * 0.104, gold);
      g.restore();
    }
    const p = m.prompt;
    if (!p) return;
    const txt = p.es || p.sub || (m.age > 2.8 && !lineHeard() && voicePhase() === "idle" ? p.say : "");
    const y = h > w ? Math.max(90, h * 0.16) : Math.max(30, u * 0.088);
    const px = h > w ? w * 0.5 : w * 0.5 + Math.min(0.171 * w, 132);
    if (txt) {
      const width = Math.min((h > w ? 0.44 : 0.225) * w, 208);
      this.rect(px - width / 2, y - 17, width, 34, 16, navy + "eb", "#b7faff");
      this.text(txt, px, y, 21, "white", width - 15);
    } else if (p.emoji) {
      this.orb(px, y + 7, 25, "white");
      drawPic(g, p.emoji, px, y + 7, 43);
    }
    if (m.selected >= 0 && m.gunRun) {
      const x = m.px(m.selected) * w,
        y = m.py(m.selected) * h;
      for (const s of [-1, 1]) {
        this.line(m.x * w + s * m.craft * 0.214, m.y * h, x, y, "#ff8c0eab", 9);
        this.line(m.x * w + s * m.craft * 0.214, m.y * h, x, y, "#ffffbb", 3);
      }
      this.glow(x, y, d * 0.41, "#ffe485b3");
    }
    if (!m.callNo || m.selected >= 0) return;
    if ((m.callNo === 1 && m.age > 0.88) || m.age > 5) {
      // A ripple on each supply shows the gesture without giving away the answer.
      const k = (t * 1.32) % 1;
      for (let i = 0; i < r.options.length; i++) {
        g.globalAlpha = 1 - k;
        this.orb(m.px(i) * w, m.py(i) * h, d * (0.52 + k * 0.113), "transparent", "#fff", 3);
      }
      g.globalAlpha = 1;
    }
  }
  private upgrade(m: Mission) {
    const { w, h, u } = this,
      r = u * 0.094;
    const y = h * (0.23 + 0.44 * limit(m.age / 2.8));
    for (const side of [-1, 1]) {
      const x = w * (0.5 + 0.227 * side);
      const chosen = (m.x - 0.5) * side > 0.085;
      const color = side < 0 ? cyan : gold;
      this.glow(x, y, r * 1.68, side < 0 ? "#17eeffbe" : "#ffbb44be");
      this.orb(x, y, r, navy, color, chosen ? 5 : 2);
      this.mark(side < 0 ? shield : bolt, x, y, r * 0.64, color);
      this.mark(arrow, x, y + r * 1.39, r * 0.34, color, Math.PI);
    }
  }
  private encounter(m: Mission) {
    const { w, h, u, g, t } = this;
    const x = m.objectiveX * w,
      y = m.objectiveY * h,
      r = u * 0.09;
    const near = Math.abs(m.x - m.objectiveX) < (m.task === "mines" ? 0.147 : m.task === "raid" ? 0.113 : 0.125);
    const color = near ? good : gold;
    const compact = w / h < 1.3;
    const size = Math.min(w * (compact ? 0.52 : 0.39), 243),
      top = compact ? Math.max(104, h * 0.16) : 31;
    const left = w * 0.5 - size / 2;
    this.rect(left, top - 10, size, 23, 11, navy + "d9", "#daffff8c");
    for (let i = 0; i < m.sectionSlots; i++) {
      const bx = left + ((i + 0.5) * size) / m.sectionSlots;
      this.orb(
        bx,
        top + 1,
        Math.min(5, (size / m.sectionSlots) * 0.31),
        i < m.successes ? good : i === m.checkpoint ? gold : "#597491",
        i < m.required ? "#ebfbff" : "",
      );
    }
    if (m.charge === 1) {
      this.mark(spark, x, y, r * 0.64, good, t);
      return;
    }
    if (m.task === "mines") {
      for (let j = 0.055; j < 1; j += 0.128) if (Math.abs(j - m.objectiveX) > 0.148) this.mine(j * w, y, u * 0.047);
    }
    if (m.task === "current") {
      for (let k = 0; k < 9; k++) {
        const time = m.age + k * 0.18;
        const px = (0.5 + 0.29 * Math.sin(time * 0.73 + m.sector) * Math.cos(time * 0.29)) * w;
        this.mark(arrow, px, h * (0.71 - k * 0.053), u * (0.052 - 0.003 * k), k === 0 ? gold : "#64ffedad");
      }
    }
    if (m.task === "twin") {
      this.orb(w - x, y, r * 0.67, "#2000369a", red, 3);
      this.mine(w - x, y, r * 0.4);
    }
    if (m.task === "flare") {
      this.glow(x, y, r * 1.6, "#ff8d2cce");
      this.mark(spark, x, y, r, "#fff39d", t * 2);
    }
    if (m.task === "buoys" || m.task === "twin") {
      for (const sign of [-1, 1]) {
        this.line(x + sign * r, y + r * 0.48, x + sign * r, y - r * 0.86, navy, 7);
        this.line(x + sign * r, y + r * 0.24, x + sign * r, y - r * 0.86, cyan, 3);
        this.orb(x + sign * r, y - r * 0.86, r * 0.17, gold, navy, 1.5);
      }
    }
    if (m.task === "lifeline") {
      this.orb(x, y, r * 0.57, "transparent", "#fff6dc", 7);
      for (let i = 0; i < 4; i++) {
        const a = i * Math.PI * 0.5;
        this.orb(x + r * 0.57 * Math.cos(a), y + r * 0.57 * Math.sin(a), 4, "#fa4d32");
      }
      if (near) this.line(x, y, m.x * w, m.y * h, "#98ffe7", 3);
    }
    if (m.armed || m.task === "lifeline") {
      this.orb(x, y, r * 1.28, "transparent", navy + "a6", 5);
      g.beginPath();
      g.arc(x, y, r * 1.28, -Math.PI / 2, -Math.PI / 2 + tau * Math.max(0.01, m.charge));
      g.strokeStyle = color;
      g.lineWidth = 4;
      g.stroke();
    }
    if (!m.armed || !near) {
      this.orb(x, h * 0.68, r, "#70fff123", color, 2);
      this.mark(arrow, x, h * 0.68, r * 0.45, color);
    }
    if (!near) {
      const s = Math.sign(x - m.x * w);
      this.mark(arrow, m.x * w + s * r * 1.68, m.y * h - u * 0.05, r * 0.42, navy, (s * Math.PI) / 2);
      this.mark(arrow, m.x * w + s * r * 1.68, m.y * h - u * 0.056, r * 0.38, gold, (s * Math.PI) / 2);
    }
  }
  private stats(m: Mission) {
    const { w, h, u } = this,
      hud = m.hud,
      s = Math.min(u / 390, 1.4),
      z = Math.min(s, 1.16),
      y = 13;
    const ww = Math.min(w * 0.354, 154 * z);
    this.rect(12, y, ww, 44 * z, 16, navy + "df", "#ffffff80");
    for (let i = 0; i < hud.maxLives; i++) {
      const x = 22 + (ww * 0.43 * (i + 0.35)) / hud.maxLives;
      this.mark(heart, x, y + 15 * z, 0.94 * z, i < hud.lives ? red : "#6c879c");
    }
    this.text(hud.progress + " / " + hud.goal, 12 + ww * 0.758, y + 15 * z, 16 * z, "white", ww * 0.42);
    const len = (ww - 17) / hud.goal;
    for (let i = 0; i < hud.goal; i++)
      this.rect(21 + i * len, y + 30 * z, len - 2, 6 * z, 2, i < hud.progress ? gold : "#69859e");
    if (m.objective) {
      const len = m.quota,
        wide = Math.min(w * 0.5, 275),
        cx = w / 2;
      const y = wide / 2 + ww + 18 > cx ? Math.max(38 + 69 * z, h * 0.14) : 38;
      this.rect(cx - wide * 0.5, y - 15, wide, 30, 15, navy + "da", "#eaffff88");
      for (let i = 0; i < len; i++) {
        const px = cx + ((i - (len - 1) * 0.5) * (wide - 24)) / len;
        const filled = i < m.stageHits;
        if (m.leg === 2) this.mark(arrow, px, y, Math.min(7, wide / 32), filled ? gold : "#89a2c1", Math.PI);
        else this.orb(px, y, 6, filled ? gold : "transparent", m.leg === 3 ? good : gold, 2);
      }
    }
    // Keep the weapon and score beside the life counter, clear of the thumb.
    const a = 12,
      top = y + 44 * z + 5;
    this.rect(a, top, ww, 25 * z, 12, navy + "cf", "#bbffef88");
    for (let i = 0; i < 4; i++) {
      this.rect(a + z * (10 + i * 10), top + 5 * z, 6 * z, 15 * z, 3, i < m.rank ? gold : "#547187");
    }
    this.mark(spark, a + ww * 0.54, top + 12 * z, 9 * z, cyan);
    this.text(String(m.kills), a + ww * 0.76, top + 12.5 * z, 15 * z, "white", ww * 0.28);
    for (let i = 0; i < m.banked; i++) this.orb(a + ww + 9 + i * 12, top + 12 * z, 5, cyan, navy, 1.2);
  }
  draw(m: Mission, dt: number) {
    const { g, w, h, u } = this;
    this.t += dt;
    g.clearRect(0, 0, w, h);
    g.lineCap = "round";
    this.air(m);
    if (m.phase === "operation") this.encounter(m);
    if (m.phase === "upgrade") this.upgrade(m);
    if (m.echo) {
      const x = w * 0.81,
        y = Math.max(100, h * 0.21),
        d = Math.min(70, u * 0.167);
      this.orb(x, y, d * 0.54, "#eeffff", gold, 2);
      drawPic(g, m.echo.emoji, x, y, d * 0.89);
    }
    if (m.pulse > 0)
      this.orb(m.x * w, m.y * h, u * (0.13 + 0.94 * (1 - m.pulse / 0.48)), "transparent", cyan, 1 + 7 * m.pulse);
    this.sparks(dt);
    if (m.flash > 0) {
      g.fillStyle = "rgba(255,15,30," + m.flash + ")";
      g.fillRect(0, 0, w, h);
      m.flash -= dt;
    }
    if (m.round) this.cargo(m);
    if (this.failed && m.session.correcting && !m.correction) {
      const { r, i } = this.failed,
        x = this.last * w,
        y = this.lastY * h;
      this.orb(x, y, m.bubble * 0.56, "#fff3e4", red, 6);
      m.c.item(g, r.options[i], r.mode, x, y, m.bubble * 0.81, { bare: true, box: m.bubble * 0.88 });
    }
    this.stats(m);
    if (m.correction) {
      const d = u * 0.62,
        c = m.correction;
      this.rect(0, 0, w, h, 0, "#021834aa");
      this.rect((w - d) / 2, (h - d) / 2, d, d, d * 0.124, "#fff", good, 7);
      if (c.emoji) drawPic(g, c.emoji, w / 2, h / 2 - d * 0.071, d * 0.68);
      else this.text(c.en, w / 2, h / 2 - d * 0.08, clampText(c.en, d * 0.14), navy, d * 0.86);
      this.text(c.es, w / 2, h / 2 + d * 0.341, d * 0.129, "#065b58", d * 0.92);
    }
  }
}
