import type { NextConfig } from "next";
const staticExport = process.env.STATIC_EXPORT === "1";
// Files in /public keep their names when they are replaced, so they are cached for a week and then revalidated in the background
// (not "immutable": a swapped photo or model must still reach returning visitors). Hashed /_next/static files are already immutable.
const PUBLIC_ASSET = "public, max-age=604800, stale-while-revalidate=2592000";
const config: NextConfig = {
  reactStrictMode: false,
  images: {
    unoptimized: staticExport,
    // AVIF first (smaller), WebP for browsers without it; optimised variants are kept for 30 days
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 2592000,
  },
  ...(staticExport
    ? { output: "export" as const }
    : {
        async headers() {
          return [
            { source: "/models/:path*", headers: [{ key: "Cache-Control", value: PUBLIC_ASSET }] },
            { source: "/textures/:path*", headers: [{ key: "Cache-Control", value: PUBLIC_ASSET }] },
            { source: "/images/:path*", headers: [{ key: "Cache-Control", value: PUBLIC_ASSET }] },
            // orders, previews and WhatsApp hand-offs carry customer details: never stored by a browser or a CDN
            { source: "/api/:path*", headers: [{ key: "Cache-Control", value: "private, no-store, max-age=0" }] },
          ];
        },
      }),
};
export default config;
