// Puts the armor of src-art/secret/ready/heroes/armor.glb on boy.glb or girl.glb: same bone names, so every piece follows every movement.
// One set of shapes, the metal is only colour. Tried with pictures: any mix of the 6 pieces and 8 metals. Take it, change it, or do it better.
//   wear(THREE, heroScene, armorScene, "boy", { helmet: "gold", sword: "wood" })
export const METAL = { wood: [0x8a5a2e, 0, .8], bronze: [0xb8763a, .95, .38], iron: [0x5d6068, .9, .55], steel: [0xc4ccd6, 1, .25], silverWord: [0xe8eef8, 1, .16], holySilver: [0xf4f8ff, 1, .1], gold: [0xffc23a, 1, .2], celestialGold: [0xffd970, 1, .1] };
export const PART = { helmet: /^(Helmet|Coif|Plume)/, plate: /^(Cape|Cuirass|Pauldron|ArmPlates|Elbow)/, belt: /^(Belt|Fauld)/, shoes: /^(Boot|LegPlates|Knee)/, sword: /^Sword/, shield: /^Shield/ };
export const FIT = { boy: { helmet: 1.27, plate: 1.3, belt: 1.42, shoes: 1.42, sword: 1.12, shield: 1.24 }, girl: { helmet: 1.06, plate: 1.04, belt: 1.25, shoes: 1.18, sword: 1.1, shield: 1.21 } }; // size of each piece around its bone
const FAT = { helmet: .004, plate: .01, belt: .01, shoes: .008, sword: 0, shield: 0 }; // pushed out a little so that cloth stays inside
export function wear(T, hero, armor, who, set) {
  const bones = {}, todo = [], done = []; hero.traverse((o) => { if (o.isBone) bones[o.name] = o; });
  armor.updateMatrixWorld(true); armor.traverse((o) => { if (!o.isSkinnedMesh) return; const p = Object.keys(PART).find((x) => PART[x].test(o.name) || PART[x].test(o.parent.name)); if (p && set[p]) todo.push([o, p]); });
  for (const [o, p] of todo) {
    const f = FIT[who][p], inv = [], list = o.skeleton.bones.map((b, i) => { let x = b; while (x && !bones[x.name]) x = x.parent; inv.push(new T.Matrix4().makeScale(f, f, f).multiply(o.skeleton.boneInverses[x ? o.skeleton.bones.indexOf(x) : i])); return bones[x?.name ?? "Hips"]; });
    const [color, metalness, roughness] = METAL[set[p]], m = new T.MeshStandardMaterial({ color, metalness, roughness, side: T.DoubleSide, normalMap: o.material.normalMap });
    m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace("#include <skinning_vertex>", `#include <skinning_vertex>\n transformed += normalize(objectNormal) * ${FAT[p].toFixed(3)};`); }; m.customProgramCacheKey = () => "wear" + p;
    const x = new T.SkinnedMesh(o.geometry, m); x.name = p; x.userData.piece = o.name; x.frustumCulled = false; hero.add(x); x.bind(new T.Skeleton(list, inv), new T.Matrix4()); done.push(x);
  }
  return done;
}
