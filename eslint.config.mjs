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
  // Sanity TypeGen augments the client module with a generated interface.
  {
    files: ["sanity.types.ts"],
    rules: {
      "@typescript-eslint/no-empty-object-type": [
        "error",
        { allowInterfaces: "with-single-extends" },
      ],
    },
  },
  // Playwright's run-code accepts a bare function expression as the file.
  {
    files: ["tests/browser/*.js"],
    rules: { "@typescript-eslint/no-unused-expressions": "off" },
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
