import * as T from "three";
import { Game, boxX, boxZ } from "./game";
import { Actor, type Art } from "./load";
import { crate, effects, gate, vortex } from "./props";
import { Pace } from "./quality";
import { glow, halo, pi, shade, clamp, valley } from "./valley";

// A cobalt rim separates the blue scales from the fog and the gate behind the wings.
function dragonDetail(body: T.Group) {
  body.traverse((o) => {
    if (!(o instanceof T.Mesh)) return;
    o.material.fog = false;
    o.material.onBeforeCompile = (shader: T.WebGLProgramParametersWithUniforms) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
        float edge=pow(1.-max(dot(normal,normalize(vViewPosition)),0.),3.);
        float blue=smoothstep(-.025,.04,diffuseColor.b-diffuseColor.r);
        outgoingLight*=mix(vec3(1.32,1.15,.96),vec3(.39,1.42,3.15),blue);
        outgoingLight+=edge*vec3(.035,.22,.51);
        #include <opaque_fragment>
      `,
      );
    };
  });
}
export function sceneFor(canvas: HTMLCanvasElement, g: Game, art: Art, refresh: () => void) {
  const view = new T.WebGLRenderer({ canvas, alpha: false, antialias: true, powerPreference: "high-performance" });
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(61, 1, 0.08, 82);
  scene.fog = new T.FogExp2(0x47759e, 0.043);
  const light = new T.HemisphereLight(0xddeaff, 0xafa1cf, 1.81);
  scene.add(light);
  dragonDetail(art.monster.scene);
  const rim = new T.DirectionalLight(0xa7e1ff, 3.55);
  rim.position.set(-4, 8, -7);
  const key = new T.DirectionalLight(0xffd199, 2.06);
  key.position.set(4, 4, 4);
  scene.add(rim, key);
  const soft = halo(),
    world = valley(scene, art, soft),
    warp = vortex(soft, art.rock),
    door = gate(scene, soft),
    fx = effects(scene, soft);
  const hero = new Actor(art.player),
    dragon = new Actor(art.monster),
    scroll = art.paper.scene;
  const gold = glow(soft, 0xffdc44, 2.8),
    blue = glow(soft, 0x278eff, 4);
  const foot = shade(1.68, 0.98),
    beast = shade(5, 3.44);
  const hilt = glow(soft, 0xffdf43, 2);
  hero.body.getObjectByName("RightHand")!.add(hilt);
  hilt.position.y = 0.06;
  const boxes = g.pack.rounds.slice(0, 2).map((r, j) =>
    r.choices.map((w, i) => {
      const b = crate(w.emoji);
      b.position.set(boxX[i], 0, boxZ[j]);
      const sh = shade(2.21, 1.89);
      sh.position.y = 0.023;
      b.add(sh);
      scene.add(b);
      return { b, id: w.id };
    }),
  );
  scene.add(hero.body, dragon.body, foot, beast, scroll, warp.group, gold, blue);
  scroll.scale.setScalar(1.63 / new T.Box3().setFromObject(scroll).getSize(new T.Vector3()).length());
  dragon.body.scale.setScalar(1.36);
  const gem = new T.Mesh(
    new T.OctahedronGeometry(0.31),
    new T.MeshStandardMaterial({ color: 0x60faff, roughness: 0.12, metalness: 0.5, emissive: 0x049dad }),
  );
  const loops = new T.Group();
  for (const tilt of [-0.84, 0.84]) {
    const band = new T.Mesh(new T.TorusGeometry(0.43, 0.019, 5, 28), new T.MeshBasicMaterial({ color: 0xffcf71 }));
    band.rotation.x = tilt;
    loops.add(band);
  }
  const glint = glow(soft, 0x26eaff, 2.1);
  loops.add(gem, glint);
  scene.add(loops);
  const pace = new Pace(),
    metrics = document.getElementById("secret-fps");
  let w = 0,
    h = 0,
    last = 0,
    id = 0,
    revision = -1,
    previous = "",
    combo = 0;
  function resize() {
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    if (!w || !h) return;
    const scale = pace.scale(w * h);
    view.setSize(Math.round(w * scale), Math.round(h * scale), false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  function drawCamera(dt: number) {
    const portal = g.phase === "portal" || g.phase === "pull",
      far = g.phase === "door" || g.phase === "opening" || g.phase === "win";
    const portrait = clamp((1.22 - w / h) / 0.68, 0, 1);
    const battle = g.battle;
    let cx = g.x * 0.76,
      cz = g.z + 4.41 + portrait * 0.66,
      cy = 2.5 + portrait * 0.51;
    let tx = cx * 0.82,
      pitch = 0.21 + 0.032 * portrait;
    let fov = 53 + portrait * 11;
    if (portal) {
      const t = g.phase === "pull" ? g.portal : 0;
      cx = 0.65 * Math.cos(0.32 * g.time) * (1 - t);
      cy = 1.86 - 0.12 * t;
      cz = 21.12 + portrait * 0.79 + Math.max(0, 0.56 - w / h) * 7 - 7.47 * t * t;
      pitch = 0.05 * (1 - t);
      tx = 0;
      fov += t * 22;
    } else if (battle) {
      cx = clamp(0.58 * g.x + 0.26 * g.bx + 1.22 - portrait * 0.45, -2.68, 2.68);
      cz = g.z + 4.53 + portrait * 0.8;
      cy = 2.81 + portrait * 0.65;
      tx = 0.64 * g.x + 0.36 * g.bx - 0.3;
      pitch = 0.193 + portrait * 0.07;
      if (g.phase === "arrive") pitch -= 0.21 * (1 - clamp(g.age / 2.1, 0, 1));
      if (g.phase === "flee") pitch -= 0.28 * clamp(g.age * 0.76, 0, 1);
      if (g.phase === "stagger") fov -= 8;
    } else if (far) {
      cx = tx = 0;
      cy = 2.23;
      cz = -6.44;
      pitch = g.phase === "win" ? 0.095 : -0.004;
    } else if (g.phase === "cache" || g.phase === "scroll") {
      cx = g.scrollX + 1.05;
      tx = g.scrollX;
      cy = 3.3;
      pitch = 0.29;
      cz = g.z + 4.12;
    } else if (g.phase === "hunt") {
      const near = clamp((g.z - boxZ[g.round] - 1) / 2.6, 0, 1);
      cx = g.x * (0.45 + 0.22 * near);
      tx = cx * 0.37;
      cy = 4.87 + (1 - near) * 1.55;
      cz = g.z + 3.75 + portrait * 0.43;
      pitch = 0.455 + (1 - near) * 0.11;
      fov += 5.5;
    }
    const snap = previous === "" || (previous === "pull" && g.phase === "hunt");
    const k = snap ? 1 : 1 - Math.exp(-dt * (portal ? 25 : 6.5));
    camera.position.lerp(new T.Vector3(cx, cy, cz), k);
    camera.rotation.order = "YXZ";
    camera.rotation.x += (-pitch - camera.rotation.x) * k;
    camera.rotation.y += (Math.atan2(cx - tx, 7) - camera.rotation.y) * k;
    camera.rotation.z = g.shake * 0.082 * Math.sin(g.time * 79);
    camera.fov += (fov - camera.fov) * k;
    camera.updateProjectionMatrix();
    previous = g.phase;
  }
  function actors(dt: number) {
    const p = g.phase,
      t = g.time,
      walk = g.walk || p === "pull" || (p === "arrive" && g.age < 1.87);
    const player = hero.body,
      boss = dragon.body;
    const run = g.move === "roll";
    const angle = run ? (g.roll * pi) / 2 : p === "win" ? 0 : p === "portal" ? pi - 0.55 : g.angle;
    const delta = angle - player.rotation.y;
    player.rotation.y += Math.atan2(Math.sin(delta), Math.cos(delta)) * (last ? 1 - Math.exp(-dt * 24) : 1);
    player.position.set(
      g.x,
      g.move === "jump" ? Math.sin(pi * g.position) * 0.68 : p === "pull" ? g.portal * 0.51 : 0,
      g.z,
    );
    player.scale.y = g.move === "duck" ? 0.68 : 1;
    if (p === "wake") hero.play("Kneel", 1.4, false);
    else if (p === "win") hero.play("Victory");
    else if (g.move === "slash")
      hero.play(g.combo % 2 ? "Sword Slash" : "Sword Thrust", g.span, false, combo !== g.combo);
    else if (g.move === "hit") hero.play("Hit", g.span, false);
    else if (g.move === "jump") hero.play("Jump", g.span, false);
    else if (run) hero.play("Forward Roll", g.span, false);
    else if (g.guard || g.move === "duck") hero.play("Sword Block", 0.56, false);
    else if (walk) hero.play("Run", 0.68);
    else hero.play(g.battle || g.outfit.gear("sword") ? "Sword Idle" : "Idle");
    combo = g.combo;
    hero.step(dt);
    foot.position.set(g.x, 0.027, g.z);
    foot.visible = player.visible = p !== "door" && p !== "opening";
    if (p === "win") {
      player.position.set(0, 0, -10.4);
      foot.position.set(0, 0.03, -10.4);
    }
    hilt.visible = p === "finish";
    hilt.material.opacity = 0.71 + 0.28 * Math.sin(t * 14);
    boss.visible = beast.visible = g.battle;
    boss.position.set(g.bx, 0, g.bz);
    boss.rotation.y = Math.atan2(g.x - g.bx, g.z - g.bz);
    if (p === "arrive") {
      const flight = clamp(1 - g.age / 1.52, 0, 1);
      boss.position.y = flight * flight * 7;
      boss.position.z -= 6 * flight;
      if (flight > 0.3) dragon.play("Fly");
      else dragon.play("Roar", 1.48, false);
    } else if (p === "flee") {
      boss.rotation.y = clamp(g.age * 3, 0, pi);
      boss.position.y = g.age * g.age * 1.85;
      boss.position.z -= g.age * 4;
      dragon.play("Fly");
    } else if (p === "fight" && g.attack !== "rest") {
      const clip = { tail: "Tail Swipe", bite: "Bite", fire: "Spit Poison", bomb: "Poison From the Air" }[
        g.attack
      ];
      dragon.play(clip, g.duration, false);
      if (g.attack === "bomb") boss.position.y = 0.75 * Math.sin((pi * g.beat) / g.duration);
    } else if (p === "stagger" || p === "finish" || p === "question" || p === "retry") {
      dragon.play("Hit", 2.2, false);
      boss.scale.y = 1.12;
    } else {
      dragon.play("Idle", 3.33);
      boss.scale.y = 1.36;
    }
    if (p === "fight") boss.scale.y = g.attack === "rest" ? 1.24 + 0.064 * Math.sin(t * 6) : 1.36;
    dragon.step(p === "stagger" ? dt * 0.44 : dt);
    beast.position.set(g.bx, 0.025, g.bz);
    blue.visible = p === "fight" && g.attack !== "rest";
    blue.position.set(g.bx, 1.9, g.bz + 0.97);
    blue.material.opacity = 0.32;
    const open = (p === "fight" && g.attack === "rest") || p === "finish";
    gold.visible = open || p === "cache";
    gold.material.opacity = 0.72 + Math.sin(t * 8) * 0.21;
    gold.position.set(g.bx, 2.1, g.bz + 1.18);
    fx.cut.visible = g.move === "slash" && g.position >= 0.18 && g.position < 0.78;
    if (fx.cut.visible) {
      const angle = g.angle + (g.position - 0.43) * 3;
      fx.cut.position.set(g.x, 1.07, g.z);
      fx.cut.rotation.set(-pi / 2 + 0.18, g.combo % 2 ? 0.55 : -0.55, angle - pi / 2 - 1.42, "YXZ");
      fx.cut.scale.setScalar(1.83 + g.position * 0.54);
      fx.cut.material.opacity = Math.sin(((g.position - 0.18) * pi) / 0.6);
    }
    fx.bubble.visible = g.guard;
    fx.bubble.position.set(g.x, 0.98, g.z);
  }
  function visuals(dt: number) {
    const p = g.phase,
      t = g.time;
    world.step(t, camera, pace.tier);
    loops.visible = p === "hunt" && g.round === 1 && !g.bonus;
    loops.position.set(g.findX, 1.15 + 0.16 * Math.sin(2.83 * t), 4.4);
    loops.rotation.y = t * 1.7;

    const opening = p === "opening" || p === "win";
    warp.group.visible = p === "portal" || p === "pull" || opening || p === "lost";
    warp.group.position.set(0, 1.94, opening ? -14.1 : p === "lost" ? camera.position.z - 3.5 : 13.4);
    warp.step(t, p === "pull" ? g.portal : p === "lost" ? Math.min(g.age * 0.5, 1) : 0);
    world.ground.material.uniforms.magic.value.set(0, opening ? -13 : 13, warp.group.visible ? 1.2 : 0);
    if (loops.visible) world.ground.material.uniforms.magic.value.set(g.findX, 4.4, 0.61);
    door(g.unlocked, g.open);
    scroll.visible = p === "cache" || p === "scroll";
    if (scroll.visible) {
      scroll.position.set(g.scrollX, 2.03 + 0.14 * Math.sin(t * 3), g.scrollZ);
      scroll.rotation.set(0.16, Math.sin(t * 1.7) * 0.46, 0.35);
      gold.position.copy(scroll.position);
      gold.position.z -= 0.32;
    }
    boxes.forEach((row, j) =>
      row.forEach(({ b, id }) => {
        const i = g.pack.rounds[j].choices.findIndex((w) => w.id === id);
        b.visible = p === "hunt" && j === g.round && !(g.round === j && g.picked === i);
        b.position.x = boxX[i];
        b.scale.setScalar(j === 1 && g.round === 1 ? 0.13 + 0.87 * clamp(g.age * 2.6, 0, 1) : 1);
        b.rotation.y = clamp((camera.position.x - b.position.x) * 0.075, -0.25, 0.25);
      }),
    );
    const ring = fx.safe;
    ring.visible = fx.beam.visible =
      p === "cache" ||
      p === "gate" ||
      (p === "hunt" && g.miss !== -1) ||
      (p === "fight" && g.attack === "rest") ||
      p === "finish";
    if (ring.visible) {
      const x = p === "gate" ? 0 : p === "hunt" ? boxX[g.miss] : p === "cache" ? g.scrollX : g.bx;
      const z = p === "gate" ? -11.84 : p === "hunt" ? boxZ[g.round] : p === "cache" ? g.scrollZ : g.bz;
      ring.position.set(x, 0.047, z);
      ring.scale.setScalar((g.battle ? 2.18 : 1.02) + 0.05 * Math.sin(t * 6));
      fx.beam.position.set(x, 1.38, z);
      fx.beam.position.z -= 0.51;
      fx.beam.material.opacity = g.battle ? 0.27 : 0.38;
    }
    const focus = p === "fight" && g.attack !== "rest" && g.beat <= g.warn;
    const area = g.attack === "bomb" || g.attack === "fire";
    fx.mark.visible = fx.fill.visible = focus;
    fx.warning.visible = focus;
    if (focus) {
      const r = area ? (g.attack === "bomb" ? 1.58 : 1.18) : 4.74;
      fx.mark.position.set(area ? g.aimX : g.bx, 0.05, area ? g.aimZ : g.bz);
      fx.mark.scale.setScalar(r);
      fx.fill.position.copy(fx.mark.position);
      fx.fill.scale.setScalar((r * g.beat) / g.warn);
      fx.fill.material.opacity = 0.24;
      fx.warning.position.copy(fx.mark.position);
      fx.warning.scale.setScalar(r * (1 - g.beat / g.warn));
      fx.warning.material.opacity = 0.75;
    }
    fx.missile.visible = fx.core.visible = focus && area;
    if (fx.missile.visible) {
      const a = clamp((g.beat / g.warn - 0.48) / 0.52, 0, 1);
      const bomb = g.attack === "bomb";
      fx.missile.position.set(
        bomb ? g.aimX : T.MathUtils.lerp(g.bx, g.aimX, a),
        bomb ? 7 - 6.66 * a : 2.91 - 2.31 * a,
        bomb ? g.aimZ : T.MathUtils.lerp(g.bz + 1.6, g.aimZ, a),
      );
      fx.core.position.copy(fx.missile.position);
      fx.core.scale.setScalar(0.95 + Math.sin(t * 21) * 0.14);
    }
    if (g.burst) {
      const b = g.burst;
      fx.blast(b.x, b.y, b.z, b.color, b.wood);
      g.burst = undefined;
    }
    fx.step(dt);
    canvas.style.filter =
      g.flash > 0 ? "brightness(" + (1 + g.flash * 6) + ")" : g.hurt > 0 ? "sepia(.84) saturate(3)" : "";
  }
  const ray = new T.Raycaster();
  function tap(x: number, y: number) {
    ray.setFromCamera(new T.Vector2((x / w) * 2 - 1, 1 - (y / h) * 2), camera);
    if (g.phase === "portal") {
      g.start();
      return;
    }
    if (g.phase === "hunt") {
      if (loops.visible && ray.intersectObject(loops, true).length) {
        g.route({ x: g.findX, z: 4.4 });
        return;
      }
      const hit = ray
        .intersectObjects(
          boxes[g.round].map((a) => a.b),
          true,
        )
        .find((a) => a.object.visible && a.object.parent?.visible);
      if (hit) {
        const i = boxX.indexOf(hit.object.parent!.position.x);
        if (i >= 0) {
          g.route({ x: boxX[i], z: boxZ[g.round] + 1.22, box: i });
          return;
        }
      }
    }
    if (g.battle || g.phase === "cache" || g.phase === "gate") {
      g.strike();
      return;
    }
    const pt = ray.intersectObject(world.ground)[0]?.point;
    if (pt) g.route({ x: pt.x, z: pt.z });
    else g.strike();
  }
  const lost = (e: Event) => {
    e.preventDefault();
    g.lostContext = true;
    g.pause(true);
    refresh();
  };
  const restored = () => {
    g.lostContext = false;
    resize();
    refresh();
  };
  canvas.addEventListener("webglcontextlost", lost);
  canvas.addEventListener("webglcontextrestored", restored);
  function frame(now: number) {
    id = requestAnimationFrame(frame);
    const ms = last ? now - last : 0;
    // Avoid burning through a phone battery on a 90 or 120 Hz screen.
    if (ms > 0 && ms < 14) return;
    if (g.paused || document.hidden) {
      last = 0;
      pace.clear();
      return;
    }
    if (w !== canvas.clientWidth || h !== canvas.clientHeight) {
      pace.clear();
      resize();
    } else if (pace.tick(ms)) resize();
    const dt = Math.min(0.065, ms * 0.001);
    g.tick(dt);
    if (revision !== g.changed) {
      revision = g.changed;
      refresh();
    }
    if (g.freeze <= 0) {
      drawCamera(dt);
      actors(dt);
      visuals(dt);
    }
    view.render(scene, camera);
    last = now;
    if (metrics && !(view.info.render.frame % 15)) {
      const info = view.info.render;
      metrics.textContent =
        pace.fps + " fps · p95 " + pace.p95 + " ms · " + pace.tier + " · " + info.triangles + " △ · " + info.calls;
    }
  }
  hero.body.rotation.y = pi;
  resize();
  frame(performance.now());
  return {
    tap,
    dispose() {
      cancelAnimationFrame(id);
      canvas.removeEventListener("webglcontextlost", lost);
      canvas.removeEventListener("webglcontextrestored", restored);
      g.audio.stop();
      const resources = new Set<{ dispose: () => void }>();
      scene.traverse((o) => {
        if (o instanceof T.SkinnedMesh) resources.add(o.skeleton);
        if (o instanceof T.Mesh || o instanceof T.Points || o instanceof T.Sprite) {
          resources.add(o.geometry);
          for (const mat of [o.material].flat()) {
            resources.add(mat);
            for (const tex of Object.values(mat)) if (tex instanceof T.Texture) resources.add(tex);
          }
        }
      });
      for (const a of Object.values(art)) if (a instanceof T.Texture) resources.add(a);
      for (const r of resources) r.dispose();
      view.dispose();
    },
  };
}
