/** Everything a customer can choose. Pure data: no three.js, no React. */
export const FINGERS = ["thumb", "index", "middle", "ring", "pinky"] as const;
export type Finger = (typeof FINGERS)[number];
export const FINGER_LABEL: Record<Finger, string> = { thumb: "Thumb", index: "Index", middle: "Middle", ring: "Ring", pinky: "Pinky" };

/** ordered so that neighbours morph naturally into each other */
export const SHAPES = ["round", "oval", "squoval", "square", "coffin", "stiletto", "almond"] as const;
export type Shape = (typeof SHAPES)[number];
export const SHAPE_LABEL: Record<Shape, string> = { round: "Round", oval: "Oval", squoval: "Squoval", square: "Square", coffin: "Coffin", stiletto: "Stiletto", almond: "Almond" };

export const LENGTHS = ["natural", "short", "medium", "long", "xl"] as const;
export type Length = (typeof LENGTHS)[number];
export const LENGTH_LABEL: Record<Length, string> = { natural: "Natural", short: "Short", medium: "Medium", long: "Long", xl: "Extra long" };
/** free edge past the fingertip, in centimetres */
export const LENGTH_CM: Record<Length, number> = { natural: 0.08, short: 0.3, medium: 0.7, long: 1.2, xl: 1.8 };

export const FINISHES = ["natural", "glossy", "matte", "chrome", "glitter", "pearl", "cateye", "jelly"] as const;
export type Finish = (typeof FINISHES)[number];
export const FINISH_LABEL: Record<Finish, string> = { natural: "Bare nail", glossy: "Glossy", matte: "Matte", chrome: "Chrome", glitter: "Glitter", pearl: "Pearl", cateye: "Cat eye", jelly: "Jelly" };

/** Nail art is a design id from the catalog in lib/nailArt/catalog.ts ("none" for no art). */
export type Art = string;
/** The seven styles the site started with, kept as aliases so saved designs, collections and the story keep working. */
export const LEGACY_ART: Record<string, string> = { french: "french-classic", ombre: "trend-ombre", floral: "floral-rose-garden", marble: "marble-white", abstract: "abstract-retro-waves", bridal: "bridal-ivory-lace", minimal: "minimal-fine-lines" };
export const ART_PLACES = ["center", "tip", "base", "side"] as const;
export type ArtPlace = (typeof ART_PLACES)[number];
/** Per-nail art settings. Every design shows only the controls it uses (see `controls` in the catalog). */
/** artColor3 is a third paint (a line, glitter or metal colour, named per design); artLine is line thickness, artDepth French tip depth, artFade gradient intensity */
export interface ArtSettings { artColor2: string; artColor3: string; artSize: number; artRotate: number; artPlace: ArtPlace; artDensity: number; glitter: number; metal: number; decoSize: number; artLine: number; artDepth: number; artFade: number }
export const ART_DEFAULTS: ArtSettings = { artColor2: "#C9A063", artColor3: "#FFFFFF", artSize: 1, artRotate: 0, artPlace: "center", artDensity: 0.6, glitter: 0.7, metal: 0.85, decoSize: 1, artLine: 1, artDepth: 1, artFade: 0.7 };
/** allowed ranges, shared by the sliders and the server's validation */
export const ART_RANGE = { artSize: [0.6, 1.6], artRotate: [-180, 180], artDensity: [0.15, 1], glitter: [0, 1], metal: [0, 1], decoSize: [0.6, 1.5], artLine: [0.5, 2], artDepth: [0.5, 1.6], artFade: [0, 1] } as const;

export const ACCESSORIES = ["none", "rhinestones", "pearls", "foil", "charms", "bow"] as const;
export type Accessory = (typeof ACCESSORIES)[number];
export const ACCESSORY_LABEL: Record<Accessory, string> = { none: "None", rhinestones: "Rhinestones", pearls: "Pearls", foil: "Gold foil", charms: "Metal charms", bow: "Bow" };

export interface NailDesign extends ArtSettings { shape: Shape; length: Length; color: string; finish: Finish; art: Art; artColor: string; accessory: Accessory }
export type HandDesign = Record<Finger, NailDesign>;

export const COLOURS = [
  { name: "Milky White", hex: "#F3EBE6" }, { name: "Ballet Pink", hex: "#EBC3C1" }, { name: "Cherry Red", hex: "#A80F1F" },
  { name: "Burgundy", hex: "#541026" }, { name: "Nude Beige", hex: "#D3A78F" }, { name: "Chocolate Brown", hex: "#4A2A20" },
  { name: "Lavender", hex: "#B9A7D3" }, { name: "Midnight Black", hex: "#121014" }, { name: "Rose Gold", hex: "#C98D7E" },
] as const;
export const PALETTES: { name: string; colours: { name: string; hex: string }[] }[] = [
  { name: "Signature", colours: [...COLOURS] },
  { name: "Festive", colours: [
    { name: "Sindoor", hex: "#C1241C" }, { name: "Marigold", hex: "#DE8A17" }, { name: "Rani Pink", hex: "#C2185B" },
    { name: "Peacock", hex: "#0E5A66" }, { name: "Emerald", hex: "#0F5A3C" }, { name: "Antique Gold", hex: "#B58B4A" },
    { name: "Wine Red", hex: "#5E0B1E" }, { name: "Champagne Nude", hex: "#E2C2A6" } ] },
  { name: "Quiet", colours: [
    { name: "Oat", hex: "#DCC9B6" }, { name: "Rosewood", hex: "#9A5B58" }, { name: "Dusk Mauve", hex: "#9C7F8C" },
    { name: "Sage", hex: "#A3AE98" }, { name: "Mist Blue", hex: "#A9BBC9" }, { name: "Espresso", hex: "#2F201C" } ] },
];
export const colourName = (hex: string) => PALETTES.flatMap((p) => p.colours).find((c) => c.hex.toLowerCase() === hex.toLowerCase())?.name ?? hex.toUpperCase();

export const SKIN_TONES = [
  { id: "porcelain", name: "Porcelain", base: "#DDBBA9", flush: "#CC8A7D", bed: "#F0C6BD" },
  { id: "wheat", name: "Wheat", base: "#C2957C", flush: "#AE6B5B", bed: "#E8B8AA" },
  { id: "honey", name: "Honey", base: "#AE8064", flush: "#95594A", bed: "#DEAA9B" },
  { id: "caramel", name: "Caramel", base: "#8E6048", flush: "#784238", bed: "#CF9A8A" },
  { id: "cocoa", name: "Cocoa", base: "#6E4330", flush: "#593027", bed: "#B98676" },
  { id: "espresso", name: "Espresso", base: "#462B21", flush: "#3B2019", bed: "#A27466" },
] as const;
export type SkinTone = (typeof SKIN_TONES)[number]["id"];

export const nail = (d: Partial<NailDesign> = {}): NailDesign => ({ shape: "almond", length: "medium", color: "#EBC3C1", finish: "glossy", artColor: "#FFFFFF", accessory: "none", ...ART_DEFAULTS, ...d, art: LEGACY_ART[d.art ?? ""] ?? d.art ?? "none" });
export const hand = (base: Partial<NailDesign>, over: Partial<Record<Finger, Partial<NailDesign>>> = {}): HandDesign =>
  Object.fromEntries(FINGERS.map((f) => [f, nail({ ...base, ...over[f] })])) as HandDesign;
