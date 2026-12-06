// Shared building blocks for every FERRY-RSVP preset, so the presets stay DRY.
import js from "@eslint/js";
import tseslint from "typescript-eslint";
import unusedImports from "eslint-plugin-unused-imports";
import eslintConfigPrettier from "eslint-config-prettier";
import globals from "globals";
import { bannedBareSpecifiers } from "./import-map-ban.generated.js";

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

// Import-map boundary, derived from runtime-manifest (eslint/import-map-ban.
// generated.js). Shared by import-map-resident code only: slices, hosts and
// import-map-libraries — i.e. the `slice` and `library` presets. NOT the
// `worker` preset: workers use ordinary node_modules and the import map does
// not apply to them. The front end is composed in the browser from separately
// deployed ES modules; React and the other shared deps are externalised from
// each bundle and resolved at runtime through the import map, by their bare
// "@esm.sh/<name>" specifier. Importing the plain "<name>" from node_modules
// bundles a second copy — for anything React that breaks hooks and context,
// and for a slice it is the usual cause of a "cannot resolve @..." build
// failure. This turns that late build failure into an edit-time error that
// points at the right specifier.
export const importMapRules = {
  "no-restricted-imports": [
    "error",
    {
      paths: bannedBareSpecifiers.map((name) => ({
        name,
        message:
          `Import "@esm.sh/${name}" instead of the bare "${name}". ` +
          `This dependency is resolved at runtime through the import map and ` +
          `externalised from the bundle; the bare name bundles a second copy ` +
          `(for React, that breaks hooks and context). ` +
          `See the README, "How the application runs".`,
      })),
    },
  ],
};

// A non-React preset for Node/worker and library code: the shared recommended
// configs + quality rules, node globals, vitest globals in tests, Prettier
// deconfliction last. Returned as a fresh array per call so callers can append
// their own overrides without mutating a shared reference.
//
// `importMap: true` adds the import-map boundary (`importMapRules`): pass it
// for the `library` preset (import-map-libraries externalise their deps like a
// slice), leave it off for the `worker` preset (workers bundle from
// node_modules; the import map does not apply).
export const makeNodePreset = ({ importMap = false } = {}) =>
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
      rules: { ...qualityRules, ...(importMap ? importMapRules : {}) },
    },
    {
      files: ["**/*.test.{ts,js,mjs,cjs}"],
      languageOptions: { globals: { ...globals.vitest } },
    },
    eslintConfigPrettier,
  );
