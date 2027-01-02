import * as T from "three";
import type { Game } from "./game";
import type { Art } from "./load";
import { Batch, pi, tau, clamp, glow } from "./valley";

import { walkingStick } from "./staff";

function metal(batch: Batch) {
  const m = batch.mesh();
  m.geometry.computeVertexNormals();
  return new T.Mesh(
    m.geometry,
    new T.MeshStandardMaterial({ vertexColors: true, metalness: 0.41, roughness: 0.27, side: T.DoubleSide }),
  );
}
function blade(tint: number) {
  const pos: number[] = [],
    colors: number[] = [];
  const rings = [
    [0.103, 0.052],
    [0.189, 0.057],
    [0.229, 0.047],
    [0.268, 0.056],
    [0.79, 0.034],
    [0.948, 0.024],
    [1.09, 0],
  ];
  const ridges = [-1, -0.79, -0.21, 0, 0.21, 0.79, 1],
    thick = [0, 0.011, 0.019, 0.014, 0.019, 0.011, 0];
  const paint = [0xffffff, tint, 0x6d552f, 0xe5b668, tint, 0xfff8cb];
  for (const side of [-1, 1])
    for (let r = 1; r < rings.length; r++)
      for (let j = 0; j < 6; j++) {
        for (const [i, k] of [
          [r - 1, j],
          [r - 1, j + 1],
          [r, j + 1],
          [r - 1, j],
          [r, j + 1],
          [r, j],
        ]) {
          const [y, w] = rings[i];
          pos.push(w * ridges[k], y, side * thick[k] * Math.min(1, w / 0.03));
          colors.push(
            ...new T.Color(paint[j]).multiplyScalar((j === 1 ? 0.68 : 1) * (r === 1 ? 0.6 : 1)).toArray(),
          );
        }
      }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  const mat = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    metalness: 0.44,
    roughness: 0.23,
  });
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      `
    float line=dot(reflect(-normalize(vViewPosition),normal),normalize(vec3(.57,.8,.1)));
    outgoingLight += (vec3(.42,.67,.95)*pow(abs(line),5.)+.13*diffuseColor.rgb);
    #include <opaque_fragment>`,
    );
  };
  return new T.Mesh(g, mat);
}
export function arms(art: Art, g: Game, soft: T.Texture) {
  const stage = new T.Scene(),
    camera = new T.PerspectiveCamera(60, 1, 0.02, 4);
  const sun = new T.DirectionalLight(0xffedc2, 2.34);
  sun.position.set(-3, 6, 3);
  const blue = new T.DirectionalLight(0xb1edff, 2.64);
  blue.position.set(1, 2, -3);
  const grip = new T.Group(),
    shield = new T.Group();
  const gear = g.outfit.gear,
    staff = !gear("sword");
  const gold = 0xe9ab43,
    bronze = 0x895324,
    steel = 0xebfaff,
    enamel = 0x103d69;
  const alloy = (n: number) =>
    [0x59301c, 0xb37032, 0xd69659, 0x94a3ac, 0xbdcad6, 0xe4ecff, 0xf3fcff, 0xffc558, 0xffda70][n];
  const body = new Batch(),
    stud = new Batch();
  // Pose from the fitted knight's grasp. Keep the hand on the weapon
  // while the lower arm pivots about the wrist toward the player's elbow.
  const hand = art.hand.scene.getObjectByName("Fist") as T.Mesh;
  const sleeve = art.hand.scene.getObjectByName("Sleeve") as T.Mesh;
  const handScale = 1.72;
  hand.scale.setScalar(handScale);
  // The source bracer begins 44 mm from the joint.
  sleeve.geometry.translate(0, -0.044, 0);
  grip.add(hand);
  stage.add(sleeve);
  if(g.trip?.chapter===1){
    // Fit the leather to the wrist joint so the cuff never lags the hand.
    const trim=new Batch()
    trim.post(0,.035,0,.066,.054,.071,0x4b2730,14,false)
    for(const y of [.007,.019,.062,.073]){
      const r=.057+y*.16
      trim.post(0,y,0,r,r+.001,.006,y===.019?bronze:gold,14,false)
    }
    for(let j=0;j<10;j++){
      const a=j*tau/10
      trim.put(new T.OctahedronGeometry(.009).scale(1,1.46,.46),.063*Math.sin(a),.04,.063*Math.cos(a),j%2?gold:0x35ccc5,0,a,0,false)
    }
    sleeve.add(metal(trim))
  }
  const cuff = new T.Vector3(0.1285, -0.0428, -0.0505);
  const elbow = new T.Vector3(),
    inverse = new T.Quaternion();
  const line = new T.Vector3(),
    upAxis = new T.Vector3(0, 1, 0);
  const sword = blade(gear("sword") < 3 ? alloy(gear("sword")) : steel);
  if (staff) {
    grip.add(walkingStick());
  } else {
    body.post(0, 0, 0, 0.026, 0.027, 0.38, 0x441e13, 10, false);
    for (let i = -5; i < 6; i++)
      body.post(0, i * 0.021, 0, 0.028, 0.031, 0.013, i % 2 ? 0x432315 : 0x763521, 10, false);
    grip.add(sword);
    for (const u of [-1, 1]) {
      for (let i = 0; i < 6; i++) {
        const x = 0.038 + i * 0.023;
        body.block(
          u * x,
          0.12 + x * x * 1.7,
          0,
          0.032,
          0.068 - 0.0075 * i,
          0.052 - 0.003 * i,
          i === 2 ? bronze : alloy(gear("sword")),
          0.35 * u,
          0,
          false,
        );
        body.block(
          u * x,
          0.121 + x * x * 1.7,
          0.027 - i * 0.0014,
          0.032,
          0.009,
          0.004,
          0xffefad,
          0.35 * u,
          0,
          false,
        );
      }
      body.put(
        new T.OctahedronGeometry(0.03).scale(0.9, 1.56, 0.84),
        u * 0.174,
        0.182,
        0,
        gold,
        -0.63 * u,
        0,
        0,
        false,
      );
    }
    for (const [r, z, c] of [
      [0.079, 0, bronze],
      [0.067, 0.022, gold],
      [0.051, 0.04, enamel],
      [0.038, 0.048, 0x28d7fa],
    ]) {
      body.put(new T.OctahedronGeometry(r).scale(1, 1.39, 0.45), 0, 0.136, z, c, 0, 0, 0, false);
    }
    for (let i = 0; i < 3; i++)
      stud.block(0, 0.278 + i * 0.071, 0.02, 0.014, 0.032, 0.005, 0xfff7b9, 0.44, 0, false);
    body.post(0, -0.145, 0, 0.041, 0.029, 0.027, gold, 10, false);
    grip.add(metal(body), stud.mesh());
  }
  const blaze = glow(soft, 0xffdc53, 0.46, 1.5);
  blaze.position.set(0, 0.56, -0.032);
  grip.add(blaze);
  // Raised shield: convex staves, two chased rims, central boss and brass pins.
  const shieldBody = new Batch(),
    rim = new Batch(),
    gem = new Batch();
  const disc = (b: Batch, r: number, d: number, z: number, color: number) =>
    b.put(new T.CylinderGeometry(r, r, d, 40), 0, 0, z, color, 0, 0, pi / 2, false);
  disc(shieldBody, 0.345, 0.032, 0, 0x182436);
  disc(shieldBody, 0.318, 0.033, 0.013, enamel);
  disc(shieldBody, 0.24, 0.028, 0.023, 0x185787);
  for (const [r, t, c] of [
    [0.339, 0.015, bronze],
    [0.326, 0.016, alloy(gear("shield"))],
    [0.302, 0.006, 0xffdb77],
    [0.245, 0.006, gold],
    [0.124, 0.011, gold],
    [0.094, 0.009, 0x825314],
  ]) {
    rim.put(new T.TorusGeometry(r, t, 5, 44), 0, 0, 0.033, c, 0, 0, 0, false);
  }
  for (let i = 0; i < 32; i++) {
    const a = (tau * i) / 32;
    rim.put(
      new T.IcosahedronGeometry(0.011),
      0.276 * Math.sin(a),
      0.276 * Math.cos(a),
      0.036,
      i % 2 ? bronze : gold,
      0,
      0,
      0,
      false,
    );
    if (i % 4 === 0) {
      rim.put(
        new T.OctahedronGeometry(0.043).scale(0.66, 2.21, 0.25),
        0.177 * Math.sin(a),
        0.177 * Math.cos(a),
        0.045,
        gold,
        -a,
        0,
        0,
        false,
      );
      gem.block(
        0.276 * Math.sin(a),
        0.276 * Math.cos(a),
        0.046,
        0.03,
        0.03,
        0.006,
        0x97efff,
        pi / 4 - a,
        0,
        false,
      );
    }
  }
  disc(shieldBody, 0.099, 0.071, 0.046, bronze);
  rim.put(new T.OctahedronGeometry(0.087).scale(1, 1.2, 0.45), 0, 0, 0.093, 0x3ec0f7, 0, 0, 0, false);
  shield.add(metal(shieldBody), metal(rim), gem.mesh());
  const flash = glow(soft, 0x90ffff, 1.3, 0.82);
  flash.position.set(0, 0.11, 0.117);
  shield.add(flash);
  stage.add(grip, shield, new T.HemisphereLight(0xbddfff, 0xa77550, 1.81), sun, blue);
  // A tapered ribbon follows the actual blade, in camera space.
  const pos = new Float32Array(2 * 10 * 3),
    indices: number[] = [];
  for (let i = 0; i < 18; i += 2) indices.push(i, i + 1, i + 2, i + 1, i + 2, i + 3);
  const geo = new T.BufferGeometry(),
    attr = new T.BufferAttribute(pos, 3);
  geo.setAttribute("position", attr);
  geo.setIndex(indices);
  const ribbon = new T.Mesh(
    geo,
    new T.MeshBasicMaterial({
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      side: T.DoubleSide,
      color: 0xffdb7a,
    }),
  );
  ribbon.frustumCulled = false;
  stage.add(ribbon);
  let up = 0,
    last = -1;
  const draw = (renderer: T.WebGLRenderer, aspect: number, dt: number) => {
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    const v = clamp((aspect - 0.56) / 1.25, 0, 1);
    const bob = Math.sin(g.time * (g.walk ? 12 : 2)) * (g.walk ? 0.018 : 0.005);
    const hit = g.move === "slash";
    const slash = hit ? Math.sin(pi * clamp(g.position / 0.88, 0, 1)) ** 2 : 0;
    const thrust = hit && g.combo % 3 === 0;
    const rising = hit && g.combo % 3 === 2;
    const right = 0.158 * aspect + 0.024;
    const carry = 0.68 + v * 0.27;
    const t = hit ? g.position : 0;
    const lift = hit ? Math.sin(Math.min(1, t / 0.31) * pi) * 0.089 : 0;
    up += ((g.defending ? 1 : 0) - up) * (1 - Math.exp(-dt * 24));
    const recoil = g.parry * 2.9;
    const brace = up * (1 - slash);
    grip.scale.setScalar(carry);
    const sweep = rising ? Math.sin(pi * t) * Math.sin(pi * (t - 0.28)) * 0.124 : 0;
    grip.position.set(
      right * (1 - slash * 0.82) + brace * 0.07,
      -0.206 + bob + (rising ? -lift : lift) + slash * 0.102 + sweep - brace * 0.088,
      -0.586 - 0.18 * slash,
    );
    grip.rotation.order = "ZXY";
    grip.rotation.x = -0.96 - v * 0.043 + lift * (rising ? -1.6 : 1.62) - (thrust ? 0.54 * slash : 0) + sweep;
    grip.rotation.z =
      0.105 +
      0.045 * v +
      0.018 * Math.sin(g.time * 1.7) +
      (thrust ? 0.19 : rising ? 0.91 : 1.37) * slash -
      lift * 4.8;
    grip.rotation.y = -0.3 + slash * 0.62;
    // Keep the resting point beside the heart and the approaching foe.
    // The full swing, staff block and wide layouts use their original poses.
    if (g.vault) {
      const aside = clamp((1 - aspect) / 0.36, 0, 1) * (1 - slash) * (1 - up);
      grip.position.x += 0.04 * aside;
      grip.position.y -= 0.042 * aside;
      grip.rotation.z -= 0.26 * aside;
    }
    // Rotate around the wrist only while resting. Preserve the full slash
    // arc and the positions used to block and choose a picture.
    if(!staff && g.phase!=="hunt"){
      const clearCenter=(1-slash)*(1-up)*(g.vault?clamp((aspect-.69)/.46,0,1):1);
      grip.position.x+=.025*clearCenter;
      grip.position.y-=.057*clearCenter;
      grip.rotation.z-=(.34+.10*v)*clearCenter;
    }
    if(g.level>=5&&g.battle){
      const clearFace=(1-slash)*(1-up);
      grip.position.x+=.026*clearFace;
      grip.position.y-=.028*clearFace;
      grip.rotation.z-=(.14+.12*(1-v))*clearFace;
    }
    if (staff && up > 0.01) {
      grip.position.x -= up * (right * 0.34 + 0.035);
      grip.position.y += up * (g.trip?.chapter===1?.103:.16);
      grip.rotation.z += up * 1.08;
      grip.rotation.x += 0.81 * up;
    }
    if (g.phase === "hunt" && !hit) {
      grip.position.x += 0.075;
      // In landscape the third picture used to sit behind the point.
      grip.position.y -= 0.194 + 0.09 * v;
      grip.rotation.x -= 0.28 + 0.2 * v;
      grip.rotation.z -= 0.29 * v;
    }
    // Forearm points to an elbow just outside the bottom of the view.
    // Roll about the handle, never off it. Anchor the inner edge of the
    // bracer inside the glove so the arm stays joined even during a thrust.
    elbow.set(0.24 * aspect + 0.06, -0.535, -0.22);
    line.subVectors(elbow, grip.position).applyQuaternion(inverse.copy(grip.quaternion).invert());
    hand.rotation.y = Math.atan2(-line.z, line.x) - 0.375;
    grip.updateMatrixWorld();
    sleeve.position.copy(cuff).applyMatrix4(hand.matrixWorld);
    line.subVectors(elbow, sleeve.position);
    const length = line.length();
    line.normalize();
    sleeve.quaternion.setFromUnitVectors(upAxis, line);
    sleeve.position.addScaledVector(line, -0.049);
    sleeve.scale.set(handScale * carry, (length + 0.094) / 0.16, handScale * carry);
    if (g.combo !== last || !hit) pos.fill(0);
    pos.copyWithin(6, 0, 54);
    const tip = new T.Vector3(0, staff?.812:1.03, 0).applyMatrix4(grip.matrixWorld),
      base = new T.Vector3(0, 0.43, 0).applyMatrix4(grip.matrixWorld);
    tip.toArray(pos, 0);
    base.toArray(pos, 3);
    if (last !== g.combo || !hit) for (let i = 6; i < 60; i += 6) pos.copyWithin(i, 0, 6);
    attr.needsUpdate = true;
    last = g.combo;
    ribbon.visible = (!staff || g.trip?.chapter===1) && hit && t > 0.13 && t < 0.74;
    ribbon.material.color.setHex(g.returningTo||g.counter>0?0x87faff:0xffdb7a)
    ribbon.material.opacity = (staff?.16:.27) * slash;
    shield.visible = !!gear("shield");
    shield.scale.setScalar(0.74 + 0.26 * v);
    shield.position.set(
      (-aspect * 0.33 - 0.055) * (1 - up) + (-0.165 - 0.13 * Math.min(2, aspect)) * up,
      -0.384 + (0.137 - 0.103 * v) * up - bob + 0.028 * recoil,
      -0.624 + up * 0.067 + recoil * 0.07,
    );
    shield.rotation.set(-0.46 + 0.35 * up + 0.18 * recoil, 0.76 * (1 - up) + 0.13, 0.23 - up * 0.32);
    flash.visible = recoil > 0;
    flash.material.opacity = recoil;
    blaze.visible =
      !staff && (g.phase === "finish" || g.counter > 0 || !!(g.vault?.riposte && g.vault.blocked > 0));
    blaze.material.opacity = 0.74 + Math.sin(g.time * 15) * 0.14;
    sword.material.emissive.setHex(blaze.visible ? 0xffb416 : 0x000000);
    renderer.autoClear = false;
    renderer.clearDepth();
    renderer.render(stage, camera);
    renderer.autoClear = true;
  };
  return {
    draw,
    dispose() {
      stage.traverse((o) => {
        if (o instanceof T.Mesh || o instanceof T.Sprite) {
          if (o.material.map && o.material.map !== soft) o.material.map.dispose();
          o.material.dispose();
          o.geometry.dispose();
        }
      });
      sword.geometry.dispose();
      sword.material.dispose();
    },
  };
}
