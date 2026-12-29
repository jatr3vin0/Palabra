// Run *after* the guided meet in train.cjs. The game player receives only
// visible letter counts, positions, and a blue-pixel flag for the upper sign.
// Hand-tuned to the two starter lines, as a replay player could be.
module.exports = function wagons() {
  const q = window.__quest,
    c = q.session(),
    s = c.scene,
    g = q.engine.g;
  const marks = [],
    paint = () => {
      g.resetTransform();
      s.draw(g);
    };
  function choose(visible, blue) {
    const sorted = [...visible].sort((a, b) => a.n - b.n);
    if (sorted.length === 4) return sorted[0];
    if (sorted.length === 3) return sorted.at(-1);
    return blue ? sorted.at(-1) : sorted[0];
  }
  const start = q.pack().words.map((w) => q.card(w.id).right);
  let waitFor = 0;
  for (let i = 0; i < 60 * 220 && !c.over; i++) {
    if (c.correcting) {
      c.advanceCorrection(1 / 60);
      continue;
    }
    c.tick(1 / 60);
    s.update(1 / 60);
    c.fx.update(1 / 60);
    const { tiles, wait, cooling, age } = s.dbg();
    if (wait > 0 || cooling > 0 || age < 2.1 || c.t < waitFor) continue;
    paint();
    const { width, height } = g.canvas;
    const { data } = g.getImageData((width * 599) / 720, height * 0.177, (width * 90) / 720, height * 0.08);
    let n = 0;
    for (let j = 0; j < data.length; j += 4) if (data[j + 2] - data[j] > 60 && data[j + 2] > 150) n++;
    const screen = tiles.filter((o) => !o.used).map(({ x, y, s }) => ({ x, y, n: [...s].length }));
    if (!screen.length) continue;
    const aim = choose(screen, n > 10);
    marks.push([screen.map((p) => p.n), n, aim.n]);
    s.down(aim);
    s.up?.(aim);
    waitFor = c.t + 0.75;
    if (marks.length > 48) break;
  }
  const grades = q
    .pack()
    .words.map((w, i) => ({
      es: w.es,
      prior: start[i],
      right: q.card(w.id).right,
      challenge: q.card(w.id).challenge,
    }));
  const out = {
    calibration: "Blue sample threshold tuned after a 3 right, 4 wrong pilot. Level 1 only.",
    marks,
    correct: c.correct,
    wrong: c.wrong,
    grades,
    win: c.endWin,
  };
  if (c.over) c.tick(2);
  return out;
};
