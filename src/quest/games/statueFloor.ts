// Eight by eight. A narrow walkway around the floor lets the pilgrim
// get behind a statue even when the stone has slid against the curb.
export const floorX = (cell: number) => 52 + (cell % 8) * 86;
export const floorY = (cell: number) => 537 + (cell >> 3) * 41;
export const steps = [1, -1, 8, -8];
export function neighbor(cell: number, step: number) {
  const next = cell + step;
  return next < 0 || next >= 64 || Math.abs((next % 8) - (cell % 8)) > 1
    ? -1
    : next;
}
export function statueFloor() {
  const occupied = new Int8Array(64),
    prev = new Int8Array(64),
    queue = new Int8Array(64),
    route = new Int8Array(64);
  let length = 0,
    gate = 31;
  function reset(row: number) {
    occupied.fill(-1);
    length = 0;
    gate = 8 * row + 7;
  }
  function at(cell: number) {
    return cell < 0 ? -1 : occupied[cell];
  }
  function put(cell: number, index: number) {
    occupied[cell] = index;
  }
  function walk(from: number, to: number) {
    length = 0;
    if (to < 0 || occupied[to] >= 0 || to === gate) return false;
    prev.fill(-1);
    prev[from] = from;
    queue[0] = from;
    let tail = 1;
    for (let i = 0; i < tail && prev[to] < 0; i++) {
      for (let j = 0; j < 4; j++) {
        const n = neighbor(queue[i], steps[j]);
        if (n < 0 || prev[n] >= 0 || occupied[n] >= 0 || n === gate) continue;
        prev[n] = queue[i];
        queue[tail++] = n;
      }
    }
    if (prev[to] < 0) return false;
    for (let k = to; k !== from; k = prev[k]) route[length++] = k;
    return true;
  }
  function end(cell: number, step: number, ice: boolean) {
    let dest = cell;
    for (let k = 0; k < (ice ? 6 : 1); k++) {
      const n = neighbor(dest, step);
      if (n < 0 || occupied[n] >= 0) break;
      if (n === gate && step === 1) return n;
      if (n < 8 || n >= 56 || n % 8 === 7 || n % 8 === 0) break;
      dest = n;
      // Braking strip across the mouth of the gate.
      if (Math.abs(step) === 8 && dest >> 3 === gate >> 3) break;
    }
    return dest;
  }
  return {
    reset,
    at,
    put,
    walk,
    end,
    get gate() {
      return gate;
    },
    get length() {
      return length;
    },
    next: () => (length ? route[--length] : -1),
  };
}
