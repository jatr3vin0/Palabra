# Used by remake.mjs: unfolds the new surface (xatlas) and paints colour and relief from the original onto it.
import sys, numpy as np, xatlas; from PIL import Image; from scipy.spatial import cKDTree; from scipy import ndimage
D, S = sys.argv[1] + "/", int(sys.argv[2]); r = lambda n, t, k: np.fromfile(D + n, t).reshape(-1, k)
P, N, U, I = r("P", "f4", 3), r("N", "f4", 3), r("U", "f4", 2), r("I", "u4", 3); V, W, R = r("V", "f4", 3), r("W", "f4", 3), r("R", "u4", 3)
col = np.asarray(Image.open(D + "colour").convert("RGB")).astype("f4"); h, w = col.shape[:2]; rng = np.random.default_rng(1)
# millions of little samples of the original: place, colour, direction
a = np.linalg.norm(np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]]), axis=1); f = np.concatenate([np.arange(len(I)), rng.choice(len(I), 3_000_000, p=a / a.sum())])
b = rng.random((len(f), 2)); s = b.sum(1) > 1; b[s] = 1 - b[s]; b = np.c_[1 - b.sum(1), b].astype("f4"); b[:len(I)] = 1 / 3
mix = lambda A: np.einsum("ij,ijk->ik", b, A[I[f]]); sp, sn, su = mix(P), mix(N), mix(U); sc = col[np.clip((su[:, 1] % 1 * h).astype(int), 0, h - 1), np.clip((su[:, 0] % 1 * w).astype(int), 0, w - 1)]; tree = cKDTree(sp)
used, inv = np.unique(R, return_inverse=True); F = inv.reshape(-1, 3).astype("u4"); X, Y = V[used], W[used]
_, q = tree.query(X, k=6, workers=-1); fl = np.zeros_like(X); fn = np.cross(X[F[:, 1]] - X[F[:, 0]], X[F[:, 2]] - X[F[:, 0]])
for k in range(3): np.add.at(fl, F[:, k], fn)
fl /= np.linalg.norm(fl, axis=1, keepdims=True) + 1e-9; vn = (sn[q] * (np.einsum("ijk,ik->ij", sn[q], fl) > 0)[..., None]).sum(1) + fl * .5; vn /= np.linalg.norm(vn, axis=1, keepdims=True) + 1e-9
at = xatlas.Atlas(); at.add_mesh(Y, F); po = xatlas.PackOptions(); po.resolution = S; po.padding = 3; po.bilinear = True; at.generate(pack_options=po); m, G, uv = at[0]
m, G = np.asarray(m), np.asarray(G); print("unfolded into", at.chart_count, "pieces,", len(m), "points, use", round(float(at.utilization), 2))
X, vn = X[m], vn[m]; px = uv * [S, S] if uv.max() <= 1.001 else uv / uv.max() * S
pos = np.zeros((S, S, 3), "f4"); nor = np.zeros((S, S, 3), "f4"); tan = np.zeros((S, S, 3), "f4"); bit = np.zeros((S, S, 3), "f4"); has = np.zeros((S, S), bool)
for t in G:
    A = px[t]; e1, e2 = A[1] - A[0], A[2] - A[0]; det = e1[0] * e2[1] - e1[1] * e2[0]
    if abs(det) < 1e-9: continue
    x0, y0 = np.maximum(np.floor(A.min(0) - 1).astype(int), 0); x1, y1 = np.minimum(np.ceil(A.max(0) + 1).astype(int), S - 1); gx, gy = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1)); dx, dy = gx + .5 - A[0, 0], gy + .5 - A[0, 1]
    u, v = (dx * e2[1] - dy * e2[0]) / det, (dy * e1[0] - dx * e1[1]) / det; ok = (u > -.02) & (v > -.02) & (u + v < 1.02); yy, xx = gy[ok], gx[ok]; c = np.c_[1 - u[ok] - v[ok], u[ok], v[ok]]
    pos[yy, xx] = c @ X[t]; nor[yy, xx] = c @ vn[t]; d1, d2 = X[t[1]] - X[t[0]], X[t[2]] - X[t[0]]; tan[yy, xx] = (d1 * e2[1] - d2 * e1[1]) / det; bit[yy, xx] = -(d2 * e1[0] - d1 * e2[0]) / det; has[yy, xx] = True
p, n = pos[has], nor[has]; n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9; dist, q = tree.query(p, k=8, workers=-1)
ok = np.einsum("ijk,ik->ij", sn[q], n) > .1; wt = np.where(ok, 1 / (dist + 1e-3) ** 2, 1e-6)[..., None]; c = (sc[q] * wt).sum(1) / wt.sum(1); o = (sn[q] * wt).sum(1); o /= np.linalg.norm(o, axis=1, keepdims=True) + 1e-9
t = tan[has]; t -= n * (t * n).sum(1, keepdims=True); t /= np.linalg.norm(t, axis=1, keepdims=True) + 1e-9; k = np.cross(n, t); k *= np.sign((k * bit[has]).sum(1, keepdims=True)); z = np.stack([(o * t).sum(1), (o * k).sum(1), np.maximum((o * n).sum(1), .25)], 1); z /= np.linalg.norm(z, axis=1, keepdims=True)
def save(name, val, fill):
    im = np.full((S, S, 3), fill, "f4"); im[has] = val; i = ndimage.distance_transform_edt(~has, return_distances=False, return_indices=True); Image.fromarray(np.clip(im[i[0], i[1]] + .5, 0, 255).astype("u1")).save(D + name + ".png")
save("base", c, 128); save("relief", z * 127.5 + 127.5, 128)
X.astype("f4").tofile(D + "oP"); vn.astype("f4").tofile(D + "oN"); (px / S).astype("f4").tofile(D + "oU"); G.astype("u4").tofile(D + "oI")
