// The careful squeeze, for figures that are seen close up (hero, Apollyon): a new clean surface without texture seams, more
// triangles in the face, colours AND relief painted fresh from the original. Needs python3 with numpy, scipy, pillow, xatlas.
//   node remake.mjs <in.glb> <out.glb> <triangles> <picture size> [settings.json]   (settings: size, head:[y of the neck, how much bigger], ears)
import { Document, NodeIO } from "@gltf-transform/core"; import { ALL_EXTENSIONS, EXTTextureWebP } from "@gltf-transform/extensions"; import { dequantize, flatten, join } from "@gltf-transform/functions";
import { MeshoptDecoder, MeshoptSimplifier } from "meshoptimizer"; import draco from "draco3dgltf"; import sharp from "sharp"; import fs from "node:fs"; import { execFileSync } from "node:child_process";
fs.mkdirSync("work", { recursive: true });
await Promise.all([MeshoptSimplifier.ready, MeshoptDecoder.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "draco3d.decoder": await draco.createDecoderModule(), "meshopt.decoder": MeshoptDecoder });
const [, , src, out, tri, px, set] = process.argv, c = { size: 3, head: [1e9, 1], ...(set ? JSON.parse(fs.readFileSync(set)).remake : {}) }, d = await io.read(src), tmp = out + ".tmp"; fs.mkdirSync(tmp, { recursive: true });
await d.transform(dequantize(), flatten(), join()); const p = d.getRoot().listMeshes()[0].listPrimitives()[0], P = new Float32Array(p.getAttribute("POSITION").getArray()), n = P.length / 3, I = new Uint32Array(p.getIndices().getArray());
const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < P.length; i++) { lo[i % 3] = Math.min(lo[i % 3], P[i]); hi[i % 3] = Math.max(hi[i % 3], P[i]); }
const f = c.size / Math.max(...hi.map((h, i) => h - lo[i])); for (let i = 0; i < P.length; i++) P[i] = (P[i] - (i % 3 === 1 ? lo[1] : (lo[i % 3] + hi[i % 3]) / 2)) * f;
// pointed ears become human ears: everything beyond `keep` of the way from the root to the tip is pushed together
for (const e of c.ears ?? []) for (const side of [1, -1]) { let tip = -1; for (let i = 0; i < n; i++) if (P[i*3+1] > e.y[0] && P[i*3+1] < e.y[1] && P[i*3+2] > e.z[0] && P[i*3+2] < e.z[1] && (tip < 0 || P[i*3] * side > P[tip*3] * side)) tip = i;
  const r = [e.root[0] * side, e.root[1], e.root[2]], a = [0, 1, 2].map((k) => P[tip*3+k] - r[k]), L = Math.hypot(...a), u = a.map((x) => x / L); console.log("ear tip", [0, 1, 2].map((k) => P[tip*3+k].toFixed(3)).join(" "), "length", L.toFixed(3));
  for (let i = 0; i < n; i++) { const v = [0, 1, 2].map((k) => P[i*3+k] - r[k]), s = (v[0]*u[0] + v[1]*u[1] + v[2]*u[2]) / L; if (s < e.keep || s > 1.05) continue; const q = v.map((x, k) => x - u[k] * s * L), w = Math.hypot(...q); if (w > e.wide) continue; const t = e.keep + (s - e.keep) * e.press; for (let k = 0; k < 3; k++) P[i*3+k] = r[k] + u[k] * t * L + q[k] * Math.sqrt(Math.max(0, 1 - ((s - e.keep) / (1.06 - e.keep)) ** 2)); }
  for (let i = 0; i < n; i++) { const x = P[i*3] * side - r[0] * side, y = P[i*3+1], z = P[i*3+2]; if (x > 0 && x < .16 && y > e.root[1] - .14 && y < e.y[1] && z > e.z[0] && z < e.root[2] + .08) P[i*3] = r[0] + side * x * e.flat; } }
// one skin: points at the same place are one point
const at = new Map(), one = new Uint32Array(n), first = []; for (let i = 0; i < n; i++) { const k = `${Math.round(P[i*3] * 2e4)},${Math.round(P[i*3+1] * 2e4)},${Math.round(P[i*3+2] * 2e4)}`; let j = at.get(k); if (j === undefined) { j = first.length; at.set(k, j); first.push(i); } one[i] = j; }
const V = new Float32Array(first.length * 3); first.forEach((i, j) => V.set(P.subarray(i * 3, i * 3 + 3), j * 3)); const W = V.slice(); // W: the head drawn bigger, so that it keeps more triangles and more picture
for (let j = 0; j < first.length; j++) { const y = W[j*3+1] - c.head[0]; if (y > 0) { const m = 1 + (c.head[1] - 1) * Math.min(1, y / .15); W[j*3] *= m; W[j*3+1] = c.head[0] + y * m; W[j*3+2] *= m; } }
const T = []; for (let t = 0; t < I.length; t += 3) { const [a, b, e] = [one[I[t]], one[I[t+1]], one[I[t+2]]]; if (a !== b && b !== e && a !== e) T.push(a, b, e); }
const [R, err] = MeshoptSimplifier.simplify(new Uint32Array(T), W, 3, tri * 3, 1, ["Prune"]); console.log(I.length / 3, "->", R.length / 3, "error", err.toFixed(5));
const w = (name, a) => fs.writeFileSync(`${tmp}/${name}`, Buffer.from(a.buffer, a.byteOffset, a.byteLength)); w("P", P); w("I", I); w("N", new Float32Array(p.getAttribute("NORMAL").getArray())); w("U", new Float32Array(p.getAttribute("TEXCOORD_0").getArray())); w("V", V); w("W", W); w("R", new Uint32Array(R));
fs.writeFileSync(`${tmp}/colour`, await sharp(Buffer.from(p.getMaterial().getBaseColorTexture().getImage())).png().toBuffer());
console.log(execFileSync("python3", ["bake.py", tmp, px], { maxBuffer: 1e8 }).toString().trim());
const g = new Document(), b = g.createBuffer(), rd = (name, A) => { const x = fs.readFileSync(`${tmp}/${name}`); return new A(x.buffer.slice(x.byteOffset, x.byteOffset + x.length)); }, acc = (type, a) => g.createAccessor().setType(type).setArray(a).setBuffer(b); g.createExtension(EXTTextureWebP).setRequired(true);
const tex = async (name, q) => g.createTexture(name).setMimeType("image/webp").setImage(await sharp(`${tmp}/${name}.png`).webp({ quality: q }).toBuffer());
const mat = g.createMaterial("skin").setBaseColorTexture(await tex("base", 88)).setNormalTexture(await tex("relief", 82)).setRoughnessFactor(.82).setMetallicFactor(0);
const prim = g.createPrimitive().setAttribute("POSITION", acc("VEC3", rd("oP", Float32Array))).setAttribute("NORMAL", acc("VEC3", rd("oN", Float32Array))).setAttribute("TEXCOORD_0", acc("VEC2", rd("oU", Float32Array))).setIndices(acc("SCALAR", rd("oI", Uint32Array))).setMaterial(mat);
g.createScene().addChild(g.createNode("statue").setMesh(g.createMesh("statue").addPrimitive(prim))); await io.write(out, g); for (const x of fs.readdirSync(tmp)) fs.unlinkSync(`${tmp}/${x}`); fs.rmdirSync(tmp); console.log(fs.statSync(out).size >> 10, "KB");
