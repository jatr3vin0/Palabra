const fs = require("node:fs"),
  assert = require("node:assert/strict"),
  ts = require("typescript");
const nodes = [],
  ended = [],
  fallback = [],
  noop = () => {};
class AudioContext {
  state = "running";
  decodeAudioData(file) {
    return file;
  }
  createGain() {
    return { gain: {}, connect: noop, disconnect: noop };
  }
  createBufferSource() {
    return {
      playbackRate: {},
      connect: noop,
      disconnect: noop,
      stop: noop,
      start() {
        nodes.push(this);
      },
    };
  }
}
const win = {
  addEventListener: noop,
  removeEventListener: noop,
  __clipBoot: Promise.resolve({
    manifest: {
      clips: { narrator: { casa: "a", pan: "b", Pulso: "c", sol: "d" } },
    },
    url: (x) => x,
  }),
};
const out = {};
new Function(
  "exports",
  "require",
  "window",
  "AudioContext",
  "fetch",
  ts.transpileModule(fs.readFileSync("src/quest/games/radio.ts", "utf8"), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText,
)(
  out,
  () => ({ S: () => ({}), getVoiceVolume: () => 1 }),
  win,
  AudioContext,
  async (file) => ({ ok: true, arrayBuffer: async () => file }),
);
const flush = () => new Promise(setImmediate);
(async () => {
  let finishFallback;
  const bus = out.gameRadio((text, finish) => {
    fallback.push(text);
    finishFallback = finish;
  });
  bus.send("casa", true);
  bus.reward("Pulso", () => ended.push("first"));
  bus.send("pan", true);
  await flush();
  for (const file of ["a", "b", "c"]) {
    const node = nodes.at(-1);
    assert.equal(node.buffer, file);
    assert.deepEqual(ended, []);
    if (file === "b") bus.send("sol");
    node.onended();
    await flush();
  }
  assert.deepEqual(ended, ["first"]);
  assert.equal(nodes.at(-1).buffer, "d");
  bus.reward("missing", () => ended.push("missing"));
  nodes.at(-1).onended();
  await flush();
  assert.deepEqual(fallback, ["missing"]);
  const whileSpeaking = nodes.length;
  bus.send("casa", true);
  bus.send("Pulso");
  await flush();
  assert.equal(nodes.length, whileSpeaking);
  finishFallback();
  await flush();
  assert.equal(nodes.length, whileSpeaking + 1);
  assert.equal(nodes.at(-1).buffer, "a");
  nodes.at(-1).onended();
  await flush();
  assert.equal(nodes.length, whileSpeaking + 1);
  const before = nodes.length;
  let live = true;
  bus.reward("casa", () => ended.push("expired decode"), () => live);
  bus.reward("missing", () => ended.push("expired queue"), () => live);
  live = false;
  await flush();
  assert.equal(nodes.length, before);
  assert.deepEqual(fallback, ["missing"]);
  live = true;
  let started = false;
  bus.reward("sol", () => ended.push("expired playing"), () => live, () => { started = true; }, 1.15);
  assert.equal(started, false);
  await flush();
  assert.equal(started, true);
  assert.equal(nodes.at(-1).playbackRate.value, 1.15);
  live = false;
  nodes.at(-1).onended();
  await flush();
  assert.deepEqual(ended, ["first"]);
  const stages = [];
  bus.send("pan", true);
  await flush();
  const native = nodes.at(-1);
  bus.send("casa", true);
  bus.reward("Pulso", () => stages.push("stale score"));
  bus.clearPending();
  bus.reward("sol", () => stages.push("guardian finished"), undefined, () => stages.push("guardian started"));
  await flush();
  assert.equal(nodes.at(-1), native);
  assert.deepEqual(stages, []);
  native.onended();
  await flush();
  assert.equal(nodes.at(-1).buffer, "d");
  assert.deepEqual(stages, ["guardian started"]);
  nodes.at(-1).onended();
  await flush();
  assert.deepEqual(stages, ["guardian started", "guardian finished"]);
  bus.reward("Pulso", () => ended.push("closed"));
  await flush();
  const late = nodes.at(-1).onended;
  bus.close();
  late();
  await flush();
  assert.deepEqual(ended, ["first"]);
  console.log(
    "PASS target priority, queued reward, completion, hint, missing clip, encounter transition and late close",
  );
})();
