import { readFileSync } from "node:fs";
import { Game } from "../../src/quest/secret/game";
import { planAdventure, type Lesson } from "../../src/quest/secret/lesson";
import { ALL_WORDS, SPELLED } from "../../src/quest/words";
import { newCard } from "../../src/quest/srs";

export function auditRequests(
  audio: Lesson["audio"],
  check: (v: boolean, name: string) => void,
) {
  const voice = JSON.parse(
    readFileSync("public/voice-clips/manifest.json", "utf8"),
  ).clips.narrator;
  const due = [
    "huella",
    "ancla",
    "espejo",
    "puerto",
    "cangrejo",
    "mercancía",
    "el viento",
  ].map((es) => SPELLED.get(es)!);
  const miss = SPELLED.get("cangrejo")!;
  const cards = (id: string) =>
    id === miss.id
      ? {
          ...newCard(),
          wrong: 1,
          last: Date.now() - 86400000,
          due: Date.now() - 86000000,
        }
      : {
          ...newCard(),
          right: 3,
          box: 3,
          last: Date.now() - 86400000,
          due: Date.now() + 86400000,
        };
  for (let level = 1; level <= 12; level++) {
    const deck = planAdventure(
      ALL_WORDS,
      cards,
      null,
      level,
      (es) => !!voice[es],
    );
    const g = new Game({ ...deck, audio }, { hero: "girl", gear: () => 0 });
    const other = planAdventure(
      ALL_WORDS,
      (id) =>
        due.some((w) => w.id === id) ? { ...cards(id), due: 1 } : cards(id),
      null,
      level,
      (es) => !!voice[es],
    );
    const assigned = other.requests.map((b) => b.word.id);
    const orders = [other.tasks[0], other.tasks[2], other.tasks[4]];
    check(
      orders.every(
        (b) => due.includes(b.word) && !assigned.includes(b.word.id),
      ),
      "three separate engine reviews enter the actual route in chapter " +
        level,
    );
    check(
      g.errands?.current?.word === miss,
      "yesterday's missed crab is requested with its own drawing in chapter " +
        level,
    );
  }
}
