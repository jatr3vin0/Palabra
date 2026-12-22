import { line, oval, slab, type G } from "./field";
import type { Pt } from "../engine";

const warning = 1.65;
const active = .86;
const period = warning + active + 1.08;
const blades = [615, 750, 533] as const;
const halfBand = 44;

export function mantisAssault() {
  let time = 0, sweep = 0;

  function update(dt: number) {
    time += dt;
    if (time >= period) {
      time -= period;
      sweep++;
    }
  }

  function cast(g: G | null, x: number, y: number) {
    if (time >= warning + active) return false;
    const band = blades[sweep % blades.length];
    const strike = time >= warning;
    const fromLeft = sweep % 2 === 0;
    const fraction = strike ? (time - warning) / active : 0;
    const tip = fromLeft ? fraction * 795 - 38 : 758 - fraction * 795;
    if (g) {
      if (!strike) {
        slab(g, 53, band - halfBand, 614, halfBand * 2, "#ff93432d", 12);
        line(g, 54, band-halfBand, 666, band-halfBand, "#f8bc70b7", 3);
        line(g, 54, band+halfBand, 666, band+halfBand, "#f8bc70b7", 3);
        for (let j = 0; j < 8; j++) {
          const offset = (j * 78 + time*68) % 605;
          const at = fromLeft ? 54 + offset : 666 - offset;
          const arrow = at + (fromLeft ? 15 : -15);
          line(g,at,band-10,arrow,band,"#ffdfa6",5);
          line(g,arrow,band,at,band+10,"#ffdfa6",5);
        }
      } else {
        const rear = tip + (fromLeft ? -55 : 55);
        line(g,rear,band-halfBand+13,tip,band-24,"#ff8c54",21);
        line(g,rear,band+halfBand-13,tip,band+24,"#ff8c54",21);
        line(g,tip,band-22,tip,band+22,"#ffda9a",13);
        oval(g,tip,band,22,36,"#ffe6ab");
      }
    }
    return strike && Math.abs(x-tip) < 54 && Math.abs(y-band) < halfBand;
  }

  function shelter(x: number, y: number, target: Pt) {
    if (time < warning-.62 || time >= warning+active) return;
    const band = blades[sweep % blades.length], low = Math.min(y,target.y), high = Math.max(y,target.y);
    if (low > band+halfBand+13 || high < band-halfBand-13) return;
    const above = band - halfBand - 23;
    const safeY = y > band || above < 490 ? band + halfBand + 22 : above;
    target.x = x;
    target.y = safeY;
  }

  return { update, cast, shelter, wind: () => Math.min(1,time/warning), reset: () => { time=0; sweep=0; } };
}
