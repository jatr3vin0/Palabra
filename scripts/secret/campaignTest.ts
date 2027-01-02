import { scoutAhead } from "../../src/quest/secret/crypt";
import { Game } from "../../src/quest/secret/game";
import { Vault, lights, tile, breakable } from "../../src/quest/secret/vault";
import { planAdventure, type Lesson } from "../../src/quest/secret/lesson";
import { pool } from "../../src/quest/store";
import { newCard } from "../../src/quest/srs";
import { portraits, shops, offers } from "../../src/quest/secret/fair";
import { host } from "../../src/quest/secret/ravine";
import { bookmark, reopen } from "../../src/quest/secret/bookmark";
import { readFileSync } from "node:fs";
import { Castle } from "../../src/quest/secret/castle";
import { Harbor } from "../../src/quest/secret/port";
import { Hollow } from "../../src/quest/secret/hollow";
import { travelers, counterOffer } from "../../src/quest/secret/company";
import { isWoman, womanCut } from "../../src/quest/secret/peregrinas";
import { castClips } from "../../src/quest/secret/stories";
import { heading } from "../../src/quest/secret/vault";

export function auditCampaign(audio: Lesson["audio"], check: (value: boolean, label: string) => void) {
  for(const level of [1,2,3]){
    const pack={...planAdventure(pool(),()=>newCard(),null,level),audio};
    const g=new Game(pack,{hero:"boy",gear:()=>0});
    const v=g.vault=level===1?new Vault(1):new Harbor(false,level===3);
    g.phase="vault";
    const wing=v.marks.find(m=>m.kind==="B")!;
    for(const m of v.marks)m.done=m!==wing;
    v.x=wing.x;v.z=wing.z;
    check(scoutAhead(g,v,3)===wing,"an idle creature uses the real actor on the low tier "+level);
    wing.done=true;
    check(!scoutAhead(g,v,0),"defeated patrol stays gone "+level);
  }
  const render=readFileSync("src/quest/secret/crypt.ts","utf8");
  check(render.includes("scoutAhead(g,v,tier)")&&!render.includes("(g.harbor?.tower||g.harbor?.pass)"),
    "visible patrols in the first three chapters use the same actor as combat");
  for (let chapter = 1; chapter <= 12; chapter++) {
    const pack = { ...planAdventure(pool(), () => newCard(), null, chapter), audio };
    const g = new Game(pack, { hero: "girl", gear: () => 0 });
    g.phase = "pull";
    g.age = 1.55;
    g.tick(0.03);
    const rooms = chapter === 1 ? [new Vault(1), new Vault(2), new Vault(3)] : [g.vault!];
    const marks = rooms.flatMap((v) => v.marks);
    const foes = marks.filter((m) => "BGMFX".includes(m.kind));
    check(foes.filter(m=>m.kind!=="F").length>=20,"chapter "+chapter+" has twenty creatures even without fire towers");
    const supplies = marks.filter(breakable);
    const label = "chapter " + chapter + " ";
    check(
      foes.length >= 20 &&
        new Set(foes.map((m) => m.kind)).size >= 3 &&
        rooms.every((v) =>
          v.marks.every(
            (m) =>
              !"BGMFX".includes(m.kind) ||
              v.marks.filter((a) => a.index === m.index && "BGMFX".includes(a.kind)).length === 1,
          ),
        ),
      label + "has twenty distinct encounters across at least three roles",
    );
    const caches = rooms.flatMap((v) => [
      ...lights(g, v),
      ...v.marks.filter((m) => m.kind === "C" || m.kind === "Z"),
    ]);
    check(
      supplies.length >= 7 && new Set(caches).size >= 10,
      label + "has breakables and ten separate star sites or treasure caches",
    );
    const stops = rooms.flatMap((v) => g.company.stops(g, v));
    const hosts = g.ravine
      ? marks.map(host).filter(Boolean)
      : g.fair
        ? marks
            .filter((m) => shops.includes(m.kind))
            .map((m) => ({ face: portraits[m.kind], cost: offers[m.kind].cost }))
        : stops;
    check(
      new Set(hosts.map((a) => a?.face)).size >= 3 && hosts.some((a) => a && a.cost > 0),
      label + "has three distinct optional visitors and a priced offer",
    );
    const test = new Game(pack, g.outfit);
    test.phase = "pull";
    test.age = 1.55;
    test.tick(0.03);
    if (chapter === 1) {
      test.phase = "vault";
      test.vault = new Vault(1);
    }
    if (test.ravine) {
      test.ravine.lastWord = "el escudo";
      test.ravine.charged = true;
      test.ravine.invoke(test);
    } else {
      test.company.charge(test, "el escudo");
      test.company.invoke(test);
    }
    check(
      test.blessing &&
        (test.ravine ? !test.ravine.charged && test.ravine.ward : !test.company.word && test.company.ward),
      label + " can use a spoken word again on the road",
    );
    if (test.fair) {
      test.fair.active = 1;
      test.fair.doneJobs[1] = 2;
      test.fair.count = 2;
      test.company.charge(test, "la espada");
      test.company.invoke(test);
      check(
        !!test.fair.mechanism && test.company.word === "la espada" && card.includes("g.fair?.mechanism"),
        "the rail controls own their screen space and preserve the charged word",
      );
    }
    if (g.ravine) {
      const v = g.ravine;
      v.trade = marks.find((m) => m.kind === "e" || m.kind === "c" || m.kind === "r" || m.kind === "y");
      v.coins = 9;
      v.bargain(g, true);
    } else if (g.fair) {
      g.fair.pending = marks.find((m) => m.kind === "h");
      g.fair.device = "trade";
      g.age = 2;
      g.lock = 0;
      g.fair.operate(g, 0);
    } else {
      g.phase = "vault";
      g.round = 1;
      const v = (g.vault = rooms[0]),
        s = stops[0];
      v.x = s.mark.x;
      v.z = s.mark.z;
      g.company.meet(g);
      g.company.coins = 3;
      g.company.deal(g);
      g.company.close(g);
    }
    check(
      !!g.company.ally && !g.company.ready,
      label + " a real friendly bargain recruits an ally who still needs three victories",
    );
    // The companion must come from the visit and earn a real count of
    // finishes. Exercise the contact, range and death path for each role.
    const room = g.vault!;
    for (const f of room.marks.filter((m) => "BGMX".includes(m.kind)).slice(0, 3)) {
      room.foe = f;
      room.life = 1;
      room.max = 4;
      room.blocked = 2;
      room.riposte = true;
      room.x = f.x;
      room.z = f.z + 1.9;
      room.yaw = heading(room, f);
      room.act(g);
    }
    check(g.company.ready && g.company.victories === 3, label + " three defeated enemies ready the companion");
    // Topology test with all spans raised. The separate route tests earn
    // each span in order, including the castle workshop.
    let paths = true;
    for (const v of rooms) {
      v.x = v.start.x;
      v.z = v.start.z;
      v.count = v.need;
      if (g.castle)
        paths = paths && g.castle.recall({ ...g.castle.memory(), keys: 3, companion: "a", beams: 65535 });
      if (g.fair) g.fair.doneJobs = [4, 4, 3, 3];
      if (g.hollow) g.hollow.lights = [4, 4, 4];
      for (const m of v.marks) if ("HVJCLW".includes(m.kind)) m.done = true;
      for (const m of v.marks)
        if (
          foes.includes(m) ||
          caches.includes(m) ||
          stops.some((s) => s.mark === m) ||
          (host(m) && !!g.ravine) ||
          (g.fair && shops.includes(m.kind))
        ) {
          if (!v.path(m).length) paths = false;
        }
    }
    check(paths, label + " paths reach every encounter, visitor and cache on the opened map");
    g.vault = undefined;
    g.phase = "fight";
    g.round = 3;
    g.attack = "rest";
    g.duration = 3;
    g.z = -3.8;
    g.bz = -7;
    g.counter = 1.6;
    const before = g.dragon;
    g.strike();
    for (let i = 0; i < 20 && !g.company.joined; i++) g.tick(0.035);
    const again = new Game(pack, g.outfit);
    reopen(bookmark(g), chapter)?.resume(again);
    check(
      g.company.joined && before > g.dragon && again.company.joined && !again.company.answer(),
      label + " a timed counter uses the friend once across a reload",
    );
  }
}

const card = readFileSync("src/quest/secret/CompanyHud.tsx", "utf8");
const layout = readFileSync("src/quest/secret/CompanyHud.css", "utf8");
export function testCampLayout(check: (value: boolean, label: string) => void) {
  check(
    !card.includes('className="sw-bargain"') && layout.includes("sw-take"),
    "visitor captions are independent of square buttons in the fair",
  );
  check(
    /\.sw-call\{bottom:calc\(var\(--base\) \+ var\(--button\) \* 1.43 \+ 6\dpx/.test(layout),
    "the two camp actions sit above the portrait turn buttons",
  );
}

export function testCompany(audio: Lesson["audio"], check: (value: boolean, label: string) => void) {
  const voice = JSON.parse(readFileSync("public/voice-clips/manifest.json", "utf8")).clips.narrator;
  for (const [role, [, intro, reply]] of Object.entries(travelers)) {
    check(
      [intro, reply].every((t) => (isWoman(role) ? !!womanCut(t, role) : !!voice[t] || castClips.has(t))),
      role + " has complete lines and uses the right voice bank",
    );
  }
  for (const flip of [false, true]) {
    const pack = { ...planAdventure(pool(), () => newCard(), null, 10), audio };
    const g = new Game(pack, { hero: "girl", gear: () => 0 });
    const visits = new Set<string>(),
      required = new Set<number>(),
      stars = new Set<number>();
    for (let n = 0; n < 16; n++) {
      const v = (g.vault = new Castle(flip, pack));
      v.count = n;
      for (const item of v.parts) required.add(item.index);
      const trail = lights(g, v).map((m) => m.index);
      visits.add(trail.join(","));
      for (const i of trail) stars.add(i);
    }
    check(
      visits.size === 1 && stars.size >= 3,
      "castle lights stay in the same places across all sixteen resume points " + flip,
    );
    check(
      [...stars].every((i) => !required.has(i)),
      "no star in any workshop ingredient " + flip,
    );
  }
  for (const flip of [false, true])
    for (let level = 1; level <= 7; level++)
      for (let hall = 1; hall <= (level === 1 ? 3 : 1); hall++) {
        const pack = { ...planAdventure(pool(), () => newCard(), null, level), audio };
        const g = new Game(pack, { hero: "boy", gear: () => 0 });
        g.round = hall;
        g.phase = "vault";
        const v = (g.vault =
          level === 1
            ? new Vault(hall, false, flip)
            : level === 7
              ? new Hollow(flip)
              : new Harbor(flip, level === 3, level === 4, level >= 5, level === 6));
        g.startRoute();
        const c = g.company,
          tag = level + "." + hall + " mirror " + flip;
        const stops = c.stops(g, v);
        check(
          stops.every(
            (s) =>
              s.mark && v.index(s.x, s.z) === s.mark.index && Math.hypot(s.x - s.mark.x, s.z - s.mark.z) > 1.18,
          ),
          tag + " visitors stand clear of loot on both layouts",
        );
        if (level <= 3 || level === 6) {
          const n = level === 1 ? 1 : level === 2 ? 6 : level===3 ? 3 : 2;
          const legacy = JSON.parse(bookmark(g)!);
          delete legacy.company;
          legacy.room.done.splice(-n);
          legacy.room.done[1] = true;
          const restored = new Game(pack, g.outfit);
          reopen(JSON.stringify(legacy), level)?.resume(restored);
          check(
            !!restored.vault?.marks[1].done &&
              restored.vault.marks
                .slice(-n)
                .every((m) => !m.done && v.map[Math.round(m.z / tile)][Math.round(m.x / tile)] === "."),
            tag + " pre-patrol save preserves exact old flags and adds enemies on empty floor",
          );
          legacy.room.done.pop();
          check(!reopen(JSON.stringify(legacy), level), tag + " unrelated missing marker still rejects a save");
        }
        if (level >= 2 && level <= 7) {
          const guard = v.marks.find((m) => m.kind === "G")!;
          v.foe = guard;
          v.life = 2;
          v.blocked = 0;
          check(v.armored, tag + " a wounded guard actually raises its shield in outdoor chapters");
          v.blocked = 1;
          check(!v.armored, tag + " a successful block breaks the guard");
          v.foe = undefined;
          v.blocked = 0;
        }
        const a = stops[0];
        v.x = a.mark.x;
        v.z = a.mark.z;
        c.meet(g);
        const before = g.time;
        g.tick(0.05);
        check(
          c.open === a && !g.moving && g.time === before,
          tag + " conversation freezes the road and blocks strikes",
        );
        c.close(g);
        check(!c.open && !c.spent && !c.coins, tag + " walking away costs nothing");
        c.meet(g);
        if (a.cost) {
          c.deal(g);
          check(!c.spent && !c.coins, tag + " a short purse cannot pay");
        }
        c.coins = 4;
        c.deal(g);
        c.deal(g);
        c.close(g);
        check(c.coins === 4 - a.cost && c.spent === a.id, tag + " no double charge");
        c.charge(g, pack.tasks[0].word.es);
        const restore = new Game(pack, g.outfit);
        reopen(bookmark(g), level)?.resume(restore);
        check(
          restore.company.word === c.word &&
            restore.company.spent === a.id &&
            restore.company.coins === c.coins,
          tag + " merchant and word survive reload",
        );
        const foe = v.marks.find((m) => m.kind === "B")!;
        v.foe = foe;
        v.x = foe.x;
        v.z = foe.z + 2;
        v.yaw = heading(v, foe);
        v.life = v.max = 1;
        const coins = c.coins;
        v.act(g);
        check(c.coins === coins + 1 && foe.done, tag + " a real finishing blow earns local currency");
        const thief = stops.find((s) => counterOffer(s.face));
        if (thief) {
          const bad = new Game(pack, g.outfit);
          bad.vault = v;
          bad.phase = "vault";
          bad.round = hall;
          bad.company.coins = 4;
          v.x = thief.mark.x;
          v.z = thief.mark.z;
          bad.company.meet(bad);
          bad.company.deal(bad);
          bad.company.close(bad);
          check(
            bad.company.trap && !bad.company.ally && bad.company.coins === 4 - thief.cost,
            tag + " believing the guide arms a tougher encounter",
          );
          // Exercise the optional bargain separately from travel.
          v.x = thief.mark.x;
          v.z = thief.mark.z;
          c.meet(g);
          c.coins = 4;
          const offer = g.pack.tasks[1].word.es;
          c.charge(g, offer);
          c.deal(g, true);
          c.close(g);
          check(
            !!(c.cleared & thief.id) && !c.trap && !c.word && c.coins === 6 && c.sight > 0,
            tag + " a word unmasks a false guide",
          );
        }
        for (const [word, effect] of [
          ["la espada", "flame"],
          ["la llave", "key"],
          ["el reloj", "walk"],
          ["el pan", "heart"],
          ["la corona", "shield"],
          ["la lámpara", "bulb"],
        ]) {
          c.ward = false;
          c.edge = c.haste = c.sight = 0;
          c.charge(g, word);
          c.invoke(g);
          const result = c.save();
          c.invoke(g);
          check(
            !c.word &&
              JSON.stringify(result) === JSON.stringify(c.save()) &&
              c.power !== undefined &&
              (effect === "walk"
                ? c.haste > 0
                : effect === "flame"
                  ? c.edge > 0
                  : effect === "key" || effect === "bulb"
                    ? c.sight > 0
                    : c.ward),
            tag + " " + word + " acts once",
          );
        }
      }
}
