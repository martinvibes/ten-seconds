import type { NextConfig } from "next";

// One codebase, two builds:
// - the server build (Vercel): the pages plus the phone line's API routes;
// - the static build (STATIC_SITE=1, for Vercy's free tier): the pages only,
//   calling the server's API at NEXT_PUBLIC_API_BASE.
const staticSite = process.env.STATIC_SITE === "1";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  ...(staticSite && {
    output: "export",
    // API handlers are route.ts files; leaving .ts out keeps them in the server build only.
    pageExtensions: ["tsx"],
    trailingSlash: true,
    images: { unoptimized: true },
  }),
};

export default nextConfig;
