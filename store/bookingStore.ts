import { create } from "zustand";
interface Booking { service: string; date: string; time: string; name: string; phone: string; notes: string }
export interface BookingState extends Booking { step: number; set: (p: Partial<Booking & { step: number }>) => void; clear: () => void }
const empty = { service: "custom", date: "", time: "", name: "", phone: "", notes: "", step: 0 };
export const useBookingStore = create<BookingState>((set) => ({ ...empty, set, clear: () => set(empty) }));
