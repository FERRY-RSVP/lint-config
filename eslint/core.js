// Shared building blocks for every FERRY-RSVP preset, so the presets stay DRY.
import js from "@eslint/js";
import tseslint from "typescript-eslint";
import unusedImports from "eslint-plugin-unused-imports";
import eslintConfigPrettier from "eslint-config-prettier";
import globals from "globals";

export const ignores = [
  "build/**",
  "dist/**",
  "node_modules/**",
  ".worktrees/**",
  "docs/**",
  "local-dev/**",
  "ssl/**",
  "**/*.min.js",
];

// The language-agnostic quality signals shared by every preset: unused code
// as errors, the type-suppression ban, and advisory empty-block detection.
export const qualityRules = {
  "no-unused-vars": "off",
  "@typescript-eslint/no-unused-vars": "off",
  "unused-imports/no-unused-imports": "error",
  "unused-imports/no-unused-vars": [
    "error",
    {
      vars: "all",
      varsIgnorePattern: "^_",
      args: "after-used",
      argsIgnorePattern: "^_",
      // Honor the `_` convention uniformly: an intentionally-unused caught
      // error (`catch (_error)`) is allowed, like unused vars and args.
      caughtErrors: "all",
      caughtErrorsIgnorePattern: "^_",
      // Allow the omit-via-rest idiom: `const { a, ...rest } = obj` doesn't
      // flag `a`, which is extracted only to exclude it from `rest`.
      ignoreRestSiblings: true,
    },
  ],
  "@typescript-eslint/no-explicit-any": "off",
  "@typescript-eslint/ban-ts-comment": [
    "error",
    {
      "ts-nocheck": true,
      "ts-ignore": true,
      "ts-expect-error": "allow-with-description",
    },
  ],
  "no-empty": ["warn", { allowEmptyCatch: true }],
};

// A non-React preset for Node/worker and library code: the shared recommended
// configs + quality rules, node globals, vitest globals in tests, Prettier
// deconfliction last. Returned as a fresh array per call so callers can append
// their own overrides without mutating a shared reference.
export const makeNodePreset = () =>
  tseslint.config(
    { ignores },
    js.configs.recommended,
    ...tseslint.configs.recommended,
    {
      files: ["**/*.{ts,js,mjs,cjs}"],
      plugins: { "unused-imports": unusedImports },
      languageOptions: {
        ecmaVersion: 2022,
        sourceType: "module",
        globals: { ...globals.node },
      },
      rules: { ...qualityRules },
    },
    {
      files: ["**/*.test.{ts,js,mjs,cjs}"],
      languageOptions: { globals: { ...globals.vitest } },
    },
    eslintConfigPrettier,
  );
