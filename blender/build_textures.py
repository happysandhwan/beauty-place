"""STEP 3. Sculpt fine skin detail procedurally in object space and bake it to UV:
  skin_normal: joint creases, tendons, cuticle folds, skin grain
  skin_mask:   R flush (knuckles, fingertips, cuticles)  G melanin mottling  B crease depth
  pores_normal: tiling micro relief
"""
import os, numpy as np, cv2
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), "work"); h = np.load(f"{D}/hand.npz"); import json
nails = json.load(open(f"{D}/nails.json")); S = 2048
P, Q, W, B = h["P"], h["quads"], h["W"], h["B"]; names = list(h["names"]); uv = h["luv"].copy()
# --- repack: the hand island fills the sheet, the forearm goes to a free corner
arm = uv[:, :, 1].mean(1) > .5
def fit(sel, x0, y0, sz):
    a = uv[sel]; mn = a.reshape(-1, 2).min(0); mx = a.reshape(-1, 2).max(0); uv[sel] = (a - mn) / (mx - mn).max() * sz + [x0, y0]
fit(~arm, .012, .012, .976); fit(arm, .012, .70, .27)
np.save(f"{D}/uv.npy", uv)
T = np.vstack([Q[:, [0, 1, 2]], Q[:, [0, 2, 3]]]); TU = np.vstack([uv[:, [0, 1, 2]], uv[:, [0, 2, 3]]])
fn = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); N = np.zeros_like(P)
for k in range(3): np.add.at(N, T[:, k], fn)
N /= np.linalg.norm(N, axis=1, keepdims=True); np.save(f"{D}/N.npy", N)
tid = np.full((S, S), -1, np.int32); bar = np.zeros((S, S, 3), np.float32)
px = TU * S - .5
for t in range(len(T)):
    a, b, c = px[t]; x0, y0 = np.floor(px[t].min(0)).astype(int); x1, y1 = np.ceil(px[t].max(0)).astype(int) + 1
    x0, y0 = max(x0, 0), max(y0, 0); gx, gy = np.meshgrid(np.arange(x0, min(x1, S)), np.arange(y0, min(y1, S)))
    d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
    if abs(d) < 1e-9: continue
    u = ((b[1] - c[1]) * (gx - c[0]) + (c[0] - b[0]) * (gy - c[1])) / d; v = ((c[1] - a[1]) * (gx - c[0]) + (a[0] - c[0]) * (gy - c[1])) / d
    ins = (u >= -.02) & (v >= -.02) & (u + v <= 1.02); tid[gy[ins], gx[ins]] = t; bar[gy[ins], gx[ins]] = np.stack([u, v, 1 - u - v], -1)[ins]
mask = tid >= 0; t = tid[mask]; b = bar[mask][:, :, None]
I = lambda arr: (arr[T[t]] * b).sum(1)
p, n = I(P), I(N); n /= np.linalg.norm(n, axis=1, keepdims=True); w = I(W); print("texels", len(p), "coverage", mask.mean().round(2))
rng = np.random.default_rng(7); perm = rng.permutation(4096); val = rng.random(4096)
def noise(q):
    i = np.floor(q).astype(int); f = q - i; f = f * f * (3 - 2 * f); r = 0
    for c in range(8):
        o = np.array([c & 1, c >> 1 & 1, c >> 2 & 1]); g = i + o
        r = r + val[perm[(perm[(perm[g[:, 0] % 4096] + g[:, 1]) % 4096] + g[:, 2]) % 4096]] * np.prod(np.where(o, f, 1 - f), 1)
    return r * 2 - 1
G = lambda x, s: np.exp(-(x / s)**2)
sm = lambda a, b_, x: (lambda k: k * k * (3 - 2 * k))(np.clip((x - a) / (b_ - a), 0, 1))
H = np.zeros(len(p)); flush = np.zeros(len(p)); crease = np.zeros(len(p))
n1, n2, n3 = noise(p * 2.2), noise(p * 5 + 9), noise(p * 14 + 3)
for f in range(1, 6):
    fi = [i for i, x in enumerate(names) if x.startswith(f"finger{f}")]; fw = w[:, fi].sum(1); on = sm(.25, .7, fw)
    for j in range(3):
        M = B[fi[j]].copy()
        if j: M[:3, 1] = B[fi[j]][:3, 1] + B[fi[j - 1]][:3, 1]; M[:3, 1] /= np.linalg.norm(M[:3, 1]); M[:3, 0] = np.cross(M[:3, 1], M[:3, 2]); M[:3, 0] /= np.linalg.norm(M[:3, 0]); M[:3, 2] = np.cross(M[:3, 0], M[:3, 1])
        q = (p - M[:3, 3]) @ M[:3, :3]; th = np.arctan2(q[:, 0], q[:, 2]); y = q[:, 1]
        if j == 0:
            if f == 1: continue
            dor = sm(1.5, .4, np.abs(th)); flush += .55 * dor * G(y - .1, .75) * sm(1.0, .5, np.abs(q[:, 0]))
            for k in range(5): 
                s = (k - 2) * .17 + .1; H -= .007 * dor * G(y - s + .05 * n1 + .025 * n2, .035) * sm(.75, .3, np.abs(q[:, 0])) * (.6 + .4 * n2)
            continue
        dor = sm(1.45, .55, np.abs(th)) * on; pal = sm(1.7, 2.3, np.abs(th)) * on
        cnt, sp, amp, wd = ((7, .125, .020, .030) if j == 1 else (4, .10, .013, .024))
        for k in range(cnt):
            o = k - (cnt - 1) / 2; bow = .10 * o * th**2 * .45
            line = G(y - o * sp - bow + .035 * n1 + .018 * n2, wd * (.8 + .3 * n2)) * dor * (1 - .10 * o * o) * (.72 + .5 * n1)
            H -= amp * line; crease += .55 * np.clip(line, 0, 1)
        H += .012 * dor * G(y, .5)
        flush += (.55 if j == 1 else .4) * dor * G(y, .42)
        for o in (-.06, .07):
            line = G(y - o + .03 * n1, .03) * pal; H -= .022 * line; crease += .6 * line
    # fingertip flush and cuticle fold
    N_ = nails[f - 1]; X, Y_, Z, O = (np.array(N_[k]) for k in ("x", "y", "z", "origin")); q = p - O; qx, qy, qz = q @ X, q @ Y_, q @ Z
    flush += .45 * on * sm(-.5, .9, qy) ; hw, L = N_["width"] / 2, N_["bed"]
    dx = np.maximum(np.abs(qx) - hw * .72, 0) / .28 ; yy = np.where(qy < hw * .8, (qy - hw * .8) / (hw * .8), 0)
    e = np.sqrt((qx / hw)**2 + yy**2) - 1; top = sm(-.35, -.1, qz) * on * (qy < L * 1.05)
    ring = G(e - .16, .10) * top; flush += .4 * G(e - .1, .25) * top; H += .010 * ring
    for k in range(3): H -= .004 * G(qy + .13 + .07 * k + .02 * n2 - qx**2 * .5, .016) * top * sm(hw, hw * .4, np.abs(qx))
# extensor tendons fanning from the wrist to each knuckle
for f in range(2, 6):
    a = B[names.index("wrist")][:3, 3] + np.array([(3.5 - f) * .35, 2.2, 0]); k = B[names.index(f"finger{f}-1")][:3, 3]; d = k - a; L = np.linalg.norm(d); d /= L
    s = (p - a) @ d; off = np.abs((p - a - s[:, None] * d)[:, 0]); H += .020 * (1 + .5 * n1) * G(off + .05 * n1, .26) * sm(0, 1.8, s) * sm(L + .1, L - 1.2, s) * sm(.2, .8, n[:, 2])
H += .0035 * noise(p * 9) + .0022 * n3 + .0016 * noise(p * 30)
mott = .5 + .22 * n1 + .16 * n2 + .12 * n3
palm = sm(.1, .8, -n[:, 2]) * (w[:, :7].sum(1)); flush += .35 * palm
img = np.zeros((S, S), np.float32); img[mask] = H
def dilate(a):
    _, lab = cv2.distanceTransformWithLabels((~mask).astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
    lut = np.zeros((lab.max() + 1,) + a.shape[2:], a.dtype); lut[lab[mask]] = a[mask]; return lut[lab]
img = dilate(img); hu = cv2.Sobel(img, cv2.CV_32F, 1, 0, ksize=3) / 8 * S; hv = cv2.Sobel(img, cv2.CV_32F, 0, 1, ksize=3) / 8 * S
e1, e2 = P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]; d1, d2 = TU[:, 1] - TU[:, 0], TU[:, 2] - TU[:, 0]; det = d1[:, 0] * d2[:, 1] - d1[:, 1] * d2[:, 0]; det[np.abs(det) < 1e-12] = 1e-12
Pu, Pv = (e1 * d2[:, 1:] - e2 * d1[:, 1:]) / det[:, None], (e2 * d1[:, :1] - e1 * d2[:, :1]) / det[:, None]; print("cm per texel", np.median(np.linalg.norm(Pu, axis=1)) / S)
# average the tangent frame per vertex-face so the bake has no triangle facets
hu, hv = hu[mask], hv[mask]; pu, pv = Pu[t], Pv[t]; lu, lv = np.linalg.norm(pu, axis=1), np.linalg.norm(pv, axis=1)
sgn = np.sign(det[t]); nx, ny = -hu / lu, -hv / lv; nz = np.ones_like(nx); ln = np.sqrt(nx**2 + ny**2 + 1)
nm = np.zeros((S, S, 3), np.float32); nm[mask] = np.stack([nx / ln, ny / ln, nz / ln], -1); nm = dilate(nm)
ms = np.zeros((S, S, 3), np.float32); ms[mask] = np.stack([np.clip(flush, 0, 1), np.clip(mott, 0, 1), np.clip(crease, 0, 1)], -1); ms = dilate(ms)
O = os.path.join(D, "../../public/textures"); os.makedirs(O, exist_ok=True)
sv = lambda n_, a, q: cv2.imwrite(f"{O}/{n_}", np.clip(a[::-1, :, ::-1] * 255, 0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, q])
sv("skin_normal.webp", nm * .5 + .5, 90); sv("skin_mask.webp", cv2.GaussianBlur(ms, (0, 0), 1.2), 84)
# --- tiling micro relief: worley cell skin grain
K = 512; pts = (np.stack(np.meshgrid(np.arange(26), np.arange(26)), -1).reshape(-1, 2) + rng.random((676, 2)) * .9) / 26
from scipy.spatial import cKDTree
g = (np.stack(np.meshgrid(np.arange(K), np.arange(K)), -1).reshape(-1, 2) + .5) / K; dd, _ = cKDTree(pts, boxsize=1.0).query(g, k=2)
hh = np.clip((dd[:, 1] - dd[:, 0]) * 26 * 1.8, 0, 1).reshape(K, K)**.6; pore = cKDTree(rng.random((90, 2)), boxsize=1.0).query(g)[0].reshape(K, K) * 40; hh -= .9 * np.exp(-pore**2)
hh = cv2.GaussianBlur(np.tile(hh, (3, 3)).astype(np.float32), (0, 0), 1.6)[K:2 * K, K:2 * K]; gx = (np.roll(hh, -1, 1) - np.roll(hh, 1, 1)) * 2.2; gy = (np.roll(hh, -1, 0) - np.roll(hh, 1, 0)) * 2.2
l = np.sqrt(gx**2 + gy**2 + 1); sv("pores_normal.webp", np.stack([-gx / l, -gy / l, 1 / l], -1) * .5 + .5, 90)
