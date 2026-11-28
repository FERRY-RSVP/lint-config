import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import ferry, { worker, library } from "../index.js";

const repoRoot = dirname(dirname(fileURLToPath(import.meta.url)));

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

test("worker and library are non-empty flat-config arrays", () => {
  assert.ok(Array.isArray(worker) && worker.length > 0);
  assert.ok(Array.isArray(library) && library.length > 0);
  assert.equal(ferry.worker, worker);
  assert.equal(ferry.library, library);
});

test("worker preset does not register the react plugin", () => {
  // eslint-config-prettier may set some react/* rules to "off", so the real
  // signal that React linting is inactive is that no config registers the
  // react plugin.
  const registersReact = worker.some(
    (c) => c.plugins && Object.keys(c.plugins).includes("react"),
  );
  assert.equal(registersReact, false, "worker must not register react");
});

test("worker preset still errors on an unused import", () => {
  const r = lintWith("test/configs/worker.config.js", "test/fixtures/slice/unused-import.ts");
  assert.notEqual(r.code, 0);
  assert.match(r.out, /no-unused-imports/);
});
