// Run all 2026.11.1 batch6 suites against one bundle.
// Usage: node run-all.mjs [bundle-path]
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const dir = path.dirname(fileURLToPath(import.meta.url));
// v5.4: one list for run-all, check_docs and the docs (tests/suites.json).
const suites = JSON.parse(fs.readFileSync(path.join(dir, "suites.json"), "utf8")).map((entry) => entry.file);
// Resolve before each suite switches its working directory to tests/.
const bundle = process.argv[2] ? path.resolve(process.argv[2]) : path.join(dir, "../patches/2026.11.1/patched.mjs");

let passed = 0;
const failed = [];
const skipped = [];
for (const suite of suites) {
  console.log(`\n========== ${suite} ==========`);
  const result = spawnSync(process.execPath, [path.join(dir, suite), bundle], {
    cwd: dir,
    encoding: "utf8"
  });
  const out = `${result.stdout ?? ""}${result.stderr ?? ""}`;
  process.stdout.write(out);
  if (result.status !== 0) failed.push(suite);
  // A suite that reports SKIP did not verify anything: it must not count as a pass.
  else if (/^SKIP\b/m.test(out)) skipped.push(suite);
  else passed += 1;
}

console.log(`\n${passed}/${suites.length} suites passed, ${failed.length} failed` + (skipped.length > 0 ? `, ${skipped.length} skipped (${skipped.join(", ")})` : ""));
if (failed.length > 0) console.log("failed: " + failed.join(", "));
process.exit(failed.length === 0 ? 0 : 1);
