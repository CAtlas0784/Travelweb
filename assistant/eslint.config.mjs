import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // Place images come from open-data providers with arbitrary, evolving
    // hosts; next/image remote patterns cannot be enumerated for them, so
    // plain <img> with lazy loading is the deliberate choice (attribution
    // and sizing are handled per record).
    files: ["src/components/places/*.tsx", "src/app/(site)/places/**/*.tsx"],
    rules: {
      "@next/next/no-img-element": "off",
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
