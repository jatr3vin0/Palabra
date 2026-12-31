// Alternate performances for this adventure only. Scripture and vocabulary
// still use the original verified Palabra recordings.
import { crossing as L } from "../spoken";
export const guideUrl = "/secret/guide-a7139b18.mp3";
const timing = {
  go: [0.0, 1.088],
  break: [1.188, 1.432],
  follow: [2.72, 1.452],
  nice: [4.272, 1.152],
  scroll: [5.524, 1.172],
  warning: [6.796, 1.032],
  block: [7.928, 0.992],
  jump: [9.02, 0.942],
  duck: [10.062, 1.092],
  run: [11.254, 0.882],
  hit: [12.236, 1.002],
  question: [13.338, 1.802],
  door: [15.24, 1.122],
  victory: [16.462, 1.562],
  fail: [18.124, 1.872],
  keyRed: [20.096, 1.652],
  treasure: [21.848, 1.752],
  unlock: [23.7, 1.922],
  order: [25.722, 2.012],
  key: [27.834, 1.322],
  beast: [29.256, 1.222],
} as const;
export const takesByText = new Map<string, readonly [number, number]>();
for (const k of Object.keys(timing) as (keyof typeof timing)[]) {
  takesByText.set(k === "beast" ? "!" + L.warning : L[k], timing[k]);
}
