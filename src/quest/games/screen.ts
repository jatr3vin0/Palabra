import type { Scene } from "../engine";
type G = CanvasRenderingContext2D;
export type Projection = Pick<DOMMatrixReadOnly, "a" | "b" | "c" | "d" | "e" | "f">;
type MutableProjection = { -readonly [Key in keyof Projection]: Projection[Key] };
const readProjection = new WeakMap<G, (target: MutableProjection) => void>();

export function captureProjection(g: G, target: MutableProjection) {
  const read = readProjection.get(g);
  if (read) read(target);
  else {
    const m = g.getTransform();
    target.a = m.a;
    target.b = m.b;
    target.c = m.c;
    target.d = m.d;
    target.e = m.e;
    target.f = m.f;
  }
  return target;
}

// Positions and pointer coordinates stay in the engine's 720 × 1000 space.
// Rasterize at the actual viewport resolution. Adapt the glyphs independently
// from the board so a wider letter key never stretches its letter.
export function drawingSurface(g: G) {
  const bound = new Map<PropertyKey, unknown>();
  const transforms: number[] = [];
  let a = 1, b = 0, c = 0, d = 1, e = 0, f = 0;
  let depth = 0;
  let cached = NaN;
  function readTransform() {
    const matrix = g.getTransform();
    a = matrix.a;
    b = matrix.b;
    c = matrix.c;
    d = matrix.d;
    e = matrix.e;
    f = matrix.f;
    cached = NaN;
  }
  function proportion() {
    if (!Number.isNaN(cached)) return cached;
    cached = Math.hypot(a, c) / Math.max(0.0001, Math.hypot(b, d));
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
  function image(source: CanvasImageSource, left: number, top: number,
      width: number, height: number, destX: number, destY: number, destW: number, destH: number) {
    if (arguments.length === 3) {
      g.drawImage(source, left, top);
      return;
    }
    if (arguments.length === 9) {
      g.drawImage(source, left, top, width, height, destX, destY, destW, destH);
      return;
    }
    if (width < 410) {
      const q = proportion();
      if (q > 1.1 || q < 0.92) {
        const x = left + width / 2, y = top + height / 2;
        const fit = q > 1 ? Math.min(1.32, Math.sqrt(q)) : Math.max(0.83, q);
        g.save();
        g.setTransform(
          (a * fit) / q, b * fit, (c * fit) / q, d * fit,
          e + a * x + c * y, f + b * x + d * y,
        );
        g.drawImage(source, -width / 2, -height / 2, width, height);
        g.restore();
        return;
      }
    }
    g.drawImage(source, left, top, width, height);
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
  // Reuse storage at each drawing stack depth. Native canvas state still
  // owns clipping, styles and the transform applied to the actual pixels.
  function save() {
    g.save();
    transforms[depth++] = a;
    transforms[depth++] = b;
    transforms[depth++] = c;
    transforms[depth++] = d;
    transforms[depth++] = e;
    transforms[depth++] = f;
    transforms[depth++] = cached;
  }
  function restore() {
    g.restore();
    if (!depth) {
      readTransform();
      return;
    }
    cached = transforms[--depth];
    f = transforms[--depth];
    e = transforms[--depth];
    d = transforms[--depth];
    c = transforms[--depth];
    b = transforms[--depth];
    a = transforms[--depth];
  }
  function scale(x: number, y: number) {
    g.scale(x, y);
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    a *= x;
    b *= x;
    c *= y;
    d *= y;
    cached = NaN;
  }
  function translate(x: number, y: number) {
    g.translate(x, y);
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    e += a * x + c * y;
    f += b * x + d * y;
  }
  function rotate(angle: number) {
    g.rotate(angle);
    if (!Number.isFinite(angle)) return;
    const cosine = Math.cos(angle), sine = Math.sin(angle);
    const leftX = a * cosine + c * sine, leftY = b * cosine + d * sine;
    c = c * cosine - a * sine;
    d = d * cosine - b * sine;
    a = leftX;
    b = leftY;
  }
  function setTransform(value?: number | DOMMatrix2DInit, skewY = NaN,
      skewX = NaN, scaleY = NaN, x = NaN, y = NaN) {
    if (typeof value !== "number") {
      g.setTransform(value);
      readTransform();
      return;
    }
    g.setTransform(value, skewY, skewX, scaleY, x, y);
    if (Number.isFinite(value) && Number.isFinite(skewY) && Number.isFinite(skewX) &&
        Number.isFinite(scaleY) && Number.isFinite(x) && Number.isFinite(y)) {
      a = value;
      b = skewY;
      c = skewX;
      d = scaleY;
      e = x;
      f = y;
      cached = NaN;
    }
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
      if (k === "translate") return translate;
      if (k === "rotate") return rotate;
      if (k === "setTransform") return setTransform;
      if (bound.has(k)) return bound.get(k);
      const v = Reflect.get(target, k, target);
      if (typeof v !== "function") return v;
      const method = k === "transform" ||
        k === "resetTransform" || k === "reset"
        ? (...args: unknown[]) => {
            const result = Reflect.apply(v, target, args);
            if (k === "reset") depth = 0;
            readTransform();
            return result;
          }
        : v.bind(target);
      bound.set(k, method);
      return method;
    },
    set: (target, k, value) => Reflect.set(target, k, value, target),
  });
  readProjection.set(view, (target) => {
    target.a = a;
    target.b = b;
    target.c = c;
    target.d = d;
    target.e = e;
    target.f = f;
  });
  return {
    frame(scaleX?: number, scaleY?: number) {
      depth = 0;
      if (scaleX === undefined || scaleY === undefined) readTransform();
      else {
        a = scaleX;
        d = scaleY;
        b = c = e = f = 0;
        cached = NaN;
      }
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
    const x = m.a * scaleX, y = m.d * scaleY;
    g.setTransform(x, 0, 0, y, 0, 0);
    surface ??= drawingSurface(g);
    draw(surface.frame(x, y));
  };
  scene.destroy = () => {
    cleanup?.();
    dispose?.();
  };
  return scene;
}
