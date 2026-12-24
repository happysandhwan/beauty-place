import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { Shell } from "@/components/layout/Shell";
const manrope = localFont({ src: "./fonts/manrope-latin-wght-normal.woff2", weight: "200 800", variable: "--manrope", display: "swap" });
const instrument = localFont({ src: [{ path: "./fonts/instrument-serif-latin-400-normal.woff2", style: "normal", weight: "400" }, { path: "./fonts/instrument-serif-latin-400-italic.woff2", style: "italic", weight: "400" }], variable: "--instrument", display: "swap" });
export const metadata: Metadata = { metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000")), title: { default: "Beauty Place: Your Nails. Your Canvas.", template: "%s | Beauty Place" }, description: "Design your own nails on a realistic 3D hand, see the price as you go, and book your appointment.", openGraph: { images: ["/images/looks/cherry-chrome-waves-on-blush.webp"] } };
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#faf7f2" };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  // Runs before first paint: the page loader shows once per session, and never without JavaScript.
  const boot = `try{if(!sessionStorage.getItem("bp-loaded"))document.documentElement.dataset.loading="1"}catch(e){}`;
  return <html lang="en" className={`${manrope.variable} ${instrument.variable}`} suppressHydrationWarning><head><script dangerouslySetInnerHTML={{ __html: boot }} /></head><body><Shell>{children}</Shell></body></html>;
}
