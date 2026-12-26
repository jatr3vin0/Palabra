import type { Scene } from "./engine";
import { plainStage, stage } from "./stage";

/**
 * The app's own screens (title, road, village, results, every menu) fill the whole glass, upright and sideways, in true proportions.
 * One scale for the world and for everything written on it: upright 720 units across, sideways 640 units high; never blown up on a big monitor.
 */
export function uiView(vw: number, vh: number): { u: number; w: number; h: number; wide: boolean } {
  const wide = vw > vh, u = wide ? vh / Math.max(640, vh / 0.8) : vw / Math.max(720, vw / 0.85);
  return { u, w: vw / u, h: vh / u, wide };
}
/** Sizes of the glass, as CSS variables on the board's shell (`s` = the board's own scale). Set by QuestApp whenever the window changes. */
export function fitGlass(shell: HTMLElement, vw: number, vh: number, s: number): void {
  const v = uiView(vw, vh), set = (k: string, x: string) => shell.style.setProperty(k, x);
  set("--gx", (720 * s - vw) / 2 / s + "px"); set("--gy", (1000 * s - vh) / 2 / s + "px");
  set("--gw", vw / s + "px"); set("--gh", vh / s + "px");
  set("--uw", v.w + "px"); set("--uh", v.h + "px"); set("--uz", String(v.u / s));
}
export const GLASS_CSS = `
 .pal-rattle{animation:pal-rattle 1.1s ease-in-out infinite}@keyframes pal-rattle{0%,46%,100%{transform:none}54%{transform:translateY(-14px) rotate(-6deg)}64%{transform:translateY(-16px) rotate(6deg)}74%{transform:translateY(-8px) rotate(-4deg)}84%{transform:rotate(3deg)}}
 .pal-fed{animation:pal-fed 2.2s ease-in-out both}@keyframes pal-fed{0%{opacity:0;transform:scale(.4)}14%{opacity:1;transform:scale(1.12)}24%,72%{opacity:1;transform:scale(1)}100%{opacity:0;transform:translateY(-240px) scale(.4)}}
 .pal-save{animation:pal-save 1s ease-out both;box-shadow:inset 0 0 90px 18px rgba(110,205,255,.85)}.pal-save-gold{box-shadow:inset 0 0 90px 18px rgba(255,214,90,.9)}.pal-save img{animation:pal-leap 1s cubic-bezier(.2,1.6,.4,1) both;filter:drop-shadow(0 0 22px rgba(150,225,255,.95))}.pal-save-gold img{filter:drop-shadow(0 0 22px rgba(255,220,110,.95))}@keyframes pal-save{0%,55%{opacity:1}100%{opacity:0}}@keyframes pal-leap{0%{transform:scale(.25) rotate(-14deg)}30%{transform:scale(1.12) rotate(4deg)}55%{transform:scale(1)}100%{transform:scale(1.05)}}
 .pal-next{animation:pal-next 1.5s ease-in-out infinite}@keyframes pal-next{50%{box-shadow:0 0 0 10px rgba(255,236,160,.75),0 0 44px 10px rgba(255,220,120,.9)}}.pal-next>:last-child{animation:pal-nudge .75s ease-in-out infinite alternate}@keyframes pal-nudge{to{transform:translateX(9px)}}
 [data-wide] .pal-title{left:46%!important;padding-top:14px;padding-bottom:14px}[data-wide] .pal-title>:first-child>:first-child{font-size:70px}[data-wide] .pal-title>:first-child>:nth-child(2){font-size:28px}[data-wide] .pal-title>:first-child>:nth-child(n+3){display:inline-block;font-size:20px!important;margin:0 6px}
 .pal-flow[data-cols="2"]{columns:2;column-gap:44px}
 .pal-flow[data-cols="2"]>*:not(:only-child):not(:has(>:nth-child(4))),.pal-flow[data-cols="2"]>.flex,.pal-flow[data-cols="2"]>.grid,.pal-flow[data-cols="2"]>*>*{break-inside:avoid}
 body:not([data-screen=play]) .pal-shell{overflow:visible!important;border-radius:0!important;box-shadow:none!important;background:transparent!important}
 body:not([data-screen=play]) .pal-shell>canvas+div{inset:auto!important;left:var(--gx)!important;top:var(--gy)!important;width:var(--uw)!important;height:var(--uh)!important;transform:scale(var(--uz))!important;transform-origin:0 0!important}
 .pal-shell>canvas.pal-full{position:absolute;left:var(--gx);top:var(--gy);width:var(--gw)!important;height:var(--gh)!important;transform:none!important}
`;
/** Lets a scene of the app draw to the edges of the glass: it draws from stage.l to stage.r and from stage.t to stage.b. */
export function fullView<S extends Scene & { /** The row at the top of the glass, for a world that is taller than it. */ top?(h: number): number; /** Sideways: how far to the left the world stands, to leave room for a card on the right. */ aside?: number }>(scene: S): S {
  const draw = scene.draw.bind(scene), end = scene.destroy?.bind(scene);
  let canvas: HTMLCanvasElement | undefined, own = [0, 0];
  scene.draw = (g) => {
    const c = g.canvas, box = c.parentElement?.parentElement?.parentElement;
    const vw = box?.clientWidth || innerWidth, vh = box?.clientHeight || innerHeight, v = uiView(vw, vh), d = Math.min(2, devicePixelRatio || 1);
    const W = Math.round(vw * d), H = Math.round(vh * d);
    if (c.width !== W || c.height !== H) { own = [c.width, c.height]; c.width = W; c.height = H; }
    canvas = c;
    c.classList.add("pal-full");
    const t = scene.top?.(v.h) ?? 0;
    const left = 360 - v.w / 2 + (v.wide ? (scene.aside ?? 0) : 0);
    Object.assign(stage, { l: left, r: left + v.w, t, b: t + v.h, wide: v.wide });
    g.setTransform(W / v.w, 0, 0, H / v.h, -left * (W / v.w), -t * (H / v.h));
    draw(g);
  };
  scene.destroy = () => {
    end?.();
    if (canvas) { canvas.classList.remove("pal-full"); [canvas.width, canvas.height] = own; plainStage(); canvas = undefined; }
  };
  return scene;
}
