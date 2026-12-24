/**
 * Business details. Anything set to null shows a neutral "to be added" line on the site,
 * so nothing invented ever goes live. Fill these in before launch.
 */
export const SALON = {
  name: "Beauty Place", tagline: "Your Nails. Your Canvas.",
  address: null as string | null,
  phone: null as string | null,
  /** digits only with country code, e.g. "919876543210" */
  whatsapp: (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || null) as string | null,
  instagram: null as string | null,
  email: null as string | null,
  /** 24h opening hours by weekday (0 = Sunday); null = closed. PLACEHOLDER until confirmed. */
  hours: { 0: null, 1: [11, 19], 2: [11, 19], 3: [11, 19], 4: [11, 19], 5: [11, 19], 6: [11, 19] } as Record<number, [number, number] | null>,
  hoursConfirmed: false,
  slotMinutes: 60, bookingWindowDays: 21,
};
export const NAV = [{ href: "/", label: "Home" }, { href: "/studio", label: "Nail Studio" }, { href: "/services", label: "Services" }, { href: "/gallery", label: "Gallery" }, { href: "/about", label: "About" }];
/** Real photographs go here (path under /public). While null, the page uses renders of the 3D hand instead. */
export const PHOTOS = { artist: null as string | null, studio: null as string | null, before: null as string | null, after: null as string | null };
