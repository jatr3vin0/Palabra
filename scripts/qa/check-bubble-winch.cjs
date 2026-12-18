// Render the winch with a real browser buffer and verify its duration and mute behavior.
const { chromium, webkit } = require("playwright");
const assert = require("node:assert/strict");
const { buildSync } = require("esbuild");
(async () => {
  const { outputFiles } = buildSync({
    entryPoints: ["src/quest/games/bubbleWinch.ts"],
    bundle: true,
    write: false,
    format: "iife",
    globalName: "duel",
  });
  for (const lib of [chromium, webkit]) {
    const b = await lib.launch();
    try {
      const p = await b.newPage();
      await p.goto("http://127.0.0.1:8123/favicon.png");
      for (const mode of ["creak", "muted"]) {
        await p.reload();
        await p.evaluate(
          (mute) =>
            localStorage.setItem(
              "palabra.quest.save.v1",
              JSON.stringify({ muted: mute }),
            ),
          mode === "muted",
        );
        await p.addScriptTag({ content: outputFiles[0].text });
        const levels = await p.evaluate(async (mode) => {
          const ctx = new OfflineAudioContext(1, 28800, 48000);
          window.AudioContext = class {
            constructor() {
              return {
                state: "running",
                sampleRate: ctx.sampleRate,
                destination: ctx.destination,
                createBuffer: ctx.createBuffer.bind(ctx),
                createBufferSource: ctx.createBufferSource.bind(ctx),
              };
            }
          };
          const sound = duel.bubbleWinch();
          sound.arm();
          if (sound.lower() !== (mode !== "muted")) throw Error("playback");
          const data = (await ctx.startRendering()).getChannelData(0);
          return [0, 200, 465, 539].map((ms) => {
            let peak = 0;
            for (let j = ms * 48; j < (ms + 28) * 48; j++)
              peak = Math.max(peak, Math.abs(data[j]));
            return peak;
          });
        }, mode);
        console.log(lib.name(), mode, levels.join(" "));
        if (mode === "muted") assert(levels.every((x) => x === 0));
        else
          assert(
            levels[0] > 0.03 &&
              levels[1] > 0.01 &&
              levels[2] > 0.01 &&
              levels[3] === 0,
          );
      }
    } finally {
      await b.close();
    }
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
