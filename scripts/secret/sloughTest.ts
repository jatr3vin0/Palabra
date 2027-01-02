import { strict as assert } from "node:assert";
import { readFileSync, existsSync } from "node:fs";
import {
  basin,
  marshActions,
  marshPortals,
  marshWord,
  operateBasin,
  type MarshAction,
  type Basin,
} from "../../src/quest/secret/slough";
import { pictured } from "../../src/quest/pictureRequests";
export function sloughChecks() {
  const clips = JSON.parse(
    readFileSync("public/voice-clips/manifest.json", "utf-8"),
  ).clips.narrator;
  const actions = Object.keys(marshActions) as MarshAction[];
  for (const a of actions)
    assert(
      pictured(
        marshWord(a),
        (s) => !!clips[s] && existsSync("public/voice-clips/" + clips[s]),
      ),
      a,
    );
  const play = (s: Basin, seq: MarshAction[]) => seq.reduce(operateBasin, s);
  const byPortal: Record<string, MarshAction[]> = {
    piedras: ["step"],
    barriles: ["tie", "release", "tie", "tie"],
    serpiente: ["turn", "pick", "turn"],
  };
  for (const a of Object.keys(byPortal))
    for (const b of Object.keys(byPortal))
      if (a !== b) {
        let s = basin();
        for (const k of [
          a,
          b,
          Object.keys(byPortal).find((k) => k !== a && k !== b)!,
        ]) {
          s = play(s, byPortal[k]);
          assert(marshPortals(s).includes(k));
        }
        assert.equal(marshPortals(s).length, 3);
        assert(!operateBasin(s, "open").causeway);
        s = play(s, [
          "fill",
          "step",
          "lower",
          "help",
          "tie",
          "release",
          "open",
        ]);
        assert(s.causeway);
      }
  // Flood the state graph. Every reachable state must lead to a solution
  // even if a saved game is resumed at that exact point.
  const nodes = [basin()],
    known = new Set<string>(),
    reversed = new Map<string, string[]>(),
    solved: string[] = [];
  const key = JSON.stringify;
  for (const s of nodes) {
    const id = key(s);
    if (known.has(id)) continue;
    known.add(id);
    if (s.rescued && s.causeway && marshPortals(s).length === 3)
      solved.push(id);
    for (const a of actions) {
      const next = operateBasin(JSON.parse(id), a);
      assert.equal(key(next), key(operateBasin(s, a)));
      if (key(next) === id) continue;
      if (!known.has(key(next))) nodes.push(next);
      const parents = reversed.get(key(next)) ?? [];
      parents.push(id);
      reversed.set(key(next), parents);
    }
  }
  const reachable = new Set(solved);
  for (const k of reachable)
    for (const prev of reversed.get(k) ?? []) reachable.add(prev);
  assert.equal(reachable.size, known.size);
  console.log(
    "ok slough mechanics,",
    known.size,
    "recoverable states and six discovery orders",
  );
}
if (import.meta.main) sloughChecks();
