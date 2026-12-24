import type { Metadata } from "next"; import { BookingFlow } from "@/components/booking/BookingFlow";
export const metadata: Metadata = { title: "Book an appointment" };
export default function Page() { return <BookingFlow />; }
