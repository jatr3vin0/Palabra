export type Cell = {
  x: number;
  y: number;
  k: string;
  letter: string;
  bad: boolean;
};
export type Entry = { text: string; slots: Cell[] };
export function arrange(list: string[], limit: number) {
  const entries: Entry[] = [];
  let best: Entry[] = [];
  for (const text of list) {
    entries.length = 0;
    const slots = Array.from(text, (k, x) => ({
      x,
      y: 0,
      k,
      letter: "",
      bad: false,
    }));
    entries.push({ text, slots });
    let last = -2,
      top = 0,
      bottom = 0;
    for (let x = 0; x < text.length; x++) {
      if (x - last < 2) continue;
      for (const other of list) {
        if (entries.some((e) => e.text === other)) continue;
        const j = other.indexOf(text[x]);
        if (j < 0) continue;
        const t = Math.min(top, -j),
          b = Math.max(bottom, other.length - j - 1);
        if (b - t + 1 > Math.max(7, other.length, text.length)) continue;
        const column = Array.from(other, (k, y) =>
          y === j ? slots[x] : { x, y: y - j, k, letter: "", bad: false },
        );
        entries.push({ text: other, slots: column });
        last = x;
        top = t;
        bottom = b;
        if (entries.length === limit) return entries;
        break;
      }
    }
    if (entries.length > best.length) best = entries.slice();
  }
  return best;
}
