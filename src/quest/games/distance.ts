import { artPic, drawArt } from "../art";
import { stage } from "../stage";
import type { G } from "./field";

/** A shallow cut through a distant painting. Keep the crop, tint and banks on
 * one small surface per live scene. Only the slow camera drift runs each frame. */
export function vista(place: string, near: string, crest: string, focus = .5) {
  let image: HTMLCanvasElement | undefined, last = 0;
  return (g: G, y: number, h: number, t: number, upstream = false) => {
    if (stage.wide && !upstream) return;
    const m = g.getTransform(), ratio = Math.abs(m.a / m.d);
    const w = Math.round(784 * ratio);
    if (w < 1 || !Number.isFinite(w)) return;
    if (!image || last !== w) {
      const bg = artPic("bg/" + place), a = artPic("art/" + near), b = artPic("art/" + crest);
      if (!bg || !a || !b) return;
      const layer = document.createElement("canvas");
      layer.width = w;
      layer.height = h;
      const p = layer.getContext("2d")!;
      const k = Math.max(w / bg.naturalWidth, h / bg.naturalHeight);
      const W = bg.naturalWidth * k, H = bg.naturalHeight * k;
      p.drawImage(bg, (w-W)/2, (h-H)*focus, W,H);
      const mist = p.createLinearGradient(0,0,0,h);
      mist.addColorStop(0,upstream ? "#15265417" : "#0215349c");
      mist.addColorStop(.48,"#08264200");
      mist.addColorStop(1,upstream ? "#60ece927" : "#031431ab");
      p.fillStyle=mist;
      p.fillRect(0,0,w,h);
      for (const side of [0,1]) {
        drawArt(p, near, w * (side ? .84 : .16), h*.75, h*(side ? .66 : .45), {flip: !!side, at:.8});
        drawArt(p, crest, w * (side ? .98 : .02), h*.9, h*(side ? .65 : .93), {flip: !side, at:.85});
      }
      p.globalCompositeOperation="destination-in";
      const fade=p.createLinearGradient(0,0,0,h);
      fade.addColorStop(0,"#0000");
      fade.addColorStop(upstream ? .18 : .26,"#000");
      fade.addColorStop(upstream ? .58 : .93,"#000");
      if (upstream) fade.addColorStop(1,"#0000");
      p.fillStyle=fade;
      p.fillRect(0,0,w,h);
      image=layer;last=w;
    }
    g.drawImage(image,-32+Math.sin(t*.19)*19,y,784,h);
  };
}

/** The board must keep all its outside squares tappable. Place the focal
 * plane at the walker's feet instead of cropping off a column. Ease back
 * under a ceiling or an answer directly above the walker. */
export function closeWalker(x: number, feet: number, top: number, normal: number,
  cards: readonly number[] | undefined, X: (n:number)=>number, Y: (n:number)=>number): number {
  if (stage.wide) return normal;
  let space = feet - top;
  if (cards) for (let i=0;i<cards.length;i++) {
    const vertical = feet - Y(cards[i]);
    if (vertical <= 40) continue;
    const beside = Math.max(0,Math.abs(X(cards[i])-x)-46);
    space = Math.min(space, vertical - 46 + beside * 3);
  }
  return Math.max(normal, Math.min(1.31, space / 111));
}
