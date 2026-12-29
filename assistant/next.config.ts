import type { NextConfig } from "next";

// Two builds from one codebase:
//   npm run build        → the full Next.js server (localhost, Vercel)
//   npm run build:pages  → plain files in out/ for GitHub Pages (no server)
// Files named *.server.ts(x) exist only in the first, *.static.ts(x) only in
// the second. See docs/deployment.md, section 4.
const staticSite = process.env.NEXT_PUBLIC_STATIC_SITE === "1";
const variant = staticSite ? "static" : "server";

const nextConfig: NextConfig = {
  pageExtensions: [`${variant}.tsx`, `${variant}.ts`, "tsx", "ts"],
  ...(staticSite && {
    output: "export",
    trailingSlash: true, // folders with index.html: works on any static host
    basePath: process.env.NEXT_PUBLIC_BASE_PATH || undefined,
  }),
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
