type Stick = 0 | 1;
const stickX = [152, 568] as const;

export function twinSticks(options: {
  enabled: () => boolean;
  bottom: number;
  centerY: number;
  stick: (side: Stick, x: number, y: number) => void;
  aim: (x: number, y: number) => void;
  pulse: () => void;
}) {
  const fingers = new Map<number, Stick>(), owners = [-1, -1];
  const events = ["pointerdown", "pointermove", "pointerup", "pointercancel", "lostpointercapture"] as const;
  let direct = false;

  function cancel() {
    fingers.clear();
    owners[0] = owners[1] = -1;
    options.stick(0, 0, 0);
    options.stick(1, 0, 0);
  }
  function listen(surface: HTMLCanvasElement | undefined) {
    if (!surface) return cancel;
    const canvas = surface;
    function pointer(e: PointerEvent) {
      if (e.type === "pointerup" || e.type === "pointercancel" || e.type === "lostpointercapture") {
        const side = fingers.get(e.pointerId);
        if (side === undefined) return;
        owners[side] = -1;
        fingers.delete(e.pointerId);
        options.stick(side, 0, 0);
        return;
      }
      if (!options.enabled() || e.target !== canvas) return;
      const rect = canvas.getBoundingClientRect();
      const x = (e.clientX - rect.left) * 720 / rect.width;
      const y = (e.clientY - rect.top) * 1000 / rect.height;
      if (e.type === "pointerdown") {
        if (y > options.bottom && Math.abs(x - 360) < 75) {
          options.pulse();
          return;
        }
        const side = y < options.bottom || x >= 360 ? 1 : 0;
        if (owners[side] >= 0) return;
        owners[side] = e.pointerId;
        if (side === 1) direct = y < options.bottom;
        fingers.set(e.pointerId, side);
      }
      const side = fingers.get(e.pointerId);
      if (side === undefined) return;
      if (side === 1 && direct) options.aim(x, y);
      else options.stick(side, x - stickX[side], y - options.centerY);
    }
    for (const event of events) canvas.addEventListener(event, pointer, true);
    return () => {
      for (const event of events) canvas.removeEventListener(event, pointer, true);
      cancel();
    };
  }
  return { cancel, listen };
}
