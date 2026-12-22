import type { Dir, GameCtx, Pt } from "../engine";
import type { Word } from "../words";
import { pictogramReady } from "../pictos";
import { arenaWords } from "./arenaWords";
import { glass, line, oval, ring, slab, type G } from "./field";

export const brimstoneOrders = [
  "Activate the named silo and protect the marked district through the split salvo",
  "Load the named battery and intercept the threats to the moving convoy",
  "Arm the named silo, break the outer vents from A and C, then hit the open furnace",
] as const;

const ground = 815, base = 873, recoil = 622;
const gold = "#ffdd92", ice = "#a1fff1", ember = "#ff8060";
const launchX = (slot: number) => 120 + slot * 240;
const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x));
const ventX = (i: number, t: number) => (i ? 535 : 183) + (i ? 26 : -26) * Math.sin(t * 1.45);
const ventY = (i: number) => i ? 453 : 439;
const ovenX = (t: number) => 360 + 58 * Math.sin(t * 1.49);
const furnaceOpen = (t: number) => t % 4.35 > 1.2 && t % 4.35 < 3.13;

type Hit = "none" | "armed" | "burst" | "red" | "wrong" | "scorched" | "lost" | "truck" | "vent" | "strike";
type Comet = Pt & { vx: number; vy: number; target: number; live: boolean; fork: boolean; smart: boolean };
type Round = Pt & { tx: number; ty: number; vx: number; vy: number; battery: number; span: number; time: number; live: boolean };
type Cloud = Pt & { time: number; radius: number; live: boolean; source: number; chain: number; used: boolean };

function label(g: G, text: string, x: number, y: number, color: string, size = 24) {
  g.font = "800 " + size + "px system-ui";
  g.fillStyle = color;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(text, x, y);
}

export function brimstoneSiege(c: GameCtx) {
  const vocabulary = arenaWords(c), words: Word[] = [];
  const thumbnails = new Map<string, HTMLCanvasElement>(), images: (HTMLCanvasElement | undefined)[] = [];
  const aim = { x: 360, y: 521 }, mark = { ...aim };
  const cities = new Uint8Array(3), ammo = new Uint8Array(3), vents = new Uint8Array(2);
  const comets = Array.from({ length: 42 }, (): Comet => ({ x: 0, y: 0, vx: 0, vy: 0, target: 0, live: false, fork: false, smart: false }));
  const rounds = Array.from({ length: 27 }, (): Round =>
    ({ x: 0, y: 0, tx: 0, ty: 0, vx: 0, vy: 0, battery: 0, span: 0, time: 0, live: false }));
  const clouds = Array.from({ length: 57 }, (): Cloud =>
    ({ x: 0, y: 0, time: 0, radius: 0, live: false, source: 0, chain: 0, used: false }));
  let phase = 0, time = 0, order = 0, next = 0, ammoAt = 0, cool = 0, lock = 0, hintFor = 0;
  let called = false, heard = false, armed = false, warning = false, announcedAt = 0, pending: Hit = "none";
  let named = 0, slots = 3, selected = 1, district = 1, body = 0, sent = 0, needed = 0;
  let truckX = 0, convoyHP = 0, escortBlock = 0, reloads = 0, rescue = false;
  let launched = 0, stopped = 0, splits = 0, combos = 0, faults = 0, blocked = 0, cracks = 0;
  const word = () => words[named].es;
  const orderReady = () => heard || time - announcedAt >= 1.42;

  function picture(w: Word) {
    const earlier = thumbnails.get(w.id);
    if (earlier || typeof document === "undefined" || !pictogramReady(w.emoji)) return earlier;
    const card = document.createElement("canvas");
    card.width = 101;
    card.height = 77;
    const g = card.getContext("2d");
    if (!g) return;
    c.item(g, w, w.emoji ? "w2p" : "w2e", 50, 38, 55);
    thumbnails.set(w.id, card);
    return card;
  }
  function announce() {
    order++;
    called = true;
    heard = false;
    announcedAt = time;
    c.setPrompt({ say: word(), es: word(), en: "Choose and fire the station named in Spanish" });
  }
  function reset(stage: number, sequence: number) {
    phase = stage;
    const side = sequence % 2;
    slots = vocabulary.deal(words, stage + 1 - side);
    named = side % slots;
    district = (stage + 1) % 3;
    selected = 1;
    for (let i = 0; i < slots; i++) images[i] = picture(words[i]);
    time = cool = lock = hintFor = sent = escortBlock = reloads = launched = stopped = splits = combos = faults = blocked = cracks = 0;
    ammoAt = 2.8;
    next = 1.75;
    needed = phase === 0 ? 8 : phase === 1 ? 10 : 99;
    body = phase === 2 ? 3 : 0;
    truckX = 62;
    convoyHP = phase === 1 ? 3 : 0;
    rescue = false;
    pending = "none";
    warning = armed = false;
    ammo.fill(4);
    cities.fill(2);
    vents.fill(phase === 2 ? 2 : 0);
    aim.x = 360; aim.y = 521;
    for (const round of rounds) round.live = false;
    for (const cloud of clouds) cloud.live = false;
    for (const comet of comets) comet.live = false;
    announce();
  }
  function takeCall() { const ready = called; called = false; return ready; }
  function takeWarning() { const ready = warning; warning = false; return ready; }
  function acknowledge(version: number) { if (version === order) heard = true; }

  function select(slot: number) {
    if (slot < 0 || slot > 2 || slot === selected) return;
    selected = slot;
    c.sfx("tick");
  }
  function point(x: number, y: number) {
    aim.x = clamp(x, 24, 696);
    aim.y = clamp(y, 264, 795);
  }
  function launch(x = aim.x, y = aim.y) {
    if (lock > 0 || cool > 0 || !ammo[selected]) return;
    point(x, y);
    if (!armed) {
      if (!orderReady() || selected >= slots) return;
      if (selected !== named) {
        faults++;
        lock = .72;
        pending = "wrong";
        announce();
        return;
      }
      armed = true;
      ammo[selected] += 3;
      if (phase === 2) {
        ammo[0] = Math.max(ammo[0], 4);
        ammo[2] = Math.max(ammo[2], 4);
      }
      pending = "armed";
      c.setPrompt({ say: word(), es: word(), en: brimstoneOrders[phase] });
    }
    for (const shot of rounds) {
      if (shot.live) continue;
      shot.x = launchX(selected); shot.y = base;
      shot.tx = aim.x; shot.ty = aim.y;
      shot.span = Math.max(.06, Math.hypot(aim.x - shot.x, aim.y - shot.y) / recoil);
      shot.vx = (aim.x - shot.x) / shot.span; shot.vy = (aim.y - shot.y) / shot.span;
      shot.time = 0; shot.battery = selected; shot.live = true;
      ammo[selected]--;
      launched++;
      cool = .18;
      c.sfx("pop");
      return;
    }
  }
  function down(p: Pt) {
    if (p.y > 881) select(Math.floor(p.x / 240));
    else launch(p.x, p.y);
  }
  function arrow(d: Dir) {
    point(aim.x + (d === "right" ? 53 : d === "left" ? -53 : 0),
      aim.y + (d === "up" ? -51 : d === "down" ? 51 : 0));
  }
  function hint() { hintFor = 3.5; if (!armed) announce(); }
  function spawn(x: number, y: number, target: number, fork: boolean, smart = false) {
    if (target !== 3 && !cities[target]) {
      const live = cities.findIndex(Boolean);
      target = live < 0 ? district : live;
      if (live < 0) cities[target] = 1;
    }
    const speed = phase === 0 ? 145 : phase === 1 ? 151 : 163;
    const destination = target === 3 ? Math.min(666, truckX + (ground - y) * 49 / speed) : launchX(target);
    for (const comet of comets) {
      if (comet.live) continue;
      comet.x = x; comet.y = y; comet.target = target;
      comet.vx = (destination - x) * speed / (ground - y); comet.vy = speed;
      comet.fork = fork; comet.smart = smart; comet.live = true;
      return;
    }
  }
  function deploy(x: number, y: number, source: number) {
    for (const cloud of clouds) {
      if (cloud.live) continue;
      cloud.x = x; cloud.y = y; cloud.source = source;
      cloud.time = cloud.chain = 0; cloud.radius = 18;
      cloud.used = false; cloud.live = true;
      return;
    }
  }
  function refill(i: number, count: number) {
    if (ammo[i] < 7) ammo[i] = Math.min(7, ammo[i] + count);
  }
  function tickConvoy(dt: number) {
    if (phase !== 1 || !armed || convoyHP <= 0 || escortBlock > 0) return;
    const previous = truckX;
    truckX = Math.min(665, truckX + 49 * dt);
    for (let i = 0; i < 3; i++) {
      if (previous >= launchX(i) || truckX < launchX(i)) continue;
      refill(i, 3);
      reloads++;
      c.sfx("tick");
    }
  }
  function step(dt: number): Hit {
    if (!armed) for (let i = 0; i < slots; i++) {
      if (!images[i]) images[i] = picture(words[i]);
    }
    time += dt;
    lock = Math.max(0, lock - dt);
    cool = Math.max(0, cool - dt);
    hintFor = Math.max(0, hintFor - dt);
    escortBlock = Math.max(0, escortBlock - dt);
    point(aim.x + (+c.held("right") - +c.held("left")) * dt * 459,
      aim.y + (+c.held("down") - +c.held("up")) * dt * 459);
    let result = pending;
    pending = "none";
    if (result === "wrong") {
      mark.x = launchX(selected); mark.y = base;
      return result;
    }
    if (result === "armed") { mark.x = launchX(selected); mark.y = base; }
    tickConvoy(dt);
    if (time >= ammoAt) {
      let least = 0;
      for (let i = 1; i < 3; i++) if (ammo[i] < ammo[least]) least = i;
      refill(least, phase >= 1 ? 2 : 1);
      ammoAt += phase === 1 ? 2.6 : 2.15;
    }
    if (time >= next && sent < needed) {
      const x = 75 + (sent * (phase === 0 ? 137 : 179) + phase * 91) % 565;
      const target = phase === 1 && sent % 3 !== 2 ? 3 : sent % 3 === 0 ? sent % 2 * 2 : district;
      const fork = phase !== 1 && sent % 5 === 2;
      const smart = phase === 2 && sent % 5 === 4;
      spawn(x, 279, target, fork, smart);
      sent++;
      next += phase === 0 ? (sent % 3 ? .67 : 1.45) : phase === 1 ? 1.23 : sent % 3 ? .81 : 1.32;
    }
    for (const shot of rounds) {
      if (!shot.live) continue;
      shot.time += dt;
      if (shot.time >= shot.span) {
        shot.live = false;
        deploy(shot.tx, shot.ty, shot.battery);
      } else { shot.x += shot.vx * dt; shot.y += shot.vy * dt; }
    }
    for (const cloud of clouds) {
      if (!cloud.live) continue;
      cloud.time += dt;
      const size = cloud.source < 0 ? 65 : cloud.source === named ? 135 : 111;
      cloud.radius = size * Math.min(1, .13 + cloud.time * 3.6, 1.95 - cloud.time * 1.55);
      if (cloud.radius <= 0) { cloud.live = false; continue; }
      if (!armed || phase !== 2 || cloud.source < 0 || cloud.used || cloud.radius < 30) continue;
      for (let i = 0; i < vents.length; i++) {
        if (!vents[i] || Math.hypot(cloud.x - ventX(i, time), cloud.y - ventY(i)) >= 62) continue;
        cloud.used = true;
        if (cloud.source !== i * 2) { blocked++; break; }
        vents[i]--;
        mark.x = ventX(i, time); mark.y = ventY(i);
        result = "vent";
        break;
      }
      if (cloud.used || Math.hypot(cloud.x - ovenX(time), cloud.y - 399) >= 49) continue;
      if (vents[0] || vents[1] || !furnaceOpen(time)) {
        if (cloud.time < .2) blocked++;
        continue;
      }
      cloud.used = true;
      mark.x = ovenX(time); mark.y = 399;
      if (body > 0) body--;
      result = "vent";
    }
    let flying = 0;
    for (const comet of comets) {
      if (!comet.live) continue;
      comet.x += comet.vx * dt;
      comet.y += comet.vy * dt;
      if (comet.fork && comet.y >= 480) {
        comet.fork = false;
        splits++;
        for (let i = 0; i < 3; i++) if (i !== comet.target) spawn(comet.x, comet.y, i, false);
      } else if (comet.fork && comet.y >= 347 && comet.y - comet.vy * dt < 347) warning = true;
      for (const cloud of clouds) {
        if (!cloud.live) continue;
        const distance = Math.hypot(cloud.x - comet.x, cloud.y - comet.y);
        if (distance > cloud.radius + 9) continue;
        if (comet.smart && distance > 46 && comet.y < 658) {
          comet.x = clamp(comet.x + Math.sign(comet.x - cloud.x) * dt * 108, 23, 695);
          continue;
        }
        comet.live = false;
        stopped++;
        cloud.chain++;
        if (cloud.chain === 3 && cloud.source >= 0) {
          refill(cloud.source, 1);
          combos++;
        }
        if (armed && !rescue && cloud.source === named && !cities[district]) {
          cities[district] = 1;
          rescue = true;
          refill(district, 2);
        }
        deploy(comet.x, comet.y, -1);
        if (result === "none") {
          mark.x = comet.x; mark.y = comet.y;
          result = cloud.chain >= 3 ? "burst" : "red";
        }
        break;
      }
      if (!comet.live) continue;
      if (comet.y < ground - 10) { flying++; continue; }
      comet.live = false;
      if (comet.target === 3 && Math.abs(comet.x - truckX) < 73 && truckX < 665) {
        convoyHP--;
        mark.x = truckX; mark.y = ground - 37;
        if (!convoyHP) {
          escortBlock = .82;
          truckX = Math.max(94, Math.floor((truckX - 55) / 120) * 120 + 40);
          convoyHP = 2;
          return "truck";
        }
        result = "scorched";
      } else if (comet.target < 3 && cities[comet.target]) {
        const i = comet.target;
        cities[i]--;
        mark.x = launchX(i); mark.y = ground - 26;
        if (!cities[i]) { rescue = false; return "lost"; }
        cracks++;
        result = "scorched";
      }
    }
    if (phase === 0 && sent === needed && !flying) {
      if (armed && cities[district] && stopped >= 5) {
        mark.x = launchX(district); mark.y = ground - 43;
        return "strike";
      }
      needed += 3;
    }
    if (phase === 2 && !body && cities[district]) {
      mark.x = ovenX(time); mark.y = 399;
      return "strike";
    }
    if (phase === 2 && sent === needed && !flying) needed += 4;
    if (phase === 1 && armed && truckX >= 665 && convoyHP > 0) {
      mark.x = truckX; mark.y = ground - 32;
      return "strike";
    }
    return result;
  }

  function guide() {
    if (lock || cool > 0) return;
    let closest: Comet | undefined, urgency = Infinity;
    for (const comet of comets) {
      if (!comet.live) continue;
      const soon = (ground - comet.y) / comet.vy;
      let covered = false;
      for (const shot of rounds) {
        const delay = Math.max(0, shot.span - shot.time) + .16;
        if (shot.live && Math.hypot(shot.tx - comet.x - comet.vx * delay, shot.ty - comet.y - comet.vy * delay) < 98) {
          covered = true;
          break;
        }
      }
      if (covered) continue;
      for (const cloud of clouds)
        if (cloud.live && cloud.time < .69 && Math.hypot(cloud.x - comet.x, cloud.y - comet.y) < cloud.radius + 27) {
          covered = true;
          break;
        }
      if (covered) continue;
      const weighted = soon - (comet.target === district || comet.target === 3 ? .22 : 0);
      if (weighted < urgency) {
        urgency = weighted;
        closest = comet;
      }
    }
    if (!armed) {
      select(named);
      if (!closest && time < 1.4) return;
    } else if (phase === 2 && cities[district] && (!closest || urgency > 1.48)) {
      for (let i = 0; i < vents.length; i++) {
        if (!vents[i] || !ammo[i * 2]) continue;
        const x = ventX(i, time + .85), y = ventY(i);
        if (rounds.some(s => s.live && Math.hypot(s.tx - x, s.ty - y) < 31)) continue;
        select(i * 2);
        launch(x, y);
        return;
      }
      if (!vents[0] && !vents[1] && ammo[1] && furnaceOpen(time + .98)) {
        const x = ovenX(time + .78);
        if (!rounds.some(s => s.live && Math.hypot(s.tx - x, s.ty - 399) < 58)) {
          select(1);
          launch(x, 399);
          return;
        }
      }
    }
    if (!closest) {
      if (!armed) launch(launchX(named), 545);
      return;
    }
    if (!armed || !cities[district]) select(named);
    else {
      let cost = Infinity;
      for (let i = 0; i < 3; i++) {
        if (!ammo[i]) continue;
        const score = Math.abs(closest.x - launchX(i)) - ammo[i] * 17;
        if (score < cost) { cost = score; selected = i; }
      }
    }
    const launchFrom = launchX(selected);
    let delay = Math.hypot(launchFrom - closest.x, base - closest.y) / recoil;
    for (let i = 0; i < 4; i++)
      delay = Math.hypot(launchFrom - closest.x - closest.vx * delay, base - closest.y - closest.vy * delay) / recoil;
    delay += closest.smart ? .19 : .12;
    launch(closest.x + closest.vx * delay, closest.y + closest.vy * delay);
  }
  function instruction() {
    if (!armed) return orderReady() ? "Use the silo named in Spanish" : "Listen for the armed silo";
    if (phase === 0) return cities[district] ? "Lead the comets to defend the marked district" : "Catch a comet with the named silo to repair the district";
    if (phase === 1) return "Protect the moving convoy for more ammunition";
    if (vents[0] || vents[1]) return "Use A on the left vent and C on the right";
    if (!cities[district]) return "Defend with the named silo to repair the district";
    return "Time a burst at the open furnace";
  }

  function paint(g: G, fit: number, reduced: boolean) {
    for (let i = 0; i < 3; i++) {
      const x = launchX(i), hp = cities[i];
      const rim = hp ? i === district ? gold : "#82c6db" : "#8d5972";
      g.fillStyle = "#19293e";
      g.fillRect(x - 114, ground, 227, 9);
      for (let j = 0; j < 6; j++) {
        const height = hp ? 31 + ((j * 61 + i * 15) % 73) * (hp === 1 ? .59 : 1) : 13 + j % 2 * 14;
        const left = x - 108 + j * 36;
        slab(g, left, ground - height, 33, height, hp ? "#354968" : "#57354c", 2);
        line(g, left + 3, ground - height, left + 30, ground - height, rim, 4);
        if (hp && j % 2) {
          line(g, left + 9, ground - height + 13, left + 9, ground - height + 26, "#c1e0d0", 4);
          line(g, left + 20, ground - height + 13, left + 20, ground - height + 26, "#c1e0d0", 4);
        }
      }
      for (let j = 0; j < 2; j++)
        slab(g, x - 18 + j * 24, ground + 10, 18, 6, j < hp ? rim : "#544961", 3);
      if (i === district) line(g, x - 106, ground + 4, x + 103, ground + 4, gold, 3);
    }
    if (phase === 1) {
      const x = truckX, y = 775;
      g.save();
      g.translate(x, y); g.scale(fit, 1);
      slab(g, -50, -20, 78, 40, "#293f55", 8);
      slab(g, -48, -29, 71, 37, convoyHP ? "#409386" : "#8b5c65", 7);
      slab(g, 25, -9, 22, 29, "#d0a171", 6);
      oval(g, -27, 22, 11, 11, deepBlue);
      oval(g, 34, 22, 11, 11, deepBlue);
      for (let i = 0; i < convoyHP; i++) slab(g, i * 15 - 19, -46, 11, 6, ice, 2);
      g.restore();
    }
    if (phase === 2) {
      for (let i = 0; i < vents.length; i++) {
        if (!vents[i]) continue;
        const x = ventX(i, time), y = ventY(i);
        g.save(); g.translate(x, y); g.scale(fit, 1);
        slab(g, -41, -28, 82, 56, "#554460", 7);
        oval(g, 0, 0, 29, 23, "#a96870");
        for (let j = 0; j < vents[i]; j++) line(g, 12 * j - 8, -14, 12 * j - 8, 13, gold, 6);
        label(g, i ? "C" : "A", 0, 41, gold, 24);
        g.restore();
      }
      const x = ovenX(time);
      const open = !vents[0] && !vents[1] && furnaceOpen(time);
      g.save(); g.translate(x, 399); g.scale(fit, 1);
      oval(g, 0, 0, 59, 32, "#492d4c");
      oval(g, 0, 0, open ? 34 : 11, 23, open ? "#ffac6f" : "#75566f");
      ring(g, 0, 0, 56, open ? ice : "#d47fa5", body / 3);
      g.restore();
    }
    for (const comet of comets) {
      if (!comet.live) continue;
      line(g, comet.x - comet.vx * .47, comet.y - comet.vy * .47, comet.x, comet.y, "#fc976575", 8 * fit);
      line(g, comet.x - comet.vx * .17, comet.y - comet.vy * .17, comet.x, comet.y, ember, 15 * fit);
      oval(g, comet.x, comet.y, 10 * fit, 13, "#fffba6");
      if (comet.fork) ring(g, comet.x, comet.y, 20, "#f987c8");
      if (comet.smart) line(g, comet.x - 13, comet.y, comet.x + 13, comet.y, gold, 4);
    }
    for (const shot of rounds) {
      if (!shot.live) continue;
      line(g, shot.x, shot.y, shot.x - shot.vx * .09, shot.y - shot.vy * .09, "#96fbeb8c", 8 * fit);
      oval(g, shot.x, shot.y, 8 * fit, 10, ice);
      ring(g, shot.tx, shot.ty, 14, "#d7ffff88");
    }
    for (const cloud of clouds) {
      if (!cloud.live) continue;
      const radius = reduced ? cloud.radius * .82 : cloud.radius;
      g.save();
      g.globalAlpha = Math.min(1, 1.23 - cloud.time * .5);
      oval(g, cloud.x, cloud.y, radius * fit, radius, cloud.source >= 0 ? "#57daf04e" : "#ffbb6e41");
      const x = cloud.x, y = cloud.y;
      g.translate(x, y);
      g.scale(fit, 1);
      ring(g, 0, 0, radius, cloud.source >= 0 ? ice : gold);
      if (!reduced && cloud.time < .38) oval(g, 0, 0, radius * .31, radius * .31, "#fff4cdb0");
      g.restore();
    }
    line(g, aim.x - 29 * fit, aim.y, aim.x + 29 * fit, aim.y, "#e0ffff9b", 3);
    line(g, aim.x, aim.y - 29, aim.x, aim.y + 29, "#e0ffff9b", 3);
  }
  function controls(g: G, fit: number) {
    for (let i = 0; i < 3; i++) {
      const x = launchX(i);
      const hint = !armed && hintFor > 0 && i === named;
      glass(g, x - 111, 885, 222, 90, i === selected ? "#33666f" : "#363354", 18);
      const card = !armed && images[i];
      g.save();
      g.translate(x, 924); g.scale(fit, 1);
      if (card) g.drawImage(card, -67, -36, 80, 65);
      label(g, String.fromCharCode(65 + i) + " " + ammo[i], card ? 42 : 0, 0, hint ? gold : ice, 30);
      g.restore();
      if (hint || i === selected) line(g, x - 90, 884, x + 90, 884, hint ? gold : ice, 3);
    }
  }

  return {
    reset, step, guide, hint, down, arrow, select, launch, paint, controls, takeCall, takeWarning, acknowledge, word, instruction,
    remember: vocabulary.remember, version: () => order, impact: () => mark,
    debug: () => ({ phase, time, armed, heard, orderReady: orderReady(), word: word(), named, selected, district,
      ammo: Array.from(ammo), cities: Array.from(cities), vents: Array.from(vents), body, truckX, convoyHP, reloads,
      launched, stopped, splits, combos, faults, blocked, cracks, furnace: ovenX(time), open: furnaceOpen(time),
      ventsX: [ventX(0, time), ventX(1, time)],
      comets: comets.filter(comet => comet.live).map(({ x, y, vx, vy, target }) => ({ x, y, vx, vy, target })),
      flights: rounds.filter(shot => shot.live).map(({ x, y, tx, ty, battery }) => ({ x, y, tx, ty, battery })),
      charges: clouds.filter(cloud => cloud.live).map(({ x, y, radius, source }) => ({ x, y, radius, source })),
    }),
  };
}

const deepBlue = "#1d2841";
export function paintBrimstone(g: G, time: number, phase: number, hit: number, reduced: boolean) {
  const sway = reduced ? 0 : Math.sin(time * 2.5) * .12;
  const glow = hit > 0 ? "#fff5ba" : phase === 0 ? "#fcb58d" : phase === 1 ? "#e7abdc" : gold;
  for (let side = -1; side <= 1; side += 2) {
    g.save(); g.scale(side, 1); g.rotate(sway);
    g.fillStyle = "#50394f";
    g.beginPath(); g.moveTo(22, -38); g.lineTo(106, -62); g.lineTo(148, -22);
    g.lineTo(123, 53); g.lineTo(51, 72); g.closePath(); g.fill();
    line(g, 34, -40, 106, -62, "#b87583", 8);
    line(g, 106, -62, 144, -23, "#dfa38d", 7);
    for (let i = 0; i < 3; i++) {
      line(g, 60 + 19 * i, -5 - i * 7, 72 + i * 18, 26 - i * 5, "#322a48", 13);
      line(g, 62 + 19 * i, -8 - i * 7, 73 + i * 18, 18 - i * 5, glow, 5);
    }
    g.restore();
  }
  oval(g, 0, -18, 73, 58, "#2d2946");
  oval(g, 0, -25, 63, 49, "#8d5568");
  oval(g, 0, -18, 31 + (reduced ? 0 : 8 * Math.sin(time * 4)), 36, "#4d334f");
  ring(g, 0, -18, 39, glow);
  oval(g, 0, -18, 13, 21, glow);
  if (phase === 2) {
    line(g, -55, -44, -17, -82, "#da8b76", 10);
    line(g, 55, -44, 17, -82, "#da8b76", 10);
    oval(g, 0, -74, 20, 13, glow);
  }
}
