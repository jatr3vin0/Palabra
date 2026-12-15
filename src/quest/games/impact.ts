import type { GameCtx } from "../engine";
// A short additive core, two pressure rings and rotating beveled debris.
// Reuse all trajectories across impacts. Do not obscure the next move.
export function impact(c: GameCtx) {
  const reduced = typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const rays = Array.from({ length: 32 }, (_, i) => ({
    x: Math.cos(i * 2.4),
    y: Math.sin(i * 2.4),
    v: 100 + ((i * 67) % 160),
  }));
  let age = 1,
    x = 0,
    y = 0,
    positive = false,
    big = false;
  function fire(ok: boolean, X: number, Y: number) {
    age = 0;
    x = Math.min(655, Math.max(65, X));
    y = Math.max(280, Math.min(890, Y));
    positive = ok;
    big = !ok || c.progress === c.goal || c.progress % 3 === 0;
  }
  let verdict = "",
    endAge = 0;
  function showResult(win: boolean) {
    if (verdict) return;
    verdict = win ? "¡VICTORIA!" : "FIN DEL INTENTO";
    fire(win, 360, 530);
    big = true;
  }
  const finish = c.finish;
  c.finish = (ok) => {
    if (c.over) return;
    finish.call(c, ok);
    showResult(ok);
  };
  const hit = c.hurt;
  c.hurt = (X, Y) => {
    if (!c.over) {
      const life = c.lives;
      hit.call(c, X, Y);
      if (c.over) showResult(false);
      else fire(c.lives === life, X, Y);
    }
  };
  return {
    fire,
    tick(dt: number) {
      if (c.over && !verdict) showResult(c.lives > 0 && c.progress >= c.goal);
      if (verdict) endAge += dt;
      age += dt;
    },
    draw(g: CanvasRenderingContext2D) {
      if (verdict) {
        const grow = reduced ? 1 : Math.min(1, endAge * 8);
        g.save();
        g.translate(360, 520);
        g.scale(grow, grow);
        g.fillStyle = positive ? "#06493ef5" : "#550e29f5";
        g.beginPath();
        g.moveTo(-313, -60);
        g.lineTo(313, -60);
        g.lineTo(282, 60);
        g.lineTo(-282, 60);
        g.closePath();
        g.fill();
        g.strokeStyle = positive ? "#78ffdb" : "#ff9875";
        g.lineWidth = 6;
        g.stroke();
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.font = "900 48px system-ui";
        g.fillStyle = "#fff";
        g.fillText(verdict, 0, 0, 525);
        g.restore();
        if (age >= 0.8) return;
      }
      if (age >= 0.8) return;
      const u = age / 0.8,
        d = 1 - u,
        r = (big ? 1 : 0.65) * (1 - d * d * d);
      g.save();
      g.translate(x, y);
      g.globalAlpha = d * d;
      g.strokeStyle = positive ? "#35ffce" : "#ff4531";
      g.lineWidth = 10 * d + 2;
      if (!reduced) {
        g.beginPath();
        g.arc(0, 0, r * 180, 0, 6.284);
        g.stroke();
        g.globalCompositeOperation = "lighter";
        g.fillStyle = positive ? "#26a184" : "#ff4a0c";
        g.beginPath();
        g.arc(0, 0, r * 99 * d, 0, 6.284);
        g.fill();
        g.globalCompositeOperation = "source-over";
        for (let i = 0; i < rays.length; i++) {
          const a = rays[i];
          g.save();
          g.translate(a.x * r * a.v, a.y * r * a.v + u * u * 140);
          g.rotate(i + u * 8);
          g.fillStyle = i % 3 ? "#ffce53" : positive ? "#0ccfa8" : "#fb3934";
          g.fillRect(-4, -9, 8, 18);
          g.fillStyle = "#fff7ce";
          g.fillRect(-4, -9, 3, 14);
          g.restore();
        }
      }
      if (verdict) {
        g.restore();
        return;
      }
      g.globalAlpha = d;
      g.beginPath();
      g.arc(0, -60, 31, 0, 6.284);
      g.fillStyle = "#101937";
      g.fill();
      g.lineWidth = 5;
      g.stroke();
      g.strokeStyle = "#fff";
      g.beginPath();
      if (positive) {
        g.moveTo(-16, -62);
        g.lineTo(-4, -48);
        g.lineTo(17, -73);
      } else {
        g.moveTo(-12, -72);
        g.lineTo(12, -48);
        g.moveTo(-12, -48);
        g.lineTo(12, -72);
      }
      g.stroke();
      g.restore();
    },
  };
}
