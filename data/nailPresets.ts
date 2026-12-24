import { hand, type HandDesign } from "./nailOptions";
export const DEFAULT_DESIGN: HandDesign = hand({ color: "#EBC3C1" });
/** the look the homepage story ends on; "Create your own" opens the studio with it */
export const SIGNATURE: HandDesign = hand({ color: "#F3EBE6", finish: "pearl", length: "long" }, {
  thumb: { color: "#541026", finish: "glossy" }, index: { color: "#EBC3C1", finish: "glossy", art: "french", artColor: "#FFFFFF" },
  middle: { color: "#C98D7E", finish: "chrome" }, ring: { color: "#F3EBE6", finish: "glossy", accessory: "rhinestones" }, pinky: { color: "#541026", finish: "glossy" },
});
