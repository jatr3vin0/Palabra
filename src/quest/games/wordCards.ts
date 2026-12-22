import type { GameCtx, Round } from "../engine";
import { pictogramReady } from "../pictos";
import type { G } from "./field";

const modes = { w2p: 0, p2w: 1, w2e: 2, e2w: 3 };
const light = [{ hl: 0 }, { hl: 1 }];

export function wordCards(c: GameCtx) {
  const words = new WeakMap<Round["target"], Map<number, HTMLCanvasElement>>();
  return (g: G, word: Round["target"], mode: Round["mode"], x: number, y: number, size: number, lit = 0) => {
    let cards = words.get(word);
    let key = size * 8 + modes[mode] * 2 + lit;
    let tile = cards?.get(key);
    if (!tile && mode === "w2p" && !pictogramReady(word.emoji)) {
      mode = "w2e";
      key = size * 8 + modes.w2e * 2 + lit;
      tile = cards?.get(key);
    }
    if (!tile && typeof document !== "undefined") {
      const image = document.createElement("canvas");
      image.width = 530; image.height = 288;
      const ctx = image.getContext("2d");
      if (ctx) {
        ctx.setTransform(2, 0, 0, 2, 0, 0);
        c.item(ctx, word, mode, 132.5, 72, size, light[lit]);
        if (!cards) { cards = new Map(); words.set(word, cards); }
        cards.set(key, image);
        tile = image;
      }
    }
    if (tile) g.drawImage(tile, x - 132.5, y - 72, 265, 144);
    else c.item(g, word, mode, x, y, size, light[lit]);
  };
}
