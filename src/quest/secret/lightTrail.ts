import * as T from "three";
import type { Game } from "./game";
import { lights } from "./vault";
import { painted } from "./valley";

// Single 128px atlas, two triangles per glint and a single draw even in the
// longest valley. Walls hide these little stars just like the jars below them.
export function lightTrail(scene: T.Scene) {
  const map = painted(128, (c) => {
    c.translate(64, 64);
    const light = c.createRadialGradient(0, 0, 6, 0, 0, 64);
    light.addColorStop(0, "#fffbd0");
    light.addColorStop(0.39, "#ffb72096");
    light.addColorStop(1, "#ff850000");
    c.fillStyle = light;
    c.fillRect(-64, -64, 128, 128);
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const t = (i * Math.PI) / 5,
        r = i % 2 ? 16 : 37;
      c.lineTo(r * Math.sin(t), -r * Math.cos(t));
    }
    c.closePath();
    c.lineJoin = "round";
    c.strokeStyle = "#9d3f04";
    c.lineWidth = 7;
    c.stroke();
    c.strokeStyle = "#fff6bb";
    c.lineWidth = 4;
    c.stroke();
    c.fillStyle = "#ffcf36";
    c.fill();
    c.fillStyle = "#fffcee";
    c.fillRect(-4, -9, 8, 18);
    c.fillRect(-9, -4, 18, 8);
  });
  const stars = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({
      transparent: true,
      map,
      depthWrite: false,
      fog: false,
    }),
    9,
  );
  const marker = new T.Object3D();
  stars.frustumCulled = false;
  stars.instanceMatrix.setUsage(T.DynamicDrawUsage);
  scene.add(stars);
  return (g: Game, camera: T.Camera, tier: number) => {
    const v = g.vault;
    stars.visible = false;
    if (
      !v ||
      g.phase !== "vault" ||
      g.stars === 3 ||
      v.foe ||
      g.harbor?.reveal ||
      g.river?.rescue ||
      g.field?.open
    )
      return;
    stars.count = 0;
    marker.quaternion.copy(camera.quaternion);
    for (const m of lights(g, v)) {
      if (m.done) continue;
      const d = Math.hypot(v.x - m.x, v.z - m.z);
      if (
        d > (tier >= 3 ? 11 : 16) ||
        g.ravine?.hidden(m.x, m.z) ||
        !v.visible(m)
      )
        continue;
      marker.scale.setScalar(Math.min(1.3, 0.5 + 0.056 * d));
      marker.position.set(
        m.x,
        1.67 + 0.075 * Math.sin(g.time * 3 + m.index),
        m.z,
      );
      marker.updateMatrix();
      stars.setMatrixAt(stars.count++, marker.matrix);
    }
    if (stars.count) {
      stars.visible = true;
      stars.instanceMatrix.needsUpdate = true;
    }
  };
}
