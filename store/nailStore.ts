import { create } from "zustand";
import { FINGERS, nail, type Finger, type HandDesign, type NailDesign, type SkinTone } from "@/data/nailOptions";
import { DEFAULT_DESIGN } from "@/data/nailPresets";

interface Snapshot { design: HandDesign; skin: SkinTone }
interface NailState extends Snapshot {
  selected: Finger | "all"; past: Snapshot[]; future: Snapshot[]; savedAt: number | null;
  /** the gallery collection the design started from (its id), kept so an order can name it; null for a design built from scratch */
  origin: string | null;
  select: (f: Finger | "all") => void; patch: (p: Partial<NailDesign>) => void; setSkin: (s: SkinTone) => void;
  /** one undo step that changes the given fingers; `p` may be worked out per finger */
  patchFingers: (fingers: readonly Finger[], p: Partial<NailDesign> | ((d: NailDesign, f: Finger, i: number) => Partial<NailDesign>), kind?: string) => void;
  /** a copied nail, for pasting onto others (not part of undo) */
  clip: NailDesign | null; copy: (f: Finger) => void;
  applyToAll: () => void; load: (d: HandDesign, skin?: SkinTone, origin?: string | null) => void; undo: () => void; redo: () => void; reset: () => void; save: () => boolean; restore: () => boolean;
}
const KEY = "beauty-place:design";
const snap = (s: Snapshot): Snapshot => ({ design: s.design, skin: s.skin });

export const useNailStore = create<NailState>((set, get) => {
  /** every edit goes through here so undo is never missed; consecutive colour-picker drags collapse into one step */
  let lastKind = "", lastAt = 0;
  const commit = (next: Partial<Snapshot>, kind = "") => set((s) => {
    const merge = kind !== "" && kind === lastKind && Date.now() - lastAt < 700; lastKind = kind; lastAt = Date.now();
    return { ...next, past: merge ? s.past : [...s.past.slice(-49), snap(s)], future: [] };
  });
  return {
    design: DEFAULT_DESIGN, skin: "wheat", selected: "all", past: [], future: [], savedAt: null, origin: null, clip: null,
    patchFingers: (fingers, p, kind = "") => { const { design } = get(); commit({ design: Object.fromEntries(FINGERS.map((f) => { const i = fingers.indexOf(f); return [f, i < 0 ? design[f] : { ...design[f], ...(typeof p === "function" ? p(design[f], f, i) : p) }]; })) as HandDesign }, kind); },
    copy: (f) => set({ clip: { ...get().design[f] } }),
    select: (selected) => set({ selected }),
    patch: (p) => { const { design, selected } = get(); const on = selected === "all" ? FINGERS : [selected];
      commit({ design: Object.fromEntries(FINGERS.map((f) => [f, on.includes(f) ? { ...design[f], ...p } : design[f]])) as HandDesign }, Object.keys(p).join() + selected); },
    setSkin: (skin) => commit({ skin }),
    applyToAll: () => { const { design, selected } = get(); if (selected === "all") return; commit({ design: Object.fromEntries(FINGERS.map((f) => [f, { ...design[selected] }])) as HandDesign }); },
    load: (design, skin, origin = null) => { commit({ design, ...(skin ? { skin } : {}) }); set({ selected: "all", origin }); },
    undo: () => set((s) => (s.past.length ? { ...s.past[s.past.length - 1], past: s.past.slice(0, -1), future: [snap(s), ...s.future] } : s)),
    redo: () => set((s) => (s.future.length ? { ...s.future[0], future: s.future.slice(1), past: [...s.past, snap(s)] } : s)),
    reset: () => { commit({ design: DEFAULT_DESIGN, skin: "wheat" }); set({ selected: "all", origin: null }); },
    save: () => { try { localStorage.setItem(KEY, JSON.stringify({ ...snap(get()), origin: get().origin })); set({ savedAt: Date.now() }); return true; } catch { return false; } },
    restore: () => { try { const s = JSON.parse(localStorage.getItem(KEY) ?? "null"); if (!s?.design?.thumb) return false;
      // designs saved before the art library get its new settings (and their old art names) filled in
      commit({ design: Object.fromEntries(FINGERS.map((f) => [f, nail(s.design[f])])) as HandDesign, skin: s.skin }); set({ origin: typeof s.origin === "string" ? s.origin : null }); return true; } catch { return false; } },
  };
});
