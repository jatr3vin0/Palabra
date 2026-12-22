import { chimeBus } from "./radio";
import { S } from "../store";
import { horizon } from "./horizons";
import { stageIndex, mission, tier, onSurge } from "./review";
import { slab, line, oval, ring, type G } from "./field";
import { clamp, txt, card } from "../draw";
import type { GameDef, Round } from "../engine";
import { T } from "../spoken";
import {
  cars,
  loadGarage,
  saveGarage,
  garagePrize,
  buy,
  loadLap,
  saveLap,
  track,
  vehicle,
  can,
  span,
  arch,
  scenery,
} from "./highway";
export const carrera: GameDef = mission({
  id: "carrera",
  mechanic: "lane-race",
  name: { es: "La Gran Carrera", en: "The Great Race" },
  icon: "🏁",
  howto: {
    es: "Esquiva el tráfico. Recoge la gasolina correcta y llega primero.",
    en: "Dodge traffic. Pick up the named fuel and finish first.",
  },
  goal: 8,
  theme: "meadow",
  make(ctx) {
    ctx.manualEnd = true;
    const course = stageIndex(ctx),
      rank = tier(ctx),
      theme = track[course],
      garage = loadGarage(),
      best = loadLap(course, ctx.goal);
    const lane = (i: number) => 154 + 206 * i,
      leg = 1220,
      runout = 1740,
      finishAt = ctx.goal * leg + runout,
      py = 767;
    const seconds = [
      "",
      "",
      "",
      T.crLap3,
      T.crLap4,
      T.crLap5,
      T.crLap6,
      T.crLap7,
      T.crLap8,
      T.crLap9,
      T.crLap10,
    ];
    const counts = [
        "",
        T.crOne,
        T.crTwo,
        T.crThree,
        T.crFour,
        T.crN5,
        T.crSix,
        T.crSeven,
        T.crN8,
        T.crNine,
        T.crN10,
      ],
      parts = [T.crMotor, T.crTires, T.crTank],
      prices = [T.crPrice10, T.crPrice20, T.crPrice30],
      position = ["", T.crFirst, T.crSecond, T.crThird],
      forecast = [
        "",
        T.crSand,
        T.crFog,
        T.crNight,
        T.crRain,
        T.crFog,
        T.crIce,
        T.crSun,
      ],
      soft = [T.crSoftL, T.crSoftR],
      hard = [T.crHardL, T.crHardR],
      samples = new Int32Array(7200),
      splits: number[] = [];
    const opt = () => cars[garage.model],
      maxFuel = () => (garage.parts & 4 ? 136 : 100);
    let rd: Round,
      split = 0,
      meters = 0,
      scroll = 0,
      time = 0,
      clock = 19 + rank * 2.8,
      fuel = maxFuel(),
      x = 360,
      aim = 360,
      bank = 0,
      speed = 0,
      spin = 0,
      inv = 0,
      boost = 0,
      nitro = 0,
      focus = 0,
      streak = 0,
      damage = 0,
      pull = 0,
      brakes = 0,
      ram = 0,
      air = 0,
      flight = 0,
      flyStart = 0,
      fall = 0,
      wet = 0,
      skid = 0,
      splash = 0,
      crash = 0,
      clockGate = false,
      checkpoint = 0,
      goalTime = 0,
      won = false,
      ended = false,
      reason = "",
      photo = false,
      photoGap = 0,
      splitDelta = 0,
      trailIndex = -1,
      ghostX = 0,
      ghostY = 0;
    let garageOpen = false,
      garageNote = "",
      garageTime = 0,
      countdown = 2.7,
      roadVoice = "",
      voiceTime = 0,
      priority = 0,
      quiet = 0,
      nextVoice = "",
      nextWeight = 0,
      expiry = 0,
      cleanPasses = 0,
      mergeIndex = -1,
      mergeTime = 0,
      boostFlash = 0;
    let section = 0,
      weather = theme[6] as number,
      upcoming = 0,
      turn = 0,
      sharp = false,
      route = 0,
      routeOff = 0,
      barrier = false,
      bridge = false,
      rampLane = 0,
      launched = false,
      landed = false,
      shortcut = false,
      final = false,
      flood = 0,
      finalTimer = 0,
      warningN = 6,
      fallen = false,
      bestGate = 0,
      gearTaken = false,
      oil = false,
      crest = false,
      service = 0;
    let patrol = 0,
      wanted = 0,
      policeX = 360,
      patrolSide = 0,
      weaves = 0,
      escapes = 0,
      drift = 0,
      slip = 0,
      tow = 0,
      slings = 0,
      place = 3,
      wasPlace = 3,
      placeTime = 0,
      passing = 0;
    const rivals = [
      {
        name: theme[4],
        d: 102,
        x: 154,
        v: 211,
        color: "#ff3852",
        block: 0,
        draft: 0,
        lane: 0,
        cool: 0,
        done: 0,
      },
      {
        name: theme[5],
        d: 34,
        x: 566,
        v: 203,
        color: "#9468fa",
        block: 0,
        draft: 0,
        lane: 2,
        cool: 1.2,
        done: 0,
      },
    ];
    const traffic = Array.from({ length: 4 }, () => ({
      kind: 0,
      x: 0,
      start: 0,
      to: 0,
      at: 0,
      dy: 0,
      prev: 0,
      signal: 0,
      doors: 0,
      passed: false,
      alert: false,
      cleared: false,
      stop: 0,
      dir: 1,
    }));
    let slots = 0,
      wordLive = false,
      checkpointTimer = 0,
      bestBonus = 0,
      closed = false;
    const local = () => meters - checkpoint;
    const curve = (m: number) =>
      Math.sin(m / (205 - course * 5) + course * 0.87) * (45 + course * 2.2) +
      Math.sin(m / 477 + course) * 19;
    const bend = (y: number) => curve(scroll + py - y) * 0.88;
    const roadX = (px: number, y: number) => px + bend(y);
    const say = (s: string, w = 1) => {
      if (!s) return;
      if (voiceTime <= 0 || w >= priority) {
        roadVoice = s;
        voiceTime = 1.36;
        priority = w;
      }
      if (final && warningN <= 5 && w < 5) return;
      if (quiet <= 0 || w >= 5) {
        ctx.say(s);
        quiet = 1.08;
        nextVoice = "";
      } else if (!nextVoice || expiry <= 0 || nextWeight <= w) {
        nextVoice = s;
        nextWeight = w;
        expiry = 1.55;
      }
    };
    function pop(s: string, color = "#ffdd71") {
      ctx.fx.popup(clamp(x, 146, 574), 663, s, color);
    }
    function burst(color: string, n = 34) {
      ctx.fx.burst(roadX(x, py), py, color, n);
    }
    function accelerate(t: number) {
      boost = Math.max(boost, t);
      boostFlash = 0.58;
      ctx.sfx("good");
      burst("#55ecff", 30);
    }
    function fail(s: string) {
      if (ended) return;
      reason = s;
      ended = true;
      goalTime = 1.18;
      won = false;
      ctx.sfx("bad");
      burst("#ff5135", 70);
      say(s, 5);
    }
    function shop(px: number, y: number) {
      if (y > 860) {
        garageOpen = false;
        countdown = Math.max(1.5, countdown);
        return;
      }
      garageTime = 1.7;
      if (y >= 316 && y < 618) {
        const i = Number(px >= 360) + 2 * Number(y >= 467);
        say(cars[i].name, 3);
        if (garage.wins < cars[i].wins) {
          garageNote = "★ " + garage.wins + " / " + cars[i].wins;
          ctx.sfx("tick");
          return;
        }
        garage.model = i;
        garageNote = cars[i].style;
        saveGarage(garage);
        ctx.sfx("flip");
        return;
      }
      if (y >= 630 && y <= 774) {
        const i = clamp(Math.floor(px / 240), 0, 2);
        say(prices[i], 3);
        garageNote = parts[i] + " · " + (i + 1) * 10;
        if (buy(garage, i)) {
          ctx.sfx("win");
          ctx.fx.burst(px, y, "#ffe353", 36);
          garageNote = "✓ " + parts[i];
          fuel = maxFuel();
        } else ctx.sfx("tick");
      }
    }
    function add(kind: number, l: number, at: number, to = l) {
      const o = traffic[slots++];
      o.start = lane(l);
      o.x = o.start;
      o.kind = kind;
      if (kind === 2) mergeIndex = slots - 1;
      o.to = lane(to);
      o.at = at;
      o.dir = to > l ? 1 : -1;
      o.dy = o.prev =
        at * (kind === 3 ? 1.32 : kind === 5 ? 0.9 : kind === 4 ? 1 : 0.79);
      o.signal = o.stop = o.doors = 0;
      o.passed = o.alert = o.cleared = false;
    }
    function plan() {
      section = (split + course) % 8;
      turn = curve(scroll + 410) > curve(scroll + 50) ? 1 : 0;
      sharp = Math.abs(curve(scroll + 410) - curve(scroll + 50)) > 57;
      upcoming = (theme[6] + Math.floor(split / 2) * 3) % 8;
      if (course === 9) upcoming = [4, 5, 6, 3][split % 4];
      slots = 0;
      mergeIndex = -1;
      mergeTime = 0;
      route = 0;
      shortcut =
        barrier =
        launched =
        landed =
        gearTaken =
        oil =
        crest =
        clockGate =
          false;
      bestGate = (Math.floor(split / 2) + course) % 2 ? 2 : 0;
      bridge = section === 2 || section === 7 || final;
      rampLane = final ? 1 : section === 2 ? 2 : 0;
      const l = (course * 2 + split * 5 + 1) % 3;
      if (final) {
        add(3, 0, 340);
        add(2, 1, 506, 2);
        patrol = 0;
        finalTimer = 0;
        warningN = 6;
        fallen = false;
        return;
      }
      // Each event is anchored to the road, so boosting changes the time left to react.
      switch (section) {
        case 0:
          add(0, l, 455);
          if (rank > 0) add(1, (l + 1) % 3, 696);
          break;
        case 1:
          add(2, split % 2 ? 2 : 0, 516, 1);
          break;
        case 2:
          add(3, 0, 355);
          add(3, 1, 640);
          break;
        case 3:
          add(4, l === 0 ? 0 : 2, 575);
          break;
        case 4:
          add(5, l === 0 ? 0 : 1, 484);
          break;
        case 5:
          add(0, 1, 360);
          add(2, 0, 686, 1);
          break;
        case 6:
          add(1, l, 386);
          add(3, (l + 2) % 3, 690);
          break;
        case 7:
          add(0, 2, 415);
          add(3, 1, 677);
          break;
      }
      if (split % 4 === 3) {
        patrol = 5.5;
        wanted = 3;
        weaves = 0;
        patrolSide = x < 360 ? -1 : 1;
        policeX = x;
      }
    }
    function nextWord() {
      rd = ctx.round(3);
      wordLive = true;
      quiet = 1.7;
      nextVoice = "";
      voiceTime = 0;
    }
    // A pair of detuned reeds on the same unlocked audio bus as the radio.
    let low: OscillatorNode | undefined,
      high: OscillatorNode | undefined,
      gain: GainNode | undefined;
    function horn() {
      if (S().muted) return;
      const ac = chimeBus();
      if (!ac) {
        ctx.sfx("tick");
        return;
      }
      if (!gain) {
        gain = ac.createGain();
        gain.gain.value = 0;
        gain.connect(ac.destination);
        low = ac.createOscillator();
        high = ac.createOscillator();
        low.type = high.type = "triangle";
        low.frequency.value = 395;
        high.frequency.value = 493;
        low.connect(gain);
        high.connect(gain);
        low.start();
        high.start();
      }
      const a = gain.gain,
        t = ac.currentTime;
      a.cancelScheduledValues(t);
      for (let i = 0; i < 2; i++) {
        const start = t + i * 0.16;
        a.setValueAtTime(0, start);
        a.linearRampToValueAtTime(0.055, start + 0.014);
        a.linearRampToValueAtTime(0.044, start + 0.073);
        a.linearRampToValueAtTime(0, start + 0.127);
      }
    }
    function signal(dt: number) {
      const o = traffic[mergeIndex];
      if (!o || o.cleared || o.passed) return dt;
      if (!o.alert && quiet <= 0) {
        o.alert = true;
        o.signal = o.dir;
        horn();
        say(o.dir < 0 ? T.crLeft : T.crRight, 4);
        pop(T.crLook);
      }
      // Run the whole simulation on one clock. Even with nitro, preserve
      // reaction time between the radio cue and the first lateral movement.
      if (o.alert) mergeTime += dt;
      const remaining =
        1.14 * Math.max(1, ctx.speed) -
        mergeTime +
        (o.alert ? 0 : Math.max(0, quiet));
      if (remaining <= 0) return dt;
      const budget = Math.max(1, o.dy - 190);
      return (
        dt *
        Math.min(1, budget / (Math.max(1, speed + dt * 195 - 46) * remaining))
      );
    }
    function hit(gap: number, y: number) {
      if (inv > 0 || air > 0) return;
      if (garage.model === 2 && ram <= 0) {
        ram = 6;
        inv = 1.1;
        say(T.crHeavy, 3);
        burst("#ffbe3d", 46);
        return;
      }
      ctx.fx.burst(roadX(x, y), y, "#ff7938", 46);
      crash = 0.55;
      streak = 0;
      tow = slip = 0;
      if (gap > 0 && garage.model !== 1) {
        brakes = 3.4;
        spin = 0.28;
        boost = 0;
        speed *= 0.77;
        say(T.crBrake, 4);
        ctx.sfx("bad");
        inv = 0.84;
      } else {
        damage++;
        pull = garage.model === 3 ? 58 : 43;
        nitro = boost = 0;
        spin = garage.model === 1 ? 1.18 : 0.85;
        inv = 1.6;
        speed *= 0.42;
        ctx.hurt(roadX(x, py), py);
        say(T.crWheel, 4);
        burst("#ff5239", 64);
        if (damage >= 3 && !ctx.over) fail(T.crWheel);
      }
    }
    function near(clearance: number) {
      const perfect = clearance < 22;
      streak++;
      nitro = Math.min(
        1,
        nitro + (perfect ? 0.64 : 0.24 + (0.15 * (69 - clearance)) / 69),
      );
      if (perfect) {
        focus = 1;
        ctx.fx.burst(roadX(x, py), py, "#5eeaff", 44);
      }
      clock += 0.72;
      ctx.extraCoins++;
      accelerate(1.38);
      say(T.crClose, 3);
      nextVoice = counts[Math.min(10, streak)];
      nextWeight = 2;
      expiry = 2.1;
      pop(T.crClose + " ×" + streak);
    }
    function supply(i: number) {
      if (i === 2) {
        pull = brakes = 0;
        damage = Math.max(0, damage - 1);
        service = 1.2;
        say(T.crRepair, 3);
        burst("#60ffe2");
        ctx.sfx("win");
      } else if (i === 1) {
        splash = 0.75;
        burst("#5fbfff");
        say(T.crWater, 2);
      } else {
        fuel = Math.min(maxFuel(), fuel + 32);
        say(T.crGas, 2);
        burst("#50ff95");
        ctx.sfx("good");
      }
    }
    function charge() {
      if (nitro < 1 || spin > 0) return;
      nitro = 0;
      accelerate(3.5);
      inv = 2;
      say(T.crBoost, 4);
    }
    onSurge(ctx, () => {
      for (let i = 0; i < slots; i++) traffic[i].cleared = true;
      accelerate(4);
      inv = 3;
    });
    function driveTraffic(dt: number) {
      let drafting = false;
      for (let i = 0; i < slots; i++) {
        const o = traffic[i];
        if (o.cleared) continue;
        const before = o.dy;
        o.prev = before;
        // The bus rolls forward then brakes at its stop. Other traffic
        // advances independently, including oncoming traffic during a spin.
        if (o.kind === 4) {
          o.dy -= Math.max(0, speed - 36 * (1 - o.stop)) * dt;
        } else {
          const velocity = o.kind === 3 ? -78 : o.kind === 5 ? 24 : 46;

          o.dy -= (speed - velocity) * dt;
        }
        if (o.kind === 4) {
          o.stop = clamp((229 - o.dy) / 112, 0, 1);
          o.doors = o.stop * 92;
        }
        if (o.kind !== 2 && !o.alert && o.dy < 404 && o.dy > 0) {
          o.alert = true;
          if (o.kind === 3) {
            horn();
            say(T.crRoad, 3);
          }
          if (o.kind === 4) {
            horn();
            say(T.crBus, 3);
          }
          if (o.kind === 5) say(T.crTruck, 2);
        }
        if (o.kind === 2) {
          const k = clamp((188 - o.dy) / 142, 0, 1);
          o.x = o.start + (o.to - o.start) * k * k * (3 - 2 * k);
          if (k >= 1) o.signal = 0;
        }
        const cx = o.kind === 5 ? o.x + 103 : o.x,
          dx = Math.abs(x - cx);
        if (o.dy > 85 && o.dy < 385 && dx < 70 && o.kind !== 3) drafting = true;
        if (before > 0 && o.dy <= 0 && !o.passed) {
          o.passed = true;
          const edge =
            dx -
            opt().width -
            (o.kind === 5 ? 146 : o.kind === 4 ? 50 + o.doors : 42);
          if (edge < 6) {
            hit(edge + 23, py);
            if (garage.model === 2 && ram > 0) o.cleared = true;
          } else if (air <= 0) {
            if (o.kind === 2 && spin <= 0) {
              cleanPasses++;
              clock += 2;
              pop(T.crSafe + "  +2 s", "#8bfff3");
              ctx.fx.burst(roadX(x, py), py, "#33e4da", 26);
              ctx.sfx("good");
            }
            if (edge < 75) near(edge);
          }
        }
      }
      return drafting;
    }
    function raceAI(dt: number) {
      wasPlace = place;
      place = 1;
      let following = false;
      for (let i = 0; i < rivals.length; i++) {
        const r = rivals[i],
          gap = r.d - meters;
        r.cool -= dt;
        r.block -= dt;
        if (!r.done) {
          const trailing = gap < -45 && gap > -290 && Math.abs(r.x - x) < 90;
          r.draft = trailing
            ? Math.min(1.35, r.draft + dt)
            : Math.max(0, r.draft - dt * 0.5);
          if (gap > 105 && gap < 315 && r.cool <= 0 && r.block <= 0) {
            r.block = 1.13;
            r.cool = 4.5 + i;
            if (!i) say(T.crBlock, 2);
          }
          if (r.block > 0 || gap < -68)
            r.lane = clamp(Math.round((x - 154) / 206), 0, 2);
          else if (Math.abs(gap) < 48) r.lane = (i + split) % 3;
          const aimX = lane(r.lane);
          r.x += clamp(aimX - r.x, -dt * 216, dt * 216);
          const v =
            209 +
            rank * 4 -
            i * 9 +
            clamp(-gap * 0.2, -43, 55) +
            (r.draft >= 0.82 ? 32 : 0) +
            (final ? 19 : 0);
          r.v += clamp(v - r.v, -dt * 61, dt * 61);
          r.d += dt * r.v;
          if (r.d >= finishAt) {
            r.done = time;
            r.d = finishAt;
          }
        }
        const dx = Math.abs(x - r.x);
        if (gap > 52 && gap < 290 && dx < 71) following = true;
        if (
          gap > 15 &&
          gap < 87 &&
          dx < 67 &&
          air <= 0 &&
          inv <= 0 &&
          boost <= 0 &&
          passing <= 0 &&
          r.block > 0
        ) {
          speed = Math.min(speed, r.v * 0.86);
          passing = 0.25;
          ctx.sfx("tick");
          pop(r.name, "#ffb593");
        }
        if (r.d > meters || (r.done && r.done < time)) place++;
      }
      if (place !== wasPlace) {
        placeTime = 0.85;
        say(position[place], 2);
        if (place < wasPlace) {
          ctx.sfx("good");
          ctx.fx.burst(roadX(x, py), py, "#9dfff4", 17);
        }
      }
      return following;
    }
    function draft(active: boolean, dt: number) {
      if (active && spin <= 0) {
        const old = slip;
        slip = Math.min(1, slip + dt * 1.25);
        if (old < 1 && slip === 1) {
          tow = 1.35;
          say(T.crPass, 3);
          ctx.sfx("flip");
        }
      } else {
        if (slip >= 1 && tow > 0) {
          accelerate(1.55);
          slings++;
        }
        slip = tow = 0;
      }
    }

    function takeoff(seconds: number) {
      air = flight = seconds;
      flyStart = meters;
      ctx.sfx("jump");
      burst("#ffe47d", 26);
    }
    function drop() {
      if (fall > 0) return;
      fall = 1.05;
      air = boost = 0;
      clock -= 1.5;
      speed = 0;
      burst("#ff643e", 62);
      ctx.sfx("bad");
      say(T.crBridge, 5);
    }
    function startAgain() {
      // Only physical distance since the last word marker is lost. Never request or grade another round.
      meters = checkpoint;
      scroll = checkpoint;
      x = aim = lane(rampLane);
      speed = 194;
      inv = 1.4;
      if (final) flood = Math.min(0.38, flood);
      plan();
    }
    function gate() {
      if (clockGate) return;
      clockGate = true;
      const risk = Math.abs(x - lane(bestGate)) < 83;
      bestBonus = risk ? 10 : 8;
      checkpointTimer = 1.65;
      clock += bestBonus;
      say(risk ? T.crTen : T.crEight, 4);
      pop(T.crEnd + (risk ? " +10 s" : " +8 s"));
      ctx.sfx("win");
      if (risk) {
        nitro = Math.min(1, nitro + 0.5);
        burst("#ffe459");
      }
    }
    function patrolStep(dt: number) {
      if (patrol <= 0) return;
      patrol -= dt;
      policeX += clamp(x - policeX, -dt * 135, dt * 135);
      if ((x - 360) * patrolSide < -120) {
        weaves++;
        patrolSide *= -1;
        wanted = Math.max(0, wanted - 1);
        ctx.sfx("flip");
      }
      if (Math.abs(policeX - x) < 86 && patrol < 4.5 && inv <= 0 && air <= 0) {
        x = clamp(x + (policeX > 360 ? -1 : 1) * dt * 89, 55, 665);
        speed *= Math.pow(0.84, dt);
      }
      if (!wanted || weaves >= 2) {
        patrol = 0;
        wanted = 0;
        ctx.extraCoins += 2;
        escapes++;
        accelerate(1.15);
      } else if (patrol <= 0) {
        clock -= 1.25;
        say(T.crStop, 4);
        pop("−1.25 s", "#ffbea0");
      } else if (
        Math.ceil(patrol + dt) !== Math.ceil(patrol) &&
        Math.ceil(patrol) % 2 === 1
      )
        say(T.crStop, 2);
    }
    function world(dt: number, from: number, p: number) {
      if (!final && !wordLive && p >= 407) nextWord();
      if (!final && from < 74 && p >= 74) {
        if (forecast[upcoming]) say(forecast[upcoming], 2);
      }
      if (from < 252 && p >= 252) {
        weather = upcoming;
        if (!final) say((sharp ? hard : soft)[turn], 2);
      }
      if (!final && (section === 1 || section === 5)) {
        if (from < 163 && p >= 163) say(T.crFork, 3);
        if (from < 409 && p >= 409) {
          route = x < 257 ? 1 : 2;
          if (route === 1) {
            shortcut = true;
            clock += 1.8;
            accelerate(1.48);
            say(T.crCut, 3);
          } else {
            supply(0);
            supply(2);
            say(T.crSafe, 3);
          }
        }
        if (route === 1 && p >= 409 && p < 715) {
          routeOff = Math.sin(((p - 409) / 306) * Math.PI) * 51;
          if (!barrier && p >= 544 && Math.abs(x - (154 + routeOff)) > 99) {
            barrier = true;
            hit(-38, py);
          }
        } else routeOff = 0;
      }
      if (!final && section === 3 && !oil && p >= 693) {
        oil = true;
        if (Math.abs(x - 360) < 75 && air <= 0) {
          spin = 0.49;
          boost = 0;
          say(T.crOil, 3);
          burst("#504361");
        }
      }
      if (!final && !gearTaken && from < 699 && p >= 699) {
        gearTaken = true;
        if (x < 148) supply(split % 2 ? 2 : 0);
        if (x > 572) supply(split % 2 ? 0 : 1);
      }
      if (
        (weather === 4 || weather === 6) &&
        from < 323 &&
        p >= 323 &&
        Math.abs(x - lane(split % 3)) < 93
      ) {
        wet = 0.34;
        skid = 1;
        burst("#acdfff", 14);
      }
      if (
        !bridge &&
        (section === 0 || section === 6) &&
        from < 643 &&
        p >= 643 &&
        speed > 228
      ) {
        crest = true;
        takeoff(0.42);
      }
      if (bridge) {
        const launch = final ? 1340 : 578,
          landing = launch + 177;
        if (from < launch - 437 && p >= launch - 437) say(T.crJump, 4);
        if (from < launch && p >= launch) {
          const aligned = Math.abs(x - lane(rampLane)) < 95;
          if (aligned && speed >= 182) {
            launched = true;
            takeoff(1.07);
          } else if (final || aligned) drop();
        }
        if (
          fall <= 0 &&
          p > launch + 38 &&
          p < landing &&
          !launched &&
          (final || Math.abs(x - lane(rampLane)) < 105)
        )
          drop();
        if (launched && !landed && fall <= 0 && p >= landing) {
          if (air <= 0 || Math.abs(x - lane(rampLane)) > 132) drop();
          else {
            landed = true;
            air = 0;
            accelerate(1.03);
            ctx.extraCoins++;
            burst("#ffbf49", 46);
          }
        }
      }
      if (!final && split % 2 === 1 && from < 838 && p >= 838) gate();
      if (final) {
        finalTimer += dt;
        flood = clamp(
          flood + dt * (speed > 267 ? -0.04 : speed < 170 ? 0.25 : 0.105),
          0.23,
          1,
        );
        const left = Math.max(1, Math.min(6, Math.ceil((runout - p) / 270)));
        if (left < warningN) {
          warningN = left;
          say(counts[left], 5);
        }
        if (!fallen && from < 584 && p >= 584) {
          fallen = true;
          if (x < 211 || x > 510) hit(-40, py);
        }
        if (flood >= 1) fail(T.crFlood);
      }
    }
    function finish() {
      if (ended) return;
      const other = Math.max(rivals[0].d, rivals[1].d);
      const firstTime = Math.min(
        rivals[0].done || Infinity,
        rivals[1].done || Infinity,
      );
      photoGap =
        firstTime < Infinity
          ? firstTime - time
          : (finishAt - other) / Math.max(1, rivals[0].v);
      photo = Math.abs(photoGap) < 0.56;
      won = place === 1 && clock > 0 && fuel > 0;
      ended = true;
      goalTime = photo ? 2.22 : 1.6;
      reason = position[place];
      say(photo ? T.crPhoto : reason, 5);
      if (photo) {
        nextVoice = reason;
        nextWeight = 4;
        expiry = 2;
      }
      if (won) {
        const credit = 20 + Math.min(10, streak) + Math.min(6, escapes * 2);
        garagePrize(ctx, (deferred) => {
          if (deferred) Object.assign(garage, loadGarage());
          garage.wins++;
          garage.credit += credit;
          saveGarage(garage);
          saveLap(course, ctx.goal, time, samples, splits);
        });
        ctx.fx.confetti(720);
        ctx.sfx("win");
      } else {
        burst("#ff5c33", 46);
        ctx.sfx("bad");
      }
    }
    function pickup() {
      let i = -1;
      for (let j = 0; j < rd.options.length; j++)
        if (Math.abs(x - lane(j)) < 79) {
          i = j;
          break;
        }
      if (i < 0) {
        ctx.say(rd.target.es);
        meters -= 412;
        return;
      }
      const ok = rd.options[i].id === rd.target.id;
      ctx.answer(ok, roadX(x, py), py, rd.target);
      if (!ok) {
        meters -= 555;
        boost = 0;
        spin = 0.47;
        inv = 1.1;
        streak = 0;
        quiet = 1.72;
        nextVoice = "";
        crash = 0.4;
        return;
      }
      const elapsed = time - (splits[split - 1] ?? 0);
      splits.push(time);
      if (best) splitDelta = time - best.splits[split];
      boost = Math.max(boost, 2);
      inv = 1.08;
      boostFlash = 0.65;
      fuel = Math.min(maxFuel(), fuel + 9);
      burst("#32fff2", 48);
      if (split % 2 && damage) {
        damage--;
        brakes = 0;
        service = 1.3;
      }
      split++;
      checkpoint = split * leg;
      if (split < ctx.goal && split % 2 === 0) {
        const whole = Math.round(elapsed);
        if (best && split % 4 === 0)
          say(splitDelta <= 0 ? T.crAhead : T.crBehind, 4);
        else if (whole >= 3 && whole <= 10) say(seconds[whole], 4);
      }
      final = split >= ctx.goal;
      if (final) {
        flood = 0.22;
        clock += 8;
        say(T.crFlood, 5);
        ctx.setPrompt({ es: T.crJump, say: T.crJump, sub: "↑  Center lane" });
      } else {
        wordLive = false;
        ctx.setPrompt({ es: T.crPass, say: T.crPass, sub: "Overtake" });
      }
      plan();
    }
    function record() {
      const k = Math.floor(time * 12);
      while (trailIndex < k && trailIndex < 3599) {
        trailIndex++;
        samples[2 * trailIndex] = Math.round(x);
        samples[2 * trailIndex + 1] = Math.round(meters);
      }
      if (best && k * 2 + 1 < best.trail.length) {
        ghostX = best.trail[k * 2];
        ghostY = py - (best.trail[k * 2 + 1] - meters);
      } else ghostX = 0;
    }
    function step(dt: number) {
      if (ctx.over) return;
      quiet -= dt;
      expiry -= dt;
      voiceTime -= dt;
      garageTime -= dt;
      if (mergeIndex >= 0 && !ended && fall <= 0 && !garageOpen)
        dt = signal(dt);
      if (quiet <= 0 && nextVoice && expiry > 0) {
        ctx.say(nextVoice);
        quiet = 1.02;
        nextVoice = "";
      }

      if (closed) return;
      if (ended) {
        if (photo) {
          // Crawl across the line in the finishing order captured by the clock.
          scroll += dt * 43;
          meters += dt * 43;
          for (const r of rivals) r.d += dt * 0.16 * r.v;
        }
        if ((goalTime -= dt) <= 0) {
          closed = true;
          ctx.finish(won);
        }
        return;
      }
      if (garageOpen) return;
      if (countdown > 0) {
        countdown -= dt;
        if (countdown <= 0) {
          ctx.setPrompt({ es: T.crPass, say: T.crPass, sub: "Overtake" });
          plan();
          ctx.sfx("win");
        }
        return;
      }
      focus -= dt;
      crash -= dt;
      boostFlash -= dt;
      placeTime -= dt;
      splash -= dt;
      service -= dt;
      if (focus > 0) dt *= 0.56;
      // Give each spoken number space before the next in the downhill sequence.
      if (final && local() >= 360)
        dt *= Math.min(0.93, 230 / Math.max(speed, 1));
      time += dt;
      checkpointTimer -= dt;
      clock -= dt;
      fuel -= dt * (boost > 0 ? 1.58 : 3.65);
      if (clock <= 5 && clock + dt > 5) say(T.crFive, 4);
      if (clock <= 0 || fuel <= 0) {
        fail(clock <= 0 ? T.crTime : T.crEmpty);
        return;
      }
      if (fall > 0) {
        if ((fall -= dt) <= 0) startAgain();
        else raceAI(dt);
        return;
      }
      spin -= dt;
      boost -= dt;
      inv -= dt;
      ram -= dt;
      air -= dt;
      wet -= dt;
      skid -= dt;
      brakes -= dt;
      tow -= dt;
      passing -= dt;
      const data = opt(),
        onEdge = x < 110 || x > 610;
      let top = (219 + rank * 5) * data.speed + (garage.parts & 1 ? 10 : 0);
      if (final) top += 31;
      if (onEdge) top *= 0.74;
      if (boost > 0) top *= 1.28;
      if (spin > 0) top *= 0.46;
      if (brakes > 0) top *= 0.9;
      speed += clamp(
        top - speed,
        -dt * 318,
        dt * (garage.model === 2 ? 112 : 195),
      );
      const grip =
        (weather === 4 ? 0.78 : weather === 6 ? 0.69 : 1) *
        (garage.parts & 2 ? 1.14 : 1);
      drift =
        clamp((curve(scroll) - curve(scroll + 95)) * 0.65, -36, 36) *
        (speed / 242);
      const previous = x;
      const dx =
        aim - x + drift - pull + (brakes > 0 ? Math.sin(scroll / 44) * 22 : 0);
      const steer =
        data.steer *
        grip *
        (spin > 0 ? 0.27 : wet > 0 ? 0.015 : 1) *
        (air > 0 ? 0.53 : 1);
      x = clamp(x + clamp(dx, -steer * dt, steer * dt), 51, 669);
      bank +=
        (clamp((x - previous) / Math.max(1, dt * 1850), -0.28, 0.28) - bank) *
        Math.min(1, dt * 12);
      const from = local();
      meters += dt * speed;
      scroll += speed * dt;
      const p = local();
      world(dt, from, p);
      if (ended || fall > 0) return;
      const inWake = driveTraffic(dt);
      draft(raceAI(dt) || inWake, dt);
      patrolStep(dt);
      record();
      if (ctx.over || ended) return;
      if (p >= (final ? runout : leg)) {
        if (final) finish();
        else pickup();
      }
    }
    function steer(px: number) {
      aim = clamp(px - bend(py) * 0.52, 65, 655);
    }
    function down(px: number, yy: number) {
      if (garageOpen) {
        shop(px, yy);
        return;
      }
      if (countdown > 0 && yy >= 832) {
        garageOpen = true;
        return;
      }
      if (yy >= 860 && px > 200 && px < 520 && nitro >= 1) {
        charge();
        return;
      }
      steer(px);
    }
    function guide() {
      if (garageOpen) return { x: 360, y: 900 };
      const p = local();
      let targetX = 360;
      if (countdown > 0) return { x: 360, y: 715 };
      if (nitro >= 1 && p < 200 && !bridge) return { x: 360, y: 907 };
      if (final) {
        targetX = 360;
        if (nitro >= 1 && p < 240) return { x: 360, y: 907 };
      } else if (split % 2 && p >= (bridge ? 755 : 703) && p < 842)
        targetX = lane(bestGate);
      else if (p >= (bridge && launched ? 760 : 817))
        targetX = lane(rd.options.indexOf(rd.target));
      else if (bridge) targetX = lane(rampLane);
      else if (section === 1 || section === 5) targetX = 566;
      else {
        let closest = Infinity;
        for (let j = 0; j < slots; j++) {
          const o = traffic[j];
          if (o.passed || o.cleared || o.dy > closest) continue;
          closest = o.dy;
          targetX =
            o.kind === 5
              ? o.x === 154
                ? 566
                : 154
              : o.kind === 2
                ? o.to === 360
                  ? o.start < 360
                    ? 566
                    : 154
                  : o.to === 566
                    ? 154
                    : 566
                : o.x < 360
                  ? 566
                  : 154;
        }
        if (section === 3 && p > 550)
          targetX = traffic[0].x === 154 ? 566 : 154;
      }
      return { x: clamp(targetX + bend(py) * 0.52 + pull, 68, 652), y: 736 };
    }

    const font = { size: 20, color: "#fff", stroke: "#07152e", sw: 4 };
    let g: G;
    function label(
      s: string,
      xx: number,
      yy: number,
      size = 20,
      color = "#fff",
    ) {
      font.size = size;
      font.color = color;
      txt(g, s, xx, yy, font);
    }
    function panel(
      px: number,
      y: number,
      w: number,
      h: number,
      fill = "#0a1935e8",
    ) {
      slab(g, px - w * 0.5, y - h * 0.5, w, h, fill, 14);
    }
    function sign(
      s: string,
      px: number,
      y: number,
      wide = 170,
      color = "#126557",
    ) {
      panel(px, y, wide, 46, color);
      line(
        g,
        px - wide / 2 + 9,
        y - 18,
        px + wide / 2 - 9,
        y - 18,
        "#b6fadb",
        2,
      );
      label(s, px, y + 2, 21, "#fff9d7");
    }
    function showroom() {
      panel(360, 598, 692, 755, "#0b1937fc");
      label(
        "GARAJE     ·     ★ " + garage.wins + "      $" + garage.credit,
        360,
        791,
        25,
        "#ffd47a",
      );
      for (let i = 0; i < 4; i++) {
        const xx = 190 + (i % 2) * 340,
          y = 391 + Math.floor(i / 2) * 151,
          a = cars[i];
        panel(xx, y, 322, 138, i === garage.model ? "#166858" : "#223657");
        vehicle(g, xx - 93, y, i, a.paint, 0.19);
        label(a.name, xx + 52, y - 41, i === 3 ? 18 : 23);
        label(
          garage.wins >= a.wins ? a.style : "★ " + a.wins,
          xx + 50,
          y - 7,
          19,
          "#ffdd79",
        );
        label(Math.round(a.speed * 219) + " km/h", xx + 52, y + 24, 17);
        for (let j = 0; j < 5; j++)
          slab(
            g,
            xx - 21 + j * 27,
            y + 43,
            22,
            5,
            j < a.steer / 185 ? "#6eeddc" : "#12213c",
            2,
          );
      }
      for (let i = 0; i < 3; i++) {
        const xx = 134 + i * 226;
        panel(xx, 700, 209, 129, "#29416a");
        can(g, xx, 679, i, time);
        label(
          parts[i] +
            "  " +
            (garage.parts & (1 << i) ? "✓" : "$" + (i + 1) * 10),
          xx,
          739,
          21,
          "#fff1a2",
        );
      }
      label(
        garageTime > 0 ? garageNote : "★  Win races to unlock vehicles",
        360,
        840,
        22,
        "#9bffed",
      );
      panel(360, 912, 488, 85, "#017b74");
      label("SALIR A PISTA  ›", 360, 912, 30);
    }
    const tile = { fill: "#fffdf5", fill2: "#dceefa", r: 31, shadow: 4 },
      hintTile = { ...tile, glow: "#ffdf78" };
    function roadArt() {
      g.fillStyle = theme[2];
      g.fillRect(0, 0, 720, 1000);
      horizon(g, ctx);
      g.fillStyle = theme[2];
      g.fillRect(0, 182, 720, 818);
      for (let i = -1; i < 7; i++) {
        const y = (scroll % 181) + 181 * i;
        scenery(g, bend(y) + 30, y, weather, 1);
        scenery(g, bend(y) + 690, y - 78, weather, -1);
      }
      const asphalt =
        weather === 4
          ? "#314961"
          : weather === 6
            ? "#537493"
            : weather === 3
              ? "#17213a"
              : "#293749";
      for (let y = 185; y < 1010; y += 9) {
        const b = bend(y),
          stripe = (scroll - y + 1100) % 110;
        g.fillStyle = theme[3];
        g.fillRect(b + 45, y, 630, 10);
        g.fillStyle = asphalt;
        g.fillRect(b + 63, y, 594, 10);
        g.fillStyle = stripe < 55 ? "#ec784c" : "#fff1d5";
        g.fillRect(b + 48, y, 14, 10);
        g.fillRect(b + 658, y, 14, 10);
        g.fillStyle = "#ffffff36";
        g.fillRect(b + 70, y, 5, 10);
        g.fillRect(b + 645, y, 5, 10);
        if (stripe < 59) {
          g.fillStyle = "#ffe8bdbd";
          g.fillRect(b + 252, y, 7, 10);
          g.fillRect(b + 458, y, 7, 10);
        }
        if (weather === 4 || weather === 6) {
          g.fillStyle = "#9ce8fd19";
          g.fillRect(b + 85 + Math.sin((scroll - y) * 0.018) * 12, y, 135, 10);
          g.fillRect(b + 380 + Math.sin((scroll - y) * 0.014) * 16, y, 177, 10);
        }
      }
    }
    function courseArt(p: number) {
      const base = py + p;
      if (!final && (section === 1 || section === 5)) {
        const y = base - 409;
        if (y > -80 && y < 1210) {
          for (let j = 0; j < 9; j++) {
            const y1 = y - 38 * j,
              xx = roadX(261 + Math.sin(j * 0.3927) * 51, y1);
            slab(g, xx - 5, y1, 17, 33, j % 2 ? "#ff8045" : "#fff3d7", 4);
            line(g, xx - 212, y1, xx - 212, y1 + 32, "#ffb85f", 6);
          }
          sign("← " + T.crCut, roadX(160, y), y, 174, "#a84423");
          sign(T.crSafe + " →", roadX(538, y), y, 188);
        }
      }
      if (!final && section === 3 && p < 800) {
        const y = base - 693;
        oval(g, roadX(360, y), y, 71, 43, "#070a18");
        oval(g, roadX(346, y), y - 9, 46, 11, "#2f405a");
        label(T.crOil, roadX(360, y), y, 18);
      }
      if ((upcoming === 4 || upcoming === 6) && p < 492) {
        const y = base - 323;
        oval(g, roadX(lane(split % 3), y), y, 104, 38, "#87d2f888");
      }
      if (bridge) {
        const start = final ? 1340 : 578,
          y = base - start,
          xx = roadX(lane(rampLane), y);
        if (y > 110 && y < 1270) {
          span(
            g,
            bend(y - 106) + (final ? 360 : lane(rampLane)),
            y - 106,
            final ? 600 : 205,
          );
          slab(g, xx - 92, y - 23, 184, 79, "#ff9527", 9);
          for (let j = 0; j < 3; j++) {
            line(g, xx - 79, y + j * 19, xx, y - 17 + j * 19, "#fff2a2", 7);
            line(g, xx + 79, y + j * 19, xx, y - 17 + j * 19, "#fff2a2", 7);
          }
          sign(T.crJump, xx, y + 79, 146, "#a54b22");
        }
      }
      if (!final && !gearTaken) {
        const y = base - 699;
        if (y > 130 && y < 1005)
          for (let j = 0; j < 2; j++) {
            const k = j ? (split % 2 ? 0 : 1) : split % 2 ? 2 : 0,
              xx = roadX(j ? 613 : 107, y);
            can(g, xx, y, k, time);
            label(
              k === 0 ? T.crGas : k === 1 ? T.crWater : T.crRepair,
              xx,
              y + 45,
              18,
            );
          }
      }
      if (!final && split % 2 === 1) {
        const y = base - 838,
          xx = roadX(lane(bestGate), y);
        arch(g, bend(y) + 360, y, 583, false);
        label("META  +8 s", roadX(360, y), y - 33, 20, "#a1fff1");
        panel(xx, y - 10, 145, 43, "#a55113");
        label("+10 s", xx, y - 10, 22, "#ffe396");
      }
      if (final) {
        const y = base - 584;
        for (let i = -1; i <= 1; i += 2) {
          g.save();
          g.translate(roadX(i > 0 ? 585 : 135, y), y);
          g.rotate(i * clamp((480 - p) / 210, 0, 1) * 1.36);
          slab(g, -65, -23, 130, 46, "#ff7045", 8);
          for (let k = 0; k < 4; k++)
            line(g, k * 30 - 59, 19, k * 30 - 35, -19, "#ffe794", 9);
          g.restore();
        }
        arch(g, bend(base - runout) + 360, base - runout, 596, true);
        label(
          T.crEnd,
          roadX(360, base - runout),
          base - runout - 39,
          34,
          "#ffda62",
        );
      }
    }
    function paintTraffic() {
      const light = weather === 3 || weather === 5;
      if (ghostX && ghostY > 200 && ghostY < 990) {
        g.save();
        g.globalAlpha = 0.31;
        vehicle(g, roadX(ghostX, ghostY), ghostY, 3, "#b3ecff");
        g.restore();
      }
      for (const r of rivals) {
        const y = py + meters - r.d;
        if (y < 173 || y > 1030) continue;
        const px = roadX(r.x, y);
        vehicle(g, px, y, 3, r.color, 0, 0, 0, time, 0, light);
        label(r.name, px, y - 83, 19, r.block > 0 ? "#ffbd65" : "#fff6d3");
        if (r.draft > 0.45)
          for (let j = -1; j <= 1; j += 2)
            line(g, px + j * 24, y + 70, px + j * 46, y + 122, "#aef3ff", 5);
      }
      for (let i = 0; i < slots; i++) {
        const o = traffic[i],
          y = py - o.dy;
        if (o.cleared || y < 140 || y > 1100) continue;
        const px = roadX(o.x, y);
        const kind = o.kind === 5 ? 4 : o.kind === 4 ? 5 : o.kind === 1 ? 2 : 0;
        const paint =
          o.kind === 3
            ? "#fa4b47"
            : o.kind === 4
              ? "#ffca45"
              : o.kind === 2
                ? "#41c4ce"
                : "#879bb5";
        if (o.kind === 5) {
          vehicle(g, px + 206, y, kind, paint);
          slab(g, px + 20, y - 38, 165, 109, "#71859d", 9);
          for (let j = 0; j < 9; j++)
            line(
              g,
              px + 38 + j * 16,
              y - 29,
              px + 38 + j * 16,
              y + 59,
              "#9fbacf",
              6,
            );
        }
        vehicle(
          g,
          px,
          y,
          kind,
          paint,
          o.kind === 3 ? Math.PI : 0,
          o.signal,
          o.doors,
          time,
          0,
          light,
        );
        if (o.signal) {
          const dir = o.signal,
            span = Math.abs(o.to - o.x);
          for (let j = 0; j < 4; j++) {
            const off = 56 + 32 * j;
            if (off > span) break;
            const tip = px + dir * off,
              color =
                Math.floor(mergeTime * 8) % 4 === j ? "#fffbd9" : "#ffb42c";
            line(g, tip - dir * 12, y - 14, tip, y, "#472004", 13);
            line(g, tip - dir * 12, y + 14, tip, y, "#472004", 13);
            line(g, tip - dir * 12, y - 14, tip, y, color, 7);
            line(g, tip - dir * 12, y + 14, tip, y, color, 7);
          }
          if (y > 450) {
            const cx = clamp(px, 96, 624),
              cy = y - 84;
            panel(cx, cy, 168, 39, "#311f0cf0");
            label(
              dir < 0 ? "← " + T.crLeft : T.crRight + " →",
              cx,
              cy,
              25,
              "#ffe564",
            );
          }
        }
        if (o.kind === 3) label("↓", px, y - 87, 36, "#ffad79");
        if (o.kind === 4 && o.doors > 0) label(T.crBus, px, y - 106, 19);
      }
      if (patrol > 0) {
        const xx = roadX(policeX, 935);
        vehicle(g, xx, 935, 6, "#e5eaf4", 0, 0, 0, time);
        label(T.crStop + "  " + wanted, xx, 847, 21, "#fff0a1");
      }
    }
    function effects() {
      if (weather === 4) {
        for (let i = 0; i < 65; i++) {
          const xx = (i * 71) % 720,
            y = (time * 544 + i * 117) % 1000;
          line(g, xx, y, xx - 5, y + 26, "#ade1ff57", 2);
        }
      }
      if (weather === 5 || weather === 3) {
        const dark = weather === 3;
        for (let i = 0; i < 8; i++) {
          g.fillStyle = dark
            ? "#080e24a1"
            : "#daecf4" + (77 - i * 7).toString(16);
          g.fillRect(0, 214 + i * 66, 720, 67);
        }
        const xx = roadX(x, py);
        g.fillStyle = "#fff3ad40";
        g.beginPath();
        g.moveTo(xx - 37, py - 42);
        g.lineTo(xx - 162, 348);
        g.lineTo(xx + 162, 348);
        g.lineTo(xx + 37, py - 42);
        g.fill();
      }
      if (weather === 7) {
        const xx = turn ? 596 : 124;
        for (let i = 1; i <= 7; i++)
          oval(g, xx, 332, 35 + i * 25, 59 + i * 38, "#ffce7134");
      }
      if (splash > 0)
        for (let j = 0; j < 11; j++)
          oval(
            g,
            x + Math.sin(j * 8) * 208 * (1 - splash),
            py - 240 * (1 - splash) * Math.abs(Math.cos(j)),
            8,
            16,
            "#88d9ffaa",
          );
      if (flood > 0) {
        const h = 991 - 210 * flood;
        slab(g, 0, h, 720, 1000 - h, "#1598dad0", 0);
        for (let i = 0; i < 19; i++)
          oval(g, i * 42, h + Math.sin(time * 6 + i) * 8, 31, 13, "#90e5ff");
      }
    }
    function driver() {
      const xx = roadX(x, py),
        rise = air > 0 ? Math.sin((Math.PI * air) / flight) : 0;
      oval(g, xx, py + 4, 52, 73, "#07122994");
      if (slip > 0 || boost > 0)
        for (let i = -1; i <= 1; i += 2) {
          line(
            g,
            xx + i * 30,
            py + 43,
            xx + i * 64,
            py + 116 + slip * 77,
            "#81e7ff95",
            5,
          );
          if (boost > 0) {
            oval(
              g,
              xx + i * 21,
              py + 85,
              13,
              30 + Math.sin(time * 36) * 8,
              "#25beff",
            );
            oval(g, xx + i * 21, py + 79, 6, 21, "#fffbc0");
          }
        }
      if (skid > 0 || spin > 0)
        for (let i = -1; i <= 1; i += 2)
          line(
            g,
            xx + i * 31,
            py + 40,
            xx + i * 34 - bank * 202,
            py + 200,
            "#04082280",
            12,
          );
      g.save();
      g.translate(xx, py - rise * 55);
      const scale = fall > 0 ? Math.max(0.08, fall) : 1 + 0.19 * rise;
      g.scale(scale, scale);
      vehicle(
        g,
        0,
        0,
        garage.model,
        opt().paint,
        bank + (spin > 0 ? spin * 9 : 0) + (fall > 0 ? fall * 5 : 0),
        0,
        0,
        time,
        damage,
        weather === 3 || weather === 5,
      );
      g.restore();
      if (inv > 0) ring(g, xx, py - rise * 55, 76, "#68f9fb", Math.min(1, inv));
      if (boostFlash > 0)
        ring(
          g,
          xx,
          py,
          76 + (0.58 - boostFlash) * 149,
          "#fff6a2",
          boostFlash / 0.58,
        );
    }
    function hud() {
      panel(360, 216, 666, 56);
      label(
        theme[0] +
          "   ·   " +
          position[place] +
          "   ·   " +
          Math.max(0, Math.ceil(clock)) +
          " s   ·   " +
          Math.round(speed) +
          " km/h",
        360,
        216,
        21,
        placeTime > 0 ? "#ffe179" : "#fff",
      );
      panel(360, 268, 604, 38);
      label(
        (forecast[weather] || theme[1]) +
          "   " +
          T.crGas +
          " " +
          Math.ceil(fuel) +
          "    daño " +
          damage +
          "/3    " +
          T.crDraft +
          " " +
          Math.round(slip * 100) +
          "%",
        360,
        268,
        19,
      );
      const merging = traffic[mergeIndex];
      const approach =
        merging &&
        !merging.cleared &&
        !merging.passed &&
        py - merging.dy <= 450;
      if (approach && merging.signal) {
        panel(315, 315, 222, 42, "#311f0cf0");
        label(
          merging.dir < 0 ? "← " + T.crLeft : T.crRight + " →",
          315,
          315,
          25,
          "#ffe564",
        );
      } else if (
        voiceTime > 0 &&
        roadVoice &&
        !(
          merging?.signal &&
          (roadVoice === T.crLeft || roadVoice === T.crRight)
        )
      ) {
        const radioX = merging && !final && local() < 372 ? 229 : 360;
        panel(radioX, 317, 405, 41);
        label(roadVoice, radioX, 317, 21, "#ffdb84");
      }
      if (countdown <= 0 && !final && local() < 372) {
        const side = turn ? 1 : -1;
        sign(
          (turn ? "↗ " : "↖ ") + "Curva " + (sharp ? "fuerte" : "suave"),
          merging ? 564 : 360 + side * 152,
          merging ? 315 : 387,
          sharp ? 216 : 186,
          sharp ? "#a55027" : "#126557",
        );
      }
      if (best && split > 0 && !final && !(merging && local() < 372))
        label(
          "Δ " + (splitDelta > 0 ? "+" : "") + splitDelta.toFixed(1) + " s",
          115,
          306,
          18,
          "#98fbff",
        );
      if (final)
        label(
          position[place] + "   " + (warningN === 6 ? "↓" : warningN),
          360,
          374,
          34,
          "#ffdf81",
        );
      panel(360, 928, 654, 109);
      if (countdown > 0) {
        label("GARAJE  ›    " + opt().name, 360, 918, 26, "#ffe069");
        label("Tap to change vehicle", 360, 950, 18);
        panel(360, 526, 285, 144);
        label(theme[0], 360, 492, 26);
        label("" + Math.ceil(countdown), 360, 552, 58, "#ffdc6b");
      } else {
        slab(g, 202, 889, 316, 36, "#102f54", 10);
        if (nitro > 0.01) slab(g, 202, 889, 316 * nitro, 36, "#00acbb", 10);
        label(
          service > 0 ? T.crRepair + " ✓" : nitro >= 1 ? T.crBoost : "NITRO",
          360,
          906,
          21,
        );
        label(
          checkpointTimer > 0
            ? "+" + bestBonus + " s"
            : split + 1 + "/" + (ctx.goal + 1),
          110,
          907,
          20,
          checkpointTimer > 0 ? "#fff178" : "#fff",
        );
        label(
          best ? best.time.toFixed(1) + " s" : "★ " + garage.wins,
          603,
          907,
          19,
        );
        line(g, 77, 951, 639, 951, "#425577", 7);
        for (const r of rivals)
          oval(g, 77 + 562 * clamp(r.d / finishAt, 0, 1), 948, 8, 8, r.color);
        oval(
          g,
          77 + 562 * clamp(meters / finishAt, 0, 1),
          954,
          11,
          11,
          "#ffdc58",
        );
      }
      if (ended) {
        panel(360, 526, 548, 209);
        label(
          photo ? T.crPhoto : won ? T.crEnd : "×",
          360,
          467,
          34,
          won ? "#ffda63" : "#ff8b73",
        );
        label(
          (clock <= 0 ? "Tiempo" : fuel <= 0 ? "Sin gasolina" : reason) +
            "   ·   " +
            time.toFixed(2) +
            " s",
          360,
          528,
          32,
        );
        label(
          won ? "★ " + garage.wins + "    $" + garage.credit : position[place],
          360,
          584,
          23,
          "#92e9fc",
        );
      }
    }
    return {
      update: step,
      destroy() {
        low?.stop();
        high?.stop();
        low?.disconnect();
        high?.disconnect();
        gain?.disconnect();
      },
      draw(surface) {
        g = surface;
        if (garageOpen) {
          roadArt();
          showroom();
          return;
        }
        g.save();
        if (crash > 0)
          g.translate(
            Math.sin(time * 71) * crash * 9,
            Math.cos(time * 67) * crash * 8,
          );
        roadArt();
        if (countdown <= 0) {
          courseArt(local());
          paintTraffic();
          effects();
          const y = py + local() - leg;
          if (wordLive && !final && y > 262 && !ended) {
            for (let i = 0; i < rd.options.length; i++) {
              const xx = roadX(lane(i), y),
                w = rd.options[i];
              // Pickup tanks share a silhouette with the roadside fuel cans.
              oval(g, xx + 5, y + 38, 74, 27, "#02071780");
              slab(g, xx - 51, y - 69, 79, 31, "#35b8a5", 9);
              slab(g, xx - 41, y - 61, 57, 24, "#0b3043", 8);
              slab(g, xx + 32, y - 65, 25, 20, "#ffcd62", 4);
              slab(g, xx - 74, y - 49, 148, 106, "#137c82", 25);
              line(g, xx - 51, y + 48, xx + 51, y + 48, "#6bf6e9", 4);
              card(
                g,
                xx - 65,
                y - 41,
                130,
                83,
                ctx.hintOn && w.id === rd.target.id ? hintTile : tile,
              );
              ctx.item(g, w, rd.mode, xx, y, 56);
            }
          }
        }
        driver();
        g.restore();
        hud();
      },
      down(p) {
        down(p.x, p.y);
      },
      move(p) {
        if (ctx.ptr.down && !garageOpen) steer(p.x);
      },
      dir(d) {
        if (garageOpen) {
          if (d === "down") shop(360, 910);
          return;
        }
        if (d === "left" || d === "right")
          aim = lane(
            clamp(
              Math.round((aim - 154) / 206) + (d === "left" ? -1 : 1),
              0,
              2,
            ),
          );
        if (d === "up") charge();
        if (d === "down" && countdown > 0) garageOpen = true;
      },
      act() {
        if (garageOpen) shop(360, 900);
        else charge();
      },
      hint() {
        if (wordLive && !final) ctx.say(rd.target.es);
        else ctx.say(T.crJump);
      },
      dbg: () => ({
        gapText: final
          ? position[place]
          : Math.max(0, ctx.goal - split) + " sectors left",
        x,
        aim,
        split,
        progress: ctx.progress,
        meters,
        p: local(),
        goal: ctx.goal,
        bestGate,
        checkpointTimer,
        bestBonus,
        finishAt,
        clock,
        time,
        weather,
        upcoming,
        section,
        turn,
        sharp,
        route,
        shortcut,
        bridge,
        rampLane,
        air,
        flyStart,
        crest,
        fall,
        launched,
        landed,
        checkpoint,
        final,
        flood,
        streak,
        nitro,
        focus,
        slip,
        slings,
        slipstream: tow,
        boost,
        inv,
        spin,
        place,
        photo,
        photoGap,
        garageOpen,
        garage: { ...garage },
        speed,
        damage,
        pull,
        brakes,
        fuel,
        policeX,
        wanted,
        patrol,
        escapes,
        won,
        ended,
        reason,
        ghostX,
        ghostY,
        best: best?.time,
        splitDelta,
        roadVoice,
        cleanPasses,
        countdown,
        rivals: rivals.map((r) => ({ ...r })),
        traffic: traffic.slice(0, slots).map((o) => ({ ...o })),
        target: wordLive ? rd?.target.es : undefined,
        words: rd?.options.map((w) => w.es),
      }),
      solve: guide,
    };
  },
});
