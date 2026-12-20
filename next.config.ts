import type { NextConfig } from "next";

// The website host (Vercy) sets NEXT_PUBLIC_API_BASE to the phone line's server
// (Railway). There, every /api call is passed on to that server, so an old
// callback URL pointing at the website still reaches the phone line.
const apiBase = process.env.NEXT_PUBLIC_API_BASE?.replace(/\/$/, "");

const nextConfig: NextConfig = {
  poweredByHeader: false,
  ...(apiBase && {
    async rewrites() {
      return { beforeFiles: [{ source: "/api/:path*", destination: `${apiBase}/api/:path*` }], afterFiles: [], fallback: [] };
    },
  }),
};

export default nextConfig;
