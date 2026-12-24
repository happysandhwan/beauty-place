import { hand, type HandDesign } from "./nailOptions";
/** The three looks the homepage hero cycles through. `tint` is the stage colour behind the hand. */
export interface HeroLook { id: string; name: string; line: string; tint: string; image: string; collection: string; design: HandDesign }
export const HERO_LOOKS: HeroLook[] = [
  { id: "cherry-chrome", name: "Cherry Chrome", line: "Cherry lacquer, traced in liquid silver.", tint: "#F9E4E7", image: "/images/looks/cherry-chrome-waves-on-blush.webp", collection: "cherry-glaze-glossy-almond-nails",
    design: hand({ shape: "almond", length: "long", color: "#6B0B1F", finish: "glossy" }, { index: { art: "minimal", artColor: "#E4E6EA" }, ring: { art: "minimal", artColor: "#E4E6EA", finish: "chrome", color: "#C9CCD2" } }) },
  { id: "bridal-pearl", name: "Bridal Pearl", line: "Milk, pearl and a fine line of gold.", tint: "#FAF2EA", image: "/images/looks/indian-bridal-pearl-nail-art.webp", collection: "indian-bridal-pearl-nail-art",
    design: hand({ shape: "almond", length: "long", color: "#F2D6CB", finish: "pearl" }, { index: { art: "french", artColor: "#FFFFFF" }, middle: { accessory: "pearls" }, ring: { art: "floral", artColor: "#FFFFFF" } }) },
  { id: "liquid-silver", name: "Liquid Silver", line: "Mirror chrome, poured and polished.", tint: "#ECEBEF", image: "/images/looks/liquid-silver-chrome-nail-artistry.webp", collection: "liquid-silver-chrome-nail-artistry",
    design: hand({ shape: "almond", length: "long", color: "#9C9FA6", finish: "chrome" }) },
];
