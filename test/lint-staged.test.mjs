import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { writeFileSync, readFileSync, mkdirSync, rmSync } from "node:fs";

const repoRoot = dirname(dirname(fileURLToPath(import.meta.url)));

test("lint-staged config runs eslint --fix on JS/TS and prettier --write", async () => {
  const cfg = (await import("../lint-staged.js")).default;
  const entries = Object.entries(cfg);
  const commandsFor = (glob) =>
    entries
      .filter(([pattern]) => pattern.includes(glob))
      .flatMap(([, v]) => (Array.isArray(v) ? v : [v]))
      .join(" ");

  assert.match(commandsFor("ts"), /eslint --fix/);
  const allCommands = entries
    .flatMap(([, v]) => (Array.isArray(v) ? v : [v]))
    .join(" ");
  assert.match(allCommands, /prettier --write/);
});

test("the eslint --fix command actually removes an unused import", () => {
  const dir = join(repoRoot, "test", "fixtures", "_fixtmp");
  const file = join(dir, "dirty.ts");
  mkdirSync(dir, { recursive: true });
  writeFileSync(file, 'import { useMemo } from "react";\nexport const n = (): number => 1;\n');
  try {
    // Mirrors the hook's JS command: eslint --fix on the (staged) file.
    try {
      execFileSync("npx", ["eslint", "--fix", "test/fixtures/_fixtmp/dirty.ts"], {
        cwd: repoRoot,
        encoding: "utf8",
      });
    } catch {
      // eslint may exit non-zero if an unfixable issue remains; the fix still
      // applies. We assert on the file contents, not the exit code.
    }
    const after = readFileSync(file, "utf8");
    assert.doesNotMatch(after, /useMemo/, "unused import should be removed by --fix");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
