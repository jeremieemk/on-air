import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Spotify only accepts 127.0.0.1 as a local redirect URI, so the app is opened there in dev
  allowedDevOrigins: ["127.0.0.1"],
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
