import * as T from "three";
import { GLTFLoader, type GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import boy from "../../../src-art/secret/ready/heroes/boy.glb?url";
import girl from "../../../src-art/secret/ready/heroes/girl.glb?url";
import armor from "../../../src-art/secret/ready/heroes/armor.glb?url";
import goblin from "../../../src-art/secret/ready/villains/goblin.glb?url";
import bat from "../../../src-art/secret/ready/villains/bat.glb?url";
import slime from "../../../src-art/secret/ready/villains/slime.glb?url";
import wyvern from "../../../src-art/secret/ready/villains/wyvern.glb?url";
import scroll from "../../../src-art/secret/ready/places/rolled-scroll.glb?url";
import oak from "../../../src-art/secret/ready/places/twisted-dead-oak.glb?url";
import { type Gear } from "../store";
import { wear, METAL, PART } from "../../../scripts/secret/wear.js";

export type Outfit = { hero: "boy" | "girl"; gear: (piece: Gear) => number };
export async function load(outfit: Outfit, report: (p: number) => void) {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),
    tex = new T.TextureLoader();
  let count = 0;
  const ready = <A>(thing: A) => {
    report(++count / 13);
    return thing;
  };
  const get = (url: string) => loader.loadAsync(url).then(ready);
  const surface = async (url: string) => {
    const t = await tex.loadAsync(url);
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.anisotropy = 2;
    return ready(t);
  };
  const [player, knight, monster, paper, tree, stones, normal, rock, earth, night, scout, wing, blob] =
    await Promise.all([
      get(outfit.hero === "boy" ? boy : girl),
      outfit.gear("sword") ||
      Object.keys(PART).some((p) => outfit.gear(p === "plate" ? "breastplate" : (p as Gear)))
        ? get(armor)
        : ready(null),
      get(wyvern),
      get(scroll),
      get(oak),
      surface("/secret/stones-7c6e0650.jpg"),
      surface("/secret/relief-98728ebf.jpg"),
      surface("/secret/rock-ea21137a.jpg"),
      surface("/secret/earth-2c176cd4.jpg"),
      surface("/hero/bg/night.webp"),
      get(goblin),
      get(bat),
      get(slime),
    ]);
  night.colorSpace = rock.colorSpace = T.SRGBColorSpace;
  if (knight) {
    const suit: Record<string, string> = {};
    for (const key of Object.keys(PART)) {
      const tier = outfit.gear(key === "plate" ? "breastplate" : (key as Gear));
      if (tier) suit[key] = Object.keys(METAL)[tier - 1];
    }
    const parts = wear(T, player.scene, knight.scene, outfit.hero, suit) as T.SkinnedMesh<
      T.BufferGeometry,
      T.MeshStandardMaterial
    >[];
    for (const part of parts) {
      const m = part.material;
      // Cool steel in the shadow and warm, polished edges, even without a reflection probe.
      m.metalness *= 0.56;
      m.roughness = Math.max(0.29, m.roughness);
      if (part.name === "belt" || part.name === "shoes") m.color.multiplyScalar(0.49);
      if (part.name === "shield") m.color.lerp(new T.Color(0x154b86), 0.38);
      if (["Cape", "Plume"].includes(part.userData.piece)) {
        m.color.set(0xa31029);
        m.roughness = 0.88;
        m.metalness = 0.05;
        // Expanding fabric along split normals opens seams in the cape.
        m.onBeforeCompile = () => {};
        m.customProgramCacheKey = () => "fabric";
        if (part.userData.piece === "Cape") {
          for (const inverse of part.skeleton.boneInverses)
            inverse.premultiply(new T.Matrix4().makeTranslation(0, 0.01, -0.085));
        }
      }
    }
  }
  if (!outfit.gear("sword")) {
    const staff = new T.Group();
    const stick = new T.Mesh(
      new T.CylinderGeometry(0.029, 0.021, 1.54, 9),
      new T.MeshStandardMaterial({ color: 0x9f5625 }),
    );
    staff.add(stick);
    const brass = new T.MeshStandardMaterial({ color: 0xffbe52, metalness: 0.35 });
    for (const y of [-0.74, 0.6, 0.685, 0.73]) {
      const band = new T.Mesh(new T.CylinderGeometry(0.046, 0.043, 0.04, 10), brass);
      band.position.y = y;
      staff.add(band);
    }
    const gem = new T.Mesh(new T.OctahedronGeometry(0.085), new T.MeshBasicMaterial({ color: 0x6affff }));
    gem.position.y = 0.8;
    gem.scale.y = 1.7;
    staff.add(gem);
    staff.rotation.x = Math.PI / 2;
    staff.position.set(0.01, 0.075, 0.3);
    staff.name = "staff";
    player.scene.getObjectByName("RightHand")!.add(staff);
  }
  return { player, knight, scout, wing, blob, monster, paper, tree, stones, normal, rock, earth, night };
}
export type Art = Awaited<ReturnType<typeof load>>;
export class Actor {
  private mixer: T.AnimationMixer;
  private action?: T.AnimationAction;
  readonly body: T.Group;
  constructor(private art: GLTF) {
    this.body = art.scene;
    this.mixer = new T.AnimationMixer(this.body);
    this.body.traverse((o) => {
      if (o instanceof T.SkinnedMesh) o.frustumCulled = false;
    });
    this.play(art.animations.some((a) => a.name === "Idle") ? "Idle" : art.animations[0].name);
  }
  play(name: string, seconds = 0, loop = true, force = false) {
    if (!force && this.action?.getClip().name === name) return;
    const clip = this.art.animations.find((a) => a.name === name)!;
    const action = this.mixer.clipAction(clip);
    if (this.action !== action) this.action?.fadeOut(0.12);
    action.reset().setLoop(loop ? T.LoopRepeat : T.LoopOnce, loop ? Infinity : 1);
    action.clampWhenFinished = true;
    action.setEffectiveTimeScale(seconds ? clip.duration / seconds : 1);
    this.action = action.fadeIn(0.12).play();
  }
  step(dt: number) {
    this.mixer.update(dt);
  }
}
