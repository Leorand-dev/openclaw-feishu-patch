#!/usr/bin/env python3
"""Standalone unified-diff applier/verifier (no git/patch available).

Parses a single-file unified diff (@@ -a,b +c,d @@ / context / - / + /
"\\ No newline at end of file"), applies it strictly with bounded offset search,
and reports per-hunk offsets.  Supports --reverse.

`--all=<repo>/patches` verifies every build declared in patches/MANIFEST.json
(currently 16 builds) and fails when the set of supported builds in the manifest
does not match the set of build directories on disk.  `--pins` additionally
requires every on-disk artifact to hash to the reviewed value recorded in the
out-of-tree trust anchor RELEASE-PINS.json.

Usage:
  python3 tools/verify_patch.py --file <patch> <base-file> <expected-output> [--reverse]
  python3 tools/verify_patch.py --all=<repo>/patches [--pins]
Exit code 0 = ok, 1 = mismatch/error, 2 = usage.
"""
import hashlib
import os
import pathlib
import re
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import release_common as rc  # noqa: E402

rc.require_python()


class DiffError(Exception):
    pass


def read_bytes(path):
    with open(path, 'rb') as f:
        return f.read()


def split_lines(data):
    """Return list of (content_bytes_without_nl, has_trailing_newline)."""
    out = []
    i = 0
    n = len(data)
    while i < n:
        j = data.find(b'\n', i)
        if j < 0:
            out.append((data[i:], False))
            break
        out.append((data[i:j], True))
        i = j + 1
    return out


HUNK_RE = re.compile(rb'^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@')


def parse_patch(data):
    raw = data.split(b'\n')
    if raw and raw[-1] == b'':
        raw.pop()
    hunks = []
    headers = []          # ('---'|'+++', name)
    malformed = []
    i = 0
    cur = None
    while i < len(raw):
        line = raw[i]
        if line.startswith(b'--- ') or line.startswith(b'+++ '):
            kind = line[:3].decode()
            headers.append((kind, line[4:].split(b'\t')[0].decode(errors='replace')))
            cur = None
            i += 1
            continue
        m = HUNK_RE.match(line)
        if m:
            old_start = int(m.group(1))
            old_cnt = int(m.group(2)) if m.group(2) is not None else 1
            new_start = int(m.group(3))
            new_cnt = int(m.group(4)) if m.group(4) is not None else 1
            cur = {'old_start': old_start, 'old_cnt': old_cnt,
                   'new_start': new_start, 'new_cnt': new_cnt,
                   'entries': [], 'header': line.decode(errors='replace')}
            hunks.append(cur)
            i += 1
            continue
        if cur is None:
            # preamble / unknown lines between files are tolerated
            i += 1
            continue
        if line.startswith(b'\\'):
            if not cur['entries']:
                malformed.append('No-newline marker with no preceding line in hunk ' + cur['header'])
            else:
                tag, content, _ = cur['entries'][-1]
                cur['entries'][-1] = (tag, content, True)
            i += 1
            continue
        if line.startswith(b'@'):
            malformed.append('second @@ on one hunk line: ' + line.decode(errors='replace'))
            cur = None
            i += 1
            continue
        if line[:1] == b' ':
            cur['entries'].append((' ', line[1:], False))
        elif line[:1] == b'-':
            cur['entries'].append(('-', line[1:], False))
        elif line[:1] == b'+':
            cur['entries'].append(('+', line[1:], False))
        elif line == b'':
            # blank line inside hunk (some editors strip the leading space): context, empty
            cur['entries'].append((' ', b'', False))
        else:
            malformed.append('unparseable line %d in hunk %s: %r' %
                             (i + 1, cur['header'], line[:80]))
        i += 1
    # validate declared counts against actual lines
    for h in hunks:
        o = sum(1 for t, _, _ in h['entries'] if t in ' -')
        n = sum(1 for t, _, _ in h['entries'] if t in ' +')
        if o != h['old_cnt']:
            malformed.append('%s: old count declared %d actual %d' % (h['header'], h['old_cnt'], o))
        if n != h['new_cnt']:
            malformed.append('%s: new count declared %d actual %d' % (h['header'], h['new_cnt'], n))
    return headers, hunks, malformed


def apply_diff(data, hunks, reverse=False, window=200):
    orig = split_lines(data)
    out = []
    pos = 0
    diags = []
    for idx, h in enumerate(hunks):
        old_start = h['new_start'] if reverse else h['old_start']
        old_seq = []   # (content, no_nl_marker)
        for tag, content, nonl in h['entries']:
            eff = tag
            if reverse:
                eff = {'+': '-', '-': '+', ' ': ' '}[tag]
            if eff in (' ', '-'):
                old_seq.append((content, nonl))
        expected = old_start - 1
        if expected < pos:
            raise DiffError('hunk %d: expected %d < already consumed %d (overlap)' %
                            (idx + 1, expected, pos))

        def matches(p):
            if p < 0 or p + len(old_seq) > len(orig):
                return False
            for k, (content, nonl) in enumerate(old_seq):
                oc, onl = orig[p + k]
                if oc != content:
                    return False
                # marker means: this line has no trailing newline
                if nonl and onl:
                    return False
                if not nonl and not onl:
                    return False
            return True

        lo = max(pos, expected - window)
        hi = min(len(orig) - len(old_seq), expected + window)
        found = None
        if matches(expected):
            found = expected
        else:
            for p in range(expected + 1, hi + 1):
                if matches(p):
                    found = p
                    break
            if found is None:
                for p in range(expected - 1, lo - 1, -1):
                    if matches(p):
                        found = p
                        break
        if found is None:
            raise DiffError('hunk %d %s: old text not found within +/-%d lines of line %d (actual file lines %d)' %
                            (idx + 1, h['header'], window, old_start, len(orig)))
        offset = found - expected
        out.extend(orig[pos:found])
        q = found
        for tag, content, nonl in h['entries']:
            eff = tag
            if reverse:
                eff = {'+': '-', '-': '+', ' ': ' '}[tag]
            if eff == ' ':
                out.append(orig[q])
                q += 1
            elif eff == '-':
                q += 1
            else:
                out.append((content, not nonl))
        pos = q
        diags.append({'hunk': idx + 1, 'header': h['header'], 'expected_line': old_start,
                      'applied_at': found + 1, 'offset': offset,
                      'fuzz': 'no' if offset == 0 else 'offset %+d' % offset})
    out.extend(orig[pos:])
    data_out = b''.join(c + (b'\n' if nl else b'') for c, nl in out)
    return data_out, diags


def sha(data):
    return hashlib.sha256(data).hexdigest()


def run_one(patch_path, base_path, expected_path, reverse=False):
    patch_data = read_bytes(patch_path)
    headers, hunks, malformed = parse_patch(patch_data)
    print('patch: %s' % patch_path)
    print('  headers: %s' % ', '.join('%s %s' % h for h in headers))
    print('  hunk_count: %d' % len(hunks))
    print('  no_newline_markers: %d' % patch_data.count(b'\n\\ No newline'))
    print('  crlf_in_patch: %s' % ('yes' if b'\r\n' in patch_data else 'no'))
    print('  malformed: %s' % (malformed if malformed else 'none'))
    base = read_bytes(base_path)
    expected = read_bytes(expected_path)
    try:
        result, diags = apply_diff(base, hunks, reverse=reverse)
    except DiffError as e:
        print('  APPLY FAILED: %s' % e)
        return False
    for d in diags:
        print('  hunk %2d %-28s expected_line=%-5d applied_at=%-5d offset=%+d%s' %
              (d['hunk'], d['header'].split('@@')[1].strip() if '@@' in d['header'] else '',
               d['expected_line'], d['applied_at'], d['offset'],
               '' if d['offset'] == 0 else '   <-- OFFSET'))
    same = result == expected
    print('  base_sha256:     %s' % sha(base))
    print('  result_sha256:   %s' % sha(result))
    print('  expected_sha256: %s' % sha(expected))
    print('  BYTE_EXACT_ROUNDTRIP: %s' % ('PASS' if same else 'FAIL'))
    if not same and len(result) == len(expected):
        for i, (a, b) in enumerate(zip(result, expected)):
            if a != b:
                print('  first_byte_diff_at: %d result=%r expected=%r'
                      % (i, result[max(0, i - 40):i + 40], expected[max(0, i - 40):i + 40]))
                break
    ok = same and not malformed
    return ok


def _check_bundle_pair(all_ok, label, patch, orig, patched):
    print('-' * 78)
    print(label)
    fwd = run_one(patch, orig, patched, reverse=False)
    print('-' * 78)
    rev = run_one(patch, patched, orig, reverse=True)
    print('  %s FORWARD: %s  REVERSE: %s' % (label, 'PASS' if fwd else 'FAIL',
                                             'PASS' if rev else 'FAIL'))
    return all_ok and fwd and rev


def all_versions(repo_patches, use_pins=False):
    """Verify every build declared in patches/MANIFEST.json (currently 16 builds).

    The manifest is authoritative: a supported build whose directory or patch
    file is missing, and a build directory that the manifest does not list, are
    both failures.  Builds that ship no bundle pair must be declared in
    release_common.MIRRORED and must carry byte-identical patch files.
    """
    repo_patches = str(repo_patches)
    manifest_path = os.path.join(repo_patches, 'MANIFEST.json')
    if not os.path.isfile(manifest_path):
        print('MANIFEST.json not found under %s' % repo_patches)
        return False
    with open(manifest_path, encoding='utf-8') as fh:
        import json as _json
        manifest = _json.load(fh)
    supported = [v for v in manifest.get('versions', []) if v.get('status') == 'supported']
    if not supported:
        print('MANIFEST.json declares no supported versions')
        return False
    supported_names = [v['version'] for v in supported]

    on_disk = set()
    for name in sorted(os.listdir(repo_patches)):
        d = os.path.join(repo_patches, name)
        if os.path.isdir(d) and os.path.isfile(os.path.join(d, 'original.mjs')) \
                and os.path.isfile(os.path.join(d, 'patched.mjs')):
            on_disk.add(name)

    all_ok = True
    missing = [v for v in supported_names if v not in on_disk and v not in rc.MIRRORED]
    extra = sorted(on_disk - set(supported_names))
    if missing:
        print('MISSING build directories for supported versions: %s' % ', '.join(missing))
        all_ok = False
    if extra:
        print('UNEXPECTED build directories not declared as supported: %s' % ', '.join(extra))
        all_ok = False

    pins = None
    if use_pins:
        pins_path = os.path.join(os.path.dirname(os.path.abspath(repo_patches)), 'RELEASE-PINS.json')
        try:
            pins = rc.load_pins(pins_path)
        except SystemExit as exc:
            print('PINS ERROR: %s' % exc)
            return False
        if pins is None:
            print('PINS MISSING: %s (run python3 tools/pin_release.py --accept after review)'
                  % pins_path)
            return False
        if str(pins.get('patch_version')) != str(manifest.get('patch_version')):
            print('PINS patch_version %s != MANIFEST patch_version %s'
                  % (pins.get('patch_version'), manifest.get('patch_version')))
            all_ok = False

    patch_bytes_by_version = {}
    for entry in supported:
        ver = entry['version']
        d = os.path.join(repo_patches, ver)
        print('=' * 78)
        print('VERSION %s' % ver)
        print('-' * 78)
        patch = os.path.join(d, rc.MONITOR_PATCH_NAME)
        if not os.path.isfile(patch):
            print('  MISSING canonical patch file: %s' % patch)
            all_ok = False
            continue
        patch_bytes_by_version[ver] = read_bytes(patch)

        orig = os.path.join(d, 'original.mjs')
        patched = os.path.join(d, 'patched.mjs')
        if os.path.isfile(orig) and os.path.isfile(patched):
            all_ok = _check_bundle_pair(all_ok, 'MONITOR bundle', patch, orig, patched)
        elif ver in rc.MIRRORED:
            source = rc.MIRRORED[ver]
            src_patch = os.path.join(repo_patches, source, rc.MONITOR_PATCH_NAME)
            if not os.path.isfile(src_patch):
                print('  mirror source patch missing: %s' % src_patch)
                all_ok = False
            elif read_bytes(src_patch) != patch_bytes_by_version[ver]:
                print('  mirrored patch differs from %s' % src_patch)
                all_ok = False
            else:
                print('  mirrored build: patch bytes identical to %s' % source)
        else:
            print('  no bundle pair and not declared in MIRRORED')
            all_ok = False

        c_orig = os.path.join(d, 'channel.original.mjs')
        c_patched = os.path.join(d, 'channel.patched.mjs')
        c_patch = os.path.join(d, rc.CHANNEL_PATCH_NAME)
        if os.path.isfile(c_orig) and os.path.isfile(c_patched) and os.path.isfile(c_patch):
            all_ok = _check_bundle_pair(all_ok, 'CHANNEL bundle (outbound policy)',
                                        c_patch, c_orig, c_patched)

        # manifest <-> disk hash agreement
        for key, path in (('original_sha256', orig), ('patched_sha256', patched),
                          ('patch_sha256', patch)):
            if os.path.isfile(path):
                got = sha(read_bytes(path))
                if got != entry.get(key):
                    print('  MANIFEST %s mismatch: disk=%s manifest=%s'
                          % (key, got, entry.get(key)))
                    all_ok = False

        if pins is not None:
            pinned = pins.get('builds', {}).get(ver)
            if pinned is None:
                print('  PINS: build %s is not pinned' % ver)
                all_ok = False
                continue
            for key, path in (('original_sha256', orig), ('patched_sha256', patched),
                              ('patch_sha256', patch)):
                if os.path.isfile(path):
                    got = sha(read_bytes(path))
                    if got != pinned.get(key):
                        print('  PINS %s mismatch: disk=%s pinned=%s'
                              % (key, got, pinned.get(key)))
                        all_ok = False
            channel = entry.get('channel')
            if channel:
                pinned_channel = pinned.get('channel') or {}
                for key, path in (('original_sha256', c_orig), ('patched_sha256', c_patched),
                                  ('patch_sha256', c_patch)):
                    if os.path.isfile(path):
                        got = sha(read_bytes(path))
                        if got != pinned_channel.get(key):
                            print('  PINS channel %s mismatch: disk=%s pinned=%s'
                                  % (key, got, pinned_channel.get(key)))
                            all_ok = False

    print('=' * 78)
    print('ALL_VERSIONS_APPLY_REVERSE_PASS: %s' % all_ok)
    return all_ok


if __name__ == '__main__':
    args = sys.argv[1:]
    reverse = '--reverse' in args
    args = [a for a in args if a != '--reverse']
    use_pins = '--pins' in args
    args = [a for a in args if a != '--pins']
    if len(args) == 1 and args[0].startswith('--all='):
        sys.exit(0 if all_versions(args[0][len('--all='):], use_pins=use_pins) else 1)
    if len(args) == 1 and os.path.isdir(args[0]):
        # convenience: --all <patches dir>
        sys.exit(0 if all_versions(args[0], use_pins=use_pins) else 1)
    if len(args) != 3:
        print(__doc__)
        sys.exit(2)
    ok = run_one(args[0], args[1], args[2], reverse=reverse)
    sys.exit(0 if ok else 1)
