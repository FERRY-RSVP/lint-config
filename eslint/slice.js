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
import { ignores, qualityRules, importMapRules } from "./core.js";

export const slice = tseslint.config(
  { ignores },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ["**/*.{ts,tsx,js,jsx,mjs,cjs}"],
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

      // Shared quality signals: unused code as errors + the @ts-comment ban.
      ...qualityRules,

      // Import-map boundary: keep the bare "@esm.sh/*" specifiers; the bare
      // npm name bundles a second copy. Slices and hosts externalise these.
      ...importMapRules,

      // React-specific adjustments on top of the shared rules.
      "react/prop-types": "off",
      "react/display-name": "off",
      // Literal quotes/apostrophes in JSX copy render fine and escaping them
      // hurts readability; only the genuinely ambiguous characters are flagged.
      "react/no-unescaped-entities": ["error", { forbid: [">", "}"] }],
      // User-facing copy lives in copy/translation modules (src/copy.js read
      // through useTranslate), not in components. Flags JSX text and string
      // literals in JSX expressions ({"Book now"}). Attribute strings are left
      // alone: they're mostly non-copy (className, type, variant). Warn while
      // repos migrate; promote to error once they lint clean.
      "react/jsx-no-literals": [
        "warn",
        {
          noStrings: true,
          ignoreProps: true,
          // Separators and icon glyphs only — anything a translator would
          // touch belongs in copy.
          allowedStrings: [
            "·",
            "•",
            "—",
            "–",
            "-",
            "−",
            "/",
            "|",
            ":",
            ",",
            ".",
            "(",
            ")",
            "[",
            "]",
            "%",
            "×",
            "+",
            "*",
            "→",
            "←",
            "‹",
            "›",
            "▾",
            "▴",
            "✓",
            "✕",
          ],
        },
      ],
      // React 19 ref-as-prop pattern produces false positives here.
      "react-hooks/refs": "off",
    },
  },
  {
    files: ["**/*.test.{ts,tsx,js,jsx,mjs,cjs}"],
    languageOptions: {
      globals: {
        ...globals.vitest,
      },
    },
  },
  {
    // Test and Storybook fixtures render throwaway text by design.
    files: [
      "**/*.test.{ts,tsx,js,jsx,mjs,cjs}",
      "**/*.stories.{ts,tsx,js,jsx}",
    ],
    rules: {
      "react/jsx-no-literals": "off",
    },
  },
  // Prettier owns formatting: turn off every ESLint rule that would conflict.
  eslintConfigPrettier,
);
