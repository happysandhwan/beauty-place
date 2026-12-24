"""STEP 1. Extract an adult female left hand from the CC0 MakeHuman base mesh,
refine its proportions, subdivide it in Blender, and move it to a canonical frame:
  origin = middle knuckle, +Y = towards fingertips, +Z = back of hand, 1 unit = 1 cm
Output: work/hand.npz  (geometry, UVs, skin weights, bone matrices, nail plate loops)
"""
import os, sys
sys.path.insert(0, os.path.dirname(__file__))
import bpy, numpy as np
from mhlib import *

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "work"); os.makedirs(OUT, exist_ok=True)
V, F = load_obj()
arm = f"{A}/mhrepo/makehuman/data/targets/armslegs"
target(V, f"{A}/mh/caucasian-female-young.target", 1.0)
target(V, f"{A}/mh/universal-female-young-averagemuscle-minweight.target", 0.45)
target(V, f"{arm}/l-hand-fingers-length-incr.target", 0.75)
target(V, f"{arm}/l-hand-fingers-diameter-decr.target", 0.35)
bones, J, W = rig(V)
unit = lambda v: v / np.linalg.norm(v)

# ---- canonical frame -------------------------------------------------------
k3, k2, k5, wr = (J[f"{n}.L____head"] for n in ("finger3-1", "finger2-1", "finger5-1", "wrist"))
Y = unit(k3 - wr); X = k2 - k5; X = unit(X - Y * X.dot(Y)); Z = np.cross(X, Y)
nail_c = V[8938]; 
if (nail_c - J["finger3-3.L____head"]).dot(Z) < 0 and False: Z = -Z
R = np.stack([X, Y, Z])
tf = lambda p: (np.asarray(p) - k3) @ R.T * 10.0
V = tf(V); J = {k: tf(v) for k, v in J.items()}

names = ["lowerarm01", "lowerarm02", "wrist"] + [f"metacarpal{i}" for i in range(1, 5)] + \
        [f"finger{f}-{s}" for f in range(1, 6) for s in range(1, 4)]
wmap = {}
for bi, n in enumerate(names):
    for i, w in W[n + ".L"]: wmap.setdefault(i, {})[bi] = w
faces = [q for q in F if all(i in wmap for i in q)]
ids = sorted({i for q in faces for i in q}); m = {i: k for k, i in enumerate(ids)}

# ---- UVs straight from the OBJ --------------------------------------------
vt, fuv, g = [], {}, None
for l in open(f"{A}/mh/base.obj"):
    if l.startswith("vt "): vt.append([float(x) for x in l.split()[1:3]])
    elif l.startswith("g "): g = l.split()[1]
    elif l.startswith("f ") and g == "body":
        t = [x.split("/") for x in l.split()[1:]]
        fuv[tuple(int(a[0]) - 1 for a in t)] = [int(a[1]) - 1 for a in t]
vt = np.array(vt)

bpy.ops.wm.read_factory_settings(use_empty=True)
me = bpy.data.meshes.new("Hand")
me.from_pydata([tuple(V[i]) for i in ids], [], [[m[i] for i in q] for q in faces]); me.update()
ob = bpy.data.objects.new("Hand", me); bpy.context.collection.objects.link(ob)
uvl = me.uv_layers.new(name="UV"); k = 0
for q in faces:
    for t in fuv[tuple(q)]: uvl.data[k].uv = vt[t]; k += 1
for n in names: ob.vertex_groups.new(name=n)
for i in ids:
    s = sum(wmap[i].values())
    for bi, w in wmap[i].items(): ob.vertex_groups[bi].add([m[i]], w / s, "REPLACE")
sub = ob.modifiers.new("sub", "SUBSURF"); sub.levels = 2; sub.uv_smooth = "PRESERVE_BOUNDARIES"
ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()); em = ev.to_mesh()
n = len(em.vertices)
P = np.empty(n * 3); em.vertices.foreach_get("co", P); P = P.reshape(-1, 3)
quads = np.array([list(p.vertices) for p in em.polygons])
luv = np.empty(len(em.loops) * 2); em.uv_layers[0].data.foreach_get("uv", luv); luv = luv.reshape(-1, 4, 2)
WT = np.zeros((n, len(names)))
for v in em.vertices:
    for ge in v.groups: WT[v.index, ge.group] = ge.weight
WT /= WT.sum(1, keepdims=True)

# ---- bone frames: Y along bone, X = flexion axis, Z dorsal ------------------
B = []
for nme in names:
    h, t = J[nme + ".L____head"], J[nme + ".L____tail"]; y = unit(t - h)
    if nme.startswith("finger"):
        f = nme[6]
        a, c, d = J[f"finger{f}-1.L____head"], J[f"finger{f}-2.L____head"], J[f"finger{f}-3.L____tail"]
        z = c - (a + d) / 2                       # finger bends away from its dorsal side
    else: z = np.array([0, 0, 1.0])
    z = unit(z - y * z.dot(y)); M = np.eye(4); M[:3, 0] = np.cross(y, z); M[:3, 1] = y; M[:3, 2] = z; M[:3, 3] = h
    B.append(M)
parent = [-1, 0, 1, 2, 2, 2, 2]
for f in range(1, 6):
    root = 2 if f == 1 else f + 1
    parent += [root, len(parent), len(parent) + 1]
tails = np.array([J[x + ".L____tail"] for x in names])

plate = {1: [[9438, 9434, 9441], [9439, 9444, 9440], [9437, 9445, 9436]],
         2: [[8740, 8736, 8743], [9490, 9492, 9491], [8741, 8746, 8742], [8739, 8747, 8738]],
         3: [[8932, 8928, 8935], [9529, 9531, 9530], [8933, 8938, 8934], [8931, 8939, 8930]],
         4: [[9124, 9120, 9127], [9568, 9570, 9569], [9125, 9130, 9126], [9123, 9131, 9122]],
         5: [[9316, 9312, 9319], [9607, 9609, 9608], [9317, 9322, 9318], [9315, 9323, 9314]]}
flat = {f"plate{f}": np.array([[m[i] for i in row] for row in r]) for f, r in plate.items()}
np.savez(f"{OUT}/hand.npz", P=P, quads=quads, luv=luv, W=WT, B=np.array(B), parent=parent, tails=tails,
         names=np.array(names), cageV=V[ids], **flat)
print("verts", n, "quads", len(quads), "uv", luv.reshape(-1, 2).min(0), luv.reshape(-1, 2).max(0))
for f, r in plate.items():
    a = V[np.array(r)]; print("nail", f, "width", np.linalg.norm(a[1][0] - a[1][-1]).round(2), "len", np.linalg.norm(a[0][1] - a[-1][1]).round(2))
