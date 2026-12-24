import type { Metadata } from "next"; import { BookingFlow } from "@/components/booking/BookingFlow";
import { whatsappNumber } from "@/lib/server/whatsappConfig";
export const metadata: Metadata = { title: "Book an appointment" };
/** Read per request, so setting WHATSAPP_NUMBER on the host takes effect without a rebuild. Only a yes/no reaches the browser. */
export const dynamic = "force-dynamic";
export default function Page() { return <BookingFlow whatsappReady={whatsappNumber() !== null} />; }
