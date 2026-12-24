import { create } from "zustand";
interface Booking { service: string; date: string; time: string; name: string; phone: string; notes: string }
/** `preview` is the image of the customer's 3D design (kept in memory only); `previewUrl` is its shared link once stored. */
interface Preview { preview: Blob | null; previewUrl: string | null }
export interface BookingState extends Booking, Preview { step: number; set: (p: Partial<Booking & Preview & { step: number }>) => void; clear: () => void }
const empty = { service: "custom", date: "", time: "", name: "", phone: "", notes: "", step: 0, preview: null, previewUrl: null };
export const useBookingStore = create<BookingState>((set) => ({ ...empty, set, clear: () => set(empty) }));
