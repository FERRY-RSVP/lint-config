// Generate eslint/import-map-ban.generated.js from the runtime-manifest's
// exactImports — the single source of truth for what the browser import map
// externalises. Regenerate when the manifest's esm.sh entries change:
//
//   npm run gen:import-ban
//
// The manifest is read from the installed @ferryrsvp/runtime-manifest if
// present, else from the workspace sibling checkout
// (../runtime-manifest/build/runtime-manifest/index.mjs). lint-config is
// developed inside the ferry-rsvp-platform workspace, where that sibling
// exists; the generated file is committed so a plain `npm install`, `npm run
// lint` and `npm test` (here and in consumers) need neither the manifest nor
// this script.
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = dirname(here);
const outFile = join(repoRoot, "eslint", "import-map-ban.generated.js");

const ESM_PREFIX = "@esm.sh/";

// Every manifest key shaped "@esm.sh/<x>" means the import map owns "<x>":
// importing the bare "<x>" bundles a second copy instead of resolving it at
// runtime. Keys that are not "@esm.sh/*" are deliberately left alone —
// "react/jsx-runtime" / "react/jsx-dev-runtime" are bundler-injected and legal,
// and "@ferryrsvp/*" keys are already the correct specifier.
export const deriveBannedBareSpecifiers = (manifest) =>
  [
    ...new Set(
      Object.keys(manifest.exactImports)
        .filter((key) => key.startsWith(ESM_PREFIX))
        .map((key) => key.slice(ESM_PREFIX.length)),
    ),
  ].sort();

// Prefer the installed package; fall back to the workspace sibling build.
export const loadManifest = async () => {
  const candidates = [
    "@ferryrsvp/runtime-manifest",
    join(
      repoRoot,
      "..",
      "runtime-manifest",
      "build",
      "runtime-manifest",
      "index.mjs",
    ),
  ];
  for (const spec of candidates) {
    try {
      const mod = await import(spec);
      if (mod?.manifest?.exactImports) return mod.manifest;
    } catch {
      // try the next candidate
    }
  }
  return null;
};

const render = (bare) =>
  `// GENERATED FILE — do not edit by hand.
// Source: @ferryrsvp/runtime-manifest exactImports (the esm.sh entries).
// Regenerate with:  npm run gen:import-ban
//
// Each entry is a bare npm specifier the browser import map owns. Importing it
// by this name bundles a second copy (and, for anything React, breaks hooks and
// context); import "@esm.sh/<name>" instead. See the repo README, "How the
// application runs".
export const bannedBareSpecifiers = [
${bare.map((name) => `  ${JSON.stringify(name)},`).join("\n")}
];
`;

const main = async () => {
  const manifest = await loadManifest();
  if (!manifest) {
    console.error(
      "generate-import-map-ban: could not load @ferryrsvp/runtime-manifest.\n" +
        "Run inside the ferry-rsvp-platform workspace (with a built sibling\n" +
        "../runtime-manifest) or install @ferryrsvp/runtime-manifest first.",
    );
    process.exit(1);
  }
  const bare = deriveBannedBareSpecifiers(manifest);
  writeFileSync(outFile, render(bare));
  console.log(`Wrote ${bare.length} banned specifiers to ${outFile}`);
};

// Run main() only when executed directly, not when imported by the drift test.
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  await main();
}
