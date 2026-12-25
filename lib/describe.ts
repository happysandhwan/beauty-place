import { ACCESSORY_LABEL, FINGERS, FINGER_LABEL, FINISH_LABEL, LENGTH_LABEL, SHAPE_LABEL, colourName, type HandDesign, type NailDesign } from "@/data/nailOptions";
import { artOf } from "@/lib/nailArt/catalog";
export const artName = (id: string) => artOf(id)?.name ?? "Nail art";
export const describeNail = (n: NailDesign) => [n.finish === "natural" ? "Bare nail" : `${colourName(n.color)}, ${FINISH_LABEL[n.finish].toLowerCase()}`, n.art !== "none" && (/\bart$/i.test(artName(n.art)) ? artName(n.art).toLowerCase() : `${artName(n.art).toLowerCase()} art`), n.accessory !== "none" && ACCESSORY_LABEL[n.accessory].toLowerCase()].filter(Boolean).join(", ");
export const describeForm = (n: NailDesign) => `${SHAPE_LABEL[n.shape]}, ${LENGTH_LABEL[n.length].toLowerCase()}`;
export const describeHand = (d: HandDesign) => FINGERS.map((f) => `${FINGER_LABEL[f]}: ${describeForm(d[f])}; ${describeNail(d[f])}`).join("\n");
