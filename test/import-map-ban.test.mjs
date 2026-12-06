import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { bannedBareSpecifiers } from "../eslint/import-map-ban.generated.js";
import {
  deriveBannedBareSpecifiers,
  loadManifest,
} from "../scripts/generate-import-map-ban.mjs";

const repoRoot = dirname(dirname(fileURLToPath(import.meta.url)));

// Lint a fixture with a named preset config. Returns exit code + combined
// output (mirrors the helpers in slice.test.mjs / variants.test.mjs).
const lintWith = (configFile, file) => {
  try {
    execFileSync("npx", ["eslint", "--config", configFile, file], {
      cwd: repoRoot,
      encoding: "utf8",
    });
    return { code: 0, out: "" };
  } catch (e) {
    return { code: e.status ?? 1, out: `${e.stdout ?? ""}${e.stderr ?? ""}` };
  }
};

const SLICE = "eslint.config.js"; // repo dogfoods the slice preset
const LIBRARY = "test/configs/library.config.js";
const WORKER = "test/configs/worker.config.js";
const BARE = "test/fixtures/import-map/bare-react.ts";

// --- The generated ban list is shaped and anchored correctly ---------------

test("the generated ban list bans the common React-ecosystem specifiers", () => {
  for (const name of [
    "react",
    "react-dom",
    "react-router-dom",
    "@tanstack/react-query",
    "zustand",
    "zod",
  ]) {
    assert.ok(
      bannedBareSpecifiers.includes(name),
      `expected "${name}" to be banned`,
    );
  }
});

test("it does NOT ban the correct specifiers or bundler-injected subpaths", () => {
  // "@esm.sh/*" is the destination, not a ban; "react/jsx-runtime" is a
  // "react/*" manifest key (not "@esm.sh/*") and must stay legal.
  assert.ok(!bannedBareSpecifiers.includes("@esm.sh/react"));
  assert.ok(!bannedBareSpecifiers.includes("react/jsx-runtime"));
  assert.ok(!bannedBareSpecifiers.includes("react/jsx-dev-runtime"));
  // "@ferryrsvp/*" entries are already the correct specifier.
  assert.ok(!bannedBareSpecifiers.some((n) => n.startsWith("@ferryrsvp/")));
});

// --- Drift: the committed file still matches the live manifest --------------
// Only runs where the manifest is resolvable (the workspace, or a repo that
// installed @ferryrsvp/runtime-manifest). Elsewhere it is skipped, not failed,
// so standalone CI stays green; the anchor tests above still guard the shape.

test("committed ban list matches the current runtime-manifest (no drift)", async (t) => {
  const manifest = await loadManifest();
  if (!manifest) {
    t.skip(
      "runtime-manifest not resolvable here; run `npm run gen:import-ban` in the workspace",
    );
    return;
  }
  const fresh = deriveBannedBareSpecifiers(manifest);
  assert.deepEqual(
    bannedBareSpecifiers,
    fresh,
    "import-map-ban.generated.js is stale — run `npm run gen:import-ban`",
  );
});

// --- Functional: the rule fires in slice + library, not in worker -----------

test("slice preset errors on a bare import-map specifier", () => {
  const r = lintWith(SLICE, BARE);
  assert.notEqual(r.code, 0, "expected a lint error on bare `react`");
  assert.match(r.out, /no-restricted-imports/);
  assert.match(r.out, /@esm\.sh\/react/, "message should point at the fix");
});

test("library preset errors on a bare import-map specifier", () => {
  const r = lintWith(LIBRARY, BARE);
  assert.notEqual(r.code, 0, "expected a lint error on bare `react`");
  assert.match(r.out, /no-restricted-imports/);
});

test("worker preset does NOT ban bare import-map specifiers", () => {
  // Workers bundle from node_modules; the import map does not apply.
  const r = lintWith(WORKER, BARE);
  assert.equal(
    r.code,
    0,
    `expected worker to allow bare react, got:\n${r.out}`,
  );
});

test("slice preset allows the correct @esm.sh specifier", () => {
  const r = lintWith(SLICE, "test/fixtures/import-map/esm-react.ts");
  assert.equal(r.code, 0, `expected @esm.sh/react to be clean, got:\n${r.out}`);
});

test("slice preset allows react/jsx-runtime (not over-banned)", () => {
  const r = lintWith(SLICE, "test/fixtures/import-map/jsx-runtime-allowed.ts");
  assert.equal(r.code, 0, `expected jsx-runtime allowed, got:\n${r.out}`);
});
