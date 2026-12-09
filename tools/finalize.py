# -*- coding: utf-8 -*-
"""Regenerate per-build patches from each build's patched.mjs.

Keeps the reviewed bundle pairs as the source of truth:

* buildings with local ``original.mjs``/``patched.mjs`` get their patch
  regenerated from that pair (2026.10.5, 2026.10.8, ...);
* builds that share the exact same bundle bytes simply reuse the reviewed
  patch (2026.10.6 and 2026.10.7 mirror 2026.10.5).

Then syncs MANIFEST.json, install.sh's VERSIONS block and
patches/SHA256SUMS so the installer, CI and docs stay consistent.
"""
import difflib
import hashlib
import json
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parents[1]
PATCHES = ROOT / "patches"
MANIFEST_PATH = PATCHES / "MANIFEST.json"
UPGRADES_PATH = PATCHES / "UPGRADES.json"

# version -> version whose reviewed bundle/patch bytes it reuses
# 2026.11.3 ships a byte-identical monitor.account bundle to 2026.11.2 (same
# pristine/patched SHAs), so that build carries the reviewed 11.2 patch as-is.
MIRRORED = {
    "2026.11.3": "2026.11.2",
}


def sha_bytes(data):
    return hashlib.sha256(data).hexdigest()


def version_key(version):
    """Semver-ish ordering: 2026.11.10 must sort after 2026.11.9."""
    return tuple(int(part) for part in version.split("."))


def regen_channel(version, directory):
    orig_path = directory / "channel.original.mjs"
    patched_path = directory / "channel.patched.mjs"
    if not orig_path.is_file() and not patched_path.is_file():
        return None
    if not (orig_path.is_file() and patched_path.is_file()):
        raise SystemExit(f"{version}: channel bundle pair is incomplete")
    # read_bytes().decode() on purpose: read_text() normalises newlines,
    # which would make the CRLF guard below dead code.
    orig_text = orig_path.read_bytes().decode("utf-8")
    patched_text = patched_path.read_bytes().decode("utf-8")
    assert "\r\n" not in orig_text and "\r\n" not in patched_text, f"{version}: CRLF channel bundle"
    diff = difflib.unified_diff(
        orig_text.splitlines(), patched_text.splitlines(),
        fromfile="original.mjs", tofile="patched.mjs", lineterm="",
    )
    patch_text = "\n".join(diff) + "\n"
    (directory / "channel.patch").write_text(patch_text, encoding="utf-8", newline="\n")
    return {
        "original_sha256": sha_bytes(orig_path.read_bytes()),
        "patched_sha256": sha_bytes(patched_path.read_bytes()),
        "patch_sha256": sha_bytes(patch_text.encode("utf-8")),
        "patch": f"{version}/channel.patch",
        "hunks": patch_text.count("\n@@ "),
    }


def regen(version):
    directory = PATCHES / version
    orig_path = directory / "original.mjs"
    patched_path = directory / "patched.mjs"
    # read_bytes().decode() on purpose: read_text() normalises newlines,
    # which would make the CRLF guard below dead code.
    orig_text = orig_path.read_bytes().decode("utf-8")
    patched_text = patched_path.read_bytes().decode("utf-8")
    assert "\r\n" not in orig_text and "\r\n" not in patched_text, f"{version}: CRLF bundle"
    diff = difflib.unified_diff(
        orig_text.splitlines(), patched_text.splitlines(),
        fromfile="original.mjs", tofile="patched.mjs", lineterm="",
    )
    patch_text = "\n".join(diff) + "\n"
    patch_path = directory / "feishu-tool-aggregation.patch"
    patch_path.write_text(patch_text, encoding="utf-8", newline="\n")
    return {
        "version": version,
        "original_sha256": sha_bytes(orig_path.read_bytes()),
        "patched_sha256": sha_bytes(patched_path.read_bytes()),
        "patch_sha256": sha_bytes(patch_text.encode("utf-8")),
        "patch": f"{version}/feishu-tool-aggregation.patch",
        "hunks": patch_text.count("\n@@ "),
        "has_bundle_files": True,
        "channel": regen_channel(version, directory),
    }


builds = {}
for directory in sorted(PATCHES.iterdir()):
    if not directory.is_dir():
        continue
    if not (directory / "original.mjs").is_file() or not (directory / "patched.mjs").is_file():
        continue
    builds[directory.name] = regen(directory.name)

for target, source in MIRRORED.items():
    if source not in builds:
        raise SystemExit(f"mirror source {source} has no reviewed bundle pair")
    target_dir = PATCHES / target
    target_dir.mkdir(parents=True, exist_ok=True)
    patch_bytes = (PATCHES / builds[source]["patch"]).read_bytes()
    (target_dir / "feishu-tool-aggregation.patch").write_bytes(patch_bytes)
    builds[target] = {
        **{k: builds[source][k] for k in ("original_sha256", "patched_sha256", "patch_sha256", "hunks")},
        "version": target,
        "patch": f"{target}/feishu-tool-aggregation.patch",
        "has_bundle_files": False,
        "channel": None,
    }

# ---- upgrade deltas (from a previous patched bundle to this one) -----------
upgrades = []
if UPGRADES_PATH.is_file():
    upgrades_doc = json.loads(UPGRADES_PATH.read_text(encoding="utf-8"))
    for upgrade in upgrades_doc.get("upgrades", []):
        target_version = upgrade["patch"].split("/", 1)[0]
        if target_version not in builds:
            raise SystemExit(f"upgrade target {target_version} has no reviewed bundle")
        if upgrade["to_sha256"] != builds[target_version]["patched_sha256"]:
            raise SystemExit(
                f"upgrade delta for {target_version} is stale; regenerate it from the previous patched bundle"
            )
        patch_path = PATCHES / upgrade["patch"]
        if not patch_path.is_file():
            raise SystemExit(f"upgrade patch missing: {patch_path}")
        patch_sha = sha_bytes(patch_path.read_bytes())
        upgrade["patch_sha256"] = patch_sha
        upgrades.append(upgrade)
    UPGRADES_PATH.write_text(
        json.dumps({"schema": 1, "upgrades": upgrades}, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8", newline="\n",
    )

# ---- MANIFEST.json --------------------------------------------------------
manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
# v5.4: the patch's own version (distinct from the plugin build versions) is
# machine-readable and is what every doc must state.
patch_version = str(manifest.get("patch_version") or "").strip()
if not re.fullmatch(r"\d+\.\d+", patch_version):
    raise SystemExit(f"MANIFEST.patch_version is missing or malformed: {patch_version!r}")
versions = [builds[v] for v in sorted(builds, key=version_key)]

# ---- previous patched builds (in-place upgrade sources) -------------------
HISTORY_PATH = PATCHES / "HISTORY.json"
history = {"schema": 1, "patched": []}
if HISTORY_PATH.is_file():
    loaded = json.loads(HISTORY_PATH.read_text(encoding="utf-8"))
    if isinstance(loaded.get("patched"), list):
        history = loaded
current_patched = {entry["patched_sha256"] for entry in versions}
# v5.4: remember which builds ever reached the fleet before the current ones are filtered out.
deployed_by_sha = {
    e["sha256"]: bool(e.get("deployed"))
    for e in history.get("patched", []) if e.get("sha256")
}
deployed_channel_by_sha = {
    e["sha256"]: bool(e.get("deployed"))
    for e in (history.get("channel") or []) if e.get("sha256")
}
previous_patched = [e for e in history.get("patched", []) if e.get("sha256") and e.get("version")]
previous_patched = [e for e in previous_patched if e["sha256"] not in current_patched]
# One entry per patched build: mirrored versions reuse another build's bundle
# bytes, so several version labels can map to the same sha256. Keep the newest
# label for each hash so HISTORY stays a hash -> version map.
by_sha = {}
for entry in previous_patched:
    by_sha[entry["sha256"]] = entry
for entry in versions:
    # v5.4: `deployed` records whether a build ever reached the fleet; it is kept for
    # existing entries and defaults to false for a build that is only being released.
    by_sha[entry["patched_sha256"]] = {
        "version": entry["version"],
        "sha256": entry["patched_sha256"],
        "deployed": deployed_by_sha.get(entry["patched_sha256"], False),
    }
history["schema"] = 1
history["patched"] = sorted(by_sha.values(), key=lambda e: version_key(e["version"]))
channel_seen = {}
for entry in history.get("channel", []) or []:
    if entry.get("sha256") and entry.get("version"):
        channel_seen[entry["sha256"]] = {"version": entry["version"], "sha256": entry["sha256"]}
for entry in versions:
    channel = entry.get("channel")
    if channel:
        channel_seen[channel["patched_sha256"]] = {
            "version": entry["version"],
            "sha256": channel["patched_sha256"],
            "deployed": deployed_channel_by_sha.get(channel["patched_sha256"], False),
        }
history["channel"] = sorted(channel_seen.values(), key=lambda e: version_key(e["version"]))
HISTORY_PATH.write_text(
    json.dumps(history, ensure_ascii=False, indent=2) + "\n",
    encoding="utf-8", newline="\n",
)
known_patched = [e for e in history["patched"] if e["sha256"] not in current_patched]
current_channel_patched = {
    entry["channel"]["patched_sha256"] for entry in versions if entry.get("channel")
}
known_channel_patched = [
    e for e in history.get("channel", []) if e["sha256"] not in current_channel_patched
]
print(
    f"history: keeping {len(history['patched'])} patched entr(y/ies) and "
    f"{len(history['channel'])} channel entr(y/ies); "
    f"{len(known_patched)} previous patched build(s) for in-place upgrade"
)

manifest["versions"] = [
    {
        "version": entry["version"],
        "original_sha256": entry["original_sha256"],
        "patched_sha256": entry["patched_sha256"],
        "patch_sha256": entry["patch_sha256"],
        "patch": entry["patch"],
        "tests": "tests/run-all.mjs",
        "adapter": "anchor-rebase-v1",
        "status": "supported",
        **({"channel": entry["channel"]} if entry.get("channel") else {}),
    }
    for entry in versions
]
manifest["current"] = versions[-1]["version"]
if upgrades:
    manifest["upgrades"] = upgrades
else:
    manifest.pop("upgrades", None)
MANIFEST_PATH.write_text(
    json.dumps(manifest, ensure_ascii=False, indent=2) + "\n",
    encoding="utf-8", newline="\n",
)
print(f"manifest: {len(versions)} builds, current {manifest['current']}, patch v{patch_version}")

# ---- install.sh VERSIONS block -------------------------------------------
inst_path = ROOT / "install.sh"
inst = inst_path.read_text(encoding="utf-8")
entries = []
for entry in manifest["versions"]:
    channel = entry.get("channel")
    channel_fields = (
        f'{channel["original_sha256"]} {channel["patched_sha256"]} '
        f'{channel["patch_sha256"]} $HERE/patches/{channel["patch"]}'
        if channel else "- - - -"
    )
    entries.append(
        f'  "{entry["version"]} {entry["original_sha256"]} {entry["patched_sha256"]} '
        f'{entry["patch_sha256"]} $HERE/patches/{entry["patch"]} {channel_fields}"'
    )
block = "\n".join([
    "# BEGIN GENERATED VERSIONS",
    "# version -> \"pristine_sha patched_sha patch_sha patch_path\"; regenerated by tools/finalize.py",
    f'PATCH_VERSION="{patch_version}"',
    "VERSIONS=(",
    *entries,
    ")",
    "# END GENERATED VERSIONS",
    "# BEGIN GENERATED UPGRADES",
    "# from_sha -> \"to_sha patch_sha patch_path\"; regenerated by tools/finalize.py",
    "UPGRADES=(",
    *[
        f'  "{u["from_sha256"]} {u["to_sha256"]} {u["patch_sha256"]} $HERE/patches/{u["patch"]}"'
        for u in upgrades
    ],
    ")",
    "# END GENERATED UPGRADES",
    "# BEGIN GENERATED KNOWN_PATCHED",
    "# previous patched_sha -> \"version\"; lets the installer restore pristine from .monitor.backup-*.mjs",
    "KNOWN_PATCHED=(",
    *[
        f'  "{e["sha256"]} {e["version"]}"'
        for e in known_patched
    ],
    ")",
    "# END GENERATED KNOWN_PATCHED",
    "# BEGIN GENERATED KNOWN_CHANNEL_PATCHED",
    "# previous patched channel_*.mjs sha -> \"version\"; lets the installer rebuild it from .channel.backup-*.mjs",
    "KNOWN_CHANNEL_PATCHED=(",
    *[
        f'  "{e["sha256"]} {e["version"]}"'
        for e in known_channel_patched
    ],
    ")",
    "# END GENERATED KNOWN_CHANNEL_PATCHED",
])
block_end = (
    "# END GENERATED KNOWN_CHANNEL_PATCHED"
    if "# END GENERATED KNOWN_CHANNEL_PATCHED" in inst
    else "# END GENERATED KNOWN_PATCHED"
)
inst, count = re.subn(
    r"# BEGIN GENERATED VERSIONS.*?" + re.escape(block_end),
    block, inst, flags=re.S,
)
assert count == 1, count
assert "--check" in inst and "--dry-run" in inst
inst_path.write_text(inst, encoding="utf-8", newline="\n")

# ---- patches/SHA256SUMS ---------------------------------------------------
sum_lines = []
for entry in versions:
    version = entry["version"]
    if entry["has_bundle_files"]:
        sum_lines.append(f'{builds[version]["original_sha256"]}  {version}/original.mjs')
    sum_lines.append(f'{entry["patch_sha256"]}  {version}/feishu-tool-aggregation.patch')
    if entry["has_bundle_files"]:
        sum_lines.append(f'{builds[version]["patched_sha256"]}  {version}/patched.mjs')
    channel = entry.get("channel")
    if channel:
        sum_lines.append(f'{channel["original_sha256"]}  {version}/channel.original.mjs')
        sum_lines.append(f'{channel["patch_sha256"]}  {version}/channel.patch')
        sum_lines.append(f'{channel["patched_sha256"]}  {version}/channel.patched.mjs')
for upgrade in upgrades:
    sum_lines.append(f'{upgrade["patch_sha256"]}  {upgrade["patch"]}')
sum_lines.append(f'{sha_bytes(HISTORY_PATH.read_bytes())}  HISTORY.json')
sums_path = PATCHES / "SHA256SUMS"
sums_path.write_text("\n".join(sum_lines) + "\n", encoding="utf-8", newline="\n")

# ---- README hunk count (internal copy; optional) --------------------------
rd_path = ROOT / "README.md"
if rd_path.is_file():
    rd_raw = rd_path.read_bytes()
    rd_newline = "\r\n" if b"\r\n" in rd_raw else "\n"
    rd = rd_raw.decode("utf-8")
    base_hunks = versions[-1]["hunks"]
    rd, count = re.subn(r"The patch \(\d+ hunks\)", f"The patch ({base_hunks} hunks)", rd)
    if count:
        # preserve the file's existing newline style (the docs are CRLF)
        rd_lf = rd.replace("\r\n", "\n")
        rd_path.write_bytes(rd_lf.replace("\n", rd_newline).encode("utf-8"))

# ---- root SHA256SUMS (installer + metadata + tooling + tests + CI + docs) --
root_entries = [("install.sh", ROOT / "install.sh")]
for rel in (
    "patches/MANIFEST.json",
    "patches/UPGRADES.json",
    "patches/HISTORY.json",
    "patches/SHA256SUMS",
    "README.md",
    "README.zh-CN.md",
    "AGENTS.md",
    "VERIFICATION.md",
    "FUNCTION-REFERENCE.md",
    "RELEASING.md",
):
    candidate = ROOT / rel
    if candidate.is_file():
        root_entries.append((rel, candidate))
for entry in versions:
    rel = f"patches/{entry['patch']}"
    root_entries.append((rel, ROOT / rel))
    channel = entry.get("channel")
    if channel:
        crel = f"patches/{channel['patch']}"
        root_entries.append((crel, ROOT / crel))
for tool in sorted((ROOT / "tools").glob("*.py")):
    root_entries.append((tool.relative_to(ROOT).as_posix(), tool))
for test in sorted((ROOT / "tests").glob("*.mjs")):
    root_entries.append((test.relative_to(ROOT).as_posix(), test))
for test in sorted((ROOT / "tests").glob("*.json")):
    root_entries.append((test.relative_to(ROOT).as_posix(), test))
for test in sorted((ROOT / "tests" / "probes").glob("*.mjs")):
    root_entries.append((test.relative_to(ROOT).as_posix(), test))
# deterministic: sorted by path, each file listed exactly once
seen = set()
unique_entries = []
for rel, path in sorted(root_entries, key=lambda item: item[0]):
    if rel in seen:
        continue
    seen.add(rel)
    unique_entries.append((rel, path))
root_sums_path = ROOT / "SHA256SUMS"
root_sums_path.write_text(
    "\n".join(f"{sha_bytes(path.read_bytes())}  {rel}" for rel, path in unique_entries) + "\n",
    encoding="utf-8", newline="\n",
)

# ---- consistency re-checks ------------------------------------------------
sums = sums_path.read_text(encoding="utf-8")
for entry in versions:
    for key in ("original_sha256", "patched_sha256", "patch_sha256"):
        assert entry[key] in inst
        assert entry[key] in sums
    patch_text = (PATCHES / entry["patch"]).read_text(encoding="utf-8")
    assert sha_bytes(patch_text.encode("utf-8")) == entry["patch_sha256"]
    assert patch_text.count("\n@@ ") == entry["hunks"]
    channel = entry.get("channel")
    if channel:
        for key in ("original_sha256", "patched_sha256", "patch_sha256"):
            assert channel[key] in inst
            assert channel[key] in sums
        channel_text = (PATCHES / channel["patch"]).read_text(encoding="utf-8")
        assert sha_bytes(channel_text.encode("utf-8")) == channel["patch_sha256"]
        assert channel_text.count("\n@@ ") == channel["hunks"]
for upgrade in upgrades:
    assert upgrade["patch_sha256"] in inst
    assert upgrade["patch_sha256"] in sums
    assert upgrade["from_sha256"] in inst
    assert upgrade["to_sha256"] in inst
    assert sha_bytes((PATCHES / upgrade["patch"]).read_bytes()) == upgrade["patch_sha256"]
print("metadata synced OK")
