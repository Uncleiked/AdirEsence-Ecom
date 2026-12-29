import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // The catalogue maintenance scripts and the root Sanity probe run in Node as CommonJS.
  {
    files: ["scripts/*.cjs", "test.js"],
    languageOptions: { sourceType: "commonjs" },
    rules: { "@typescript-eslint/no-require-imports": "off" },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    // Local tool installs and exported media or reports are not app sources.
    "tmp/**",
    "output/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
