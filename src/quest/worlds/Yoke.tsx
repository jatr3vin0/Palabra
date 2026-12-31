import { useEffect, useRef, type PointerEvent, type RefObject } from "react";
import type { Input } from "./run";

export function turn(grip: { center: number; radius: number }, x: number) {
  const dx = Math.max(-grip.radius, Math.min(grip.radius, x - grip.center));
  grip.center = x - dx;
  const a = Math.max(0, (Math.abs(dx) - 2) / (grip.radius - 2));
  return Math.sign(dx) * Math.min(1, a * 1.45);
}

// One surface for both directions. Crossing the seam, leaving the artwork
// or using another finger on a pickup must not end the steering gesture.
export function Yoke({
  input,
  contact,
  covered,
  compass = false,
}: {
  input: RefObject<Input>;
  contact: RefObject<number>;
  covered: boolean;
  compass?: boolean;
}) {
  const pad = useRef<HTMLDivElement>(null);
  const hold = useRef({ id: -1, center: 0, top: 0, radius: 1, landscape: false });
  function drive(axis: number, depth = 0) {
    const el = pad.current;
    if (el) {
      el.style.setProperty("--travel", (axis * 68).toFixed(1) + "%");
      if (compass) el.style.setProperty("--rise", (depth * 68).toFixed(1) + "%");
      el.dataset.turn = axis ? (axis < 0 ? "left" : "right") : depth ? "vertical" : "";
    }
    input.current.aim = false;
    input.current.x = axis;
    input.current.z = depth;
  }
  function release(e?: PointerEvent<HTMLDivElement>) {
    if (hold.current.id === -1 || (e && e.pointerId !== hold.current.id)) return;
    if (contact.current === hold.current.id) {
      contact.current = -1;
      drive(0);
    }
    hold.current.id = -1;
  }
  function move(e: PointerEvent<HTMLDivElement>) {
    const grip = hold.current;
    if (e.pointerId !== grip.id || contact.current !== grip.id) return;
    e.preventDefault();
    if (compass) {
      // A radial dead zone gives a true centre. Snap near a cardinal
      // direction so following a corridor does not snag an adjacent wall.
      const x = e.clientX - grip.center,
        z = e.clientY - grip.top;
      const r = Math.hypot(x, z);
      if (r < 5) return drive(0);
      const scale = Math.min(1, (r - 5) / (grip.radius - 5)) / r;
      drive(Math.abs(x) < 0.35 * r ? 0 : x * scale, Math.abs(z) < 0.35 * r ? 0 : z * scale);
      return;
    }
    // Once the thumb slides past a stop, move the centre with it. It only
    // takes one short stroke to reverse even a long way outside the pad.
    const axis = turn(grip, e.clientX);
    // A straight sweep holds altitude. Deliberate vertical drags can still
    // follow the moving guardian targets without switching to the canvas.
    const dy = Math.max(-42, Math.min(42, e.clientY - grip.top));
    grip.top = e.clientY - dy;
    drive(axis, Math.sign(dy) * Math.max(0, (Math.abs(dy) - 14) / 28));
  }
  function press(e: PointerEvent<HTMLDivElement>) {
    if (covered || e.button !== 0 || contact.current !== -1) return;
    const rect = e.currentTarget.getBoundingClientRect();
    hold.current = {
      id: e.pointerId,
      top: compass ? rect.top + rect.height / 2 : e.clientY,
      center: rect.left + rect.width / 2,
      radius: Math.min(36, rect.width / 4),
      landscape: innerWidth > innerHeight,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
    contact.current = e.pointerId;
    move(e);
  }
  useEffect(() => {
    const stop = () => release();
    const turn = () => {
      if (innerWidth > innerHeight !== hold.current.landscape) stop();
    };
    window.addEventListener("blur", stop);
    window.addEventListener("resize", turn);
    document.addEventListener("visibilitychange", stop);
    return () => {
      stop();
      window.removeEventListener("blur", stop);
      window.removeEventListener("resize", turn);
      document.removeEventListener("visibilitychange", stop);
    };
  }, []);
  return (
    <div
      id="yoke"
      data-covered={covered}
      data-compass={compass || undefined}
      ref={pad}
      onPointerDown={press}
      onPointerMove={move}
      onPointerUp={release}
      onLostPointerCapture={release}
      onPointerCancel={release}
    >
      <Track compass={compass} />
    </div>
  );
}

export function Track({ compass = false }: { compass?: boolean }) {
  if (compass)
    return (
      <>
        <svg width="100%" height="100%" viewBox="0 0 90 90" aria-hidden="true">
          <path d="M36 16 45 8l9 8 M36 74l9 8 9-8 M16 36 8 45l8 9 M74 36l8 9-8 9" />
        </svg>
        <i />
      </>
    );
  return (
    <>
      <svg width="100%" height="100%" viewBox="0 0 144 60" aria-hidden="true">
        <path d="M30 19 18 30l12 11M114 19l12 11-12 11" />
        <path className="track" d="M40 30h64" />
      </svg>
      <i />
    </>
  );
}
