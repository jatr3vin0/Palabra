import type { Scene } from "./engine";
import { sharp } from "./speed";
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
/** The whole game stands clear of the clock, the camera and the line at the bottom of the phone (photos of 30 Dec 2026: on both the old and the new iPhone the buttons of the map lay under the clock).
 * An icon made before that day leaves a strip as high as the clock's bar free at the bottom: the line of the phone lies in it already, so it is not counted twice. */
export const GLASS_ROOM = { top: "env(safe-area-inset-top)", right: "env(safe-area-inset-right)", bottom: "max(0px, calc(env(safe-area-inset-bottom) - env(safe-area-inset-top)))", left: "env(safe-area-inset-left)" };
export const GLASS_CSS = `
 [data-stage=result]>[data-lid]{max-height:calc(100% - 216px)}
 [data-wide] [data-stage=result]>[data-lid]{max-height:100%}
 [data-wide] [data-stage=result]>div:has(>[data-praise]){margin-bottom:148px}
 [data-stage=result]>[data-lid]>:not([data-review]){flex-shrink:0}
 @media(prefers-reduced-motion:no-preference){
  .pal-pass{pointer-events:none;position:absolute;inset:0;z-index:999;background:radial-gradient(ellipse at center,#ffe99955,#50286699);animation:pal-pass .38s ease-out both}
  @keyframes pal-pass{to{opacity:0}}
  [data-stage]>[data-lid]{animation:pal-rise .28s ease-out both}
  @keyframes pal-rise{from{opacity:.6;transform:translateY(20px)}}
 }
 @keyframes pal-fill{from{transform:scaleX(0)}}
 @keyframes pal-bob{50%{transform:translateY(-9px)}}
 .pal-rattle{animation:pal-rattle 1.1s ease-in-out infinite}@keyframes pal-rattle{0%,46%,100%{transform:none}54%{transform:translateY(-14px) rotate(-6deg)}64%{transform:translateY(-16px) rotate(6deg)}74%{transform:translateY(-8px) rotate(-4deg)}84%{transform:rotate(3deg)}}
 .pal-fed{animation:pal-fed 2.2s ease-in-out both}@keyframes pal-fed{0%{opacity:0;transform:scale(.4)}14%{opacity:1;transform:scale(1.12)}24%,72%{opacity:1;transform:scale(1)}100%{opacity:0;transform:translateY(-240px) scale(.4)}}
 .pal-save{animation:pal-save 1s ease-out both;box-shadow:inset 0 0 90px 18px rgba(110,205,255,.85)}.pal-save-gold{box-shadow:inset 0 0 90px 18px rgba(255,214,90,.9)}.pal-save img{animation:pal-leap 1s cubic-bezier(.2,1.6,.4,1) both;filter:drop-shadow(0 0 22px rgba(150,225,255,.95))}.pal-save-gold img{filter:drop-shadow(0 0 22px rgba(255,220,110,.95))}@keyframes pal-save{0%,55%{opacity:1}100%{opacity:0}}@keyframes pal-leap{0%{transform:scale(.25) rotate(-14deg)}30%{transform:scale(1.12) rotate(4deg)}55%{transform:scale(1)}100%{transform:scale(1.05)}}
 /* its glow is painted ONCE and only fades in and out: a moving shadow was painted again for every single picture, and the map ran at 9 pictures a second in the iPhone engine (30 Dec 2026) */.pal-next{position:relative}.pal-next::after{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;box-shadow:0 0 0 12px rgba(255,236,160,.75),0 0 44px 14px rgba(255,220,120,.9);opacity:0;will-change:opacity;animation:pal-next 1.5s ease-in-out infinite}@keyframes pal-next{50%{opacity:1}}.pal-next>:last-child{animation:pal-nudge .75s ease-in-out infinite alternate}@keyframes pal-nudge{to{transform:translateX(9px)}}
 .pal-title{grid-template-rows:auto minmax(0,1fr) 256px;gap:26px;padding:38px 36px 44px;background:linear-gradient(#08245e99,transparent 45%,#09203e88)}
 .pal-logo>:first-child{font-size:112px;color:#fff3bd;text-shadow:0 6px 0 #143466,0 8px 22px #061542}
 .pal-subtitle{width:fit-content;margin:10px auto 0;padding:5px 28px 8px;background:linear-gradient(#112f59e6,#081939eb);border-radius:30px;box-shadow:inset 0 2px 0 #ffffff45,0 6px 14px #06224e40}
 .pal-tint[aria-pressed=true]::after{content:"";position:absolute;inset:auto -9px -9px auto;width:44px;height:44px;background:#064c55;border:4px solid white;border-radius:50%;box-shadow:0 3px 7px #00153a77}
 .pal-tint[aria-pressed=true]::before{content:"";position:absolute;right:3px;bottom:6px;width:19px;height:12px;border:solid #fff;border-width:0 0 6px 6px;transform:rotate(-45deg);z-index:1}
 .pal-pair{display:flex;max-height:760px;height:100%;align-self:center;gap:26px;min-height:0}
 .pal-pair>button{flex:1;min-width:0;border-radius:200px 200px 32px 32px;background:linear-gradient(#fff6,#fff1);border:5px solid #fffc;box-shadow:inset 0 0 46px #fff5,0 10px 28px #09203e66}
 .pal-pair>button[aria-pressed=true]{border-color:#ffe875;background:linear-gradient(#ffde7c,#ffe08e33);box-shadow:0 0 40px #ffdb58}
 .pal-pair>button[aria-pressed=true]>span{background:#074b55}
 [data-wide] .pal-title{grid-template-columns:1fr 1.1fr;grid-template-rows:1fr 1fr;padding:34px 44px}
 [data-wide] .pal-pair{grid-row:1/3;grid-column:1}
 [data-wide] .pal-logo,[data-wide] .pal-start{grid-column:2}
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
    const vw = box?.clientWidth || innerWidth, vh = box?.clientHeight || innerHeight, v = uiView(vw, vh), d = sharp();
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
