#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Shared helpers for the release tooling.

Imported by tools/adapt_patch.py, tools/verify_patch.py, tools/check_docs.py,
tools/finalize.py and tools/pin_release.py so that the patch generation, the
hunk counting, the assertion counting, the build grouping and the
RELEASE-PINS.json contract have exactly one implementation.

Requires Python >= 3.10 (see require_python()).
"""
import difflib
import hashlib
import json
import os
import pathlib
import re
import sys

MIN_PYTHON = (3, 10)

ROOT = pathlib.Path(__file__).resolve().parents[1]
PATCHES = ROOT / "patches"
MANIFEST_PATH = PATCHES / "MANIFEST.json"
HISTORY_PATH = PATCHES / "HISTORY.json"
UPGRADES_PATH = PATCHES / "UPGRADES.json"
PINS_PATH = ROOT / "RELEASE-PINS.json"
TESTS = ROOT / "tests"
INSTALLER = ROOT / "install.sh"

MONITOR_PATCH_NAME = "feishu-tool-aggregation.patch"
CHANNEL_PATCH_NAME = "channel.patch"

# version -> version whose reviewed bundle/patch bytes it reuses.
# 2026.11.3 ships a byte-identical monitor.account bundle to 2026.11.2;
# 2026.11.12 matches 2026.11.10 and 2026.12.4 matches 2026.12.3 (monitor and
# channel pairs). The mirrored patch artifacts are still emitted under the
# target's own version directory.
MIRRORED = {
    "2026.11.3": "2026.11.2",
    "2026.11.12": "2026.11.10",
    "2026.12.4": "2026.12.3",
    "2026.12.27": "2026.12.24",  # identical monitor and channel in the official tarballs
}

# The build tables in README.md / AGENTS.md / VERIFICATION.md group builds that
# share one monitor bundle into a single column.  Single source of truth for
# both tools/finalize.py (which writes the number rows) and tools/check_docs.py
# (which compares them).
DOC_COLUMNS = [
    ("2026.11.1",),
    ("2026.11.2", "2026.11.3"),
    ("2026.11.5",),
    ("2026.11.6",),
    ("2026.11.7",),
    ("2026.11.9",),
    ("2026.11.10",),
    ("2026.11.12",),
    ("2026.11.13",),
    ("2026.12.1",),
    ("2026.12.3", "2026.12.4"),
    ("2026.12.5",),
    ("2026.12.6",),
    ("2026.12.7",),
    ("2026.12.10",),
    ("2026.12.12",),
    ("2026.12.13",),
    ("2026.12.15",),
    ("2026.12.16",),
    ("2026.12.17",),
    ("2026.12.18",),
    ("2026.12.19",),
    ("2026.12.20",),
    ("2026.12.21",),
    ("2026.12.22",),
    ("2026.12.24", "2026.12.27"),
]

VERSION_RE = re.compile(r"^\d+(?:\.\d+)+$")
ASSERT_RE = re.compile(r"\bok\(")


def require_python():
    """Guard: Path.write_text(newline=...) and friends need Python >= 3.10."""
    if sys.version_info < MIN_PYTHON:
        raise SystemExit(
            "python >= %d.%d is required (running %s)"
            % (MIN_PYTHON[0], MIN_PYTHON[1], sys.version.split()[0])
        )


def version_key(version):
    """Semver-ish ordering: 2026.11.10 must sort after 2026.11.9."""
    text = str(version)
    if not VERSION_RE.match(text):
        raise SystemExit(
            "invalid version %r: expected a dotted numeric version such as 2026.11.10" % text
        )
    return tuple(int(part) for part in text.split("."))


def sha256_bytes(data):
    return hashlib.sha256(data).hexdigest()


def sha256_file(path):
    return sha256_bytes(pathlib.Path(path).read_bytes())


def atomic_write_bytes(path, data):
    """Write via a temp file + os.replace so a failure never leaves a partial file."""
    path = pathlib.Path(path)
    tmp = path.with_name("%s.tmp-%d" % (path.name, os.getpid()))
    try:
        tmp.write_bytes(data)
        os.replace(tmp, path)
    except BaseException:
        try:
            tmp.unlink()
        except OSError:
            pass
        raise


def atomic_write_text(path, text):
    """UTF-8, LF only (no newline= argument, so Python 3.8/3.9 would not explode)."""
    atomic_write_bytes(path, text.encode("utf-8"))


def read_lf_text(path, what):
    """Read a bundle/patch as UTF-8 and reject CRLF and a missing final newline.

    The tools deliberately refuse CRLF bundles and bundles that do not end with
    a newline: the generated unified diffs carry no "\\ No newline at end of
    file" markers, and tools/verify_patch.py requires every hunk line to have a
    trailing newline, so such a bundle could never round-trip.
    """
    path = pathlib.Path(path)
    text = path.read_bytes().decode("utf-8")
    if "\r\n" in text:
        raise SystemExit("%s: CRLF is not supported (%s)" % (what, path))
    if not text.endswith("\n"):
        raise SystemExit(
            "%s: the file must end with a newline; bundles without a final newline "
            "are not supported by the generated patches (%s)" % (what, path)
        )
    return text


def make_patch_text(orig_text, patched_text, fromfile="original.mjs", tofile="patched.mjs"):
    """Deterministic unified diff used by finalize.py and pin_release.py."""
    diff = difflib.unified_diff(
        orig_text.splitlines(), patched_text.splitlines(),
        fromfile=fromfile, tofile=tofile, lineterm="",
    )
    return "\n".join(diff) + "\n"


def count_hunks(patch_text):
    return patch_text.count("\n@@ ")


def load_suites():
    return [
        (entry["label"], entry["file"])
        for entry in json.loads((TESTS / "suites.json").read_text(encoding="utf-8"))
    ]


def count_assertions(text):
    """Single counting rule: every ok( call site, whatever quoting is used."""
    return len(ASSERT_RE.findall(text))


def suite_counts():
    counts = {}
    for label, filename in load_suites():
        path = TESTS / filename
        if not path.is_file():
            raise SystemExit("test suite missing: %s" % path)
        counts[label] = count_assertions(path.read_text(encoding="utf-8"))
    return counts


def load_json(path):
    return json.loads(pathlib.Path(path).read_text(encoding="utf-8"))


def dump_json(obj):
    return json.dumps(obj, ensure_ascii=False, indent=2) + "\n"


# --------------------------------------------------------------------------
# build discovery / patch regeneration
# --------------------------------------------------------------------------

def _regen_pair(directory, orig_name, patched_name, what):
    orig_path = directory / orig_name
    patched_path = directory / patched_name
    if not orig_path.is_file() and not patched_path.is_file():
        return None
    if not (orig_path.is_file() and patched_path.is_file()):
        raise SystemExit("%s: %s pair is incomplete in %s" % (what, what, directory))
    orig_text = read_lf_text(orig_path, "%s original" % what)
    patched_text = read_lf_text(patched_path, "%s patched" % what)
    patch_text = make_patch_text(orig_text, patched_text)
    return {
        "original_sha256": sha256_file(orig_path),
        "patched_sha256": sha256_file(patched_path),
        "patch_sha256": sha256_bytes(patch_text.encode("utf-8")),
        "patch_text": patch_text,
        "hunks": count_hunks(patch_text),
    }


def compute_builds(patches_dir=PATCHES):
    """Scan patches/<version>/ and return (builds, artifacts).

    builds: {version: record}; artifacts: {relative_path: bytes} that the
    caller may write atomically.  Nothing is written here.
    """
    patches_dir = pathlib.Path(patches_dir)
    builds = {}
    artifacts = {}

    for directory in sorted(patches_dir.iterdir()):
        if not directory.is_dir():
            continue
        if not (directory / "original.mjs").is_file() or not (directory / "patched.mjs").is_file():
            continue
        version = directory.name
        version_key(version)  # validate early, before anything is written
        monitor = _regen_pair(directory, "original.mjs", "patched.mjs", "monitor bundle")
        record = {
            "version": version,
            "original_sha256": monitor["original_sha256"],
            "patched_sha256": monitor["patched_sha256"],
            "patch_sha256": monitor["patch_sha256"],
            "patch": "%s/%s" % (version, MONITOR_PATCH_NAME),
            "hunks": monitor["hunks"],
            "has_bundle_files": True,
            "channel": None,
        }
        artifacts[record["patch"]] = monitor["patch_text"].encode("utf-8")

        channel = _regen_pair(directory, "channel.original.mjs", "channel.patched.mjs", "channel bundle")
        if channel:
            record["channel"] = {
                "original_sha256": channel["original_sha256"],
                "patched_sha256": channel["patched_sha256"],
                "patch_sha256": channel["patch_sha256"],
                "patch": "%s/%s" % (version, CHANNEL_PATCH_NAME),
                "hunks": channel["hunks"],
            }
            artifacts[record["channel"]["patch"]] = channel["patch_text"].encode("utf-8")
        builds[version] = record

    for target, source in MIRRORED.items():
        if source not in builds:
            raise SystemExit("mirror source %s has no reviewed bundle pair" % source)
        target_dir = patches_dir / target
        # Never silently overwrite or drop a real pair (M6).
        for name in ("original.mjs", "patched.mjs",
                     "channel.original.mjs", "channel.patched.mjs"):
            if (target_dir / name).is_file():
                raise SystemExit(
                    "mirrored build %s already ships %s; remove it from MIRRORED or delete the file"
                    % (target, name)
                )
        src = builds[source]
        artifacts["%s/%s" % (target, MONITOR_PATCH_NAME)] = artifacts[src["patch"]]
        record = {
            "version": target,
            "original_sha256": src["original_sha256"],
            "patched_sha256": src["patched_sha256"],
            "patch_sha256": src["patch_sha256"],
            "patch": "%s/%s" % (target, MONITOR_PATCH_NAME),
            "hunks": src["hunks"],
            "has_bundle_files": False,
            "channel": None,
            "mirrored_from": source,
        }
        if src["channel"]:
            # Mirror the channel patch too instead of silently dropping it.
            artifacts["%s/%s" % (target, CHANNEL_PATCH_NAME)] = artifacts[src["channel"]["patch"]]
            record["channel"] = dict(src["channel"])
            record["channel"]["patch"] = "%s/%s" % (target, CHANNEL_PATCH_NAME)
        builds[target] = record

    return builds, artifacts


def sorted_versions(builds):
    return sorted(builds, key=version_key)


# --------------------------------------------------------------------------
# RELEASE-PINS.json (out-of-tree trust anchor; finalize.py never writes it)
# --------------------------------------------------------------------------

PINS_SCHEMA = 1


def pins_entry(record):
    entry = {
        "original_sha256": record["original_sha256"],
        "patched_sha256": record["patched_sha256"],
        "patch_sha256": record["patch_sha256"],
        "patch": record["patch"],
    }
    if record.get("channel"):
        channel = record["channel"]
        entry["channel"] = {
            "original_sha256": channel["original_sha256"],
            "patched_sha256": channel["patched_sha256"],
            "patch_sha256": channel["patch_sha256"],
            "patch": channel["patch"],
        }
    return entry


def build_pins(builds, patch_version):
    return {
        "schema": PINS_SCHEMA,
        "patch_version": patch_version,
        "builds": {v: pins_entry(builds[v]) for v in sorted_versions(builds)},
    }


def load_pins(path=PINS_PATH):
    path = pathlib.Path(path)
    if not path.is_file():
        return None
    pins = load_json(path)
    if pins.get("schema") != PINS_SCHEMA:
        raise SystemExit("%s: schema must be %d" % (path, PINS_SCHEMA))
    if not isinstance(pins.get("builds"), dict):
        raise SystemExit("%s: 'builds' must be an object" % path)
    return pins


def diff_pins(pins, expected):
    """Return a list of human readable differences (empty when identical)."""
    out = []
    if pins is None:
        return ["RELEASE-PINS.json is missing"]
    if str(pins.get("patch_version")) != str(expected["patch_version"]):
        out.append("patch_version: %s -> %s" % (pins.get("patch_version"), expected["patch_version"]))
    old_builds = pins.get("builds", {})
    new_builds = expected["builds"]
    for version in sorted(set(old_builds) | set(new_builds), key=version_key):
        if version not in old_builds:
            out.append("%s: NEW build (not pinned)" % version)
            continue
        if version not in new_builds:
            out.append("%s: build no longer present on disk" % version)
            continue
        old, new = old_builds[version], new_builds[version]
        for key in ("original_sha256", "patched_sha256", "patch_sha256", "patch"):
            if old.get(key) != new.get(key):
                out.append("%s.%s: %s -> %s" % (version, key, old.get(key), new.get(key)))
        old_ch, new_ch = old.get("channel"), new.get("channel")
        if bool(old_ch) != bool(new_ch):
            out.append("%s.channel: %s -> %s" % (version, "present" if old_ch else "absent",
                                                 "present" if new_ch else "absent"))
        elif old_ch:
            for key in ("original_sha256", "patched_sha256", "patch_sha256", "patch"):
                if old_ch.get(key) != new_ch.get(key):
                    out.append("%s.channel.%s: %s -> %s" % (version, key, old_ch.get(key), new_ch.get(key)))
    return out
