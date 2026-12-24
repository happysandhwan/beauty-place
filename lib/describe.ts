import { ACCESSORY_LABEL, ART_LABEL, FINGERS, FINGER_LABEL, FINISH_LABEL, LENGTH_LABEL, SHAPE_LABEL, colourName, type HandDesign, type NailDesign } from "@/data/nailOptions";
export const describeNail = (n: NailDesign) => [n.finish === "natural" ? "Bare nail" : `${colourName(n.color)}, ${FINISH_LABEL[n.finish].toLowerCase()}`, n.art !== "none" && ART_LABEL[n.art].toLowerCase(), n.accessory !== "none" && ACCESSORY_LABEL[n.accessory].toLowerCase()].filter(Boolean).join(", ");
export const describeForm = (n: NailDesign) => `${SHAPE_LABEL[n.shape]}, ${LENGTH_LABEL[n.length].toLowerCase()}`;
export const describeHand = (d: HandDesign) => FINGERS.map((f) => `${FINGER_LABEL[f]}: ${describeForm(d[f])}; ${describeNail(d[f])}`).join("\n");
