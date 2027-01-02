import { pool, route, studyChapter } from "../../src/quest/store";
import { strict as assert } from "node:assert";
import {
  advance,
  enterNext,
  newTrip,
  startRound,
  schemes,
  type Trip,
} from "../../src/quest/immersive";

import { Travel } from "../../src/quest/secret/CityHud";
import { renderToStaticMarkup } from "react-dom/server";
export function roadTripChecks() {
  for (let chapter = 1; chapter <= 20; chapter++) {
    const trip = newTrip(chapter);
    trip.cleared = trip.departure = true;
    const render = () =>
      renderToStaticMarkup(Travel({ trip })).replace(/<[^>]+>/g, " ");
    assert(render().includes("Salir · Camino " + chapter + " →"));
    trip.travelled = true;
    assert(
      !/\b(?:al|a)\s+el\b/i.test(render()),
      "use the contracted article for chapter " + (chapter + 1),
    );
    assert(render().includes("Camino " + (chapter + 20)));
  }
  const classic = route(),
    before = pool().length;
  const current = newTrip(20);
  studyChapter(current.chapter);
  assert(
    pool().length > before,
    "the city alone must not limit the last episode's word bank",
  );
  assert.equal(route(), classic);
  studyChapter();
  assert.equal(pool().length, before);
  let t = newTrip(1);
  assert(!startRound(t, "camino-2"));
  for (let n = 1; n <= 20; n++) {
    assert.equal(
      t.chapter,
      n,
      "a road must deliver the player to the next chapter",
    );
    assert(!startRound(t, "camino-" + n));
    t.flags.relic = n * 2;
    for (const game of schemes[n - 1]) {
      t.discovered.push(game);
      const old = startRound(t, game)!;
      assert(advance(t, old, "quit"));
      assert(!advance(t, old, "lost"));
      assert(advance(t, startRound(t, game)!, "lost"));
    }
    t.cleared = t.departure = true;
    t.town = "room-" + n;
    assert(!startRound(t, "camino-" + (20 + n)));
    const road = "camino-" + n;
    for (const outcome of ["lost", "quit"] as const) {
      assert(advance(t, startRound(t, road)!, outcome));
      assert.equal(t.chapter, n);
      assert(t.departure);
    }
    const ticket = startRound(t, road)!;
    t = JSON.parse(JSON.stringify(t)) as Trip;
    assert(advance(t, ticket, "won"));
    assert(!advance(t, ticket, "won"));
    if (n < 20) assert(enterNext(t));
    if (n === 14) {
      assert(!startRound(t, "camino-25"));
      t.cleared = t.departure = true;
      assert(!startRound(t, "camino-36"));
      assert(advance(t, startRound(t, "camino-25")!, "won"));
      assert.equal(t.chapter, 5);
      assert(t.cleared && !t.departure);
      assert.equal(t.flags.relic, 10);
      assert.equal(t.snapshot, "room-5");
      assert.deepEqual(t.done, schemes[4]);
      assert(!startRound(t, "camino-35"));
      t.departure = true;
      assert(advance(t, startRound(t, "camino-35")!, "won"));
      t.cleared = false;
    }
  }
  assert.equal(t.chapter, 20);
  assert(t.travelled);
  assert(advance(t, startRound(t, "camino-21")!, "won"));
  assert.equal(t.chapter, 1);
  assert.equal(t.unlock, 20);
  t.departure = true;
  assert(advance(t, startRound(t, "camino-40")!, "won"));
  assert.equal(t.chapter, 20);
  assert.equal(t.snapshot, "room-20");
  console.log(
    "ok continuous journey, visited chapters, all departures, rematches and destination roads",
  );
}
if (import.meta.main) roadTripChecks();
