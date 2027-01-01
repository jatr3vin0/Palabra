import { features, lane, targetMesh } from "./courseArt";
import { ford, signal } from "./courses";
import * as T from "three";
import { sceneryProp } from "./props";
import { effects, forest, speedway, vault } from "./stages";
import { POSES, type HeroPose } from "../hero";
import { fullSharp, sharp } from "../speed";
import { forward, limit, lateral, Run, cycle } from "./run";
import { guardian, player, prop } from "./cast";
import { floor, landmark, palette } from "./terrain";
import { FlightQuality } from "./performance";
import { hull, land } from "./bake";
const { PI, sin, cos, abs, min, max } = Math;
const common = new Set<T.Material>([hull, land]);
export class View {
  quality = new FlightQuality();
  scene = new T.Scene();
  eye = new T.PerspectiveCamera(56, 1, 0.15, 180);
  renderer: T.WebGLRenderer;
  pool = new Map<string, { objects: T.Mesh[]; count: number; batch?: T.InstancedMesh }>();
  readonly legacy = /(iPhone|iPad).*OS 1[0-5]_/.test(navigator.userAgent);
  canBatch = false;
  floor: ReturnType<typeof floor>;
  w = 0;
  h = 0;
  size = 0;
  renderScale = 1;
  tilt = 0;
  span = 1;
  field = 1;
  near = 0;
  foot = 0;
  step = 0;
  sx = 0;
  sy = 0;
  modelScale = 1;
  c = Math.cos(0.4);
  s = Math.sin(0.4);
  f = 1;
  width = 1;
  constructor(
    public canvas: HTMLCanvasElement,
    public run: Run,
  ) {
    this.renderer = new T.WebGLRenderer({
      canvas,
      antialias: !this.legacy,
      alpha: false,
      powerPreference: "high-performance",
      stencil: false,
    });
    this.canBatch =
      this.renderer.capabilities.isWebGL2 || this.renderer.extensions.has("ANGLE_instanced_arrays");
    this.floor = floor(run);
    this.scene.add(this.floor);
    const [, haze, , , lit] = palette(run);
    this.scene.fog = new T.FogExp2(haze, 0.0155);
    const key = new T.DirectionalLight(0xffecd6, 2.58),
      back = new T.DirectionalLight(lit, 1.25);
    key.position.set(-5, 9, 5);
    back.position.set(2, 4, -6);
    this.scene.add(new T.HemisphereLight(0xf7faff, 0x83a6de, 1.64), key, back);
    this.layout();
  }
  layout() {
    const w = this.canvas.clientWidth || innerWidth,
      h = this.canvas.clientHeight || innerHeight;
    // Two ceilings, never two successive reductions on a struggling phone.
    const full = min(fullSharp(), Math.sqrt(2360000 / (w * h)));
    const dpi = min(sharp(), full * this.quality.scale);
    this.renderScale = dpi / full;
    if (w === this.w && h === this.h && this.size === dpi) return;
    this.w = w;
    this.h = h;
    this.size = dpi;
    this.renderer.setSize(Math.round(w * dpi), Math.round(h * dpi), false);
    const { id, map } = this.run;
    const wide = w / h;
    this.width = min(
      1,
      (forward.has(id) ? 1.51 : id === "tunel" ? 0.66 : lateral.has(id) ? 1.25 : 0.97) / wide,
    );
    this.eye.aspect = wide;
    this.tilt = forward.has(id)
      ? 0.323 +
        [0, 0.055, 0.14, 0.05, 0.18, 0.115, 0.06, 0.078, 0.25, 0.09, 0.072, 0.085, 0.065, 0.15, 0.033][
          map.land
        ]
      : lateral.has(id)
        ? 1.25
        : id === "defensor"
          ? 0.76
          : id === "honda"
            ? 0.7
            : 1.18;
    if (id === "selva") this.tilt = 1.44;
    if (id === "laberinto") this.tilt = 1.3;
    this.c = cos(this.tilt);
    this.s = sin(this.tilt);
    this.eye.position.set(0, 9, 0);
    this.eye.rotation.x = -this.tilt;
    this.eye.updateProjectionMatrix();
    this.eye.updateMatrixWorld();
    this.f = 2 * Math.tan((this.eye.fov * PI) / 360);
    const u = this.floor.material.uniforms;
    u.lens.value.set(this.c, this.s, wide, this.f);
    u.wide.value = 1 / this.width;
    this.near = forward.has(id) ? 0.308 : h < 410 ? 0.224 : 0.188;
    this.foot = h < 410 ? 0.86 : 0.835;
    this.step = (this.foot - this.near) / 12;
  }
  roadScale(z: number) {
    return this.run.id === "carrera" && !this.run.duel.active ? 1 - 0.57 * limit((10 - z) / 10, 0, 1) : 1;
  }
  private offset(z: number) {
    if (this.run.id !== "carrera") return 0;
    const a = limit((10 - z) / 10, 0, 1);
    return a * (a * this.run.bend + (1 - a) * 4 * this.run.chicane);
  }
  screenX(x: number, z: number) {
    return 0.5 + ((x * this.roadScale(z) + this.offset(z)) / 11) * this.width;
  }
  input(x: number, y: number) {
    const depth = limit((y / this.h - this.near) / this.step, 0, 12);
    return {
      x: limit(
        (((x / this.w - 0.5) * 11) / this.width - this.offset(depth)) / this.roadScale(depth),
        -4.65,
        4.65,
      ),
      z: depth,
    };
  }
  // Put the same layered, animated pilgrim used on the road at the hero's
  // actual world position. Vehicle sports keep the vehicle and use the pilot HUD.
  dress?: (c: HTMLCanvasElement, t: number, moving: boolean, face: number, pose?: HeroPose) => boolean;
  private portrait?: T.CanvasTexture;
  private frame = -1;
  private face = 1;
  private mesh(k: string) {
    const r = this.run,
      n = r.map.land;
    if (
      k === "hero" &&
      this.dress &&
      ["aventura", "laberinto", "calle", "selva", "piedras", "comando", "honda", "carriles"].includes(r.id)
    ) {
      const c = document.createElement("canvas");
      c.width = c.height = this.legacy ? 128 : 256;
      const map = (this.portrait = new T.CanvasTexture(c));
      map.colorSpace = T.SRGBColorSpace;
      map.generateMipmaps = false;
      map.minFilter = T.LinearFilter;
      return new T.Mesh(
        new T.PlaneGeometry(2.7, 2.7),
        new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
      );
    }
    if (k === "hero") return player(r.id, r.map.level - 1);
    if (k === "boss") return guardian(r.map.boss, r.map.index);
    if (k.startsWith("cliff")) return landmark(r, Number(k.slice(-1)), k.startsWith("cliffLite"));
    if (k.startsWith("ring") || k.startsWith("glow") || k.startsWith("line") || k.startsWith("spark")) {
      const col = Number("0x" + k.replace(/^(ring|glow|line|spark)/, ""));
      const mat = new T.MeshBasicMaterial({
        color: col,
        transparent: true,
        opacity: k.startsWith("glow") ? 0.31 : 0.96,
        depthWrite: false,
        side: T.DoubleSide,
      });
      const geom = k.startsWith("ring")
        ? new T.RingGeometry(0.82, 1, 32)
        : k.startsWith("glow")
          ? new T.CircleGeometry(1, 20)
          : k.startsWith("line")
            ? new T.BoxGeometry()
            : new T.OctahedronGeometry(1);
      if (k.startsWith("ring") || k.startsWith("glow")) geom.rotateX(-PI / 2);
      return new T.Mesh(geom, mat);
    }
    return sceneryProp(k, n) ?? prop(k, n);
  }
  obj(k: string) {
    let p = this.pool.get(k);
    if (!p) {
      p = { objects: [], count: 0 };
      this.pool.set(k, p);
    }
    let o = p.objects[p.count++];
    if (!o) {
      o = p.objects.length ? p.objects[0].clone() : this.mesh(k);
      p.objects.push(o);
      this.scene.add(o);
    }
    o.visible = true;
    return o;
  }
  project(x: number, z: number) {
    const y = (0.5 - (this.near + z * this.step)) * this.f;
    const len = 9 / max(0.07, this.s - y * this.c);
    this.sx = ((x * this.roadScale(z) + this.offset(z)) / 11) * this.width * this.eye.aspect * this.f * len;
    this.sy = -(this.c + y * this.s) * len;
    this.modelScale = (len * this.f * min(this.eye.aspect * this.width, 0.98)) / 11;
  }
  put(k: string, x: number, z: number, r = 1, height = 0.45, rot = 0, roll = 0, pitch = 0, stretch = 1) {
    this.project(x, z);
    const o = this.obj(k),
      // The pilgrim faces the lens. Raise the centre along the viewing ray so
      // the feet clear the planks without moving the controls or hit position.
      feet = k === "hero" && this.portrait ? 2.7 * (0.865 - 0.5) * r * this.c : 0,
      h = min(4.5, (height + max(0, feet - 0.3)) * this.modelScale);
    o.position.set(this.sx * (1 - h / 9), h, this.sy * (1 - h / 9));
    o.rotation.set(pitch, -rot, roll, "YXZ");
    o.scale.setScalar(this.modelScale * r * max(0.2, 1 - h / 9));
    o.scale.z *= stretch;
    return o;
  }
  line(x1: number, z1: number, x2: number, z2: number, color: string, w = 0.08) {
    this.project(x1, z1);
    const x = this.sx,
      z = this.sy;
    this.project(x2, z2);
    const obj = this.obj("line" + color);
    obj.position.set((this.sx + x) * 0.5, 0.038, (this.sy + z) * 0.5);
    obj.scale.set(Math.hypot(x - this.sx, z - this.sy), 0.052, this.modelScale * w);
    obj.rotation.y = Math.atan2(z - this.sy, this.sx - x);
  }
  ring(x: number, z: number, size: number, hex = "ffda38") {
    this.put("ring" + hex, x, z, size, 0.074, 0, 0, 0, min(2, 1 / this.s));
  }
  shadow(x: number, z: number, r: number) {
    this.put("glow081133", x + 0.063, z + 0.36, r, 0.04);
  }
  scenery() {
    const s = this.run,
      t = s.t + s.duel.elapsed,
      u = this.floor.material.uniforms;
    u.time.value = t;
    u.bends.value.set(s.bend, s.chicane, this.near, this.step);
    u.drive.value =
      s.id === "selva"
        ? s.scroll
        : forward.has(s.id)
          ? s.travel + 6 * s.duel.elapsed
          : lateral.has(s.id)
            ? t * 0.4
            : 0;
    u.simple.value = this.quality.tier >= 2 ? 1 : 0;
    const screen = this.eye.aspect;
    if (s.id === "flipper") return; // keep canyon props entirely off the glass
    if (s.id === "selva") {
      // The canopy tracks the camera, not elapsed time.
      forest(this);
      return;
    }
    if (s.id === "laberinto") return;
    if (s.id === "carrera") {
      if (!s.duel.active) speedway(this);
      return;
    }
    if (s.id === "aventura") {
      for (const side of [-1, 1])
        for (let i = 0; i < (this.legacy ? 5 : 7); i++) {
          const z = cycle(i * 2.6 + s.travel * 0.36, 18.2) - 3;
          this.put("causeway", side * 5.24, z, 0.84, 0.04, side < 0 ? PI : 0, 0, 0, 1.65);
        }
    }
    if (s.id === "tunel") {
      // Each track has a different perimeter. The actual gondola rides it.
      const edges = 48;
      for (let i = 0; i < edges; i++) {
        const a = (i * 2 * PI) / edges,
          b = ((i + 1) * 2 * PI) / edges,
          r = s.rail(a),
          q = s.rail(b);
        this.line(r * cos(a), 6 + r * sin(a), q * cos(b), 6 + q * sin(b), i % 4 ? "42bbca" : "ffa646", 0.16);
      }
      for (let i = 0; i < 3; i++) {
        const radius = cycle(i + t * 0.81, 3) * 1.31;
        this.ring(0, 6, radius, "397ca4");
      }
      return;
    }
    const lean = this.quality.tier >= 2 || this.legacy;
    const maxCliffs = lean ? 6 : 10;
    const cliff = lean ? "cliffLite" : "cliff";
    for (let j = 0; j < maxCliffs; j++) {
      for (const sign of [-1, 1]) {
        const m = this.obj(cliff + (j % 3));
        let z =
          -cycle(j * 8 + (sign === 1 ? 3.5 : 0) - (forward.has(s.id) ? s.travel % 80 : t * 0.55), 80) - 1;
        if (!forward.has(s.id)) z = -j * 4.54 + 4;
        const sz = (0.83 + 0.41 * sin(j * 5 + sign)) * (screen < 0.9 ? 0.82 : 1);
        const d = (this.s * 9 - this.c * z) * this.f * screen * this.width;
        m.position.set(sign * (0.476 * d + sz * (1.17 + 0.31 * sin(j * 3.7))), -0.24, z);
        m.rotation.y = j * 1.42;
        m.scale.setScalar(sz);
        if (!forward.has(s.id) && j > 4) m.visible = false;
        if (lateral.has(s.id)) {
          const row = sign === 1 ? -7.82 : 1.72;
          m.visible = j < 6;
          m.position.set(cycle(j * 4.25 - t * 1.8, 25.5) - 12.75, -0.44, row);
          m.scale.setScalar(0.48);
        }
      }
    }
    // Keep scenery outside the action. A distant centre row used to
    // project right onto the player's flight path.
    if (s.id === "calle") {
      for (let j = 0; j < 6; j++) this.line(-5, 2.05 + j * 1.6, 5, 2.05 + j * 1.6, "fff6c6", 0.045);
      this.line(-4.8, 1.27, 4.8, 1.27, "33efbe", 0.5);
      this.line(-4.8, s.refuge, 4.8, s.refuge, "e8b548", 0.29);
    }
    if (s.id === "carriles") {
      for (const k of [-1, 1])
        for (let j = 0; j < 10; j++) {
          const z = cycle(j * 1.5 + s.travel * 0.38, 15) - 1;
          this.line(4.77 * k, z, 4.77 * k, z + 0.72, j % 2 ? "ff4234" : "fff4db", 0.23);
        }
    }
  }
  // During a recall the world is safe. Steer the same craft to a dock, or
  // aim the launcher at a pod. Align the paths with the actual touch targets.
  // Only redraw on a lane change or resize, never while waiting for an answer.
  supply(pods: number[], top: number, mid: number, selected: number) {
    this.layout();
    for (const p of this.pool.values()) p.count = 0;
    this.scenery();
    const aim = ["flipper", "honda", "comando", "zona"].includes(this.run.id);
    const z = (mid / this.h - this.near) / this.step,
      goal = (top / this.h - this.near) / this.step;
    const at = (x: number, d: number) => ((x / this.w - 0.5) * 11) / this.width - this.offset(d);
    const origin = at(selected >= 0 && !aim ? pods[selected] : this.w / 2, z);
    const size = limit(260 / min(this.w * this.width, this.h), 0.37, 1.1);
    for (let i = 0; i < pods.length; i++) {
      const lit = i === selected;
      const x = at(pods[i], goal);
      this.line(aim ? origin : at(pods[i], z), z, x, goal, lit ? "ffda38" : "88f7ff", lit ? 0.14 : 0.056);
      this.ring(x, goal, 0.45 * size, lit ? "ffda38" : "4effd6");
      if (lit) this.put("gem", x, goal, 0.38 * size, 0.54);
    }
    this.shadow(origin, z, 0.9 * size);
    this.put(
      "hero",
      origin,
      z,
      size,
      0.67,
      aim && selected >= 0 ? (selected - (pods.length - 1) * 0.5) * 0.28 : 0,
    );
    this.flush();
  }
  private flush() {
    // Batch only like meshes. Keep the individual hero and its shadow for
    // the camera and hit cues. No per-frame geometry or shader generation.
    for (const [key, p] of this.pool) {
      const actors = p.objects;
      const grouped =
        this.canBatch &&
        p.count <= 64 &&
        key !== "hero" &&
        !key.startsWith("cliff") &&
        (p.count >= 3 || !!p.batch);
      if (grouped && p.count) {
        if (!p.batch) {
          p.batch = new T.InstancedMesh(actors[0].geometry, actors[0].material, 64);
          p.batch.frustumCulled = false;
          p.batch.instanceMatrix.setUsage(T.DynamicDrawUsage);
          this.scene.add(p.batch);
        }
        for (let i = 0; i < p.count; i++) {
          const o = actors[i];
          o.updateMatrix();
          p.batch.setMatrixAt(i, o.matrix);
        }
        p.batch.count = p.count;
        p.batch.instanceMatrix.needsUpdate = true;
      }
      if (p.batch) p.batch.visible = grouped && p.count > 0;
      for (let i = grouped ? 0 : p.count; i < actors.length; i++) actors[i].visible = false;
    }
    const o = this.pool.get("hero")?.objects[0];
    if (this.portrait && this.dress && o?.visible) {
      const s = this.run,
        t = s.t + s.duel.elapsed;
      if (abs(s.vx) > 0.1) this.face = Math.sign(s.vx);
      o.quaternion.copy(this.eye.quaternion);
      let pose: HeroPose | undefined;
      const inPlay = !s.duel.active;
      if (
        inPlay &&
        ["piedras", "aventura", "calle", "carriles"].includes(s.id) &&
        (s.fallTime || s.y > 0.1)
      ) {
        pose = s.fallTime ? POSES.hurt : s.vy > 0 ? POSES.rise : s.vy < 0 ? POSES.fall : POSES.top;
        if (s.fallTime) o.rotateZ(s.fallTime * 2.4);
      } else if (inPlay && s.id === "selva") {
        if (s.fallTime) {
          pose = POSES.hurt;
          o.rotateZ(min(2.36, s.fallTime * 3.15));
        } else if (s.pan > 0) {
          pose = s.perch.kind ? POSES.land : POSES.climbA;
        } else if (!s.latched) pose = s.vz < -1 ? POSES.rise : s.vz > 1 ? POSES.fall : POSES.top;
        else if (!s.perch.kind) {
          pose = sin(s.swing) > 0 ? POSES.climbA : POSES.climbB;
          o.rotateZ(s.rope * 0.67);
        } else if (s.perch.kind === 2) pose = s.vz > 0 ? POSES.crouch : POSES.rise;
        if (!s.latched || s.pan || !s.perch.kind) this.face = 1;
      } else if (inPlay && s.recoil > 0.18) pose = POSES.hurt;
      else if (inPlay && s.y > 0.02) pose = s.vy > 1 ? POSES.rise : s.vy < -1 ? POSES.fall : POSES.top;
      else if (inPlay && s.id === "laberinto" && abs(s.vz) > abs(s.vx) + 0.1) {
        pose = { view: s.vz < 0 ? "rear" : "front", f: Math.floor(t * 10) % 8 };
      }
      const frame = Math.floor(t * 10);
      if (
        frame !== this.frame &&
        this.dress(
          this.portrait.image,
          t,
          s.duel.active || abs(s.vx) + abs(s.vz) > 0.1 || s.id === "aventura",
          this.face,
          pose,
        )
      ) {
        this.frame = frame;
        this.portrait.needsUpdate = true;
      }
    }
    this.renderer.render(this.scene, this.eye);
  }
  // A close fly-by shows the actual craft and its opponent before takeoff.
  showcase(time: number) {
    this.layout();
    for (const p of this.pool.values()) p.count = 0;
    const s = this.run;
    s.t = time;
    s.travel = time * 1.13;
    this.scenery();
    const wide = this.w > this.h;
    const actor = (k: string, xy: number, y: number, scale: number, angle: number, pitch: number) => {
      const o = this.obj(k),
        dist = 8;
      const size = dist * this.f * min(this.eye.aspect, 1.4) * scale;
      o.position
        .set(xy * dist * this.f * this.eye.aspect, (0.5 - y) * dist * this.f, -dist)
        .applyMatrix4(this.eye.matrixWorld);
      o.quaternion
        .copy(this.eye.quaternion)
        .multiply(
          new T.Quaternion().setFromEuler(new T.Euler(pitch, angle, 0.077 * sin(time * 1.51), "XYZ")),
        );
      o.scale.setScalar(size);
      return o;
    };
    const dy = this.h < 580 ? 0.373 : 0.413;
    actor(
      "boss",
      wide ? 0.188 : 0.154,
      wide ? 0.375 : dy - 0.097,
      wide ? 0.051 : 0.085,
      -0.5 + 0.32 * sin(time * 0.83),
      0.29,
    );
    const person = [
      "aventura",
      "laberinto",
      "calle",
      "selva",
      "piedras",
      "comando",
      "honda",
      "carriles",
    ].includes(s.id);
    const hero = actor(
      "hero",
      wide ? -0.139 : -0.088,
      (wide ? 0.459 : dy + 0.046) + 0.017 * sin(time * 1.3),
      wide ? 0.118 : person ? 0.254 : 0.214,
      (person ? PI + 0.42 : -0.73) + 0.37 * sin(time * 0.84),
      person ? 0.19 : 0.43,
    );
    if (s.id === "defensor") {
      const o = this.obj("rotor");
      o.position
        .copy(hero.position)
        .add(new T.Vector3(0, 0.88 * hero.scale.x, 0).applyQuaternion(hero.quaternion));
      o.quaternion.copy(hero.quaternion);
      o.rotateY(time * 24);
      o.scale.copy(hero.scale);
    }
    // Submit both instanced materials and the ordinary transparent pass
    // once during the hangar. Offscreen positions keep the preview intact.
    // compile() alone leaves pipeline creation until the first draw on ANGLE.
    if (time === 0 && this.canBatch) {
      for (const key of ["hazard" + s.rule, "glowff2d18", "sparkacffff", "glow081133"]) {
        for (let j = 0; j < 3; j++) this.put(key, -48 - j, 6, 0.05);
      }
      if (s.dogfight) for (let j = 0; j < 3; j++) this.put("foe", -48 - j, 6, 0.05);
      const marker = this.put("ringffda38", -48, 6, 0.05);
      marker.frustumCulled = false;
      this.flush();
      marker.frustumCulled = true;
      return;
    }
    this.flush();
  }
  private raid() {
    const s = this.run,
      r = s.raid;
    if (!r.active) return;
    const t = r.age,
      w = r.warning,
      side = r.side;
    // A countdown is a warning on the surface. Do not render a solid
    // aircraft or car crossing the player without a physical contact.
    for (let i = 0; i < r.locks.length; i++) {
      const a = r.locks[i],
        left = a.at - t,
        tag = a.effect;
      const upcoming = (tag === "relay" || tag === "switch") && r.order !== i;
      if (a.spent) {
        if (
          left > -0.41 &&
          left <= 0 &&
          !a.friendly &&
          tag !== "quiet" &&
          tag !== "gate" &&
          tag !== "ripple"
        ) {
          this.ring(a.x, a.z, a.r * (0.58 - left * 1.82), "ffb63b");
          this.put("glowff2d18", a.x, a.z, a.r * (1 + left * 2), 0.2);
        }
        continue;
      }
      if (left > w + 0.22 && tag !== "relay" && tag !== "switch") continue;
      const safe = a.friendly || tag === "gate" || (tag === "quiet" && r.still);
      const c = upcoming ? "a6b6cd" : safe ? "47ffd4" : left < 0.61 ? "fff05b" : "ff303b";
      const rad = r.radius(a),
        x = a.x,
        z = a.z;
      if (r.lane(a) && !r.fixed) {
        const edges = (dist: number, col: string, width: number) => {
          if (r.vertical) this.line(-5, z + dist, 5, z + dist, col, width);
          else this.line(x + dist, 1, x + dist, 11.9, col, width);
        };
        for (const dir of [-1, 1]) edges(dir * rad, c, 0.107);
        if (tag === "gate" && !r.vertical) {
          for (const dir of [-1, 1]) {
            const d = dir > 0 ? 4.95 - x - rad : x - rad + 4.95;
            if (d > 0.05) this.line(x + dir * rad, z, x + dir * (rad + d), z, "ff3725", 0.34);
          }
        } else if (!safe) edges(0, "ff6533", 0.19);
      }
      if (tag === "ghost" && left < 0.72 && !s.gentle) {
        this.ring(x, z, 0.18, "ff634a");
        continue;
      }
      this.ring(x, z, rad, c);
      if (upcoming) continue;
      if (tag === "ripple") {
        this.ring(x, z, max(0.1, rad - 0.25), "fff8ba");
        if (left > 0.8) this.ring(x, z, 0.39, "ff6732");
      } else if (a.friendly) {
        this.put(tag === "ice" ? "gem" : "guard", x, z, 0.68, 0.68 + 0.16 * sin(5 * t), t * 2.3);
        if (tag === "relay" || tag === "switch")
          for (let j = 0; j <= i; j++) this.put("sparkffec9d", x + 0.39 * (j - i / 2), z - 0.6, 0.13, 0.63);
      } else if (tag === "quiet") {
        this.ring(x, z, rad * (0.4 + (0.6 * max(0, left)) / w), "f9ffff");
        this.line(x - 0.34, z, x - 0.34, z + 0.62, "ffffff", 0.23);
        this.line(x + 0.34, z, x + 0.34, z + 0.62, "ffffff", 0.23);
      } else if (tag !== "gate") {
        const f = limit(left / w, 0, 1);
        this.ring(x, z, max(0.13, rad * f), "fff6e1");
        if (tag === "skim") {
          this.line(x - side * 3.7, z, x, z, c, 0.15);
        } else {
          for (const h of [-1, 1]) this.line(x + h * rad * 0.92, z, x + h * rad * 0.52, z, c, 0.094);
          if (tag === "return") this.ring(x, z, rad * 0.64, "42faed");
          if (tag === "seeker" || tag === "nova") this.line(x - 1.68, z, x + 1.68, z, "ff6533", 0.072);
        }
      }
    }
  }
  private interception() {
    const s = this.run,
      d = s.duel,
      g = d.target;
    const { x, z, mode: k, part: i } = d,
      t = d.t * d.speed;
    const tx = g.x,
      tz = g.z,
      rad = g.radius;
    const gold = "ffd743",
      mint = "42ffd8",
      red = "ff3139",
      white = "fff8ba";
    const tint = d.blocking ? (d.armed ? mint : gold) : !g.open ? red : g.inside ? mint : gold;
    const shipX = 2.4 * sin(t * 0.78);
    this.shadow(shipX, 1.24, 1.6);
    this.put("boss", shipX, 1.24, 0.93, 0.95, 0.32 * sin(t), 0.1 * sin(t * 3), 0.12);
    // A row of shield shards falls from the guardian, one per manoeuvre.
    for (let j = i; j < d.count; j++)
      this.put("gem", shipX + (j - (d.count - 1) / 2) * 0.7, 2.46, 0.32, 0.46, t + j);
    const wave = d.cycle / 2.6;
    switch (k) {
      case 0:
        this.put(i ? "carrier" : "person", tx, tz, 0.92, 0.4);
        if (i) this.put("person", x, z + 0.93, 0.48, 0.63);
        break;
      case 1:
      case 7:
      case 9: {
        const lead = k === 1 ? "sweeper" : k === 7 ? "driver" : "carrier";
        this.put(lead, tx, tz - 1.82, 0.71, 0.7, 0.17 * cos(t));
        for (const a of [-1, 1]) this.line(tx + a * 0.36, tz - 1.4, tx + a * 1.16, tz + 1.4, mint, 0.14);
        if (k === 9) {
          for (const a of [-1, 1]) this.put("shell", tx + a * (4 - 3 * wave), tz, 0.64, 0.5, (-a * PI) / 2);
          if (d.protectedFor) this.ring(x, z, 1.74, mint);
        }
        break;
      }
      case 2:
      case 10: {
        this.line(tx, 3, tx, 10, tint, 0.14);
        const m = k === 2 ? 3.8 : 2.4 + wave * 5.9;
        this.put(k === 2 ? "rock" : "shell", tx, m, 0.81, 0.78, k === 2 ? t : PI);
        if (k === 2) this.ring(tx, m, 0.93, red);
        else this.line(tx, 2.3, tx, m - 0.2, red, 0.26);
        break;
      }
      case 3: {
        const h = 2.65 + wave * 7.52;
        for (const a of [-1, 1]) {
          this.line(a * 5, h, tx + a * rad, h, red, 0.33);
          this.put("mine", tx + a * rad, h, 0.56, 0.43, t);
        }
        this.line(tx - rad, h, tx + rad, h, mint, 0.12);
        break;
      }
      case 4:
      case 13:
        for (const a of [-1, 1]) {
          const q = k === 4 ? 7.3 : a * d.side > 0 ? 3.34 : 8.4;
          this.put(k === 4 ? "core" : "guard", a * 3, q, 0.8);
          this.line(a * 3, q, 0, k === 4 ? 3.5 : 6, i === 2 ? mint : gold);
        }
        break;
      case 5:
        this.ring(0, 6.4, 2.52, "a6b6cd");
        this.put("rock", 0, 6.4, 0.91, 0.7, t);
        this.put("mine", -tx, 12.8 - tz, 0.75, 0.41, -t);
        this.put("gem", tx, tz, 0.52, 0.51, t);
        break;
      case 6:
        this.line(shipX, 1.38, sin(t * 2.8) * 5, 11, red, 0.21);
        this.put("guard", tx, tz - 1, 0.75);
        break;
      case 8:
        for (let j = i; j < 3; j++)
          this.put("mine", [-2.84, 2.84, 0][j] * d.side, j === 2 ? 3.6 : 7.4, 0.77, 0.49, t);
        this.ring(tx, tz, rad * (2 - wave), red);
        break;
      case 11:
        this.line(0, 2, 0, 11, red, 1.36);
        for (let j = 0; j < 6; j++)
          this.put("sparkfb7b14", sin(j * 5 + t) * 0.6, 2 + j * 1.6, 0.28, 0.75 + 0.55 * sin(j + t * 4), t);
        this.put("gem", tx, tz, 0.73, 0.68, t);
        break;
      case 12:
        this.line(-4.6, tz, 4.6, tz, tint, 0.14);
        this.put("sweeper", 3.3 * d.side, tz, 0.83, 0.71, (d.side * PI) / 2);
        break;
    }
    const ax = k === 12 ? x : tx,
      az = [2, 3, 10].includes(k) ? z : tz;
    this.ring(ax, az, rad, tint);
    if (g.inside) this.ring(ax, az, max(0.11, rad * (1 - d.charge / g.hold)), white);
    else this.line(x, z, ax, az, gold, 0.12);
    if (d.protectedFor && i) this.line(x, z, shipX, 1.24, mint, d.protectedFor * 0.48);
    this.shadow(x, z, 0.95);
    this.put("hero", x, z, 0.82, 0.78 + 0.07 * sin(t * 5), 0, 0.13 * sin(t * 3));
    // One tappable circle. A second red ring on the player looked like another target.
    if (d.recoil && !d.blocking) this.ring(x, z, 1.8 - d.recoil * 2, red);
    this.line(-3.2 + 6.4 * (1 - d.t / d.limit), 11.6, 3.2, 11.6, "081133", 0.16);
    this.line(-3.2, 11.6, -3.2 + 6.4 * (1 - d.t / d.limit), 11.6, d.limit - d.t < 5 ? red : mint, 0.16);
  }
  render() {
    this.layout();
    for (const p of this.pool.values()) p.count = 0;
    const s = this.run,
      { x, z, y, foes, id, target: q, t, rule: k } = s;
    this.scenery();
    if (s.duel.active) {
      this.interception();
      this.flush();
      return;
    }
    if (!s.training && !s.nativeCourse) {
      if (k === 1 || k === 7 || k === 9) {
        this.line(s.lane, 3, s.lane, 11, "00bca8", 0.19);
        this.ring(s.lane, 8, 1.22, "4effd6");
        if (k === 9) this.put("guard", s.lane, 7, 0.53);
      }
      if (k === 3) {
        for (const a of [-1, 1]) this.line(a * 5, s.waveZ, s.gate + a * 1.68, s.waveZ, "ff4831", 0.39);
      }
      if (k === 4 || k === 11 || k === 13) {
        const a = k === 13 ? (s.beat % 3) - 1 : s.side;
        this.line(a * 3, 1, a * 3, 12, "00bdd6", 0.46);
        for (let j = 0; j < 4; j++) this.ring(a * 3, cycle(3 * j + t * 2, 12), 0.52, "8bfff8");
      }
      if (k === 5 || k === 8)
        for (let j = 0; j < 4; j++) {
          if (s.mineTimer[j] > s.t) continue;
          const m = s.mine(j);
          this.ring(m.x, m.z, 0.83, k === 8 && s.pulse < 2.3 ? "ffc224" : "ff3139");
          if (k === 5 || s.pulse > 2.3) this.put("mine", m.x, m.z, 0.54, 0.41, t);
        }
      if (k === 12) this.line(-4.9, s.waveZ, 4.9, s.waveZ, "ff5322", 0.28);
    }
    if (s.boss && !s.won && s.dogfight) {
      const bx = s.bossX,
        bz = s.bossZ;
      this.shadow(bx, bz, 1.8);
      this.put("boss", bx, bz, 1.08 + 0.06 * s.phase, 1.1, 0.15 * sin(t), sin(t * 2.4) * 0.135, 0.21);
      this.ring(s.weakX, bz, 0.7 + 0.11 * sin(t * 5.5), "fff276");
      for (let j = s.seals; j < 3; j++) {
        const a = t * 1.22 + j * 2.094;
        this.put("sparkff8d2a", bx + 1.93 * cos(a), bz + 1.46 * sin(a), 0.26, 0.84, t);
      }
      if (s.reward > 0.38) this.ring(bx, bz, 2.2, "fff5bc");
    }
    if (id === "laberinto") vault(this);
    const human = [
      "aventura",
      "laberinto",
      "calle",
      "selva",
      "piedras",
      "comando",
      "honda",
      "carriles",
    ].includes(id);
    features(this);
    if (id === "calle") {
      const goalZ = s.island ? s.refuge : 1.25;
      this.ring(s.crossing, goalZ, 1.13, s.weak ? "ffcf32" : "f93856");
      this.put("beacon", s.crossing, goalZ, 0.8, 0.58, 0.52 * sin(t * 2), 0, -0.66);
      this.line(x, z, s.crossing, goalZ, "ffce46", 0.09);
    }
    if (id === "piedras") {
      this.put("stone", s.active ? s.from : x, s.active ? s.takeoff : z, 1, 0.09);
    }
    if (
      ["piedras", "zona", "comando", "tunel", "defensor", "meteoros", "honda"].includes(id) &&
      !(id === "piedras" && s.pan)
    ) {
      const kind = targetMesh(this);
      if (id !== "honda" && !(id === "zona" && s.task === 2 && !s.watch)) {
        this.ring(q.x, q.z, 1.09 + 0.1 * sin(t * 6), s.weak ? "ffcf32" : "f93856");
        this.put(
          kind,
          q.x,
          q.z,
          kind === "stone" ? 1.1 : 0.82,
          kind === "stone" ? 0.06 : 0.51,
          kind === "gem" ? t * 2 : kind === "person" ? PI : 0,
        );
      } else if (id === "zona") this.put("glow16cceb", q.x, q.z, 0.88, 0.11);
      if (id === "defensor" && s.lock > 0) this.ring(x, z, 1.55 - s.lock, "26ffce");
      if (id === "tunel") this.line(x, z, 0, 6, "34c5e3", 0.048);
      if (id === "honda") {
        for (let i = 1; i <= 8; i++) {
          const f = i / 8;
          this.put("sparkffec9d", x + (q.vx - x) * f, z + (q.vz - z) * f, 0.104, 0.48 + sin(f * PI) * 1.74);
        }
        this.ring(q.vx, q.vz, 0.58, "ffffff");
      }
      if (id === "zona") this.ring(x, z - 3, 0.82, "ffffff");
    }
    const marked = s.dogfight ? s.pilotTarget : null;
    if (id !== "carrera")
      for (const b of foes) {
        if (marked === b) this.ring(b.x, b.z, 1.01 + 0.17 * sin(t * 5));
        if (b.z < -0.25 || b.kind < 0 || abs(b.x) > 5.8) continue;
        if (id === "carriles") {
          lane(this, b);
          continue;
        }
        if (id === "calle") {
          if ((s.task === 3 && abs(b.z - ford(s)) < 0.45) || (s.task === 1 && signal(s))) continue;
          if (s.task === 2 && abs(b.z - s.refuge) < 0.4) {
            this.put("railCar", b.x, b.z, 1, 0.56);
            continue;
          }
        }
        const car = id === "calle",
          pickup = id === "capsulas";
        this.shadow(b.x, b.z, 0.68);
        this.put(
          car ? "driver" : id === "meteoros" ? "rock" : pickup ? (b.kind ? "gem" : "mine") : "foe",
          b.x,
          b.z,
          car ? 0.82 : id === "meteoros" && b.kind === 4 ? 0.32 : 0.67,
          0.58,
          car
            ? id === "calle"
              ? (Math.sign(b.vx) * PI) / 2
              : 0
            : pickup || id === "meteoros"
              ? b.t * 1.69
              : sin(b.t) * 0.35,
          car ? 0 : 0.12 * sin(b.t * 4),
        );
        if (pickup && b.kind === 1) this.ring(b.x, b.z, 0.77);
      }
    for (const b of s.shots) {
      if (b.kind >= 20) {
        const k = b.kind - 20;
        const size = k === 8 || k === 11 ? 0.299 : 0.178;
        this.put(
          k === 11 ? "gem" : k === 8 ? "guard" : k % 2 ? "spark8dffea" : "sparkfff4a2",
          b.x,
          b.z,
          size,
          0.54,
          Math.atan2(b.vx, -b.vz),
          k === 8 ? t * 4 : 0,
          0,
          k === 6 ? 7 : k === 2 ? 4 : k === 8 ? 1 : 2.06,
        );
        if (k === 10 || k === 2 || k === 8) this.ring(b.x, b.z, 0.39, "65ffdf");
        continue;
      }
      const bullet = b.kind === 7 ? "rock" : b.kind === 6 ? "mine" : b.kind === 5 ? "gem" : "sparkacffff";
      this.put(
        bullet,
        b.x,
        b.z,
        b.kind >= 5 ? 0.313 : 0.148,
        b.kind === 7 ? 0.4 + sin((b.t / 0.56) * PI) * 1.88 : 0.53,
        0,
        0,
        0,
        b.kind === 3 ? 6 : b.kind >= 5 ? 1 : 2.6,
      );
      if (b.kind === 4) this.ring(b.x, b.z, 0.271, "56ffc9");
    }
    for (const b of s.danger) {
      this.put("hazard" + b.kind, b.x, b.z, 1, 0.37, Math.atan2(b.vx, b.vz), 0, b.kind === 5 ? t * 4 : 0);
      if (this.quality.tier < 2) this.put("glowff2d18", b.x, b.z, 0.45, 0.12);
    }
    if (id === "flipper") {
      const extra = s.bonusBall;
      for (let j = 0; j <= 10; j++) {
        const f = j / 10,
          x = 3.85 - 0.86 * sin(PI * f),
          z = 9 - 7.25 * f,
          rise = 1.48 * sin(PI * f);
        const ramp = this.put("ramp", x, z, 0.7, 0.1 + rise, 0.32 * cos(PI * f), 0, 0.49 * cos(PI * f), 1.3);
        ramp.scale.z *= 1 / this.s;
      }
      if (extra) {
        this.shadow(extra.x, extra.z, 0.62);
        this.put("goldBall", extra.x, extra.z, 0.69, 0.65 + s.rampHeight, t * 3);
      }
      for (const sign of [-1, 1]) {
        this.line(sign * 4.74, 1, sign * 4.74, 10, "e43754", 0.18);
        this.line(sign * 4.74, 1, 0, 0.12, "ffc344", 0.18);
        this.line(sign * 4.74, 9.15, sign * 2.42, 10.25, "8c55fc", 0.2);
      }
      if (s.task === 2) {
        for (let j = 0; j < 5; j++) {
          const dz = 8.95 - j * 1.26;
          this.line(3.72, dz, 4.15, dz - 0.52, "37ffe0", 0.15);
          this.line(4.56, dz, 4.15, dz - 0.52, "37ffe0", 0.15);
        }
      }
      for (let j = 0; j < s.pins; j++) {
        const p = s.bumper(j);
        if (s.task === 1 && s.pinLights & (1 << j)) continue;
        this.put(s.task === 1 ? "breakable" : s.task === 3 ? "switchPad" : "guard", p.x, p.z, 0.82, 0.23);
        if (s.pinLights & (1 << j)) this.ring(p.x, p.z, 1.27, "30ffaf");
        if (s.magnet && s.litPin === j) {
          const tint = s.flipCue ? "42ffd8" : "ffbc3f";
          this.line(s.ball.x, s.ball.z, p.x, p.z, tint, 0.12);
          this.ring(p.x, p.z, 1.28 + 0.14 * sin(t * 10), tint);
          this.ring(s.ball.x, s.ball.z, 0.82, tint);
        } else this.ring(p.x, p.z, 1.07, s.returns > 0 ? "ffda38" : "a2aec4");
      }
      for (const a of [-1, 1])
        this.line(
          a * 4.25,
          10.2,
          a * 0.14,
          11.22 - 2.15 * (a < 0 ? s.left : s.right),
          s.flipCue ? "42ffd8" : "ffe84a",
          0.43,
        );
    }
    if (!s.training && !s.nativeCourse) this.raid();
    const course = s.course;
    if (course) {
      const { x: tx, z: tz, radius, inside, hold } = course;
      const col = inside ? "42ffd8" : "ffc128";
      this.ring(tx, tz, radius, col);
      if (!inside) this.line(s.x, s.z, tx, tz, "ffce46", 0.12);
      else this.ring(tx, tz, radius * (1 - min(0.98, s.heldFor / hold)), "ffffff");
      this.put("beacon", tx, tz, 0.62, 0.71 + 0.08 * sin(t * 5), 0.52 * sin(t * 2), 0, -0.66);
    }
    if (id === "flipper" && s.loft > s.dropAfter) this.line(s.ball.x, s.ball.z, s.ball.x, 10, "ffef82", 0.18);
    const px = s.arenaX,
      pz = s.arenaZ;
    if (id !== "selva") this.shadow(px, pz, id === "laberinto" ? 0.46 : 0.92);
    if (!s.training && (s.shield || s.block > 0 || (s.active && s.dogfight)))
      this.ring(px, pz, id === "laberinto" ? 0.52 : id === "selva" ? 0.73 : 1.06, "26f7fb");
    if (!s.training && !s.weak) this.ring(px, pz, 1.44, "ff3855");
    if (id === "neon" && s.active > 0) this.ring(x, z, 3.14 - s.active * 3, "54ffec");
    if (s.flash > 0) this.ring(px, pz, 1.35 + (0.6 - s.flash) * 2, "ffe951");
    const scale =
      id === "laberinto"
        ? 0.72
        : id === "selva"
          ? 1.17
          : human
            ? 1.22
            : id === "aviones" || id === "escuadron" || id === "zona"
              ? 0.85
              : 0.88;
    const rot = id === "tunel" ? s.angle - PI / 2 : id === "capsulas" ? PI / 2 : s.angle;
    const kick = s.recoil * sin(s.recoil * 19);
    const o = this.put(
      "hero",
      px,
      pz + (id === "laberinto" ? -0.24 : 0) + kick * 0.54,
      scale,
      0.74 + y,
      rot,
      s.roll + kick,
    );
    if (id === "flipper") o.rotation.set(-t * 2.5, t * 1.7, px * 0.46);
    if (human && !s.active && id !== "selva" && id !== "honda") {
      const stride = Math.min(1, Math.hypot(s.vx, s.vz) * 0.18 + (id === "aventura" ? 0.8 : 0));
      o.rotation.z += stride * 0.088 * sin(t * 12);
      o.position.y += stride * 0.067 * Math.abs(sin(t * 12)) * this.modelScale;
    }
    if (y > 0) {
      this.project(px, pz);
      o.position.y += y * this.modelScale * 0.69;
    }
    if (id === "defensor") {
      this.put("rotor", x, z, 1, 1.51, t * 33);
      if (s.carrying)
        this.put(
          s.task === 1 ? "waterTank" : s.task === 2 ? "freight" : "person",
          x,
          z + 0.79,
          0.48,
          0.45,
          PI,
        );
    }
    if (id === "escuadron")
      for (const a of [-1, 1]) this.put("hero", x + a * (s.shift ? 1.5 : 0.52), z + 0.52, 0.37, 0.61);
    if (id === "aviones" || id === "zona") {
      for (const a of [-1, 1])
        for (let j = 0; j < 3; j++)
          this.put(
            "spark80faff",
            x + 0.32 * a,
            z + 1.07 + j * 0.32,
            0.13 - j * 0.026,
            0.53,
            0,
            0,
            0,
            (s.boost ? 3 : 1.46) + cos(t * 24) * 0.45,
          );
    }
    for (const b of s.sparks)
      this.put(
        b.kind ? "sparkfff28a" : "spark6effdb",
        b.x,
        b.z,
        (0.51 - b.t) * 0.32,
        0.44 + sin(b.t * 6) * 0.88,
        b.t * 13,
        0,
        0,
        1.93,
      );
    effects(this);
    this.flush();
  }
  dispose() {
    for (const p of this.pool.values()) {
      p.batch?.dispose();
      p.objects[0].geometry.dispose();
      const mat = p.objects[0].material as T.Material;
      if (!common.has(mat)) mat.dispose();
    }
    this.portrait?.dispose();
    this.floor.material.uniforms.noise.value.dispose();
    this.floor.material.dispose();
    this.floor.geometry.dispose();
    this.renderer.dispose();
  }
}
