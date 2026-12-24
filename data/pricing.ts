import type { Accessory, Finish } from "./nailOptions";
/** All amounts in INR. DEMONSTRATION PRICES: edit this one file to change every price on the site. */
export const PRICES_ARE_PLACEHOLDERS = true;
export const PRICING = {
  extensions: 999,          // once per set, when any nail is longer than natural
  extraLength: 199,         // once per set, when any nail is Long or Extra long
  gelPolish: 299,           // once per set, when any nail has colour
  finish: { chrome: 399, glitter: 149, pearl: 149, cateye: 249, jelly: 99 } as Partial<Record<Finish, number>>, // once per set, per finish used
  frenchTips: 299,          // once per set
  nailArt: 99,              // per nail, for every design except French
  accessory: { rhinestones: 49, pearls: 49, foil: 49, charms: 79, bow: 79 } as Partial<Record<Accessory, number>>, // per nail
};
export const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;
