// Makes a 3D model light enough for a phone and keeps skeleton, movements and the credit line.
//   cd scripts/secret && npm i
//   node light.mjs <in.glb> <out.glb> <triangles, e.g. 12000> <picture size, e.g. 1024>
// If armor or thin parts tear, give it more triangles (the ghost knight needs 26,000).
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { dedup, dequantize, meshopt, prune, resample, simplify, textureCompress, weld } from "@gltf-transform/functions";
import draco from "draco3dgltf";
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from "meshoptimizer";
import fs from "node:fs";
import sharp from "sharp";

await Promise.all([MeshoptSimplifier.ready, MeshoptEncoder.ready, MeshoptDecoder.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  "draco3d.decoder": await draco.createDecoderModule(),
  "meshopt.decoder": MeshoptDecoder,
  "meshopt.encoder": MeshoptEncoder,
});
const [, , src, out, triangles = "12000", size = "1024"] = process.argv;
const doc = await io.read(src);
const count = () => {
  let n = 0;
  for (const m of doc.getRoot().listMeshes())
    for (const p of m.listPrimitives()) n += (p.getIndices() ?? p.getAttribute("POSITION")).getCount() / 3;
  return Math.round(n);
};
const before = count();
for (const e of doc.getRoot().listExtensionsUsed()) if (/draco/.test(e.extensionName)) e.dispose();
await doc.transform(
  resample(),
  dequantize(),
  weld(),
  simplify({ simplifier: MeshoptSimplifier, ratio: Math.min(1, +triangles / before), error: 0.08 }),
  textureCompress({ encoder: sharp, targetFormat: "webp", resize: [+size, +size], quality: 82 }),
  dedup(),
  prune(),
  meshopt({ encoder: MeshoptEncoder, level: "high" }),
);
await io.write(out, doc);
console.log(out, before, "->", count(), "triangles,", fs.statSync(out).size >> 10, "KB");
