/**
 * Hand-drawn motifs for the catalog, all painted with the Pen. Each one draws around (x, y) at scale s
 * (1 = about one nail half-width across) with rotation r in radians. No images, no fonts, no emoji: real vector art.
 */
import { P, Pen, darken, lighten, mix, type Pt } from "./painter";
const TAU = Math.PI * 2;
export const GOLD = "#D8B06A", SILVER = "#DADDE3", WHITE = "#FFFFFF", INK = "#2A1A1E", LEAF = "#5E7A4E";

export const M = {
  /** cherry blossom: five notched petals around a pink eye with stamens */
  blossom(p: Pen, x: number, y: number, s: number, petal: string, eye: string, r = 0) {
    p.at(x, y, r, s, () => {
      for (let i = 0; i < 5; i++) { const a = (i * TAU) / 5 + Math.PI / 2; p.fill(P.heart(Math.cos(a) * 0.36, Math.sin(a) * 0.36, 0.34, a + Math.PI / 2), { c: p.rg(0, 0, 0.05, 0.62, [[0, mix(petal, eye, 0.45)], [0.55, petal], [1, lighten(petal, 0.25)]]) }); }
      p.fill(P.circle(0, 0, 0.11), { c: eye });
      for (let i = 0; i < 6; i++) { const a = (i * TAU) / 6 + 0.3; p.fill(P.line([0, 0], [Math.cos(a) * 0.22, Math.sin(a) * 0.22]), { c: darken(eye, 0.2), w: 0.018 }); p.fill(P.circle(Math.cos(a) * 0.24, Math.sin(a) * 0.24, 0.028), { c: "#F4D27A" }); }
    });
  },
  daisy(p: Pen, x: number, y: number, s: number, petal: string, eye: string, r = 0) {
    p.at(x, y, r, s, () => {
      for (let i = 0; i < 11; i++) { const a = (i * TAU) / 11; p.fill(P.ellipse(Math.cos(a) * 0.3, Math.sin(a) * 0.3, 0.26, 0.085, a), { c: petal }); p.fill(P.line([Math.cos(a) * 0.14, Math.sin(a) * 0.14], [Math.cos(a) * 0.42, Math.sin(a) * 0.42]), { c: darken(petal, 0.08), w: 0.012 }); }
      const e = P.circle(0, 0, 0.15); p.fill(e, { c: p.rg(-0.04, 0.05, 0, 0.16, [[0, lighten(eye, 0.35)], [1, darken(eye, 0.15)]]), h: 0.35 }); p.dome(e, 0, 0, 0.15, 0.4);
    });
  },
  jasmine(p: Pen, x: number, y: number, s: number, petal: string, r = 0) {
    p.at(x, y, r, s, () => {
      for (let i = 0; i < 5; i++) { const a = (i * TAU) / 5 + Math.PI / 2; p.fill(P.leaf(0, 0, 0.5, 0.17, a), { c: p.rg(0, 0, 0, 0.5, [[0, mix(petal, "#F3E7C9", 0.6)], [1, petal]]) }); p.fill(P.line([0, 0], [Math.cos(a) * 0.35, Math.sin(a) * 0.35]), { c: darken(petal, 0.1), w: 0.012 }); }
      p.fill(P.circle(0, 0, 0.05), { c: "#E9C770" });
    });
  },
  sunflower(p: Pen, x: number, y: number, s: number, petal: string, r = 0) {
    p.at(x, y, r, s, () => {
      for (let ring = 0; ring < 2; ring++) for (let i = 0; i < 16; i++) { const a = (i * TAU) / 16 + ring * 0.2; p.fill(P.leaf(Math.cos(a) * 0.2, Math.sin(a) * 0.2, 0.42 - ring * 0.04, 0.11, a), { c: ring ? petal : darken(petal, 0.18) }); }
      p.fill(P.circle(0, 0, 0.26), { c: "#4A2A16" });
      for (let i = 0; i < 46; i++) { const a = i * 2.39996, rr = 0.235 * Math.sqrt(i / 46); p.fill(P.circle(Math.cos(a) * rr, Math.sin(a) * rr, 0.017), { c: i % 3 ? "#7A4A22" : "#2C1608", h: 0.25 }); }
    });
  },
  tulip(p: Pen, x: number, y: number, s: number, col: string, stem: string, r = 0) {
    p.at(x, y, r, s, () => {
      p.fill(P.curve([[0, -0.1], [0.03, -0.5], [-0.02, -0.95]]), { c: stem, w: 0.045 });
      p.fill(P.leaf(0.0, -0.75, 0.48, 0.1, 1.05), { c: stem });
      p.fill(P.curve([[-0.24, 0.02], [-0.3, 0.32], [-0.2, 0.52], [0, 0.4], [0.2, 0.52], [0.3, 0.32], [0.24, 0.02], [0, -0.12]], true), { c: p.lg(0, -0.1, 0, 0.5, [[0, darken(col, 0.2)], [1, lighten(col, 0.15)]]) });
      p.fill(P.curve([[-0.06, 0.0], [-0.1, 0.3], [0, 0.48], [0.1, 0.3], [0.06, 0]], true), { c: lighten(col, 0.22) });
    });
  },
  hibiscus(p: Pen, x: number, y: number, s: number, col: string, r = 0) {
    p.at(x, y, r, s, () => {
      p.fill(P.flower(0, 0, 0.62, 5, 0.3, 1.25), { c: p.rg(0, 0, 0.02, 0.62, [[0, darken(col, 0.55)], [0.3, darken(col, 0.15)], [1, lighten(col, 0.12)]]) });
      p.fill(P.line([0, 0], [0.32, 0.3]), { c: "#F1D9A8", w: 0.03 });
      for (let i = 0; i < 6; i++) p.fill(P.circle(0.3 + Math.cos(i) * 0.06, 0.3 + Math.sin(i) * 0.06, 0.025), { c: "#F2C14E", h: 0.3 });
    });
  },
  monstera(p: Pen, x: number, y: number, s: number, col: string, gap: string, r = 0) {
    p.at(x, y, r, s, () => {
      p.fill(P.leaf(0, 0, 1, 0.42, Math.PI / 2), { c: p.lg(-0.3, 0, 0.3, 0.8, [[0, darken(col, 0.18)], [1, lighten(col, 0.1)]]) });
      p.fill(P.line([0, 0], [0, 0.95]), { c: lighten(col, 0.3), w: 0.018 });
      for (let i = 1; i < 5; i++) for (const sd of [-1, 1]) p.fill(P.curve([[sd * 0.05, i * 0.19], [sd * 0.22, i * 0.19 + 0.06], [sd * 0.44, i * 0.19 + 0.04]]), { c: gap, w: 0.03 });
    });
  },
  /** a stem along pts with leaves on alternate sides */
  sprig(p: Pen, pts: Pt[], col: string, leafLen = 0.22, lw = 0.016, fill = true) {
    p.fill(P.curve(pts), { c: col, w: lw });
    for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]], ang = Math.atan2(b[1] - a[1], b[0] - a[0]), sd = i % 2 ? 1 : -1, m: Pt = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      const leaf = P.leaf(m[0], m[1], leafLen, leafLen * 0.34, ang + sd * 0.8); p.fill(leaf, fill ? { c: col } : { c: col, w: lw * 0.8 }); }
    const e = pts[pts.length - 1], q = pts[pts.length - 2]; p.fill(P.leaf(e[0], e[1], leafLen * 0.9, leafLen * 0.3, Math.atan2(e[1] - q[1], e[0] - q[0])), fill ? { c: col } : { c: col, w: lw * 0.8 });
  },
  butterfly(p: Pen, x: number, y: number, s: number, c1: string, c2: string, r = 0, open = 1) {
    p.at(x, y, r, s, () => {
      for (const sd of [-1, 1]) {
        const up = P.curve([[0, 0.02], [sd * 0.2 * open, 0.42], [sd * 0.56 * open, 0.5], [sd * 0.58 * open, 0.18], [sd * 0.3 * open, -0.02]], true);
        const lo = P.curve([[0, -0.02], [sd * 0.36 * open, -0.06], [sd * 0.42 * open, -0.36], [sd * 0.16 * open, -0.42], [0, -0.12]], true);
        p.fill(up, { c: p.lg(0, 0, sd * 0.6, 0.4, [[0, darken(c1, 0.2)], [1, c1]]) }); p.fill(lo, { c: p.lg(0, 0, sd * 0.4, -0.4, [[0, darken(c1, 0.25)], [1, lighten(c1, 0.1)]]) });
        p.fill(up, { c: darken(c1, 0.55), w: 0.022 }); p.fill(lo, { c: darken(c1, 0.55), w: 0.022 });
        p.fill(P.circle(sd * 0.38 * open, 0.3, 0.07), { c: c2 }); p.fill(P.circle(sd * 0.25 * open, -0.25, 0.05), { c: c2 }); p.fill(P.circle(sd * 0.47 * open, 0.4, 0.03), { c: c2 });
        p.fill(P.curve([[0, 0.12], [sd * 0.06, 0.32], [sd * 0.14, 0.44]]), { c: INK, w: 0.014 });
      }
      p.fill(P.ellipse(0, 0, 0.035, 0.2), { c: INK });
    });
  },
  /** a ribbon bow: two loops, a knot and two tails */
  bow(p: Pen, x: number, y: number, s: number, col: string, r = 0, line = darken(col, 0.35)) {
    p.at(x, y, r, s, () => {
      for (const sd of [-1, 1]) {
        const loop = P.curve([[0, 0], [sd * 0.2, 0.2], [sd * 0.46, 0.22], [sd * 0.5, 0], [sd * 0.44, -0.18], [sd * 0.2, -0.16]], true);
        p.fill(loop, { c: p.lg(0, 0, sd * 0.5, 0, [[0, darken(col, 0.12)], [0.6, col], [1, lighten(col, 0.2)]]) }); p.fill(loop, { c: line, w: 0.02 });
        p.fill(P.curve([[sd * 0.12, 0.02], [sd * 0.3, 0.04], [sd * 0.4, 0.02]]), { c: line, w: 0.014 });
        const tail = P.poly([[sd * 0.04, -0.04], [sd * 0.24, -0.5], [sd * 0.17, -0.44], [sd * 0.12, -0.54], [sd * -0.04, -0.06]]);
        p.fill(tail, { c: col }); p.fill(tail, { c: line, w: 0.018 });
      }
      const k = P.ellipse(0, -0.01, 0.08, 0.1); p.fill(k, { c: darken(col, 0.06), h: 0.3 }); p.fill(k, { c: line, w: 0.018 });
    });
  },
  cherries(p: Pen, x: number, y: number, s: number, col: string, r = 0) {
    p.at(x, y, r, s, () => {
      p.fill(P.curve([[-0.22, -0.18], [-0.12, 0.2], [0.06, 0.52]]), { c: "#5A3A22", w: 0.03 }); p.fill(P.curve([[0.24, -0.1], [0.18, 0.26], [0.06, 0.52]]), { c: "#5A3A22", w: 0.03 });
      p.fill(P.leaf(0.06, 0.52, 0.32, 0.12, 0.2), { c: LEAF });
      for (const [cx, cy] of [[-0.24, -0.34], [0.26, -0.26]]) { const b = P.circle(cx, cy, 0.2); p.fill(b, { c: p.rg(cx - 0.07, cy + 0.07, 0.01, 0.24, [[0, lighten(col, 0.25)], [0.6, col], [1, darken(col, 0.35)]]), h: 0.4 }); p.dome(b, cx, cy, 0.2, 0.5); p.fill(P.ellipse(cx - 0.07, cy + 0.08, 0.05, 0.03, -0.6), { c: "#FFFFFF", a: 0.85 }); }
    });
  },
  strawberry(p: Pen, x: number, y: number, s: number, col: string, r = 0) {
    p.at(x, y, r, s, () => {
      const body = P.heart(0, -0.05, 0.42, 0); p.fill(body, { c: p.rg(-0.1, 0.05, 0.02, 0.5, [[0, lighten(col, 0.2)], [1, darken(col, 0.2)]]), h: 0.3 }); p.dome(body, 0, 0, 0.42, 0.35);
      for (let i = 0; i < 14; i++) { const a = i * 2.4, rr = 0.24 * Math.sqrt((i + 0.5) / 14); p.fill(P.ellipse(Math.cos(a) * rr, Math.sin(a) * rr * 0.9 - 0.06, 0.018, 0.03, a), { c: "#F7DE7A" }); }
      p.fill(P.star(0, 0.2, 0.2, 5, 0.38, 0), { c: "#4F8A3C" }); p.fill(P.line([0, 0.22], [0.02, 0.36]), { c: "#4F8A3C", w: 0.03 });
    });
  },
  smiley(p: Pen, x: number, y: number, s: number, col: string, r = 0) {
    p.at(x, y, r, s, () => {
      p.fill(P.circle(0, 0, 0.3), { c: col }); p.fill(P.circle(0, 0, 0.3), { c: darken(col, 0.3), w: 0.02 });
      p.fill(P.ellipse(-0.1, 0.07, 0.035, 0.06), { c: INK }); p.fill(P.ellipse(0.1, 0.07, 0.035, 0.06), { c: INK });
      p.fill(P.arc(0, 0, 0.18, Math.PI * 1.15, Math.PI * 1.85), { c: INK, w: 0.03 });
    });
  },
  teddy(p: Pen, x: number, y: number, s: number, col: string, r = 0) {
    p.at(x, y, r, s, () => {
      const light = lighten(col, 0.35);
      for (const sd of [-1, 1]) { p.fill(P.circle(sd * 0.26, 0.26, 0.13), { c: col }); p.fill(P.circle(sd * 0.26, 0.26, 0.07), { c: light }); }
      p.fill(P.circle(0, 0, 0.34), { c: p.rg(-0.08, 0.1, 0.05, 0.4, [[0, lighten(col, 0.12)], [1, darken(col, 0.12)]]) });
      p.fill(P.ellipse(0, -0.1, 0.15, 0.11), { c: light }); p.fill(P.ellipse(0, -0.05, 0.05, 0.035), { c: INK });
      p.fill(P.circle(-0.12, 0.07, 0.035), { c: INK }); p.fill(P.circle(0.12, 0.07, 0.035), { c: INK });
      p.fill(P.curve([[-0.05, -0.15], [0, -0.12], [0.05, -0.15]]), { c: INK, w: 0.015 });
    });
  },
  candyHeart(p: Pen, x: number, y: number, s: number, col: string, r = 0) {
    p.at(x, y, r, s, () => { const h = P.heart(0, 0, 0.3, 0); p.fill(h, { c: col, h: 0.5 }); p.dome(h, 0, 0.05, 0.32, 0.7); p.fill(P.heart(0, 0, 0.23, 0), { c: darken(col, 0.12), w: 0.018 }); p.fill(P.ellipse(-0.12, 0.12, 0.06, 0.03, 0.7), { c: "#FFFFFF", a: 0.8 }); });
  },
  rainbow(p: Pen, x: number, y: number, s: number, r = 0) {
    p.at(x, y, r, s, () => {
      ["#E8717A", "#F2A65A", "#F4D774", "#8FC98B", "#7EB6E0", "#A890D8"].forEach((c, i) => p.fill(P.arc(0, -0.1, 0.5 - i * 0.07, 0, Math.PI), { c, w: 0.075, cap: "butt" }));
      for (const sd of [-1, 1]) { const cl = P.cloud(sd * 0.36, -0.12, 0.2); p.fill(cl, { c: "#FFFFFF", h: 0.25 }); }
    });
  },
  citrus(p: Pen, x: number, y: number, s: number, col: string, r = 0) {
    p.at(x, y, r, s, () => {
      p.fill(P.circle(0, 0, 0.36), { c: darken(col, 0.12) }); p.fill(P.circle(0, 0, 0.31), { c: "#FFF6DF" });
      for (let i = 0; i < 9; i++) { const a0 = (i * TAU) / 9 + 0.05, a1 = ((i + 1) * TAU) / 9 - 0.05, w = new Path2D(); w.moveTo(Math.cos((a0 + a1) / 2) * 0.03, Math.sin((a0 + a1) / 2) * 0.03); w.arc(0, 0, 0.27, a0, a1); w.closePath(); p.fill(w, { c: p.rg(0, 0, 0.02, 0.28, [[0, lighten(col, 0.3)], [1, col]]), h: 0.2 }); }
      p.fill(P.circle(0, 0, 0.03), { c: "#FFF6DF" });
    });
  },
  kiwi(p: Pen, x: number, y: number, s: number, r = 0) {
    p.at(x, y, r, s, () => {
      p.fill(P.ellipse(0, 0, 0.36, 0.32), { c: "#8A6A3C" }); p.fill(P.ellipse(0, 0, 0.32, 0.28), { c: p.rg(0, 0, 0.05, 0.32, [[0, "#D7E7A4"], [0.4, "#9CC75B"], [1, "#6EA33A"]]) });
      p.fill(P.ellipse(0, 0, 0.09, 0.07), { c: "#F2F5D8" });
      for (let i = 0; i < 16; i++) { const a = (i * TAU) / 16; p.fill(P.ellipse(Math.cos(a) * 0.14, Math.sin(a) * 0.12, 0.022, 0.012, a), { c: INK }); }
    });
  },
  watermelon(p: Pen, x: number, y: number, s: number, r = 0) {
    p.at(x, y, r, s, () => {
      const half = (rad: number) => { const q = new Path2D(); q.arc(0, 0, rad, Math.PI, TAU); q.closePath(); return q; };
      p.fill(half(0.42), { c: "#3E8A4A" }); p.fill(half(0.38), { c: "#EAF5D8" }); p.fill(half(0.34), { c: "#EE5F6E" });
      for (let i = 0; i < 7; i++) { const a = Math.PI + (i + 0.5) * (Math.PI / 7), rr = 0.17 + (i % 2) * 0.07; p.fill(P.drop(Math.cos(a) * rr, Math.sin(a) * rr, 0.022, a + Math.PI / 2), { c: INK }); }
    });
  },
  snowflake(p: Pen, x: number, y: number, s: number, col: string, r = 0, w = 0.03) {
    p.at(x, y, r, s, () => {
      for (let i = 0; i < 6; i++) { const a = (i * TAU) / 6, c = Math.cos(a), sn = Math.sin(a); p.fill(P.line([0, 0], [c * 0.4, sn * 0.4]), { c: col, w, h: 0.2 });
        for (const k of [0.18, 0.3]) for (const sd of [-1, 1]) { const b = a + sd * 0.7; p.fill(P.line([c * k, sn * k], [c * k + Math.cos(b) * 0.1, sn * k + Math.sin(b) * 0.1]), { c: col, w: w * 0.8, h: 0.2 }); } }
      p.fill(P.circle(0, 0, 0.04), { c: col });
    });
  },
  /** concentric petals and dots, drawn as fine lines */
  mandala(p: Pen, x: number, y: number, s: number, col: string, m: number, r = 0, rings = 4) {
    p.at(x, y, r, s, () => {
      const st = { c: col, m, w: 0.022, h: 0.18 };
      p.fill(P.circle(0, 0, 0.06), { c: col, m, h: 0.3 });
      for (let k = 1; k <= rings; k++) { const n = 6 + k * 4, rr = k * 0.13;
        for (let i = 0; i < n; i++) { const a = (i * TAU) / n + (k % 2) * (Math.PI / n); p.fill(P.leaf(Math.cos(a) * (rr - 0.1), Math.sin(a) * (rr - 0.1), 0.12, 0.045, a), st); }
        p.fill(P.circle(0, 0, rr + 0.02), { ...st, w: 0.014 });
        for (let i = 0; i < n * 2; i++) { const a = (i * TAU) / (n * 2); p.fill(P.circle(Math.cos(a) * (rr + 0.05), Math.sin(a) * (rr + 0.05), 0.016), { c: col, m, h: 0.3 }); } }
    });
  },
  paisley(p: Pen, x: number, y: number, s: number, col: string, m: number, r = 0, accent = col) {
    p.at(x, y, r, s, () => {
      const outer = P.curve([[0, -0.4], [0.28, -0.2], [0.26, 0.16], [0.02, 0.32], [-0.12, 0.5], [-0.08, 0.26], [-0.26, 0.06], [-0.2, -0.26]], true);
      p.fill(outer, { c: col, m, w: 0.028, h: 0.2 });
      const inner = P.curve([[0, -0.24], [0.16, -0.1], [0.13, 0.1], [-0.02, 0.16], [-0.12, 0], [-0.1, -0.16]], true); p.fill(inner, { c: accent, m: accent === col ? m : 0 });
      p.fill(P.circle(0.01, -0.04, 0.05), { c: col, m, h: 0.3 });
      for (let i = 0; i < 14; i++) { const t = i / 14, a = -Math.PI / 2 + t * TAU * 0.92; p.fill(P.circle(Math.cos(a) * 0.36 + 0.01, Math.sin(a) * 0.4 - 0.02, 0.018), { c: col, m, h: 0.3 }); }
    });
  },
  diya(p: Pen, x: number, y: number, s: number, gold: string, m: number, r = 0) {
    p.at(x, y, r, s, () => {
      const bowl = new Path2D(); bowl.moveTo(-0.38, 0); bowl.bezierCurveTo(-0.34, -0.3, 0.34, -0.3, 0.38, 0); bowl.quadraticCurveTo(0, 0.07, -0.38, 0); p.fill(bowl, { c: gold, m, h: 0.35 });
      for (let i = -2; i <= 2; i++) p.fill(P.circle(i * 0.12, -0.12, 0.025), { c: "#C13A2A" });
      const fl = P.drop(0, 0.2, 0.1, Math.PI); p.fill(fl, { c: p.lg(0, 0.05, 0, 0.4, [[0, "#E65A1C"], [0.5, "#F6B13C"], [1, "#FFF3B0"]]) });
      p.fill(P.drop(0, 0.17, 0.045, Math.PI), { c: "#FFF6D2" });
    });
  },
  maple(p: Pen, x: number, y: number, s: number, col: string, r = 0) {
    p.at(x, y, r, s, () => {
      const pts: Pt[] = []; const lobes = [0.42, 0.2, 0.34, 0.16, 0.48, 0.16, 0.34, 0.2, 0.42, 0.1, 0.06, 0.1];
      lobes.forEach((rr, i) => { const a = Math.PI / 2 + ((i - 4) * TAU) / lobes.length * 0.95; pts.push([Math.cos(a) * rr, Math.sin(a) * rr]); });
      p.fill(P.poly(pts), { c: p.lg(0, -0.3, 0, 0.45, [[0, darken(col, 0.2)], [1, lighten(col, 0.15)]]) });
      p.fill(P.line([0, -0.45], [0, 0.36]), { c: darken(col, 0.35), w: 0.018 }); p.fill(P.line([0, -0.05], [-0.28, 0.2]), { c: darken(col, 0.35), w: 0.012 }); p.fill(P.line([0, -0.05], [0.28, 0.2]), { c: darken(col, 0.35), w: 0.012 });
    });
  },
  bat(p: Pen, x: number, y: number, s: number, col: string, r = 0) {
    p.at(x, y, r, s, () => { p.fill(P.poly([[0, 0.12], [0.06, 0.06], [0.14, 0.12], [0.3, 0.1], [0.52, 0.18], [0.46, 0.0], [0.4, -0.08], [0.3, -0.02], [0.2, -0.1], [0.1, -0.04], [0, -0.14], [-0.1, -0.04], [-0.2, -0.1], [-0.3, -0.02], [-0.4, -0.08], [-0.46, 0], [-0.52, 0.18], [-0.3, 0.1], [-0.14, 0.12], [-0.06, 0.06]]), { c: col }); });
  },
  web(p: Pen, x: number, y: number, s: number, col: string) {
    p.at(x, y, 0, s, () => {
      const spokes = 7, A = (i: number) => -Math.PI * 0.05 + (i * Math.PI * 1.1) / (spokes - 1) - Math.PI;
      for (let i = 0; i < spokes; i++) p.fill(P.line([0, 0], [Math.cos(A(i)) * 1.1, Math.sin(A(i)) * 1.1]), { c: col, w: 0.016 });
      for (let k = 1; k <= 4; k++) { const pts: Pt[] = []; for (let i = 0; i < spokes; i++) { pts.push([Math.cos(A(i)) * k * 0.24, Math.sin(A(i)) * k * 0.24]); if (i < spokes - 1) { const am = (A(i) + A(i + 1)) / 2; pts.push([Math.cos(am) * k * 0.2, Math.sin(am) * k * 0.2]); } } p.fill(P.curve(pts), { c: col, w: 0.014 }); }
    });
  },
  pumpkin(p: Pen, x: number, y: number, s: number, col: string, r = 0) {
    p.at(x, y, r, s, () => {
      for (const [u, w] of [[-0.18, 0.2], [0.18, 0.2], [0, 0.22]]) p.fill(P.ellipse(u, 0, w, 0.26), { c: p.lg(u - w, 0, u + w, 0, [[0, darken(col, 0.25)], [0.5, col], [1, darken(col, 0.15)]]) });
      p.fill(P.poly([[-0.03, 0.22], [0.04, 0.22], [0.07, 0.36], [0.0, 0.34]]), { c: "#4E6A2C" });
    });
  },
  /** a scalloped lace edge following the tip, with eyelets and a net behind it */
  laceEdge(p: Pen, depth: number, col: string, m = 0) {
    const line = p.tipLine(depth), st = { c: col, m, h: 0.15 };
    p.fill(p.tipBand(depth), { c: col, a: 0.18 });
    for (let i = 1; i < line.length - 1; i += 2) { const [x, y] = line[i]; p.fill(P.circle(x, y, 0.09), { ...st, w: 0.018 }); p.fill(P.circle(x, y + 0.02, 0.025), st); }
    p.fill(P.curve(line), { ...st, w: 0.02 });
    for (let k = 1; k < 4; k++) { const l2 = p.tipLine(depth - k * 0.12); p.fill(P.curve(l2), { c: col, m, w: 0.008, a: 0.8 }); }
  },
};

/** soft colourful grain used by glitter designs: scattered flakes in the colour layer under a glitter mask */
export function flakes(p: Pen, n: number, cols: string[], size: number, opt: { m?: number; y0?: number; y1?: number; shape?: "hex" | "leaf" | "dot" | "star" } = {}) {
  for (const [x, y] of p.scatter(n, { y0: opt.y0, y1: opt.y1, min: size * 0.9, edge: 1.05 })) {
    const c = cols[Math.floor(p.rand() * cols.length)], r = size * (0.55 + p.rand() * 0.6), a = p.rand() * TAU;
    const path = opt.shape === "star" ? P.star(x, y, r * 1.3, 5, 0.45, a) : opt.shape === "leaf" ? P.poly(Array.from({ length: 6 }, (_, i): Pt => { const b = a + (i * TAU) / 6, rr = r * (0.6 + p.rand() * 0.8); return [x + Math.cos(b) * rr * 1.6, y + Math.sin(b) * rr]; })) : opt.shape === "dot" ? P.circle(x, y, r) : P.poly(Array.from({ length: 6 }, (_, i): Pt => [x + Math.cos(a + (i * TAU) / 6) * r, y + Math.sin(a + (i * TAU) / 6) * r]));
    p.fill(path, { c, m: opt.m ?? 1, g: 0.25, h: 0.25 });
  }
}
