const letters = ["crucigrama", "adivina", "ahorcado", "frases", "deletrea"];
async function playLetters(p, id, touch) {
  let taps = 0;
  if (id === "crucigrama") {
    // The picture is the clue. Spell the spoken suffix using the moving
    // rack, including separate copies of repeated letters.
    const heard = await p.evaluate(() => W.sentence);
    if (!heard) throw Error("Missing crossword call");
    const spelling = heard
      .toLocaleUpperCase("es")
      .normalize("NFC")
      .replace(/[ÁÉÍÓÚÜ]/g, (ch) => "AEIOUU"["ÁÉÍÓÚÜ".indexOf(ch)])
      .replace(/[^A-ZÑ]/g, "")
      .slice(-7);
    for (const letter of spelling) {
      await p.waitForTimeout(350);
      // The red rim temporarily locks a key. Wait for that exact
      // letter to cool, and still fail if no unused copy exists.
      await p.waitForFunction(
        (k) => {
          const copies = __quest
            .session()
            .scene.dbg()
            .tiles.filter((q) => q.k === k && !q.on);
          if (!copies.length) throw Error("Missing crossword tile " + k);
          return copies.some((q) => !q.hot);
        },
        letter,
        { timeout: 3000 },
      );
      const point = await p.evaluate((k) => {
        const tile = __quest
          .session()
          .scene.dbg()
          .tiles.find((q) => q.k === k && !q.on && !q.hot);
        if (!tile) return null;
        const [x, y, sx, sy] = W.board;
        return [x + sx * tile.x, y + sy * tile.y];
      }, letter);
      if (!point) throw Error("Missing crossword tile " + letter);
      await touch(...point);
      taps++;
    }
    await p.waitForTimeout(200);
    if (!(await p.evaluate(() => W.ans.length === 1 && W.ans[0])))
      throw Error("Beam did not land");
  }
  if (id === "adivina") {
    // Use the spoken spelling, displayed letter and spinning indicator only.
    // Start a frozen dial by touching the clue, then stop each wheel in turn.
    const heard = await p.evaluate(() => W.sentence);
    if (!heard) throw Error("Missing vault call");
    const spelling = heard
      .toUpperCase()
      .normalize("NFC")
      .replace(/[ÁÉÍÓÚÜ]/g, (ch) => "AEIOUU"["ÁÉÍÓÚÜ".indexOf(ch)])
      .replace(/[^A-ZÑ]/g, "");
    const press = async (x, y) => {
      const [left, top, sx, sy] = await p.evaluate(() => W.board);
      await touch(left + sx * x, top + sy * y);
      taps++;
    };
    await press(98, 284);
    for (let n = 0; n < 320; n++) {
      await p.waitForTimeout(90);
      const dials = await p.evaluate(() =>
        __quest
          .session()
          .scene.dbg()
          .dials.map(({ letter, x, y, spin }) => ({ letter, x, y, spin })),
      );
      if (dials.length !== spelling.length)
        throw Error("Spelling length changed");
      const i = dials.findIndex((d, i) => d.spin || d.letter !== spelling[i]);
      if (i < 0) {
        await press(360, 880);
        break;
      }
      const d = dials[i];
      if (!d.spin || d.letter === spelling[i]) {
        await press(d.x, d.y);
        await p.waitForTimeout(170);
      }
    }
    await p.waitForTimeout(250);
    if (!(await p.evaluate(() => W.ans.length === 1 && W.ans[0])))
      throw Error("Vault did not open");
  }
  if (id === "ahorcado") {
    // Tap each distinct balloon once, preserving Ñ as a separate consonant.
    const heard = await p.evaluate(() => W.sentence);
    if (!heard) throw Error("Missing rescue call");
    const spelling = heard
      .toUpperCase()
      .normalize("NFC")
      .replace(/[ÁÉÍÓÚÜ]/g, (ch) => "AEIOUU"["ÁÉÍÓÚÜ".indexOf(ch)]);
    for (const key of new Set(spelling.match(/[A-ZÑ]/g))) {
      const pt = await p.evaluate((k) => paintedLabels.get(k), key);
      if (!pt) throw Error("No visible balloon " + key);
      await touch(...pt);
      taps++;
      await p.waitForTimeout(200);
    }
    if (!(await p.evaluate(() => W.ans.length === 1 && W.ans[0])))
      throw Error("Missed rescue");
  }
  if (id === "frases") {
    // Read the spoken sentence, then tap the matching visible wagons
    // in quick succession. Later taps must not replace queued ones.
    const words = await p.evaluate(() => W.sentence?.split(" "));
    if (!words?.length) throw Error("No sentence heard");
    for (const word of words) {
      const point = await p.evaluate((word) => paintedLabels.get(word), word);
      if (!point) throw Error("Missing wagon " + word);
      await touch(...point);
      taps++;
      await p.waitForTimeout(85);
    }
    await p.waitForTimeout(2100);
    if (!(await p.evaluate(() => W.ans.length === 1 && W.ans[0])))
      throw Error("Rapid wagon sequence lost");
  }
  if (id === "deletrea") {
    // Select rendered keys using the spoken target, including repeats and accents.
    for (let k = 0; k < 200; k++) {
      const key = await p.evaluate(() => {
        if (W.ans.length) return "done";
        const { tiles, filled, target, cooling } = __quest
          .session()
          .scene.dbg();
        if (target || cooling > 0) return null;
        const letter = Array.from(
          W.cards.find((w) => w.id === W.t).es.replace(/\s/g, ""),
        )[filled];
        const t = tiles.find((a) => !a.used && a.ch === letter);
        if (!t) throw Error("Missing unused key " + letter);
        // The first canvas is a hidden glow layer. Use the actual
        // transform captured while the game paints its picture.
        if (!W.board) return null;
        const [x, y, sx, sy] = W.board;
        return [x + t.x * sx, y + t.y * sy];
      });
      if (key === "done") break;
      if (key) {
        await touch(...key);
        taps++;
      }
      await p.waitForTimeout(110);
    }
  }
  return taps;
}
module.exports = { letters, playLetters };
