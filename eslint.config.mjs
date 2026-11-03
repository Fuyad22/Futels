import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Compiled Flutter web build of the farmer app (not our source; megabytes of minified JS).
    "public/futels-agriculture/**",
    // Static design mockups and the brand kit.
    "design/**",
    "marketing/**",
    "brand/**",
  ]),
]);

export default eslintConfig;
