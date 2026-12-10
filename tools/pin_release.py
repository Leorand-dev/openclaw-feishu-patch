#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Maintain the out-of-tree trust anchor RELEASE-PINS.json.

RELEASE-PINS.json records, per supported build, the *reviewed* SHA-256 of
original.mjs / patched.mjs / the patch file (plus the channel triple) and the
patch version.  tools/finalize.py never writes it; tools/check_docs.py and
tools/verify_patch.py --pins require the on-disk artifacts to hash to these
values, which is what stops a silently modified patched.mjs from being
re-published by a plain `finalize.py` run.

Usage:
  python3 tools/pin_release.py --check     # compare disk artifacts with the pins (default)
  python3 tools/pin_release.py --accept    # re-pin after a human reviewed the diff

--accept prints every old -> new difference before writing, and writes
atomically.  Review the diff before accepting: this is the only place where new
bytes become "reviewed".
"""
import argparse
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import release_common as rc  # noqa: E402

rc.require_python()


def main():
    ap = argparse.ArgumentParser(description="RELEASE-PINS.json maintenance")
    ap.add_argument("--check", action="store_true", help="compare only (default)")
    ap.add_argument("--accept", action="store_true",
                    help="write the recomputed pins after printing the differences")
    ap.add_argument("--patch-version", default=None,
                    help="patch version to pin (default: patches/MANIFEST.json patch_version)")
    ap.add_argument("--pins", default=str(rc.PINS_PATH))
    args = ap.parse_args()

    if args.check and args.accept:
        raise SystemExit("--check and --accept are mutually exclusive")

    manifest = rc.load_json(rc.MANIFEST_PATH)
    patch_version = args.patch_version or str(manifest.get("patch_version") or "").strip()
    if not patch_version:
        raise SystemExit("MANIFEST.patch_version is missing; pass --patch-version")

    builds, _artifacts = rc.compute_builds()
    if not builds:
        raise SystemExit("no builds found under %s" % rc.PATCHES)
    expected = rc.build_pins(builds, patch_version)

    pins_path = pathlib.Path(args.pins)
    pins = rc.load_pins(pins_path)
    diffs = rc.diff_pins(pins, expected)

    if not diffs:
        print("pins OK: %d build(s), patch v%s" % (len(expected["builds"]), patch_version))
        return 0

    print("pins differences (%d):" % len(diffs))
    for line in diffs:
        print("  %s" % line)

    if not args.accept:
        print("\nNOT ACCEPTED: review the differences above, then run")
        print("  python3 tools/pin_release.py --accept%s"
              % ("" if args.patch_version is None else " --patch-version %s" % args.patch_version))
        return 1

    rc.atomic_write_text(pins_path, rc.dump_json(expected))
    print("\nACCEPTED: wrote %s (%d build(s), patch v%s)"
          % (pins_path, len(expected["builds"]), patch_version))
    print("commit RELEASE-PINS.json together with the release.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
