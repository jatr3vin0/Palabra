import { oval, line } from "./field";

// Bake the dust clouds and distant stars once. Only nearby stars scroll at flight speed.
export function galaxy(hue: number) {
  const sky = document.createElement("canvas");
  sky.width = 720;
  sky.height = 1100;
  const g = sky.getContext("2d")!;
  g.fillStyle = "#06051c";
  g.fillRect(0, 0, 720, 1100);
  let seed = 736;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  g.globalCompositeOperation = "lighter";
  for (let j = 0; j < 3200; j++) {
    const t = rand(),
      s = rand(),
      spread = s * s * 400;
    const x = 760 * t + (rand() - 0.5) * spread * 2,
      y = 1000 - 900 * t + Math.sin(t * 9) * 90 + (rand() - 0.5) * spread * 2;
    const radius = 6 + rand() ** 3 * 145;
    const dust = g.createRadialGradient(x, y, 0, x, y, radius);
    const color = (hue + 80 * t + rand() * 42) % 360;
    dust.addColorStop(
      0,
      "hsla(" + color + ",90%,54%," + (0.01 + rand() * 0.032) + ")",
    );
    dust.addColorStop(1, "transparent");
    g.fillStyle = dust;
    g.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }
  for (let i = 0; i < 1750; i++) {
    const x = rand() * 720,
      y = rand() * 1100,
      r = rand() ** 6 * 1.45 + 0.28;
    oval(g, x, y, r, r, i % 3 ? "#dadbffb0" : "#ffa5dbb0");
    if (i % 41 === 0) {
      line(g, x - 5, y, x + 5, y, "#edbbff88", 1);
      line(g, x, y - 7, x, y + 7, "#acdbffbb", 1);
    }
  }
  g.globalCompositeOperation = "source-over";
  const rim = g.createRadialGradient(730, 712, 60, 730, 712, 208);
  rim.addColorStop(0, "#080621");
  rim.addColorStop(0.85, "#211344");
  rim.addColorStop(0.975, "#8945a3");
  rim.addColorStop(1, "#ffb1cf");
  g.fillStyle = rim;
  g.beginPath();
  g.arc(730, 712, 208, 0, Math.PI * 2);
  g.fill();
  for (let j = 0; j < 26; j++)
    oval(
      g,
      646 + rand() * 170,
      600 + rand() * 243,
      rand() * 48,
      rand() * 12,
      "#100a3233",
    );
  return sky;
}

// Symmetric armour panels, intakes, glass and individual engine plumes.
export function sprite(kind: number) {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 256;
  const g = cv.getContext("2d")!;
  g.translate(128, 128);
  g.scale(2, 2);
  const tint = ["#18e3ff", "#ffb233", "#ee477d", "#56e8c9", "#f76f42"][kind];
  const trim = ["#3153bd", "#b34747", "#78277c", "#116ba2", "#892b75"][kind];
  function plate(color: string, ...xy: number[]) {
    g.beginPath();
    for (let i = 0; i < xy.length; i += 2) g.lineTo(xy[i], xy[i + 1]);
    g.closePath();
    g.fillStyle = color;
    g.fill();
    g.strokeStyle = "#100c36";
    g.lineWidth = 1.4;
    g.stroke();
  }
  const metal = g.createLinearGradient(-18, 0, 18, 0);
  ["#302661", tint, "#fff9e7", tint, trim].forEach((c, i) =>
    metal.addColorStop(i / 4, c),
  );
  for (let side = -1; side <= 1; side += 2) {
    g.save();
    g.scale(side, 1);
    if (kind === 0) {
      plate(
        trim,
        4,
        -23,
        19,
        0,
        40,
        12,
        49,
        -15,
        55,
        30,
        29,
        26,
        14,
        42,
        3,
        31,
      );
      plate("#e4edff", 6, -14, 47, 18, 24, 14, 13, 27);
      plate(tint, 27, 10, 44, -14, 49, 17);
      plate("#ff984b", 31, 4, 35, -32, 41, 6, 37, 21);
      plate("#4457a8", 12, 13, 23, 21, 21, 39, 13, 39);
    } else {
      const tip = kind === 1 ? -41 : kind === 2 ? 18 : kind === 3 ? -12 : -26;
      plate(trim, 8, 15, 29, -22, 55, tip, 49, 12, 29, 34, 11, 22);
      plate(tint, 11, 4, 26, -26, 55, tip, 39, 0, 26, 14);
      plate("#fff0b2", 18, -5, 31, -30, 51, tip, 31, -12);
      plate(tint, 18, 14, 48, 9, 30, 25);
      plate(trim, 9, -9, 24, 19, 17, 39, 14, 21);
      oval(g, 35, 1, 7, 7, "#231845");
      oval(g, 35, 1, 4, 4, "#ffe889");
      if (kind === 4) {
        plate("#e4d7ff", 31, 11, 53, 0, 46, 32, 39, 39);
        oval(g, 40, 25, 4, 7, "#ff5259");
      }
    }
    g.restore();
  }
  if (kind === 0) plate("#bedafa", 0, -57, 17, -3, 12, 33, -12, 33, -17, -3);
  oval(g, 0, 0, 18, kind ? 26 : 32, "#131437");
  g.fillStyle = metal;
  g.beginPath();
  g.ellipse(0, 0, 16, kind ? 24 : 30, 0, 0, Math.PI * 2);
  g.fill();
  oval(g, 0, -3, 12, 17, "#191334");
  oval(g, 0, -6, 9, 12, kind ? "#ff665b" : "#06d6fd");
  oval(g, -2, -11, 5, 5, "#fff8e9");
  if (kind) plate("#ffc964", 0, 37, -8, 17, 0, 21, 8, 17);
  return cv;
}
