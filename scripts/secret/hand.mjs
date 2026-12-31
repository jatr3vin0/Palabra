// node scripts/secret/hand.mjs
// Bake the original Castle Knight's sword grip and lower bracer. This keeps
// both the fingers and their joint even when the player owns no armor.
import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { GLTFExporter } from "three/examples/jsm/exporters/GLTFExporter.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import fs from "node:fs";

const directory = new URL("../../src-art/secret/ready/heroes/", import.meta.url);
const bytes = fs.readFileSync(new URL("armor.glb", directory));
const size = bytes.readUInt32LE(12);
const json = JSON.parse(bytes.subarray(20, 20 + size));
const credit = json.asset.copyright;
// Strip images in memory so this geometry-only import needs no DOM.
json.materials = json.materials.map(({ name }) => ({ name }));
delete json.textures;
delete json.images;
const stripped = JSON.stringify(json);
if (Buffer.byteLength(stripped) > size) throw new Error("Unexpected armor header");
bytes.fill(32, 20, 20 + size);
bytes.write(stripped, 20, "utf8");
const knight = await new GLTFLoader()
  .setMeshoptDecoder(MeshoptDecoder)
  .parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), "");
const root = knight.scene;
const pose = new T.AnimationMixer(root);
pose.clipAction(T.AnimationClip.findByName(knight.animations, "Sword Idle")).play();
pose.update(0.29);
root.updateMatrixWorld(true);
const inverse = root.getObjectByName("RightHand").matrixWorld.clone().invert();
function bake(name, forearm) {
  const source = root.getObjectByName(name);
  const p = new T.Vector3(),
    positions = [],
    colors = [];
  for (let i = 0; i < source.geometry.attributes.position.count; i++) {
    source.getVertexPosition(i, p).applyMatrix4(source.matrixWorld).applyMatrix4(inverse);
    // Palm origin is the centre of the original grip. The bracer has a
    // separate origin at the wrist and extends along its own positive Y.
    if (forearm) {
      const length = 0.866 * p.x + 0.5 * p.y - 0.03 * p.z;
      positions.push(0.5 * p.x - 0.866 * p.y, length, p.z + length * 0.03);
      colors.push(...new T.Color(length < 0.052 || length > 0.196 ? 0x472b20 : 0x73432b).toArray());
    } else {
      const x = p.x + 0.081;
      positions.push(0.953 * x + 0.303 * p.z, -0.303 * x + 0.953 * p.z, -p.y - 0.019);
      const wrist = 0.866 * p.x + 0.5 * p.y;
      const c = wrist > 0.052 ? 0x563422 : wrist > 0.033 ? 0xa46e3a : wrist > -0.013 ? 0x452117 : 0x713e21;
      colors.push(...new T.Color(c).multiplyScalar(0.84 + Math.min(0.28, Math.abs(p.y) * 6)).toArray());
    }
  }
  const triangles = [],
    indices = source.geometry.index.array;
  for (let i = 0; i < indices.length; i += 3) {
    const tri = Array.from(indices.subarray(i, i + 3));
    if (!forearm || tri.every((k) => positions[3 * k + 1] < 0.219)) triangles.push(...tri);
  }
  const geometry = new T.BufferGeometry();
  geometry.setIndex(triangles);
  geometry.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  const mesh = new T.Mesh(
    geometry,
    new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.76 }),
  );
  mesh.name = forearm ? "Sleeve" : "Fist";
  return mesh;
}
globalThis.FileReader ??= class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer();
    this.onloadend();
  }
};
const exporter = new GLTFExporter();
exporter.register((writer) => ({
  afterParse() {
    writer.json.asset.copyright = credit;
  },
}));
const out = await exporter.parseAsync([bake("Glove_R", false), bake("ArmPlates_R", true)], { binary: true });
fs.writeFileSync(new URL("grip.glb", directory), new Uint8Array(out));
console.log(out.byteLength, credit);
