import { onBoardInterrupt } from "./interrupt";
import { setPiece } from "./scenery";
import { marketHarmony } from "./radio";
import { horizon } from "./horizons";
import { beltLane, beltY, marketRelief, marketRoute } from "./marketRoutes";
import { stageIndex, mission, onSurge, tier } from "./review";
import { T } from "../spoken";
import { card, clamp, txt } from "../draw";
import { line, oval, slab } from "./field";
import type { GameDef } from "../engine";
import type { Word } from "../words";
import {
  loadStall,
  saveStall,
  category,
  selection,
  roundGoods,
  fragile,
  frozen,
  fish,
  flavor,
  recipe,
  customer,
  truckArt,
  machinery,
  theme,
} from "./market";
/* 15 ─ BANDEJAS: sort each word into the right basket ───────────────────── */
export const bandejas: GameDef = mission({
  id: "bandejas",
  mechanic: "sort-bins",
  name: { es: "Ordena el Mercado", en: "Sort the Market" },
  icon: "🧺",
  howto: {
    es: "Lleva cada pedido al cliente antes de que se acabe su paciencia.",
    en: "Drag each order to its customer before patience runs out.",
  },
  goal: 10,
  theme: "sunset",
  make(ctx) {
    const scenery = setPiece("bandejas");
    ctx.manualEnd = true;
    const harmony = marketHarmony();
    const chapter = stageIndex(ctx),
      rank = tier(ctx),
      stall = loadStall(),
      palette = theme[chapter],
      route = marketRoute(chapter),
      relief = marketRelief(chapter, palette[2], palette[3]);
    const baseGoal = Math.max(18, ctx.goal),
      encore = baseGoal + stall.stars[chapter];
    ctx.goal = baseGoal + encore;
    const stock = ctx.pool(),
      voices: string[] = [],
      servedWords: Word[] = [],
      choir: Word[] = [],
      buyers: string[] = [],
      singers: string[] = [],
      costumes: number[] = [],
      wardrobe: number[] = [],
      favorites: Word[] = [],
      recall: Word[] = [];
    const licensed = !!(stall.seals & (1 << ((chapter + 9) % 10)));
    let deliveryAge = 0,
      fastLane = route.order[0],
      beatStep = 0,
      paidRoute = false,
      brake = 0,
      assistDelay = 0,
      armFlash = 0,
      guest = -1,
      burst = 0,
      waveDeliveries = 0,
      caller = 0,
      trades = 0,
      initialVoice = true,
      priority = 0;
    const previousWords = new Set<string>();
    const laneNames = [T.bdSlow, T.bdMiddle, T.bdFast],
      prices = [T.bdPriceTen, T.bdPriceTwenty, T.bdPriceThirty],
      offers = [T.bdTen, T.bdTwenty, T.bdThirty],
      small = [T.bdThree, T.bdFive, T.bdSix],
      numbers = [T.bdOne, T.bdTwo, T.bdThree, T.bdFour, T.bdFive];
    const machine = ["Brazo", "Mesa", "Hielo", "Auto", "Catapulta"],
      cost = [0, 1, 1, 2, 2];

    const owns = (i: number) => !!(stall.tools & (1 << i));
    const festivalAt = baseGoal,
      inspectorAt = baseGoal - 3;
    let wave = 0,
      time = 0,
      cash = 0,
      chain = 0,
      clean = true,
      perfect = true,
      served = 0,
      misses = 0,
      day = 120,
      reputation = 100,
      stars = 0,
      rush = 0,
      sale = 0,
      rushDone = false,
      rushStar = false,
      rushClean = true,
      quiet = 0,
      note = "",
      noteTime = 0,
      notice = "",
      noticeTime = 0,
      arm = 0,
      turn = 0,
      hold = -1,
      dragX = 0,
      dragY = 0,
      selected = -1,
      help = 0,
      freeze = 0,
      cold = 1,
      spill = 0,
      dock = false,
      shop = -1,
      quote = -1,
      offer = -1,
      bid = 0,
      truck = -1,
      pile = 0,
      truckSent = false,
      beat = route.interval,
      alarm = -1,
      surge = 0,
      phase = 0,
      waiting = 0,
      closing = 0,
      choirIndex = 0,
      stats = 0,
      backlog = 0,
      step = 0,
      holdingTray = -1,
      parked = 0,
      permanent = true;
    let goods: Word[] = [];
    const lanes = Array.from({ length: 3 }, (_, i) => ({
      reverse: 0,
      wet: 0,
      v: route.speed[i],
      lever: -1,
    }));
    const parcels = Array.from({ length: 6 }, (_, i) => ({
      key: i % 3,
      lane: i % 3,
      x: 0,
      y: 0,
      age: 0,
      back: 0,
      slip: 0,
      packed: -1,
      stamp: false,
      fragile: false,
      round: false,
      fish: false,
      ice: false,
      tag: "",
      color: 0,
      breaks: 0,
    }));
    const ticket = () => ({
      kind: "",
      role: "",
      costume: 0,
      title: "",
      needs: [0, 0, 0],
      original: [0, 0, 0],
      time: 0,
      max: 0,
      active: false,
      complained: false,
      served: 0,
      paid: 0,
      primary: 0,
      category: "",
      color: -1,
      park: false,
      order: 0,
      stamped: false,
    });
    const tickets = Array.from({ length: 5 }, ticket);
    const crates = [0, 1, 2].map((i) => ({ x: 0, label: "", key: i }));
    const paintColors = ["#df4343", "#2865ce", "#2c9f63"],
      names = ["rojo", "azul", "verde"];
    const flying = Array.from({ length: 12 }, () => ({
      t: 0,
      x: 0,
      y: 0,
      to: 0,
      k: 0,
    }));
    const X = (i: number) => 120 + 240 * i,
      Y = (i: number, x: number) => beltY(route, i, x),
      direction = (i: number) => lanes[i].v * (lanes[i].reverse > 0 ? -1 : 1),
      entryX = (i: number) => (direction(i) > 0 ? 135 : 655);

    function say(s: string, replace = false) {
      if (!s) return;
      if (replace) voices.length = 0;
      if (quiet <= 0) {
        ctx.say(s);
        quiet = 1.07 * ctx.speed;
      } else if (voices.length < 9) voices.push(s);
    }
    function banner(s: string, urgent = false) {
      note = s;
      noteTime = 1.75;
      say(s, urgent);
    }
    function write(s: string, t = 2) {
      notice = s;
      noticeTime = t;
    }
    function changeReputation(points: number) {
      const before = reputation;
      reputation = clamp(reputation + points, 0, 100);
      const change = reputation - before;
      if (change)
        ctx.fx.popup(
          647,
          272,
          change < 0 ? "−" + -change : "+" + change,
          change < 0 ? "#ff8c79" : "#7cf3c0",
        );
    }
    function persist() {
      permanent = saveStall(stall);
    }
    function coin(n: number, x: number, y: number) {
      cash += n;
      stall.credit += Math.min(4, n);
      ctx.fx.popup(x, y, "+" + n, "#fff0a1");
      ctx.fx.burst(x, y, "#ffc84b", n >= 10 ? 42 : 16);
      ctx.sfx("good");
    }
    function speakOrder(i: number) {
      const a = tickets[i];
      if (!a.active) return;
      if (a.category) {
        if (
          a.category === T.bdFruit ||
          a.category === T.bdRed ||
          a.category === T.bdBread ||
          a.category === T.bdFish
        )
          banner(a.category, true);
        else say(goods[a.primary].es, true);
        return;
      }
      if (a.color >= 0) {
        banner([T.colOnly0, T.colOnly2, T.colOnly1][a.color], true);
        return;
      }
      if (a.kind === T.bdChef && a.title !== "Cesta") say(a.title, true);
      else say(T.bdA, true);
      if (a.kind === T.bdWedding) say(T.bdTwelve);
      let count = 0;
      for (let k = 0; k < goods.length; k++) {
        const n = a.needs[k];
        if (!n) continue;
        if (count++) say(T.bdAnd);
        const word = goods[k].es;
        if (n === 2 && ["huevo", "pan", "manzana"].includes(word))
          say(
            word === "huevo"
              ? T.bdEggs
              : word === "pan"
                ? T.bdLoaves
                : T.bdApples,
          );
        else {
          if (n > 1) say(numbers[n - 1]);
          say(word);
        }
      }
    }
    function fill(i: number) {
      const a = tickets[i];
      let k = step++ % goods.length;
      if (phase === 2) {
        k = goods.findIndex(
          (w) => w.id === favorites[ctx.progress - festivalAt + step - 1]?.id,
        );
        if (k < 0) throw Error("Missing festival favorite");
      }
      a.active = true;
      a.complained = false;
      a.park = false;
      a.primary = k;
      a.category = "";
      a.color = -1;
      a.paid = a.served = 0;
      a.stamped = false;
      a.order = step;
      a.needs.fill(0);
      a.needs[k] = 1;
      a.kind = "Pedido";
      a.title = "";
      if (phase === 2) {
        a.kind = T.bdFestival;
      } else if (phase === 1) a.kind = T.bdInspection;
      else if (wave > 1) {
        const role = (step + wave + chapter) % 6;
        if ((chapter === 5 || chapter === 9) && wave === 3 && step === 1) {
          a.kind = T.bdWedding;
          for (let j = 0; j < goods.length; j++) a.needs[j] = 4;
        } else if (step === 1) {
          a.kind = T.bdChef;
          a.title = recipe(goods);
          for (let j = 0; j < goods.length; j++) a.needs[j] = 1;
          if (chapter >= 6) a.needs[k]++;
        } else if ((step === 2 && wave === 2) || role === 1) {
          a.kind = T.bdGrand;
          a.needs[k] = 2;
          a.needs[(k + 1) % goods.length]++;
        } else if ((step === 3 && wave === 2) || role === 2) {
          a.kind = "Color";
          a.color = k;
        } else if (step === 4 || role === 3) {
          a.kind = T.bdChef;
          a.category = flavor(goods[k]);
        } else a.needs[k] = Math.min(4, 1 + rank + (step % 2));
      }
      const guest =
        phase === 2
          ? (ctx.progress - festivalAt + step - 1) % buyers.length
          : 0;
      a.role = phase === 2 ? buyers[guest] : a.kind;
      a.costume = phase === 2 ? wardrobe[guest] : (step + wave) % 3;
      a.original = a.needs.slice();
      a.max =
        phase === 1
          ? 12
          : phase === 2
            ? 15
            : a.kind === T.bdGrand
              ? 42
              : a.kind === T.bdWedding
                ? 52
                : 26 - rank * 2;
      if (chapter === 1) a.max *= 1.35;
      a.max += i * 2.6;
      a.time = a.max;
    }
    function pose() {
      for (let j = 0; j < 3; j++) crates[j].x = 292 + ((turn + 122 * j) % 366);
    }
    function deal() {
      const previousPhase = phase;
      wave++;
      step = 0;
      hold = holdingTray = selected = -1;
      parked = 0;
      arm = 0.43;
      offer = quote = -1;
      bid = 0;
      phase =
        ctx.progress >= festivalAt ? 2 : ctx.progress >= inspectorAt ? 1 : 0;
      waveDeliveries = 0;
      paidRoute = false;
      alarm = -1;
      if (phase === 2) {
        // Re-open the actual purchases, in checkout order. Repeated favorites
        // share one belt supply and still belong to separate return customers.
        if (!favorites.length) {
          favorites.push(...servedWords);
          for (let j = 0; j < stall.stars[chapter]; j++)
            favorites.push(servedWords[j]);
        }
        goods = Array.from(
          new Set(
            favorites.slice(
              ctx.progress - festivalAt,
              ctx.progress - festivalAt + 3,
            ),
          ),
        );
        for (const w of servedWords)
          if (
            goods.length < 3 &&
            !goods.some(
              (v) =>
                v.id === w.id ||
                v.es === w.es ||
                v.en === w.en ||
                (w.emoji && v.emoji === w.emoji),
            )
          )
            goods.push(w);
      } else {
        const menu = selection(stock, chapter, wave - 1 + (licensed ? 1 : 0));
        goods = ctx.round(3, {
          speak: false,
          from: menu.length >= 3 ? menu : stock,
          mode: "p2w",
        }).options;
      }
      if (!goods.length) throw Error("Empty market stock");
      const total =
        phase === 2
          ? Math.min(3, ctx.goal - ctx.progress)
          : phase === 1
            ? Math.min(goods.length, festivalAt - ctx.progress)
            : Math.min(
                wave === 1 ? 3 : chapter === 1 ? 5 : 4,
                inspectorAt - ctx.progress,
              );
      backlog = Math.max(0, total - 3);
      for (let i = 0; i < 5; i++) {
        tickets[i].active = false;
        tickets[i].park = false;
      }
      for (let j = 0; j < 3; j++) {
        const k = j % goods.length;
        crates[j].key = k;
        crates[j].label = category(goods[k]);
        lanes[j].lever = -1;
        lanes[j].reverse = 0;
        if (j < total) fill(j);
      }
      for (let j = 0; j < 6; j++) {
        const p = parcels[j],
          k = (j + (j >= 3 ? 1 : 0) + wave) % goods.length,
          w = goods[k];
        p.key = k;
        p.lane = j % 3;
        p.x = j < 3 ? 199 + p.lane * 57 : 500 + p.lane * 49;
        p.y = Y(p.lane, p.x);
        p.packed = -1;
        p.stamp = false;
        p.age = p.slip = p.back = 0;
        p.fragile = fragile(w) || p.lane === 1;
        p.round = roundGoods(w);
        p.fish = fish(w);
        p.ice = frozen(w);
        p.tag = category(w);
        p.color = k;
      }
      pose();
      if (!phase && wave > 1 && total >= 2) {
        offer = 1;
        quote = (wave + chapter) % 2;
      }
      if (phase === 1) {
        perfect = true;
        banner(T.bdInspection, true);
      } else if (phase === 2 && previousPhase !== 2) {
        banner(T.bdFestival, true);
        ctx.fx.confetti(720);
      } else if (offer >= 0) say(small[quote], true);
      if (initialVoice) {
        initialVoice = false;
        say(goods[0].es, true);
      } else if (phase === 2) {
        voices.length = 0;
        say(goods[tickets[0].primary].es);
        if (!choir.length) say(T.bdFestival);
      } else say(goods[0].es);
      ctx.setPrompt({ say: goods[0].es, es: goods[0].es });
    }
    function announceTruck() {
      truck = tickets[1].active
        ? 1
        : tickets.findIndex((a) => a.active && !a.park);
      if (truck < 0) return;
      pile = 3;
      deliveryAge = 0;
      truckSent = true;
      banner(goods.some(fish) ? T.bdArrival : T.bdTruck, true);
      say(goods[0].es);
      ctx.sfx("pop");
    }
    function startRush() {
      rushDone = true;
      rush = 30;
      ctx.sfx("win");
      banner(T.bdRush, true);
      ctx.fx.burst(360, 318, "#ffca55", 55);
      if (!phase && backlog < 2)
        backlog = Math.min(
          2,
          Math.max(
            0,
            inspectorAt - ctx.progress - tickets.filter((t) => t.active).length,
          ),
        );
      const i = tickets.findIndex((t) => t.active && !t.park);
      if (i >= 0) {
        alarm = i;
        priority = 5;
        caller = tickets[i].primary;
        say(goods[caller].es);
      }
    }
    function cleanUp(p: (typeof parcels)[number]) {
      p.age = p.slip = p.back = 0;
      p.packed = -1;
      p.stamp = false;
    }
    function agrees(i: number, k: number) {
      const a = tickets[i];
      if (!a.active) return false;
      return a.category
        ? flavor(goods[k]) === a.category
        : a.color >= 0
          ? k === a.color
          : a.needs[k] > 0;
    }
    function focus() {
      for (let i = 0; i < 3; i++) {
        const a = tickets[i];
        if (!a.active) continue;
        const w = goods[a.needs.findIndex((n) => n > 0)] || goods[a.primary];
        ctx.setPrompt({
          say: w.es,
          es: a.category || (a.color >= 0 ? names[a.color] : w.es),
        });
        return;
      }
    }
    function reject(j: number, i: number, graded: boolean) {
      const p = parcels[j],
        a = tickets[i],
        w = goods[a.needs.findIndex((n) => n > 0)] || goods[a.primary];
      p.back = 4;
      p.stamp = false;
      guest = i;
      p.age = Math.min(0.75, p.age + 0.15);
      p.packed = -1;
      chain = 0;
      a.time = Math.max(1, a.time - 2);
      a.park = false;
      if (a.kind === T.bdChef) {
        a.needs = a.original.slice();
        a.served = 0;
        a.paid = 0;
        a.stamped = false;
      }
      const wanted = a.category || (a.color >= 0 ? names[a.color] : w.es);
      write("Es " + goods[p.key].es + ", no " + wanted, 3);
      ctx.fx.burst(p.x, p.y, "#ff5447", 38);
      ctx.sfx("bad");
      if (graded) {
        perfect = clean = false;
        quiet = 2 * ctx.speed;
        voices.length = 0;
        ctx.answer(false, X(i), 349, w);
      }
    }
    function fly(p: (typeof parcels)[number], i: number) {
      const f = flying.find((q) => q.t <= 0);
      if (!f) return;
      f.t = 1;
      f.x = p.x;
      f.y = p.y;
      f.to = X(i);
      f.k = p.key;
    }
    function payRoute(i: number) {
      if (paidRoute) return;
      paidRoute = true;
      switch (route.reward) {
        case "tip":
          coin(6, X(i), 378);
          break;
        case "dry":
          spill = 0;
          for (const l of lanes) l.wet = 0;
          for (const p of parcels) p.slip = 0;
          break;
        case "moor":
          dock = true;
          break;
        case "fresh":
          for (const p of parcels) p.age = Math.min(p.age, 0.25);
          break;
        case "frost":
          freeze = Math.max(freeze, 4);
          break;
        case "patience":
          for (const t of tickets)
            if (t.active) t.time = Math.min(t.max, t.time + 5);
          break;
        case "arm":
          help = Math.max(help, 8);
          break;
        case "brake":
          brake = 6;
          break;
        case "bonus":
          coin(10, X(i), 378);
          break;
        case "feast":
          freeze = Math.max(freeze, 2);
          coin(8, X(i), 378);
          break;
      }
      write(route.badge, 2.5);
      ctx.fx.burst(X(i), 363, palette[3], 70);
      ctx.fx.popup(X(i), 389, route.badge, palette[3]);
      ctx.sfx("win");
    }
    function sendToBelt(p: (typeof parcels)[number]) {
      p.x = entryX(p.lane);
      p.y = Y(p.lane, p.x);
    }
    function serve(j: number, i: number) {
      if (
        ctx.over ||
        stats ||
        waiting > 0 ||
        arm > 0 ||
        i < 0 ||
        i > 2 ||
        truck === i ||
        !tickets[i].active
      )
        return;
      const a = tickets[i],
        p = parcels[j],
        k = p.key,
        w = goods[k];
      arm = owns(0) ? 0.32 : 0.61;
      if (p.age >= 1) {
        chain = 0;
        perfect = clean = false;
        a.complained = true;
        guest = i;
        changeReputation(-20);
        ctx.hurt(X(i), 327);
        ctx.fx.burst(X(i), 348, "#f86851", 48);
        cleanUp(p);
        sendToBelt(p);
        write(T.bdRot + " · baja la reputación", 2.6);
        banner(T.bdRot, true);
        return;
      }
      if (!agrees(i, k)) {
        reject(j, i, true);
        return;
      }
      fly(p, i);
      a.stamped ||= p.stamp;
      cleanUp(p);
      sendToBelt(p);
      if (a.category || a.color >= 0) a.needs.fill(0);
      else a.needs[k]--;
      a.served++;
      a.paid += a.time > a.max * 0.5 ? 4 : 2;
      a.time = Math.min(a.max, a.time + (alarm === i && caller === k ? 9 : 2));
      if (alarm === i && caller === k) {
        alarm = -1;
        ctx.fx.popup(X(i), 370, "+9 s", "#95ffca");
      }
      if (a.needs.some(Boolean)) {
        ctx.sfx("good");
        focus();
        return;
      }
      // A successful ticket earns exactly one credit. Handling parcels alone cannot earn it.
      a.active = false;
      chain++;
      served++;
      servedWords.push(w);
      if (phase === 2) {
        singers.push(a.role);
        costumes.push(a.costume);
      } else {
        buyers.push(a.role);
        wardrobe.push(a.costume);
      }
      if (phase === 2) {
        choir.push(w);
        if (!previousWords.has(w.id)) {
          previousWords.add(w.id);
          recall.push(w);
        }
      }
      const fullPay =
        (a.paid +
          (a.kind === T.bdGrand ? 12 : 0) +
          (i === offer ? bid || 3 : 0)) *
        (chain >= 4 ? 2 : 1) *
        (rush > 0 ? 2 : 1) *
        (sale > 0 ? 3 : 1);
      const pay = Math.max(
        1,
        Math.floor((fullPay * (50 + reputation / 2)) / 100),
      );
      if (i === offer) offer = -1;
      if (alarm === i) alarm = -1;
      coin(pay, X(i), 348);
      if (pay < fullPay)
        ctx.fx.popup(
          X(i),
          382,
          "−" + (fullPay - pay) + " · reputación",
          "#ffac99",
        );
      if (chain % 3 === 0) changeReputation(5);
      ctx.extraCoins += Math.floor(pay / 3);
      ctx.answer(true, X(i), 369, w);
      if (a.stamped) payRoute(i);
      waveDeliveries++;
      if (phase !== 2) say(numbers[(chain - 1) % 5], chain % 5 === 1);
      else {
        const next = tickets.findIndex((b, n) => n < 3 && b.active);
        if (next >= 0) say(goods[tickets[next].primary].es, true);
      }

      if (chain % 5 === 0) {
        sale = 10;
        burst = 1;
        say(T.bdCrazy);
        ctx.fx.confetti(720);
        ctx.sfx("win");
      }
      if (chain % 4 === 0) freeze = Math.max(freeze, sale > 0 ? 0.65 : 4);
      if (backlog > 0) {
        backlog--;
        fill(i);
      } else if (parked) {
        const r = tickets.findIndex((t) => t.park);
        if (r >= 0) exchange(i, r);
      }
      if (!tickets.some((a) => a.active)) {
        if (phase === 1 && perfect) {
          stall.seals |= 1 << chapter;
          ctx.extraCoins += 5;
          ctx.fx.confetti(720);
          write("Inspección ✓ +5");
          persist();
        }
        waiting = phase === 2 ? 0.46 : 1.35;
        if (truck >= 0) truck = -1;
      } else focus();
    }
    function exchange(i: number, r: number) {
      const a = tickets[i],
        b = tickets[r];
      if (i === truck || (r === 4 && !owns(1))) return;
      if (!a.active && !b.active) return;
      tickets[i] = b;
      tickets[r] = a;
      a.park = a.active;
      b.park = false;
      parked += Number(a.active) - Number(b.active);
      if (offer === i) offer = -1;
      ctx.sfx("flip");
      focus();
    }
    function complete() {
      stats = 1;
      closing = 2.8;
      voices.length = 0;
      stars = Math.min(
        3,
        1 +
          Number(cash >= 450 + chapter * 12) +
          Number(cash >= 1250 + chapter * 20 || rushStar),
      );
      stall.stars[chapter] = Math.max(stall.stars[chapter], stars);
      ctx.extraCoins += stars * 2;
      persist();
      ctx.sfx("win");
      ctx.fx.confetti(720);
      if (stars === 3) banner(T.bdStars, true);
    }
    deal();
    onSurge(ctx, () => {
      freeze = 9;
      for (const p of parcels) cleanUp(p);
      for (const a of tickets) a.time = a.max;
    });

    // Side deliveries stage a run for manual collection. Only an explicit handoff grades it.
    function pack(j: number, r: number) {
      const p = parcels[j],
        bin = crates[r];
      if (p.tag !== bin.label) {
        p.back = 5;
        p.stamp = false;
        guest = -1;
        p.age = Math.min(0.85, p.age + 0.22);
        p.packed = -1;
        chain = 0;
        write("Es " + goods[p.key].es + ", no " + goods[bin.key].es, 3);
        ctx.sfx("bad");
        ctx.fx.burst(bin.x, 510, "#ff5845", 34);
        p.x = bin.x;
        return;
      }
      if (p.age >= 1) {
        write(T.bdRot);
        ctx.sfx("bad");
        return;
      }
      p.packed = r;
      p.stamp = p.lane === route.featured;
      if (p.stamp && !paidRoute) write("✦  Entrega al cliente", 1.35);
      armFlash = 0.55;
      trades++;
      turn += 13;
      ctx.fx.burst(bin.x, 505, "#85ffcc", 14);
      ctx.sfx("flip");
    }
    function redirect(j: number) {
      const p = parcels[j],
        l = lanes[p.lane];
      if ((p.fragile || p.ice) && !dock) {
        if (p.ice) {
          l.wet = 6;
          banner(T.bdSpill);
        }
        ctx.fx.burst(p.x, p.y, p.ice ? "#65dcff" : "#fdd69d", 20);
        if (p.fragile && p.age > 0) {
          cash = Math.max(0, cash - 2);
          p.breaks++;
          write("−2 · frágil", 1);
        }
        cleanUp(p);
      }
      if (l.reverse > 0 || dock) {
        p.lane = route.fork[p.lane];
        p.stamp = false;
        if (dock) {
          trades++;
          if (trades % 4 === 0) coin(1, 651, 921);
        }
      }
      sendToBelt(p);
    }
    const row = new Int8Array(6);
    function cycle(dt: number) {
      turn =
        (turn +
          dt *
            (16 + Math.min(42, (trades + served) * 2)) *
            (chapter === 7 ? 1.55 : 1)) %
        366;
      pose();
      for (let i = 0; i < 3; i++) {
        lanes[i].reverse -= dt;
        lanes[i].wet -= dt;
      }
      for (let j = 0; j < 6; j++) {
        const p = parcels[j],
          l = lanes[p.lane];
        if (hold === j || p.packed !== -1) continue;
        const fast = p.back > 0 ? 2 : 1;
        p.back -= dt;
        p.slip -= dt;
        if (freeze <= 0 && !(owns(2) && p.lane === cold))
          p.age += (dt * fast) / (chapter === 4 ? 11 : 20 - rank * 2);
        if (p.fish && p.age > 1)
          for (const q of parcels)
            if (
              q !== p &&
              q.packed < 0 &&
              q.lane === p.lane &&
              Math.abs(q.x - p.x) < 148 &&
              freeze <= 0 &&
              !(owns(2) && p.lane === cold)
            )
              q.age += dt * 0.16;
        if (p.ice && p.age >= 1) {
          l.wet = 6;
          cleanUp(p);
          ctx.fx.burst(p.x, p.y, "#75dbff", 18);
          banner(T.bdSpill);
        }
        if (freeze > 0 || selected === j) continue;
        const v =
          direction(p.lane) *
          (brake > 0 ? 0.72 : 1) *
          fast *
          (sale > 0 ? 2 : 1) *
          (spill > 0 || l.wet > 0 || p.slip > 0 ? 1.55 : 1) *
          (surge > 0 && p.lane === fastLane ? 1.45 : 1);
        const old = p.x;
        p.x += v * dt;
        const scan = route.scanners[p.lane];
        if (
          l.lever >= 0 &&
          (old - scan) * (p.x - scan) <= 0 &&
          p.tag === crates[l.lever].label
        ) {
          pack(j, l.lever);
          continue;
        }
        if (
          ((owns(3) && p.round) || (help > 0 && p.lane === 1)) &&
          p.age < 0.95 &&
          (old - route.collector) * (p.x - route.collector) <= 0
        ) {
          const r = crates.findIndex((b) => b.label === p.tag);
          if (r >= 0) {
            pack(j, r);
            continue;
          }
        }
        if (p.x < 116 || p.x > 672) redirect(j);
      }
      // Keep every hit area reachable, including a flood of six on one lane.
      for (let lane = 0; lane < 3; lane++) {
        let n = 0;
        for (let j = 0; j < parcels.length; j++) {
          const p = parcels[j];
          if (p.lane !== lane || p.packed >= 0 || j === hold) continue;
          let pos = n++;
          while (pos > 0 && parcels[row[pos - 1]].x > p.x) {
            row[pos] = row[pos - 1];
            pos--;
          }
          row[pos] = j;
        }
        const sign = direction(lane);
        // Resolve toward the exit so contact can never pin the first parcel.
        for (let m = 0; m < n; m++) {
          const i = sign > 0 ? m : n - 1 - m,
            p = parcels[row[i]];
          if (m)
            p.x =
              sign > 0
                ? Math.max(p.x, parcels[row[i - 1]].x + 100)
                : Math.min(p.x, parcels[row[i + 1]].x - 100);
          p.x = clamp(p.x, 116 + i * 100, 672 - (n - i - 1) * 100);
          p.y = Y(lane, p.x);
        }
      }
    }
    function choose(n: number) {
      if (shop >= 0) {
        const amount = 10 * (n + 1);
        if (n > cost[shop]) {
          write("↑ " + offers[n]);
          return;
        }
        if (n + 1 < cost[shop] || (n < cost[shop] && chain < 3)) {
          write("Racha ×3");
          return;
        }
        if (stall.credit < amount) {
          write("−" + (amount - stall.credit));
          return;
        }
        stall.credit -= amount;
        stall.tools |= 1 << shop;
        persist();
        ctx.fx.burst(355, 941, "#fee779", 60);
        ctx.sfx("win");
        shop = -1;
        return;
      }
      if (offer >= 0) {
        if (n < quote) {
          tickets[offer].time *= 0.78;
          write("−22 %");
          return;
        }
        if (n > quote) tickets[offer].time *= 0.7;
        bid = [3, 5, 6][n];
        ctx.sfx("good");
        write("+" + bid);
        quote = -1;
      }
    }
    function liftFromBin(i: number) {
      let j = -1;
      for (let n = 0; n < parcels.length; n++)
        if (parcels[n].packed === i) {
          j = n;
          break;
        }
      if (j < 0) return;
      const p = parcels[j];
      p.packed = -1;
      p.x = clamp(crates[i].x, 142, 640);
      p.y = Y(p.lane, p.x);
      if (owns(4)) {
        for (let h = 0; h < 3; h++)
          if (agrees(h, p.key) && truck !== h) {
            serve(j, h);
            return;
          }
      }
      selected = j;
      ctx.sfx("flip");
    }
    function finishTray(i: number) {
      if (truck !== i) return;
      ctx.fx.burst(X(i), 374, "#ffd36b", 22);
      ctx.sfx("pop");
      if (--pile <= 0) {
        truck = -1;
        coin(4, X(i), 345);
      }
    }
    function effectDrop(j: number) {
      const p = parcels[j];
      spill = 2.3;
      for (const q of parcels)
        if (q.lane === p.lane || Math.abs(q.x - p.x) < 160) q.slip = 4;
      ctx.fx.burst(p.x, p.y, "#70dfff", 32);
      banner(T.bdSpill);
    }
    const crateAt = (x: number) => {
      let winner = -1,
        dist = 93;
      for (let i = 0; i < 3; i++) {
        const d = Math.abs(x - crates[i].x);
        if (d < dist) {
          dist = d;
          winner = i;
        }
      }
      return winner;
    };
    function drop(j: number, x: number, y: number) {
      const p = parcels[j];
      if (y >= 261 && y < 459) {
        const i = clamp(Math.floor(x / 240), 0, 2);
        if (i === truck) finishTray(i);
        else serve(j, i);
        return;
      }
      if (y >= 459 && y < 550) {
        if (x < 99) {
          if (p.age > 0.55) coin(2, 65, 517);
          cleanUp(p);
          redirect(j);
          ctx.sfx("pop");
        } else {
          const r = crateAt(x);
          if (r >= 0) pack(j, r);
        }
        return;
      }
      if (y >= 550 && y < 900 && x >= 104) {
        p.lane = beltLane(route, x, y);
        p.stamp = false;
        p.x = clamp(x, 140, 651);
        p.y = Y(p.lane, p.x);
        return;
      }
      effectDrop(j);
    }
    function control(x: number, y: number) {
      if (y >= 901) {
        const i = clamp(Math.floor((x * 7) / 720), 0, 6);
        if (i === 6) {
          dock = !dock;
          banner(dock ? T.bdDock : T.bdMarket, true);
          ctx.sfx("flip");
          return;
        }
        if (i === 5) {
          if (assistDelay > 0) return;
          assistDelay = 22;
          help = 10;
          ctx.sfx("good");
          banner(T.bdHelp);
          return;
        }
        if (owns(i)) {
          if (i === 2) cold = (cold + 1) % 3;
          else write(machine[i] + " ✓");
          return;
        }
        if (shop === i) {
          shop = -1;
          return;
        }
        shop = i;
        banner(prices[cost[i]], true);
        return;
      }
      if (y < 263) {
        if (shop >= 0 || (offer >= 0 && quote >= 0))
          choose(clamp(Math.floor((x - 130) / 151), 0, 2));
        return;
      }
      if (y < 459) {
        const i = clamp(Math.floor(x / 240), 0, 2);
        if (truck === i) {
          finishTray(i);
          return;
        }
        if (selected >= 0) {
          serve(selected, i);
          selected = -1;
          return;
        }
        if (tickets[i].active) {
          holdingTray = i;
          speakOrder(i);
        }
        return;
      }
      if (y < 550) {
        if (x >= 99 && x < 234) {
          const r = x < 166 ? 3 : 4;
          if (tickets[r].active) {
            const empty = tickets.findIndex((t, i) => i < 3 && !t.active);
            exchange(empty >= 0 ? empty : 0, r);
          }
          return;
        }
        if (x < 99) {
          if (selected >= 0) drop(selected, x, y);
          selected = -1;
          return;
        }
        const i = crateAt(x);
        if (i < 0) return;
        if (selected >= 0) {
          pack(selected, i);
          selected = -1;
        } else liftFromBin(i);
        return;
      }
      const l = beltLane(route, 107, y);
      if (x < 103) {
        if (y < Y(l, 107) + 8) {
          lanes[l].reverse = 3;
          banner(T.bdBack, true);
        } else {
          const f = lanes[l];
          f.lever = ((f.lever + 2) % 4) - 1;
          if (f.lever >= 0)
            banner(crates[f.lever].x < 360 ? T.bdLeft : T.bdRight, true);
        }
        ctx.sfx("flip");
        return;
      }
      let d = 75 * 75;
      for (let j = 0; j < 6; j++) {
        const p = parcels[j],
          ds = (p.x - x) ** 2 + (p.y - y) ** 2;
        if (p.packed < 0 && ds < d) {
          hold = j;
          d = ds;
        }
      }
      if (hold >= 0) {
        dragX = x;
        dragY = y;
        selected = -1;
        ctx.sfx("flip");
      }
    }
    const detachDrag = onBoardInterrupt(ctx, () => {
      hold = holdingTray = -1;
    });
    return {
      update(dt) {
        if (ctx.over) return;
        if (ctx.progress < ctx.goal) {
          day = Math.max(0, day - dt);
          if (day <= 1e-8) {
            day = 0;
            hold = holdingTray = selected = -1;
            voices.length = 0;
            write("Se acabó el día");
            ctx.sfx("bad");
            ctx.finish(false);
            return;
          }
        }
        quiet -= dt;
        noteTime -= dt;
        noticeTime -= dt;
        if (quiet <= 0 && voices.length) say(voices.shift()!);
        if (stats) {
          closing -= dt;
          if (quiet <= 0 && choirIndex < recall.length) {
            void harmony.sing(recall[choirIndex].es, choirIndex);
            say(recall[choirIndex++].es);
            ctx.sfx("good");
          }
          if (closing <= 0 && choirIndex === recall.length && quiet <= 0) {
            stats = 0;
            harmony.stop();
            ctx.finish(true);
          }
          return;
        }
        time += dt;
        arm -= dt;
        freeze -= dt;
        sale -= dt;
        help -= dt;
        assistDelay -= dt;
        armFlash -= dt;
        if (truck >= 0) deliveryAge += dt;
        spill -= dt;
        surge -= dt;
        brake -= dt;
        burst -= dt;
        priority -= dt;
        if (rush > 0 && priority <= 0 && waiting <= 0 && phase === 0) {
          priority = 5;
          const i = tickets.findIndex(
            (a, k) => k < 3 && a.active && k !== truck,
          );
          if (i >= 0) {
            alarm = i;
            caller = tickets[i].needs.findIndex((n) => n > 0);
            if (caller >= 0) say(goods[caller].es, true);
          }
        }
        for (const f of flying) if (f.t > 0) f.t -= dt * (owns(4) ? 3 : 2);
        if (waiting > 0) {
          waiting -= dt;
          if (waiting <= 0) {
            if (ctx.progress >= ctx.goal) complete();
            else deal();
          }
          return;
        }
        if (!rushDone && time >= 11 && !phase) startRush();
        if (rush > 0) {
          rush -= dt;
          if (!truckSent && rush < 25 && !phase) announceTruck();
          if (rush <= 0 && rushClean) {
            rushStar = true;
            coin(15, 360, 345);
            ctx.fx.confetti(720);
          }
        }
        if (beat > 1.4 && beat - dt <= 1.4) {
          beatStep = (beatStep + 1) % 3;
          fastLane = route.order[beatStep];
          banner(laneNames[fastLane]);
        }
        if ((beat -= dt) <= 0) {
          beat = route.interval;
          surge = 2.5;
          if (chapter >= 6) {
            dock = !dock;
            banner(dock ? T.bdDock : T.bdMarket);
          }
          ctx.sfx("tick");
        }
        cycle(dt);
        for (let i = 0; i < 3; i++) {
          const a = tickets[i];
          if (!a.active || freeze > 0) continue;
          a.time -= dt * (rush > 0 ? 1.3 : 1) * (i === 1 && help > 0 ? 0.4 : 1);
          if (a.time <= 0) {
            a.time = a.max;
            misses++;
            perfect = clean = rushClean = false;
            chain = 0;
            a.complained = true;
            changeReputation(-8);
            ctx.hurt(X(i), 364);
            ctx.fx.burst(X(i), 361, "#ff5b45", 42);
            for (let k = 0; k < 3; k++)
              if (tickets[k].active)
                tickets[k].time = Math.max(2.3, tickets[k].time);
            break;
          }
        }
      },
      destroy() {
        detachDrag();
        harmony.stop();
      },
      down(p) {
        if (ctx.over || stats || waiting > 0 || arm > 0) return;
        control(p.x, p.y);
      },
      move(p) {
        if (hold >= 0) {
          dragX = p.x;
          dragY = p.y;
        }
      },
      up(p) {
        if (ctx.over || stats || waiting > 0) return;
        if (holdingTray >= 0) {
          if (p.y >= 459 && p.y < 550 && p.x >= 99 && p.x < 234)
            exchange(holdingTray, p.x < 166 ? 3 : 4);
          holdingTray = -1;
          return;
        }
        if (hold < 0) return;
        const j = hold;
        hold = -1;
        if (
          Math.abs(parcels[j].x - p.x) < 60 &&
          Math.abs(parcels[j].y - p.y) < 53
        ) {
          selected = j;
          return;
        }
        drop(j, p.x, p.y);
      },
      hint() {
        const i = tickets.findIndex((a, i) => i < 3 && a.active);
        if (i >= 0) speakOrder(i);
      },
      solve() {
        if (arm > 0 || waiting > 0 || stats || ctx.over) return;
        if (truck >= 0) return { x: X(truck), y: 356 };
        for (let i = 0; i < 3; i++) {
          if (!tickets[i].active) continue;
          for (let j = 0; j < 6; j++) {
            const p = parcels[j];
            if (!agrees(i, p.key)) continue;
            if (p.packed >= 0) return { x: crates[p.packed].x, y: 510 };
            if (p.age > 0.96) return { x: p.x, y: p.y, to: { x: 54, y: 501 } };
            return { x: p.x, y: p.y, to: { x: X(i), y: 320 } };
          }
        }
        for (let i = 3; i < 5; i++)
          if (tickets[i].active) return { x: i === 3 ? 134 : 201, y: 504 };
      },
      dbg: () => ({
        chapter,
        route,
        paidRoute,
        brake,
        wave,
        day,
        reputation,
        phase,
        cash,
        chain,
        served,
        rush,
        sale,
        truck,
        pile,
        shop,
        offer,
        quote,
        bid,
        arm,
        hold,
        selected,
        dock,
        freeze,
        help,
        step,
        backlog,
        waiting,
        stats,
        stars,
        clean,
        perfect,
        misses,
        stall,
        buyers,
        singers,
        choir: choir.map((w) => w.es),
        favorites: favorites.map((w) => w.es),
        recall: recall.map((w) => w.es),
        licensed,
        guest,
        fastLane,
        beat,
        assistDelay,
        caller,
        trades,
        waveDeliveries,
        goods: goods.map((w) => w.es),
        tickets,
        parcels,
        lanes,
        crates,
        notice,
        note,
      }),
      draw(g) {
        scenery(g, ctx.t);
        horizon(g, ctx);
        const label = (
          t: string,
          x: number,
          y: number,
          size = 21,
          color = "#fff",
        ) =>
          txt(g, t, x, y, {
            size: wide ? Math.max(24, size) : size,
            color,
            stroke: "#101933",
            sw: 4,
          });

        const wide = g.canvas.width > g.canvas.height * 1.35;
        slab(g, 4, 178, 712, 382, "#132138e8", 19);
        if (relief) g.drawImage(relief, 0, 0, 720, 80, 0, 179, 720, 80);
        const seconds = Math.ceil(day);
        const clock =
          Math.floor(seconds / 60) +
          ":" +
          String(seconds % 60).padStart(2, "0");
        const trust =
          reputation > 85 ? "#86ffcf" : reputation > 55 ? "#ffd17b" : "#ffa38f";
        slab(g, 8, 186, 114, 69, seconds <= 12 ? "#762f3d" : "#101a2f", 12);
        label("Día", 65, 203, 16, "#fff1cd");
        label(clock, 65, 233, 30, seconds <= 12 ? "#ffe8cd" : "#fff");
        slab(g, 588, 186, 124, 69, "#101a2f", 12);
        txt(g, "Reputación", 650, 201, { size: 17, color: "#fff1cd" });
        label(String(reputation), 650, 225, 26, trust);
        slab(g, 598, 242, 104, 6, "#27374d", 3);
        slab(g, 598, 242, (104 * reputation) / 100, 6, trust, 3);
        for (let i = 0; i < 2; i++) {
          const t = tickets[i + 3];
          slab(
            g,
            101 + 67 * i,
            462,
            64,
            80,
            t.active ? "#27745f" : "#203352",
            13,
          );
          label(
            t.active
              ? goods[t.primary].es.slice(0, 4)
              : i && !owns(1)
                ? "×"
                : "Ⅱ",
            133 + i * 67,
            501,
            20,
          );
        }
        slab(g, 131, 186, 449, 69, "#101a2f", 14);
        if (shop >= 0 || (offer >= 0 && quote >= 0)) {
          label(
            shop >= 0
              ? machine[shop] + " · $" + stall.credit
              : T.bdA + " · $" + cash,
            355,
            200,
            17,
            palette[3],
          );
          for (let i = 0; i < 3; i++) {
            slab(g, 137 + i * 148, 214, 139, 37, "#2c5871", 10);
            label((shop >= 0 ? offers : small)[i], 206 + i * 148, 232, 20);
          }
        } else {
          label(
            (phase === 1
              ? T.bdInspection
              : phase === 2
                ? T.bdFestival
                : rush > 0
                  ? T.bdRush
                  : route.label) +
              "    $" +
              cash +
              "   ×" +
              chain,
            356,
            206,
            23,
            palette[3],
          );
          label(
            noticeTime > 0
              ? notice
              : noteTime > 0
                ? note
                : sale > 0
                  ? T.bdCrazy + " ×3"
                  : backlog
                    ? "+" + backlog + " · pedidos"
                    : palette[0],
            356,
            235,
            Math.min(
              20,
              650 / Math.max(10, noticeTime > 0 ? notice.length : 0),
            ),
            "#98fff1",
          );
        }
        for (let i = 0; i < 3; i++) {
          const x = X(i),
            a = tickets[i];
          if (!a.active) {
            label("✓", x, 350, 48, "#66ffc9");
            continue;
          }
          slab(
            g,
            x - 114,
            268,
            228,
            183,
            a.complained || i === alarm ? "#9e4b37" : palette[2],
            19,
          );
          customer(
            g,
            x - 66,
            336,
            a.role,
            ctx.t,
            a.complained || a.time < a.max * 0.3,
            a.costume,
          );
          label(a.kind, x + 37, 293, 20, "#ffebbd");
          if (a.title) label(a.title, x + 32, 324, 18);
          if (phase === 2)
            label("♫ " + (ctx.goal - ctx.progress), x + 40, 327, 20, "#ffdc71");
          if (help > 0 && i === 1) {
            g.save();
            g.translate(x - 87, 366);
            g.scale(0.53, 0.53);
            customer(g, 0, 0, T.bdChef, time, false);
            g.restore();
            label("+", x - 84, 391, 17, "#65ffc1");
          }
          if (a.category)
            label(
              a.category,
              x,
              394,
              Math.min(24, 285 / a.category.length),
              "#fff3af",
            );
          else if (a.color >= 0) label(names[a.color], x, 396, 26);
          else {
            const count = a.needs.filter(Boolean).length;
            let at = 0;
            for (let k = 0; k < goods.length; k++)
              if (a.needs[k]) {
                const y = count === 1 ? 392 : 359 + at * 31;
                ctx.item(g, goods[k], "p2w", x - 16, y, count === 1 ? 67 : 43);
                label("×" + a.needs[k], x + 81, y, 20);
                at++;
              }
          }
          if (a.served > 0) label("✓" + a.served, x - 91, 332, 17, "#9dffe2");
          if (a.complained) label("!", x - 88, 289, 25, "#ffd9ba");
          if (i === offer) label("$", x - 94, 289, 24, "#ffe363");
          if (noticeTime > 0 && guest === i)
            label("↶", x + 80, 334, 22, "#fc9f68");
          slab(g, x - 101, 439, 202, 8, "#162238", 3);
          slab(
            g,
            x - 101,
            439,
            202 * Math.max(0, a.time / a.max),
            8,
            a.time < a.max * 0.25 ? "#ff584c" : "#73ffd7",
            3,
          );
          if (i === truck) {
            truckArt(g, x, deliveryAge, pile);
            label("¡Quita! ×" + pile, x, 335, 23);
            for (let j = 0; j < pile; j++)
              if (deliveryAge > 0.65)
                ctx.item(
                  g,
                  goods[j % goods.length],
                  "p2w",
                  x - 21 + j * 48,
                  363,
                  22,
                );
          }
        }
        slab(g, 7, 462, 88, 80, "#2f6756", 12);
        label("♻", 51, 488, 29);
        label("Abono", 51, 522, 18);
        for (let r = 0; r < 3; r++) {
          const b = crates[r];
          let n = 0,
            stamped = false;
          for (const p of parcels)
            if (p.packed === r) {
              n++;
              stamped ||= p.stamp;
            }
          const x = b.x;
          slab(g, x - 59, 461, 118, 82, "#693626", 9);
          for (let k = 0; k < 3; k++)
            slab(g, x - 56, 465 + 25 * k, 112, 22, "#be783e", 6);
          label(b.label, x, 483, Math.min(19, 169 / b.label.length), "#fff1bb");
          label(
            n ? (stamped ? "✦ ×" : "×") + n : String(r + 1),
            x,
            519,
            22,
            n ? "#95ffb7" : "#fff",
          );
        }
        for (let i = 0; i < 3; i++) {
          const l = lanes[i],
            y = Y(i, 107),
            v = direction(i);
          g.beginPath();
          g.moveTo(107, y - 51);
          for (let x = 157; x <= 707; x += 50) g.lineTo(x, Y(i, x) - 51);
          for (let x = 707; x >= 107; x -= 50) g.lineTo(x, Y(i, x) + 49);
          g.closePath();
          g.fillStyle =
            l.wet > 0
              ? "#1a699e"
              : freeze > 0 || (owns(2) && cold === i)
                ? "#407f98"
                : "#162438";
          g.fill();
          if (relief) {
            g.save();
            g.clip();
            g.globalAlpha = 0.24;
            g.drawImage(relief, 0, 80, 720, 358, 0, 550, 720, 358);
            g.restore();
          }
          const warning = fastLane === i && (surge > 0 || beat < 1.4);
          for (let z = 0; z < 15; z++) {
            const x =
              117 +
              z * 38 +
              ((time * Math.abs(v)) % 38) * (v < 0 ? -1 : 1) +
              (v < 0 ? 38 : 0);
            const h = Y(i, x);
            line(g, x, h - 44, x, h + 43, "#52627a", 4);
          }
          for (let x = 109; x < 698; x += 49) {
            const end = Math.min(707, x + 49);
            line(
              g,
              x,
              Y(i, x) - 51,
              end,
              Y(i, end) - 51,
              warning ? "#ff703c" : palette[3],
              warning ? 7 : 4,
            );
            line(g, x, Y(i, x) + 48, end, Y(i, end) + 48, palette[2], 6);
          }
          if (warning)
            for (let j = 0; j < 5; j++) {
              const x = 144 + j * 111 + ((time * 125) % 111);
              const h = Y(i, x);
              const tip = x + 24 * Math.sign(v);
              line(g, x, h - 26, tip, Y(i, tip), "#ffc88299", 8);
              line(g, x, h + 26, tip, Y(i, tip), "#ffc88299", 8);
            }
          const scan = route.scanners[i];
          const sy = Y(i, scan);
          const hinted = i === route.featured && !paidRoute;
          line(
            g,
            scan,
            sy - 47,
            scan,
            sy + 44,
            l.lever >= 0 || hinted ? palette[3] : "#526f8d",
            l.lever >= 0 ? 7 : 3,
          );
          oval(g, scan, sy - 45, 9, 6, hinted ? "#fcf0ad" : "#96c6e3");
          if (owns(3) || (help > 0 && i === 1))
            machinery(
              g,
              route.collector,
              Y(i, route.collector) - 16,
              ctx.t,
              armFlash > 0,
            );
          if (l.lever >= 0) machinery(g, scan, sy - 16, ctx.t, armFlash > 0);
          if (dock) {
            const exit = v > 0 ? 692 : 120;
            const lane = route.fork[i];
            label(
              (lane > i ? "↓" : "↑") + " " + (lane + 1),
              exit,
              Y(i, exit) + 24,
              19,
              palette[3],
            );
          }
          slab(g, 6, y - 52, 96, 58, l.reverse > 0 ? "#aa4b2b" : "#1b5070", 11);
          label(l.reverse > 0 ? T.bdBack : laneNames[i], 54, y - 35, 19);
          label(v > 0 ? "→" : "←", 54, y - 12, 25);
          slab(g, 6, y + 7, 96, 40, hinted ? palette[2] : "#785036", 9);
          label(
            l.lever < 0
              ? hinted
                ? "✦  ↗"
                : "↙  ↗"
              : (crates[l.lever].x < 360 ? "← " : "→ ") + (l.lever + 1),
            54,
            y + 28,
            22,
            hinted ? "#fff3b1" : "#fff",
          );
        }
        for (let j = 0; j < parcels.length; j++) {
          const p = parcels[j];
          if (p.packed >= 0 || j === hold) continue;
          const x = p.x,
            y = p.y,
            w = goods[p.key];
          card(g, x - 50, y - 41, 100, 92, {
            r: 15,
            fill: "#fff6dc",
            fill2: p.age >= 1 ? "#ee6957" : "#efca92",
            glow:
              selected === j ||
              (ctx.hintOn && tickets.some((_, i) => i < 3 && agrees(i, p.key)))
                ? "#ffdb63"
                : undefined,
          });
          slab(g, x - 46, y - 43, 92, 11, paintColors[p.color], 5);
          ctx.item(g, w, w.emoji ? "w2p" : "w2e", x, y - 4, w.emoji ? 51 : 45);
          label(
            p.back > 0
              ? "↶ ×2"
              : p.age >= 1
                ? T.bdRot
                : p.age > 0.6
                  ? T.bdRipe
                  : T.bdFresh,
            x,
            y + 36,
            17,
            p.age >= 1 ? "#ffac99" : "#fff",
          );
          if (p.fragile) label("!", x + 39, y - 22, 20, "#ffd780");
          if (p.fish && p.age > 1)
            for (let k = 0; k < 3; k++)
              oval(
                g,
                x - 20 + k * 20,
                y - 41 - 8 * Math.sin(k + time * 5),
                5,
                7,
                "#bbf36b",
              );
        }
        for (let i = 0; i < 7; i++) {
          const x = ((i + 0.5) * 720) / 7;
          if (i === 6) {
            slab(g, x - 49, 906, 98, 86, dock ? "#275776" : "#8a502b", 13);
            label(dock ? "Muelle" : "Mercado", x, 930, 18);
            label(dock ? "↗" : "↙", x, 965, 23);
            continue;
          }
          slab(
            g,
            x - 49,
            906,
            98,
            86,
            i < 5 && owns(i) ? "#276254" : shop === i ? "#915033" : "#213556",
            16,
          );
          label(i === 5 ? "Ayuda" : machine[i], x, 930, i === 4 ? 16 : 18);
          label(
            i === 5
              ? help > 0
                ? Math.ceil(help) + " s"
                : assistDelay > 0
                  ? Math.ceil(assistDelay) + " s"
                  : "+"
              : owns(i)
                ? i === 2
                  ? "✓ " + (cold + 1)
                  : "✓"
                : i === 0
                  ? "$" + stall.credit
                  : "$",
            x,
            965,
            20,
            palette[3],
          );
        }
        if (burst > 0)
          for (let n = 0; n < 22; n++) {
            const h = 1 - burst,
              x = 40 + n * 29 + Math.sin(n * 9) * 55,
              y = 340 - 550 * h * (1 - h) + h * h * 460 + (n % 5) * 12;
            oval(
              g,
              x,
              y,
              Math.max(3, 12 * Math.abs(Math.cos(h * 14 + n))),
              14,
              "#ffbd28",
            );
            line(g, x, y - 7, x, y + 6, "#fff3b2", 4);
          }
        if (noticeTime > 0 && notice.startsWith("Es ")) {
          slab(g, 118, 184, 467, 69, "#772e30", 18);
          label(notice, 352, 220, Math.min(24, 730 / notice.length), "#ffe9cf");
        }
        if (hold >= 0) {
          const w = goods[parcels[hold].key];
          ctx.item(g, w, w.emoji ? "w2p" : "w2e", dragX, dragY - 48, 75);
        }
        for (const f of flying)
          if (f.t > 0 && goods[f.k]) {
            const w = goods[f.k];
            ctx.item(
              g,
              w,
              w.emoji ? "w2p" : "w2e",
              f.x * f.t + f.to * (1 - f.t),
              f.y * f.t + 325 * (1 - f.t) - Math.sin(f.t * Math.PI) * 112,
              53,
            );
          }
        if ((waiting > 0 && phase !== 2) || stats) {
          if (stats) slab(g, 8, 568, 704, 410, "#0b1e38f5", 22);
          slab(g, 45, 377, 630, 235, "#101d36f5", 28);
          label(
            stats
              ? "★".repeat(stars)
              : phase === 1 && perfect
                ? "Inspección ✓"
                : T.bdMarket,
            360,
            432,
            42,
            "#ffdc63",
          );
          label(
            "$" +
              cash +
              "    " +
              (permanent ? "✓" : "!") +
              " " +
              stall.credit +
              "    ·    Reputación " +
              reputation,
            360,
            495,
            29,
          );
          if (stats) {
            label(
              recall[choirIndex - 1]?.es || T.bdFestival,
              360,
              557,
              31,
              "#a3ffdf",
            );
            for (let j = 0; j < choir.length; j++)
              customer(
                g,
                80 + (j % 8) * 80,
                678 + Math.floor(j / 8) * 101 + Math.sin(ctx.t * 10 + j) * 13,
                singers[j],
                ctx.t,
                false,
                costumes[j],
                true,
              );
          } else {
            label(
              phase === 1 && perfect
                ? theme[(chapter + 1) % 10][0] + " ✓"
                : nextCaption(),
              360,
              545,
              26,
              "#a3ffdf",
            );
            label(
              "★★ " +
                (450 + chapter * 12) +
                "     ★★★ " +
                (1250 + chapter * 20),
              360,
              588,
              20,
              "#ffdb70",
            );
          }
        }
      },
    };
    function nextCaption() {
      return ctx.progress >= festivalAt
        ? T.bdFestival
        : ctx.progress >= inspectorAt
          ? T.bdInspection
          : palette[0] + " · " + (wave + 1);
    }
  },
});
