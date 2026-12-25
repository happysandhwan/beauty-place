import { create } from "zustand";
/** Favourite and recently used art designs, kept on this device only. */
const KEY = "beauty-place:art";
interface ArtState { fav: string[]; recent: string[]; toggleFav: (id: string) => void; used: (id: string) => void; load: () => void }
const save = (s: Pick<ArtState, "fav" | "recent">) => { try { localStorage.setItem(KEY, JSON.stringify({ fav: s.fav, recent: s.recent })); } catch { /* private mode: favourites last for this visit */ } };
export const useArtStore = create<ArtState>((set, get) => ({
  fav: [], recent: [],
  toggleFav: (id) => { const fav = get().fav.includes(id) ? get().fav.filter((x) => x !== id) : [id, ...get().fav]; set({ fav }); save({ ...get(), fav }); },
  used: (id) => { if (id === "none") return; const recent = [id, ...get().recent.filter((x) => x !== id)].slice(0, 24); set({ recent }); save({ ...get(), recent }); },
  load: () => { try { const s = JSON.parse(localStorage.getItem(KEY) ?? "null"); if (s) set({ fav: Array.isArray(s.fav) ? s.fav.filter((x: unknown) => typeof x === "string") : [], recent: Array.isArray(s.recent) ? s.recent.filter((x: unknown) => typeof x === "string") : [] }); } catch { /* ignore */ } },
}));
