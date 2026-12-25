import type { Accessory, Finish } from "./nailOptions";
/** All amounts in INR. DEMONSTRATION PRICES: edit this one file to change every price on the site. */
export const PRICES_ARE_PLACEHOLDERS = true;
export const PRICING = {
  extensions: 999,          // once per set, when any nail is longer than natural
  extraLength: 199,         // once per set, when any nail is Long or Extra long
  gelPolish: 299,           // once per set, when any nail has colour
  finish: { chrome: 399, glitter: 149, pearl: 149, cateye: 249, jelly: 99 } as Partial<Record<Finish, number>>, // once per set, per finish used
  frenchTips: 299,          // once per set, for French-tier designs
  nailArt: 99,              // per nail, standard designs from the art library
  /**
   * Art library tiers (each design names its tier in lib/nailArt/catalog.ts).
   * "set" is charged once for the whole set however many nails wear it; "nail" is charged per nail, both hands.
   */
  artTier: {
    french: { per: "set", amount: 299 },       // the same as frenchTips
    frenchLuxe: { per: "set", amount: 449 },   // chrome and glitter French
    standard: { per: "nail", amount: 99 },     // the same as nailArt
    detailed: { per: "nail", amount: 149 },
    premium: { per: "nail", amount: 249 },     // designs with real 3D pieces
  } as const,
  accessory: { rhinestones: 49, pearls: 49, foil: 49, charms: 79, bow: 79 } as Partial<Record<Accessory, number>>, // per nail
};
export const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;
