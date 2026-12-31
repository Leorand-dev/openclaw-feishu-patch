# Release conventions

Every change to this repository ships as a **release**. Editing files on `main`
without a release is not a ship: a change counts as shipped only when it has a
bumped patch version, a `v<version>` tag, a GitHub Release, a green CI run, and
— when the bundles changed — the fleet re-patched and verified.

## Versioning

- The current patch release is v5.24, with **28 supported builds** and
  `2026.12.24` current. 12.24 is a runtime-changing upstream step centred on tenant-token
  handling and CardKit request reliability: per-client tenant-token caches, replay-authority
  checks and one-time token-refresh retries for CardKit calls and message deletes; the
  monitor's card request layer is rewritten around a shared credential-owner-scoped token
  source. The channel bundle and supporting chunks only rename imports. 37 of the 43 prior
  monitor hunks re-anchor byte-exactly and six hunks around the token/CardKit layer are
  merged by hand, giving the monitor patch 45 hunks; the channel patch keeps its 9 hunks
  and byte-identical bytes. The reviewed retry policy, closed-window reopen and notice-lane
  behavior are unchanged.
- `patches/MANIFEST.json` -> `patch_version` is `major.minor` and is the release
  identity. It is independent of the supported upstream builds (`2026.11.1` …
  `2026.12.24`).
- Bump `minor` for every release (`5.5` -> `5.6` -> `5.7`). Bump `major` only when
  a previously supported build is dropped or the install path changes
  incompatibly.
- Re-anchoring the same change set onto a new upstream build is a normal release.
- A docs/tooling-only release keeps the previous release's pristine/patched
  hashes; say so in the release notes instead of pretending the bundle moved.
- Never publish the same `patch_version` twice. If a release is wrong, bump the
  version and release again.

## Checklist

1. **Adapt.** For a new upstream build:
   `python tools/adapt_patch.py --pristine <monitor.account-*.mjs> --from-patch patches/<previous>/feishu-tool-aggregation.patch --version <build> --out-dir patches/<build> --update-manifest --set-current`
   then the channel pair into `patches/<build>/channel.*` and re-run `tools/finalize.py`
   so the `channel` sub-entry is regenerated from the file pair.
2. **Bump** `patch_version` in `patches/MANIFEST.json`.
3. **Docs.** Keep `README.md` / `README.zh-CN.md` concise and digest-free: supported
   builds, installation, behaviour, verification, recovery and links to detail docs.
   Update `AGENTS.md`, `VERIFICATION.md` (needs a `## v<version> — …` section) and
   `FUNCTION-REFERENCE.md` with the exact build records. Hashes, hunk counts and
   assertion counts are checked mechanically in those detailed documents.
4. **Finalize.** `python tools/finalize.py` — it regenerates the installer blocks
   (`PATCH_VERSION`, `VERSIONS`, `UPGRADES`, `KNOWN_PATCHED`, `KNOWN_CHANNEL_PATCHED`),
   `patches/SHA256SUMS` and the root `SHA256SUMS`. It must run last after any
   doc/test/tool/bundle change.
5. **Gates** (all green before publishing):
   - `python tools/check_docs.py` -> `release checks OK`
   - `python tools/verify_patch.py --all=patches` -> `ALL_VERSIONS_APPLY_REVERSE_PASS: True`
    - `bash tools/selftest_install.sh` -> `SELFTEST ok=50 failed=0`
    - `node tests/run-all.mjs "$PWD/patches/<current>/patched.mjs"` -> `11/11 suites passed`
   - `bash -n install.sh` and `bash install.sh --version` shows the new version
6. **Publish.** Run the release pipeline (kept outside this repository): it builds the
   public tree from this one, validates both sums files and `check_docs.py` against that
   tree, pushes `main` and polls CI until the run finishes.
7. **Tag and Release.** After CI is green:
   `gh release create v<version> --target main --title "v<version> — <headline>" --notes-file <notes.md>`
   The tag is `v<patch_version>` and points at the release commit.
8. **Deploy.** Patch the generation directory the gateway resolves, restart only
   with no turn in flight, verify, then mark the build deployed in
   `patches/HISTORY.json` and publish that metadata change as the next release
   step (or fold it into the same release when known up front).

## Release notes

The GitHub Release body is the update introduction only. Keep it to what changed upstream
(or "no bundle change" for docs/tooling releases) and why the patch re-anchored. Do not
include verification or CI results, deployment status, host details, supported-build
tables, install commands or download information. Those belong in the repository's
verification docs or the internal deploy record. A short Chinese summary is optional.

## Tags

- Tag name: `v<patch_version>` (for example `v5.6`).
- A published tag is immutable: never move, force-push or delete it. A fix after
  the tag is a new version and a new Release.
- Docs-only commits after a tag stay on `main` and are covered by the next
  release; they must not carry a new tag of their own.
- If client visual acceptance is confirmed after the release, record it in the
  main-branch verification docs and update the GitHub Release body in place; never
  move the tag. This is a docs-only follow-up, not a new patch release.
- **Single exception — desensitisation.** If local identifiers ever reach the
  history, the history may be rewritten and the tags recreated *once*, and only
  with all of: a pre-scrub bundle archived outside this repository, a
  full-history scan that comes back clean, and a note in `VERIFICATION.md`.
  Every other reason to move a tag stays forbidden.

## Deploy rails

- Patch the plugin directory `openclaw plugins list --json` resolves (the
  `…__openclaw-generation__g-<hash>` copy), never a stale sibling copy.
- Restart only when no turn is in flight (open streaming card / recent
  `Started streaming`); a restart mid-answer loses the reply.
- Keep the `.monitor.backup-*.mjs` / `.channel.backup-*.mjs` pair; `--rollback`
  restores it.
- Verify on every host: `status=patched version=<build>`, monitor and channel
  hashes, `systemctl`/`launchctl` state, health `200`, `NRestarts=0`.

## Safety rails

- Fill `482`, `485`, `36`
  and `50` from the final suite list and gate output before publishing.
  Synchronize current hash/hunk tables in the detailed release documents from the
  final manifest and reviewed artifacts; do not copy them into either README.
  Preserve versioned historical hashes and test facts, including v5.18's 445 static
  checks, 448 executed assertions, 10 suites and 34 installer cases.
- Keep service-management and health-probe stubs active throughout installer self-tests,
  including Darwin. Test commands must never reach a real gateway service.
- A two-file install or rollback uses staged, validated outputs and compensation for a
  failed second replacement. Compensation can fail. Report the actual remaining state
  and retain recovery material. Do not describe the pair as an atomic transaction.
- Keep local regression results, deployment health and real Feishu acceptance separate.
  Visual acceptance has not been recorded for v5.24; the v5.20 confirmation on
  2026-12-24 is not carried forward. Do not carry any confirmation forward to future
  releases or changed client layouts.
- Never put the GitHub PAT in command text; read it from the local secret file.
- Release notes, tags, commit messages and repo docs must not contain local host information:
  scan them before publishing (see the workspace conventions document).  Fixing a
  published body with `gh release edit <tag> --notes-file <clean.md>` never moves the tag, so
  a bad body is corrected in place instead of re-tagging.
- `install.sh` must stay bash 3.2 compatible (macOS `/bin/bash`).
- Docs are CRLF, bundles are LF; `tools/finalize.py` fails on a CRLF bundle.
- A target whose SHA-256 is unknown is refused, never patched on a best-effort
  basis. Reinstall the plugin (restores `dist/`) and re-run the installer.

## 中文速查

- **每次更新都要发版**：改 `patch_version` → 更新文档 → `finalize.py` → 过门禁 →
  推 `main` → 打 `v<版本>` tag 并写 Release → 部署 → 在 `HISTORY.json` 标记已部署。
- 只改文档/工具时补丁字节与上一版相同，Release 里写明“字节未变”，不要静默改 `main`。
- 视觉验收确认晚于 tag 时，只在 `main` 的验证文档和 GitHub Release 正文中补记，绝不移动 tag。
- tag 一旦发布不再移动；发现问题就涨版本重发。
- Release 说明只写更新介绍：上游改了什么、补丁为何重锚（或说明无 bundle 变化），可附简短中文摘要；
  不写验证或 CI 结果、部署状态、主机信息、支持的 build 表、安装命令或下载信息。
- 部署只打网关实际加载的那个 generation 目录；有回合在进行时不要重启；每台都要留 pristine 备份。
