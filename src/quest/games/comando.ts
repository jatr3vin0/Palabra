import { horizon } from "./horizons";
import { stageIndex, mission, onSurge, tier } from "./review";
import { runner, oval, line, slab, ring } from "./field";
import { backdrop, card, clamp, txt } from "../draw";
import type { GameCtx, GameDef, Round, Session } from "../engine";
import type { Word } from "../words";
import { T } from "../spoken";
import { evacuation } from "./evacuation";
import { onInterrupt } from "./interrupt";
import { commandoRoutes, drawFront } from "./commandoRoutes";
import type { Pt } from "../engine";
const hud = { size: 22, color: "#fff", stroke: "#071b32", sw: 5 };

const gold = { ...hud, size: 26, color: "#ffe387" };
const sign = { ...hud, size: 20, color: "#86ffdc" };
const guns = [
  "pistola",
  "ametralladora",
  "escopeta",
  "lanzacohetes",
  "lanzallamas",
];
const loads = [0, 20, 10, 6, 12],
  calls = ["", T.cmMG, T.cmShot, T.cmRocket, T.cmFlame];
const bombs = [T.cmNormal, T.cmGlue, T.cmSmoke, T.cmBait];
const foods = [T.avBread, T.cmCheese, T.cmCake];
const vehicles = ["", "tanque", "helicóptero", "submarino"];
const parts = [T.cmLeg, T.cmGun, T.cmHeart];
const ranks = [T.cmGood, T.cmBetter, T.cmGreat, T.templePerfect];
const stages = [
  "selva",
  T.cmBridge,
  T.cmRiver,
  T.cmClimb,
  T.cmTrain,
  "fortaleza",
];
const foeCalls = [
  T.cmGrenade,
  T.jetDown,
  T.wardWarn,
  T.duelFire,
  T.cmMissile,
  T.templeHurry,
];
const hazards = [T.cmGas, T.cmBlast, T.cmIce, T.cmBreak];
const badges = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];
const rankLabels = ["Rescates", "Destrucción", "Precisión", "Tiempo"];
const zoneTips = [
  "↑ rescate · ↓ tesoro",
  "→  ·  ¡corre!",
  "Balsa  ·  ↑",
  "↑ pared · ↓ soltar",
  "↓ túnel · ↑ salto",
  "↑ ascensor",
];
const tint = ["#ffe884", "#88fdff", "#ffae3a", "#f371ff", "#ff6524"];
const scoutColor = "#ffba63";
const rearThreat = 1,
  airThreat = 2,
  patrolThreat = 4;
const grateShot = 5;
type ScoutThreat = "" | "patrol" | "air" | "rear" | "below";
type Robot = {
  w: Word;
  x: number;
  y: number;
  vx: number;
  fly: boolean;
  dead: number;
  delay: number;
};
type Shot = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  ttl: number;
  lock?: Robot;
  kind: number;
  age: number;
  target: number;
  arc: number;
};
const emptyShot = (): Shot => ({
  x: 0,
  y: 0,
  vx: 0,
  vy: 0,
  ttl: 0,
  age: 0,
  kind: 0,
  target: 0,
  arc: 0,
});
export const comando: GameDef = mission({
  id: "comando",
  mechanic: "run-and-gun",
  name: { es: "Comando Palabra", en: "Word Commando" },
  icon: "🚀",
  howto: {
    es: "Dispara al robot correcto. Rescata viajeros y destruye torres y núcleo.",
    en: "Shoot the named robot. Rescue travelers and destroy the towers and core.",
  },
  goal: 7,
  theme: "desert",
  dpad: true,
  make(ctx: GameCtx) {
    ctx.manualEnd = true;
    const course = stageIndex(ctx),
      rank = tier(ctx),
      escape = evacuation(ctx, course);
    const layout = commandoRoutes[course], zones = layout.checkpoints;
    const [fallStart, fallLength, fallWidth] = layout.fall;
    const [ferryStart, ferrySpan, ferryWidth, boarding] = layout.ferry;
    const [railLength, railHit, railPattern] = layout.rail;
    const [dropSide, dropPrize] = layout.cache;
    const finishLine = zones[5] + 60;
    const armoryX = dropSide < 0 ? 103 : 617;
    const armoryY = 458;
    const railLow = () => railPattern[roof % railPattern.length] === "1";
    const railTime = () => (distance - zones[4]) % railLength;
    let armory = 0, claimed = false, armoryFlash = 0;
    const P = { x: 166, y: 886, vy: 0, inv: 0, face: 1 };
    const reticle = { x: 0, y: 0 };
    let zone = 0,
      distance = 0,
      checkpoint = 0,
      elapsed = 0,
      scroll = 0,
      ground = 886,
      bot = false,
      fallen = 0,
      climb = 0,
      hang = false,
      roof = 0,
      duck = 0,
      slash = 0,
      chain = 0,
      food = 0,
      points = 0;
    let rescues = 0,
      ally = 0,
      escort = 0,
      guard = 0,
      collect = 0,
      rescueDrop = false,
      armor = 0,
      vehicle = 0,
      hull = 0,
      eject = 0,
      repair = -1,
      lootX = 505,
      stops = 0,
      raid = 0,
      route = 0,
      bonus = 0;
    let scout: ScoutThreat = "",
      scoutX = 0,
      scoutY = 0,
      scoutCall = "",
      spotted = 0,
      reported = 0;
    let ambushFloor = -1,
      grateRescue = false;
    const threats = [0, 0, 0];
    let ammo = 0,
      gun = 0,
      cool = 0,
      shots = 0,
      hit = 0,
      used = 0,
      precision = 0,
      grenades = 3,
      chosen = 0,
      unlocked = 1,
      bomb = -1,
      grenX = 0,
      grenY = 0,
      throwTime = 0,
      fuse = 0,
      smoke = 0,
      bait = 0;
    let targetX = 0,
      targetY = 0,
      hold = false,
      strafe = false,
      lock = 0,
      recoil = 0,
      boost = false,
      quiet = true,
      stealth = false;
    let sentry = 975,
      drone = course % 6,
      windup = 0,
      bolt = -100,
      boltY = 0,
      sniperY = 0,
      boltSpeed = 0,
      mortar = -1,
      aimX = 0,
      cover = drone === 0 ? 2 : 0,
      kills = 0,
      courier = 0,
      key = false;
    let rack = 0,
      rackX = -1,
      ration = -1,
      dropY = 0,
      warningGate = 0,
      bird = -1,
      birdY = 420,
      airRaid = 0,
      salvo = 0,
      guided: Robot | undefined;
    let prop = 650,
      scenery = course % 4,
      broken = 0,
      ramp = 0,
      flood = 0,
      fire = 0,
      forced = 0,
      crumble = 0,
      raft = 200,
      cache = 0,
      under = 0,
      ambush = 0;
    let boss = 0,
      lift = 0,
      warning = 0,
      laser = 0,
      attack = 0,
      shake = 0,
      step = 0,
      fin = 0,
      rankText = "",
      lastCall = "",
      caption = 0,
      quietVoice = 0,
      voice = "",
      voiceTime = 0;
    let fast = "",
      timeBest = Infinity,
      alarmTime = 0,
      alarm = "",
      callTime = 0,
      wordTime = 0,
      lastReaction = 0;
    const modules = [2 + rank, 3 + rank, 4 + rank],
      grade = [0, 0, 0, 0];
    const bullets = Array.from({ length: 28 }, emptyShot);
    let rd: Round,
      rb: Robot[] = [],
      wait = 0;
    function announce(text: string, important = false) {
      lastCall = text;
      caption = 1.35;
      if (important || quietVoice <= 0) {
        ctx.say(text);
        quietVoice = 1;
        voice = "";
      } else {
        voice = text;
        voiceTime = quietVoice + 0.02;
      }
    }
    function warn(text: string, spoken = true) {
      alarm = text;
      alarmTime = elapsed;
      callTime = 1.9;
      if (spoken) announce(text, true);
      ctx.sfx("tick");
    }
    function react(text: string) {
      if (!alarm || alarm !== text || callTime <= 0) return;
      lastReaction = elapsed - alarmTime;
      if (lastReaction > 0.08 && lastReaction < timeBest) {
        timeBest = lastReaction;
        fast = text;
      }
      alarm = "";
    }
    function escortX() {
      return Math.min(
        ctx.W - 70,
        P.x + 107 + (5.4 - escort) * (ally === 3 ? 4 : 73),
      );
    }
    function ambushX() {
      return ambushFloor >= 0
        ? ambushFloor
        : 56 - 172 * clamp((ambush - 1.8) / 1.2, 0, 1);
    }
    function ambushY() {
      return ambushFloor >= 0
        ? 1107 - 259 * clamp((3 - ambush) / 0.85, 0, 1)
        : 774;
    }
    function beginAmbush(below: boolean) {
      ambush = 3;
      // Keep the hatch between the two touch controls even on a narrow phone.
      ambushFloor = below ? clamp(P.x + 22, 260, 460) : -1;
      spotted &= ~rearThreat;
      reported &= ~rearThreat;
      threats[0]++;
      warn(below ? T.jetDown : T.cmBehind, escort <= 0);
    }
    function scoutThreat() {
      // Once spotted off-screen, track the same source until its attack,
      // interception or exit. A fleeing courier does not threaten the player.
      const scouting = escort > 0 && !boss && !fin;
      if (scouting) {
        if (ambush > 0 && (ambushX() < 0 || ambushY() > ctx.H))
          spotted |= rearThreat;
        if (airRaid > 0 && birdY < 0) spotted |= airThreat;
        if (drone !== 5 && sentry > ctx.W && sentry < ctx.W + 210)
          spotted |= patrolThreat;
      }
      const mark = !scouting
        ? 0
        : ambush > 0 && spotted & rearThreat
          ? rearThreat
          : airRaid > 0.45 && spotted & airThreat
            ? airThreat
            : sentry > 575 && spotted & patrolThreat
              ? patrolThreat
              : 0;
      scout =
        mark === rearThreat
          ? ambushFloor >= 0 ? "below" : "rear"
          : mark === airThreat
            ? "air"
            : mark === patrolThreat
              ? "patrol"
              : "";
      if (!scout) return;
      scoutX = mark === rearThreat ? ambushX() : mark === airThreat ? bird : sentry;
      scoutY = mark === rearThreat ? ambushY() : mark === airThreat ? birdY : 825;
      const dx = scoutX - P.x,
        dy = scoutY - (P.y - 52);
      scoutCall =
        Math.abs(dy) > Math.abs(dx)
          ? dy < 0 ? T.jetUp : T.jetDown
          : dx < 0 ? T.colTiltL : T.colTiltR;
      if (reported & mark) return;
      reported |= mark;
      const slot = mark === rearThreat ? 0 : mark === airThreat ? 1 : 2;
      const incident = threats[slot];
      (
        ctx.say as (
          text: string,
          played: () => void,
          valid: () => boolean,
        ) => void
      )(
        scoutCall,
        () => {},
        () =>
          threats[slot] === incident &&
          !boss &&
          !ctx.over &&
          (mark === rearThreat
            ? ambush > 0
            : mark === airThreat
              ? airRaid > 0.45
              : sentry > 575),
      );
      ctx.sfx("tick");
    }
    function spawn() {
      if (ctx.over || ctx.progress >= ctx.goal || boss) return;
      rd = ctx.round(4);
      wordTime = elapsed;
      voice = "";
      quietVoice = 1.1;
      rb = rd.options.map((w, i) => ({
        w,
        x: 762,
        y: (course + i) % 2 ? 641 : 882,
        vx: -(76 + (i % 3) * 15 + rank * 7),
        fly: (course + i) % 2 === 1,
        delay: i * (1.54 - rank * 0.14),
        dead: 0,
      }));
    }
    spawn();
    onSurge(ctx, () => {
      P.inv = 6;
      cool = 0;
    });
    function blast(x: number, y: number, strong = false) {
      ctx.fx.burst(x, y, "#ff7330", strong ? 64 : 27);
      ctx.fx.burst(x, y, "#ffe78d", strong ? 39 : 13);
      ctx.sfx("pop");
      shake = strong ? 0.32 : 0.11;
    }
    const lockTime = 0.34;
    function cancelLock() {
      lock = 0;
      guided = undefined;
    }
    function board(v: number) {
      cancelLock();
      vehicle = v;
      hull = v === 1 ? 4 : v === 2 ? 2 : 3;
      eject = 0;
      repair = 678;
      hang = false;
      ctx.fx.burst(P.x, P.y - 48, "#6feaff", 38);
      ctx.fx.popup(P.x, 661, vehicles[v], "#a8fcff");
    }
    function abandon() {
      vehicle = hull = eject = 0;
      blast(P.x, P.y, true);
    }
    function damage(front = false) {
      if (ctx.over || P.inv > 0 || smoke > 0 || fallen > 0) return;
      if (vehicle) {
        if (front && vehicle === 1) {
          ctx.fx.burst(P.x + 66, P.y - 57, "#ffb551", 16);
          return;
        }
        if (eject > 0) return;
        hull--;
        P.inv = 0.8;
        blast(P.x, P.y - 28);
        if (!hull) {
          eject = 1.72;
          warn(T.wardJump);
        } else announce(hull === 1 ? T.colDanger : T.cmDamage, true);
        return;
      }
      P.inv = 1.72;
      if (armor) {
        armor--;
        announce(armor ? T.cmDamage : T.cmGone, true);
        ctx.fx.burst(P.x, P.y - 48, "#8cefff", 27);
        return;
      }
      ctx.hurt(P.x, P.y - 43);
      gun = ammo = food = chain = lock = 0;
      guided = undefined;
      fallen = 0.72;
      hold = hang = false;
      P.x = 166;
      P.y = ground;
      P.vy = 0;
      if (!boss) {
        distance = checkpoint;
        crumble = 0;
        forced = 0;
        climb = 0;
        roof = zone === 4 ? -1 : 0;
        under = 0;
      }
      if (!ctx.over) announce(T.jumpAgain);
    }
    function leap() {
      if (fin === 1) {
        escape.action(1);
        return;
      }
      if (fin || fallen > 0) return;
      if (eject > 0) {
        react(T.wardJump);
        abandon();
        P.inv = 2;
        P.vy = -873;
        return;
      }
      if (boss === 2 && !lift) {
        lift = 0.001;
        react(T.bubUp);
        ctx.sfx("jump");
        return;
      }
      if (hang) {
        hang = false;
        climb = 2;
        P.vy = -660;
        return;
      }
      if (vehicle === 2) {
        P.vy = -370;
        return;
      }
      if (P.y >= ground - 3 || (P.vy === 0 && !hang)) {
        P.vy = vehicle === 3 ? -535 : -768;
        ctx.sfx("jump");
        boost = false;
        if (
          alarm === T.cmGrenade ||
          alarm === T.wardJump ||
          alarm === T.cmMissile ||
          alarm === T.duelFire
        )
          react(alarm);
      }
    }
    function crouch() {
      if (fin === 1) {
        escape.action(2);
        return;
      }
      duck = 0.68;
      hang = false;
      react(T.jetDown);
    }
    function equip(k: number) {
      cancelLock();
      gun = k;
      ammo = loads[k];
      announce(calls[k]);
      ctx.fx.popup(P.x, 560, guns[k] + " ×" + ammo, "#fff497");
    }
    function reward(high: boolean) {
      if (lootX < 0) return;
      if (high) {
        rescues++;
        ally = 1 + ((rescues - 1) % 3);
        escort = 5.4;
        guard = 2;
        if (ally === 1) {
          ambush = 0;
          bolt = -130;
          mortar = -1;
        }
        if (ally === 2) collect = 1.12;
        equip(1 + ((course + rescues - 1) % 4));
        armor = 2;
        ration = clamp(lootX + 100, 285, 660);
        dropY = 602;
        unlocked |= 1 << ally;
        chosen = ally;
        points += 600;
        if (
          rescues >= 3 &&
          rescues === stops + 1 &&
          !rescueDrop &&
          eject <= 0
        ) {
          rescueDrop = true;
          board(2);
          ctx.fx.confetti(720);
        }
        ctx.fx.popup(lootX, 496, T.cmNew + " ◈ 2", "#85ffe8");
        if (zone === 4 && !grateRescue && ambush <= 0) {
          grateRescue = true;
          beginAmbush(true);
        }
      } else {
        food++;
        points += food * 150;
        ctx.extraCoins += food;
        announce(foods[Math.min(2, food - 1)]);
        grenades += 2;
        bonus = 1.4;
        P.inv = Math.max(P.inv, 2.6);
      }
      ctx.fx.burst(lootX, high ? 682 : 835, "#ffd64a", 51);
      ctx.sfx("good");
      lootX = 1150;
      stops++;
      route = high ? 1 : 2;
    }
    function grenade() {
      if (!grenades || bomb >= 0 || fin || fallen > 0) return;
      if (stealth && quiet) {
        quiet = false;
        ctx.fx.popup(P.x, 622, "−500", "#ff6353");
      }
      if (grenades === 1) announce(T.cmLast, true);
      bomb = chosen;
      grenades--;
      used++;
      throwTime = 0;
      fuse = bomb === 1 ? 1.2 : 0.76;
      grenX = P.x;
      grenY = P.y - 56;
      ctx.sfx("flip");
    }
    function downFoe(melee = false) {
      if (sentry < -50) return;
      if (drone === 5) {
        react(T.templeHurry);
        key = true;
        courier++;
        ctx.fx.popup(sentry, 735, T.avKey, "#fbea4d");
      }
      if (melee) {
        slash = 0.3;
        announce(T.cmClose);
        points += 400;
        ctx.extraCoins++;
      }
      blast(sentry, 825);
      sentry = -120;
      windup = 0;
      kills++;
      points += 150;
    }
    function destroyProp() {
      if (prop < 0) return;
      blast(prop, 481, true);
      if (scenery === 0 || scenery === 1)
        ctx.fx.burst(prop, 705, "#ff883a", 58);
      broken++;
      points += 300;
      if (scenery === 0) {
        downFoe();
        bolt = -110;
        mortar = -1;
        forced = 4.4;
        crumble = 1;
        fire = 2.3;
      } else if (scenery === 1) {
        ramp = 5;
        ctx.extraCoins += 2;
      } else if (scenery === 2) {
        flood = 3.6;
        if (sentry < 740) downFoe();
        bolt = -150;
      } else {
        cache++;
        if (cache % 2) {
          food++;
          points += food * 200;
          ctx.extraCoins += food;
          announce(foods[Math.min(2, food - 1)]);
        } else beginAmbush(zone === 4);
      }
      prop = -100;
    }
    function partX() {
      return 560 + Math.sin(step * 2.8) * (boss === 1 ? 38 : 12);
    }
    function partY() {
      return boss === 1
        ? 815 + Math.sin(step * 4) * 30
        : boss === 3
          ? 510
          : 640 + Math.sin(step * 3.5) * 44;
    }
    function vulnerability() {
      return boss === 1 || boss === 3 || (boss === 4 && warning > 0.94);
    }
    function strike(amount: number) {
      if (!vulnerability()) return;
      const k = boss === 1 ? 0 : boss - 2;
      modules[k] = Math.max(0, modules[k] - amount);
      blast(partX(), partY(), !modules[k]);
      if (modules[k]) return;
      // An earlier projectile can destroy the module during acquisition.
      // Its pending rocket must not follow the player into the lift.
      cancelLock();
      hold = false;
      points += 900;
      ctx.fx.confetti(720);
      if (k === 2) {
        fin = 1;
        hold = false;
        escape.start();
        ctx.sfx("win");
        return;
      }
      boss = k === 0 ? 2 : 4;
      warning = 2.5;
      laser = 0;
      warn(k === 0 ? T.bubUp : T.cmHeart);
    }
    function explode() {
      const kind = bomb;
      bomb = -1;
      blast(grenX, grenY, true);
      if (kind === 2) {
        smoke = 4;
        return;
      }
      if (kind === 3) {
        bait = 5;
        return;
      }
      if (boss) {
        if (Math.abs(grenX - partX()) < 140) strike(kind === 1 ? 3 : 2);
        return;
      }
      if (Math.abs(sentry - grenX) < 184) downFoe();
      if (Math.abs(prop - grenX) < 159) destroyProp();
      if (Math.abs(lootX - grenX) < 130 && forced <= 0) reward(true);
    }
    function collectArmory() {
      armory = 0;
      claimed = true;
      armoryFlash = 1.85;
      points += 900;
      switch (course) {
        case 0: grenades += 3; break;
        case 1: armor = 2; break;
        case 2: equip(1); break;
        case 3: equip(2); break;
        case 4: ctx.extraCoins += 9; break;
        case 5: equip(3); break;
        case 6: equip(4); break;
        case 7: smoke = 5; armor = Math.max(armor, 1); break;
        case 8: key = true; break;
        case 9:
          if (ctx.lives < ((ctx as Session).maxLives ?? 3)) {
            ctx.lives++;
            (ctx as Session).pushHud?.();
          } else armor = 2;
          break;
      }
      blast(armoryX, armoryY, true);
      ctx.fx.burst(P.x, P.y - 50, layout.light, 43);
      ctx.sfx("win");
    }
    function shoot(to: Pt) {
      if (fin || ctx.over || cool > 0 || fallen > 0 || eject > 0 || boss === 2)
        return;
      const mx = P.x,
        my = P.y - 52;
      let lockOn: Robot | undefined,
        best = Infinity;
      const supply = armory > 0 && Math.hypot(to.x - armoryX, to.y - armoryY) < 44;
      const special =
        !boss &&
        Math.abs(to.x - prop) < 51 &&
        Math.abs(to.y - 481) < 57 &&
        prop > 0;
      const rescue =
        !boss &&
        Math.abs(to.x - lootX) < 45 &&
        Math.abs(to.y - 708) < 48 &&
        lootX > 0 &&
        forced <= 0;
      const lowerShot =
        !boss && ambush > 0 && ambushFloor >= 0 && ambushY() < 980 &&
        Math.hypot(to.x - ambushFloor, to.y - ambushY()) < 45;
      const guardShot =
        !boss && !lowerShot && Math.abs(to.x - sentry) < 42 && Math.abs(to.y - 838) < 48;
      if (!boss && !supply && !lowerShot)
        for (const e of rb) {
          if (
            e.dead ||
            e.delay > 0 ||
            Math.abs(to.x - e.x) > 60 ||
            to.y < e.y - 164 ||
            to.y > e.y + 9
          )
            continue;
          const score =
            Math.abs(to.x - e.x) +
            Math.min(Math.abs(to.y - e.y + 40), Math.abs(to.y - e.y + 118));
          if (score < best) {
            best = score;
            lockOn = e;
          }
        }
      // Placards are painted above scenery and are always selectable.
      if (guided && lock >= lockTime) {
        lockOn = guided;
        guided = undefined;
        if (lockOn.dead || lockOn.delay > 0) {
          lock = 0;
          return;
        }
      }
      if (
        lockOn &&
        (special || rescue || guardShot) &&
        Math.abs(to.y - lockOn.y + 118) > 43
      )
        lockOn = undefined;
      const dx = (lockOn ? lockOn.x : to.x) - mx,
        dy = (lockOn ? lockOn.y - 40 : to.y) - my;
      const length = Math.hypot(dx, dy) || 1;
      P.face = dx >= 0 ? 1 : -1;
      targetX = to.x;
      targetY = to.y;
      if (gun === 3 && lock < lockTime && !vehicle) {
        // Repeated taps update the reticle without resetting an in-flight lock.
        if (!lock) {
          guided = lockOn;
          lock = 0.001;
        }
        return;
      }
      if (stealth && quiet) {
        quiet = false;
        ctx.fx.popup(P.x, 622, "−500", "#ff6353");
        blast(P.x, P.y - 52);
      }
      if (to.x < P.x) react(T.cmBehind);
      if (to.y < 535) react(T.jetUp);
      if (lowerShot) react(T.jetDown);
      const kind = vehicle ? 4 + vehicle : gun;
      let b: Shot | undefined;
      for (const free of bullets)
        if (free.ttl <= 0) {
          b = free;
          break;
        }
      if (!b) return;
      b.x = mx;
      b.y = my;
      b.kind = kind;
      b.age = 0;
      b.target = lockOn ? 0 : supply ? 4 : lowerShot ? grateShot : special ? 1 : rescue ? 2 : guardShot ? 3 : 0;
      b.lock = lockOn;
      b.vx = (dx / length) * 1400;
      b.vy = (dy / length) * 1400;
      b.ttl = 1.14;
      b.arc = kind === 7 ? Math.max(0.18, length / 920) : 0;
      if (b.arc) {
        b.vx = dx / b.arc;
        b.vy = dy / b.arc - 490;
      }
      if (
        kind === 4 &&
        !lockOn &&
        scenery === 0 &&
        Math.abs(prop - P.x) < 300 &&
        dx > 0 &&
        prop > P.x
      )
        destroyProp();
      if (kind === 2) {
        recoil = -P.face * 402;
        if (!boost && dy > 25) {
          P.vy = -792;
          boost = true;
        }
      }
      if (kind === 4 && zone === 1) {
        fire = 3;
        forced = 3;
        crumble = 1;
      }
      if (kind === 4 && scenery === 0 && special) fire = 4;
      shots++;
      cool = vehicle ? 0.16 : gun === 1 ? 0.081 : gun === 4 ? 0.11 : 0.18;
      if (!vehicle && ammo > 0 && --ammo === 0) gun = 0;
      lock = 0;
      ctx.sfx("pop");
    }
    function updateShots(dt: number) {
      for (const b of bullets) {
        if (b.ttl <= 0) continue;
        b.age += dt;
        b.ttl -= dt;
        if (b.lock && (b.lock.dead || b.lock.delay > 0)) {
          b.ttl = 0;
          continue;
        }
        const tracking = b.lock || (b.target > 0 && b.target !== grateShot);
        const tx = b.lock
          ? b.lock.x
          : b.target === 1
            ? prop
            : b.target === 2
              ? lootX
              : b.target === 4 ? armoryX : sentry;
        const ty = b.lock
          ? b.lock.y - 40
          : b.target === 1
            ? 481
            : b.target === 2
              ? 708
              : b.target === 4 ? armoryY : 838;
        // A torpedo rises first and converges on its moving intercept under gravity.
        if (b.arc > 0) {
          if (tracking && b.age < b.arc) {
            const remaining = Math.max(0.04, b.arc - b.age + dt);
            b.vx = (tx - b.x) / remaining;
            b.vy = (ty - b.y) / remaining - (490 * remaining) / b.arc;
          } else b.vy += (980 * dt) / b.arc;
        } else if (tracking) {
          const dx = tx - b.x,
            dy = ty - b.y;
          const rate = 1400 / Math.max(1, Math.hypot(dx, dy));
          b.vx = dx * rate;
          b.vy = dy * rate;
        }
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        if (b.x > 785 || b.x < -60 || b.y < 142 || b.y > 990) {
          b.ttl = 0;
          continue;
        }
        if (boss) {
          if (Math.hypot(b.x - partX(), b.y - partY()) < 76) {
            b.ttl = 0;
            if (vulnerability()) {
              hit++;
              strike(b.kind === 3 || b.kind === 5 ? 2 : 1);
            } else ctx.fx.burst(b.x, b.y, "#97baff", 8);
          }
          continue;
        }
        if (
          !b.lock &&
          (b.target === 0 || b.target === grateShot) &&
          ambush > 0 &&
          Math.abs(b.x - ambushX()) < 45 &&
          Math.abs(b.y - ambushY()) < (ambushFloor >= 0 ? 45 : 65)
        ) {
          b.ttl = 0;
          ambush = 0;
          hit++;
          blast(b.x, b.y);
          points += 300;
          continue;
        }
        // A deliberate shot down the hatch still has to intersect the
        // attacker. A vocabulary robot in front of it cannot take that shot.
        if (b.target === grateShot) continue;
        if (b.target) {
          if (Math.hypot(tx - b.x, ty - b.y) < 46) {
            b.ttl = 0;
            if (tx < 0 || tx > 750) continue;
            hit++;
            if (b.target === 1) destroyProp();
            if (b.target === 2) reward(true);
            if (b.target === 4 && armory > 0) collectArmory();
            if (b.target === 3) {
              if (
                !cover ||
                b.kind === 3 ||
                b.kind === 4 ||
                b.kind === 5 ||
                --cover === 0
              )
                downFoe();
              else ctx.fx.burst(tx, ty, "#d1eeff", 12);
            }
          }
          continue;
        }
        if (
          !b.lock &&
          airRaid > 0 &&
          Math.hypot(b.x - bird, b.y - birdY) < 58
        ) {
          airRaid = 0;
          hit++;
          kills++;
          points += 320;
          blast(bird, birdY);
          b.ttl = 0;
          continue;
        }
        if (
          !b.lock &&
          Math.abs(b.x - sentry) < 40 &&
          Math.abs(b.y - 831) < 52
        ) {
          b.ttl = 0;
          hit++;
          if (!cover || --cover === 0) downFoe();
          continue;
        }
        if (!b.lock && Math.hypot(b.x - prop, b.y - 481) < 46) {
          hit++;
          b.ttl = 0;
          destroyProp();
          continue;
        }
        for (const e of rb) {
          if (e.delay > 0 || e.dead || (b.lock && b.lock !== e)) continue;
          if (Math.hypot(e.x - b.x, e.y - 40 - b.y) > (b.kind === 2 ? 73 : 47))
            continue;
          const ok = e.w.id === rd.target.id;
          b.ttl = 0;
          e.dead = 0.001;
          hit++;
          for (const other of bullets)
            if (other.lock || !other.target) other.ttl = 0;
          hold = false;
          blast(e.x, e.y - 40, true);
          ctx.answer(ok, e.x, e.y - 40, rd.target);
          if (ok) {
            chain++;
            if (!claimed && armory <= 0) {
              armory = 7;
              const bearing = dropSide < 0 ? T.colTiltL : T.colTiltR;
              (
                ctx.say as (text: string, played: () => void, valid: () => boolean) => void
              )(bearing, () => {}, () => armory > 0 && !boss && !ctx.over);
            }
            points += 160 * chain;
            precision += Number(e.x > 490);
            if (elapsed - wordTime < timeBest) {
              timeBest = elapsed - wordTime;
              fast = rd.target.es;
            }
            P.inv = Math.max(P.inv, 2.7);
            if (ctx.progress % 3 === 0 && armor < 2) {
              armor++;
              announce(T.cmNew);
              ctx.fx.burst(P.x, P.y - 40, "#68ffed", 44);
            }
            for (const o of rb) o.dead = 0.001;
            wait = 1;
          } else {
            chain = 0;
            P.inv = 2.5;
            cancelLock();
            gun = ammo = food = 0;
            ctx.fx.popup(360, 422, rd.target.es, "#ffe7ac");
          }
          break;
        }
      }
    }
    function goZone(z: number) {
      zone = z;
      hang = false;

      if (z === 2 || z === 4) {
        eject = 0;
        repair = -1;
      }
      if (z === 4 || z === 1) warningGate = 0;
      checkpoint = zones[z];
      announce(T.cmAhead);
      ctx.sfx("tick");
      if (z === 1) {
        board(1);
        crumble = 0;
      }
      if (z === 2) {
        vehicle = hull = 0;
        raft = 202;
        under = 0;
      }
      if (z === 3) {
        board(2);
        climb = 0;
      }
      if (z === 4) {
        vehicle = hull = 0;
        roof = -1;
      }
      if (z === 5) board(1);
    }
    function startBoss() {
      boss = 1;
      armory = 0;
      guided = undefined;
      lock = 0;
      vehicle = hull = eject = 0;
      hang = hold = false;
      ground = 886;
      P.y = 886;
      P.vy = 0;
      warning = 2.7;
      laser = 0;
      step = 0;
      wait = 0;
      bomb = -1;
      attack = course % 3;
      for (const b of bullets) b.ttl = 0;
      rb.length = 0;
      if (key) modules[0] = Math.max(1, modules[0] - 1);
      modules[2] += Math.max(0, ctx.goal - ctx.progress);
      warn(T.cmLeg);
    }
    function fight(dt: number) {
      step += dt;
      if (boss === 2) {
        if (bot && !lift) leap();
        if (lift) {
          lift = Math.min(1, lift + dt * 0.87);
          ground = 886 - lift * 225;
          P.y = ground;
          P.vy = 0;
          if (lift === 1) {
            boss = 3;
            warn(T.cmGun);
            warning = 2.7;
          }
        }
        return;
      }
      if (boss === 4) P.x = clamp(P.x + dt * 85 * Math.sin(step * 6), 58, 389);
      const prior = warning;
      warning -= dt;
      laser -= dt;
      if (prior > 1.2 && warning <= 1.2) {
        aimX = P.x;
        warn(
          attack === 0 ? T.duelFire : attack === 1 ? T.cmMissile : T.jetDown,
        );
      }
      if (bot && warning < 0.37 && warning > 0) {
        if (attack === 2) crouch();
        else if (P.y === ground) leap();
      }
      if (warning <= 0) {
        laser = 0.14;
        warning = 2.65 - rank * 0.12;
        ctx.sfx("pop");
        const struck =
          attack === 2
            ? duck <= 0
            : attack === 1
              ? Math.abs(P.x - aimX) < 74 && P.y > ground - 58
              : P.y > ground - 62;
        if (struck) damage();
        else {
          points += 100;
          ctx.fx.burst(P.x, P.y - 35, "#7fffd3", 24);
        }
        attack = (attack + 1) % 3;
      }
    }
    function terrain(dt: number, ax: number) {
      const next = zones[zone + 1];
      if (next && distance >= next - 155 && warningGate !== zone + 1) {
        warningGate = zone + 1;
        announce(zone === 4 ? T.cmAhead : stages[zone + 1]);
      }
      if (next && distance >= next && eject <= 0) goZone(zone + 1);
      distance += dt * (ax > 0 ? 146 : 100) * (vehicle === 1 ? 0.82 : 1);
      scroll = distance;
      if (
        eject <= 0 &&
        ((ctx.progress >= ctx.goal && distance >= finishLine) ||
          distance >= Math.max(8400, ctx.goal * 986))
      ) {
        startBoss();
        return;
      }
      ground = 886;
      if (zone === 1) {
        crumble = forced > 0 ? 1 : clamp((distance - zones[1] - fallStart) / fallLength, 0, 1);
        if (P.x < crumble * fallWidth && vehicle !== 2) {
          ground = 949;
          if (P.y > 940 && P.x < 95) {
            damage();
            P.x = 161;
          }
        } else if (ramp > 0) ground = 886 - clamp((P.x - 100) * 0.46, 0, 123);
      } else if (zone === 2) {
        raft = ferryStart + ferrySpan * Math.sin((distance - zones[2]) / 134);
        if (distance >= zones[2] + boarding && under === 0 && eject <= 0) {
          under = 1;
          board(3);
        }
        if (vehicle !== 3 && vehicle !== 2) {
          ground =
            Math.abs(P.x - raft) < ferryWidth ? 848 + Math.sin(elapsed * 3) * 16 : 956;
          if (P.y > 945) {
            damage();
            P.x = raft;
            P.y = 827;
          }
        }
      } else if (zone === 3) {
        if (climb === 0 && P.x >= layout.tower && P.y < 812 && eject <= 0) {
          climb = 1;
          hang = true;
          vehicle = hull = 0;
          P.vy = 0;
          P.y = 702;
          warn(T.jetUp);
        }
        if (hang) P.y = Math.max(601, P.y - 58 * dt);
        if (climb === 2 && P.x > layout.tower - 40) {
          ground = 640;
          if (P.y <= 660) points += Number(!roof) * 450;
          roof = 1;
        }
      } else if (zone === 4) {
        const car = Math.floor((distance - zones[4]) / railLength);
        if (car !== roof) {
          roof = car;
          warn(railLow() ? T.jetDown : T.wardJump);
        }
        if (railTime() > railHit && railTime() < railHit + 26) {
          if (railLow() ? duck <= 0 : P.y > ground - 52) damage();
        }
      } else if (ramp > 0) ground = 886 - clamp((P.x - 100) * 0.46, 0, 123);
      if (ramp <= 0 && forced > 0 && vehicle !== 2) ground = 945;
      if (ration > 0) {
        ration -= dt * 112;
        dropY = Math.min(ground - 42, dropY + dt * 155);
        if (Math.abs(ration - P.x) < 52 && Math.abs(dropY - P.y + 46) < 82) {
          food++;
          points += 200 * food;
          ctx.extraCoins += food;
          const item = foods[Math.min(2, food - 1)];
          announce(item);
          ctx.fx.popup(ration, dropY, item + " ×" + food, "#ffd55d");
          ration = -1;
        }
      }
      if (zone === 0 && distance > 370 && !stealth) {
        stealth = true;
        announce(T.cmSilence);
      }
      if (zone > 0 && stealth) {
        if (quiet) {
          points += 500;
          ctx.extraCoins += 4;
          ctx.fx.popup(360, 564, "+500", "#9cffee");
        }
        stealth = false;
      }
      if (vehicle && repair > 0) {
        repair -= dt * 120;
        if (Math.abs(P.x - repair) < 47 && P.y < 815) {
          hull = Math.min(vehicle === 1 ? 4 : vehicle === 2 ? 2 : 3, hull + 1);
          repair = -1;
          announce(T.cmFix);
          ctx.fx.burst(P.x, P.y - 45, "#78ffd5", 32);
        }
      }
      if (lootX > 0 && lootX < 498 && !raid) {
        raid = 1;
        announce(T.cmHelp);
      }
      lootX -= dt * 123;
      if (lootX < 0) {
        lootX = 1110;
        stops++;
        route = 0;
        raid = 0;
      }
      if (lootX > 800) raid = 0;
      if (Math.abs(P.x - lootX) < 58) {
        if (P.y < 814 && forced <= 0) reward(true);
        else if (P.y > 844 && lootX < P.x - 17) reward(false);
      }
      if (collect > 0 && (collect -= dt) <= 0) {
        rack = 3;
        rackX = P.x + 110;
        ctx.fx.burst(rackX, 725, "#86eafa", 16);
      }
      if (rackX > 0) {
        rackX -= dt * 135;
        if (Math.abs(rackX - P.x) < 52) {
          equip(rack);
          rackX = -1;
        }
      }
      if (bonus > 0 && (bonus -= dt) <= 0) announce(T.cmTwo);
      if (escort > 0) {
        escort -= dt;
        if (ally === 1 && guard > 0 && mortar > 0) {
          mortar = -1;
          guard--;
          ctx.fx.burst(aimX, 818, "#81fdfe", 28);
        }
        if (ally === 3 && guard > 0 && sentry > 290 && sentry < 490) {
          downFoe();
          bolt = -150;
        }
        if (
          ally === 3 &&
          bolt > 0 &&
          Math.abs(bolt - P.x - 111) < 14 &&
          boltY > 789
        ) {
          guard--;
          bolt = -130;
          if (!guard) escort = 0;
        }
      }
      if (prop > 0) {
        prop -= dt * 88;
        if (prop <= 0) prop = -100;
      } else if ((prop -= dt * 115) < -370) {
        scenery = (scenery + 1) % 4;
        prop = 780;
      }
      if (ambush > 0 && (ambush -= dt) <= 0) {
        if (ambushFloor < 0) damage();
        else {
          blast(ambushFloor, ambushY(), true);
          if (Math.abs(P.x - ambushFloor) < 100 && P.y > 790) damage();
        }
      }
    }
    function enemies(dt: number) {
      if (sentry < -50 || (drone === 5 && windup && sentry > 800)) {
        sentry = 890;
        spotted &= ~patrolThreat;
        reported &= ~patrolThreat;
        threats[2]++;
        drone = (drone + 1) % 6;
        cover = drone === 0 ? 2 : 0;
        windup = 0;
      }
      sentry -=
        dt *
        (drone === 2 && sentry < 388
          ? 309
          : drone === 5 && windup
            ? -152
            : 111 + rank * 11);
      if (airRaid > 0) {
        const entry = clamp((3.5 - airRaid) / 0.9, 0, 1);
        birdY = -80 + entry * (534 + 24 * Math.sin(elapsed * 4));
        bird = 313 + 78 * Math.cos(elapsed * 1.8);
        if ((airRaid -= dt) <= 0) {
          mortar = 1.5;
          aimX = bait > 0 ? 563 : P.x;
          warn(T.cmMissile);
        }
      }
      if (salvo > 0 && (salvo -= dt) <= 0 && sentry > 0) {
        bolt = sentry;
        boltY = 811;
        boltSpeed = bait > 0 ? -354 : 354;
      }
      if (sentry < 608 && !windup) {
        windup = 1.65;
        sniperY = P.y - 62;
        aimX = bait > 0 ? 563 : P.x;
        warn(foeCalls[drone]);
        if (drone === 4) mortar = 1.65;
        if (drone === 3) {
          bird = 352;
          birdY = -80;
          airRaid = 3.5;
          spotted &= ~airThreat;
          reported &= ~airThreat;
          threats[1]++;
          warn(T.jetUp, escort <= 0);
        }
        if (drone === 0) cover = 2;
      }
      if (windup > 0 && (windup -= dt) <= 0) {
        windup = -1;
        if (drone === 1 || drone === 0 || drone === 3) {
          if (drone === 3) salvo = 0.69;
          bolt = sentry;
          boltY = drone === 1 ? sniperY : 855;
          boltSpeed = drone === 0 ? 285 : 381;
          if (bait > 0) boltSpeed = -320;
        }
      }
      if (mortar > 0 && (mortar -= dt) <= 0) {
        blast(aimX, 852, true);
        if (Math.abs(P.x - aimX) < 74 && P.y > 804) damage();
      }
      if (bolt > 0) {
        bolt -= dt * boltSpeed;
        if (boltSpeed === 285)
          boltY =
            852 - 168 * Math.sin(Math.PI * clamp((440 - bolt) / 306, 0, 1));
        if (
          Math.abs(P.x - bolt) < 24 &&
          Math.abs(P.y - (duck > 0 ? 16 : 43) - boltY) < (duck > 0 ? 19 : 45)
        ) {
          damage(true);
          bolt = -110;
        }
        if (bolt > 780) bolt = -110;
      }
      if (Math.abs(P.x - sentry) < 84 && P.y > 777 && drone !== 5 && !fallen) {
        if (drone === 2 && !vehicle && P.face < 0) damage();
        downFoe(true);
      }
      if (
        drone === 5 &&
        sentry < P.x + 38 &&
        Math.abs(sentry - P.x) < 44 &&
        P.y > 772
      )
        downFoe(true);
    }
    function endRank() {
      grade[0] = rescues;
      grade[1] = broken + kills;
      grade[2] = Math.round((100 * hit) / Math.max(shots, 1));
      grade[3] = Math.floor(elapsed);
      const tally =
        Number(rescues >= 2) +
        Number(grade[1] >= 4) +
        Number(grade[2] >= 70) +
        Number(elapsed < 82) +
        Number(!escape.stats().misses);
      rankText = ranks[tally === 5 ? 3 : tally >= 4 ? 2 : tally >= 2 ? 1 : 0];
      points += Math.max(0, 100 - grade[3]) * 15 + grade[2] * 10;
      ctx.extraCoins += rescues * 2 + Math.floor(points / 1000);
      ctx.fx.confetti(720);
      ctx.sfx("win");
      announce(rankText, true);
      fin = 2;
    }
    const cancel = onInterrupt(() => {
      hold = strafe = false;
      cancelLock();
    });
    let endTime = 0;
    return {
      destroy() {
        cancel();
      },
      update(dt) {
        if (ctx.over) return;
        const ax = Number(ctx.held("right")) - Number(ctx.held("left"));
        if (fin === 2) {
          if ((endTime += dt) > 3.7) ctx.finish(true);
          return;
        }
        elapsed += dt;
        if (fin === 1) {
          if (escape.update(dt, ax, bot)) endRank();
          return;
        }
        if (fallen > 0) {
          fallen -= dt;
          return;
        }
        cool -= dt;
        caption -= dt;
        quietVoice -= dt;
        P.inv = Math.max(0, P.inv - dt);
        if (voice && (voiceTime -= dt) <= 0) announce(voice);
        reticle.x = targetX;
        reticle.y = targetY;
        if (lock > 0) {
          lock = Math.min(lockTime, lock + dt);
          if (lock >= lockTime) shoot(reticle);
        } else if (hold && cool <= 0) shoot(reticle);
        armory -= dt;
        armoryFlash -= dt;
        duck -= dt;
        smoke -= dt;
        bait -= dt;
        callTime -= dt;
        ramp -= dt;
        forced -= dt;
        fire -= dt;
        flood -= dt;
        shake -= dt;
        slash -= dt;
        if (wait > 0 && (wait -= dt) <= 0) {
          hold = false;
          lock = 0;
          guided = undefined;
          spawn();
        }
        if (eject > 0 && (eject -= dt) <= 0) {
          abandon();
          P.inv = 0;
          damage();
        }
        if (bomb >= 0) {
          fuse -= dt;
          throwTime += dt;
          const f = Math.min(1, throwTime / 0.76);
          grenX = P.x + ((boss ? partX() : Math.min(634, P.x + 310)) - P.x) * f;
          grenY = P.y - 57 - Math.sin(f * 3.14) * 290;
          if (bomb === 1 && f === 1) {
            grenX = boss ? partX() : clamp(sentry, 90, 674);
            grenY = boss ? partY() : 814;
          }
          if (fuse <= 0) explode();
        }
        if (fin) return;
        if (boss) fight(dt);
        else {
          terrain(dt, ax);
          if (!boss) enemies(dt);
        }
        if (bot && !boss) {
          if (eject > 0) leap();
          if (zone === 4 && railLow() && railTime() > railHit - 42) crouch();
          if (
            zone === 4 &&
            !railLow() &&
            railTime() > railHit - 23 &&
            P.y >= ground - 1
          )
            leap();
          if (
            !P.vy &&
            ((lootX > P.x && lootX - P.x < 55 && forced <= 0) ||
              (bolt > P.x && bolt - P.x < 135) ||
              (mortar > 0 && mortar < 0.39))
          )
            leap();
          if (
            P.vy === 0 &&
            rb.some(
              (e) =>
                !e.fly &&
                !e.dead &&
                e.delay <= 0 &&
                e.x > P.x &&
                e.x - P.x < 110,
            )
          )
            leap();
        }
        if (ctx.held("down")) duck = 0.18;
        let steer = strafe || hang ? 0 : ax;
        if (bot && zone === 2 && !vehicle && !boss)
          steer = Math.abs(P.x - raft) > 27 ? Math.sign(raft - P.x) : 0;
        P.x = clamp(
          P.x + (steer * (vehicle === 1 ? 141 : 259) + recoil) * dt,
          62,
          389,
        );
        recoil *= Math.exp(-dt * 7);
        if (!hang && boss !== 2) {
          P.vy += dt * (vehicle === 2 ? 590 : vehicle === 3 ? 1180 : 1840);
          P.y = Math.max(397, P.y + P.vy * dt);
          if (P.y >= ground) {
            P.y = ground;
            P.vy = 0;
            boost = false;
          }
        }
        updateShots(dt);
        for (const e of rb) {
          if (e.dead > 0) {
            e.dead += dt;
            continue;
          }
          if (e.delay > 0) {
            e.delay -= dt;
            continue;
          }
          e.x += e.vx * dt;
          if (e.fly)
            e.y =
              641 +
              Math.sin(scroll / (40 + course * 2) + e.x * 0.013) *
                (20 + rank * 10);
          if (
            e.x < -50 ||
            (Math.abs(e.x - P.x) < 43 && Math.abs(P.y - e.y) < 69)
          ) {
            if (e.x >= -50) damage(true);
            e.x = 780;
            e.delay = 0.8;
          }
        }
        scoutThreat();
      },
      draw(g) {
        const t = ctx.t;
        backdrop(
          g,
          ctx.W,
          ctx.H,
          zone === 0
            ? "meadow"
            : zone === 2
              ? "water"
              : zone === 3
                ? "night"
                : zone === 1
                  ? "sunset"
                  : "castle",
          t,
        );
        horizon(g, ctx);
        if (fin === 1) {
          escape.draw(g);
          return;
        }
        if (fin === 2) {
          slab(g, 43, 228, 634, 640, "#091a34", 35);
          slab(g, 60, 244, 600, 155, layout.sky, 27);
          for (let i = 0; i < 5; i++)
            ring(g, 360, 310, 50 + ((t * 55 + i * 26) % 130), "#ffe08142");
          txt(g, rankText, 360, 306, { ...hud, size: 46 });
          txt(g, points + " pts", 360, 367, gold);
          for (let i = 0; i < 4; i++) {
            const y = 457 + i * 67;
            txt(g, rankLabels[i], 208, y, hud);
            txt(
              g,
              grade[i] + (i === 2 ? "%" : i === 3 ? " s" : ""),
              523,
              y,
              gold,
            );
            slab(g, 117, y + 25, 482, 3, "#35607e", 1);
          }
          txt(
            g,
            "⚡ " +
              (fast || "—") +
              "   " +
              (fast ? (timeBest * 1000).toFixed(0) + " ms" : ""),
            360,
            772,
            gold,
          );
          txt(
            g,
            "Escape   ·   " + escape.stats().misses + " fallos",
            360,
            820,
            hud,
          );
          return;
        }
        g.save();
        if (shake > 0)
          g.translate(
            Math.sin(t * 125) * shake * 16,
            Math.cos(t * 95) * shake * 18,
          );
        drawFront(g, layout, scroll);
        slab(g, 36, 245, 648, 28, "#0b162cd9", 9);
        txt(g, layout.name, 360, 259, sign);
        if (zone === 3 && !boss) {
          const wall = layout.tower;
          for (let j = 0; j < 16; j++)
            line(
              g,
              wall - 12 + j * 21,
              400 + ((j * 19 + t * 460) % 450),
              wall - 5 + j * 21,
              559 + ((j * 19 + t * 460) % 450),
              "#9deeffae",
              10,
            );
          // Fire down through the open steel deck while hanging or after mounting it.
          for (let i = 0; i < 11; i++)
            line(g, wall + 10 + i * 25, 644, wall + 2 + i * 25, 677, "#98b6b7", 7);
          for (let i = 0; i < 2; i++)
            line(g, wall - 4, 640 + i * 39, wall + 279, 640 + i * 39, "#344759", 11);
          line(g, wall, 641, wall, 890, "#eeac5c", 15);
          txt(g, T.cmClimb, wall + 52, 588, gold);
        }
        if ((zone === 1 && !boss) || forced > 0) {
          slab(g, 0, 945, 720, 70, "#51312b");
          for (let j = 0; j < 12; j++) {
            const x = j * 76 - (scroll % 76),
              h = clamp(crumble * fallWidth - x, 0, 160);
            slab(g, x, 884 + h, 72, 29, course % 2 ? "#b57442" : "#7bd4ea", 6);
            if (!(course % 2))
              line(g, x + 18, 885 + h, x + 47, 907 + h, "#ddffff", 4);
            oval(g, x + 11, 895 + h, 4, 4, "#f0c165");
          }
        } else if ((zone === 2 && !boss) || flood > 0) {
          slab(g, 0, 842, 720, 160, "#156ca7");
          for (let j = 0; j < 17; j++)
            oval(
              g,
              j * 51 - (scroll % 51),
              847 + 7 * Math.sin(j + t * 4),
              37,
              16,
              "#54c3e6",
            );
          for (let j = -4; j <= 4; j++)
            slab(
              g,
              raft + (j - .5) * ferryWidth / 4.5,
              848 + Math.sin(elapsed * 3) * 16,
              ferryWidth / 4.5,
              38,
              "#985333",
              11,
            );
        } else {
          slab(g, 0, ground, 720, 350, "#282f42", 1);
          for (let j = 0; j < 12; j++) {
            const x = j * 76 - ((scroll * (zone === 4 ? 5 : 1.6)) % 76);
            slab(g, x, ground, 72, 22, zone === 4 ? "#bc5f39" : "#9a7661", 5);
            if (zone === 4) slab(g, x + 3, ground + 32, 57, 63, "#ffd56f", 12);
          }
        }
        if (!boss && zone === 4) {
          const x = P.x + (railHit - railTime()) * 2.7;
          slab(g, x - 21, railLow() ? 795 : 831, 64, 57, "#b94735", 7);
          line(
            g,
            x - 14,
            railLow() ? 843 : 875,
            x + 27,
            railLow() ? 803 : 843,
            "#ffdc8c",
            7,
          );
        }
        if (ramp > 0) line(g, 82, 890, 410, 740, "#e89949", 25);
        if (fire > 0)
          for (let j = 0; j < 27; j++)
            oval(
              g,
              28 * j,
              917,
              21,
              40 + 31 * Math.sin(j + t * 9),
              j % 2 ? "#ffb32c" : "#ed5330",
            );
        if (boss) {
          const x = partX(),
            y = partY();
          for (let i = -1; i <= 1; i += 2) {
            const knee =
              553 + i * 97 + (modules[0] ? 23 * Math.sin(step * 4) : 0);
            line(g, 574, 635, knee, 753, layout.sky, 66);
            line(g, knee, 743, knee - i * 44, 883, "#232c49", 42);
            oval(g, knee, 753, 41, 41, "#45536e");
            ring(g, knee, 753, 27, "#d09455");
          }
          // Recessed armor plates, joint pistons and a torn socket remain as parts break off.
          slab(g, x - 129, 393, 309, 312, "#121c34", 46);
          for (let i = 0; i < 3; i++) {
            const a = x - 115 + i * 96;
            slab(g, a, 402, 93, 288, layout.sky, 22);
            line(g, a + 9, 421, a + 9, 662, "#bfd9ff63", 5);
            for (let j = 0; j < 6; j++) {
              slab(g, a + 19, 566 + j * 16, 59, 11, "#111c34", 5);
              line(g, a + 21, 565 + j * 16, a + 73, 565 + j * 16, "#7792b7", 2);
            }
            for (let j = 0; j < 4; j++)
              oval(g, a + 17 + j * 19, 679, 4, 4, "#f2ae57");
          }
          if (!modules[0]) {
            for (let j = 0; j < 12; j++) {
              const f = (j / 12 + t * 0.86) % 1;
              oval(
                g,
                534 + Math.sin(j * 73) * 65 * f,
                780 + f * f * 120,
                5 * (1 - f),
                9 * (1 - f),
                "#ffa53b",
              );
            }
          }
          if (!modules[1]) {
            oval(g, x - 84, 513, 34, 38, "#151c30");
            for (let j = 0; j < 6; j++) {
              const f = (t + j / 6) % 1;
              oval(
                g,
                x - 87 - 48 * f,
                525 - 105 * f,
                11 + 14 * f,
                15 + 14 * f,
                "#8996a64d",
              );
            }
          }
          if (boss === 1) txt(g, badges[course], x + 12, 607, gold);
          if (course >= 6) {
            for (let j = 0; j < 3; j++) {
              const a = step * 1.65 + j * 2.094;
              line(
                g,
                x + 122,
                545,
                x + 122 + 95 * Math.cos(a),
                545 + 105 * Math.sin(a),
                "#ec994d",
                16,
              );
            }
          }
          for (let i = 0; i < 6; i++)
            slab(g, x - 96 + i * 44, 375, 35, 68, "#303d58", 8);
          for (let i = 0; i < 7; i++)
            slab(g, x - 82 + i * 34, 452, 21, 31, "#ffad43", 6);
          if (modules[1]) {
            line(g, x, 510, x - 164, 527, "#3d4459", 43);
            line(g, x, 499, x - 164, 516, "#9baabb", 7);
            oval(g, x - 165, 527, 19, 30, "#14172a");
          }
          if (boss === 2) {
            line(g, 75, 433, 75, 886, "#f1bd61", 7);
            line(g, 352, 433, 352, 886, "#f1bd61", 7);
            slab(g, 52, ground, 348, 41, "#cc8449");
            txt(g, T.bubUp + " ↑", 226, 566, gold);
          } else {
            const k = boss === 1 ? 0 : boss - 2;
            oval(g, x, y, 78, 78, "#19293e");
            ring(g, x, y, 69, "#dba966");
            ring(g, x, y, 57, "#4e6c8e");
            oval(
              g,
              x,
              y,
              41 + 4 * Math.sin(t * 8),
              42,
              vulnerability() ? "#f04728" : "#324662",
            );
            oval(g, x - 11, y - 18, 16, 9, "#ffffff80");
            txt(g, String(modules[k]), x, y, gold);
            for (let i = 0; i < 8; i++) {
              const a = step * (boss === 4 ? 3 : 0.8) + i * 0.7854;
              const sx = x + Math.cos(a) * 62,
                sy = y + Math.sin(a) * 62;
              oval(g, sx, sy, 5, 5, vulnerability() ? "#ffdb64" : "#6b84ad");
            }
            if (warning < 1.2) {
              if (attack === 1) {
                line(g, aimX, 403, aimX, ground, "#ff4a4a8c", 12);
                oval(g, aimX, ground - warning * 245, 15, 29, "#fe5631");
              } else
                line(
                  g,
                  0,
                  ground - (attack === 2 ? 66 : 31),
                  555,
                  ground - (attack === 2 ? 66 : 31),
                  "#ffb940",
                  5,
                );
            }
            if (laser > 0 && attack !== 2)
              line(
                g,
                0,
                ground - (attack === 0 ? 66 : 31),
                555,
                ground - (attack === 0 ? 66 : 31),
                "#ff512d",
                22,
              );
          }
        } else {
          if (prop > 0 && prop < 790) {
            const color =
              scenery === 0
                ? "#cc4635"
                : scenery === 1
                  ? "#8c5039"
                  : scenery === 2
                    ? "#2ea3d1"
                    : "#b67543";
            if (scenery === 1)
              for (let i = 0; i < 5; i++) {
                line(
                  g,
                  prop - 32,
                  500 + i * 73,
                  prop + 32,
                  573 + i * 73,
                  "#9c603d",
                  7,
                );
                line(
                  g,
                  prop + 32,
                  500 + i * 73,
                  prop - 32,
                  573 + i * 73,
                  "#9c603d",
                  7,
                );
              }
            if (scenery === 3) {
              for (let j = -2; j <= 2; j++)
                slab(
                  g,
                  prop + 23 * j - 11,
                  426,
                  23,
                  33,
                  j % 2 ? "#df6035" : "#ffd69b",
                  7,
                );
              line(g, prop - 50, 452, prop - 50, 530, "#914b32", 7);
              line(g, prop + 50, 452, prop + 50, 530, "#914b32", 7);
            }
            if (scenery === 2)
              for (let i = 0; i < 4; i++)
                slab(g, prop - 42 + i * 21, 496, 19, 77 - i * 9, "#a9eaff", 8);
            slab(g, prop - 41, 446, 82, 75, color, scenery === 0 ? 25 : 12);
            for (let j = 0; j < 2; j++)
              line(
                g,
                prop - 41,
                456 + j * 51,
                prop + 41,
                456 + j * 51,
                "#43313b",
                7,
              );
            txt(g, hazards[scenery], prop, 479, hud);
          }
          if (lootX < 790 && lootX > 0) {
            if (forced <= 0) {
              slab(g, lootX - 98, 744, 196, 13, "#436373");
              runner(g, lootX, 736, t, "#5affc1");
              for (let j = -2; j <= 2; j++)
                line(g, lootX + j * 19, 655, lootX + j * 19, 738, "#263246", 5);
              txt(g, "↑ " + T.cmSave, lootX, 624, sign);
              if (lootX < 630) {
                const prize = 1 + ((course + rescues) % 4);
                slab(g, lootX - 79, 553, 158, 42, "#1b3552", 9);
                txt(g, guns[prize], lootX, 574, sign);
              }
            }
            slab(g, lootX - 41, 834, 82, 51, "#af672c", 9);
            line(g, lootX - 39, 849, lootX + 39, 849, "#ffde79", 8);
            txt(g, T.cmTreasure, lootX, 808, gold);
          }
          if (escort > 0) {
            const a = escortX();
            runner(g, a, ground, t, "#58ffc5");
            if (ally === 2 && collect > 0)
              slab(g, a - 35, ground - 132, 70, 39, "#d2813b");
            if (ally === 3 && guard > 0) {
              line(g, a, ground - 56, a + 79, ground - 73, "#21273c", 17);
              ring(g, a, ground - 36, 57, "#7bffde");
            }
            if (scout && fallen <= 0) {
              const y = ground - 88,
                dx = scoutX - a,
                dy = scoutY - y,
                scale = 56 / (Math.hypot(dx, dy) || 1),
                vx = dx * scale,
                vy = dy * scale,
                tipX = a + vx,
                tipY = y + vy;
              ring(g, a, y, 36 + 7 * Math.sin(t * 11), scoutColor);
              line(g, a, y, tipX, tipY, scoutColor, 9);
              line(
                g,
                tipX,
                tipY,
                tipX - vx * 0.38 - vy * 0.24,
                tipY - vy * 0.38 + vx * 0.24,
                scoutColor,
                8,
              );
              line(
                g,
                tipX,
                tipY,
                tipX - vx * 0.38 + vy * 0.24,
                tipY - vy * 0.38 - vx * 0.24,
                scoutColor,
                8,
              );
              const labelX = clamp(a, 116, ctx.W - 116);
              slab(g, labelX - 107, y - 112, 214, 43, "#391e1aee", 12);
              txt(g, scoutCall, labelX, y - 90, gold);
            }
          }
          if (rackX > 0) {
            slab(g, rackX - 52, 710, 104, 50, "#996738", 9);
            line(g, rackX - 45, 733, rackX + 45, 733, "#ffde7e", 6);
            txt(g, guns[rack] + " ×" + loads[rack], rackX, 690, gold);
          }
          if (ration > 0) {
            oval(g, ration, dropY, 31, 18, "#e5a841");
            line(g, ration - 8, dropY - 16, ration + 8, dropY, "#fff1aa", 6);
            txt(g, foods[Math.min(2, food)], ration, dropY - 36, gold);
          }
          if (airRaid > 0) {
            oval(g, bird, birdY, 55, 29, "#8e4056");
            oval(g, bird + 15, birdY - 6, 24, 14, "#8efaff");
            line(g, bird, birdY - 24, bird, birdY - 42, "#211c39", 7);
            line(
              g,
              bird - 78 * Math.sin(t * 26),
              birdY - 42,
              bird + 78 * Math.sin(t * 26),
              birdY - 42,
              "#e7faff",
              6,
            );
            ring(g, bird, birdY, 48, "#ffb75e");
          }
          if (sentry > 0 && sentry < 771) {
            runner(g, sentry, 882, t, drone === 5 ? "#ffd461" : "#be3243");
            if (drone === 3) {
              slab(g, sentry - 61, 840, 119, 45, "#943e57");
              line(g, sentry, 844, sentry - 82, 835, "#361629", 16);
              for (let j = -2; j <= 2; j++)
                oval(g, sentry + j * 21, 878, 10, 11, "#132239");
            }
            if (cover > 0) {
              slab(g, sentry - 51, 789, 34, 95, "#596783");
              line(g, sentry + 12, 817, sentry + 61, 762, "#eb8853", 10);
              oval(g, sentry + 57, 763, 12, 12, "#151a2c");
            }
            if (drone === 4) {
              oval(g, sentry - 16, 811, 17, 10, "#302c3b");
              oval(g, sentry - 16, 811, 8, 6, "#91ffff");
            }
            if (windup > 0) {
              txt(g, foeCalls[drone], sentry, 767, hud);
              if (drone === 1) line(g, sentry, 823, 0, sniperY, "#ff374d", 4);
            }
          }
          if (mortar > 0) {
            ring(g, aimX, 854, 69, "#ffb425");
            oval(g, aimX, 866 - mortar * 301, 15, 33, "#fd6337");
          }
          if (ambush > 0) {
            const x = ambushX(), y = ambushY();
            if (ambushFloor >= 0) {
              slab(g, x - 44, 884, 88, 19, "#16283c", 6);
              for (let i = -2; i <= 2; i++)
                line(g, x + i * 15, 887, x + i * 15, 900, "#8096a3", 4);
              ring(g, x, 883, 39 + 8 * Math.sin(t * 12), "#ff845e");
              if (y < 980) {
                oval(g, x, y + 24, 64, 24, "#31243b");
                slab(g, x - 27, y - 13, 54, 33, "#ad353f", 9);
                oval(g, x, y - 5, 24, 12, "#ffe39c");
                line(g, x, y - 12, x, y - 36, "#fa724f", 6);
              }
            } else runner(g, x, y + 42, t, "#ca3a36");
          }
          if (bolt > 0) oval(g, bolt, boltY, 16, 11, "#ff5026");
        }

        for (const e of rb) {
          if (e.delay > 0 || e.dead > 0.5) continue;
          g.save();
          g.globalAlpha = e.dead > 0 ? 1 - e.dead * 2 : 1;
          const X = e.x,
            Y = e.y - 39;
          if (e.fly) {
            oval(g, X, Y + 14, 51, 12, "#102640");
            oval(g, X, Y + 25, 32, 5 + 4 * Math.sin(scroll * 0.15), "#6de9ff");
          } else {
            for (let j = -1; j <= 1; j += 2)
              slab(
                g,
                X + j * 19 - 10,
                Y + 10 + j * 4 * Math.sin(scroll * 0.17),
                21,
                28,
                "#273354",
                7,
              );
          }
          slab(g, X - 34, Y - 30, 68, 55, "#1b3047", 13);
          slab(g, X - 29, Y - 26, 58, 43, e.fly ? "#519ebd" : "#b57645", 10);
          slab(g, X - 30, Y - 16, 50, 17, "#081e38", 7);
          oval(g, X - 16, Y - 8, 8, 6, "#ff754d");
          line(g, X - 17, Y + 9, X + 12, Y + 9, "#d2f2ff", 3);
          card(g, e.x - 48, e.y - 160, 96, 84, {
            fill: "#fff",
            fill2: "#e6f0ff",
            r: 14,
            glow: ctx.hintOn && e.w.id === rd.target.id ? "#ffd93d" : undefined,
          });
          ctx.item(g, e.w, rd.mode, e.x, e.y - 118, 38);
          g.restore();
        }
        for (const b of bullets)
          if (b.ttl > 0) {
            const y = b.y;
            const color = tint[Math.min(4, b.kind)];
            line(
              g,
              b.x - b.vx * 0.017,
              y - b.vy * 0.017,
              b.x,
              y,
              color,
              b.kind > 1 ? 13 : 6,
            );
            oval(g, b.x, y, b.kind > 1 ? 12 : 7, 8, "#fffbc5");
            if (b.lock) ring(g, b.lock.x, b.lock.y - 43, 49, "#62ffea");
            if (b.kind === 2)
              for (let j = -1; j <= 1; j += 2)
                oval(g, b.x, y + j * 31, 8, 5, "#ffda79");
          }
        if (smoke > 0)
          for (let i = 0; i < 8; i++)
            oval(
              g,
              P.x - 100 + i * 31,
              P.y - 43 + 27 * Math.sin(i + t * 5),
              52,
              60,
              "#adcee844",
            );
        if (bait > 0) {
          runner(g, 563, ground, t, "#55cfe8");
          ring(g, 563, ground - 45, 64, "#56d1fa");
        }
        if (bomb >= 0) {
          oval(g, grenX, grenY, 19, 21, "#304360");
          ring(g, grenX, grenY, 24, "#feac4e");
        }
        if (vehicle) {
          const x = P.x,
            y = P.y;
          slab(
            g,
            x - 86,
            y - 68,
            172,
            61,
            hull <= 1 ? "#ad3234" : "#1b8394",
            25,
          );
          if (vehicle === 1) {
            slab(g, x - 83, y - 32, 166, 36, "#192839", 16);
            for (let j = -2; j <= 2; j++) {
              oval(g, x + j * 30, y - 16, 13, 13, "#43657a");
              line(
                g,
                x + j * 30,
                y - 16,
                x + j * 30 + 11 * Math.sin(t * 7),
                y - 16 + 11 * Math.cos(t * 7),
                "#aac5d6",
                3,
              );
            }
            line(g, x, y - 60, x + 93, y - 75, "#28384a", 22);
          } else if (vehicle === 2) {
            line(g, x, y - 45, x - 109, y - 71, "#234861", 17);
            line(g, x, y - 55, x, y - 135, "#234861", 10);
            line(
              g,
              x - Math.cos(t * 31) * 117,
              y - 135,
              x + Math.cos(t * 31) * 117,
              y - 135,
              "#e4f2ff",
              7,
            );
            oval(g, x + 21, y - 65, 51, 42, "#88e3ff92");
          } else {
            for (let i = 0; i < 4; i++)
              oval(
                g,
                x - 100 - 22 * i,
                y - 30 - 18 * Math.sin(t * 6 + i),
                7,
                7,
                "#b3eeff",
              );
            for (let i = -1; i <= 1; i++)
              oval(g, x + 35 * i, y - 34, 13, 13, "#94e8fd");
          }
          for (let j = 0; j < hull; j++)
            slab(
              g,
              x - 48 + 25 * j,
              y - 156,
              22,
              11,
              hull === 1 ? "#ff5a31" : "#73ffce",
              4,
            );
          if (hull < 2)
            for (let j = 0; j < 7; j++)
              oval(
                g,
                x - 53 + 5 * j,
                y - 68 + Math.sin(t * 10 + j) * 15,
                13,
                27,
                j % 2 ? "#ffba40" : "#ff611b",
              );
          txt(g, eject > 0 ? T.wardJump : vehicles[vehicle], x, y - 183, hud);
          if (repair > 0) {
            slab(g, repair - 24, 658, 48, 43, "#268765");
            txt(g, "+", repair, 679, gold);
          }
        }
        if (P.inv <= 0 || Math.floor(t * 12) % 2 === 0) {
          g.save();
          g.translate(P.x, P.y - (vehicle ? 39 : 0));
          if (duck > 0) g.scale(1, 0.51);
          runner(g, 0, 0, t, "#e69845");
          if (armor)
            slab(g, -17, -61, 34, 32, armor === 2 ? "#319cc3" : "#b8904b");
          if (hang) line(g, 0, -46, 269 - P.x, 634 - P.y, "#ffd087", 13);
          g.restore();
        }
        if (slash > 0) {
          g.beginPath();
          g.arc(P.x, P.y - 53, 85, -1.7, 1.02);
          g.lineWidth = 16;
          g.strokeStyle = "#fff5a9";
          g.stroke();
        }
        if (P.inv > 0) ring(g, P.x, P.y - 41, 53, "#88f5ff");
        if (!vehicle && slash <= 0) {
          const py = P.y - (duck > 0 ? 23 : 46);
          const a =
            hold || lock > 0 || strafe
              ? Math.atan2(targetY - py, targetX - P.x)
              : P.face < 0
                ? Math.PI
                : 0;
          const dx = Math.cos(a),
            dy = Math.sin(a);
          line(
            g,
            P.x,
            py,
            P.x + dx * (gun ? 53 : 34),
            py + dy * (gun ? 53 : 34),
            "#162638",
            13,
          );
          line(
            g,
            P.x + dx * 15,
            py + dy * 15,
            P.x + dx * 33,
            py + dy * 33,
            tint[gun],
            6,
          );
          if (cool > 0.12)
            oval(g, P.x + dx * 55, py + dy * 55, 16, 12, "#ffdf5c");
        }
        if (hold || lock > 0 || strafe) {
          line(g, P.x, P.y - 52, targetX, targetY, "#ffe48e91", 3);
          ring(g, targetX, targetY, lock > 0 ? 53 - lock * 86 : 32, "#fff8bc");
        }
        g.restore();
        slab(g, 17, 183, 686, 72, "#0b233ef0", 17);
        txt(
          g,
          (boss ? "Fortaleza" : stages[zone]) +
            "  ·  " +
            guns[gun] +
            " " +
            (ammo || "∞") +
            "   ◈ " +
            armor +
            "   " +
            T.cmSave +
            " " +
            rescues,
          360,
          208,
          hud,
        );
        slab(g, 42, 235, 636, 8, "#243d5a", 4);
        slab(
          g,
          42,
          235,
          Math.min(636, (636 * distance) / finishLine),
          8,
          "#6beed0",
          4,
        );
        txt(
          g,
          fallen > 0
            ? T.jumpAgain
            : caption > 0
              ? lastCall
              : boss
                ? boss === 2
                  ? "↑ ascensor"
                  : parts[boss === 1 ? 0 : boss - 2]
                : elapsed < 5
                  ? "Tap the named robot · ↑ rescue"
                  : stealth && quiet
                    ? T.cmSilence + " +500"
                    : zoneTips[zone],
          360,
          286,
          gold,
        );
        for (let j = 0; j < 3; j++) {
          const a = 126 + 234 * j;
          slab(
            g,
            a - 109,
            320,
            218,
            68,
            strafe && j === 2 ? "#216d76" : "#101e37d9",
            17,
          );
          txt(
            g,
            j === 0
              ? "Granada ×" + grenades
              : j === 1
                ? bombs[chosen] + " ↻"
                : strafe
                  ? "Fijo ✓"
                  : "Fijar mira",
            a,
            354,
            j === 0 ? gold : hud,
          );
        }
        if (armory > 0) {
          ring(g, armoryX, armoryY, 39 + 4 * Math.sin(t * 7), layout.light, 3);
          slab(g, armoryX - 29, armoryY - 23, 58, 46, "#13304a", 8);
          line(g, armoryX - 26, armoryY - 19, armoryX + 26, armoryY - 19, layout.light, 4);
          line(g, armoryX, armoryY - 12, armoryX, armoryY + 12, "#ffe680", 5);
          line(g, armoryX - 12, armoryY, armoryX + 12, armoryY, "#ffe680", 5);
        }
        if (armoryFlash > 0) txt(g, dropPrize, 360, 410, gold);
        if (callTime > 0 && alarm && !boss && alarm !== lastCall)
          txt(g, alarm, 360, 421, gold);
        if (boss && boss !== 2) {
          slab(g, 48, 426, 250, 46, "#101c36df", 14);
          txt(
            g,
            warning < 1.2
              ? attack === 2
                ? "↓"
                : attack === 1
                  ? "↔  ↑"
                  : "↑"
              : boss === 4
                ? vulnerability()
                  ? "●  OPEN"
                  : "×"
                : "◎  " + modules[boss === 1 ? 0 : boss - 2],
            171,
            448,
            gold,
          );
        }
      },
      down(p) {
        if (fin === 1) {
          escape.tap(p);
          return;
        }
        if (fin || ctx.over) return;
        if (p.y > 315 && p.y < 399) {
          if (p.x < 244) grenade();
          else if (p.x < 477) {
            do chosen = (chosen + 1) % 4;
            while (!(unlocked & (1 << chosen)));
            announce(bombs[chosen]);
          } else {
            strafe = !strafe;
            targetX = P.x + 135;
            targetY = P.y - 52;
            ctx.sfx("flip");
          }
          return;
        }
        if (boss === 2) {
          leap();
          return;
        }
        targetX = p.x;
        targetY = p.y;
        hold = true;
        shoot(p);
      },
      move(p) {
        if (hold) {
          targetX = p.x;
          targetY = p.y;
        }
      },
      up() {
        hold = false;
      },
      dir(d) {
        if (d === "up") leap();
        else if (d === "down") crouch();
      },
      act() {
        if (fin === 1) escape.action(3);
        else leap();
      },
      hint() {
        if (fin === 1) escape.hint();
        else if (boss)
          announce(
            boss === 2 ? T.bubUp : parts[boss === 1 ? 0 : boss - 2],
            true,
          );
        else if (rd.mode !== "e2w") ctx.say(rd.target.es);
      },
      dbg: () => ({
        x: P.x,
        y: P.y,
        vy: P.vy,
        ground,
        vehicle,
        hull,
        eject,
        repair,
        armor,
        gun,
        ammo,
        air: boost,
        recoil,
        shots,
        hit,
        grenades,
        chosen,
        unlocked,
        bomb,
        shield: cover,
        smoke,
        bait,
        raid,
        lootX,
        stops,
        ally,
        escort,
        scout,
        scoutX,
        scoutY,
        scoutCall,
        escortX: escortX(),
        ambushX: ambushX(),
        ambushY: ambushY(),
        rescues,
        rescueDrop,
        food,
        prop,
        scenery,
        broken,
        flood,
        forced,
        ramp,
        fire,
        quiet,
        stealth,
        zone,
        climb,
        hang,
        duck,
        slash,
        kills,
        drone,
        sentry,
        bolt,
        ambush,
        mortar,
        windup,
        checkpoint,
        course: layout.name,
        train: railTime(),
        barrier: railHit,
        tunnel: railLow(),
        armory,
        armoryX,
        armoryY,
        claimed,
        prize: dropPrize,
        fallen,
        strafe,
        lock,
        hold,
        route,
        crumble,
        raft,
        used,
        precision,
        modules,
        elapsed,
        distance,
        boss,
        attack,
        warning,
        lift,
        weakX: partX(),
        weakY: partY(),
        fin,
        rankText,
        grade,
        points,
        fast,
        timeBest,
        escape: escape.stats(),
        target: rd.target.es,
        ration,
        rackX,
        airRaid,
        bird,
        birdY,
        courier,
        key,
        alarm,
        gradeTime: endTime,
        caption: lastCall,
        robots: rb.map((e) => ({
          x: e.x,
          y: e.y,
          word: e.w.es,
          delay: e.delay,
          dead: e.dead,
        })),
        rb: rb.map((e) => [e.w.es, Math.round(e.x), e.dead > 0]),
        bullets: bullets
          .filter((b) => b.ttl > 0)
          .map((b) => [b.x, b.y, b.vx, b.vy]),
      }),
      solve() {
        bot = true;
        if (fin) return fin === 1 ? escape.target() : undefined;
        if (fallen > 0 || cool > 0 || lock > 0) return;
        if (boss) {
          if (boss !== 2 && vulnerability()) return { x: partX(), y: partY() };
          return;
        }
        const t = rb.find(
          (e) =>
            !e.dead &&
            e.delay <= 0 &&
            e.w.id === rd.target.id &&
            e.x < 665 &&
            e.x > 173,
        );
        if (t) return { x: Math.min(655, t.x), y: t.y - 118 };
      },
    };
  },
});
