"""Renders every site image from the live 3D hand. Run `npm run dev`, then: python3 scripts/render_gallery.py [name ...]"""
import sys, base64, os, numpy as np, cv2
from playwright.sync_api import sync_playwright
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../public/images"); os.makedirs(OUT + "/collections", exist_ok=True); only = set(sys.argv[1:])
P = lambda t, p, d, x, y, z=-1: dict(theta=t, phi=p, dist=d, tx=x, ty=y, tz=z, sx=0, sy=0, roll=0)
pose = lambda f, d, c: dict(fan=f, drape=d, close=c)
COL = {  # shot, pose, hand rotation z, key, env
  "bridal-edit": (P(-12, 30, 44, -1.6, 4.8), pose(0, .3, .7), 26, 2.0, 1.05), "clean-girl": (P(10, 26, 42, .4, 4.6), pose(0, 0, 1), -16, 2.0, 1.0),
  "french-classics": (P(0, 36, 37, -.8, 5.8), pose(0, 0, 1), 12, 2.1, 1.05), "chrome": (P(-12, 30, 44, -1.6, 4.8), pose(.4, 0, .6), 24, 2.4, 1.1),
  "soft-luxury": (P(16, 34, 34, .4, 5.8), pose(0, .5, .5), -8, 2.1, 1.0), "festive-glam": (P(-8, 26, 47, -.8, 4.4), pose(.6, 0, .4), 18, 2.5, .85),
  "minimal-everyday": (P(20, 30, 42, 1.4, 4.6), pose(0, .2, .8), -28, 2.3, 1.1), "bold-statement": (P(-6, 30, 46, -1.8, 5.4), pose(0, .3, .7), 24, 2.7, .95)}
def main():
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]); pg = b.new_page(viewport=dict(width=500, height=500))
        pg.goto("http://localhost:3000/lab?lab"); pg.wait_for_function("window.__bp && window.__bp.story.getState().ready", timeout=90000)
        def grab(name, w, h, s, setup="", bg=None, q=86):
            if only and name.split("/")[-1] not in only: return
            d = pg.evaluate("""async ([s,setup,w,h])=>{const bp=window.__bp,S=bp.stage; for(const k in s) typeof s[k]==='object'?Object.assign(S[k],s[k]):S[k]=s[k]; new Function('bp',setup)(bp);
              for(let i=0;i<4;i++){S.snap=true; await new Promise(r=>requestAnimationFrame(r));} return bp.bridge.capture(w,h).toDataURL('image/png');}""", [s, setup, w * 3 // 2, h * 3 // 2])
            a = cv2.imdecode(np.frombuffer(base64.b64decode(d.split(",")[1]), np.uint8), cv2.IMREAD_UNCHANGED); a = cv2.resize(a, (w, h), interpolation=cv2.INTER_AREA)
            if bg:
                c = np.array([int(bg[i:i + 2], 16) for i in (5, 3, 1)], np.float32); yy, xx = np.mgrid[0:h, 0:w].astype(np.float32); g = 1.05 - .20 * np.clip(np.hypot((xx - w * .3) / w, (yy - h * .25) / h), 0, 1); al = a[:, :, 3:].astype(np.float32) / 255
                a = np.clip(np.minimum(c * g[..., None], 255) * (1 - al) + a[:, :, :3] * al + np.random.default_rng(1).normal(0, 1.1, (h, w, 1)), 0, 255).astype(np.uint8)
            cv2.imwrite(f"{OUT}/{name}.webp", a, [cv2.IMWRITE_WEBP_QUALITY, q]); print(name)
        for k, (shot, ps, rz, key, env) in COL.items():
            bg = pg.evaluate("k=>window.__bp.collections.find(c=>c.id===k).backdrop", k)
            grab(f"collections/{k}", 960, 1200, dict(mode="studio", shot=shot, pose=ps, hand=dict(rx=0, ry=0, rz=rz), light=dict(env=env, key=key, rot=.4, shadow=.24), bottle=dict(show=0)), f"const c=bp.collections.find(c=>c.id==='{k}'); bp.nails.getState().load(c.design,c.skin)", bg)
        wide = dict(mode="studio", shot=P(0, 32, 40, -.4, 4.6), pose=pose(.55, 0, .45), hand=dict(rx=0, ry=0, rz=5), light=dict(env=1, key=2.1, rot=.4, shadow=.16), bottle=dict(show=0))
        setd = "const g=bp.nails.getState(); g.setSkin('wheat'); g.select('all');"; story = dict(mode="story", light=dict(env=1, key=2.1, rot=.6, shadow=.18))
        grab("before", 1800, 1200, wide, setd + "g.patch({shape:'round',length:'natural',finish:'natural',art:'none',accessory:'none'})", "#EADCD5")
        grab("natural", 960, 1200, {**wide, "shot": P(-4, 28, 44, -.4, 4.6)}, setd, "#E7D8D0")
        grab("after", 1800, 1200, wide, "bp.stage.mode='story'; Object.assign(bp.stage.story,{shape:6,free:1.0,polish:5,art:10,shapePick:0,lengthPick:0})", "#EADCD5")
        S = dict(shape=6, free=1.2, polish=5, art=10, shapePick=0, lengthPick=0)
        grab("signature", 1200, 1500, {**story, "story": S, "shot": P(-10, 18, 52, 0, .6), "pose": pose(0, .45, .55), "hand": dict(rx=0, ry=0, rz=14), "light": dict(env=.8, key=2.5, rot=2.0, shadow=0)}, "")
        grab("detail", 1600, 1000, {**story, "story": {**S, "art": 7}, "shot": P(-6, 40, 19, -.6, 8.7, -2), "pose": pose(0, 0, 1), "hand": dict(rx=0, ry=0, rz=4)}, "", "#E3CFC7")
        grab("bottle", 960, 1200, {**story, "story": {**S, "art": 0, "polish": 1.45}, "shot": P(-8, 28, 30, 0, 7.4, -1.5), "pose": pose(0, 0, 1), "hand": dict(rx=0, ry=0, rz=2), "bottle": dict(show=1, open=1)}, "", "#EBCFCB")
        b.close()
main()
