# Which bone moves which point of a statue: distance THROUGH the body (voxels), so a hand near the belly never pulls the belly.
# python3 -I weights.py statue.glb joints.json weights.bin     (needs numpy, scipy)
import json, struct, sys
import numpy as np
from scipy import ndimage, sparse
from scipy.sparse.csgraph import dijkstra
src, cfg, out = sys.argv[1:4]
b = open(src, "rb").read(); n = struct.unpack("<I", b[12:16])[0]; j = json.loads(b[20:20 + n]); data = b[28 + n:]
def acc(i):
    a = j["accessors"][i]; v = j["bufferViews"][a["bufferView"]]; t = {5126: "<f4", 5125: "<u4", 5123: "<u2"}[a["componentType"]]; k = {"SCALAR": 1, "VEC2": 2, "VEC3": 3}[a["type"]]
    o = v.get("byteOffset", 0) + a.get("byteOffset", 0); w = np.dtype(t).itemsize * k; s = v.get("byteStride", w)
    r = np.frombuffer(data, np.uint8, count=s * (a["count"] - 1) + w, offset=o); r = np.lib.stride_tricks.as_strided(r, (a["count"], w), (s, 1)) if s != w else r.reshape(-1, w)
    return np.ascontiguousarray(r).view(t).reshape(a["count"], k)
p = j["meshes"][0]["primitives"][0]; V = acc(p["attributes"]["POSITION"]).astype(float); F = acc(p["indices"]).reshape(-1, 3).astype(int)
c = json.load(open(cfg)); names = list(c["segments"]); h = c.get("voxel", 0.03); lo = V.min(0) - 9 * h; dim = np.ceil((V.max(0) - lo) / h).astype(int) + 9
G = np.zeros(dim, bool); T = V[F]; m = int(np.ceil(np.linalg.norm(T - np.roll(T, 1, 1), axis=2).max() / h * 1.5)) + 1
for a in np.linspace(0, 1, min(m, 40)):
    for d in np.linspace(0, 1 - a, max(1, int(min(m, 40) * (1 - a)) + 1)):
        q = ((T[:, 0] * (1 - a - d) + T[:, 1] * a + T[:, 2] * d - lo) / h).astype(int); G[q[:, 0], q[:, 1], q[:, 2]] = True
ends = np.array([(np.array(q, float) * .5 + np.array(r, float) * .5) for x in names for q, r in c["segments"][x]]); at = np.clip(((ends - lo) / h).astype(int), 0, dim - 1); skin = G
for it in (1, 2, 3):  # statues are often open underneath: fill every slice in the three directions, close a little wider until the bones are inside
    k = ndimage.binary_closing(skin, iterations=it) | skin; G = ndimage.binary_fill_holes(k)
    for x in range(3):
        f = np.zeros((3, 3, 3), bool); s = [1, 1, 1]; f[1, 1, 1] = True
        for y in range(3):
            if y != x:
                for z in (0, 2): i = s.copy(); i[y] = z; f[tuple(i)] = True
        G = G | ndimage.binary_fill_holes(k, structure=f)
    inside = G[at[:, 0], at[:, 1], at[:, 2]].mean()
    if inside > .97: break
print("closed", it, "bones inside", round(float(inside), 2)); ID = -np.ones(dim, int); ID[G] = np.arange(G.sum()); N = int(G.sum())
rows, cols, w = [], [], []
for dx in (-1, 0, 1):
    for dy in (-1, 0, 1):
        for dz in (-1, 0, 1):
            if (dx, dy, dz) <= (0, 0, 0): continue
            A = ID[max(0, -dx):dim[0] - max(0, dx), max(0, -dy):dim[1] - max(0, dy), max(0, -dz):dim[2] - max(0, dz)]; B = ID[max(0, dx):dim[0] + min(0, dx), max(0, dy):dim[1] + min(0, dy), max(0, dz):dim[2] + min(0, dz)]
            k = (A >= 0) & (B >= 0); rows.append(A[k]); cols.append(B[k]); w.append(np.full(k.sum(), h * (dx * dx + dy * dy + dz * dz) ** .5))
gr = sparse.csr_matrix((np.concatenate(w), (np.concatenate(rows), np.concatenate(cols))), shape=(N, N)); P = np.argwhere(G) * h + lo + h / 2
vi = ID[tuple(((V - lo) / h).astype(int).T)]; miss = vi < 0
if miss.any():
    from scipy.spatial import cKDTree
    vi[miss] = cKDTree(P).query(V[miss])[1]
D = np.zeros((len(V), len(names)))
for i, name in enumerate(names):
    s = np.zeros(N, bool)
    for a, e in c["segments"][name]:
        a, e = np.array(a, float), np.array(e, float)
        q = ((a + (e - a) * np.linspace(0, 1, int(np.linalg.norm(e - a) / h * 2) + 2)[:, None] - lo) / h).astype(int); q = q[((q >= 0) & (q < dim)).all(1)]; k = ID[tuple(q.T)]; s[k[k >= 0]] = True
    if not s.any(): print("bone outside of the body:", name); D[:, i] = 9; continue
    r = c.get("radius", {}).get(name, 0); D[:, i] = np.maximum(dijkstra(gr, directed=False, indices=np.flatnonzero(s), min_only=True)[vi] - r, h * .7)
D[~np.isfinite(D)] = 9
for name, caps in (c.get("only") or {}).items():  # a weapon: nothing outside of these capsules [a, b, radius] belongs to this hand
    ok = np.zeros(len(V), bool)
    for a, e, r in caps:
        a, e = np.array(a, float), np.array(e, float); x = np.clip(((V - a) @ (e - a)) / max(1e-9, (e - a) @ (e - a)), 0, 1); ok |= np.linalg.norm(V - a - x[:, None] * (e - a), axis=1) < r
    D[~ok, names.index(name)] = 9
W = (D.min(1, keepdims=True) / D) ** c.get("sharp", 7)
_, u = np.unique(np.round(V, 4), axis=0, return_inverse=True); u = u.ravel(); U = u.max() + 1; E = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]); L = sparse.csr_matrix((np.ones(len(E) * 2), (np.r_[u[E[:, 0]], u[E[:, 1]]], np.r_[u[E[:, 1]], u[E[:, 0]]])), shape=(U, U)); L.data[:] = 1; L = sparse.diags(1 / np.maximum(1, np.asarray(L.sum(1)).ravel())) @ L
CUT = np.zeros(len(F), bool)
par = c["parent"]; way = lambda x: [x] + (way(par[x]) if par.get(x) else []); far = lambda x, y: (lambda p, q: len(set(p) ^ set(q)))(way(x), way(y))
t = W.argmax(1)[F]; limb = np.array([("Hand" in x or "ForeArm" in x or "Wrist" in x or "ArmLower" in x or "Finger" in x or "WingFore" in x or "Shin" in x or "Hock" in x or "Foot" in x) for x in names]); wing = lambda x, y: x[:4] == y[:4] and all('Finger' in q or 'Wing' in q for q in (x, y)); FAR = np.array([[far(x, y) >= 2 and not wing(x, y) for y in names] for x in names]) & (limb[:, None] | limb[None])
for x, y in ((0, 1), (1, 2), (2, 0)): CUT |= FAR[t[:, x], t[:, y]]  # what was only glued in the statue (hand on belly, club on shoulder) comes apart
json.dump(np.flatnonzero(CUT).tolist(), open(cfg.replace(".seg.json", ".cut"), "w")); E = np.concatenate([F[~CUT][:, [0, 1]], F[~CUT][:, [1, 2]], F[~CUT][:, [2, 0]]]); L = sparse.csr_matrix((np.ones(len(E) * 2), (np.r_[u[E[:, 0]], u[E[:, 1]]], np.r_[u[E[:, 1]], u[E[:, 0]]])), shape=(U, U)); L.data[:] = 1; L = sparse.diags(1 / np.maximum(1, np.asarray(L.sum(1)).ravel())) @ L
W /= W.sum(1, keepdims=True); X = np.zeros((U, W.shape[1])); np.add.at(X, u, W); X /= np.bincount(u)[:, None]
for _ in range(c.get("smooth", 4)): X = .5 * X + .5 * (L @ X)
X /= X.sum(1, keepdims=True); W = X[u]; k = np.argsort(-W, 1)[:, :4]; w4 = np.take_along_axis(W, k, 1); w4[w4 < .04] = 0; w4 /= w4.sum(1, keepdims=True); q = np.round(w4 * 255).astype(int); q[:, 0] += 255 - q.sum(1)
open(out, "wb").write(k.astype(np.uint8).tobytes() + q.astype(np.uint8).tobytes()); print(src.split("/")[-1], len(V), "points", N, "voxels", dict(zip(names, np.round(W.sum(0) / len(V) * 100).astype(int).tolist())))
