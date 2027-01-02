import { existsSync, readFileSync } from "node:fs";
import { Game } from "../../src/quest/secret/game";
import {
  guideTake,
  planAdventure,
  type Lesson,
} from "../../src/quest/secret/lesson";
import { ALL_WORDS } from "../../src/quest/words";
import { newCard } from "../../src/quest/srs";

import { GAMES } from "../../src/quest/games";
import { withListening } from "../../src/quest/games/listening";
import { lessonFor } from "../../src/quest/lesson";
import { Session, type Engine } from "../../src/quest/engine";
import { become } from "../../src/quest/players";
import {
  introduceForm,
  rec,
  resetAll,
  rereadStore,
  flushMastery,
} from "../../src/quest/store";
import {
  pictured,
  pictureRequests,
  validRequest,
} from "../../src/quest/pictureRequests";
import { restoreRequests } from "../../src/quest/secret/errands";
import { Vault } from "../../src/quest/secret/vault";
import { womanCut } from "../../src/quest/secret/peregrinas";
import { lines } from "../../src/quest/secret/directions";

// Runs last, with isolated storage. Exercise a real game session for an
// unlisted future game. Never award a vocabulary win for finding cargo.
function auditRegistry(
  audio: Lesson["audio"],
  check: (v: boolean, name: string) => void,
) {
  resetAll();
  const manifest = JSON.parse(
    readFileSync("public/voice-clips/manifest.json", "utf8"),
  ).clips.narrator;
  const voiced = (es: string) =>
    !!manifest[es] && existsSync("public/voice-clips/" + manifest[es]);
  check(
    ["pergamino", "muy bien"].every(
      (es) => !!guideTake(es, false, false) && !guideTake(es, true, false),
    ),
    "a guide line sharing a lesson name cannot replace its exact narrator recording",
  );
  const bank = ALL_WORDS.filter((w) => pictured(w, voiced));
  check(
    bank.length >= 3938 &&
      bank.length ===
        ALL_WORDS.filter((w) => pictured(w, (es) => !!manifest[es])).length,
    "at least 3938 canonical drawings with a real exact narrator file",
  );
  check(
    !pictured({ ...bank[0], emoji: bank[1].emoji }, voiced) &&
      !pictured(bank[0], () => false) &&
      pictureRequests({ words: bank.slice(0, 3), voiced }).length === 0,
    "a swapped drawing, absent recording or insufficient choices cannot create a request",
  );
  check(
    GAMES.length >= 55 &&
      GAMES.every((g) => !!lessonFor(g.id)?.pack?.words.length),
    "every registered game gets its player pack",
  );
  check(
    Array.from({ length: 40 }, (_, k) =>
      lessonFor("camino-" + (k + 1), { road: k }),
    ).every((l) => !!l?.pack?.words.length),
    "all forty roads draw their player pack",
  );
  resetAll();
  const game = withListening({
    ...GAMES[0],
    id: "nuevo-999",
    make: () => ({ draw() {}, update() {} }),
  });
  const p = lessonFor(game.id)!.pack!;
  for (const w of p.words) introduceForm(w);
  const s = new Session(
    { setScene() {} } as unknown as Engine,
    game,
    { prompt() {}, hud() {}, finish() {} },
    null,
    1,
    p.words,
    p,
  );
  const r = s.round(4, { mode: "w2p", speak: false });
  s.answer(false, 1, 1, r.target, true, 4);
  check(
    typeof s.scene.listening === "function",
    "a new game participates in shared listening without editing an allowlist",
  );
  const deck = pictureRequests({ voiced, now: Date.now() + 86400000 });
  check(
    rec(r.target.id).wrong === 1 && deck[0]?.word === r.target,
    "a true game miss becomes tomorrow's first courier request",
  );
  check(
    new Set(deck.map((b) => b.word)).size === deck.length &&
      deck.every((b) => validRequest(b, voiced)) &&
      pictureRequests({
        voiced,
        fits: (w) => w === r.target,
        now: Date.now() + 86400000,
      }).length === 1,
    "jobs use distinct targets, compatible slots and four unambiguous drawings",
  );
  check(
    !pictureRequests({
      voiced,
      now: Date.now() + 86400000,
      avoid: new Set([r.target.id]),
    }).some((b) => b.word === r.target),
    "a word reserved by another encounter cannot also be assigned to a courier",
  );
  flushMastery();
  become(2, false);
  rereadStore();
  const second = rec(r.target.id).wrong;
  become(1, false);
  rereadStore();
  check(
    second === 0 && rec(r.target.id).wrong === 1,
    "two players on one phone have independent review histories",
  );
  const b = deck[0],
    ids = [b.word.id, ...b.choices.map((w) => w.id)];
  check(
    restoreRequests([ids])[0]?.word === b.word &&
      !restoreRequests([ids, ids]).length &&
      !restoreRequests([[...ids.slice(0, 4), ids[1]]]).length &&
      !restoreRequests([["bad", ...ids.slice(1)]]).length,
    "saved cargo resolves by ID and rejects invalid boards",
  );
  const calls: string[][] = [];
  const g = new Game(
    {
      ...planAdventure(ALL_WORDS, () => newCard(), null, 1, voiced),
      requests: deck,
      audio: {
        ...audio,
        busy: false,
        sayAs: (actor: string, line: string, _deep: boolean, word: string) =>
          calls.push([actor, line, word]),
      } as unknown as Lesson["audio"],
    },
    { hero: "girl", gear: () => 0 },
  );
  g.phase = "vault";
  g.round = 1;
  g.vault = new Vault(1);
  g.startRoute();
  const a = g.errands;
  a.find(g);
  a.meet(g);
  check(
    a.page === "choose" &&
      calls.some(
        ([actor, text, word]) =>
          actor === "caridad" &&
          text === lines.choose &&
          !!womanCut(text, actor) &&
          word === b.word.es,
      ),
    "courier speaks her whole direction before the exact narrator word",
  );
  const view = readFileSync("src/quest/secret/ErrandPanel.tsx", "utf8")
    .split('className="sw-sample"')[1]
    ?.split("</div>")[0];
  check(
    !!view &&
      view.includes('<Mark name="bulb"') &&
      !view.includes('<Mark name="close"'),
    "the revealed correct drawing carries a hint lamp, never a wrong-answer cross",
  );
  a.hint(g);
  a.next(g);
  a.pick(g, b.choices.indexOf(b.word));
  check(
    g.company.ward &&
      a.index === 1 &&
      rec(b.word.id).wrong === 1 &&
      !rec(b.word.id).right,
    "a hinted delivery has real combat value and never manufactures mastery",
  );
  resetAll();
}

const phone = new Map<string, string>();
Object.assign(globalThis, {
  window: { setTimeout: () => 1 },
  localStorage: {
    getItem: (k: string) => phone.get(k) ?? null,
    setItem: (k: string, v: string) => phone.set(k, v),
    removeItem: (k: string) => phone.delete(k),
  },
});
auditRegistry(
  { say() {}, stop() {}, fx() {} } as unknown as Lesson["audio"],
  (ok, name) => {
    console.log(ok ? "ok" : "BAD", name);
    if (!ok) process.exitCode = 1;
  },
);
