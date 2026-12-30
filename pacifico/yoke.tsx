import { useEffect, useRef, type PointerEvent, type RefObject } from "react";
import type { Mission } from "./mission";

// One surface for both directions. Crossing the seam, leaving the artwork
// or using another finger on a pickup must not end the steering gesture.
export function Yoke({ mission }: { mission: RefObject<Mission | null> }) {
  const pad = useRef<HTMLDivElement>(null);
  const hold = useRef({ id: -1, center: 0, radius: 1, landscape: false });
  function drive(axis: number | null) {
    const el = pad.current;
    if (el) {
      el.style.setProperty("--travel", ((axis ?? 0) * 68).toFixed(1) + "%");
      el.dataset.turn = !axis ? "" : axis < 0 ? "left" : "right";
    }
    mission.current?.turn(axis);
  }
  function release(e?: PointerEvent<HTMLDivElement>) {
    if (hold.current.id === -1 || (e && e.pointerId !== hold.current.id)) return;
    hold.current.id = -1;
    drive(null);
  }
  function move(e: PointerEvent<HTMLDivElement>) {
    const grip = hold.current;
    if (e.pointerId !== grip.id) return;
    e.preventDefault();
    // Once the thumb slides past a stop, move the centre with it. It only
    // takes one short stroke to reverse even a long way outside the pad.
    const dx = Math.max(-grip.radius, Math.min(grip.radius, e.clientX - grip.center));
    grip.center = e.clientX - dx;
    const a = Math.max(0, (Math.abs(dx) - 2) / (grip.radius - 2));
    drive(Math.sign(dx) * Math.min(1, a * 1.45));
  }
  function press(e: PointerEvent<HTMLDivElement>) {
    if (e.button !== 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    hold.current = {
      id: e.pointerId,
      center: rect.left + rect.width / 2,
      radius: Math.min(36, rect.width / 4),
      landscape: innerWidth > innerHeight,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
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
      ref={pad}
      onPointerDown={press}
      onPointerMove={move}
      onPointerUp={release}
      onLostPointerCapture={release}
      onPointerCancel={release}
    >
      <svg viewBox="0 0 144 60" aria-hidden="true">
        <path d="M30 19 18 30l12 11M114 19l12 11-12 11" />
        <path className="track" d="M40 30h64" />
      </svg>
      <i />
    </div>
  );
}
