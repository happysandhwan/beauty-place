"""Reads the CC0 MakeHuman base mesh, morph targets, rig and weights."""
import json, os, numpy as np
A = os.environ.get("MH_ASSETS", "/home/claude/assets")
def load_obj():
    V, F, g = [], [], None
    for l in open(f"{A}/mh/base.obj"):
        if l.startswith("v "): V.append([float(x) for x in l.split()[1:4]])
        elif l.startswith("g "): g = l.split()[1]
        elif l.startswith("f ") and g == "body":
            F.append([int(t.split("/")[0]) - 1 for t in l.split()[1:]])
    return np.array(V), F
def target(V, path, w):
    for l in open(path):
        if l[0] in "#\n": continue
        i, x, y, z = l.split()[:4]
        V[int(i)] += w * np.array([float(x), float(y), float(z)])
def rig(V):
    r = json.load(open(f"{A}/mh/default.mhskel"))
    J = {k: V[i].mean(0) for k, i in r["joints"].items()}
    W = json.load(open(f"{A}/mhrepo/makehuman/data/rigs/default_weights.mhw"))["weights"]
    return r["bones"], J, W
