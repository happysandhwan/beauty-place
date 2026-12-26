import { hand, type HandDesign } from "./nailOptions";
/**
 * The three looks the homepage hero cycles through, each matched to one of the studio's photographs.
 * `tint` is the night colour behind the hand while that look is worn; `collection` is the lookbook entry it opens.
 */
export interface HeroLook { id: string; name: string; line: string; tint: string; image: string; collection: string; design: HandDesign }
export const HERO_LOOKS: HeroLook[] = [
  { id: "bridal-pearl", name: "Bridal Pearl", line: "Milk, pearl and a fine line of gold.", tint: "#1d0a0c", image: "/images/looks/indian-bridal-pearl-nail-art.webp", collection: "indian-bridal-pearl-nail-art",
    design: hand({ shape: "almond", length: "long", color: "#F2D6CB", finish: "pearl" }, { index: { art: "french", artColor: "#FFFFFF" }, middle: { accessory: "pearls" }, ring: { art: "floral", artColor: "#FFFFFF" } }) },
  { id: "ruby-lacquer", name: "Ruby Lacquer", line: "Sindoor red, glassy as a jewel.", tint: "#26040c", image: "/images/looks/cherry-glaze-glossy-almond-nails.webp", collection: "cherry-glaze-glossy-almond-nails",
    design: hand({ shape: "almond", length: "long", color: "#7A0E1E", finish: "glossy" }, { ring: { art: "minimal", artColor: "#D9B26A" } }) },
  { id: "rose-gold-cat-eye", name: "Rose Gold Cat Eye", line: "A magnetic band of light through bronze.", tint: "#1f070b", image: "/images/looks/rose-gold-cat-eye-velvet-manicure.webp", collection: "rose-gold-cat-eye-velvet-manicure",
    design: hand({ shape: "almond", length: "long", color: "#8A4A3E", finish: "cateye" }) },
];
