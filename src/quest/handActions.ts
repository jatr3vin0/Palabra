import { paintHero, POSES, type HeroPose, type HeroLook } from "./hero";
import { artPic, drawArt } from "./art";
import atlas from "./data/pictos-atlas.json";
import { checkedCell, picWanted } from "./pictos";

export function objectCell(name: keyof typeof atlas) {
  const [key, i] = atlas[name];
  const cell = checkedCell(String(key), i);
  if (!cell) picWanted("pic:" + key + ":" + i);
  return cell;
}
export function ease(v: number, a: number, b: number) {
  const n = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return n * n * (3 - 2 * n);
}
// Pivot painted cutouts around the joints in the 320px source sheets.
export function handAction(g: CanvasRenderingContext2D, word: "toca" | "abre" | "barre" | "cierra", L: HeroLook, time: number) {
  const K = 150 / 290,
    e = ease,
    u = (time % 2.4) / 2.4;
  let ready = true;
  g.scale(K, K);
  g.translate(-211, -311);
  function pose(p: HeroPose) {
    g.save();
    g.translate(160, 311);
    g.scale(1 / K, 1 / K);
    if (!paintHero(g, p, L, time, true)) ready = false;
    g.restore();
  }
  function around(x: number, y: number, r: number, fn: () => void) {
    g.save();
    g.translate(x, y);
    g.rotate(r);
    g.translate(-x, -y);
    fn();
    g.restore();
  }
  // These masks only isolate painted pieces of the sheets, as in hero.ts greet.
  function crop(points: number[], fn: () => void, invert = false) {
    g.save();
    g.beginPath();
    if (invert) g.rect(-600, -600, 1600, 1600);
    for (let i = 0; i < points.length; i += 2) i ? g.lineTo(points[i], points[i + 1]) : g.moveTo(points[i], points[i + 1]);
    g.closePath();
    g.clip("evenodd");
    fn();
    g.restore();
  }
  function art(name: string, x: number, y: number, h: number, rot = 0, alpha = 1, at = 0.5) {
    if (!drawArt(g, name, x, y, h, { rot, alpha, at })) ready = false;
  }
  function touch(u: number) {
    const f = u < 0.5 ? u * 2 : (u - 0.5) * 2;
    const tap = e(f, 0.1, 0.41) - e(f, 0.58, 0.88);
    const impact = e(f, 0.39, 0.48) - e(f, 0.53, 0.69);
    const height = u < 0.5 ? 0.075 : 0.59;
    const a = height + 0.48 * (1 - tap);
    const hand: [number, number] = [181, 108],
      dx = 70,
      dy = -87;
    const x = hand[0] + dx * Math.cos(height) - dy * Math.sin(height);
    const y = hand[1] + dx * Math.sin(height) + dy * Math.cos(height);
    const fade = u < 0.5 ? 1 - e(f, 0.89, 1) : e(f, 0, 0.08);
    art(u < 0.5 ? "star" : "ballred", x + (u < 0.5 ? 34 : 39) + 4 * impact, y - 6, 94, impact * 0.13, fade);
    const arm = [182, 101, 193, 88, 198, 83, 217, 47, 250, 1, 284, 8, 295, 105, 197, 130, 191, 128, 186, 124, 181, 119, 180, 107];
    const head = [12, 34, 65, -6, 209, -6, 199, 73, 189, 89, 170, 101, 147, 103, 102, 93, 69, 131, 4, 145];
    crop([190, 87, 197, 81, 213, 33, 253, 1, 284, 8, 295, 105, 189, 134], () => crop(head, () => pose(POSES.point), true), true);
    if (L.who === "girl") crop(head, () => pose(POSES.point));
    else around(151, 100, 0.21 * e(u, 0.41, 0.58) + 0.035 * (1 - tap), () => crop(head, () => pose(POSES.point)));
    around(...hand, a, () => crop(arm, () => pose(POSES.point)));
    art("e-sparkles", x, y - 10, 40, -0.2, impact);
  }
  function openChest(u: number) {
    const bend = e(u, 0.08, 0.29) - e(u, 0.42, 0.72),
      open = e(u, 0.36, 0.68);
    const c = artPic("art/chest"),
      o = artPic("art/chestopen");
    if (!c || !o) {
      ready = false;
      return;
    }
    const x = 191,
      y = 147;
    g.save();
    g.translate(x, y);
    g.scale(0.62, 0.62);
    if (open < 0.01) g.drawImage(c, 0, 0);
    else {
      crop([0, 102, 184, 130, 280, 95, 284, 285, 0, 285], () => g.drawImage(o, 0, -24));
      g.save();
      g.globalAlpha = e(open, 0.14, 0.6);
      crop([0, 103, 184, 132, 280, 96, 288, -26, 0, -26], () => g.drawImage(o, 0, -24));
      g.restore();
      if (open < 0.84) {
        g.save();
        g.globalAlpha = 1 - e(open, 0.48, 0.84);
        around(267, 88, open * 0.34, () => crop([0, 0, 291, 0, 291, 95, 190, 135, 0, 106], () => g.drawImage(c, 0, 0)));
        g.restore();
      }
    }
    g.restore();
    const back = [165, 176, 177, 160, 201, 164, 265, 188, 262, 240, 229, 223, 212, 208, 195, 202, 179, 202];
    const front = [
      124, 183, 134, 169, 152, 172, 161, 188, 181, 204, 199, 200, 209, 204, 204, 213, 220, 217, 214, 239, 183, 232, 167, 214, 157, 226,
      152, 224,
    ];
    const rot = 0.11 * bend - 0.73 * open + 0.14 * e(u, 0.75, 0.96);
    // Leave the shoulders and the whole dress in place, pivot at the elbows.
    crop(
      [133, 197, 151, 177, 166, 188, 173, 183, 189, 172, 201, 164, 265, 188, 266, 260, 191, 256, 166, 220, 156, 225],
      () => pose(POSES.lift),
      true,
    );
    g.save();
    g.translate(10, -4);
    crop([124, 194, 140, 195, 149, 211, 157, 223, 162, 235, 142, 233, 127, 219], () => pose(POSES.lift));
    g.restore();
    around(183, 179, rot, () => crop(back, () => pose(POSES.lift)));
    around(145, 185, rot, () => crop(front, () => pose(POSES.lift)));
    art("e-sparkles", 306, 172, 61, -0.2, e(u, 0.55, 0.69) - e(u, 0.82, 0.99));
  }
  function sweep(u: number) {
    const f = (u * 2) % 1,
      move = e(f, 0.1, 0.61) - e(f, 0.68, 0.99),
      lift = e(f, 0.61, 0.75) - e(f, 0.86, 1);
    const leaf = objectCell("hoja"),
      brush = objectCell("la_escoba"),
      braid = L.who === "girl" ? artPic("pose/braid") : null;
    if (!leaf || !brush || (L.who === "girl" && !braid)) {
      ready = false;
      return;
    }
    const lean = 0.012 + 0.092 * move;
    const hip: [number, number] = [154, 174];
    const arm = [
      96, 126, 108, 119, 121, 125, 131, 138, 147, 149, 171, 150, 180, 146, 198, 146, 206, 149, 208, 162, 202, 169, 197, 169, 179, 167,
      176, 170, 171, 183, 132, 178, 110, 161, 96, 149,
    ];
    const ax = 0.66 - (u < 0.5 ? 0.44 : 0.71) * move;
    const d = 166;
    const front = Math.asin((307 - d * Math.cos(ax) - 12 * lift - 130) / Math.hypot(80, 21)) - Math.atan2(21, 80);
    const dist = [80, 21];
    function pt(x: number, y: number, angle: number) {
      return [x + dist[0] * Math.cos(angle) - dist[1] * Math.sin(angle), y + dist[0] * Math.sin(angle) + dist[1] * Math.cos(angle)];
    }
    function swing(x: number, y: number, a: number) {
      g.save();
      g.translate(x, y);
      g.rotate(a);
      g.translate(-112, -137);
      crop(arm, () => pose(POSES.pull));
      g.restore();
    }
    const top = pt(146, 130, front);
    const bx = top[0] + d * Math.sin(ax);
    const projX = top[0] - 185,
      projY = top[1] - 132;
    const z = projX * Math.sin(ax) + projY * Math.cos(ax);
    const len = Math.sqrt(z * z + 80 ** 2 + 21 ** 2 - projX ** 2 - projY ** 2) - z;
    const far = Math.atan2(projY + len * Math.cos(ax), projX + len * Math.sin(ax)) - Math.atan2(21, 80);
    const limit = u < 0.5 ? 257 : 217;
    // Each leaf only travels after the bristles have reached its position.
    for (let j = 0; j < 8; j++) {
      const x0 = 234 + 10 * j,
        y0 = 287 + (j % 3) * 7;
      const edge = (f < 0.625 ? bx : limit) - 16;
      const x = Math.min(u < 0.5 ? x0 : Math.min(x0, 241 + j * 3), edge + j * 3);
      const travel = (x0 - x) / 85;
      g.save();
      g.translate(x, y0 - 6 * travel * Math.sin(travel * 4));
      g.rotate(j * 1.75 + travel * 3);
      g.drawImage(leaf, -15, -11, 30, 23);
      g.restore();
    }
    function broom() {
      const im = brush!;
      g.save();
      g.translate(top[0], top[1]);
      g.rotate(-ax);
      // Move painted straw and shaft together. Repeat a crop of the straight shaft.
      const place = (offset: number) => {
        g.save();
        g.translate(0, offset);
        g.scale(0.54, 0.54);
        g.rotate(-0.621);
        g.translate(-132, -141);
        g.drawImage(im, 0, 0, 256, 256);
        g.restore();
      };
      place(d - 65);
      for (let off = d - 79; off >= 54; off -= 25) {
        g.save();
        g.beginPath();
        g.rect(-17, off - 65, 34, 40);
        g.clip();
        place(off);
        g.restore();
      }
      g.save();
      g.beginPath();
      g.rect(-16, -43, 32, 69);
      g.clip();
      place(58);
      g.restore();
      g.restore();
    }
    if (braid) {
      around(...hip, lean, () => {
        g.save();
        g.translate(136, 75);
        g.rotate(0.66 + 0.1 * Math.sin(time * 7));
        g.drawImage(braid, -14, 0, 28, 84);
        g.restore();
      });
    }
    swing(185, 132, far);
    // Original standing robe and feet. Reuse the lowered head from dig.
    crop([133, 165, 183, 165, 190, 193, 195, 225, 222, 328, 94, 330, 119, 230, 126, 213, 131, 184], () => pose(POSES.idle));
    around(...hip, lean, () => {
      crop([128, 115, 145, 99, 176, 99, 187, 112, 188, 170, 183, 176, 129, 176, 131, 144], () => pose(POSES.point));
      g.save();
      g.translate(-31, -36);
      crop([134, 57, 164, 32, 264, 18, 309, 133, 213, 166, 189, 153, 177, 147, 171, 132, 169, 118, 152, 113, 139, 109], () =>
        pose(POSES.dig),
      );
      g.restore();
    });
    broom();
    g.save();
    g.translate(185, 132);
    g.rotate(far);
    g.translate(-112, -137);
    crop([171, 149, 182, 146, 199, 146, 207, 151, 206, 163, 200, 169, 185, 168, 170, 163], () => pose(POSES.pull));
    g.restore();
    swing(146, 130, front);
  }

  if (word === "barre") sweep(u);
  else if (word === "toca") touch(u);
  else openChest(word === "abre" ? u : 1 - u);
  return ready;
}
