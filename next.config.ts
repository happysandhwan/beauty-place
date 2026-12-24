import type { NextConfig } from "next";
const config: NextConfig = { reactStrictMode: false, images: { unoptimized: process.env.STATIC_EXPORT === "1" }, ...(process.env.STATIC_EXPORT === "1" ? { output: "export" as const } : {}) };
export default config;
