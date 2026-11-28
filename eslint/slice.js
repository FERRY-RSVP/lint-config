// Shared ESLint flat-config preset for FERRY-RSVP React slices and hosts.
//
// Ported from web-booking's hand-tuned config, with these deltas:
//   1. unused-imports/no-unused-vars promoted warn -> error (goal signal).
//   2. eslint-config-prettier appended last (Prettier owns formatting).
//   3. web-booking-specific per-file overrides removed — consumers append
//      their own after spreading this array.
//   4. import/no-unused-modules dropped — under ESLint 9 flat config it
//      requires a companion .eslintrc.json per repo (eslint-plugin-import
//      #3079) and is documented-flaky; it is offered as an opt-in in the
//      README instead. Within-file "unused code" is still enforced below.
import js from "@eslint/js";
import tseslint from "typescript-eslint";
import react from "eslint-plugin-react";
import reactHooks from "eslint-plugin-react-hooks";
import unusedImports from "eslint-plugin-unused-imports";
import eslintConfigPrettier from "eslint-config-prettier";
import globals from "globals";

export const slice = tseslint.config(
  {
    ignores: [
      "build/**",
      "node_modules/**",
      ".worktrees/**",
      "docs/**",
      "local-dev/**",
      "ssl/**",
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ["**/*.{ts,tsx,js,jsx}"],
    plugins: {
      react,
      "react-hooks": reactHooks,
      "unused-imports": unusedImports,
    },
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: "module",
      globals: {
        ...globals.browser,
        ...globals.node,
      },
      parserOptions: {
        ecmaFeatures: { jsx: true },
      },
    },
    settings: {
      react: { version: "19.2" },
    },
    rules: {
      ...react.configs.recommended.rules,
      ...react.configs["jsx-runtime"].rules,
      ...reactHooks.configs.recommended.rules,

      // Unused imports/vars: the actionable, low-false-positive signal for
      // dead code within a file. Both are errors so the gate enforces them.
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
        },
      ],

      // Bad-practice guard: keep type-checking suppressions out of the tree.
      "@typescript-eslint/no-explicit-any": "off",
      "@typescript-eslint/ban-ts-comment": [
        "error",
        {
          "ts-nocheck": true,
          "ts-ignore": true,
          "ts-expect-error": "allow-with-description",
        },
      ],
      "react/prop-types": "off",
      "no-empty": ["warn", { allowEmptyCatch: true }],
      "react/display-name": "off",

      // React 19 ref-as-prop pattern produces false positives here.
      "react-hooks/refs": "off",
    },
  },
  {
    files: ["**/*.test.{ts,tsx,js,jsx}"],
    languageOptions: {
      globals: {
        ...globals.vitest,
      },
    },
  },
  // Prettier owns formatting: turn off every ESLint rule that would conflict.
  eslintConfigPrettier,
);
