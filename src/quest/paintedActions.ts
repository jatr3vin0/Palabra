import { drawArt } from "./art";
import { paintHero, paintWalk, POSES as P, running, type HeroLook, type HeroPose } from "./hero";
import { ease, handAction, objectCell } from "./handActions";
import type { Action, original } from "./actionWords";

type Scene = Exclude<Action, (typeof original)[number]>;
type ObjectName = Parameters<typeof objectCell>[0];
const front: HeroPose = { view: "front", f: 1 };
const back: HeroPose = { view: "rear", f: 8 };
// The two sheets place the passing feet in different cells.
// Two strides per crossing, with opposite arms leading on the return step.
const strides = { boy: [0, 0, 2, 2, 2, 4, 1, 1, 4, 5, 5, 5], girl: [0, 1, 2, 4, 3, 4, 5, 1] };

// Coordinates are relative to the pilgrim's feet, with 150 units from sole to crown.
// Both the game art and the vocabulary objects are original painted images.
export function paintScene(g: CanvasRenderingContext2D, word: Scene, look: HeroLook, time: number) {
  if (word === "abre" || word === "barre" || word === "toca" || word === "cierra") return handAction(g, word, look, time);
  const u = (time % 2.4) / 2.4,
    beat = (a: number, b: number) => ease(u, a, b);
  const travel = beat(0.1, 0.86),
    reach = beat(0.2, 0.53),
    lift = beat(0.4, 0.72),
    wave = Math.sin(u * Math.PI * 4);
  const step = running(time),
    walk = running(time * 0.52);
  let ready = true;
  function pilgrim(p: HeroPose, x = 0, y = 0, face = 1, tilt = 0, scale = 1, other = false) {
    g.save();
    g.translate(x, y);
    g.rotate(tilt);
    g.scale(scale * face, scale);
    const who = other
      ? {
          ...look,
          who: look.who === "girl" ? ("boy" as const) : ("girl" as const),
        }
      : look;
    if (!paintHero(g, p, who, time, true)) ready = false;
    g.restore();
  }
  function art(name: string, x: number, y: number, h: number, rot = 0, alpha = 1, wide = false) {
    if (!drawArt(g, name, x, y, h, { rot, alpha, wide })) ready = false;
  }
  function obj(name: ObjectName, x: number, y: number, h: number, rot = 0, alpha = 1) {
    const image = objectCell(name);
    if (!image) {
      ready = false;
      return;
    }
    g.save();
    g.translate(x, y);
    g.rotate(rot);
    g.globalAlpha *= alpha;
    g.drawImage(image, -h / 2, -h / 2, h, h);
    g.restore();
  }
  function shine(x: number, y: number, start = 0.62) {
    art("e-sparkles", x, y, 38, 0.1 * wave, beat(start, start + 0.08) - beat(start + 0.18, start + 0.33));
  }
  function drops(x: number, y: number, span: number) {
    for (let i = 0; i < 3; i++) {
      const f = (3 * u + i / 3) % 1;
      obj("gota", x + 6 * Math.sin(i * 8), y + span * f, 14, 0, beat(0.19, 0.29) - beat(0.65, 0.76));
    }
  }
  function companion(p: HeroPose, x: number, y = 0, face = -1) {
    pilgrim(p, x, y, face, 0, 0.84, true);
  }
  function gather(thing: string, x: number) {
    const raised = u > 0.58;
    pilgrim(raised ? P.carry : u > 0.32 ? P.lift : P.dig, x, 0);
    art(thing, x + 28 * (1 - lift), -22 - 128 * lift, 47);
  }
  switch (word) {
    // Going somewhere. Keep a fixed landmark so a change of direction is visible.
    case "entra":
    case "sal": {
      const incoming = word === "entra",
        f = incoming ? travel : 1 - travel;
      art("exitdoor", 49, -88, 181);
      g.save();
      g.globalAlpha = 1 - ease(f, 0.76, 1) * 0.96;
      pilgrim(f > 0.68 ? (incoming ? back : front) : walk, -91 + 142 * f, -20 * f, incoming ? 1 : -1, 0, 1 - 0.31 * f);
      g.restore();
      break;
    }
    case "cruza":
      art("bridge", 0, -10, 260, 0, 1, true);
      pilgrim(walk, 190 * travel - 95, -48 - 27 * Math.sin(Math.PI * travel), 1, 0, 0.84);
      break;
    case "camina": {
      const cycle = strides[look.who];
      const phase = (u * 2) % 1;
      g.translate(-88 + 176 * u, 0);
      const frame = cycle[Math.floor(phase * cycle.length)];
      return paintWalk(g, look, look.who === "boy" && frame === 0 && u >= 0.5 ? 3 : frame, time);
    }
    case "avanza":
    case "ve":
    case "ven": {
      const coming = word === "ven",
        d = coming ? 1 - travel : travel;
      if (word === "avanza") {
        art("signpost", -86, -49, 97);
        pilgrim(walk, -57 + 153 * travel);
        break;
      }
      art("r-house", 61, -149, 94);
      pilgrim(running(time * 0.7, coming ? "front" : "rear"), -44 + 68 * d, 5 - 110 * d, 1, 0, 1.17 - 0.7 * d);
      break;
    }
    case "llega":
      art("e-finish", 71, -72, 145);
      pilgrim(travel < 0.8 ? step : P.cheer, -86 + 126 * Math.min(1, travel / 0.8));
      shine(65, -158, 0.73);
      break;
    case "vuelve":
    case "dobla": {
      const right = word === "dobla";
      art(right ? "signpost" : "r-house", -87, -50, 91);
      if (u < 0.51) pilgrim(walk, -49 + 104 * beat(0, 0.5));
      else if (right) pilgrim(running(time * 0.6, "rear"), 55, -99 * beat(0.5, 1), 1, 0, 1 - 0.45 * beat(0.5, 1));
      else pilgrim(step, 55 - 105 * beat(0.51, 0.96), 0, -1);
      break;
    }
    case "huye":
    case "persigue": {
      const chasing = word === "persigue",
        x = (chasing ? -76 : 13) + 80 * travel;
      pilgrim(step, x, 0);
      if (chasing) art(u % 0.2 < 0.1 ? "butterfly1" : "butterfly2", x + 91, -112 + 25 * wave, 48);
      else art("wasp1", x - 104, -100 + 24 * wave, 66);
      break;
    }
    case "guía":
    case "sigue":
    case "acompaña": {
      const first = word === "guía",
        side = word === "acompaña";
      const x = -43 + 86 * travel;
      companion(walk, x + (first ? -51 : side ? 42 : 54), side ? -28 : 0, 1);
      pilgrim(first && u < 0.32 ? P.throw : walk, x + (first ? 50 : side ? -34 : -50));
      if (first) art("lamp", x + 83, -68, 56);
      break;
    }
    case "cae": {
      const a = beat(0.22, 0.72);
      art("platwood", -78, -89, 121, 0, 1, true);
      pilgrim(
        !a ? P.idle : a === 1 ? P.sit : P.fall,
        -60 + 108 * beat(0.06, 0.67),
        -108 + 108 * a,
        1,
        -0.39 * Math.sin(a * Math.PI),
        0.87,
      );
      break;
    }
    case "vuela":
    case "aterriza": {
      const land = word === "aterriza",
        x = land ? 0 : -51 + 102 * travel,
        y = land ? -74 + 74 * travel : -42 + 14 * wave;
      art("cloudy", land ? -85 : 78 - 156 * travel, -141, 41);
      if (land) art("platgrass", 0, 10, 174, 0, 1, true);
      pilgrim(land && travel === 1 ? P.land : P.carry, x, y, 1, 0, 0.83);
      art("hangglider", x, y - 125, 184, 0, land ? 1 - beat(0.85, 0.99) : 1, true);
      break;
    }
    case "nada":
    case "bucea": {
      const dive = word === "bucea",
        v = beat(0.25, 0.79);
      if (dive) {
        art("platwood", -84, -69, 108, 0, 1, true);
        pilgrim(!v ? P.crouch : P.carry, -71 + 110 * v, -85 + 24 * v - 44 * Math.sin(v * Math.PI), 1, v * 2.62, 0.76);
      } else pilgrim(u % 0.25 < 0.12 ? P.climbA : P.climbB, -104 + 88 * travel, -27 + 7 * wave, 1, 1.34);
      for (let i = -1; i <= 1; i++) obj("ola", i * 90, 4 + 6 * Math.sin(14 * u + i), 104, 0, 0.91);
      break;
    }
    case "patina":
    case "desliza": {
      const skating = word === "patina",
        x = -76 + 154 * travel;
      if (skating) art("platsnow", 0, 14, 238, 0, 1, true);
      pilgrim(skating ? walk : P.slide, x, -4, 1, skating ? 0.06 * wave : 0);
      if (skating) for (const j of [-1, 1]) obj("patin", x + j * (19 + 6 * wave), -7, 42);
      break;
    }
    case "balancéate": {
      const a = 0.59 * Math.cos(2 * Math.PI * u);
      g.save();
      g.translate(0, -221);
      g.rotate(a);
      art("ropevine", 0, 55, 114);
      pilgrim(P.climbA, -31, 213);
      g.restore();
      break;
    }
    case "frena": {
      const f = 1 - (1 - beat(0.06, 0.5)) ** 2;
      pilgrim(P.sit, -70 + 111 * f, -30, 1, 0.23 * (beat(0.36, 0.5) - beat(0.55, 0.67)));
      obj("carro", -70 + 111 * f, -40, 119);
      art("dustpile", -34, -9, 32, 0, beat(0.39, 0.51) - beat(0.56, 0.8));
      break;
    }
    // A person and a moving object. Contact happens before any change in velocity.
    case "atrapa":
    case "esquiva":
    case "rebota":
    case "pasa": {
      const dodge = word === "esquiva",
        bounce = word === "rebota",
        pass = word === "pasa";
      const a = beat(0.06, 0.56),
        b = beat(0.49, 0.9);
      if (pass) {
        companion(b > 0.86 ? P.pull : P.push, 93);
        pilgrim(b ? P.throw : P.pull, -87);
        art("ballblue", -57 + 122 * b, -80 - 47 * Math.sin(b * Math.PI), 42);
      } else if (bounce) {
        const v = (u * 2) % 1;
        pilgrim(v < 0.41 ? P.push : P.lift, -44);
        art("ballred", 14, -78 + 61 * (1 - Math.abs(v * 2 - 1)) ** 2, 37);
      } else if (dodge) {
        pilgrim(u > 0.26 && u < 0.72 ? P.crouch : P.idle);
        art("ballred", 134 - 268 * travel, -138, 44);
      } else {
        pilgrim(a < 0.94 ? P.push : P.pull, -52);
        art("ballred", 110 - 103 * a - 29 * b, -103 - 42 * Math.sin(Math.PI * a) + 19 * b, 50);
      }
      break;
    }
    case "apunta":
    case "dispara": {
      const shoot = word === "dispara",
        d = shoot ? beat(0.43, 0.76) : 0;
      pilgrim(shoot ? P.push : P.point, -78, 0, 1, shoot ? 0 : 0.3 * reach);
      if (shoot) {
        art("e-bow2", -13, -98, 81, 0.74);
        obj("la_flecha", 1 + 96 * d, -98, 62, 0.79, 1 - beat(0.74, 0.8));
        shine(90, -98, 0.71);
      }
      art(shoot ? "ballred" : "star", 90, shoot ? -98 : -128, 57, 0, 1 - d * 0.75);
      break;
    }
    case "pisa": {
      const v = beat(0.15, 0.61);
      art("plate", 40, -8 + 10 * v, 56);
      pilgrim(v < 0.18 ? P.idle : v < 0.88 ? P.rise : P.land, -58 + 98 * v, -45 * v - 34 * Math.sin(Math.PI * v));
      shine(83, -28);
      break;
    }
    case "mueve":
    case "inclina": {
      const tilt = word === "inclina",
        f = tilt ? reach - beat(0.65, 0.97) : travel;
      pilgrim(P.push, -72 + (tilt ? 0 : 50 * f), 0, 1, tilt ? 0.23 * f : 0);
      art("crate", 35 + (tilt ? 0 : 50 * f), -57, 112, tilt ? 0.53 * f : 0);
      break;
    }
    case "recoge":
      gather("apple", -9);
      break;
    case "lleva": {
      const x = travel * 143 - 71;
      pilgrim(P.carry, x, 2 * wave);
      art("crate", x, -159 + 2 * wave, 64);
      break;
    }
    case "suelta":
    case "deja":
    case "coloca": {
      const drop = word === "suelta",
        leave = word === "deja",
        y = drop ? 0 : leave ? 0 : -48;
      const v = drop ? beat(0.36, 0.61) : beat(0.32, 0.72);
      if (!drop && !leave) art("r-stump", 25, -25, 55);
      pilgrim(
        v < 0.46 ? P.pull : drop ? P.throw : leave && u > 0.7 ? walk : P.lift,
        -27 - (leave ? 66 * beat(0.69, 1) : 0),
        0,
        leave && u > 0.7 ? -1 : 1,
      );
      art(drop ? "ballblue" : leave ? "mkbasket" : "cubered", 3 + (drop ? 34 : 22) * v, -84 + (65 + y) * v, 42);
      break;
    }
    case "une":
    case "añade":
    case "haz": {
      const stack = word !== "une",
        build = word === "haz";
      const n = beat(0.28, 0.68);
      art("cubeblue", 63, -24, 48);
      if (build) art("cubeteal", 63, -70, 48);
      pilgrim(stack ? P.pull : P.dig, stack ? -87 + 109 * n : -71 + 59 * n, 0, 1, stack && build ? -0.21 * n : 0.08);
      art("cubered", (stack ? -48 : -41) + (stack ? 111 : 60) * n, stack ? -84 + (build ? -32 : 14) * n : -24, 48);
      shine(87, build ? -146 : -89);
      break;
    }
    case "elige":
    case "cuenta":
    case "suma": {
      const count = word === "cuenta",
        add = word === "suma",
        n = Math.min(2, Math.floor(u * 3));
      const x = count ? -64 + n * 54 : -37 + 48 * reach;
      pilgrim(P.point, x, 3, 1, -0.16 + 0.24 * reach);
      if (add) {
        art("apple", -71, -188, 46);
        art("e-plus", -21, -188, 32);
        art("apple", 29, -188, 46);
        obj("dos", 88, -185, 52, 0, lift);
      } else
        for (let i = 0; i < 3; i++) {
          const selected = count ? i === n : i === 2;
          art(
            count ? "apple" : ["ballgreen", "ballred", "ballyellow"][i],
            i * 64 - 54,
            -185 - (selected ? 9 * reach : 0),
            44,
            0,
            selected ? 1 : 1 - 0.62 * reach,
          );
          if (count && selected) obj((["uno", "dos", "tres"] as const)[i], 105, -99, 57);
        }
      break;
    }
    // Body language and everyday actions.
    case "espera":
    case "descansa":
    case "prepárate":
    case "despierta": {
      if (word === "espera") {
        pilgrim(P.idle, 0, 0, 1, 0.025 * wave);
        art("e-hourglass", 70, -108, 75, Math.PI * beat(0.64, 0.91));
      }
      if (word === "descansa") {
        obj("arbol", -43, -100, 205);
        pilgrim(P.sit, 23, 0, 1, -0.13 + 0.025 * wave);
      }
      if (word === "prepárate") {
        art("e-finish", 85, -82, 134);
        pilgrim(u < 0.4 ? P.idle : P.crouch, -41, 0, 1, 0.13 * reach);
      }
      if (word === "despierta") {
        obj("cama", 35, -43, 120);
        obj("el_reloj", -88, -74, 60, wave * 0.27);
        pilgrim(u < 0.45 ? P.sit : P.cheer, -12, 0, 1, -0.26 * (1 - reach));
      }
      break;
    }
    case "imita":
    case "ayuda": {
      if (word === "imita") {
        const copy = (n: number) => (n < 0.23 ? P.idle : n < 0.58 ? P.cheer : P.crouch);
        companion(copy(u), -64, 0, 1);
        pilgrim(copy(u - 0.14), 58, 0, -1);
      } else {
        companion(u < 0.38 ? P.sit : u < 0.62 ? P.lift : P.idle, 46);
        pilgrim(u < 0.48 ? P.lift : P.pull, -30 - 13 * lift);
        art("pwheart", 18, -153, 43, 0, lift);
      }
      break;
    }
    case "busca":
    case "mira":
    case "escucha": {
      if (word === "busca") {
        const x = 32 * wave;
        pilgrim(P.lift, x - 57);
        obj("lupa", x - 5, -37, 71, -1.65);
        art("key", 68, -16, 37);
        shine(68, -44, 0.56);
      } else if (word === "escucha") {
        art("bell", 81, -111, 71, 0.32 * wave);
        pilgrim({ ...P.wave, listen: reach }, -39, 0, 1, 0.16 * reach);
      } else {
        pilgrim(P.idle, -63, 0, 1, 0.12 * reach);
        art("e-telescope", 3, -90, 87, -0.06 * wave);
        art("star", 93, -151, 52, 0.23 * wave);
      }
      break;
    }
    case "di":
    case "habla": {
      const two = word === "habla";
      if (two) companion(u > 0.53 ? P.throw : P.idle, 84);

      pilgrim(!two ? P.pull : u < 0.51 ? P.throw : P.idle, -55, 0, 1, 0.03 * wave);
      if (!two) obj("microfono", -23, -99, 60, -0.52 + 0.06 * wave);
      art("e-bubble", two && u > 0.53 ? 53 : -23, -184, 75, 0.08 * wave);
      art("apple", two && u > 0.53 ? 53 : -23, -184, 40, 0.11 * wave);
      break;
    }
    case "come":
    case "alimenta": {
      const feed = word === "alimenta";
      if (feed) obj("conejo", 63, -48, 104);
      pilgrim(feed ? P.lift : P.pull, -37, 0, 1, 0.08 * reach);
      art("apple", -9 + (feed ? 44 : 3) * reach, -82 + (feed ? 24 : -28) * reach, 49 - 33 * lift, -0.32 * reach, 1 - beat(0.7, 0.84));
      break;
    }
    case "paga":
    case "dale":
    case "entrega":
    case "devuelve":
    case "toma":
    case "cambia":
    case "comparte": {
      const take = word === "toma",
        swap = word === "cambia",
        share = word === "comparte",
        giveBack = word === "devuelve";
      const pass = giveBack ? beat(0.05, 0.36) - beat(0.52, 0.94) : take ? 1 - travel : travel;
      companion(pass > 0.6 ? P.pull : P.push, 82);
      pilgrim(pass < 0.35 ? P.pull : P.push, -80);
      if (word === "dale") obj("regalo", -50 + 98 * pass, -82, 68);
      else
        art(
          word === "paga" ? "coin" : word === "entrega" ? "letter" : giveBack ? "e-teddy" : share ? "apple" : "ballblue",
          -50 + 98 * pass,
          -82,
          47,
        );
      if (swap || word === "paga") art(swap ? "ballred" : "apple", 55 - 102 * lift, -41, 39);
      if (share) art("apple", -47, -41, 42);
      break;
    }
    case "ponte": {
      pilgrim(lift === 1 ? front : P.carry, 0);
      obj("sombrero", 0, -195 + 55 * lift, 87, -0.25 + 0.3 * lift);
      break;
    }
    case "muestra":
    case "alcanza":
    case "cuelga": {
      if (word === "muestra") {
        pilgrim(u < 0.35 ? P.lift : P.carry);
        obj("trofeo", 23 * (1 - reach), -53 - 109 * reach, 64);
      } else if (word === "alcanza") {
        art("apple", 49, -190, 48);
        pilgrim(lift === 1 ? P.point : P.rise, -41 + 40 * reach, -34 * lift);
        shine(71, -174);
      } else {
        obj("gancho", 49, -158, 91);
        pilgrim(P.climbA, -64 + 65 * reach);
        obj("mochila", -31 + 77 * reach, -117 + 42 * lift, 82, 0.09 * wave);
      }
      break;
    }
    case "lee":
    case "corrige":
    case "pinta":
    case "sella":
    case "envía": {
      if (word === "lee") {
        pilgrim(P.sit, -21, 0, 1, 0.04 * wave);
        obj("libro", 11, -61, 94, -0.04 * wave);
      } else if (word === "envía") {
        art("e-mailbox", 78, -68, 135);
        pilgrim(P.push, -87 + 42 * reach);
        art("letter", -36 + 85 * reach, -94, 41, 0, 1 - lift);
      } else if (word === "sella") {
        art("r-stump", 45, -28, 65);
        art("letter", 47, -72, 41);
        pilgrim(P.push, -28, 0, 1, -0.32 + 0.36 * (reach - beat(0.52, 0.8)));
        obj("sello", 5 + 28 * (reach - beat(0.52, 0.8)), -138 + 38 * (reach - beat(0.52, 0.8)), 60);
        shine(59, -82);
      } else {
        const paint = word === "pinta";
        art("e-scroll", 65, -92, 150);
        pilgrim(P.push, -63 + 16 * reach, 0, 1, -wave * 0.15);
        if (paint) {
          art("sunflower", 62, -94, 78, 0, travel);
          obj("pincel", 24 - 14 * wave, -92 + 11 * wave, 78, -2.36 - 0.24 * wave);
          obj("pintura", 31, -15, 48);
        } else {
          obj("lapiz", 24, -99 + 12 * wave, 67, -1.85);
          art("e-check", 66, -96, 58, 0, lift);
        }
      }
      break;
    }
    // Outdoor scenes. Only use pieces of the existing painted objects.
    case "planta":
    case "riega":
    case "apaga":
    case "llena": {
      if (word === "planta") {
        art("r-holeground", 28, -12, 87, 0, 1, true);
        pilgrim(P.dig, -21, 0, 1, 0.13 * (reach - lift));
        art("e-herb", 30, -18 - 20 * lift, 35 + 39 * lift, 0, reach);
        break;
      }
      const fire = word === "apaga",
        fill = word === "llena";
      pilgrim(P.pull, -54, 0, 1, 0.16 * reach);
      const tilt = reach - beat(0.61, 0.9);
      obj(fire ? "cubeta" : "jarra", 4, -93, 69, 1.23 * tilt);
      drops(40, -84, 53);
      if (fill) {
        obj("vaso", 47, -28, 73);
        obj("gota", 47, -20, 30, 0, lift);
      } else if (fire) {
        art("dustpile", 53, -19, 49);
        art("campfire", 53, -43, 97, 0, 1 - lift);
      } else obj("flor", 53, -19 - 20 * lift, 46 + 48 * lift);
      break;
    }
    case "enciende":
    case "ilumina": {
      const light = word === "ilumina";
      pilgrim(P.push, -72 + 37 * reach, 0, 1, 0.09 * wave);
      art(light ? "lamp" : "torch", -18 + 43 * reach, -88, 86, light ? 0.13 * wave : reach * 1.98);
      if (light) {
        art("chest", 69, -39, 79, 0, 0.15 + 0.85 * reach);
        shine(63, -94, 0.38);
      } else {
        art("log", 62, -18, 85, 0, 1, true);
        art("campfire", 55, -47, 97, 0, lift);
      }
      break;
    }
    case "protege":
    case "cura":
    case "rescata":
    case "libera": {
      if (word === "protege") {
        obj("perro", -91, -31, 69);
        pilgrim(P.push, -43);
        obj("el_escudo", 17, -81, 112);
        const x = beat(0.07, 0.49) - beat(0.49, 0.83);
        art("rock", 124 - 68 * x, -86 - 23 * wave, 37, 7 * u);
      } else if (word === "cura") {
        obj("perro", 50, -46, 109);
        pilgrim(P.lift, -35);
        art("e-plaster", 5 + 42 * reach, -54, 55, 0.32, 1);
        art("pwheart", 64, -129, 48, 0, lift);
      } else if (word === "rescata") {
        obj("gato", 78 - 82 * lift, -43, 79);
        obj("ola", 74, -7, 110);
        pilgrim(P.pull, -80 + 32 * (reach - lift));
        art("e-lifering", -54 + 127 * reach - 91 * lift, -47, 81);
      } else {
        art("dove1", 46 + 42 * lift, -55 - 133 * lift, 62);
        art("cage", 47, -73, 153, 0, 1 - beat(0.39, 0.62));
        pilgrim(P.push, -80 + 24 * reach);
        art("key", -22 + 41 * reach, -83, 49, 1.1 * reach);
      }
      break;
    }
    case "atrae": {
      pilgrim(P.pull, -59, 0, 1, 0.09 * wave);
      obj("iman", -8, -94, 77, 0.92);
      for (let i = 0; i < 3; i++) art("e-screw", 102 - 83 * beat(0.1 + i * 0.12, 0.54 + 0.12 * i), -51 - 37 * i, 36, 3 * travel);
      break;
    }
    case "activa":
    case "explota": {
      const boom = word === "explota";
      pilgrim(u < 0.58 ? P.lift : boom ? P.hurt : P.cheer, -51);
      art("lever", -11, -41, 77, 0.56 * reach);
      if (boom) {
        art("bomb", 73, -57, 66, 0, 1 - beat(0.44, 0.56));
        art("e-boom", 69, -70, 141, 0, beat(0.47, 0.55) - beat(0.81, 1));
      } else art("e-bulb", 72, -113, 96, 0, 0.16 + 0.84 * reach);
      break;
    }
    case "golpea":
    case "rompe":
    case "repara":
    case "usa": {
      const fix = word === "repara",
        breakIt = word === "rompe",
        v = breakIt ? 1 - reach : 1 - Math.abs(wave);
      const x = v < 0.49 ? 0 : 19,
        y = v < 0.49 ? -52 : -102;
      pilgrim(v < 0.49 ? P.lift : P.push, -49, 0, 1, 0.08 * v);
      if (word === "golpea") art("bell", 77, -55, 95, 0.32 * wave);
      else if (word === "usa") {
        art("r-stump", 44, -23, 53);
        art("e-screw", 54, -82 + 28 * travel, 41, -0.77);
      } else {
        art("log", 58, -36, 120, 0, fix ? lift : 1 - lift, true);
        art("logcrack", 58, -36, 120, 0, fix ? 1 - lift : lift, true);
      }
      art("mkhammer", x, y, 89, 0.84 - 0.88 * v);
      if (fix) shine(68, -80);
      break;
    }
    // Other illustrated orders in the spoken instruction dictionary.
    case "inclínate":
    case "respira":
    case "levántate": {
      if (word === "levántate") pilgrim(u < 0.3 ? P.sit : u < 0.53 ? P.crouch : P.idle);
      else if (word === "inclínate") {
        const lean = reach - beat(0.56, 0.94);
        // Keep the legs planted when bending at the waist.
        for (const upper of [false, true]) {
          g.save();
          g.beginPath();
          g.rect(-150, upper ? -260 : -59, 300, upper ? 202 : 105);
          g.clip();
          if (upper) {
            g.translate(-20, -59);
            g.rotate(lean * 0.89);
            g.translate(20, 59);
          }
          pilgrim(P.idle, -20);
          g.restore();
        }
      } else {
        const breath = (1 - Math.cos(2 * Math.PI * u)) / 2;
        pilgrim(P.idle, 0, 0, 1, -0.08 * breath, 0.96 + 0.06 * breath);
        art("cloudy", 29 + 60 * (1 - breath), -115, 30, 0, 1 - breath);
      }
      break;
    }
    case "trepa":
    case "agarra": {
      const climb = word === "trepa",
        v = climb ? travel : 0;
      art("ropevine", 24, -119, 236);
      const p = Math.floor(time * 4) % 2 === 0 ? P.climbA : P.climbB;
      pilgrim(
        climb ? p : reach === 1 ? P.pull : P.push,
        -7 - (climb ? 0 : 24 * (1 - reach)),
        4 - 75 * v,
        1,
        climb ? 0 : -0.03 * reach,
      );
      break;
    }
    case "abriga": {
      pilgrim(P.idle, 0, 0, 1, 0.025 * wave);
      obj("bufanda", 10 - 9 * reach, -63 - 21 * reach, 53, 0.07 * wave, reach);
      obj("nieve", 89, -107 + 40 * travel, 61);
      break;
    }
    case "bebe":
    case "cenar": {
      const drink = word === "bebe";
      pilgrim(drink ? P.pull : P.sit, -34, 0, 1, drink ? -0.08 * reach : 0.04 * wave);
      if (drink) {
        const pour = reach - beat(0.69, 0.96);
        obj("vaso", 1 - 12 * pour, -87 - 21 * pour, 52, -1.05 * pour);
      } else {
        obj("la_sopa", 31, -42, 89);
        obj("cuchara", 7, -54 + 19 * wave, 47, 0.9);
        obj("luna", 75, -153, 66);
      }
      break;
    }
    case "canta":
    case "llama":
    case "repite": {
      if (word === "llama") {
        pilgrim(P.pull, -15, 0, 1, 0.08 * wave);
        obj("telefono", 15 - 24 * reach, -83 - 22 * reach, 32, -0.25);
      } else if (word === "canta") {
        pilgrim(P.pull, -33, 0, 1, 0.11 * wave);
        obj("microfono", -9 + 11 * wave, -99, 58, -0.67);
        obj("musica", 72, -134 - 24 * wave, 82, 0.12 * wave);
      } else {
        companion(u < 0.5 ? P.throw : P.idle, 73);
        pilgrim(u > 0.5 ? P.throw : P.idle, -77);
        art("e-bubble", u < 0.5 ? 49 : -49, -179, 82);
        art("star", u < 0.5 ? 49 : -49, -179, 45);
      }
      break;
    }
    case "retrocede":
      pilgrim(running(2.4 - u * 2.4), 74 - 148 * travel);
      art("signpost", 96, -63, 94);
      break;
    case "maneja": {
      const x = -70 + 140 * travel;
      pilgrim(P.sit, x, -32 + wave * 3);
      obj("carro", x, -39 + wave * 3, 125);
      break;
    }
    case "rema":
    case "hunde": {
      const row = word === "rema",
        x = row ? -56 + 103 * travel : -55;
      pilgrim(row ? P.pull : P.push, x, row ? -29 : 0, 1, 0.13 * wave);
      if (row) {
        art("e-canoe", x, -26, 176, 0.03 * wave, 1, true);
        obj("remo", x + 35, -56, 125, -0.6 + wave * 0.5);
      } else art("rock", 38, -77 + 110 * travel, 78, 0, 1 - lift);
      for (const i of [-1, 0, 1]) obj("ola", 91 * i, 24 + 6 * wave, 81, 0, 0.79);
      break;
    }
    case "aprende":
    case "descubre":
    case "completa": {
      if (word === "aprende") {
        pilgrim(P.sit, -28, 0, 1, 0.06 * wave);
        obj("libro", 9, -57, 83);
        art("e-bulb", 42, -150, 61, 0.12 * wave, lift);
      } else if (word === "descubre") {
        art("gemred", 58, -41, 59);
        art("rock", 61 + 48 * reach, -57, 107, 0, 1 - lift);
        pilgrim(P.lift, -35 + 25 * reach);
        shine(57, -76);
      } else {
        pilgrim(P.push, -79 + 54 * reach);
        art("e-puzzle", 73, -88, 85, 0, 0.3 + 0.7 * reach);
        art("e-check", 78, -161, 51, 0, lift);
      }
      break;
    }
    case "empieza":
    case "derrota":
    case "gana": {
      if (word === "empieza") {
        art("e-finish", -87, -67, 129);
        pilgrim(u < 0.28 ? P.crouch : step, -59 + 147 * beat(0.28, 0.88));
      } else {
        if (word === "derrota") art("wasp1", 82, -110 + 90 * reach, 69, 3.14 * reach);
        else obj("trofeo", 0, -176, 75, 0, lift);
        pilgrim(u < 0.5 ? P.push : P.cheer, word === "derrota" ? -45 : 0);
        shine(56, -152);
      }
      break;
    }
    case "equilibra":
    case "levanta": {
      if (word === "levanta") {
        gather("rock", 0);
        break;
      }
      art("platwood", 0, -162, 177, 0.15 * wave, 1, true);
      art("ballgreen", 35 * wave, -192 + 4 * wave * wave, 45, wave);
      pilgrim(P.carry, 0, 0, 1, 0.075 * wave);
      break;
    }
    case "extrae":
    case "guarda": {
      const f = word === "guarda" ? 1 - travel : travel;
      pilgrim(f < 0.36 ? P.lift : P.pull, -16 - 52 * f);
      art("chestopen", 47, -53, 109);
      art("gemblue", 43 - 78 * f, -53 - 66 * Math.sin(Math.PI * f) - 25 * f, 44, 0, ease(f, 0, 0.16));
      break;
    }
    case "reúne":
    case "reúnete": {
      if (word === "reúnete") {
        companion(walk, 99 - 52 * travel);
        pilgrim(walk, -99 + 52 * travel);
      } else {
        pilgrim(P.lift, -68 + 50 * travel);
        for (let i = 0; i < 3; i++)
          art("apple", -43 + 54 * i + (65 - 54 * i) * beat(0.11 + i * 0.17, 0.41 + i * 0.17), -26 - 8 * i, 41);
        art("mkbasket", 31, -20, 66);
      }
      break;
    }
    case "enfría":
    case "congela": {
      const freeze = word === "congela";
      pilgrim(P.pull, -46 + 41 * reach, 0, 1, 0.11 * reach);
      obj(freeze ? "vaso" : "la_sopa", 53, -40, 85);
      obj("hielo", freeze ? 51 : 4 + 56 * reach, freeze ? -47 : -95 + 43 * reach, freeze ? 98 : 60, 0, freeze ? lift : 1 - 0.6 * lift);
      if (freeze) obj("hielo", -7 + reach * 47, -88 + 31 * reach, 52, wave * 0.14, 1 - lift);
      break;
    }
    case "seca":
    case "moja":
    case "lava": {
      const dry = word === "seca",
        wet = word === "moja";
      pilgrim(P.lift, -52 + 19 * reach, 0, 1, 0.1 * wave);
      obj("ropa", 41, -35, 86);
      if (dry) obj("toalla", 18 + 19 * wave, -57, 66, 0.21 * wave);
      else if (wet) {
        obj("jarra", 6, -91, 64, 1.25 * reach);
        drops(41, -80, 47);
      } else {
        obj("jabon", 13 + 17 * wave, -53, 46, -0.21 * wave);
        for (let j = 0; j < 4; j++) art("e-bubble", 18 + j * 16, -61 - 58 * ((u * 2 + j / 4) % 1), 28);
      }
      break;
    }
    case "compra":
    case "vende":
    case "pide": {
      const buy = word === "compra",
        ask = word === "pide";
      companion(P.pull, 81);
      pilgrim(ask ? P.point : P.pull, -80, 0, 1, ask ? 0.5 * reach : 0);
      art("r-stump", 16, -31, 82);
      if (ask) {
        art("apple", 41, -96, 52);
        art("e-bubble", -44, -191, 77, 0, reach);
        art("apple", -44, -191, 41, 0, reach);
      } else {
        const v = buy ? 1 : -1;
        art("coin", v * (-47 + 93 * reach), -86 - 26 * Math.sin(Math.PI * reach), 40);
        art("apple", v * (48 - 94 * lift), -69, 47);
      }
      break;
    }
    default: {
      const missing: never = word;
      return missing;
    }
  }
  return ready;
}
