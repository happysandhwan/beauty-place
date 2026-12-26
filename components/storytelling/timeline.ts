import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { LENGTHS, LENGTH_CM, SHAPES } from "@/data/nailOptions";
import { stage, type Shot } from "@/lib/stage";
import { useStoryStore } from "@/store/storyStore";
import { ART_STEPS } from "@/lib/storyNails";
import { scrollToY } from "@/components/layout/SmoothScroll";

/**
 * The choreography is written on a 1640-unit score (1 unit = 1% of a screen at its original pace). Everything after the hero
 * now plays at K of that length, so the hero keeps its full screen and the chapters read faster: T() maps score → scroll.
 */
const K = 0.52, T = (x: number) => (x <= 100 ? x : 100 + (x - 100) * K), SCORE = 1640, TOTAL = T(SCORE);
/** Scene lengths in viewport heights: after the hero they share the scroll the shortened score needs. */
const scene = (h: number) => Math.round(h * (TOTAL / SCORE) * 10) / 10;
export const SCENES = { hero: 100, shape: scene(320), length: scene(250), colour: scene(330), art: scene(520), final: scene(220) };
/** scroll stops on the original score (used to build the timeline) */
const RAW = { shape: (i: number) => 112 + i * 29, length: (i: number) => 432 + i * 26, painted: 885, art: (i: number) => 1014 + i * 45, final: 1600 };
/** scroll stops used by the on-screen selectors (already on the shortened scale) */
export const STOP = { shape: (i: number) => T(RAW.shape(i)), length: (i: number) => T(RAW.length(i)), painted: T(RAW.painted), art: (i: number) => T(RAW.art(i)), final: T(RAW.final) };
export function goTo(pos: number, duration?: number) { const s = document.getElementById("story"); if (s) scrollToY(s.offsetTop + (pos / TOTAL) * (s.offsetHeight - innerHeight), duration); }
/** the night grounds behind each chapter */
export const GROUND = { story: "#14040a", shape: "#1a050d", length: "#21060f", colour: "#2b0713", art: "#110309", final: "#5c0d25" };

type Shots = Record<"hero" | "shape" | "length" | "colour" | "macro" | "final", Shot>;
const S = (theta: number, phi: number, dist: number, tx: number, ty: number, tz: number, sx: number, sy: number, roll = 0): Shot => ({ theta, phi, dist, tx, ty, tz, sx, sy, roll });
const WIDE: Shots = {
  hero: S(-6, 14, 50, 0, 2.6, -1, 0.17, -0.03), shape: S(4, 30, 27, -0.6, 7.2, -2, 0.06, -0.05), length: S(22, 26, 21, -0.4, 8.6, -2, 0.15, -0.13),
  colour: S(-8, 30, 38, 0.4, 6.0, -1.5, 0.08, -0.10), macro: S(0, 40, 14, -0.6, 9.2, -2, 0.14, -0.03), final: S(-10, 16, 52, 0, 1.6, -1, 0.0, -0.21),
};
const TALL: Shots = {
  hero: S(-6, 14, 76, 0, 2.2, -1, 0.13, -0.07), shape: S(4, 30, 56, -0.6, 7.2, -2, 0.0, 0.06), length: S(18, 24, 38, -1.3, 8.4, -2, 0.0, 0.05),
  colour: S(-6, 30, 64, -0.4, 5.4, -1.5, 0.02, 0.05), macro: S(0, 40, 25, -0.6, 9.2, -2, 0, 0.06), final: S(-8, 16, 86, 0, 1.6, -1, 0.0, -0.05),
};
/** where the macro camera drifts for each nail (thumb..pinky) */
const FOCUS: Record<number, [number, number]> = { 1: [2.0, 9.4], 2: [-0.8, 9.9], 3: [-3.2, 8.5], 4: [-4.9, 5.9] };
const STEP_FOCUS = [2, 2, 3, 1, 4, 1, 2, 1, 3];

export function buildStory(root: HTMLElement, tall: boolean) {
  const shot = tall ? TALL : WIDE, st = stage.story, q = (s: string) => root.querySelectorAll(s);
  Object.assign(stage.shot, shot.hero); Object.assign(stage.pose, { fan: 0, drape: 0.25, close: 0.75 }); Object.assign(stage.hand, { rx: 0, ry: 0, rz: tall ? 24 : 40 });
  Object.assign(stage.light, { env: 1, key: 2.1, rot: 0, shadow: 0.13 }); Object.assign(st, { shape: 6, free: 1.2, polish: 0, art: 0, shapePick: 0, lengthPick: 0 }); stage.hero.w = 1; Object.assign(stage.bottle, { show: 0, open: 0 }); Object.assign(stage.orbit, { theta: 0, phi: 0, zoom: 1 });
  const store = useStoryStore.getState;
  const sync = (p: number) => {
    const n = { shape: Math.round(st.shape), art: p < STOP.art(0) - 20 * K ? 0 : Math.min(ART_STEPS.length, Math.max(1, Math.ceil(st.art - 0.25))), painted: Math.floor(st.polish + 0.02), length: LENGTHS.reduce((b, l, i) => (Math.abs(LENGTH_CM[l] - st.free) < Math.abs(LENGTH_CM[LENGTHS[b]] - st.free) ? i : b), 0) }, s = store();
    if (n.shape !== s.shape || n.art !== s.art || n.length !== s.length || n.painted !== s.painted) s.set(n);
  };
  const tl = gsap.timeline({ defaults: { ease: "sine.inOut" }, scrollTrigger: { trigger: root, start: "top top", end: "bottom bottom", scrub: true, invalidateOnRefresh: false }, onUpdate: () => sync(tl.time()) });
  // positions below are on the original score; the helpers place them on the shortened scroll
  const move = (o: gsap.TweenTarget, v: object, from: number, to: number, ease?: string) => tl.to(o, { ...v, duration: T(to) - T(from), ...(ease ? { ease } : {}) }, T(from));
  const bg = (c: string, from: number, to: number) => move("#stage-bg", { backgroundColor: c }, from, to, "none");
  const panel = (id: string, inAt: number, outAt: number | null) => { tl.fromTo(q(`[data-panel=${id}]`), { autoAlpha: 0, y: 46 }, { autoAlpha: 1, y: 0, duration: 24 * K, stagger: 5 * K }, T(inAt)); if (outAt) tl.to(q(`[data-panel=${id}]`), { autoAlpha: 0, y: -40, duration: 22 * K, stagger: 3 * K, ease: "sine.in" }, T(outAt)); };

  // 1 hero -> fingertips
  tl.to(q("[data-hero=behind]"), { xPercent: -14, yPercent: -40, autoAlpha: 0, duration: 58, ease: "sine.in" }, 6);
  tl.to(q("[data-hero=front]"), { xPercent: 16, yPercent: -60, autoAlpha: 0, duration: 52, ease: "sine.in" }, 6);
  tl.to(q("[data-hero=meta]"), { autoAlpha: 0, y: -40, duration: 26 }, 4);
  // the collection tint and the finished look give way to the story's own light and bare nails
  move("#hero-bg", { autoAlpha: 0 }, 18, 100, "none"); move(stage.hero, { w: 0 }, 10, 64);
  move(stage.shot, shot.shape, 8, 106); move(stage.hand, { rz: 4 }, 8, 100); move(stage.pose, { drape: 0, close: 1 }, 10, 90); bg(GROUND.shape, 20, 110); move(stage.light, { rot: 0.5 }, 0, 110);
  // 2 shape
  move(st, { shape: 0, free: 0.7 }, 40, 104); panel("shape", 84, 330);
  for (let i = 1; i < SHAPES.length; i++) move(st, { shape: i }, RAW.shape(i) - 19, RAW.shape(i) - 2);
  move(stage.shot, { theta: shot.shape.theta - 14 }, 120, 320, "none"); move(stage.light, { rot: 1.1 }, 110, 320, "none");
  // 3 length: settle on the visitor's shape, shrink to natural, then grow
  move(st, { shapePick: 1 }, 326, 352); move(st, { free: LENGTH_CM.natural }, 336, 416); move(stage.shot, shot.length, 334, 424); bg(GROUND.length, 340, 430); panel("length", 400, 588);
  for (let i = 1; i < LENGTHS.length; i++) move(st, { free: LENGTH_CM[LENGTHS[i]] }, RAW.length(i) - 18, RAW.length(i) - 2);
  tl.fromTo(q("[data-measure]"), { autoAlpha: 0 }, { autoAlpha: 1, duration: 14 * K }, T(416)); tl.to(q("[data-measure]"), { autoAlpha: 0, duration: 14 * K }, T(580));
  // 4 colour
  move(st, { lengthPick: 1 }, 578, 640); move(stage.shot, shot.colour, 582, 676); bg(GROUND.colour, 584, 676); move(stage.light, { rot: 0.3 }, 580, 680); panel("colour", 650, 905);
  move(stage.bottle, { show: 1 }, 610, 672); move(stage.bottle, { open: 1 }, 680, 724, "none"); move(st, { polish: 5 }, 722, 868, "none"); move(stage.bottle, { open: 0 }, 868, 900, "none"); move(stage.bottle, { show: 0 }, 898, 940, "sine.in");
  // 5 art, in macro
  move(stage.shot, shot.macro, 905, 1006); bg(GROUND.art, 910, 1004); panel("art", 984, 1440); move(stage.light, { env: 1.1, rot: 0.9 }, 910, 1010);
  STEP_FOCUS.forEach((f0, i) => { const f = tall && i === 0 ? 1 : f0; const s = RAW.art(i) - 34; move(st, { art: i + 1 }, s, s + 32, "none"); move(stage.shot, { tx: FOCUS[f][0] * (tall ? 0.95 : 1), ty: FOCUS[f][1], theta: (i % 2 ? 1 : -1) * 7 }, Math.max(1006, s - 8), Math.max(1006, s - 8) + 30); });
  // 6 reveal
  move(stage.shot, shot.final, 1432, 1532); move(stage.hand, { rz: tall ? 6 : 10, ry: -4 }, 1432, 1532); move(stage.pose, { drape: 0.55, close: 0.45 }, 1436, 1530); move(st, { art: 10 }, 1440, 1500, "none"); bg(GROUND.final, 1436, 1520);
  move(stage.light, { env: 0.72, key: 2.5, rot: 2.2, shadow: 0.35 }, 1436, 1530); panel("final", 1512, null); move(stage.shot, { theta: shot.final.theta + 18 }, 1534, SCORE, "none");
  tl.set({}, {}, TOTAL);
  return () => { tl.scrollTrigger?.kill(); tl.kill(); };
}
export { ScrollTrigger };
