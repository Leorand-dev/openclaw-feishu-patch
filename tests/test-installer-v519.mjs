// Standalone CI test: node tests/test-installer-v519.mjs <absolute installed patched monitor>
// The supplied install and its backups are read-only inputs. Never execute a bundle.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { makeCounter } from "./_harness.mjs";

const { ok, finish } = makeCounter();
const installer = fileURLToPath(new URL("../install.sh", import.meta.url));
const manifest = JSON.parse(fs.readFileSync(new URL("../patches/MANIFEST.json", import.meta.url), "utf8"));
const input = process.argv[2];
if (!input || !path.isAbsolute(input)) throw new Error("Expected an absolute path to the installed patched monitor");
const source = path.dirname(input);
const sha = file => createHash("sha256").update(fs.readFileSync(file)).digest("hex");
const current = sha(input);
// Aliases ship identical bundles. Do not require a unique version string.
const rows = manifest.versions.filter(row => row.patched_sha256 === current);
if (!rows.length) throw new Error(`No current patched monitor in MANIFEST matches ${current}`);
const { channel } = rows[0];
const label = rows.map(row => row.version).join(" / ");

function backups(dir, kind) {
  return fs.readdirSync(dir, { withFileTypes: true })
    .filter(f => f.isFile() && f.name.startsWith(`.${kind}.backup-`) && f.name.endsWith(".mjs"))
    .map(f => path.join(dir, f.name));
}

function bundle(kind, file, row) {
  const original = backups(source, kind).find(f => sha(f) === row.original_sha256);
  if (!original) throw new Error(`Missing ${kind} backup matching ${row.original_sha256}`);
  if (sha(file) !== row.patched_sha256) throw new Error(`Expected current patched ${kind} for ${label}`);
  return { kind, name: path.basename(file), original, patched: file, row };
}

const monitor = bundle("monitor", input, rows[0]);
const bundles = [monitor];
if (channel) {
  const imports = fs.readFileSync(input, "utf8").matchAll(/^\s*import\b.*\bfrom\s+["']\.\/(channel-[\w-]+\.mjs)["'];/gm);
  const names = new Set(Array.from(imports, m => m[1]));
  if (names.size !== 1) throw new Error("Expected one local static channel import");
  bundles.push(bundle("channel", path.join(source, [...names][0]), channel));
}

// Use Git Bash on Windows. Convert drive letters before passing paths in argv/env.
function shellPath(file) {
  return process.platform === "win32"
    ? file.replaceAll("\\", "/").replace(/^([A-Za-z]):\//, (_, drive) => `/${drive.toLowerCase()}/`)
    : file;
}

const root = fs.mkdtempSync(path.join(os.tmpdir(), "installer-v519-"));
const bin = path.join(root, "bin");
const guard = path.join(root, "guard.sh");
const calls = path.join(root, "service.log");
const decoy = "channel-000-decoy.mjs";

function setup() {
  fs.mkdirSync(bin);
  fs.writeFileSync(calls, "");
  const blocked = ["systemctl", "launchctl", "service", "openclaw", "curl", "wget"];
  for (const cmd of blocked) {
    fs.writeFileSync(path.join(bin, cmd), '#!/bin/sh\necho "$0" >> "$CALL_LOG"\nexit 99\n', { mode: 0o755 });
  }
  // Git Bash may prepend its own directories to PATH. Install and verify the
  // guards inside bash, before any installer command can run.
  fs.writeFileSync(guard, `
export PATH="$STUB_BIN:$PATH"
for cmd in ${blocked.join(" ")}; do
  [[ $(command -v "$cmd") == "$STUB_BIN/$cmd" ]] || exit 98
done
if [[ -n "$FAULT" ]]; then
  mv() {
    local src="$1" dest="$2"
    if [[ "$1" == -f ]]; then src="$2"; dest="$3"; fi
    # Both rollback sources are .rollback.*; distinguish them by destination.
    if [[ "$dest" == "$TEST_CHANNEL" && ( "$src" == "$FIXTURE"/.channel.patch.* || "$src" == "$FIXTURE"/.rollback.* ) ]]; then
      echo injected-channel >&2
      return 1
    fi
    if [[ "$dest" == "$TEST_MONITOR" && "$src" == "$FIXTURE"/.recover.* ]]; then
      echo attempted-recovery >&2
      if [[ "$FAULT" == incomplete ]]; then return 1; fi
    fi
    command mv "$@"
  }
fi
`);
}

function fixture(name, state = "original") {
  const dir = path.join(root, name);
  fs.mkdirSync(dir);
  for (const b of bundles) {
    fs.copyFileSync(b[state], path.join(dir, b.name));
    if (state === "patched") fs.copyFileSync(b.original, path.join(dir, `.${b.kind}.backup-seed.mjs`));
  }
  if (channel) fs.copyFileSync(bundles[1].patched, path.join(dir, decoy));
  return dir;
}

function run(dir, rollback, code, fault = "") {
  const target = shellPath(path.join(dir, monitor.name));
  const args = [shellPath(installer), ...(rollback ? ["--rollback"] : []), target];
  const result = spawnSync("bash", args, {
    cwd: dir, encoding: "utf8", timeout: 120_000,
    env: {
      PATH: process.env.PATH, SystemRoot: process.env.SystemRoot, KEEP_BACKUPS: "1",
      BASH_ENV: shellPath(guard), STUB_BIN: shellPath(bin), CALL_LOG: shellPath(calls),
      FIXTURE: shellPath(dir), FAULT: fault, TEST_MONITOR: target,
      TEST_CHANNEL: channel ? shellPath(path.join(dir, bundles[1].name)) : "",
    },
  });
  if (result.error) throw result.error;
  const output = result.stdout + result.stderr;
  const action = `${path.basename(dir)} ${rollback ? "rollback" : "install"}`;
  ok(`${action}: exit ${code}`, result.status === code, `got ${result.status}\n${output}`);
  if (channel) ok(`${action}: patched decoy untouched`, sha(path.join(dir, decoy)) === channel.patched_sha256);
  return output;
}

function rotation() {
  const dir = fixture("rotation");
  for (let cycle = 1; cycle <= 2; cycle++) {
    for (const rollback of [false, true]) {
      const output = run(dir, rollback, 0);
      for (const b of bundles) {
        const step = `cycle ${cycle} ${rollback ? "rollback" : "install"} ${b.kind}`;
        const expected = rollback ? b.row.original_sha256 : b.row.patched_sha256;
        ok(`${step}: exact live hash`, sha(path.join(dir, b.name)) === expected, output);
        const pristine = backups(dir, b.kind).filter(f => sha(f) === b.row.original_sha256);
        ok(`${step}: KEEP_BACKUPS=1 retains exactly one pristine copy`, pristine.length === 1, output);
      }
    }
  }
}

function failCommit(rollback, fault) {
  const name = `${rollback ? "rollback" : "install"}-${fault}`;
  const dir = fixture(name, rollback ? "patched" : "original");
  const output = run(dir, rollback, rollback ? 6 : 4, fault);
  ok(`${name}: channel move failed after monitor replacement`, /injected-channel[\s\S]*attempted-recovery/.test(output), output);
  ok(`${name}: recovery=${fault}`, output.includes(`recovery=${fault}`), output);
  for (const b of bundles) {
    const file = path.join(dir, b.name);
    const before = rollback ? b.row.patched_sha256 : b.row.original_sha256;
    const after = rollback ? b.row.original_sha256 : b.row.patched_sha256;
    const actual = sha(file);
    ok(`${name}: ${b.kind} live bytes`, actual === (fault === "incomplete" && b === monitor ? after : before));
    const report = `recovery ${b.kind} target=${shellPath(file)} sha256=${actual} expected_sha256=${before}`;
    const reported = backups(dir, b.kind).some(f => sha(f) === before &&
      output.includes(`${report} backup=${shellPath(f)} backup_sha256=${before}`));
    ok(`${name}: ${b.kind} reports actual, expected and retained backup hashes`, reported, output);
  }
}

function unknownChannel(rollback) {
  const dir = fixture(rollback ? "unknown-rollback" : "unknown-install", rollback ? "patched" : "original");
  const file = path.join(dir, bundles[1].name);
  fs.appendFileSync(file, "\n// unknown build\n");
  const snapshot = () => fs.readdirSync(dir).sort().map(f => `${f}:${sha(path.join(dir, f))}`).join("\n");
  const before = snapshot();
  const output = run(dir, rollback, rollback ? 6 : 4);
  ok(`${path.basename(dir)}: refuses unknown imported channel before any writes`,
    snapshot() === before && output.includes(sha(file)), output);
}

try {
  setup();
  rotation();
  if (channel) {
    for (const rollback of [false, true]) {
      unknownChannel(rollback);
      failCommit(rollback, "restored");
      failCommit(rollback, "incomplete");
    }
  } else {
    console.log(`SKIP  ${label}: no channel patch; import selection, channel refusal and two-file compensation`);
  }
  ok("zero service-manager and health-probe calls", fs.statSync(calls).size === 0, fs.readFileSync(calls, "utf8"));
} finally {
  fs.rmSync(root, { recursive: true, force: true });
}
finish(`installer ${label}`);
