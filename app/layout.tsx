import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { Shell } from "@/components/layout/Shell";
const bodoni = localFont({ src: [{ path: "./fonts/bodoni-moda-latin-opsz-normal.woff2", style: "normal", weight: "400 900" }, { path: "./fonts/bodoni-moda-latin-opsz-italic.woff2", style: "italic", weight: "400 900" }], variable: "--bodoni", display: "swap" });
const manrope = localFont({ src: "./fonts/manrope-latin-wght-normal.woff2", weight: "200 800", variable: "--manrope", display: "swap" });
export const metadata: Metadata = { metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000")), title: { default: "Beauty Place: Your Nails. Your Canvas.", template: "%s | Beauty Place" }, description: "Design your own nails on a realistic 3D hand, see the price as you go, and book your appointment.", openGraph: { images: ["/images/signature.webp"] } };
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#faf7f4" };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en" className={`${bodoni.variable} ${manrope.variable}`}><body><Shell>{children}</Shell></body></html>;
}
