// Run with the Palabra root as the current directory.
const path = require("node:path"),
  fs = require("node:fs"),
  assert = require("node:assert/strict");
const ts = require("typescript");
const modules = { "./field": { line() {}, oval() {}, ring() {} } };
function compile(file) {
  const src = fs.readFileSync(
    path.resolve("src/quest/games", file + ".ts"),
    "utf8",
  );
  const dest = ts.transpile(src, {
    target: ts.ScriptTarget.ES2020,
    module: ts.ModuleKind.CommonJS,
  });
  const e = {};
  Function(
    "exports",
    "require",
    dest,
  )(e, (id) => {
    assert.ok(id in modules, "unloaded test dependency " + id);
    return modules[id];
  });
  return e;
}
modules["./finales"] = compile("finales");
const { journey, chapters, relicRule } = compile("pilgrimage"),
  { trial } = compile("trials");
modules["./ramAssault"] = compile("ramAssault");
modules["./colossusAssault"] = compile("colossusAssault");
modules["./accuserAssault"] = compile("accuserAssault");
modules["./cometAssault"] = compile("cometAssault");
modules["./falseLightAssault"] = compile("falseLightAssault");
modules["./idolAssault"] = compile("idolAssault");
modules["./plagueAssault"] = compile("plagueAssault");
modules["./demasAssault"] = compile("demasAssault");
modules["./leviathanAssault"] = compile("leviathanAssault");
modules["./drainAssault"] = compile("drainAssault");
modules["./tyrantAssault"] = compile("tyrantAssault");
modules["./raptorAssault"] = compile("raptorAssault");
modules["./mantisAssault"] = compile("mantisAssault");
modules["./scribeAssault"] = compile("scribeAssault");
modules["./messengerAssault"] = compile("messengerAssault");
modules["../spoken"] = { T: { gridRed: "rojo", gridGreen: "verde", gridBlue: "azul", gridGold: "amarillo" } };
modules["./weaverAssault"] = compile("weaverAssault");
modules["./arenaWords"] = compile("arenaWords");
const { slingReflect, slingCrown, slingPlate } = compile("colossusSling");
const { apolionCrosses, apolionHeartOpen, apolionHeartX } = compile("apolionGate");
const { nightNeighbor, nightHeart, nightGrille } = compile("nightMaze");
const { gavilanEye, gavilanOpening } = compile("gavilanFlight");
modules["./ropeCourse"] = compile("ropeCourse");
const { knotBridge, knotWind, knotArc, knotOpen } = compile("knotBridge");
modules["./highway"] = compile("highway");
const { aurigaGrip, aurigaRamp, aurigaWon } = compile("aurigaCircuit");
const { albatrosEngineX, albatrosGate, albatrosShot, albatrosSweepGap } = compile("albatrosSortie");
modules["./twinsAssault"] = compile("twinsAssault");
modules["../spoken"].T.bdA = "Quiero";
modules["./merchantAssault"] = compile("merchantAssault");
modules["./ramBatteries"] = compile("ramBatteries");
const { outline } = (modules["./effigy"] = compile("effigy"));
modules["./despairAssault"] = compile("despairAssault");
const { assault } = compile("assault");
let seed = 43;
const next = () =>
  (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
const routes = Object.fromEntries(
  Array.from(
    fs
      .readFileSync("src/quest/games/expedition.ts", "utf8")
      .split("const routes:")[1]
      .split("};")[0]
      .matchAll(/(\w+): (\d+),/g),
    (m) => [m[1], Number(m[2])],
  ),
);
assert.equal(Object.keys(routes).length, 55);
const powers = new Set(),
  actions = new Set(),
  guides = new Set(),
  paths = new Set(),
  signs = new Set(),
  reg = new Set(),
  regularOutlines = new Set(),
  regularAttacks = new Set(),
  regularWarnings = new Set(),
  volleyMarks = new Map(),
  finalNames = new Set(),
  finalSilhouettes = new Set(),
  finalAreas = new Set(),
  finalGifts = new Set(),
  finalPairings = new Set(),
  finalAttacks = [new Set(), new Set(), new Set()],
  powerMechanics = new Set(),
  places = new Set();
function distanceToTrack(x, y, track) {
  let closest = Infinity;
  for (let i = 1; i < track.length; i++) {
    const [ax, ay] = track[i - 1], [bx, by] = track[i];
    const dx = bx - ax, dy = by - ay;
    const length = dx * dx + dy * dy;
    const t = length ? Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / length)) : 0;
    closest = Math.min(closest, Math.hypot(x - ax - t * dx, y - ay - t * dy));
  }
  return closest;
}
let largestTrackError = 0;
function checkRegularWarning(definition) {
  const live = assault(definition);
  // Capture the projected trajectory without waiting on a real display.
  const points = [];
  let path = [], tracks = [], laneWidth = 0, mark;
  const rings = [];
  const g = {
    globalAlpha: 1,
    save() {},
    restore() {},
    translate() {},
    rotate() {},
    beginPath() { path = []; },
    closePath() {},
    fill() {},
    moveTo(x, y) {
      if (this.strokeStyle === "#ffac70") path.push([[x, y]]);
      else path.push([x, y]);
    },
    lineTo(x, y) {
      if (this.strokeStyle === "#ffac70") path.at(-1).push([x, y]);
      else path.push([x, y]);
    },
    arc(x, y, radius) {
      if (this.strokeStyle === "#ffd2a6") rings.push({ x, y, radius });
    },
    stroke() {
      if (this.strokeStyle === "#ffac70") {
        tracks = path;
        laneWidth = this.lineWidth;
      }
      if (this.strokeStyle === "#ffc29a") points.push(...path);
      if (this.strokeStyle === "#ffe7b6") {
        const size = Math.max(...path.flat().map(Math.abs));
        mark = path.flat().map(n => (n / size).toFixed(3)).join(",");
      }
    },
  };
  for (let volley = 0; volley < 2; volley++) {
    points.length = 0;
    assert.equal(live.cast(g, 360, 700, 0), false,
      definition.boss + " must give a safe warning");
    assert.ok(tracks.length >= 2 && tracks.every(track => track.length >= 40), definition.boss);
    assert.ok(points.length >= 24, definition.boss + " must trace its paths");
    assert.ok(mark, definition.boss + " must preview its projectile");
    if (volleyMarks.has(definition.family)) assert.equal(mark, volleyMarks.get(definition.family));
    else volleyMarks.set(definition.family, mark);
    for (const [x, y] of points) {
      assert.ok(Number.isFinite(x) && Number.isFinite(y), definition.boss);
      assert.equal(live.cast(null, x, y, 0), false);
    }
    const seen = new Set();
    let fired = false, outlinedFrames = 0;
    for (let frame = 0; frame < 260; frame++) {
      live.update(1 / 60, 510, 777, 0);
      if (live.wind() === 1) {
        fired = true;
        rings.length = 0;
        live.cast(g, 360, 700, 0);
        if (rings.length) {
          outlinedFrames++;
          assert.equal(rings.length, tracks.length, definition.boss + " all live shots outlined");
        }
        rings.forEach(({ x, y, radius }, i) => {
          assert.equal(laneWidth, radius * 2, definition.boss + " warning width");
          const gap = distanceToTrack(x, y, tracks[i]);
          largestTrackError = Math.max(largestTrackError, gap);
          assert.ok(gap < 3, definition.boss + " forecast center error: " + gap);
          for (const sample of [x + radius - 0.5, x + radius + 0.5]) {
            const covered = rings.some(ring => Math.hypot(sample - ring.x, y - ring.y) < ring.radius);
            assert.equal(live.cast(null, sample, y, 0), covered, definition.boss + " live boundary");
          }
        });
      } else if (fired) break;
      for (const point of points) {
        if (!seen.has(point) && live.cast(null, point[0], point[1], 0)) seen.add(point);
      }
    }
    assert.ok(outlinedFrames > 20, definition.boss + " must outline the volley while active");
    assert.equal(seen.size, points.length, definition.boss + " must cross its warning paths");
  }
  const lead = [0.8, 0.65, 0.5].map((pace) => {
    const attack = assault(definition);
    let frames = 0;
    // Use the fastest allowed level speed and include the remix multiplier.
    while (attack.wind() < 1 && frames < 300) {
      assert.equal(attack.cast(null, 360, 685, 0), false);
      attack.update(pace * 1.28 * 1.14 / 60, 360, 685, 0);
      frames++;
    }
    assert.ok(attack.wind() === 1 && frames >= 66);
    return frames;
  });
  assert.ok(lead[0] < lead[1] && lead[1] < lead[2], definition.boss);
}
function attackSample(definition, phase) {
  const live = assault(definition);
  const samples = [];
  assert.equal(live.cast(null, 360, 700, phase), false);
  let peak = 0;
  for (let frame = 1; frame <= 270; frame++) {
    live.update(
      1 / 60,
      360 + Math.sin(frame / 67) * 147,
      701 + Math.cos(frame / 41) * 104,
      phase,
    );
    if (frame % 10) continue;
    let hits = 0;
    let bits = "";
    for (let row = 0; row < 9; row++)
      for (let column = 0; column < 13; column++) {
        const hit = live.cast(null, 55 + 50 * column, 505 + 46 * row, phase);
        if (hit) hits++;
        bits += hit ? "1" : "0";
      }
    peak = Math.max(peak, hits);
    samples.push(bits);
  }
  assert(
    peak > 0 && peak < 117,
    definition.boss + " has no sampled hazard or escape space",
  );
  return samples.join("|");
}
for (const id of Object.keys(chapters)) {
  const route = routes[id];
  assert.ok(Number.isInteger(route), id);
  const campaign = [],
    areas = new Set(),
    gifts = new Set();
  const guide = relicRule(route);
  for (let i = 1; i < 11; i++) {
    const a = journey(id, route, i);
    assert.ok(
      !areas.has(a.area),
      id + " repeats a landscape within its ten levels",
    );
    assert.ok(
      !gifts.has(a.gift),
      id + " repeats a challenge within its ten levels",
    );
    areas.add(a.area);
    gifts.add(a.gift);
    places.add(a.place);
    powers.add(a.power);
    powerMechanics.add([guide.trait, guide.trigger, a.gift].join("/"));
    if (i < 10) {
      if (!regularWarnings.has(a.slot) && !(id === "bloques" && a.slot === 24)) {
        checkRegularWarning(a);
        regularWarnings.add(a.slot);
      }
      if (!reg.has(a.boss)) {
        regularOutlines.add(outline(a).join(","));
        regularAttacks.add(attackSample(a, 0));
      }
      reg.add(a.boss);
      campaign.push(a.moves[0]);
      continue;
    }
    assert.equal(new Set(campaign).size, 9);
    assert.ok(
      a.moves.every((m) => campaign.includes(m)),
      id,
    );
    finalNames.add(a.boss);
    finalSilhouettes.add(outline(a).join(","));
    finalAreas.add(a.area);
    finalGifts.add(a.gift);
    finalPairings.add(a.area + ":" + a.gift);
    for (let phase = 0; phase < 3; phase++)
      finalAttacks[phase].add(attackSample(a, phase));
    actions.add(a.moves.join(","));
    paths.add(JSON.stringify(a.profile));
  }
  guides.add(guide.guide);
  let reached = 0;
  const t = trial(id);
  signs.add(t.tip);
  // Exercise predicate boundary cases with mixed horizontal, vertical,
  // diagonal and stationary input traces. No full-game claims from this.
  for (let r = 0; r < 5000 && !reached; r++) {
    let x = 55 + 610 * next(),
      y = 490 + 405 * next();
    t.reset(x, y);
    const n = 1 + Math.floor(next() * 6);
    for (let j = 0; j < n; j++) {
      const a = next() < 0.25 ? x : 55 + 610 * next(),
        b = next() < 0.25 ? y : 490 + 405 * next();
      const steps = Math.ceil(Math.hypot(a - x, b - y) / 11) + 1;
      for (let k = 1; k <= steps; k++)
        t.step(
          x + ((a - x) * k) / steps,
          y + ((b - y) * k) / steps,
          a,
          b,
          1 / 60,
        );
      x = a;
      y = b;
      if (next() < 0.45) t.blue();
      if (next() < 0.6) for (let k = 0; k < 15; k++) t.step(x, y, x, y, 1 / 60);
    }
    if (t.ready()) reached++;
  }
  assert.ok(reached, id);
  console.log("PASS", id, t.tip);
}
assert.deepEqual(
  [reg.size, actions.size, paths.size, signs.size, guides.size, powers.size],
  [150, 55, 55, 55, 55, 550],
);

assert.equal(finalNames.size, 55);
assert.equal(finalSilhouettes.size, 55);
assert.deepEqual(
  finalAttacks.map((patterns) => patterns.size),
  [55, 55, 55],
);
assert.equal(regularOutlines.size, 150);
assert.equal(regularAttacks.size, 150);
assert.equal(regularWarnings.size, 150);
assert.equal(volleyMarks.size, 15);
console.log("PASS guardian lane widths and live boundaries, maximum center error", largestTrackError.toFixed(3));
assert.equal(new Set(volleyMarks.values()).size, 15);
assert.equal(finalAreas.size, 10);
assert.equal(finalGifts.size, 10);
assert.equal(finalPairings.size, 55);
assert.equal(powerMechanics.size, 550);
assert.equal(places.size, 550);
console.log(
  "PASS 150 guardian outlines and sampled attacks, 55 final silhouettes and phase patterns, 55 final arena and gift pairings, 550 place and power assignments",
);

const despair = assault(journey("barriles", routes.barriles, 10));
despair.update(1.46 + 0.475, 360, 700, 0);
assert(despair.cast(null, 360, 654, 0), "the loading rail drops a counterweight in its column");
assert(!despair.cast(null, 233, 654, 0), "the neighboring aisle stays open");
despair.reset();
despair.update(1.28 + 0.54, 360, 700, 1);
assert(despair.cast(null, 360, 605, 1), "the rollers cross the upper deck");
assert(despair.cast(null, 360, 806, 1), "the rollers cross the lower deck");
assert(!despair.cast(null, 360, 705, 1), "the passage between rollers stays clear");
despair.reset();
despair.update(1.56 + 0.64, 360, 700, 2);
assert(despair.cast(null, 360, 645, 2), "the portcullis strike reaches the gold-step lane");
for (let y = 500; y <= 890; y += 10) {
  assert(!despair.cast(null, 487, y, 2), "the marked portcullis opening stays clear");
}
console.log("PASS Barriles counterweights, two roller decks and a safe portcullis aisle");

const ram = assault(journey("invasores", routes.invasores, 10));
ram.update(1, 280, 801, 0);
assert(!ram.cast(null, 280, 801, 0), "the locked beam announces its strike");
ram.update(0.55, 530, 801, 0);
assert(ram.cast(null, 280, 801, 0), "the cannon strikes the locked position");
assert(!ram.cast(null, 530, 801, 0), "the cannon does not follow the dodge");
ram.reset();
ram.update(1.18 + 1.46 * (0.5 / 1.2), 360, 801, 1);
assert(ram.cast(null, 360, 610, 1), "the first escort crosses the upper lane");
assert(!ram.cast(null, 360, 543, 1), "the empty sky above the escort is safe");
ram.reset();
ram.update(1.52 + 1.22 * 0.7, 360, 801, 2);
assert(ram.cast(null, 254, 786, 2), "the plasma wall sweeps the middle");
assert(!ram.cast(null, 125, 786, 2), "the western opening is safe");
assert(!ram.cast(null, 367, 786, 2), "the eastern opening is safe");
console.log("PASS Invasores locked beam, crossing escort and twin plasma openings");

const colossus = assault(journey("honda", routes.honda, 10));
colossus.update(1.1, 360, 790, 0);
assert(!colossus.cast(null, 360, 790, 0), "the craters are visible before the stones fall");
colossus.update(1.25, 360, 790, 0);
assert(colossus.cast(null, 360, 745, 0), "the center projectile falls on its announced line");
assert(!colossus.cast(null, 447, 745, 0), "the gap between craters stays safe");
colossus.reset();
colossus.update(1.36 + 1.3 * (0.5 / 1.22), 360, 790, 1);
assert(colossus.cast(null, 360, 555, 1), "the leading slab rolls across its sloped line");
assert(!colossus.cast(null, 360, 766, 1), "staggering keeps later lines clear");
colossus.reset();
colossus.update(1.72 + 1.5 * 0.35, 360, 790, 2);
assert(colossus.cast(null, 275, 817, 2), "the first shock ring reaches the center aisle");
assert(!colossus.cast(null, 387, 781, 2), "the marked right wedge is safe");
assert(!colossus.cast(null, 163, 781, 2), "the marked left wedge is safe");
assert.equal(slingReflect(360), 360, "a clear shot keeps its horizontal position");
assert.equal(slingReflect(17), 77, "the west quarry wall reflects the projectile");
assert.equal(slingReflect(703), 643, "the east quarry wall reflects the projectile");
assert.equal(slingReflect(1329), 77, "two reflections preserve the remaining distance");
assert(slingCrown(2.5) && !slingCrown(2.6) && slingCrown(4), "the crown closes and opens again");
assert.notEqual(slingPlate(0, 0, 0), slingPlate(0, 0, 1), "the named plate moves during flight");
console.log("PASS Honda craters, staggered slabs, broken shock rings and bank-shot geometry");
assert(apolionCrosses(600, 622, 619), "the player's feet cross the weak point on descent");
assert(!apolionCrosses(622, 600, 619), "an upward leap passes a one-way shelf without landing");
assert(!apolionCrosses(610, 615, 619), "a nearby miss does not stomp");
assert(apolionHeartOpen(2) && !apolionHeartOpen(2.4) && apolionHeartOpen(3.6),
  "Apolión's heart opens and closes on its advertised beat");
assert.notEqual(apolionHeartX(0, 2), apolionHeartX(1, 2), "the final strike target moves");
console.log("PASS Aventura descending landings, moving heart and shutter window");
assert.equal(nightNeighbor(0, 79, 1), -1, "a queued turn cannot enter a wall");
assert.equal(nightNeighbor(0, 78, 1), 67, "the nearby open corner permits a turn");
assert.equal(nightNeighbor(1, 44, 0), 54, "the west tunnel wraps to the east");
assert.equal(nightNeighbor(1, 54, 3), 44, "the east tunnel wraps to the west");
assert.equal(nightNeighbor(0, 44, 0), -1, "a stone rim cannot wrap without a tunnel");
assert(nightGrille(2) && !nightGrille(2.8), "the middle grille has a timed closure");
assert(nightHeart(2) && !nightHeart(2.8) && nightHeart(4.5), "the last hunter has a timed opening");
console.log("PASS Comecocos wall corners, two tunnel mouths, grille timing and the last hunter's opening");
assert.equal(gavilanEye(2.6), -1, "the high eye opens first");
assert.equal(gavilanEye(2.9), 1, "the low eye opens next");
assert.equal(gavilanOpening("eye", 617, 5.6, 2), 522, "the storm returns to the high opening");
assert.notEqual(gavilanOpening("wind", 630, 0, 1), gavilanOpening("wind", 630, .6, 1));
assert.notEqual(gavilanOpening("dive", 569, 0, 0), gavilanOpening("dive", 569, .6, 0));
console.log("PASS Vuelo moving gust openings, dive gap and alternating storm eye");
assert.equal(knotArc(800, 640, 0, 2), 800, "the leap begins on the saved deck");
assert.equal(knotArc(800, 640, 1, 2), 640, "its arc finishes at the target deck height");
assert(knotArc(800, 640, .5, 2) < 640, "the leap climbs above the landing");
assert(knotWind(1, .7) < 0 && knotWind(2, .7) > 0, "the later crossings push in opposite directions");
assert(knotOpen(0, 2) && !knotOpen(0, 3) && knotOpen(0, 4.2), "the weight opens, closes and sweeps again");
assert.notEqual(knotOpen(1, 1.3), knotOpen(2, 1.3), "the jaws and lock have independent openings");
const bridgeWords = ["niñez", "lápiz", "sí"].map(es => ({ id: es, es, en: es }));
const bridge = knotBridge({ held: () => false, setPrompt: () => {}, round: () => ({ options: bridgeWords }) });
for (const word of bridgeWords) bridge.remember(word);
bridge.reset(0, 1);
assert.equal(bridge.missing(), "Ñ", "a Spanish ñ has its own ferry");
bridge.reset(1, 2);
assert.equal(bridge.missing(), "Á", "an accented vowel keeps its mark");
bridge.reset(2, 3);
assert.equal(bridge.count(), 2, "a short word charges only the letter positions it has");
let bridgeClear = false;
for (let i = 0; i < 1800 && !bridgeClear; i++) {
  if (i % 8 === 0) bridge.guide();
  const result = bridge.step(1 / 60, false);
  assert(!["wrong", "water", "blocked"].includes(result), "the short Spanish word can cross the full course");
  bridgeClear = result === "strike";
}
assert(bridgeClear && bridge.progress() === 2 && bridge.locks() === 2);
console.log("PASS Ahorcado crosswind, physical arc, accented letters and separate lock windows");
assert(aurigaGrip(true, true) > aurigaGrip(true, false), "the named fuel protects wet steering");
assert(aurigaRamp(.28, 254, true), "the fast centered car takes off");
assert(!aurigaRamp(.34, 254, true) && !aurigaRamp(.28, 246, true) && !aurigaRamp(.28, 254, false));
assert(aurigaWon(6.30, 6.34) && !aurigaWon(6.34, 6.30), "the actual crossing time decides a photo finish");
console.log("PASS Carrera wet traction, drawbridge launch and first-place finish timing");
assert(albatrosShot(319, 423, 390, 349, 411), "a projectile crosses the engine's physical height");
assert(!albatrosShot(301, 423, 390, 349, 411) && !albatrosShot(349, 390, 423, 349, 411));
assert(!albatrosGate(2, 0, 2) && albatrosGate(2.7, 0, 2) && !albatrosGate(2.7, 1, 2), "cannons open in separate windows");
assert.notEqual(albatrosEngineX(0, 0, 0), albatrosEngineX(0, 1, 0));
assert.notEqual(albatrosSweepGap(1, 0), albatrosSweepGap(6, 0), "the sweep changes its safe lane");
console.log("PASS Aviones projectile crossings, staggered shutters and shifting sweep gaps");

const accuser = assault(journey("escuadron", routes.escuadron, 10));
accuser.update(1, 360, 700, 0);
assert(!accuser.cast(null, 360, 592, 0), "the figure eight starts with a readable warning");
accuser.update(0.37 + 1.65 / 4, 360, 700, 0);
assert(accuser.cast(null, 360, 592, 0), "the escorts cross the middle on the dive");
assert(!accuser.cast(null, 454, 592, 0), "a side aisle stays safe");
accuser.reset();
accuser.update(1.44 + 1.27 * 0.9, 360, 700, 1);
assert(accuser.cast(null, 666, 616, 1), "a mine ignites at the far end of its track");
assert(!accuser.cast(null, 500, 616, 1), "the exhausted track behind it clears");
accuser.reset();
const crossing = 414.75 / (565 * 1.15);
accuser.update(1.61 + 1.26 * crossing, 360, 700, 2);
const center = 360 + 65 * Math.sin(crossing * Math.PI);
assert(!accuser.cast(null, center, 742, 2), "the opposing gates share a safe opening as they pass");
assert(accuser.cast(null, 127, 742, 2), "the solid gate reaches the side");
console.log("PASS Escuadrón interceptor paths, mine detonation and crossing gate opening");

const comet = assault(journey("meteoros", routes.meteoros, 10));
comet.update(1.1, 360, 760, 0);
assert(!comet.cast(null, 120, 655, 0), "a falling stone marks its route during windup");
comet.update(0.3 + 1.61 * 0.5, 360, 760, 0);
assert(comet.cast(null, 120, 655, 0), "the first stone crosses that diagonal");
assert(!comet.cast(null, 230, 655, 0), "the lane between two diagonals stays clear");
comet.reset();
comet.update(1.44 + 1.48 * 0.5, 360, 760, 1);
assert(comet.cast(null, 259, 764, 1), "the spiral follows its visible guide");
assert(!comet.cast(null, 360, 685, 1), "the spiral center remains clear");
comet.reset();
const seam = (720 + 70 - 7) / 1028;
comet.update(1.63 + 1.7 * seam, 360, 760, 2);
const altitude = 693 + 128 * Math.sin(seam * 2 * Math.PI * 0.9);
assert(comet.cast(null, 708, altitude, 2), "the comet reaches the right edge");
assert(comet.cast(null, 15, altitude, 2), "the same comet can cross the left edge");
assert(!comet.cast(null, 360, altitude, 2), "midfield is clear during this edge crossing");
console.log("PASS Meteoros falling stones, spiral center and wrapped comet collision");

const falseLight = assault(journey("neon", routes.neon, 10));
falseLight.update(1, 360, 700, 0);
assert(!falseLight.cast(null, 360, 704, 0), "the main prism warns before firing");
falseLight.update(0.65, 500, 704, 0);
assert(falseLight.cast(null, 360, 704, 0), "the locked light damages the middle lane");
assert(!falseLight.cast(null, 465, 704, 0), "the pale reflected lane is a decoy");
falseLight.reset();
falseLight.update(1.37 + 0.6, 360, 700, 1);
assert(falseLight.cast(null, 566, 699, 1), "the mirrored cage reaches the side");
assert(!falseLight.cast(null, 360, 699, 1), "the space between the cage walls is clear");
falseLight.reset();
falseLight.update(1.59 + 1.36 * .4, 360, 700, 2);
assert(falseLight.cast(null, 465, 812, 2), "the spoke hits along the painted segment");
assert(!falseLight.cast(null, 360, 691, 2), "the prism core has a safe interior");
assert(!falseLight.cast(null, 705, 691, 2), "the energy stops short of the far edge");
console.log("PASS Neón true beam, reflected cage and rotating spokes");

const idol = assault(journey("columnas", routes.columnas, 10));
idol.update(1.5, 310, 723, 0);
assert(!idol.cast(null, 310, 723, 0), "the first drops warn before collision");
idol.update(.52, 310, 723, 0);
assert(idol.cast(null, 310, 743, 0), "the falling stack strikes its painted lane");
assert(!idol.cast(null, 412, 743, 0), "the adjacent lane stays clear");
idol.reset();
idol.update(1.62 + .56, 310, 700, 1);
assert(idol.cast(null, 156, 700, 1), "the press closes on the left of the slot");
assert(idol.cast(null, 481, 700, 1), "the press closes on the right of the slot");
assert(!idol.cast(null, 310, 700, 1), "the marked center slot stays open");
idol.reset();
idol.update(1.74 + 1.51 * .5, 310, 700, 2);
assert(idol.cast(null, 208, 766, 2), "a falling row hits in its occupied cell");
assert(!idol.cast(null, 310, 766, 2), "the first ring stays open");
assert(idol.cast(null, 310, 662, 2), "the next row moves its opening to a new lane");
assert(!idol.cast(null, 514, 662, 2), "the next row has its own safe ring");
console.log("PASS Columnas falling stacks, two press jaws and offset cascade gaps");

const plague = assault(journey("pildoras", routes.pildoras, 10));
plague.update(1, 360, 710, 0);
assert(!plague.cast(null, 105, 710, 0), "red cultures warn before leaping");
plague.update(.55 + 1.18 / 2, 360, 790, 0);
assert(plague.cast(null, 147, 551, 0), "red culture follows its leap");
assert(!plague.cast(null, 245, 551, 0), "the route between cultures stays clear");
plague.reset();
plague.update(1.62 + 1.18 / 2, 360, 710, 1);
assert(plague.cast(null, 192, 566, 1), "yellow divides upward");
assert(plague.cast(null, 192, 610, 1), "yellow divides downward");
assert(!plague.cast(null, 192, 708, 1), "the dividing families leave a middle route");
plague.reset();
plague.update(1.72 + 1.45 / 2, 360, 710, 2);
assert(plague.cast(null, 105, 714, 2), "the cold front strikes at the visible slab");
assert(!plague.cast(null, 207, 714, 2), "the first thawed gate stays open");
assert(!plague.cast(null, 513, 714, 2), "the other thawed gate stays open");
console.log("PASS Píldoras leaping red germs, yellow division and open gates in the cold front");

const demas = assault(journey("gemas", routes.gemas, 10));
demas.update(1, 310, 710, 0);
assert(!demas.cast(null, 105, 702, 0), "the mine train warns");
demas.update(.52 + 1.28 / 2, 310, 710, 0);
assert(demas.cast(null, 392, 702, 0), "the marked track carries the mine train");
assert(!demas.cast(null, 392, 820, 0), "another track stays clear");
demas.reset();
demas.update(1.65 + 1.16 / 2, 309, 710, 1);
assert(demas.cast(null, 309, 728, 1), "one counterweight falls on the locked shaft");
assert(!demas.cast(null, 411, 728, 1), "the next shaft stays clear");
demas.reset();
demas.update(1.74 + 1.49 / 2, 309, 710, 2);
assert(demas.cast(null, 331, 554, 2), "rockslide collides on the side of the cave");
assert(!demas.cast(null, 400, 554, 2), "the marked mouth stays open");
const { oreX, oreY } = modules["./demasAssault"];
assert.equal(oreX(0, 0), 98);
assert(Math.abs(oreX(1 / .95, 0) - 622) < 1e-6);
assert(Math.abs(oreX(2 / .95, 0) - 98) < 1e-6);
assert(oreY(.25 / .95, 0) < oreY(0, 0), "the ore bounces above its track");
console.log("PASS Gemas mine train, paired counterweights, safe cave mouth and ore ricochet");

const leviathan = assault(journey("burbujas", routes.burbujas, 10));
leviathan.update(1.4, 310, 710, 0);
assert(!leviathan.cast(null, 360, 585, 0), "bank line warns before the first bubble");
leviathan.update(.14 + 1.45 * .5, 310, 710, 0);
assert(leviathan.cast(null, 642, 618, 0), "the bubble reaches its marked wall");
assert(!leviathan.cast(null, 642, 684, 0), "a route stays open between bank shots");
const bankTarget = { x: 642, y: 618 };
leviathan.shelter(642, 618, bankTarget);
assert.notDeepEqual(bankTarget, { x: 642, y: 618 }, "the hint should leave the active bank line");
const gapTarget = { x: 642, y: 684 };
leviathan.shelter(642, 684, gapTarget);
assert.deepEqual(gapTarget, { x: 642, y: 684 }, "the hint should preserve a clear route");
leviathan.update(1.45 * .4, 310, 710, 0);
assert(leviathan.cast(null, 456, 595, 0), "the same bubble returns from the wall");
leviathan.reset();
leviathan.update(1.67 + 1.33 * .4, 310, 710, 1);
assert(leviathan.cast(null, 479, 773, 1), "rotating ring damages at a visible bubble");
assert(!leviathan.cast(null, 344, 825, 1), "the open ring sector stays safe");
leviathan.reset();
leviathan.update(1.77 + 1.46 * .5 / 1.45, 310, 710, 2);
assert(leviathan.cast(null, 106, 696, 2), "a jet pushes a bubble up from the pool");
assert(!leviathan.cast(null, 310, 696, 2), "the marked undertow shaft remains open");
assert(!leviathan.cast(null, 616, 696, 2), "an opposing shaft is safe");
console.log("PASS Burbujas return banks, two pressure-ring openings and two undertow shafts");

const drain = assault(journey("tuberias", routes.tuberias, 10));
drain.update(1.5, 310, 709, 0);
assert(!drain.cast(null, 310, 709, 0), "the pressure valves warn before firing");
drain.update(.08 + 1.13 * .7, 310, 709, 0);
assert(drain.cast(null, 310, 709, 0), "the marked sluice discharges");
assert(!drain.cast(null, 412, 709, 0), "the neighboring sluice stays open");
drain.reset();
drain.update(1.57 + 1.32 * .5, 310, 709, 1);
assert(drain.cast(null, 636, 582, 1), "the upper shell reaches its bank");
assert(!drain.cast(null, 636, 696, 1), "the space between rolling shells stays clear");
drain.reset();
drain.update(1.74 + 1.46 * .5, 310, 709, 2);
assert(drain.cast(null, 93, 608, 2), "a visible water crest can hit the player");
assert(!drain.cast(null, 310, 608, 2), "the lit bypass remains open");
assert(!drain.cast(null, 616, 608, 2), "there is a second clear bypass");
const { drainShellX, drainShellY } = modules["./drainAssault"];
assert.equal(drainShellX(0, 0), 102);
assert.equal(drainShellX(1.7, 0), 618);
assert.equal(drainShellY(1.7, 0), 704);
assert.equal(drainShellY(3.4, 0), 818);
console.log("PASS Tuberías pressure valves, rolling shell decks, bypasses and shell travel");

const tyrant = assault(journey("comando", routes.comando, 10));
tyrant.update(1, 360, 810, 0);
assert(!tyrant.cast(null, 234, 801, 0), "warning tracers do not harm");
tyrant.update(.45 + 1.12 * .2, 360, 810, 0);
assert(tyrant.cast(null, 234, 801, 0), "tracer follows the gun deck");
assert(!tyrant.cast(null, 234, 704, 0), "leave the gun deck to survive");
tyrant.reset();
tyrant.update(1.62 + 1.38 * .5, 360, 700, 1);
assert(tyrant.cast(null, 360, 724, 1), "shell falls into marked column");
assert(!tyrant.cast(null, 112, 724, 1), "outer column is clear");
tyrant.reset();
tyrant.update(1.7 + 1.84 * .4, 360, 700, 2);
assert(tyrant.cast(null, 362, 600, 2), "crawler hits on its actual track");
assert(!tyrant.cast(null, 362, 700, 2), "middle catwalk is clear");
console.log("PASS Comando tracer decks, locked bombardment and opposite crawler tracks");

const raptor = assault(journey("defensor", routes.defensor, 10));
raptor.update(1, 360, 705, 0);
assert(!raptor.cast(null, 360, 705, 0), "bird warnings do not damage");
raptor.update(.62 + 1.39 * .5, 360, 705, 0);
assert(raptor.cast(null, 360, 705, 0), "the crossing bird can hit");
assert(!raptor.cast(null, 360, 506, 0), "the rescue ring stays above the braid");
raptor.reset();
raptor.update(1.55 + 1.42 * .55, 90, 801, 1);
assert(raptor.cast(null, 90, 801, 1), "the net reaches the firing rail");
assert(!raptor.cast(null, 450, 801, 1), "the marked column stays clear");
raptor.reset();
raptor.update(1.83 + 1.52 * .4, 360, 854, 2);
assert(raptor.cast(null, 360, 854, 2), "the dive hits on its arc");
assert(!raptor.cast(null, 360, 589, 2), "higher approach avoids the dive");
console.log("PASS Defensor braided raptors, rescue ring clearance, locked nets and dive arcs");

const scribe = assault(journey("deletrea", routes.deletrea, 10));
scribe.update(1, 360, 668, 0);
assert(!scribe.cast(null, 360, 664, 0), "a letter guide does not hit before it falls");
scribe.update(.54 + 1.34 * .46, 360, 668, 0);
assert(scribe.cast(null, 360, 580, 0), "a falling letter hits in the marked column");
assert(!scribe.cast(null, 484, 580, 0), "the aisle next to it remains clear");
scribe.reset();
scribe.update(1.74 + 1.51 * .39, 360, 660, 1);
assert(scribe.cast(null, 357, 558, 1), "ink sweeps the top reading row");
assert(!scribe.cast(null, 357, 703, 1), "a different row stays clear");
scribe.reset();
scribe.update(1.8 + 1.73 * .397, 360, 661, 2);
assert(scribe.cast(null, 360, 655, 2), "the first quill hits on its actual run");
assert(!scribe.cast(null, 360, 550, 2), "the upper aisle stays clear");
const { glyphX, glyphY } = modules["./scribeAssault"];
for (let i = 1; i < 12; i++) {
  assert.deepEqual([0,1,2].map(n => glyphY(0,i,n)), [804,711,613]);
  assert.equal(new Set([0,1,2].map(n => glyphX(2,i,n))).size, 3);
  assert.notDeepEqual([0,1,2].map(n=>glyphX(2,i,n)),[0,1,2].map(n=>glyphX(0,i,n)));
}
console.log("PASS Deletrea letter columns, ink lanes, quill passes and two distinct glyph routes");

const messenger = assault(journey("frases", routes.frases, 10));
messenger.update(.9, 360, 715, 0);
assert(!messenger.cast(null, 120, 715, 0), "relay telegraph does not hit");
messenger.update(.74 + 1.31 * .43, 360, 715, 0);
assert(messenger.cast(null, 120, 716, 0), "radio sweep intersects the relay floor");
assert(!messenger.cast(null, 360, 716, 0), "the indicated radio channel is open");
messenger.reset();
messenger.update(1.55 + 1.47 * .5, 360, 719, 1);
assert(messenger.cast(null, 296, 717, 1), "patrol boat hits on its actual track");
assert(!messenger.cast(null, 296, 603, 1), "the ferry route stays above the patrol boat");
messenger.reset();
messenger.update(1.8 + 1.5 * .5, 360, 801, 2);
assert(messenger.cast(null, 120, 801, 2), "the gate blocks its marked left segment");
assert(!messenger.cast(null, 360, 801, 2), "the signaled center opening remains clear");
const { relayX, relayY, messengerDockX, messengerDockY } = modules["./messengerAssault"];
assert.deepEqual([0, 1, 2].map(n => relayX(1, n)), [120, 360, 600]);
assert.deepEqual([0, 1, 2].map(n => relayX(2, n)), [600, 360, 120]);
assert.equal(new Set([0, 1, 2].map(n => relayY(2, n))).size, 3);
assert(messengerDockX(575, 1) > messengerDockX(575, 0));
assert(messengerDockY(1) > messengerDockY(0));
console.log("PASS Frases carrier route, radio channels, signed gate gaps and directional relay posts");

const { weaverCircuit } = modules["./weaverAssault"];
const circuit = weaverCircuit();
circuit.reset(0, 1);
assert.equal(circuit.word(), "verde");
assert.equal(circuit.called(), true);
assert.equal(circuit.called(), false);
assert.equal(circuit.step(.016, 145, 834, 0), "short", "the other green-route source shorts");
assert.equal(circuit.called(), true, "a short repeats the called color");
assert.equal(circuit.step(.016, 145, 834, .1), "wait", "a held decoy shorts once");
assert.equal(circuit.step(.016, 575, 834, .2), "wired", "select the spoken green source");
assert.equal(circuit.step(.016, 508, 751, .3), "wait", "leaving the line slightly is allowed");
assert.equal(circuit.step(.016, 480, 751, .4), "broken", "cutting the corner breaks the charge");
assert.equal(circuit.node(), 0);

circuit.reset(1, 1);
assert.equal(circuit.word(), "amarillo");
assert.equal(circuit.step(.016, 145, 830, 1.5), "wired");
assert.equal(circuit.step(.016, 268, 830, 1.6), "wired");
assert.equal(circuit.step(.016, 268, 701, 1.9), "wait", "closed bridge locks the turn");
assert.equal(circuit.step(.016, 268, 701, 2.7), "wired", "the open bridge feeds the outgoing deck");
assert.equal(circuit.step(.13, 497, 701, 3.1), "strike");

for (const side of [0, 1]) {
  circuit.reset(2, side);
  const px = (x) => side ? 720 - x : x;
  for (const [x, y] of [[146, 841], [146, 584], [386, 584], [386, 771]])
    assert.equal(circuit.step(.016, px(x), y, 2), "wired");
  assert.equal(circuit.step(.2, px(566), 771, 3), "wait", "the outer coil needs a full charge");
  assert.equal(circuit.step(.2, px(566), 771, 3.2), "strike");
}

const spider = assault(journey("conecta", routes.conecta, 10));
spider.update(.5, 145, 805, 0);
assert(!spider.cast(null, 145, 535, 0), "the first cable is only telegraphing");
spider.update(1.02 + 1.25 * .5, 145, 805, 0);
assert(spider.cast(null, 145, 711, 0), "tracking current hits on the visible line");
assert(!spider.cast(null, 215, 711, 0), "a neighboring wire bank is safe");
spider.reset();
spider.update(1.62 + 1.16 * .5, 360, 695, 1);
assert(spider.cast(null, 214, 695, 1), "the front jaw hits along its visible row");
assert(!spider.cast(null, 214, 750, 1), "an adjacent row stays open");
spider.reset();
spider.update(1.47 + 1.41 * .5, 360, 720, 2);
assert(spider.cast(null, 617, 704, 2), "the advancing ring is dangerous at its edge");
assert(!spider.cast(null, 481, 704, 2), "the center is safe after the ring has passed");
console.log("PASS Conecta polarity, continuity, folding bridge, two coil routes and three web attacks");

const { mirrorBoard } = modules["./twinsAssault"];
const mirrors = mirrorBoard({ round() { throw Error("re-dealt the completed lesson"); } });
for (const [id, es, en] of [["apple", "manzana", "apple"], ["house", "casa", "house"], ["table", "mesa", "table"]])
  mirrors.remember({ id, es, en, emoji: "" });
mirrors.reset(0, 1);
assert.equal(mirrors.step(157, 619, 157, 619, 1.5), "wait", "a stationary player does not preselect a mirror");
const select = (x, y, targetX, targetY, time) => {
  mirrors.arm(time);
  return mirrors.step(x, y, targetX, targetY, time);
};
assert.equal(select(157, 619, 157, 619, 1), "wait", "preview does not turn a card");
assert.equal(select(157, 619, 563, 619, 1.6), "wait", "passing a mirror does not select it");
assert.equal(select(157, 619, 157, 619, 1.6), "echo");
assert.equal(mirrors.word().es, "mesa", "the face uses vocabulary from the completed room");
assert.equal(select(360, 619, 360, 619, 2), "miss", "the other meaning cracks the reflection");
assert.equal(mirrors.count(), 0);
assert.equal(select(360, 810, 360, 810, 2.3), "wait", "the burst leaves time for a glance");
assert.equal(select(360, 810, 360, 810, 3), "echo");
assert.equal(select(157, 619, 157, 619, 3.4), "strike");

mirrors.reset(1, 2);
assert.equal(select(563, 810, 563, 810, 1.8), "wait", "moving cards cannot be picked during the slide");
assert.equal(select(563, 810, 563, 810, 2.2), "echo");
assert.equal(select(360, 810, 360, 810, 2.7), "strike", "the translated card has moved with its row");

mirrors.reset(2, 0);
assert.equal(select(563, 585, 563, 585, 2.4), "echo");
assert.equal(select(360, 707, 360, 707, 2.7), "echo", "the recorded echo keeps the word");
assert.equal(mirrors.count(), 2, "two cards cannot damage the final twin");
assert.equal(select(563, 829, 563, 829, 3), "strike");

const twins = assault(journey("parejas", routes.parejas, 10));
twins.update(.8, 360, 620, 0);
assert(!twins.cast(null, 55, 619, 0), "the mirror shard is only a warning");
twins.update(.78 + .63, 360, 620, 0);
assert(twins.cast(null, 360, 619, 0));
assert(!twins.cast(null, 360, 680, 0));
twins.reset();
twins.update(1.48 + .61, 170, 804, 1);
assert(twins.cast(null, 157, 715, 1), "the falling shutter strikes its lit column");
assert(!twins.cast(null, 360, 715, 1));
twins.reset();
twins.update(1.52 + .68, 360, 805, 2);
assert(twins.cast(null, 250, 715, 2));
assert(!twins.cast(null, 540, 715, 2), "the marked green gap is safe");
console.log("PASS Parejas vocabulary reuse, mismatches, shifting row, triplet lock and three warning patterns");

const { merchantOrder, crateX } = modules["./merchantAssault"];
const order = merchantOrder({ round() { throw Error("The arena did not use completed orders"); } });
for (const [id, es, en] of [["apple", "manzana", "apple"], ["pear", "pera", "pear"], ["egg", "huevo", "egg"]])
  order.remember({ id, es, en, emoji: "" });

function reach(t) {
  const point = order.next(t);
  return order.step(point.x, point.y, point.x, point.y, t);
}
order.reset(0, 1);
assert.equal(order.word(), "huevo");
assert.equal(reach(.02), "wait", "loading waits while the order is being called");
order.clearCall(order.version());
const wrongCrate = crateX(0, 0, 1, .16);
assert.equal(order.step(wrongCrate, 592, wrongCrate, 592, .16), "wrong");
assert.equal(order.word(), "huevo", "a wrong parcel returns the same order");
assert.equal(order.called(), true);
order.clearCall(order.version());
assert.equal(reach(.9), "load");
assert.equal(reach(1.3), "strike");

order.reset(1, 2);
order.clearCall(order.version());
assert.equal(reach(.35), "load");
assert.equal(order.step(145, 885, 145, 885, .8), "wait", "the unscanned crate cannot dispatch");
assert.equal(reach(1.5), "stamp");
assert.equal(reach(1.8), "wait", "a closed inspection gate rejects the delivery");
assert.equal(reach(2.6), "strike");

order.reset(2, 3);
order.clearCall(order.version());
const firstWord = order.word();
assert.equal(reach(.3), "load");
assert.equal(reach(.8), "pack");
assert.equal(order.packed(), 1);
assert.notEqual(order.word(), firstWord);
assert.equal(reach(1.2), "wait", "the second ingredient has its own call");
order.clearCall(order.version());
assert.equal(reach(1.7), "load");
assert.equal(reach(2.2), "pack");
assert.equal(order.packed(), 2);
const startX = order.next(2.4).x;
assert.notEqual(order.next(3).x, startX, "the truck changes position");
assert.equal(reach(3), "strike");

const merchant = assault(journey("bandejas", routes.bandejas, 10));
merchant.update(.8, 360, 704, 0);
assert(!merchant.cast(null, 60, 704, 0), "the tax roller is still a warning");
merchant.update(.79 + .605, 360, 704, 0);
assert(merchant.cast(null, 360, 704, 0));
assert(!merchant.cast(null, 360, 760, 0));
merchant.reset();
merchant.update(1.56 + .615, 160, 805, 1);
assert(merchant.cast(null, 165, 711, 1) && merchant.cast(null, 555, 711, 1));
assert(!merchant.cast(null, 360, 711, 1), "the aisle between the rollers is open");
merchant.reset();
merchant.update(1.66 + .71, 360, 805, 2);
assert(merchant.cast(null, 451, 592, 2));
assert(!merchant.cast(null, 451, 648, 2), "the lane edge is safe during the rush");
console.log("PASS Bandejas correct cargo, returning decoy, scanner, timed gate, packed order and three physical attacks");

const pantry = merchantOrder({
  round() {
    return { options: [
      { id: "bread", es: "pan", en: "bread", emoji: "" },
      { id: "milk", es: "leche", en: "milk", emoji: "" },
    ] };
  },
});
pantry.reset(2, 3);
pantry.clearCall(pantry.version());
const unavailableX = crateX(2, 2, 3, .2);
assert.equal(pantry.step(unavailableX, 816, unavailableX, 816, .2), "wait", "an empty belt cannot steal a delivery");
const firstParcel = { ...pantry.next(.6) };
assert.equal(pantry.step(firstParcel.x, firstParcel.y, firstParcel.x, firstParcel.y, .6), "load");
const packing = { ...pantry.next(.9) };
assert.equal(pantry.step(packing.x, packing.y, packing.x, packing.y, .9), "pack");
assert.equal(pantry.word(), "leche", "a two-item focus pack serves both meanings");
console.log("PASS Bandejas two-item focus pack does not populate an empty belt");

const { ramBatteries, ramBatteryX } = modules["./ramBatteries"];
let displayedBunker = "";
const batteries = ramBatteries({
  round() { throw Error("A bunker did not use a completed repair"); },
  setPrompt(prompt) { displayedBunker = prompt.es; },
});
for (const [id, es] of [["1", "casa"], ["2", "árbol"], ["3", "luna"]])
  batteries.remember({ id, es, en: id, emoji: "" });
batteries.reset(0, 1);
assert.equal(batteries.word(), "luna");
assert.equal(displayedBunker, batteries.word(), "the HUD changes when the new bunker is dealt");
assert.equal(batteries.step(.62, 360, 801, 360, .2, false), "wait", "the radio order is still pending");
batteries.listen(batteries.version());
assert.equal(batteries.step(.62, 129, 801, 129, .8, false), "wrong");
assert.equal(batteries.word(), "luna", "the wrong bunker keeps the repair order");
assert.ok(batteries.called());
batteries.listen(batteries.version());
assert.equal(batteries.step(.62, 360, 801, 360, 1.5, false), "armed");
assert.equal(batteries.step(.62, 360, 801, 360, 2.2, false), "wait", "the cannon does not waste a shot in port");

function shoot(phase, part, order, when, flight, expected) {
  const x = ramBatteryX(phase, part, order, when + flight);
  assert.equal(batteries.step(.57, x, 801, x, when, false), "fire");
  assert.equal(batteries.shot(), true, "pulling the trigger alone cannot damage the ram");
  assert.equal(batteries.step(flight, x, 801, x, when + flight, false), expected);
}
shoot(0, 0, 1, 2.5, .25, "strike");

batteries.reset(1, 2);
batteries.listen(batteries.version());
assert.equal(batteries.step(.62, 591, 801, 591, .8, false), "armed");
shoot(1, 0, 2, 1.45, .22, "break");
assert.equal(batteries.stage(), 1, "the exposed engine still needs its own impact");
shoot(1, 1, 2, 2.14, .26, "strike");

batteries.reset(2, 3);
batteries.listen(batteries.version());
assert.equal(batteries.step(.62, 129, 801, 129, .8, false), "armed");
shoot(2, 0, 3, 1.2, .22, "break");
shoot(2, 1, 3, 1.72, .22, "break");
shoot(2, 2, 3, 2.26, .25, "ricochet");
assert.equal(batteries.stage(), 2);
shoot(2, 2, 3, 3.07, .25, "strike");
console.log("PASS Invasores called bunker, wrong repair, real projectile, escort armor and timed core");

const guidingRam = assault(journey("invasores", routes.invasores, 10));
guidingRam.update(1.52 + (801 - 512) / (904 - 512) * 1.22, 620, 801, 2);
const gap = guidingRam.guideX(620, 620, 801, 2);
assert(guidingRam.cast(null, 620, 801, 2));
assert(!guidingRam.cast(null, gap, 801, 2), "the guided escape uses the painted plasma gap");

const smallBattery = ramBatteries({
  setPrompt() {},
  round() {
    return { options: [
      { id: "sun", es: "sol", en: "sun", emoji: "" },
      { id: "moon", es: "luna", en: "moon", emoji: "" },
    ] };
  },
});
smallBattery.reset(2, 1);
smallBattery.listen(smallBattery.version());
assert.equal(smallBattery.step(.62, 591, 801, 591, 2, true), "wait", "an unused bunker cannot steal a repair");
assert.equal(smallBattery.step(.62, 360, 801, 360, 2.6, true), "armed");

const { jailBeam, jailGate } = compile("jailMaze");
assert.equal(jailGate(23, 0, false), false, "a missing lantern key leaves the portcullis shut");
assert.equal(jailGate(23, 1.4, true), true);
assert.equal(jailGate(25, 1.4, true), false, "the other portcullis uses a different timing window");
assert.equal(jailGate(23, 2.5, true), false);
assert.equal(jailGate(25, 2.5, true), true);
assert.equal(jailBeam(59, 12.8), 1, "the eye marks the lower corridor before impact");
assert.equal(jailBeam(59, 13.8), 2);
assert.equal(jailBeam(70, 13.8), 0, "the wall stops the beam");
assert.equal(jailBeam(81, 13.8), 0, "the floor beyond the wall stays safe");
console.log("PASS Laberinto staggered portcullises, timed warnings and wall-limited beam");

const { toadStone, toadMouth, toadTongue } = compile("toadCrossing");
assert.notEqual(toadStone(2, 3, 0, 0), toadStone(2, 3, 0, 1), "the final throat is a moving landing");
assert.equal(toadMouth(2.24), true);
assert.equal(toadMouth(2.26), false);
assert.equal(toadMouth(3.52), true);
assert.equal(toadTongue(1.9), 0);
assert.equal(toadTongue(2.2), 1, "amber warning precedes the physical tongue");
assert.equal(toadTongue(3.2), 2);
assert.equal(toadTongue(4.12), 0);
console.log("PASS Piedras moving throat, landing windows and tongue warning");

const { goatRidge, goatTop, goatWarning } = compile("goatSummit");
assert.notEqual(goatRidge(2, 4, 0, 0), goatRidge(2, 4, 0, 1));
assert.equal(goatTop(2.5), true);
assert.equal(goatTop(2.8), false);
assert.equal(goatTop(3.7), true);
assert.equal(goatWarning(.8), 0);
assert.equal(goatWarning(1.1), 1);
assert.equal(goatWarning(2.1), 2);
assert.equal(goatWarning(3.2), 0);
console.log("PASS Escalada moving crest, closed window, and telegraphed rockfall");

const { rivalLift, rivalBalance } = compile("rivalRoad");
assert.equal(rivalLift(0), 0);
assert.ok(rivalLift(.43) > 120, "a centered jump clears the road");
assert.ok(rivalLift(.06) < 35, "an early jump is back near the road at impact");
assert.equal(rivalBalance(.10, false), true);
assert.equal(rivalBalance(.40, false), false);
assert.equal(rivalBalance(.40, true), true, "the earned relic widens the safe balance strip");
console.log("PASS Carriles jump timing and real centered beam tolerance");
