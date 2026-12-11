import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = dirname(dirname(fileURLToPath(import.meta.url)));

const run = (file) => {
  try {
    const out = execFileSync("npx", ["eslint", file], {
      cwd: repoRoot,
      encoding: "utf8",
    });
    return { code: 0, out };
  } catch (e) {
    return { code: e.status ?? 1, out: `${e.stdout ?? ""}${e.stderr ?? ""}` };
  }
};

test("clean fixture passes the slice preset", () => {
  const r = run("test/fixtures/slice/clean.ts");
  assert.equal(r.code, 0, `expected clean lint, got:\n${r.out}`);
});

test("an unused import is an error", () => {
  const r = run("test/fixtures/slice/unused-import.ts");
  assert.notEqual(r.code, 0, "expected eslint to fail on an unused import");
  assert.match(r.out, /no-unused-imports/);
});

test("a @ts-ignore comment is an error", () => {
  const r = run("test/fixtures/slice/ts-ignore.ts");
  assert.notEqual(r.code, 0, "expected eslint to fail on @ts-ignore");
  assert.match(r.out, /ban-ts-comment/);
});

test("a .mjs file gets node globals (no no-undef on console/process)", () => {
  const r = run("test/fixtures/slice/node-globals.mjs");
  assert.equal(r.code, 0, `expected clean .mjs lint, got:\n${r.out}`);
});

test("rest-sibling omit and underscore caught errors are allowed", () => {
  // `const { a, ...rest } = obj` (a extracted to omit) and `catch (_error)`
  // are intentional-unused idioms the `_`/rest tuning should allow.
  const r = run("test/fixtures/slice/unused-idioms.ts");
  assert.equal(r.code, 0, `expected idioms allowed, got:\n${r.out}`);
});

test("literal quotes/apostrophes in JSX copy are allowed", () => {
  // react/no-unescaped-entities is relaxed to forbid only > and } (which are
  // JSX parse errors anyway); quotes in copy render fine and stay allowed.
  const r = run("test/fixtures/slice/jsx-quotes.tsx");
  assert.equal(r.code, 0, `expected quotes allowed in JSX, got:\n${r.out}`);
});

test("literal text in JSX warns (copy belongs in copy modules)", () => {
  const r = run("test/fixtures/slice/jsx-literal-text.tsx");
  assert.match(r.out, /react\/jsx-no-literals/);
});

test("string literal expressions in JSX warn", () => {
  const r = run("test/fixtures/slice/jsx-literal-expression.tsx");
  assert.match(r.out, /react\/jsx-no-literals/);
});

test("t() keys, attributes and separator punctuation are allowed", () => {
  const r = run("test/fixtures/slice/jsx-copy-keys.tsx");
  assert.equal(r.out.trim(), "", `expected no findings, got:\n${r.out}`);
});

test("stories may render literal text", () => {
  const r = run("test/fixtures/slice/jsx-literal.stories.tsx");
  assert.equal(r.out.trim(), "", `expected no findings, got:\n${r.out}`);
});
