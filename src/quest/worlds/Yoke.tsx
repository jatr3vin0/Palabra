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
}: {
  input: RefObject<Input>;
  contact: RefObject<number>;
  covered: boolean;
}) {
  const pad = useRef<HTMLDivElement>(null);
  const hold = useRef({ id: -1, center: 0, top: 0, radius: 1, landscape: false });
  function drive(axis: number, depth = 0) {
    const el = pad.current;
    if (el) {
      el.style.setProperty("--travel", (axis * 68).toFixed(1) + "%");
      el.dataset.turn = !axis ? "" : axis < 0 ? "left" : "right";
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
      top: e.clientY,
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
      ref={pad}
      onPointerDown={press}
      onPointerMove={move}
      onPointerUp={release}
      onLostPointerCapture={release}
      onPointerCancel={release}
    >
      <Track />
    </div>
  );
}

export function Track() {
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
