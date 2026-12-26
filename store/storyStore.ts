import { create } from "zustand";
import type { Length, Shape } from "@/data/nailOptions";
/**
 * Discrete story state the interface reads. Continuous values live in lib/stage.ts and never touch React.
 * colour is "palette" (each finger its own shade) or one hex; jewel counts the pieces set; mine is true once the hand shows the visitor's design.
 */
interface StoryState { shape: number; length: number; art: number; painted: number; jewel: number; mine: boolean; colour: string; pickShape: Shape; pickLength: Length; ready: boolean; webgl: boolean; shown: boolean; set: (p: Partial<Omit<StoryState, "set">>) => void }
export const useStoryStore = create<StoryState>((set) => ({ shape: 0, length: 0, art: 0, painted: 0, jewel: 0, mine: false, colour: "palette", pickShape: "almond", pickLength: "long", ready: false, webgl: true, shown: false, set }));
