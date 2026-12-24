#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Release gate: docs, installer, sums, pins and the exit-code contract.

Fails when
  * a required public doc is missing, or a supported build's hashes are missing
    from the detailed release docs / installer (the READMEs intentionally stay
    digest-free);
  * the generated installer blocks are stale or malformed;
  * the on-disk artifacts do not hash to patches/MANIFEST.json, or do not hash
    to the out-of-tree trust anchor RELEASE-PINS.json;
  * the documented hunk / assertion numbers drifted from the files;
  * the SHA256SUMS files do not match the tree, or do not cover it;
  * the exit codes used by install.sh differ from the exit-code table in
    README.md / README.zh-CN.md.
"""
import pathlib
import re
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import release_common as rc  # noqa: E402

rc.require_python()

ROOT = rc.ROOT
PATCHES = rc.PATCHES
MANIFEST = rc.MANIFEST_PATH
HISTORY = rc.HISTORY_PATH
INSTALLER = rc.INSTALLER
DOCS = [ROOT / "README.md", ROOT / "README.zh-CN.md", ROOT / "AGENTS.md", ROOT / "VERIFICATION.md"]
README_DOCS = {ROOT / "README.md", ROOT / "README.zh-CN.md"}
HASH_DOCS = [ROOT / "AGENTS.md", ROOT / "VERIFICATION.md"]
ZH_DOCS = {"README.zh-CN.md"}
TESTS = rc.TESTS


def fail(message):
    print("ERROR: %s" % message, file=sys.stderr)
    sys.exit(1)


def sha(path):
    return rc.sha256_file(path)


def check_artifact(path, want, label):
    path = pathlib.Path(path)
    if not path.is_file():
        fail("%s is missing: %s" % (label, path))
    got = sha(path)
    if got != want:
        fail("%s hash mismatch: %s\n  disk   = %s\n  wanted = %s" % (label, path, got, want))


def parse_installer_exit_codes(text):
    """Exit codes used by install.sh.

    Resolves the `EX_*` constants as well as literal `exit N` / `die_code N`, and keeps
    signal exits (>= 128, used by the INT/TERM traps) out of the documented contract.
    """
    constants = {}
    for match in re.finditer(r"^\s*(EX_[A-Z0-9_]+)=(\d+)\s*$", text, re.M):
        constants[match.group(1)] = int(match.group(2))

    codes = set()
    signal_codes = set()
    dynamic = []
    for number, line in enumerate(text.splitlines(), 1):
        stripped = line.strip()
        if stripped.startswith("#"):
            continue
        code_part = line.split("#", 1)[0]
        for match in re.finditer(r"\b(?:exit|die_code)\s+", code_part):
            tail = code_part[match.end():]
            literal = re.match(r"(\d+)\b", tail)
            if literal:
                value = int(literal.group(1))
                (signal_codes if value >= 128 else codes).add(value)
                continue
            variable = re.match(r"\"?\$\{?([A-Za-z_][A-Za-z0-9_]*)\}?", tail)
            if not variable:
                continue
            name = variable.group(1)
            if name.startswith("EX_"):
                if name in constants:
                    codes.add(constants[name])
                else:
                    dynamic.append(number)
            elif name in ("code", "1"):
                # a parameter of the die_code / restore helpers, resolved at the call site
                continue
            else:
                dynamic.append(number)
    return codes, dynamic, signal_codes


def parse_doc_exit_codes(text, doc_name):
    lines = text.splitlines()
    for index, line in enumerate(lines):
        if re.match(r"^\|\s*(exit code|退出码)\s*\|", line, re.IGNORECASE):
            codes = set()
            for row in lines[index + 2:]:
                if not row.strip().startswith("|"):
                    break
                cells = [c.strip() for c in row.strip().strip("|").split("|")]
                match = re.fullmatch(r"`?(\d+)`?", cells[0])
                if not match:
                    fail("%s exit-code table has a non-numeric row: %r" % (doc_name, row))
                codes.add(int(match.group(1)))
            return codes
    fail("%s has no exit-code table (expected a '| exit code |' / '| 退出码 |' table)" % doc_name)


def main():
    manifest = rc.load_json(MANIFEST)
    supported = [v for v in manifest.get("versions", []) if v.get("status") == "supported"]
    if not supported:
        fail("MANIFEST has no supported versions")

    patch_version = str(manifest.get("patch_version") or "").strip()
    if not re.fullmatch(r"\d+\.\d+", patch_version):
        fail("MANIFEST.patch_version is missing or malformed: %r" % patch_version)
    canonical_version_line = "Current patch version: **v%s**" % patch_version

    # ---- required docs ----------------------------------------------------
    for doc in DOCS:
        if not doc.is_file():
            fail("required doc is missing: %s" % doc)
    present_docs = list(DOCS)

    # ---- CI matrix covers every supported build ---------------------------
    workflow = ROOT / ".github" / "workflows" / "verify.yml"
    if not workflow.is_file():
        fail(".github/workflows/verify.yml is missing")
    wf_text = workflow.read_text(encoding="utf-8")
    matrix = re.findall(
        r'^\s*- plugin_version:\s*"([^"]+)"\s*\n\s*patch:\s*"([^"]+)"\s*\n\s*channel_patch:\s*"([^"]*)"\s*$',
        wf_text, re.M)
    if not matrix:
        fail("verify.yml has no plugin_version matrix entries")
    matrix_versions = [row[0] for row in matrix]
    supported_versions = [v["version"] for v in supported]
    if sorted(matrix_versions) != sorted(supported_versions):
        fail(
            "verify.yml matrix does not match the supported builds (missing %s, extra %s)"
            % (sorted(set(supported_versions) - set(matrix_versions)) or "-",
               sorted(set(matrix_versions) - set(supported_versions)) or "-")
        )
    by_version = {v["version"]: v for v in supported}
    for version, patch_rel, channel_rel in matrix:
        entry = by_version[version]
        if patch_rel != "patches/%s" % entry["patch"]:
            fail("verify.yml %s patch path %r is not the manifest patch path" % (version, patch_rel))
        expected_channel = ("patches/%s" % entry["channel"]["patch"]) if entry.get("channel") else ""
        if channel_rel != expected_channel:
            fail("verify.yml %s channel_patch %r does not match the manifest" % (version, channel_rel))

    # ---- the remaining public docs stay in sync ---------------------------
    fr = ROOT / "FUNCTION-REFERENCE.md"
    if not fr.is_file():
        fail("FUNCTION-REFERENCE.md is missing")
    fr_text = fr.read_text(encoding="utf-8")
    if canonical_version_line not in fr_text:
        fail("FUNCTION-REFERENCE.md must state %r" % canonical_version_line)
    for entry in supported:
        version = entry["version"]
        rows = [line for line in fr_text.splitlines() if line.startswith("| `%s` |" % version)]
        if len(rows) != 1:
            fail("FUNCTION-REFERENCE.md must have exactly one build row for %s (found %d)"
                 % (version, len(rows)))
        row = rows[0]
        for label, digest in (("pristine", entry["original_sha256"]),
                              ("patched", entry["patched_sha256"]),
                              ("patch", entry["patch_sha256"])):
            if digest[:8] not in row:
                fail("FUNCTION-REFERENCE.md build row %s lacks the %s hash %s"
                     % (version, label, digest[:8]))
        channel = entry.get("channel")
        if channel:
            for label, digest in (("channel pristine", channel["original_sha256"]),
                                  ("channel patched", channel["patched_sha256"]),
                                  ("channel patch", channel["patch_sha256"])):
                if digest[:8] not in row:
                    fail("FUNCTION-REFERENCE.md build row %s lacks the %s hash %s"
                         % (version, label, digest[:8]))
    fr_counts = rc.suite_counts()
    for label, count in fr_counts.items():
        match = re.search(r"^\|\s*%s\s*\|\s*(\d+)\s*\|\s*$" % re.escape(label), fr_text, re.M)
        if not match:
            fail("FUNCTION-REFERENCE.md suite table is missing the %r row" % label)
        if int(match.group(1)) != count:
            fail("FUNCTION-REFERENCE.md suite row %r says %s, the suite file has %d"
                 % (label, match.group(1), count))
    fr_total = sum(fr_counts.values())
    if ("| **合计（静态）** | **%d** |" % fr_total) not in fr_text:
        fail("FUNCTION-REFERENCE.md static total must be **%d**" % fr_total)

    rel = ROOT / "RELEASING.md"
    if not rel.is_file():
        fail("RELEASING.md is missing")
    rel_text = rel.read_text(encoding="utf-8")
    current_build = str(manifest.get("current") or "")
    if current_build and ("`%s`" % current_build) not in rel_text:
        fail("RELEASING.md does not name the current build `%s`" % current_build)

    # ---- no local host information in the public docs ---------------------
    forbidden = [
        r"\b192\.168\.\d+\.\d+\b", r"\bvmser\b", r"\bclawserver\b", r"\bubuntuserver\b",
        r"\biMac\b", r"review-wayE", r"D:\\deepseek", r"C:\\Users",
        r"__openclaw-generation__g-[0-9a-f]{16}", r"dc69f44688",
    ]
    for doc in list(present_docs) + [fr, rel]:
        text = doc.read_text(encoding="utf-8")
        for pattern in forbidden:
            if re.search(pattern, text):
                fail("%s contains local host information matching %r" % (doc.name, pattern))

    if not INSTALLER.is_file():
        fail("install.sh is missing: %s" % INSTALLER)
    installer = INSTALLER.read_text(encoding="utf-8")

    # ---- artifact hashes: disk == MANIFEST == pins ------------------------
    pins = rc.load_pins(rc.PINS_PATH)
    if pins is None:
        fail("RELEASE-PINS.json is missing; run python3 tools/pin_release.py --accept "
             "after reviewing the artifacts")
    if str(pins.get("patch_version")) != patch_version:
        fail("RELEASE-PINS.json patch_version %r != MANIFEST patch_version %r"
             % (pins.get("patch_version"), patch_version))

    mirrored = rc.MIRRORED
    bundles_shipped = any((d / "original.mjs").is_file() for d in PATCHES.iterdir() if d.is_dir())
    if not bundles_shipped:
        print("NOTE: no reviewed bundle pairs in this tree (public checkout); "
              "verifying patch bytes, pins and docs only")
    for entry in supported:
        version = entry["version"]
        pinned = pins.get("builds", {}).get(version)
        if pinned is None:
            fail("RELEASE-PINS.json does not pin build %s" % version)
        directory = PATCHES / version
        patch_path = PATCHES / entry["patch"]
        check_artifact(patch_path, entry["patch_sha256"], "%s patch" % version)
        if pinned.get("patch_sha256") != entry["patch_sha256"]:
            fail("pins patch_sha256 for %s differs from MANIFEST" % version)
        if pinned.get("original_sha256") != entry["original_sha256"] or \
                pinned.get("patched_sha256") != entry["patched_sha256"]:
            fail("pins bundle hashes for %s differ from MANIFEST" % version)

        orig_path = directory / "original.mjs"
        patched_path = directory / "patched.mjs"
        if orig_path.is_file() and patched_path.is_file():
            check_artifact(orig_path, entry["original_sha256"], "%s original.mjs" % version)
            check_artifact(patched_path, entry["patched_sha256"], "%s patched.mjs" % version)
        elif not bundles_shipped:
            # A public checkout ships only the patch files; the reviewed bundle pairs stay in
            # the internal release tree. The patch bytes and the pins are still verified.
            pass
        elif version in mirrored:
            source = mirrored[version]
            source_entry = next((v for v in supported if v["version"] == source), None)
            if source_entry is None:
                fail("%s mirrors %s, which is not a supported build" % (version, source))
            check_artifact(PATCHES / source_entry["patch"], entry["patch_sha256"],
                           "%s mirrored patch" % version)
        else:
            fail("%s has no original.mjs/patched.mjs pair and is not declared in MIRRORED" % version)

        channel = entry.get("channel")
        if channel:
            pinned_channel = pinned.get("channel") or {}
            for key, name in (("original_sha256", "channel.original.mjs"),
                              ("patched_sha256", "channel.patched.mjs")):
                path = directory / name
                if path.is_file():
                    check_artifact(path, channel[key], "%s %s" % (version, name))
                elif version not in mirrored and bundles_shipped:
                    fail("%s is missing %s" % (version, path))
                if pinned_channel.get(key) != channel[key]:
                    fail("pins channel %s for %s differs from MANIFEST" % (key, version))
            check_artifact(PATCHES / channel["patch"], channel["patch_sha256"],
                           "%s channel patch" % version)
            if pinned_channel.get("patch_sha256") != channel["patch_sha256"]:
                fail("pins channel patch_sha256 for %s differs from MANIFEST" % version)

    # ---- hashes in the installer and docs ---------------------------------
    for entry in supported:
        for key in ("original_sha256", "patched_sha256", "patch_sha256"):
            value = entry.get(key)
            if not value or len(value) != 64:
                fail("%s %s is not a 64-char sha256" % (entry["version"], key))
            if value not in installer:
                fail("install.sh is missing %s %s=%s" % (entry["version"], key, value))
        for doc in HASH_DOCS:
            text = doc.read_text(encoding="utf-8")
            for key in ("original_sha256", "patched_sha256", "patch_sha256"):
                if entry[key] not in text:
                    fail("%s is missing %s %s=%s" % (doc.name, entry["version"], key, entry[key]))

    # ---- generated installer blocks ---------------------------------------
    blocks = re.findall(r"# BEGIN GENERATED VERSIONS(.*?)# END GENERATED VERSIONS", installer, re.S)
    if len(blocks) != 1:
        fail("install.sh must have exactly one generated VERSIONS block, found %d" % len(blocks))
    block = blocks[0]
    if 'PATCH_VERSION="%s"' % patch_version not in block:
        fail('install.sh generated block must declare PATCH_VERSION="%s"' % patch_version)

    expected_rows = {}
    for entry in supported:
        channel = entry.get("channel")
        fields = [
            entry["version"],
            entry["original_sha256"],
            entry["patched_sha256"],
            entry["patch_sha256"],
            "patches/%s" % entry["patch"],
        ]
        fields += ([channel["original_sha256"], channel["patched_sha256"],
                    channel["patch_sha256"], "patches/%s" % channel["patch"]]
                   if channel else ["-", "-", "-", "-"])
        expected_rows["\t".join(fields)] = entry["version"]

    rows = re.findall(r'^[ \t]*"(.*)"[ \t]*$', block, re.M)
    if not rows:
        fail("install.sh VERSIONS block has no rows")
    seen_versions = set()
    for row in rows:
        if "\t" not in row:
            fail("install.sh VERSIONS row is not TAB separated (regenerate with tools/finalize.py): %r"
                 % row)
        fields = row.split("\t")
        if len(fields) != 9:
            fail("install.sh VERSIONS row must have 9 TAB separated fields, got %d: %r"
                 % (len(fields), row))
        if row not in expected_rows:
            fail("install.sh VERSIONS row is stale or unexpected: %r" % row)
        seen_versions.add(expected_rows[row])
    missing_rows = sorted(set(expected_rows.values()) - seen_versions)
    if missing_rows:
        fail("install.sh VERSIONS block is missing rows for: %s" % ", ".join(missing_rows))

    # ---- manifest patch paths bind to the row's version -------------------
    for entry in supported:
        patch_rel = entry.get("patch", "")
        if not patch_rel.startswith(entry["version"] + "/"):
            fail("MANIFEST %s patch path %r is not under its own version"
                 % (entry["version"], patch_rel))
        if not (PATCHES / patch_rel).is_file():
            fail("MANIFEST %s patch file missing: patches/%s" % (entry["version"], patch_rel))
        channel = entry.get("channel")
        if channel:
            channel_rel = channel.get("patch", "")
            if not channel_rel.startswith(entry["version"] + "/"):
                fail("MANIFEST %s channel patch path %r is not under its own version"
                     % (entry["version"], channel_rel))
            if not (PATCHES / channel_rel).is_file():
                fail("MANIFEST %s channel patch file missing: patches/%s"
                     % (entry["version"], channel_rel))

    # ---- channel sums / docs ----------------------------------------------
    channel_sums = (PATCHES / "SHA256SUMS").read_text(encoding="utf-8")
    verification = ROOT / "VERIFICATION.md"
    vtext = verification.read_text(encoding="utf-8")
    for entry in supported:
        channel = entry.get("channel")
        if not channel:
            continue
        for key in ("original_sha256", "patched_sha256", "patch_sha256"):
            if channel[key] not in installer:
                fail("install.sh is missing %s channel %s" % (entry["version"], key))
        if channel["patch_sha256"] not in channel_sums:
            fail("patches/SHA256SUMS is missing %s channel patch_sha256" % entry["version"])
        for key in ("original_sha256", "patch_sha256"):
            if channel[key] not in vtext:
                fail("VERIFICATION.md is missing %s channel %s" % (entry["version"], key))

    # ---- upgrade deltas ---------------------------------------------------
    upgrades = manifest.get("upgrades", [])
    if upgrades:
        upgrade_blocks = re.findall(r"# BEGIN GENERATED UPGRADES(.*?)# END GENERATED UPGRADES",
                                    installer, re.S)
        if len(upgrade_blocks) != 1:
            fail("install.sh must have exactly one generated UPGRADES block, found %d"
                 % len(upgrade_blocks))
        sums = (PATCHES / "SHA256SUMS").read_text(encoding="utf-8")
        for upgrade in upgrades:
            expected = "%s %s %s" % (upgrade["from_sha256"], upgrade["to_sha256"],
                                     upgrade["patch_sha256"])
            if expected not in upgrade_blocks[0]:
                fail("install.sh UPGRADES block is stale for %s" % upgrade["patch"])
            if upgrade["patch_sha256"] not in sums:
                fail("patches/SHA256SUMS is missing %s" % upgrade["patch"])
            for doc in HASH_DOCS:
                if upgrade["from_sha256"] not in doc.read_text(encoding="utf-8"):
                    fail("%s is missing the upgradable source SHA-256 %s"
                         % (doc.name, upgrade["from_sha256"]))

    # ---- previous patched builds ------------------------------------------
    if not HISTORY.is_file():
        fail("patches/HISTORY.json is missing")
    history = rc.load_json(HISTORY)
    if history.get("schema") != 1:
        fail("HISTORY.json schema must be 1")
    current_patched = {entry["patched_sha256"] for entry in supported}
    known = [e for e in history.get("patched", []) if e.get("sha256") and e.get("version")]
    known = [e for e in known if e["sha256"] not in current_patched]
    known_blocks = re.findall(r"# BEGIN GENERATED KNOWN_PATCHED(.*?)# END GENERATED KNOWN_PATCHED",
                              installer, re.S)
    if len(known_blocks) != 1:
        fail("install.sh must have exactly one generated KNOWN_PATCHED block, found %d"
             % len(known_blocks))
    for entry in known:
        if '"%s %s"' % (entry["sha256"], entry["version"]) not in known_blocks[0]:
            fail("install.sh KNOWN_PATCHED block is missing %s %s"
                 % (entry["version"], entry["sha256"]))
    for current in supported:
        if '"%s %s"' % (current["patched_sha256"], current["version"]) in known_blocks[0]:
            fail("KNOWN_PATCHED must not list the current patched build %s" % current["version"])

    known_channel_blocks = re.findall(
        r"# BEGIN GENERATED KNOWN_CHANNEL_PATCHED(.*?)# END GENERATED KNOWN_CHANNEL_PATCHED",
        installer, re.S,
    )
    if len(known_channel_blocks) != 1:
        fail("install.sh must have exactly one generated KNOWN_CHANNEL_PATCHED block, found %d"
             % len(known_channel_blocks))
    current_channel_patched = {entry["channel"]["patched_sha256"]
                               for entry in supported if entry.get("channel")}
    known_channel = [e for e in history.get("channel", []) or []
                     if e.get("sha256") and e.get("version")]
    known_channel = [e for e in known_channel if e["sha256"] not in current_channel_patched]
    for entry in known_channel:
        if '"%s %s"' % (entry["sha256"], entry["version"]) not in known_channel_blocks[0]:
            fail("install.sh KNOWN_CHANNEL_PATCHED block is missing %s %s"
                 % (entry["version"], entry["sha256"]))
    for current in supported:
        channel = current.get("channel")
        if channel and '"%s %s"' % (channel["patched_sha256"], current["version"]) \
                in known_channel_blocks[0]:
            fail("KNOWN_CHANNEL_PATCHED must not list the current patched channel build %s"
                 % current["version"])

    # ---- documented hunk / assertion numbers ------------------------------
    hunks = {}
    for entry in supported:
        patch_path = PATCHES / entry["patch"]
        if not patch_path.is_file():
            fail("patch file missing: %s" % patch_path)
        hunks[entry["version"]] = rc.count_hunks(patch_path.read_text(encoding="utf-8"))

    documented_versions = [version for column in rc.DOC_COLUMNS for version in column]
    if sorted(documented_versions) != sorted(hunks):
        fail("DOC_COLUMNS %s does not match supported versions %s"
             % (documented_versions, sorted(hunks)))
    column_hunks = []
    for column in rc.DOC_COLUMNS:
        values = {hunks[version] for version in column}
        if len(values) != 1:
            fail("DOC_COLUMNS group %s mixes hunk counts %s" % (column, values))
        column_hunks.append(values.pop())
    hunk_row_readme = "| patch hunks | " + " | ".join(str(v) for v in column_hunks) + " |"
    hunk_row_verification = "| hunks | " + " | ".join(str(v) for v in column_hunks) + " |"
    hunk_row_zh = "| 补丁 hunk 数 | " + " | ".join(str(v) for v in column_hunks) + " |"
    version_line_zh = "当前补丁版本：**v%s**" % patch_version

    counts = rc.suite_counts()
    assertion_total = sum(counts.values())
    assertion_row_zh = "| 测试断言 | %d | %d |" % (assertion_total, assertion_total)
    assertion_text_zh = "%d 条断言" % assertion_total

    for doc in present_docs:
        text = doc.read_text(encoding="utf-8")
        zh = doc.name in ZH_DOCS
        version_line = version_line_zh if zh else canonical_version_line
        hunk_row = hunk_row_zh if zh else hunk_row_readme
        assertion_row = assertion_row_zh if zh else "| test assertions | %d | %d |" % (
            assertion_total, assertion_total)
        assertion_text = assertion_text_zh if zh else "%d assertions" % assertion_total
        if version_line not in text:
            fail("%s must state %r" % (doc.name, version_line))
        if doc.name == "VERIFICATION.md":
            if "## v%s " % patch_version not in text:
                fail("%s needs a \"## v%s — ...\" section heading" % (doc.name, patch_version))
            if hunk_row_verification not in text:
                fail("%s hunk row must read %s" % (doc.name, hunk_row_verification))
            for label, count in counts.items():
                if not re.search(rf"^\| {re.escape(label)}[^|]*\| {count} \|$", text, re.M):
                    fail("%s suite row for %s must be %d" % (doc.name, label, count))
            if "| **total** | **%d** |" % assertion_total not in text:
                fail("%s total row must be **%d**" % (doc.name, assertion_total))
            if "**%d/%d suites, 0 failed, %d assertions**" % (
                    len(counts), len(counts), assertion_total) not in text:
                fail("%s test summary must state %d assertions" % (doc.name, assertion_total))
        elif doc in README_DOCS:
            # The public READMEs are intentionally concise: list every supported
            # build, but leave digests and generated build tables to the detailed
            # release documents.
            for version in supported_versions:
                if "`%s`" % version not in text:
                    fail("%s must list supported build %s" % (doc.name, version))
            if re.search(r"\b[0-9a-f]{64}\b", text) or re.search(r"(?i)sha-?256", text):
                fail("%s must not contain build digests or digest algorithm names" % doc.name)
        else:
            if hunk_row not in text:
                fail("%s patch-hunk row must read %s" % (doc.name, hunk_row))
            if assertion_row not in text:
                fail("%s assertion row must read %s" % (doc.name, assertion_row))
            if assertion_text not in text:
                fail("%s must state %s" % (doc.name, assertion_text))

    # ---- exit-code contract ----------------------------------------------
    installer_codes, dynamic_lines, signal_codes = parse_installer_exit_codes(installer)
    if dynamic_lines:
        print("WARNING: install.sh has dynamic exit codes on line(s) %s; the contract check "
              "only covers literal and EX_* codes" % ", ".join(str(n) for n in dynamic_lines))
    if not installer_codes:
        fail("install.sh exposes no exit codes")
    if signal_codes - {130, 143}:
        fail("install.sh uses unexpected signal exit codes %s (expected 130/143)"
             % sorted(signal_codes - {130, 143}))
    for doc in (ROOT / "README.md", ROOT / "README.zh-CN.md"):
        doc_codes = parse_doc_exit_codes(doc.read_text(encoding="utf-8"), doc.name)
        if doc_codes != installer_codes:
            fail("%s exit-code table %s does not match install.sh exit codes %s"
                 % (doc.name, sorted(doc_codes), sorted(installer_codes)))

    # ---- SHA256SUMS files match the tree ----------------------------------
    listed_root = []
    for sums_rel, base in (("SHA256SUMS", ROOT), ("SHA256SUMS", PATCHES)):
        sums_path = base / sums_rel
        if not sums_path.is_file():
            fail("%s is missing under %s" % (sums_rel, base))
        for line in sums_path.read_text(encoding="utf-8").splitlines():
            if not line.strip():
                continue
            want, rel = line.split(None, 1)
            rel = rel.strip()
            target = base / rel
            if not target.is_file():
                fail("%s under %s lists a missing file: %s" % (sums_rel, base, rel))
            if sha(target) != want:
                fail("%s under %s hash mismatch for %s" % (sums_rel, base, rel))
            if base is ROOT:
                listed_root.append(rel)

    expected_root = ["install.sh"]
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
        "RELEASE-PINS.json",
    ):
        if (ROOT / rel).is_file():
            expected_root.append(rel)
    for entry in supported:
        expected_root.append("patches/%s" % entry["patch"])
        channel = entry.get("channel")
        if channel:
            expected_root.append("patches/%s" % channel["patch"])
    expected_root.extend(
        path.relative_to(ROOT).as_posix() for path in sorted((ROOT / "tools").glob("*.py")))
    expected_root.extend(
        path.relative_to(ROOT).as_posix() for path in sorted((ROOT / "tests").glob("*.mjs")))
    expected_root.extend(
        path.relative_to(ROOT).as_posix() for path in sorted((ROOT / "tests").glob("*.json")))
    for rel in expected_root:
        count = listed_root.count(rel)
        if count == 0:
            fail("root SHA256SUMS does not cover %s (run tools/finalize.py)" % rel)
        if count > 1:
            fail("root SHA256SUMS lists %s %d times" % (rel, count))
    for rel in listed_root:
        if rel not in expected_root:
            fail("root SHA256SUMS lists an unexpected file: %s" % rel)

    print(
        "release checks OK: %d supported version(s), %d upgrade(s), "
        "%d previous patched build(s), hunks %s, %d assertions, %d docs, patch v%s, "
        "exit codes %s"
        % (len(supported), len(upgrades), len(known),
           ", ".join("%s=%d" % (v, c) for v, c in sorted(hunks.items())),
           assertion_total, len(present_docs), patch_version, sorted(installer_codes))
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
