# @ferryrsvp/lint-config

Shared ESLint + Prettier configuration for FERRY-RSVP repositories. Install it
once per repo and inherit the presets, the formatter, and a pre-commit
auto-fix hook — instead of duplicating plugins and config in every repo.

## What it provides

- **ESLint flat-config presets** (`eslint-config-prettier` already appended, so
  ESLint and Prettier never fight):
  - `slice` — React slices and hosts (default export).
  - `worker` — Cloudflare Workers / Node (no React).
  - `library` — import-map libraries (currently equals `worker`).
- **Prettier config** at `@ferryrsvp/lint-config/prettier`.
- **lint-staged config** at `@ferryrsvp/lint-config/lint-staged` (runs
  `eslint --fix` + `prettier --write` on staged files).
- **A `.prettierignore` template** — `prettierignore` in the package root
  (Prettier can't share an ignore file, so copy it into each repo).
- The ESLint plugins are dependencies of this package, so consuming repos
  don't list the 7 plugins or the long config. Consumers do list the four
  executable tools they run (`eslint`, `prettier`, `lint-staged`,
  `simple-git-hooks`) as their own devDependencies — a package's transitive
  binaries are not reliably on a consumer's PATH.

## Adopt it in a repo

1. Add the dependency (and keep ESLint itself, whose CLI runs in your repo):

   ```jsonc
   // package.json
   "devDependencies": {
     "@ferryrsvp/lint-config": "git+https://github.com/FERRY-RSVP/lint-config.git#v1",
     "eslint": "9.39.5",
     "prettier": "^3.6.2",
     "lint-staged": "^16.2.4",
     "simple-git-hooks": "^2.13.1"
   },
   "prettier": "@ferryrsvp/lint-config/prettier",
   "simple-git-hooks": { "pre-commit": "npx lint-staged" },
   "scripts": {
     "prepare": "simple-git-hooks",
     "lint": "eslint .",
     "format": "prettier --write ."
   }
   ```

2. Add `eslint.config.js`:

   ```js
   import ferry from "@ferryrsvp/lint-config";
   export default ferry.slice; // or ferry.worker / ferry.library
   ```

   And `lint-staged.config.js` (lint-staged needs a config file, not a
   package.json string field):

   ```js
   export { default } from "@ferryrsvp/lint-config/lint-staged";
   ```

   Append repo-specific overrides by spreading:

   ```js
   import ferry from "@ferryrsvp/lint-config";
   export default [
     ...ferry.slice,
     {
       files: ["src/legacy/**"],
       rules: { "unused-imports/no-unused-vars": "off" },
     },
   ];
   ```

3. Copy the ignore template and install the hook:

   ```bash
   cp node_modules/@ferryrsvp/lint-config/prettierignore .prettierignore
   npm install
   npx simple-git-hooks
   ```

## Import-map boundary (slice + library presets)

The front end is composed in the browser from separately deployed ES modules;
React and the other shared dependencies are externalised from each bundle and
resolved at runtime through the import map by their bare `@esm.sh/<name>`
specifier (see the workspace README, "How the application runs"). Importing the
plain npm name (`react` instead of `@esm.sh/react`) bundles a second copy — for
anything React that breaks hooks and context, and for a slice it is the usual
cause of a `cannot resolve @...` build failure.

The `slice` and `library` presets enforce this with `no-restricted-imports`:
every bare specifier the import map owns is an **error** at edit time, with a
message pointing at the `@esm.sh/*` form to use instead. The `worker` preset
does **not** carry it — workers bundle from `node_modules` and the import map
does not apply to them.

The ban list is **derived from `runtime-manifest`**, the single source of truth
for the import map, so the two never drift. It is generated into
`eslint/import-map-ban.generated.js` (committed, so `npm install` / lint / test
need nothing extra). Regenerate it after the manifest's `@esm.sh/*` entries
change — run this in the workspace, where the `runtime-manifest` sibling is
checked out:

```bash
npm run gen:import-ban
```

A test asserts the committed list matches the live manifest; it fails (with a
"run `npm run gen:import-ban`" hint) if the manifest moved and the list wasn't
regenerated. `react/jsx-runtime` and `@ferryrsvp/*` are intentionally **not**
banned — the former is bundler-injected, the latter is already the correct
specifier.

## Copy stays out of components (slice preset)

User-facing text lives in copy/translation modules (`src/copy.js`, read through
`useTranslate(copy)` and rendered as `{t("key")}`), not in JSX. The `slice`
preset enforces this with `react/jsx-no-literals`:

- Flagged: JSX text (`<p>Book now</p>`) and string literals in JSX expressions
  (`{"Book now"}`, ``{`Book now`}``).
- Allowed: `t("key")` calls, attribute strings (`className`, `type`, and
  also `aria-label` / `placeholder` — those still need a manual eye), and
  separator/icon glyphs (`·`, `—`, `→`, `✓`, …; see the list in
  `eslint/slice.js`).
- Off in `*.test.*` and `*.stories.*` files.

It is a **warning** while repos migrate their copy (plain `eslint .` does not
fail on warnings). Once every slice lints clean it becomes an error. For a
genuinely untranslatable string, use an inline
`// eslint-disable-next-line react/jsx-no-literals -- <reason>`.

## Opt-in: cross-file unused-module detection

`import/no-unused-modules` (flag a module whose exports nothing imports) is
**not** in the presets: under ESLint 9 flat config it requires a companion
`.eslintrc.json` holding `ignorePatterns` per repo (eslint-plugin-import
[#3079](https://github.com/import-js/eslint-plugin-import/issues/3079)) and is
documented to report inconsistently between identical runs. If a repo wants it,
add `eslint-plugin-import`, enable the rule as a **warning** (never a gate), and
add an `.eslintrc.json` with the same ignore list as your `.prettierignore`.
Within-file unused code is already enforced as errors by the presets.

> **Why `git+https://` and not `github:`?** The `github:` shorthand resolves to
> `ssh://git@github.com/...`, which only works where an SSH key or a git
> `insteadOf` rewrite is present (e.g. the GitHub Actions build gate). Build
> environments without one — notably Cloudflare Pages — fail with
> `Permission denied (publickey)`. The explicit `git+https://` URL always uses
> https and works everywhere. (This repo is public, so https needs no auth.)

## Versioning

Tagged (`v1`, `v2`, …) like the org's other `github:` dependencies; bump a
repo's `#vN` deliberately. A major tag moves when a change should reach every
repo already pinned to it.
