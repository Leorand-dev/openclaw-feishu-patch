// Run all 2026.11.1 batch6 suites against one bundle.
// Usage: node run-all.mjs [bundle-path]
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const dir = path.dirname(fileURLToPath(import.meta.url));
const suites = [
  "test-helpers-1111.mjs",
  "test-aggregation-1111.mjs",
  "test-finalization-1111.mjs",
  "test-streaming-session-1111.mjs",
  "test-idle-hold-1111.mjs",
  "test-v50-1111.mjs",
  "test-outbound-card-1111.mjs",
  "test-notice-bus-1111.mjs"
];
const bundle = process.argv[2] || path.join(dir, "../patches/2026.11.1/patched.mjs");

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
