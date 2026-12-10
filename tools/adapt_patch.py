#!/usr/bin/env python3
"""Anchor-based patch adapter for the @openclaw/feishu monitor bundle.

The reference patch is a unified diff against one exact pristine build.  For a
new build this tool re-locates every hunk by its *full old block* (context plus
removed lines), requires a unique match in the new bundle, and re-applies the
replacement.  Line numbers/fuzz are never used: if upstream changed any line
inside a hunk, the adapter fails loudly and the patch must be reviewed manually.

Strictness rules (all of them fail loudly, none of them degrade silently):

* a hunk body is consumed by the *declared* @@ counts, so a removed line whose
  content starts with ``-- `` (diff line ``--- foo``) or an added line starting
  with ``++ `` is parsed as a hunk line, never as a file header;
* the declared old/new line counts must match the body exactly, and a body that
  is longer or shorter than declared is an error;
* hunks must apply in file order and may not overlap (``found >= previous end``);
* CRLF bundles and bundles that do not end with a newline are refused: the
  generated patches carry no ``\\ No newline at end of file`` marker and
  tools/verify_patch.py requires a trailing newline on every hunk line, so such
  a bundle could never round-trip.

Usage:
  # regression: regenerate the current patched bundle from pristine and compare
  python3 tools/adapt_patch.py \\
    --pristine patches/2026.10.5/original.mjs \\
    --from-patch patches/2026.10.5/feishu-tool-aggregation.patch \\
    --version 2026.10.5 --self-check

  # adapt to a new build (writes patches/<version>/ + manifest entry)
  python3 tools/adapt_patch.py \\
    --pristine /path/to/new/monitor.account-*.mjs \\
    --from-patch patches/2026.10.5/feishu-tool-aggregation.patch \\
    --version 2026.11.0 --out-dir patches/2026.11.0 \\
    --update-manifest --set-current --force

  # CI: check a fetched pristine bundle without local original/patched files
  python3 tools/adapt_patch.py \\
    --pristine "$TARGET" --from-patch patches/2026.10.5/feishu-tool-aggregation.patch \\
    --version 2026.10.5 --out-dir "$RUNNER_TEMP/adapted" \\
    --expect-sha <patched_sha_from_MANIFEST> --no-manifest
"""
import argparse
import json
import pathlib
import re
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import release_common as rc  # noqa: E402

rc.require_python()

HUNK_RE = re.compile(r"^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@")


def parse_hunks(patch_text):
    """Parse a single-file unified diff, consuming each hunk by its declared counts."""
    lines = patch_text.split("\n")
    if lines and lines[-1] == "":
        lines.pop()
    hunks = []
    i = 0
    while i < len(lines):
        line = lines[i]
        m = HUNK_RE.match(line)
        if not m:
            # preamble / --- / +++ file headers between hunks
            i += 1
            continue
        header = line
        old_start = int(m.group(1))
        old_cnt = int(m.group(2)) if m.group(2) is not None else 1
        new_cnt = int(m.group(4)) if m.group(4) is not None else 1
        i += 1
        old_lines, new_lines = [], []
        while len(old_lines) < old_cnt or len(new_lines) < new_cnt:
            if i >= len(lines):
                raise ValueError(
                    "hunk %s is truncated: declared %d old / %d new lines, got %d / %d"
                    % (header, old_cnt, new_cnt, len(old_lines), len(new_lines))
                )
            cur = lines[i]
            i += 1
            if cur.startswith("\\ No newline"):
                raise ValueError(
                    "hunk %s uses a '\\ No newline at end of file' marker; bundles without a "
                    "final newline are not supported" % header
                )
            prefix, body = cur[:1], cur[1:]
            if prefix == " ":
                old_lines.append(body)
                new_lines.append(body)
            elif prefix == "-":
                old_lines.append(body)
            elif prefix == "+":
                new_lines.append(body)
            elif cur == "":
                # Empty context line in a hand-written diff is treated as context.
                old_lines.append("")
                new_lines.append("")
            else:
                raise ValueError("unexpected diff line at hunk %r: %r" % (header, cur))
        # A body longer than declared means the patch is malformed (or a hunk was
        # silently cut in half by a header-looking line).
        if i < len(lines):
            nxt = lines[i]
            looks_like_body = nxt[:1] in (" ", "+", "-")
            looks_like_header = nxt.startswith("--- ") or nxt.startswith("+++ ")
            if looks_like_body and not looks_like_header:
                raise ValueError(
                    "hunk %s declares %d old / %d new lines but has extra body lines: %r"
                    % (header, old_cnt, new_cnt, nxt)
                )
        hunks.append({
            "header": header,
            "old_start": old_start,
            "old": old_lines,
            "new": new_lines,
        })
    if not hunks:
        raise ValueError("no hunks found in reference patch")
    return hunks


def find_unique(work, block):
    if not block:
        return []
    n = len(block)
    matches = []
    for i in range(0, len(work) - n + 1):
        if work[i:i + n] == block:
            matches.append(i)
    return matches


def adapt(pristine_text, reference_patch):
    hunks = parse_hunks(reference_patch)
    # split/join on "\n" (not splitlines) so the final newline state is preserved
    work = pristine_text.split("\n")
    last_end = 0
    for idx, hunk in enumerate(hunks, 1):
        old_block = hunk["old"]
        if not old_block:
            raise ValueError(f"hunk {idx} has no old block: {hunk['header']}")
        matches = find_unique(work, old_block)
        if len(matches) != 1:
            raise ValueError(
                f"hunk {idx} anchor not unique: {len(matches)} match(es) "
                f"for {hunk['header']} (old block lines={len(old_block)}). "
                "Upstream changed this block; review manually."
            )
        pos = matches[0]
        if pos < last_end:
            raise ValueError(
                f"hunk {idx} {hunk['header']} applies at line {pos + 1}, before the end of "
                f"the previous hunk (line {last_end + 1}); hunks must apply in file order "
                "and may not overlap"
            )
        work[pos:pos + len(old_block)] = hunk["new"]
        last_end = pos + len(hunk["new"])
    patched_text = "\n".join(work)
    return patched_text, hunks


def load_manifest(path):
    if path.exists():
        return json.loads(path.read_text(encoding="utf-8"))
    return {"schema": 1, "current": None, "versions": []}


def update_manifest(manifest_path, entry, set_current):
    manifest = load_manifest(manifest_path)
    previous = {v.get("version"): v for v in manifest.get("versions", [])}
    if entry["version"] in previous and previous[entry["version"]].get("status"):
        # never silently resurrect or downgrade a reviewed status
        entry["status"] = previous[entry["version"]]["status"]
    versions = [v for v in manifest.get("versions", []) if v.get("version") != entry["version"]]
    versions.append(entry)
    versions.sort(key=lambda v: rc.version_key(v["version"]))
    manifest["versions"] = versions
    if set_current:
        manifest["current"] = entry["version"]
    rc.atomic_write_text(manifest_path, rc.dump_json(manifest))


def main():
    ap = argparse.ArgumentParser(description="Anchor-based patch adapter")
    ap.add_argument("--pristine", required=True)
    ap.add_argument("--from-patch", required=True)
    ap.add_argument("--version", required=True)
    ap.add_argument("--out-dir", default=None)
    ap.add_argument("--manifest", default=str(rc.ROOT / "patches" / "MANIFEST.json"))
    ap.add_argument("--expect-sha", default=None)
    ap.add_argument("--self-check", action="store_true")
    ap.add_argument("--update-manifest", action="store_true")
    ap.add_argument("--set-current", action="store_true")
    ap.add_argument("--no-manifest", action="store_true")
    ap.add_argument("--force", action="store_true",
                    help="overwrite existing files in the output directory")
    args = ap.parse_args()

    # Validate everything that can fail before a single byte is written.
    rc.version_key(args.version)

    pristine_path = pathlib.Path(args.pristine)
    patch_path = pathlib.Path(args.from_patch)
    if not pristine_path.is_file():
        raise SystemExit(f"pristine not found: {pristine_path}")
    if not patch_path.is_file():
        raise SystemExit(f"reference patch not found: {patch_path}")

    pristine_bytes = pristine_path.read_bytes()
    pristine_text = rc.read_lf_text(pristine_path, "pristine bundle")
    reference_patch = rc.read_lf_text(patch_path, "reference patch")

    patched_text, hunks = adapt(pristine_text, reference_patch)
    patched_bytes = patched_text.encode("utf-8")
    new_patch = rc.make_patch_text(pristine_text, patched_text)
    orig_sha = rc.sha256_bytes(pristine_bytes)
    patched_sha = rc.sha256_bytes(patched_bytes)
    patch_sha = rc.sha256_bytes(new_patch.encode("utf-8"))

    if args.self_check:
        expected = pathlib.Path(rc.ROOT / "patches" / args.version / "patched.mjs")
        if not expected.is_file():
            raise SystemExit(f"self-check expected patched bundle missing: {expected}")
        expected_sha = rc.sha256_file(expected)
        if patched_sha != expected_sha:
            raise SystemExit(f"self-check FAILED: regenerated={patched_sha} expected={expected_sha}")
        print(f"self-check PASS: {len(hunks)} hunks, patched sha {patched_sha}")

    if args.expect_sha and patched_sha != args.expect_sha:
        raise SystemExit(f"expected-sha FAILED: generated={patched_sha} expected={args.expect_sha}")

    out_dir = pathlib.Path(args.out_dir) if args.out_dir else rc.ROOT / "patches" / args.version
    patch_file = out_dir / rc.MONITOR_PATCH_NAME
    targets = [out_dir / "original.mjs", out_dir / "patched.mjs", patch_file]
    existing = [str(p) for p in targets if p.exists()]
    if existing and not args.force:
        raise SystemExit(
            "refusing to overwrite existing output (pass --force after reviewing): "
            + ", ".join(existing)
        )
    out_dir.mkdir(parents=True, exist_ok=True)
    rc.atomic_write_bytes(out_dir / "original.mjs", pristine_bytes)
    rc.atomic_write_bytes(out_dir / "patched.mjs", patched_bytes)
    rc.atomic_write_text(patch_file, new_patch)

    print(f"version   = {args.version}")
    print(f"hunks     = {len(hunks)}")
    print(f"original  = {orig_sha}")
    print(f"patched   = {patched_sha}")
    print(f"patch     = {patch_sha}")
    print(f"out       = {out_dir}")

    if args.update_manifest and not args.no_manifest:
        entry = {
            "version": args.version,
            "original_sha256": orig_sha,
            "patched_sha256": patched_sha,
            "patch_sha256": patch_sha,
            "patch": f"{args.version}/{rc.MONITOR_PATCH_NAME}",
            "tests": "tests/run-all.mjs",
            "adapter": "anchor-rebase-v1",
            "status": "supported",
        }
        update_manifest(pathlib.Path(args.manifest), entry, args.set_current)
        print(f"manifest  = {args.manifest}")

    print(
        f'install line: "{args.version} {orig_sha} {patched_sha} '
        f'$HERE/patches/{args.version}/{rc.MONITOR_PATCH_NAME}"'
    )


if __name__ == "__main__":
    try:
        main()
    except SystemExit:
        raise
    except Exception as exc:
        print(f"ADAPTER FAILED: {exc}", file=sys.stderr)
        sys.exit(1)
