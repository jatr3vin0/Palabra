import {riverBeasts} from "./beasts";
import * as T from "three";
import { GLTFLoader, type GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { walkingStick } from "./staff";
import fist from "../../../src-art/secret/ready/heroes/grip.glb?url";
import boy from "../../../src-art/secret/ready/heroes/boy.glb?url";
import girl from "../../../src-art/secret/ready/heroes/girl.glb?url";
import armor from "../../../src-art/secret/ready/heroes/armor.glb?url";
import dreamKnight from "../../../src-art/secret/ready/villains/ghost-knight.glb?url";
import ogre from "../../../src-art/secret/ready/villains/ogre.glb?url";
import satyr from "../../../src-art/secret/ready/villains/minotaur.glb?url";
import drake from "../../../src-art/secret/ready/villains/fire-dragon.glb?url";
import goblin from "../../../src-art/secret/ready/villains/goblin.glb?url";
import bat from "../../../src-art/secret/ready/villains/bat.glb?url";
import slime from "../../../src-art/secret/ready/villains/slime.glb?url";
import worm from "../../../src-art/secret/ready/villains/sand-worm.glb?url";
import wolf from "../../../src-art/secret/ready/villains/werewolf.glb?url";
import chimera from "../../../src-art/secret/ready/villains/chimera.glb?url";
import lord from "../../../src-art/secret/ready/villains/dragon.glb?url";
import gargoyle from "../../../src-art/secret/ready/villains/stone-gargoyle.glb?url";
import spider from "../../../src-art/secret/ready/villains/giant-spider.glb?url";
import giant from "../../../src-art/secret/ready/villains/stone-golem.glb?url";
import serpent from "../../../src-art/secret/ready/villains/sea-serpent.glb?url";
import wyvern from "../../../src-art/secret/ready/villains/wyvern.glb?url";
import scroll from "../../../src-art/secret/ready/places/rolled-scroll.glb?url";
import oak from "../../../src-art/secret/ready/places/twisted-dead-oak.glb?url";
import { type Gear } from "../store";
import { wear, METAL, PART } from "../../../scripts/secret/wear.js";

export type Outfit = { hero: "boy" | "girl"; gear: (piece: Gear) => number };
import adversary5 from "../../../src-art/secret/ready/villains/magma-elemental.glb?url";
import adversary6 from "../../../src-art/secret/ready/villains/swamp-hydra.glb?url";
import adversary7 from "../../../src-art/secret/ready/villains/three-headed-hound.glb?url";
import adversary9 from "../../../src-art/secret/ready/villains/frost-troll.glb?url";
import adversary10 from "../../../src-art/secret/ready/villains/war-dragon.glb?url";
import adversary11 from "../../../src-art/secret/ready/villains/lava-giant.glb?url";
import adversary13 from "../../../src-art/secret/ready/villains/minotaur-plain.glb?url";
import adversary15 from "../../../src-art/secret/ready/villains/crystal-dragon.glb?url";
import adversary17 from "../../../src-art/secret/ready/villains/manticore.glb?url";
import adversary18 from "../../../src-art/secret/ready/villains/giant-spider.glb?url";
const bosses:Record<number,string>={2:serpent,5:adversary5,6:adversary6,7:adversary7,9:adversary9,10:adversary10,11:adversary11,13:adversary13,15:adversary15,17:adversary17,18:adversary18}
export async function load(outfit: Outfit, report: (p: number) => void, level = 1, chapter=0) {
  const special=level===1||chapter===10||chapter===11?bosses[chapter]:undefined
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),
    tex = new T.TextureLoader();
  let count = 0;
  const ready = <A>(thing: A) => {
    report(++count / (level>=4?16:14));
    return thing;
  };
  const get = (url: string) => loader.loadAsync(url).then(ready);
  const surface = async (url: string) => {
    const t = await tex.loadAsync(url);
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.anisotropy = 2;
    return ready(t);
  };
  // The port has its own sky, plaster and paving. Keep the shared portal rock.
  const landscape=["","","lagoon","desert","sunset","castle","meadow","cross","peaks","palace","ruins","night","deep","camp","r25","mine","castle","snow","ruins","night","city"][chapter]
  const terrain = (url: string) => (level >= 2 && level<9 ? ready(new T.Texture()) : surface(url));
  const [player, knight, monster, paper, tree, stones, normal, rock, earth, night, scout, wing, blob, hand,web,guest] =
    await Promise.all([
      get(outfit.hero === "boy" ? boy : girl),
      level===8 || outfit.gear("sword") ||
      Object.keys(PART).some((p) => outfit.gear(p === "plate" ? "breastplate" : (p as Gear)))
        ? get(armor)
        : ready(null),
      get(special??(level===12?lord:level===11?dreamKnight:level===10?ogre:level===9?lord:level===8?worm:level===7?wolf:level===6?chimera:level===5?lord:level===4?gargoyle:level === 3 ? giant : level === 2 ? serpent : wyvern)),
      get(scroll),
      level >= 2 ? ready({ scene: new T.Group() }) : get(oak),
      terrain("/secret/stones-7c6e0650.jpg"),
      terrain("/secret/relief-98728ebf.jpg"),
      surface("/secret/rock-ea21137a.jpg"),
      landscape&&level===1?surface("/hero/bg/ter-wood.webp"):terrain("/secret/earth-2c176cd4.jpg"),
      level===9?surface("/secret/gorge-4452c2fe.jpg"):level===8?surface("/secret/fair-10e4b2b1.jpg"):level===7?surface("/secret/hollow-00cb53ce.jpg"):level===6?surface("/secret/peaks-fc996f8d.jpg"):terrain(landscape?"/hero/bg/"+landscape+".webp":"/hero/bg/night.webp"),
      get(goblin),
      get(riverBeasts(level)?drake:bat),
      get(slime),
      get(fist),
      level>=4||chapter>0 ? get(riverBeasts(level)?satyr:spider):null,
      get(outfit.hero==="boy"?girl:boy),
    ]);
  if(level>=9)stones.colorSpace=earth.colorSpace=T.SRGBColorSpace;
  night.colorSpace = rock.colorSpace = T.SRGBColorSpace;
  if (knight && (outfit.gear("sword") || Object.keys(PART).some(p=>outfit.gear(p==="plate"?"breastplate":p as Gear)))) {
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
    const staff = walkingStick();
    staff.userData.piece="staff";
    staff.rotation.x = Math.PI / 2;
    if (outfit.hero === "boy") staff.position.set(-0.136, -0.047, 0.04);
    else staff.position.set(-0.081, -0.013, 0.004);
    player.scene.getObjectByName("RightHand")!.add(staff);
  }
  return { special, web,guest, player, knight, hand, scout, wing, blob, monster, paper, tree, stones, normal, rock, earth, night };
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
