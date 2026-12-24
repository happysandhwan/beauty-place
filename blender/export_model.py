"""STEP 4. Write public/models/hand.glb (skinned, 22 bones) and data/handRig.json
(nail bed frames in bone space + ring-finger cross-section for jewellery)."""
import json, os, struct, numpy as np, trimesh
R = os.path.dirname(os.path.abspath(__file__)); D = f"{R}/work"; h = np.load(f"{D}/hand.npz"); uv = np.load(f"{D}/uv.npy"); N = np.load(f"{D}/N.npy")
P, Q, W, B, par, names = h["P"], h["quads"], h["W"], h["B"], h["parent"], list(h["names"])
key = np.concatenate([Q.reshape(-1, 1).astype(float), uv.reshape(-1, 2).round(5)], 1)
u, inv = np.unique(key, axis=0, return_inverse=True); vi = u[:, 0].astype(int); q = inv.reshape(-1, 4)
idx = np.vstack([q[:, [0, 1, 2]], q[:, [0, 2, 3]]]).astype(np.uint32)
top = np.argsort(-W, 1)[:, :4]; tw = np.take_along_axis(W, top, 1); tw /= tw.sum(1, keepdims=True)
arr = [("SCALAR", 5125, idx.reshape(-1)), ("VEC3", 5126, P[vi].astype("f4")), ("VEC3", 5126, N[vi].astype("f4")),
       ("VEC2", 5126, np.stack([u[:, 1], 1 - u[:, 2]], 1).astype("f4")), ("VEC4", 5121, top[vi].astype("u1")), ("VEC4", 5126, tw[vi].astype("f4")),
       ("MAT4", 5126, np.linalg.inv(B).transpose(0, 2, 1).astype("f4"))]
buf, views, acc = b"", [], []
for i, (ty, ct, a) in enumerate(arr):
    raw = a.tobytes(); views.append(dict(buffer=0, byteOffset=len(buf), byteLength=len(raw))); buf += raw + b"\0" * (-len(raw) % 4)
    x = dict(bufferView=i, componentType=ct, count=len(a), type=ty)
    if i == 1: x |= dict(min=a.min(0).tolist(), max=a.max(0).tolist())
    acc.append(x)
nodes = []
for i, n in enumerate(names):
    M = B[i] if par[i] < 0 else np.linalg.inv(B[par[i]]) @ B[i]
    x = dict(name=n, matrix=M.T.flatten().tolist()); ch = [int(j) for j in range(len(names)) if par[j] == i]
    if ch: x["children"] = ch
    nodes.append(x)
nodes.append(dict(name="Hand", mesh=0, skin=0))
# decompose matrices to TRS so bones can be animated
from scipy.spatial.transform import Rotation
for x in nodes[:-1]:
    M = np.array(x.pop("matrix")).reshape(4, 4).T; x["translation"] = M[:3, 3].tolist(); x["rotation"] = Rotation.from_matrix(M[:3, :3]).as_quat().tolist()
g = dict(asset=dict(version="2.0", generator="Beauty Place hand pipeline", copyright="Hand derived from MakeHuman base mesh, CC0"), scene=0,
         scenes=[dict(nodes=[0, len(names)])], nodes=nodes, buffers=[dict(byteLength=len(buf))], bufferViews=views, accessors=acc,
         skins=[dict(joints=list(range(len(names))), inverseBindMatrices=6, skeleton=0)], materials=[dict(name="Skin")],
         meshes=[dict(name="Hand", primitives=[dict(attributes=dict(POSITION=1, NORMAL=2, TEXCOORD_0=3, JOINTS_0=4, WEIGHTS_0=5), indices=0, material=0)])])
j = json.dumps(g).encode(); j += b" " * (-len(j) % 4)
os.makedirs(f"{R}/../public/models", exist_ok=True); os.makedirs(f"{R}/../data", exist_ok=True)
open(f"{D}/hand_raw.glb", "wb").write(struct.pack("<III", 0x46546C67, 2, 28 + len(j) + len(buf)) + struct.pack("<II", len(j), 0x4E4F534A) + j + struct.pack("<II", len(buf), 0x4E4942) + buf)
nails = json.load(open(f"{D}/nails.json")); rig = dict(nails=[])
for n in nails:
    M = np.eye(4); M[:3, 0], M[:3, 1], M[:3, 2], M[:3, 3] = n["x"], n["y"], n["z"], n["origin"]
    rig["nails"].append({k: n[k] for k in ("name", "bone", "width", "bed", "tip", "radius", "lift")} | dict(matrix=(np.linalg.inv(B[names.index(n["bone"])]) @ M).T.flatten().round(5).tolist()))
mesh = trimesh.Trimesh(P, np.vstack([Q[:, [0, 1, 2]], Q[:, [0, 2, 3]]]), process=False)
def section(bone, t):
    """slice the finger, keep the loop around this bone, return polar radii about its centroid"""
    b = names.index(bone); M = B[b]; ln = np.linalg.norm(h["tails"][b] - M[:3, 3]); o = M[:3, 3] + M[:3, 1] * ln * t
    loops = [(np.asarray(l) - o) @ M[:3, :3] for l in mesh.section(plane_origin=o, plane_normal=M[:3, 1]).discrete]
    l = min(loops, key=lambda l: np.linalg.norm(l.mean(0))); mn, mx = l.min(0), l.max(0); c = (mn + mx) / 2; q = l - c
    th = np.arctan2(q[:, 0], q[:, 2]) % (2 * np.pi); r = np.hypot(q[:, 0], q[:, 2]); i = np.argsort(th)
    r = np.interp(np.linspace(0, 2 * np.pi, 48, endpoint=False), th[i], r[i], period=2 * np.pi); f = np.fft.rfft(r); f[6:] = 0
    return dict(bone=bone, center=[round(float(c[0]), 4), round(float(ln * t), 4), round(float(c[2]), 4)], r=np.fft.irfft(f, 48).round(4).tolist())
rig["ring"] = section("finger4-1", .52); rig["midi"] = section("finger2-2", .45)
json.dump(rig, open(f"{R}/../data/handRig.json", "w")); print("verts", len(vi), "tris", len(idx), "ring r", min(rig["ring"]["r"]), max(rig["ring"]["r"]))
