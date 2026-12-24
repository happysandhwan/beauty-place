export interface Service { id: string; name: string; minutes: number; price: number | null; unit?: string; description: string; image: string }
/** Durations and prices are placeholders for the salon to confirm. A null price reads "On consultation". */
export const SERVICES: Service[] = [
  { id: "extensions", name: "Nail extensions", minutes: 120, price: 999, description: "Length built on your natural nail and filed to the shape you choose: round, oval, squoval, square, coffin, stiletto or almond.", image: "/images/collections/soft-luxury.webp" },
  { id: "gel", name: "Gel polish", minutes: 45, price: 299, description: "Colour cured under a lamp, so it is dry and glossy when you leave the chair.", image: "/images/collections/clean-girl.webp" },
  { id: "acrylic", name: "Acrylic extensions", minutes: 150, price: null, description: "A stronger, sculpted extension for long shapes and heavier decoration.", image: "/images/collections/bold-statement.webp" },
  { id: "art", name: "Nail art", minutes: 30, price: 99, unit: "per nail", description: "Hand-painted florals, marble, lace, French lines and fine metallic detail.", image: "/images/collections/bridal-edit.webp" },
  { id: "bridal", name: "Bridal nails", minutes: 180, price: null, description: "A set designed around your outfit and jewellery, planned ahead of the day.", image: "/images/collections/bridal-edit.webp" },
  { id: "refill", name: "Nail refills", minutes: 75, price: null, description: "Fills the new growth at the cuticle and refreshes the shape of a set you already wear.", image: "/images/collections/french-classics.webp" },
  { id: "removal", name: "Nail removal", minutes: 40, price: null, description: "Extensions or gel soaked and filed away gently, never pulled.", image: "/images/natural.webp" },
  { id: "manicure", name: "Manicure", minutes: 45, price: null, description: "Shape, cuticle care, hand massage and polish.", image: "/images/collections/minimal-everyday.webp" },
  { id: "pedicure", name: "Pedicure", minutes: 60, price: null, description: "Soak, shape, smooth and polish for your feet.", image: "/images/bottle.webp" },
];
