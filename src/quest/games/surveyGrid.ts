const N = 36;
const row = (i: number) => Math.floor(i / 6);
const col = (i: number) => i % 6;
export const surveyNear = Array.from({ length: N }, (_, p) =>
  Array.from({ length: N }, (_, i) => i).filter(
    (i) =>
      i !== p &&
      Math.abs(row(i) - row(p)) <= 1 &&
      Math.abs(col(i) - col(p)) <= 1,
  ),
);
const near = surveyNear;
// Work only from visible clues. Negative actions are reversible flag placements.
export function infer(clue: Int8Array, state: Uint8Array) {
  for (let p = 0; p < N; p++)
    if (state[p] === 1) {
      let flags = 0,
        closed = 0,
        at = -1;
      for (const i of near[p])
        if (state[i] === 2) flags++;
        else if (!state[i]) {
          closed++;
          at = i;
        }
      if (!closed) continue;
      if (flags === clue[p]) return at + 1;
      if (flags + closed === clue[p]) return -at - 1;
    }
  return 0;
}
export function spread(clue: Int8Array, visible: Uint8Array, i: number) {
  if (visible[i]) return 0;
  visible[i] = 1;
  let count = 1;
  if (!clue[i]) for (const p of near[i]) count += spread(clue, visible, p);
  return count;
}
