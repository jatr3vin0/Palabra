// Strong squeeze for a statue with many texture islands: 400,000 triangles -> 14,000 and it still looks the same on a phone.
//   node squeeze.mjs <in.glb> <out.glb> <triangles> <picture size> <longest side of the model, e.g. 3>
import { NodeIO } from "@gltf-transform/core"; import { ALL_EXTENSIONS } from "@gltf-transform/extensions"; import { dedup, dequantize, join, prune, textureCompress, weld, flatten } from "@gltf-transform/functions";
import { MeshoptDecoder, MeshoptSimplifier } from "meshoptimizer"; import draco from "draco3dgltf"; import sharp from "sharp"; import fs from "node:fs";
fs.mkdirSync("work", { recursive: true });
await Promise.all([MeshoptSimplifier.ready, MeshoptDecoder.ready]); MeshoptSimplifier.useExperimentalFeatures = true;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "draco3d.decoder": await draco.createDecoderModule(), "meshopt.decoder": MeshoptDecoder });
const [, , src, out, tri, px] = process.argv, doc = await io.read(src); for (const e of doc.getRoot().listExtensionsUsed()) if (/draco/.test(e.extensionName)) e.dispose();
await doc.transform(dequantize(), flatten(), join(), weld());
for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) {
  const pos = p.getAttribute("POSITION"), n = p.getAttribute("NORMAL"), uv = p.getAttribute("TEXCOORD_0"), c = pos.getCount(), P = new Float32Array(pos.getArray()), A = new Float32Array(c * 5);
  { const lo=[1e9,1e9,1e9], hi=[-1e9,-1e9,-1e9]; for (let i=0;i<P.length;i++){ lo[i%3]=Math.min(lo[i%3],P[i]); hi[i%3]=Math.max(hi[i%3],P[i]); } const f=process.argv[6] ? +process.argv[6]/Math.max(hi[0]-lo[0],hi[1]-lo[1],hi[2]-lo[2]) : 1; for (let i=0;i<P.length;i++) P[i]=(P[i]-(process.argv[6]?(i%3===1?lo[1]:(lo[i%3]+hi[i%3])/2):0))*f; pos.setArray(P); }
  const na = n.getArray(), ua = uv.getArray(); for (let i = 0; i < c; i++) { A[i*5]=na[i*3]; A[i*5+1]=na[i*3+1]; A[i*5+2]=na[i*3+2]; A[i*5+3]=ua[i*2]; A[i*5+4]=ua[i*2+1]; }
  const I = new Uint32Array(p.getIndices().getArray());
  const [r, err] = MeshoptSimplifier.simplifyWithAttributes(I, P, 3, A, 5, [.3,.3,.3,1.5,1.5], null, +tri * 3, 1, ["Permissive"]);
  console.log(out.split("/").pop(), I.length/3, "->", r.length/3, "error", err.toFixed(4)); p.setIndices(doc.createAccessor().setType("SCALAR").setArray(new Uint32Array(r)).setBuffer(doc.getRoot().listBuffers()[0]));
}
await doc.transform(weld(), prune(), dedup(), textureCompress({ encoder: sharp, targetFormat: "webp", resize: [+px, +px], quality: 85 })); await io.write(out, doc); console.log(fs.statSync(out).size >> 10, "KB");
