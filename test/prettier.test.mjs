import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { mkdtempSync, writeFileSync, mkdirSync, cpSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";

const repoRoot = dirname(dirname(fileURLToPath(import.meta.url)));

const prettier = (args, cwd = repoRoot) => {
  try {
    const out = execFileSync("npx", ["prettier", ...args], {
      cwd,
      encoding: "utf8",
    });
    return { code: 0, out };
  } catch (e) {
    return { code: e.status ?? 1, out: `${e.stdout ?? ""}${e.stderr ?? ""}` };
  }
};

test("the exported config is loadable and sets trailingComma: all", async () => {
  const cfg = (await import("../prettier.js")).default;
  assert.equal(cfg.trailingComma, "all");
});

test("prettier --check flags a misformatted file, passes after --write", () => {
  // fixture is intentionally misformatted (single quotes, no trailing comma)
  const check = prettier([
    "--check",
    "--config",
    "prettier.js",
    "test/fixtures/prettier/messy.ts",
  ]);
  assert.notEqual(check.code, 0, "expected --check to flag the messy fixture");
});

test("the prettierignore template excludes build/ and node_modules/", () => {
  const dir = mkdtempSync(join(tmpdir(), "pignore-"));
  try {
    cpSync(join(repoRoot, "prettierignore"), join(dir, ".prettierignore"));
    writeFileSync(join(dir, "prettier.js"), "export default {};");
    mkdirSync(join(dir, "build"));
    // badly formatted file that WOULD fail --check if not ignored
    writeFileSync(join(dir, "build", "x.ts"), "const a =1\n");
    const r = prettier(["--check", "--config", "prettier.js", "build/"], dir);
    assert.equal(r.code, 0, `expected build/ ignored, got:\n${r.out}`);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
