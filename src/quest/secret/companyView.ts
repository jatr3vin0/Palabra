import * as T from "three";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";
import { Actor, type Art } from "./load";
import { glow, shade } from "./valley";
import { Night } from "./towerView";
import { travelers } from "./company";
import { isWoman } from "./peregrinas";
import type { Game } from "./game";

type Role = keyof typeof travelers;
const dyes = {
  caridad: 0xe94c74,
  piedad: 0x00b985,
  esperanza: 0x61baff,
  interprete: 0x9152d3,
  vigilante: 0x3971bb,
  mundano: 0x332840,
  pasion: 0xf0522a,
  obstinado: 0x9e795a,
};

// A scarf band, a brass watchman's crest and the merchant's tall hat.
// Fasten each to the head bone so the brim follows the greeting.
function headdress(face: Role, city:boolean) {
  const hat = new Night(),
    cloth = dyes[face],
    brass = 0xffcb58;
  const merchant = face === "mundano",
    guard = face === "vigilante";
  if (merchant || guard || face === "interprete" || face === "obstinado")
    hat.post(0, 0.17, 0, merchant ? 0.32 : 0.265, merchant ? 0.34 : 0.27, 0.046, cloth, 14);
  hat.post(0, merchant ? 0.36 : 0.26, 0, merchant ? 0.233 : 0.165, 0.212, merchant ? 0.38 : 0.16, cloth, 14);
  hat.post(0, 0.217, 0, 0.207, 0.218, 0.045, brass, 14);
  if (guard || face === "pasion" || face === "esperanza")
    hat.put(
      new T.OctahedronGeometry(0.13).scale(0.38, 1.65, 0.3),
      0.13,
      0.42,
      0,
      face === "pasion" ? 0xff9350 : 0xfff4ca,
      -0.31,
    );
  hat.put(new T.OctahedronGeometry(0.063), 0, 0.23, 0.213, brass);
  const mesh = hat.mesh();
  mesh.position.y = city ? -.007 : 0.07;
  mesh.scale.set(0.76, 0.85, 0.76);
  mesh.visible = false;
  return mesh;
}

// The pilgrim's shoulder wrap sits on the base of the neck so it moves
// with the torso while they turn to look at a passing traveler.
function mantle(face:Role){
  const folds=new Night(), dye=dyes[face]
  for(const d of [-1,1]){
    folds.put(new T.SphereGeometry(1,12,7).scale(.173,.067,.151),d*.11,-.053,.021,dye,-d*.26)
    folds.put(new T.TorusGeometry(1,.074,4,18).scale(.17,.15,.071),d*.103,-.081,.02,0xf9b853,-d*.26,0,Math.PI/2)
  }
  folds.put(new T.TorusGeometry(1,.26,6,22).scale(.128,.124,.125),0,.004,.023,dye,0,0,Math.PI/2)
  folds.put(new T.OctahedronGeometry(.052).scale(.79,1,.42),0,-.052,.171,0xffcb57)
  folds.put(new T.OctahedronGeometry(.029).scale(.79,1,.38),0,-.052,.186,0x1cdadb)
  return folds.mesh()
}

// Reuse the two pilgrim skeletons. At most one extra actor can be drawn,
// and none while fighting, in a cutscene, or on the other side of a wall.
export function roadside(scene: T.Scene, g: Game, art: Art, soft: T.Texture) {
  const city=g.trip?.chapter===1
  const cast = [art.player, art.guest].map((src) => {
    const actor = new Actor({ ...src, scene: clone(src.scene) as T.Group });
    const colors: { material: T.MeshStandardMaterial; base: T.Color }[] = [];
    actor.body.traverse((o) => {
      if (o.userData.piece) o.visible = false;
      if (o instanceof T.Mesh && o.material instanceof T.MeshStandardMaterial) {
        o.material = o.material.clone();
        colors.push({ material: o.material, base: o.material.color.clone() });
      }
    });
    const hats = new Map<Role, T.Mesh>();
    scene.add(actor.body);
    const scarves=new Map<Role,T.Mesh>()
    return { actor, colors, hats, scarves,head:actor.body.getObjectByName("Head") };
  });
  const ground = shade(1.57, 1.12),
    beacon = glow(soft, 0xffcb50, 0.62, 0.62);
  scene.add(ground, beacon);
  let prior = "";
  return (dt: number, tier: number) => {
    const v = g.vault;
    const s = v && g.company.nearest(g, v, tier >= 2 ? 8 : 14);
    ground.visible = beacon.visible = false;
    for (const person of cast) person.actor.body.visible = false;
    if (!v || !s || Math.hypot(s.x - v.x, s.z - v.z) < 0.86) return;
    const { actor, colors, hats, scarves,head } = cast[Number(isWoman(s.face) !== (g.outfit.hero === "girl"))];
    if (prior !== s.face) {
      const dye = new T.Color(dyes[s.face]);
      if (!hats.has(s.face)) {
        const mesh = headdress(s.face,city);
        if(city){
          const wrap=mantle(s.face)
          actor.body.getObjectByName("Neck")?.add(wrap)
          scarves.set(s.face,wrap)
        }
        actor.body.getObjectByName("Head")?.add(mesh);
        hats.set(s.face, mesh);
      }
      for (const [name, mesh] of scarves) mesh.visible = name === s.face;
      for (const [name, mesh] of hats) mesh.visible = name === s.face;
      for (const { material, base } of colors) material.color.copy(base).lerp(dye, 0.3);
      prior = s.face;
    }
    actor.body.visible = ground.visible = true;
    actor.body.position.set(s.x, 0, s.z);
    actor.body.scale.setScalar(s.face === "vigilante" ? 1.08 : s.face === "pasion" ? 0.9 : 1);
    actor.body.rotation.y = Math.atan2(v.x - s.x, v.z - s.z);
    const settled = g.company.spent & s.id;
    actor.play(
      settled || g.company.open ? "Idle" : s.face === "pasion" ? "Victory" : "Look Around",
      s.face === "pasion" ? 1.9 : 2.6,
    );
    actor.step(dt);
    if(city&&head){
      // A familiar face nods, the traders size you up, Obstinado shakes his head.
      const look=Math.sin(g.time*3.3)*.14
      if(s.face==="obstinado")head.rotation.y+=look*1.5
      else if(s.face==="mundano"||s.face==="pasion")head.rotation.z+=.18+look*.32
      else head.rotation.x+=look*(settled?.36:1)
    }
    ground.position.set(s.x, 0.032, s.z);
    beacon.visible = !(g.company.spent & s.id);
    beacon.position.set(s.x, (city?1.82:2.38) + 0.09 * Math.sin(g.time * 3), s.z);
  };
}
