import { drawArt } from "./art";
import { paintHero, paintActivity, type ActivitySheet, paintWalk, POSES as P, running, type HeroLook, type HeroPose } from "./hero";
import { ease, handAction, objectCell } from "./handActions";
import { isVocabularyScene, type Action, type original } from "./actionWords";

type Scene = Exclude<Action, (typeof original)[number]>;
type ObjectName = Parameters<typeof objectCell>[0];
const open: HeroPose = { view: "act", f: 4 };
const arc = (f: number) => Math.sin(Math.PI * f);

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
    // Change pose and held object together, including the passing pose.
    const phase = u < 0.24 ? 0 : u < 0.44 ? 1 : u < 0.62 ? 2 : 3;
    pilgrim([P.dig, P.lift, P.pull, P.carry][phase], x);
    art(thing, x + [26, 27, 27, 0][phase], [-25, -50, -83, -149][phase], phase === 3 ? 57 : 47);
  }
  // The painted hand and prop share the same frame and pivot. Contact
  // cannot drift with playback rate, direction, scale or screen density.
  function pose(sheet: ActivitySheet, frame: number, x = 0, y = 0, angle = 0, scale = 1) {
    g.save();
    g.translate(x, y);
    g.rotate(angle);
    g.scale(scale, scale);
    if (!paintActivity(g, look, sheet, frame)) ready = false;
    g.restore();
  }
  function stride(x: number, cycles: number) {
    const cycle = strides[look.who];
    const frame = cycle[Math.floor((cycles % 1) * cycle.length)];
    g.save();
    g.translate(x, 0);
    if (!paintWalk(g, look, look.who === "boy" && frame === 0 && cycles >= 1 ? 3 : frame, time)) ready = false;
    g.restore();
  }
  // Each row contains the same painted scene before and after contact.
  // Keep both frames on a single scale and baseline. Leave time to see
  // the result. Travel only moves a whole painting, never its tool alone.
  const after = Number(u >= 0.43);
  switch (word) {
    case "brotar":
    case "florecer": {
      const index = u < 0.21 ? 0 : u < 0.41 ? 1 : u < 0.62 ? 2 : 3;
      pose("nature", (word === "brotar" ? 0 : 4) + index, 0, 0, 0, 1.45);
      return ready;
    }
    case "crece":
      pose("nature", 2 + after, 0, 0, 0, 1.45);
      return ready;
    case "crecer":
      pose("change", after, 0, 0, 0, 1.45);
      return ready;
    case "fuga":
      pose("change", 2 + after, 0, 0, 0, 1.43);
      return ready;
    case "cura":
      pose("change", 4 + after, 0, 0, 0, 1.47);
      return ready;
    case "repara":
      pose("change", 6 + after, 30 * beat(0.43, 0.85) - 15, 0, 0, 1.42);
      return ready;
    case "rema":
      pose("friends", Number((2 * u) % 1 >= 0.44), 42 * travel - 21, -8, 0, 1.39);
      return ready;
  }
  if (isVocabularyScene(word)) {
    // Vocabulary cards use the same stage, player, gestures, props and clock.
    const t = beat(0.09, 0.86),
      reach = beat(0.15, 0.44),
      lift = beat(0.44, 0.74);
    const bounce = Math.abs(wave),
      lean = reach - beat(0.66, 0.92);
    const run = step,
      greet = { ...P.wave, wave: time };
    // Swap each pair on contact, then hold the result for recognition.
    const contact = Number(u > 0.44),
      twice = Number((u * 2) % 1 > 0.48);
    function speech(x: number, y: number, symbol: string, f: number) {
      art("e-bubble", x, y, 82, 0, f);
      art(symbol, x, y - 3, 40, 0, f);
    }
    switch (word) {
      case "esconder":
        // One registered background. Hold the peek for the last 1.5 seconds.
        if (look.who === "girl") pose("pastime", Number(u >= 0.375), 0, 29, 0, 1.74);
        else pose("pastime", after, 0, 0, 0, 1.42);
        break;
      case "bañar":
      case "desayunar":
      case "almorzar":
        pose("pastime", { bañar: 2, desayunar: 4, almorzar: 6 }[word] + after, 0, 0, 0, 1.42);
        break;
      case "coser":
      case "inflar":
      case "atar":
      case "arrastrar":
        pose("craft", { coser: 0, inflar: 2, atar: 4, arrastrar: 6 }[word] + after, 0, 0, 0, 1.44);
        break;
      case "abrazar":
      case "besar":
      case "gritar":
        pose("friends", { abrazar: 2, besar: 4, gritar: 6 }[word] + after, 0, 0, 0, 1.44);
        break;
      case "sonreír":
      case "estornudar":
      case "soplar":
      case "susurrar":
        pose("voice", { sonreír: 0, estornudar: 2, soplar: 4, susurrar: 6 }[word] + after, 0, 0, 0, 1.42);
        break;
      case "orar":
        obj("cruz", 69, -118, 86);
        pilgrim(u < 0.2 ? P.idle : P.kneel, -23, 0, 1, 0.09 * lean);
        break;
      case "escribir":
        pose("daily", 4 + contact);
        break;
      case "dibujar":
        pose("hobby", contact, 0, 0, 0, 1.18);
        break;
      case "recortar":
        pose("hobby", 2 + contact);
        break;
      case "limpiar":
        pose("hobby", 4 + contact, 0, 0, 0, 1.15);
        break;
      case "clavar":
        pose("hobby", 6 + twice);
        break;
      case "peinar":
        pose("care", twice);
        break;
      case "oler":
        pose("care", 2 + contact, 0, 0, 0.03 * lean);
        break;
      case "lavarse":
        pose("care", 4 + twice);
        break;
      case "acariciar":
        pose("care", 6 + twice);
        break;
      case "cocinar":
        pose("kitchen", twice, 0, 0, 0.023 * wave);
        break;
      case "freír":
        pose("kitchen", 2 + Number((u * 2) % 1 > 0.63));
        break;
      case "batir":
        pose("kitchen", 4 + Number((u * 3) % 1 > 0.5), 0, 0, 0.03 * wave);
        break;
      case "cortar":
        pose("kitchen", 6 + contact);
        break;
      case "pescar":
        pose("sport", contact, 0, 0, 0, 1.18);
        break;
      case "patear":
        pose("sport", 2 + contact, -24 + 57 * t, 0, 0, 1.12);
        break;
      case "entrenar":
        pose("sport", 4 + twice);
        break;
      case "fotografiar":
        pose("sport", 6 + contact);
        shine(2, -121, 0.52);
        break;
      case "cosechar":
        pose("work", 4 + contact, 0, 0, 0, 1.26);
        break;
      case "bailar": {
        pose("school", 4 + (Math.floor(u * 8) % 4), 21 * wave, -5 * bounce, 0, 1.06);
        obj("musica", 89, -154 + 12 * wave, 51, 0.14 * wave);
        break;
      }
      case "celebrar":
        obj("pastel", 86, -41, 82);
        pose("feel", 6 + contact, -27, -35 * arc(lift));
        art("e-sparkles", 64, -170, 72, wave, bounce);
        break;
      case "jugar": {
        const f = (1 - Math.cos(u * Math.PI * 2)) / 2;
        companion(f > 0.7 ? P.lift : P.push, 85);
        pilgrim(f < 0.3 ? P.lift : P.push, -85);
        obj("pelota", -52 + 104 * f, -47 - 79 * arc(f), 38, 5 * f);
        break;
      }
      case "rodar":
        pilgrim(u < 0.33 ? P.dig : P.lift, -76, 0, 1, 0.13 * lean);
        obj("pelota", -45 + 141 * beat(0.26, 0.9), -25, 53, 6 * t);
        break;
      case "competir":
      case "terminar":
      case "parar":
      case "apurarse": {
        const stop = word === "parar",
          fast = word === "apurarse",
          race = word === "competir";
        const f = beat(0.02, fast ? 0.61 : stop ? 0.52 : 0.81);
        if (race) pilgrim(run, -84 + 127 * t, -54, 1, 0, 0.72, true);
        if (stop) art("r-signalred", 79, -103, 85);
        else if (fast) obj("el_reloj", 82, -167, 68, 0.15 * wave);
        else art("e-finish", 65, -87, 172);
        pilgrim(
          f < 1 ? run : stop ? P.idle : fast ? P.crouch : P.cheer,
          -91 + (stop ? 103 : 165) * f,
          0,
          1,
          stop ? -0.14 * arc(lift) : 0,
          race ? 0.76 : 0.9,
        );
        break;
      }

      case "despedirse":
        companion(greet, 73);
        pilgrim(u < 0.36 ? greet : walk, -27 - 71 * beat(0.36, 0.92), 0, u < 0.36 ? 1 : -1);
        break;
      case "despacio":
        obj("caracol", 78, -20, 53);
        stride(-85 + 94 * u, u);
        break;
      case "acelerar":
        obj("arbol", 100 - 230 * u * u, -90, 153);
        pose("ride", 0, -65 + 148 * u * u, 0, -0.08 * lean, 1.04);
        break;
      case "escalar":
        art("r-mount", 24, -103, 212);
        pilgrim(Math.floor(t * 7) % 2 ? P.climbA : P.climbB, -57 + 52 * t, -98 * t, 1, 0.09, 0.78);
        break;
      case "tropezar":
      case "resbalar": {
        const slip = word === "resbalar";
        if (slip) obj("hielo", 22, -13, 83);
        else art("rock", 0, -12, 31);
        pilgrim(
          u < 0.4 ? walk : u < 0.68 ? P.hurt : P.sit,
          -98 + 78 * reach + 68 * lift,
          -16 * arc(lift),
          1,
          (slip ? -0.64 : 0.64) * arc(lift),
        );
        break;
      }
      case "acampar":
        art("e-camp", 45, -98, 130);
        pilgrim(P.sit, -76, 0, 1, 0.05 * wave);
        art("campfire", 24, -11, 56, 0.09 * wave);
        break;
      // Four pairs from the family's expression sheets.
      case "reír":
        pose("express", bounce > 0.6 ? 1 : 0, 0, -3 * bounce, 0.03 * wave);
        break;
      case "llorar":
        pose("express", 2 + (lean > 0.5 ? 1 : 0), 0, -1.3 * bounce);
        break;
      case "aplaudir":
        pose("express", Math.sin(u * Math.PI * 10) > 0.25 ? 7 : 6, 0, -2 * bounce);
        break;
      case "consolar":
        pose("kind", contact, 0, 0, 0, 1.18);
        art("pwheart", 56, -194, 43, 0, lift);
        break;
      case "acostarse":
        obj("luna", 73, -178, 58);
        pose("feel", 4 + contact, 0, -10, 0, 1.42);
        break;
      case "desmayarse":
        if (u < 0.51) pose("feel", 2, 31, 0, -0.86 * beat(0.27, 0.52));
        else pose("feel", 3, 0, 0, 0, 1.32);
        break;
      case "soñar":
      case "dormir": {
        obj("almohada", -50, -38, 95);
        pose("express", u < 0.51 ? 4 : 5, 0, -6, -0.016 * wave);
        if (word === "soñar") {
          art("e-think", -9, -149, 124, 0, lean);
          art("e-rocket", -3, -157 + 7 * wave, 63, 0.1 * wave, lean);
        } else obj("luna", 76, -158, 64, 0.08 * wave);
        break;
      }
      case "levantarnos":
        companion(u < 0.25 ? P.sit : u < 0.55 ? P.crouch : P.idle, 64);
        pilgrim(u < 0.31 ? P.sit : u < 0.56 ? P.crouch : P.idle, -56);
        break;

      case "fruto":
        obj("arbol", 52, -100, 192);
        pilgrim(P.point, -54, 0, 1, 0.08 * wave);
        for (let i = 0; i < 3; i++) art("apple", 21 + i * 32, -126 - 21 * (i % 2), 36, 0, beat(0.14 + i * 0.17, 0.47 + i * 0.17));
        break;
      case "amanecer":
      case "anochecer": {
        const dawn = word === "amanecer",
          f = dawn ? t : 1 - t;
        if (f < 1) obj("luna", 82, -183, 57, 0, 1 - f);
        obj("sol", 26, -67 - 124 * f, 83, 0.22 * t, f);
        art("r-mount", 25, -69, 155);
        pilgrim(f < 0.35 ? P.sit : P.point, -72, 0, 1, 0.035 * wave, 0.78);
        break;
      }
      case "llover":
      case "nevar": {
        const rain = word === "llover";
        if (rain) pilgrim(P.crouch, -10, 0, 1, 0.03 * wave);
        else pose("hand", 5);
        for (let i = 0; i < 9; i++) {
          const a = (u * (rain ? 4 : 2) + i * 0.38) % 1;
          if (rain) obj("gota", -108 + i * 27, -177 + 185 * a, 21, 0, 0.92);
          else art("snowball", -108 + i * 27 + 6 * wave, -177 + 185 * a, 18, 0, 0.95);
        }
        art("cloudy", 0, -198, 155, 0, 1, true);
        break;
      }
      case "frío":
        pose("hand", 5, 2 * Math.sin(u * 72));
        obj("nieve", 80, -42, 82);
        art("snowpine", -84, -70, 146);
        break;
      case "sudar":
        pilgrim(P.idle, 0, 0, 1, 0.024 * wave);
        drops(21, -128, 44);
        drops(-20, -123, 35);
        obj("sol", 89, -174, 78);
        break;
      case "asustar":
        art("e-ghost", 110 - 42 * reach, -102 - 9 * wave, 119, 0, reach);
        pose("feel", contact, -29 - 28 * lift, -24 * arc(lift));
        break;
      case "saludar": {
        // Both hands stay on the same point during the handshake.
        const x = 30 + 43 * (1 - reach),
          y = 2 * lift * wave;
        pilgrim(P.pull, -x, y);
        pilgrim(P.pull, x, y, -1, 0, 1, true);
        break;
      }
      case "entrevistar":
        companion(u < 0.48 ? P.idle : P.throw, 72);
        pose("hand", 0, -56);
        speech(u < 0.48 ? -42 : 57, -181, u < 0.48 ? "e-question" : "apple", 1);
        break;
      case "preguntar":
        pose("teach", contact, 0, 0, 0, 1.23);
        break;
      case "explicar":
        pose("teach", 2 + contact, 0, 0, 0, 1.35);
        break;
      case "responder":
        // Offer to answer briefly, then hold the spoken answer and check.
        pose("kind", 4 + Number(u >= 0.36), 0, 0, 0, 1.27);
        break;
      case "malabares":
        pilgrim(open);
        for (let i = 0; i < 3; i++) {
          const f = (2 * u + i / 3) % 1;
          art(["ballgreen", "ballblue", "ballred"][i], -49 + 98 * f, -99 + 15 * f - 98 * arc(f), 38);
        }
        break;
      default: {
        const missing: never = word;
        return missing;
      }
    }

    return ready;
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
    case "camina":
      stride(-88 + 176 * u, u * 2);
      break;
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
    case "frena":
    case "maneja": {
      const stop = word === "frena";
      // The stop sign stays put. Coasting ends well before the obstacle.
      const braking = 1 - (1 - Math.min(1, u / 0.54)) ** 2;
      if (stop) {
        art("r-signalred", 105, -100, 92);
        art("r-fence", 110, -29, 58, 0, 1, true);
        pose("ride", 0, -104 + 90 * braking, 0, 0.048 * Math.sin(Math.PI * beat(0.37, 0.58)), 1.03);
        art("dustpile", -104, -11, 30, 0, beat(0.23, 0.36) - beat(0.45, 0.59));
      } else {
        obj("arbol", 118 - 235 * u, -100, 160);
        pose("ride", 0, -47 + 94 * u, -2 * Math.abs(wave), 0, 1.19);
      }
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
        pose("kind", 2 + Number(u > 0.44), 0, 0, 0, 1.2);
      }
      break;
    }
    case "busca":
    case "escucha": {
      if (word === "busca") {
        pose("hand", 2 + Number(u > 0.54), 0, 0, 0.024 * wave);
      } else if (word === "escucha") {
        art("bell", 81, -111, 71, 0.32 * wave);
        pilgrim({ ...P.wave, listen: reach }, -39, 0, 1, 0.16 * reach);
      }
      break;
    }
    case "di":
    case "habla": {
      const two = word === "habla";
      if (two) companion(u > 0.53 ? P.throw : P.idle, 84);

      if (two) pilgrim(u < 0.51 ? P.throw : P.idle, -55, 0, 1, 0.03 * wave);
      else pose("hand", 0, -43, 0, 0.035 * wave);
      art("e-bubble", two && u > 0.53 ? 53 : -23, -184, 75, 0.08 * wave);
      // In a conversation the reply changes. In repite the same star returns.
      const reply = two && u > 0.53;
      art(reply ? "ballblue" : "apple", reply ? 53 : -23, -184, 40, 0.11 * wave);
      break;
    }
    case "alimenta": {
      pose("garden", 4 + Number(u > 0.44));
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
      const receive = pass > 0.79;
      const send = pass < 0.21;
      pilgrim(receive ? P.pull : P.push, 78 - 11 * Math.sin(Math.PI * pass), 0, -1, 0, 1, true);
      pilgrim(send ? P.pull : P.push, -78 + 11 * Math.sin(Math.PI * pass));
      if (word === "dale") obj("regalo", -50 + 98 * pass, -82, 68);
      else
        art(
          word === "paga" ? "coin" : word === "entrega" ? "letter" : giveBack ? "e-teddy" : share ? "apple" : "ballblue",
          -50 + 98 * pass,
          -82,
          47,
        );
      if (swap || word === "paga") {
        art("r-stump", 0, -20, 76);
        art(swap ? "ballred" : "apple", 24 - 48 * lift, -61, 39);
      }
      if (share) art("apple", -65, -22, 42);
      break;
    }
    case "ponte": {
      pose("hand", 6 + Number(u > 0.42));
      break;
    }
    case "muestra":
    case "alcanza":
    case "cuelga": {
      if (word === "muestra") {
        pilgrim(P.push, -39, 0, 1, -0.17 * reach);
        obj("trofeo", 31 - 16 * reach, -100 - 9 * reach, 67);
        shine(47, -142);
      } else if (word === "alcanza") {
        art("apple", 49, -190, 48);
        pilgrim(lift === 1 ? P.point : P.rise, -41 + 40 * reach, -34 * lift);
        shine(71, -174);
      } else {
        pose("work", 2 + Number(u > 0.46), 0, 0, 0, 1.2);
      }
      break;
    }
    case "lee":
    case "sella":
    case "envía": {
      if (word === "lee") {
        pilgrim(P.sit, -21, 0, 1, 0.04 * wave);
        obj("libro", 11, -61, 94, -0.04 * wave);
      } else if (word === "envía") {
        art("e-mailbox", 78, -68, 135);
        pilgrim(P.push, -87 + 42 * reach);
        art("letter", -25 + 64 * reach, -94, 48, 0, 1 - lift);
      } else if (word === "sella") {
        art("r-stump", 45, -28, 65);
        art("letter", 44, -64, 41);
        const press = reach - beat(0.52, 0.8);
        pilgrim(P.push, -21, 0, 1, -0.38 + 0.4 * press);
        obj("sello", -2 + 40 * press, -105 + 23 * press, 51);
        shine(59, -82);
      }
      break;
    }
    // Outdoor scenes. Only use pieces of the existing painted objects.
    case "riega":
      pose("garden", Number(u > 0.48));
      break;
    case "planta":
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
      } else {
        art("dustpile", 53, -19, 49);
        art("campfire", 53, -43, 97, 0, 1 - lift);
      }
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
    case "rescata":
    case "libera": {
      if (word === "protege") {
        obj("perro", -91, -31, 69);
        pilgrim(P.push, -43);
        obj("el_escudo", 17, -81, 112);
        const x = beat(0.07, 0.49) - beat(0.49, 0.83);
        art("rock", 124 - 68 * x, -86 - 23 * wave, 37, 7 * u);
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
    case "explota": {
      // Only the object appears in either frame of this particular verb.
      const pop = beat(0.45, 0.53);
      art("bomb", 0, -89, 154, 0, 1 - pop);
      art("e-boom", 0, -89, 92 + 110 * pop, 0, pop - 0.4 * beat(0.84, 1));
      break;
    }
    case "activa":
      pilgrim(u < 0.58 ? P.lift : P.cheer, -51);
      art("lever", -11, -41, 77, 0.56 * reach);
      art("e-bulb", 72, -113, 96, 0, 0.16 + 0.84 * reach);
      break;
    case "golpea":
    case "rompe":
    case "usa": {
      const breakIt = word === "rompe",
        v = breakIt ? 1 - reach : 1 - Math.abs(wave);
      const x = v < 0.49 ? 0 : 19,
        y = v < 0.49 ? -52 : -102;
      pilgrim(v < 0.49 ? P.lift : P.push, -49, 0, 1, 0.08 * v);
      if (word === "golpea") art("bell", 77, -55, 95, 0.32 * wave);
      else if (word === "usa") {
        art("r-stump", 44, -23, 53);
        art("e-screw", 54, -82 + 28 * travel, 41, -0.77);
      } else {
        art("log", 58, -36, 120, 0, 1 - lift, true);
        art("logcrack", 58, -36, 120, 0, lift, true);
      }
      art("mkhammer", x, y, 89, 0.84 - 0.88 * v);
      break;
    }
    // Other illustrated orders in the spoken instruction dictionary.
    case "inclínate":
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
      pose("work", Number(u > 0.42));
      obj("nieve", 89, -29, 74);
      break;
    }
    case "come":
    case "bebe":
    case "llama":
    case "cenar": {
      const base = { come: 0, bebe: 2, llama: 4, cenar: 6 }[word];
      const dinner = word === "cenar",
        phone = word === "llama";
      const raised = phone ? u > 0.22 && u < 0.93 : (2 * u) % 1 > 0.39;
      pose("meal", base + Number(raised), dinner ? -22 : 0, 0, 0.021 * wave, 1.15);
      if (dinner && look.who === "girl") obj("luna", 80, -160, 61);
      break;
    }
    case "respira": {
      const exhale = beat(0.44, 0.91);
      // Raise the chest on the inhale, keeping the feet planted.
      const chest = beat(0.04, 0.43) - exhale;
      g.save();
      g.scale(1, 1 + 0.038 * chest);
      pose("wash", u < 0.46 ? 6 : 7, -18, 0, -0.042 * chest, 1.15);
      g.restore();
      if (look.who === "girl")
        art("cloudy", 4 + 89 * exhale, -139 - 12 * exhale, 11 + 26 * exhale, 0, 0.82 * (beat(0.47, 0.56) - beat(0.72, 0.91)));
      break;
    }
    case "lava":
      pose("wash", Number(look.who === "boy" ? u > 0.61 : (u * 3) % 1 > 0.47), 0, 0, 0.024 * wave, 1.12);
      break;
    case "moja":
      pose("wash", u < 0.34 ? 4 : 5, 0, 0, 0, 1.12);
      if (u > 0.34 && look.who === "girl") drops(17, -39, 20);
      break;
    case "seca":
      if (look.who === "boy") {
        pose("wash", 2 + Number(u > 0.5), 0, 0, 0, 1.12);
        break;
      }
      obj("sol", 70, -184, 52, 0.12 * wave);
      pose("daily", Number(u > 0.5), 0, 0, 0, 1.04);
      break;
    case "mira":
      pose("daily", 2 + Number(u > 0.43), -26);
      art("star", 95, -151 - 18 * reach, 46, 0.2 * wave);
      break;
    case "pinta":
      pose("daily", 6 + Number(u > 0.49));
      break;
    case "corrige":
    case "completa":
      pose("school", (word === "corrige" ? 2 : 0) + Number(u > 0.48), 0, 0, 0, 1.32);
      shine(94, -149, 0.53);
      break;
    case "canta":
    case "repite": {
      if (word === "canta") {
        pose("hand", Number((u * 2) % 1 > 0.5), -30, 0, 0.05 * wave);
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
    case "hunde": {
      pilgrim(P.push, -55, 0, 1, 0.13 * wave);
      art("rock", 38, -77 + 110 * travel, 78, 0, 1 - lift);
      for (const i of [-1, 0, 1]) obj("ola", 91 * i, 24 + 6 * wave, 81, 0, 0.79);
      break;
    }
    case "aprende":
    case "descubre": {
      if (word === "aprende") {
        pilgrim(P.sit, -28, 0, 1, 0.06 * wave);
        obj("libro", 9, -57, 83);
        art("e-bulb", 42, -150, 61, 0.12 * wave, lift);
      } else if (word === "descubre") {
        art("gemred", 58, -41, 59);
        art("rock", 61 + 48 * reach, -57, 107, 0, 1 - lift);
        pilgrim(P.lift, -35 + 25 * reach);
        shine(57, -76);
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
      const hand = 28 - 64 * f;
      if (f < 0.13) pilgrim(P.lift, hand - 28);
      else pilgrim(P.push, hand - 55, 0, 1, 0.11 * (1 - f));
      art("chestopen", 47, -53, 109);
      art("gemblue", hand, -54 - 37 * ease(f, 0, 0.22), 41, 0, ease(f, 0, 0.16));
      break;
    }
    case "reúne":
    case "reúnete": {
      if (word === "reúnete") {
        companion(walk, 99 - 52 * travel);
        pilgrim(walk, -99 + 52 * travel);
      } else {
        pose("garden", 6 + Number(u > 0.5));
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
