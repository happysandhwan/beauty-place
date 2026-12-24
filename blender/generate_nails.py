"""STEP 2. Measure each nail bed on the sculpted finger and fit the smooth plate
surface the web app extrudes its extensions from. Every number comes from raycasts
against the skin, which is what keeps nails attached at any shape or length.
Output: work/nails.json
"""
import json, os, numpy as np, trimesh
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), "work")
h = np.load(f"{D}/hand.npz"); P, Q = h["P"], h["quads"]
mesh = trimesh.Trimesh(P, np.vstack([Q[:, [0, 1, 2]], Q[:, [0, 2, 3]]]), process=False)
unit = lambda v: v / np.linalg.norm(v)
names = ["Thumb_Nail", "Index_Nail", "Middle_Nail", "Ring_Nail", "Pinky_Nail"]
out = []
for f in range(1, 6):
    pl = P[h[f"plate{f}"]]                       # rows proximal->distal, cols across
    prox, dist = pl[0, 1], pl[-1, 1]
    x = unit(sum(unit(r[2] - r[0]) for r in pl[1:])); y = dist - prox; y = unit(y - x * y.dot(x)); z = np.cross(x, y)
    bone = 6 + (f - 1) * 3 + 3
    if (prox - h["B"][bone][:3, 3]).dot(z) < 0: x, z = -x, -z
    mid = pl[1:, [0, 2]].mean((0, 1)); org = prox + x * (mid - prox).dot(x)
    L = (dist - org).dot(y); w = np.mean([np.linalg.norm(r[2] - r[0]) for r in pl[1:]])
    gx, gy = np.meshgrid(np.linspace(-.42, .42, 9) * w, np.linspace(.12, .95, 9) * L); gx, gy = gx.ravel(), gy.ravel()
    o = org + np.outer(gx, x) + np.outer(gy, y) + z * 1.0
    loc, ri, _ = mesh.ray.intersects_location(o, np.tile(-z, (len(o), 1)), multiple_hits=False)
    zz = (loc - org) @ z; X, Yy = gx[ri], gy[ri]
    M = np.stack([np.ones_like(X), Yy, X**2, Yy**2, X], 1); c, res, *_ = np.linalg.lstsq(M, zz, rcond=None)
    # how far does flesh reach past the cuticle, measured along y
    near = P[np.linalg.norm(P - dist, axis=1) < 1.2]; tip = ((near - org) @ y).max()
    # tilt frame so y is tangent to the bed
    a = np.arctan(c[1] + c[3] * L); y2 = y * np.cos(a) + z * np.sin(a); z2 = np.cross(x, y2)
    # roll the frame so the bed is level side to side, then measure the full plate:
    # a manicured plate spans ~80% of the finger and its edges sink into the lateral folds
    ro = np.arctan(c[4]); x2 = x * np.cos(ro) + z2 * np.sin(ro); z2 = np.cross(x2, y2)
    org = org + z * c[0]
    if f == 5: org = org - y2 * .09
    tip = ((near - org) @ y2).max(); L = tip - .20
    sl = near[np.abs((near - org) @ y2 - L * .45) < .06]; sx = (sl - org) @ x2
    fw = sx.max() - sx.min(); org = org + x2 * ((sx.max() + sx.min()) / 2) * .12 + x2 * {3: .055, 4: .045}.get(f, 0)
    w = fw * .80; drops = []; prof = []
    for yy in np.linspace(.15, .95, 7) * L:
        o = org + np.array([-w / 2, 0, w / 2])[:, None] * x2 + yy * y2 + z2
        loc, ri, _ = mesh.ray.intersects_location(o, np.tile(-z2, (3, 1)), multiple_hits=False)
        q = np.full(3, np.nan); q[ri] = (loc - org) @ z2; drops.append(q[1] - np.nanmean(q[[0, 2]])); prof.append((yy, q[1]))
    s = float(np.clip(np.nanmean(drops), .10 * w, .24 * w)); R = ((w / 2)**2 + s * s) / (2 * s)
    prof = np.array(prof); prof = prof[~np.isnan(prof[:, 1])]
    r = dict(name=names[f - 1], bone=str(h["names"][bone]), width=float(w), bed=float(L), tip=float(tip), radius=float(R), lift=float(max(prof[:, 1].max(), 0) + .018),
             origin=org.tolist(), x=x2.tolist(), y=y2.tolist(), z=z2.tolist())
    out.append({k: (round(v, 5) if isinstance(v, float) else [round(q, 5) for q in v] if isinstance(v, list) else v) for k, v in r.items()})
    print(r["name"], {k: round(r[k], 3) for k in ("width", "bed", "tip", "radius", "lift")}, "finger", round(fw, 2), "drop", round(s, 3), prof[:, 1].round(3))
json.dump(out, open(f"{D}/nails.json", "w"), indent=1)

# seat the plates: skin that would poke through a nail is eased just beneath it, with a soft falloff into the fold
sm = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1)); P2 = P.copy()
for r in out:
    o, x, y, z = (np.array(r[k]) for k in ("origin", "x", "y", "z")); q = P - o; near = np.linalg.norm(q, axis=1) < 2.2
    qx, qy, qz = q @ x, q @ y, q @ z; hw = r["width"] / 2; R = r["radius"] * .62; xx = np.minimum(np.abs(qx), R * .98)
    surf = (r["lift"] + .034) * sm(-.02, .3, qy) - .012 - .055 * np.maximum(0, qy - r["bed"] * .55)**2 * .35 + np.sqrt(R * R - xx * xx) - R
    lo = hw * .78 * (1 - np.maximum(0, 1 - np.minimum(np.abs(qx) / hw, 1)**2.3)**(1 / 2.3))
    m = near * (qz > -.45) * sm(1.12, .97, np.abs(qx) / hw) * sm(-.03, .05, qy - lo)
    P2 -= z * (np.maximum(0, qz - (surf - .02)) * m)[:, None]
np.savez(f"{D}/hand.npz", **{**{k: h[k] for k in h.files}, "P": P2})
