import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { stage, type Shot } from "@/lib/stage";
import { useStoryStore } from "@/store/storyStore";
import { ART_STEPS, JEWELS, STORY_SHAPES } from "@/lib/storyNails";
import { scrollToY } from "@/components/layout/SmoothScroll";

/**
 * One master timeline for the whole story, scrubbed by scroll in both directions. Its clock is the scroll itself: one unit is
 * 1% of a screen scrolled from the top of the story, so every position below is "this far down the page". Each chapter is a
 * sticky scene; its height is how long it holds the screen.
 */
export const SCENES = { canvas: 100, shape: 180, colour: 170, art: 180, jewels: 150, reveal: 120, yours: 170 };
type Chapter = keyof typeof SCENES;
const at = (k: Chapter) => { let y = 0; for (const s of Object.keys(SCENES) as Chapter[]) { if (s === k) return y; y += SCENES[s]; } return y; };
export const CH = { shape: at("shape"), colour: at("colour"), art: at("art"), jewels: at("jewels"), reveal: at("reveal"), yours: at("yours") };
/** the timeline's length: the story's height less the one screen it ends on */
export const TOTAL = Object.values(SCENES).reduce((a, b) => a + b, 0) - 100;
const SHAPE_AT = (i: number) => CH.shape + 92 + i * 17, PAINT = [CH.colour + 66, CH.colour + 148], ART_AT = (i: number) => CH.art + 56 + i * 24, JEWEL = [CH.jewels + 18, CH.jewels + 132];
/** scroll stops for the on-screen selectors */
export const STOP = { journey: CH.shape + 60, shape: (i: number) => SHAPE_AT(i) + 2, painted: PAINT[1] + 4, art: (i: number) => ART_AT(i) + 20, jewels: JEWEL[1] + 4, reveal: CH.reveal + 70, yours: CH.yours + 70 };
export function goTo(pos: number, duration?: number) { const s = document.getElementById("story"); if (s) scrollToY(s.offsetTop + (pos / TOTAL) * (s.offsetHeight - innerHeight), duration); }
/** the grounds behind each chapter: deep wine to royal maroon, darkest for the macro work, warmest for the reveal */
export const GROUND = { canvas: "#1a0409", shape: "#210610", colour: "#2b0713", art: "#120309", jewels: "#1d040c", reveal: "#47081a", yours: "#26050e" };

type Shots = Record<"hero" | "shape" | "colour" | "macro" | "jewels" | "final" | "yours", Shot>;
const S = (theta: number, phi: number, dist: number, tx: number, ty: number, tz: number, sx: number, sy: number, roll = 0): Shot => ({ theta, phi, dist, tx, ty, tz, sx, sy, roll });
const WIDE: Shots = {
  hero: S(-6, 14, 50, 0, 2.6, -1, 0.17, -0.03), shape: S(4, 30, 26, -0.6, 7.4, -2, 0.1, -0.05), colour: S(-8, 30, 38, 0.4, 6.0, -1.5, 0.1, -0.10),
  macro: S(0, 40, 14, -0.6, 9.2, -2, 0.14, -0.03), jewels: S(-14, 28, 30, -0.6, 7.0, -1.5, 0.12, -0.04), final: S(-12, 14, 54, 0, 1.6, -1, 0.17, -0.12), yours: S(0, 18, 60, 0, 2.4, -1, 0.19, -0.02),
};
const TALL: Shots = {
  hero: S(-6, 14, 76, 0, 2.2, -1, 0.13, -0.07), shape: S(4, 30, 54, -0.6, 7.2, -2, 0.0, 0.06), colour: S(-6, 30, 70, -0.4, 5.4, -1.5, 0.02, -0.07),
  macro: S(0, 40, 25, -0.6, 9.2, -2, 0, 0.06), jewels: S(-12, 28, 56, -0.6, 6.8, -1.5, 0, -0.06), final: S(-8, 14, 88, 0, 1.6, -1, 0.0, -0.04), yours: S(0, 18, 104, 0, 3, -1, 0, 0.2),
};
/** where the macro camera drifts for each nail (thumb..pinky) */
const FOCUS: Record<number, [number, number]> = { 0: [3.4, 6.2], 1: [2.0, 9.4], 2: [-0.8, 9.9], 3: [-3.2, 8.5], 4: [-4.9, 5.9] };

export function buildStory(root: HTMLElement, tall: boolean) {
  const shot = tall ? TALL : WIDE, st = stage.story, q = (s: string) => root.querySelectorAll(s);
  // the opening frame, also where everything returns when scrolled back to the top
  Object.assign(stage.shot, shot.hero); Object.assign(stage.pose, { fan: 0, drape: 0.25, close: 0.75 }); Object.assign(stage.hand, { rx: 0, ry: 0, rz: tall ? 24 : 40 });
  Object.assign(stage.light, { env: 1, key: 2.1, rot: 0, shadow: 0.13 }); Object.assign(st, { shape: 0, polish: 0, art: 0, shapePick: 0, ext: 0, jewel: 0, mine: 0, silk: 0 });
  Object.assign(stage.bottle, { show: 0, open: 0 }); Object.assign(stage.orbit, { theta: 0, phi: 0, zoom: 1 });
  const store = useStoryStore.getState;
  const sync = () => {
    const n = { shape: Math.round(st.shape), painted: Math.floor(st.polish + 0.02), art: st.art < 0.05 ? 0 : Math.min(ART_STEPS.length, Math.max(1, Math.ceil(st.art - 0.25))), jewel: Math.round(st.jewel * JEWELS.length), mine: st.mine > 0.5 }, s = store();
    if (n.shape !== s.shape || n.art !== s.art || n.painted !== s.painted || n.jewel !== s.jewel || n.mine !== s.mine) s.set(n);
  };
  const tl = gsap.timeline({ defaults: { ease: "sine.inOut" }, scrollTrigger: { trigger: root, start: "top top", end: "bottom bottom", scrub: true, invalidateOnRefresh: false }, onUpdate: sync });
  const move = (o: gsap.TweenTarget, v: object, from: number, to: number, ease?: string) => tl.to(o, { ...v, duration: to - from, ...(ease ? { ease } : {}) }, from);
  const bg = (c: string, from: number, to: number) => move("#stage-bg", { backgroundColor: c }, from, to, "none");
  const panel = (id: string, inAt: number, outAt: number | null) => { tl.fromTo(q(`[data-panel=${id}]`), { autoAlpha: 0, y: 46 }, { autoAlpha: 1, y: 0, duration: 14, stagger: 3 }, inAt); if (outAt) tl.to(q(`[data-panel=${id}]`), { autoAlpha: 0, y: -40, duration: 12, stagger: 2, ease: "sine.in" }, outAt); };

  // I · the canvas: the headline parts, the camera begins its approach to the fingertips
  tl.to(q("[data-hero=behind]"), { xPercent: -14, yPercent: -40, autoAlpha: 0, duration: 58, ease: "sine.in" }, 6);
  tl.to(q("[data-hero=front]"), { xPercent: 16, yPercent: -60, autoAlpha: 0, duration: 52, ease: "sine.in" }, 6);
  tl.to(q("[data-hero=meta]"), { autoAlpha: 0, y: -40, duration: 26 }, 4);
  move("#hero-bg", { autoAlpha: 0 }, 18, 100, "none"); move(stage.shot, shot.shape, 10, CH.shape + 20); move(stage.hand, { rz: 4 }, 10, CH.shape); move(stage.pose, { drape: 0, close: 1 }, 10, 90);
  bg(GROUND.shape, 20, CH.shape + 10); move(stage.light, { rot: 0.5 }, 0, CH.shape + 10);

  // II · the shape: clear extension tips float in and bond, then the nail is filed through five shapes
  panel("shape", CH.shape + 14, CH.colour - 14);
  move(st, { ext: 1 }, CH.shape + 4, CH.shape + 84, "none");
  move(stage.shot, { theta: shot.shape.theta - 14 }, CH.shape + 20, CH.colour - 10, "none"); move(stage.light, { rot: 1.1 }, CH.shape + 10, CH.colour - 10, "none");
  for (let i = 1; i < STORY_SHAPES.length; i++) move(st, { shape: i }, SHAPE_AT(i) - 14, SHAPE_AT(i));
  move(st, { shapePick: 1 }, CH.colour - 20, CH.colour);

  // III · the colour: the bottle rises and opens, the brush lays five shades from cuticle to tip
  move(stage.shot, shot.colour, CH.colour - 6, CH.colour + 44); bg(GROUND.colour, CH.colour - 4, CH.colour + 40); move(stage.light, { rot: 0.3 }, CH.colour - 6, CH.colour + 44); panel("colour", CH.colour + 20, CH.art - 12);
  move(stage.bottle, { show: 1 }, CH.colour + 8, CH.colour + 42); move(stage.bottle, { open: 1 }, CH.colour + 42, PAINT[0], "none");
  move(st, { polish: 5 }, PAINT[0], PAINT[1], "none"); move(stage.bottle, { open: 0 }, PAINT[1], PAINT[1] + 12, "none"); move(stage.bottle, { show: 0 }, PAINT[1] + 10, CH.art + 10, "sine.in");

  // IV · the art, in macro: the camera visits each nail as its design develops
  move(stage.shot, shot.macro, CH.art - 4, CH.art + 50); bg(GROUND.art, CH.art - 2, CH.art + 44); panel("art", CH.art + 26, CH.jewels - 14); move(stage.light, { env: 1.1, rot: 0.9 }, CH.art - 2, CH.art + 50);
  ART_STEPS.forEach((s, i) => { const t = ART_AT(i), f = FOCUS[s.finger], c = Math.max(CH.art + 50, t - 10); move(st, { art: i + 1 }, t, t + 20, "none"); move(stage.shot, { tx: f[0] * (tall ? 0.95 : 1), ty: f[1], theta: (i % 2 ? 1 : -1) * 7 + (s.finger === 0 ? 22 : 0) }, c, c + 24); });

  // V · the jewels: crystals, pearls, charms and a bow drift around the hand, then settle onto their nails one by one
  move(stage.shot, shot.jewels, CH.jewels - 8, CH.jewels + 40); bg(GROUND.jewels, CH.jewels - 6, CH.jewels + 30); move(stage.light, { env: 1.2, rot: 1.6, key: 2.3 }, CH.jewels - 6, CH.jewels + 40); panel("jewels", CH.jewels + 14, CH.reveal - 12);
  move(st, { jewel: 1 }, JEWEL[0], JEWEL[1], "none"); move(stage.shot, { theta: shot.jewels.theta + 16 }, CH.jewels + 40, CH.reveal - 4, "none");

  // VI · the bridal reveal: the camera pulls back, the hand turns to a campaign pose over red silk, light sweeps the nails
  move(stage.shot, shot.final, CH.reveal - 6, CH.reveal + 70); move(stage.hand, { rz: tall ? 6 : 10, ry: -4 }, CH.reveal - 6, CH.reveal + 70); move(stage.pose, { drape: 0.55, close: 0.45 }, CH.reveal - 2, CH.reveal + 66);
  bg(GROUND.reveal, CH.reveal - 2, CH.reveal + 50); move(st, { silk: 1 }, CH.reveal - 4, CH.reveal + 56); panel("reveal", CH.reveal + 30, CH.yours - 10);
  move(stage.light, { env: 0.8, key: 2.5, shadow: 0.35 }, CH.reveal, CH.reveal + 60); move(stage.light, { rot: 4.6 }, CH.reveal + 10, CH.yours, "none");

  // VII · your turn: the same hand takes the studio's pose and becomes the visitor's design
  move(stage.shot, shot.yours, CH.yours - 10, CH.yours + 60); move(stage.hand, { rz: 3, ry: 0 }, CH.yours - 10, CH.yours + 60); move(stage.pose, { fan: 0.35, drape: 0, close: 0.65 }, CH.yours - 10, CH.yours + 60);
  move(st, { silk: 0 }, CH.yours - 4, CH.yours + 40); bg(GROUND.yours, CH.yours - 6, CH.yours + 40); move(stage.light, { env: 1, key: 2.1, shadow: 0.12, rot: Math.PI * 2 + 0.35 }, CH.yours - 6, CH.yours + 50);
  move(st, { mine: 1 }, CH.yours + 18, CH.yours + 30, "none"); panel("yours", CH.yours + 26, null);
  tl.set({}, {}, TOTAL);
  return () => { tl.scrollTrigger?.kill(); tl.kill(); };
}
export { ScrollTrigger };
