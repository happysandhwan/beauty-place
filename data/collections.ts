import { hand, type HandDesign, type SkinTone } from "./nailOptions";
export interface Collection { id: string; name: string; note: string; image: string; skin: SkinTone; design: HandDesign; backdrop: string }
/** `image` is a render of the preset itself. Replace the file with salon photography when available. */
const LIST: Omit<Collection, "image">[] = [
  { id: "bridal-edit", name: "The Bridal Edit", note: "Lace, pearls and a milky veil of colour.", skin: "wheat", backdrop: "#E9DDD6",
    design: hand({ shape: "almond", length: "long", color: "#DDA7A1", artColor: "#FFFFFF" }, { thumb: { art: "bridal" }, index: { art: "bridal" }, middle: { finish: "pearl", color: "#F3EBE6" }, ring: { accessory: "pearls", color: "#F3EBE6" }, pinky: { art: "bridal" } }) },
  { id: "clean-girl", name: "Clean Girl Nails", note: "Sheer, short and quietly perfect.", skin: "honey", backdrop: "#E5D5CB", design: hand({ shape: "oval", length: "short", color: "#E7B8AE", finish: "jelly" }) },
  { id: "french-classics", name: "French Classics", note: "A crisp white smile line on ballet pink.", skin: "porcelain", backdrop: "#DCC3BF", design: hand({ shape: "squoval", length: "medium", color: "#EBC3C1", art: "french", artColor: "#FFFFFF" }) },
  { id: "chrome", name: "Chrome Collection", note: "Liquid metal, warmed with rose gold.", skin: "caramel", backdrop: "#B99A8E", design: hand({ shape: "coffin", length: "long", color: "#D9B3A6", finish: "chrome" }, { ring: { color: "#C4A47C" } }) },
  { id: "soft-luxury", name: "Soft Luxury", note: "Nude, marble and a breath of gold leaf.", skin: "wheat", backdrop: "#D8C2B2", design: hand({ shape: "almond", length: "medium", color: "#D3A78F" }, { index: { color: "#F3EBE6", art: "marble", artColor: "#8A6A5C" }, ring: { color: "#D3A78F", accessory: "foil" } }) },
  { id: "festive-glam", name: "Festive Glam", note: "Sindoor red and gold for the season.", skin: "honey", backdrop: "#6B1A24", design: hand({ shape: "almond", length: "long", color: "#A80F1F" }, { middle: { color: "#B58B4A", finish: "glitter" }, ring: { accessory: "rhinestones" }, index: { accessory: "foil" } }) },
  { id: "minimal-everyday", name: "Minimal Everyday", note: "One fine line. Nothing else needed.", skin: "cocoa", backdrop: "#CDB5A6", design: hand({ shape: "squoval", length: "short", color: "#DCC9B6", art: "minimal" }) },
  { id: "bold-statement", name: "Bold Statement", note: "Stiletto points and a cat-eye gleam.", skin: "espresso", backdrop: "#541D32", design: hand({ shape: "stiletto", length: "xl", color: "#541026", finish: "cateye" }, { middle: { color: "#121014", finish: "glossy", accessory: "foil" }, pinky: { color: "#121014", finish: "matte" }, thumb: { color: "#121014", finish: "matte" } }) },
];
export const COLLECTIONS: Collection[] = LIST.map((c) => ({ ...c, image: `/images/collections/${c.id}.webp` }));
