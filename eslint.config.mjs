import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      // React Compiler readiness. Real issues, but many and mostly harmless
      // today: warnings until they're worked through, so CI can block on
      // everything else now.
      "react-hooks/set-state-in-effect": "warn",
      "react-hooks/preserve-manual-memoization": "warn",
      // Being removed file by file; becomes an error when done.
      "@typescript-eslint/no-explicit-any": "error",
    },
  },
  {
    // Playwright fixtures call their callback `use`, which isn't React's.
    files: ["e2e/**"],
    rules: {
      "react-hooks/rules-of-hooks": "off",
      "no-empty-pattern": "off",
    },
  },
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts", "e2e/.results/**", "playwright-report/**"]),
]);
