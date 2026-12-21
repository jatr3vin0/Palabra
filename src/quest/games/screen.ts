import type { Scene } from "../engine";
type G = CanvasRenderingContext2D;

// Positions and pointer coordinates stay in the engine's 720 × 1000 space.
// Rasterize at the actual viewport resolution. Adapt the glyphs independently
// from the board so a wider letter key never stretches its letter.
export function drawingSurface(g: G) {
  const bound = new Map<PropertyKey, unknown>();
  const proportions: number[] = [];
  let cached = NaN;
  function proportion() {
    if (!Number.isNaN(cached)) return cached;
    const m = g.getTransform();
    cached = Math.hypot(m.a, m.c) / Math.max(0.0001, Math.hypot(m.b, m.d));
    return cached;
  }
  function text(method: "strokeText" | "fillText", t: string, x: number, y: number, max?: number) {
    const q = proportion();
    if (q > 0.92 && q < 1.1) {
      if (max === undefined) g[method](t, x, y);
      else g[method](t, x, y, max);
      return;
    }
    const fit = q > 1 ? Math.min(1.25, Math.sqrt(q)) : Math.max(0.8, q);
    g.save();
    g.translate(x, y);
    g.scale(fit / q, fit);
    if (max === undefined) g[method](t, 0, 0);
    else g[method](t, 0, 0, (max * q) / fit);
    g.restore();
  }
  function image(...args: Parameters<G["drawImage"]>) {
    const a = args as unknown as [CanvasImageSource, number, number, number, number];
    if ((args.length as number) === 5 && a[3] < 410) {
      const q = proportion();
      if (q > 1.1 || q < 0.92) {
        const m = g.getTransform(),
          x = a[1] + a[3] / 2,
          y = a[2] + a[4] / 2;
        const f = q > 1 ? Math.min(1.32, Math.sqrt(q)) : Math.max(0.83, q);
        g.save();
        g.setTransform(
          (m.a * f) / q, m.b * f, (m.c * f) / q, m.d * f,
          m.e + m.a * x + m.c * y, m.f + m.b * x + m.d * y,
        );
        g.drawImage(a[0], -a[3] / 2, -a[4] / 2, a[3], a[4]);
        g.restore();
        return;
      }
    }
    g.drawImage(...args);
  }
  function arc(x: number, y: number, r: number, a: number, b: number, ccw = false) {
    // Preserve the silhouette of circular pickups and score rings.
    const q = r <= 95 ? proportion() : 1;
    if (q > 1.3) g.ellipse(x, y, (r * 1.25) / q, r * 1.25, 0, a, b, ccw);
    else g.arc(x, y, r, a, b, ccw);
  }
  // Both passes of an outlined label must have exactly the same anchor and scale.
  const fill = text.bind(null, "fillText");
  const stroke = text.bind(null, "strokeText");
  function save() {
    proportions.push(cached);
    g.save();
  }
  function restore() {
    g.restore();
    cached = proportions.pop() ?? NaN;
  }
  function scale(x: number, y: number) {
    cached = NaN;
    g.scale(x, y);
  }
  // Correct labels and sprite stamps. Paths, platforms and hit regions
  // share the same projection, including when a game has its own scrolling camera.
  const view = new Proxy(g, {
    get(target, k) {
      if (k === "arc") return arc;
      if (k === "fillText") return fill;
      if (k === "strokeText") return stroke;
      if (k === "drawImage") return image;
      if (k === "save") return save;
      if (k === "restore") return restore;
      if (k === "scale") return scale;
      if (bound.has(k)) return bound.get(k);
      const v = Reflect.get(target, k, target);
      if (typeof v !== "function") return v;
      // Rotation preserves both row lengths used for the proportions.
      // Translation also leaves them unchanged.
      const method = k === "transform" ||
        k === "resetTransform" || k === "setTransform" || k === "reset"
        ? (...args: unknown[]) => {
            cached = NaN;
            if (k === "reset") proportions.length = 0;
            return Reflect.apply(v, target, args);
          }
        : v.bind(target);
      bound.set(k, method);
      return method;
    },
    set: (target, k, value) => Reflect.set(target, k, value, target),
  });
  return {
    frame() {
      cached = NaN;
      proportions.length = 0;
      proportion();
      return view;
    },
  };
}

export function mobile() {
  return (
    typeof document !== "undefined" &&
    (navigator.maxTouchPoints > 0 ||
      "ontouchstart" in window ||
      matchMedia("(pointer: coarse)").matches ||
      Math.min(innerWidth, innerHeight) <= 500)
  );
}
export function screen<S extends Scene>(scene: S): S {
  if (!mobile()) return scene;
  const draw = scene.draw,
    dispose = scene.destroy;
  let surface: ReturnType<typeof drawingSurface> | undefined;
  let frame: HTMLElement | undefined, cleanup: (() => void) | undefined;
  let scaleX = 1,
    scaleY = 1;
  function attach(canvas: HTMLCanvasElement) {
    const shell = canvas.parentElement;
    if (!shell) return;
    frame = shell;
    const css = document.createElement("style");
    css.textContent = `
 .pal-display{overflow:visible!important;box-shadow:none!important;background:transparent!important}
 .pal-display>canvas{transform:scale(var(--pal-x),var(--pal-y));transform-origin:center;border-radius:0!important}
 .pal-display>canvas+div{transform:scale(var(--pal-hud),var(--pal-y));transform-origin:center}
 body.testing:has(.pal-display) #root>div:first-child{top:0!important;bottom:0!important}
 body.testing:has(.pal-display) #toolbar{background:none;pointer-events:none;padding:env(safe-area-inset-top) max(5px,env(safe-area-inset-right)) 0 max(5px,env(safe-area-inset-left))}
 body.testing:has(.pal-display) #toolbar button{pointer-events:auto;background:#07152780;color:#fff;border:1px solid #b6fcff54;border-radius:24px;font-size:13px;min-height:38px;padding:0 12px;text-shadow:0 1px 3px #00152a}
 body.testing:has(.pal-display) #playing{visibility:hidden}
 @media(orientation:landscape){
 .pal-display>canvas+div>div:has(button[aria-label="Escuchar"]){transform:scale(1.08,1.12);transform-origin:top center}
 }
 @media(orientation:portrait){
 .pal-display>canvas+div:has([data-run-board]){transform:none!important}
 body.testing:has(.pal-display) #root>div:first-child{top:calc(42px + env(safe-area-inset-top))!important;bottom:env(safe-area-inset-bottom)!important}
 body.testing:has(.pal-display) #toolbar{min-height:42px;background:#111c34}
 body.testing:has(.pal-display) #playing{visibility:visible}
 }
 `;
    document.head.append(css);
    shell.classList.add("pal-display");
    function layout() {
      const viewport = shell!.parentElement?.parentElement;
      const w = viewport?.clientWidth || innerWidth,
        h = viewport?.clientHeight || innerHeight;
      const s = Math.min(w / 720, h / 1000);
      if (!(s > 0)) return;
      scaleX = w / (s * 720);
      scaleY = h / (s * 1000);
      shell!.style.setProperty("--pal-x", String(scaleX));
      shell!.style.setProperty("--pal-y", String(scaleY));
      shell!.style.setProperty("--pal-hud", String(Math.min(scaleX, 1.45)));
    }
    const obs = new ResizeObserver(layout);
    const viewport = shell.parentElement?.parentElement;
    if (viewport) obs.observe(viewport);
    layout();
    window.addEventListener("resize", layout);
    cleanup = () => {
      obs.disconnect();
      window.removeEventListener("resize", layout);
      shell.classList.remove("pal-display");
      for (const k of ["--pal-x", "--pal-y", "--pal-hud"]) shell.style.removeProperty(k);
      const s = canvas.height / 1000 / scaleY;
      canvas.width = Math.round(s * 720);
      canvas.height = Math.round(s * 1000);
      css.remove();
      frame = undefined;
      cleanup = undefined;
    };
  }
  scene.draw = (g) => {
    if (!frame) attach(g.canvas);
    const m = g.getTransform(),
      w = Math.round(m.a * 720 * scaleX),
      h = Math.round(m.d * 1000 * scaleY);
    if (g.canvas.width !== w) g.canvas.width = w;
    if (g.canvas.height !== h) g.canvas.height = h;
    g.setTransform(m.a * scaleX, 0, 0, m.d * scaleY, 0, 0);
    surface ??= drawingSurface(g);
    draw(surface.frame());
  };
  scene.destroy = () => {
    cleanup?.();
    dispose?.();
  };
  return scene;
}
