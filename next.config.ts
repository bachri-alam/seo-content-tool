import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // jsdom and Readability must run as real Node modules, not bundled browser code.
  serverExternalPackages: ["jsdom", "@mozilla/readability"],
  experimental: {
    // Competitor pages can be large; allow generous request bodies for API routes.
    proxyTimeout: 300_000,
  },
};

export default nextConfig;
