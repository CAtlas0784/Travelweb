import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // cacheComponents (Next 16 experimental defaults) requires Suspense/cache
  // boundaries around every dynamic access; the classic rendering model is
  // the deliberate choice for this project (documented in docs/architecture).
  cacheComponents: false,
  // The compressed data snapshot is read from disk at runtime (fs + zlib),
  // so it must be traced into the serverless bundle on Vercel.
  outputFileTracingIncludes: {
    "/**": ["./src/data/*.json", "./src/data/*.json.gz"],
  },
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
