<div align="center">

# openclaw-feishu-patch

**One streaming card per turn — for the OpenClaw Feishu channel plugin**

[![verify-patch](https://github.com/Leorand-dev/openclaw-feishu-patch/actions/workflows/verify.yml/badge.svg)](https://github.com/Leorand-dev/openclaw-feishu-patch/actions/workflows/verify.yml)
&nbsp;·&nbsp; **English** · [简体中文](README.zh-CN.md)

Current patch version: **v5.10** (target build 2026.12.10).

Developed by **微智实验室** using **MiniMax M4**.

</div>

---

## Contents

- [What you get](#what-you-get)
- [Quick start](#quick-start)
- [Supported builds](#supported-builds)
- [The card](#the-card)
- [Behaviour highlights](#behaviour-highlights)
- [Version notes](#version-notes)
- [Verification](#verification)
- [Installer reference](#installer-reference)
- [Repository layout](#repository-layout)
- [Guardrails and limits](#guardrails-and-limits)
- [Rollback](#rollback)
- [Documentation](#documentation)
- [License](#license)

## What you get

- **One card per turn.** The answer, the tool panel, the status line and every folded
  outbound notice live in a single streaming CardKit 2.0 card — no recalled messages,
  no duplicate bubbles, no tool results posted as separate messages.
- **A status line that never reflows.** `⏳` prewarm → `🔧 N 个工具 · 12s` →
  `✍️ 生成回复中…` → green `✅ 完成 · N 个工具 · 2m03s`; a failed reply writes a red
  `⚠️ 回复失败`.
- **A collapsed tool panel.** `🧾 过程记录 · N` shows what ran and what it touched, with
  outcome chips (`✅` / `⏳` / `❌ exit 2`), durations and `并行 ×N` fan-out. Rows are code
  spans, truncated and credential-redacted.
- **Answer-only content.** Reasoning goes to the panel (`💭 思考`), commentary to the
  progress line (`💬 …`); neither can reach `#content`.
- **Outbound text folded in.** Notice-lane sends (yield acknowledgments, cron/announce
  output, agent `message` sends) are written into the card's `#notice` element instead of
  becoming their own message.
- **Late answers never overwrite.** A final payload that arrives after the card was closed
  is appended as a labelled `📎 补充` supplement.
- **Build-pinned and hash-verified.** The installer refuses any bundle it was not reviewed
  against: no fuzzy patching, no new Feishu config keys, no credentials in this repository.

> [!NOTE]
> This repository ships the patch, the installer and the tests. It does **not** redistribute
> the upstream plugin bundle.

## Quick start

Requirements: Linux/macOS (or WSL), `bash`, `patch`, `sha256sum` or `shasum`.

```sh
TARGET=$(ls ~/.openclaw/npm/projects/*/node_modules/@openclaw/feishu/dist/.setup/monitor.account-*.mjs | head -1)
./install.sh --check "$TARGET"      # status=pristine | patched | unknown
./install.sh "$TARGET"              # backup → patch → verify hash → atomic replace
systemctl --user restart openclaw-gateway.service
```

The installer prints the backup path and the patched SHA-256, verifies the post-patch hash
and restores the backup if anything fails. `--check` never touches the target.

> [!IMPORTANT]
> **Patch the copy the gateway actually loads.** An upgraded host keeps several plugin
> directories (`openclaw-feishu-…` and `openclaw-feishu-…__openclaw-generation__g-<hash>`);
> only the generation copy that `openclaw plugins list --json` resolves is loaded. On a host
> without the CLI, use the generation directory the gateway recorded in
> `~/.openclaw/state/openclaw.sqlite`.

## Supported builds

The installer selects a patch by the target's **SHA-256** — never by the version string.

| item | 2026.11.1 | 2026.11.2 / 2026.11.3 | 2026.11.5 | 2026.11.6 | 2026.11.7 | 2026.11.9 | 2026.11.10 | 2026.11.12 | 2026.11.13 | 2026.12.1 | 2026.12.3 / 2026.12.4 | 2026.12.5 | 2026.12.6 | 2026.12.7 | 2026.12.10 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| plugin build | `2026.11.1` | `2026.11.2`, `2026.11.3` | `2026.11.5` | `2026.11.6` | `2026.11.7` | `2026.11.9` | `2026.11.10` | `2026.11.12` | `2026.11.13` | `2026.12.1` | `2026.12.3`, `2026.12.4` | `2026.12.5` | `2026.12.6` | `2026.12.7` | `2026.12.10` |
| pristine SHA-256 | `6dbfa74bcad154b68d206f7d54883b8679a3b308332954a29f2d0f91af7bddb7` | `44f6d50f1fe6dbfa9cfb12aef47e954589391929721d985deb2ecf976de4aab6` | `8d5cfbd6d9baf330da775a20850de522e62802d211d43f8af91f5063266d9e07` | `36a2c58e4e0b8887e372cf881321c4c0c876a35e9039f5b6b72326122d29517c` | `1bee687d4849b1628d536ee8490f66b6ae761d2bfc980fd24ffaa53a4259d74e` | `359a1e8eb4e072a0f6cccd3f0b7cb63a4cec4194d678e87c286737a4bab5b880` | `b29209583f72f4469788834539de9a28c7ecef4f2366c82da95b1a7760a75cdc` | `b29209583f72f4469788834539de9a28c7ecef4f2366c82da95b1a7760a75cdc` | `fc492c8c6d931114832958dca857a7c95c2c9ae49384fafb4bf9cf042c67b327` | `edf7751f083494d54130cb2f0a8c53859e85bd0e28fa3348841cf599dbca2abf` | `40bb788ef026b58e6f6a9f5e99f31a5a6d0ba3c3df1b5434fd19acac705db6d6` | `f7b7a4e088c0ed9678281655c9ac6939dfa202ccdb4b2f7a82a116687160a972` | `ef377fc23399b307d57e4857a7c7710409a62772ad8886dc45676666bda0671e` | `cf423ac5003f8af67e35dc996b0b32ec6d05e9b1b1a01c87a0841c3c8f5d29b0` | `ce27ba40f42d2e868cd0bdec16ed3940dc3432badfb9700c17cccba3fa900709` |
| patched SHA-256 | `7a3f761d3e777d3ea7c0f85fea0387071e2c93f1b6f1c12e7e02c63f5e190385` | `4b9cd5df544d7b61117ea8aa92d7acaf5ae61fe958868dafc020bfb4ccacf8bd` | `1f8664856b41807d0cb6ea1e5fd723e8827f2671f6dd20d36cae1beba8511741` | `26ec3d85305d4ef663a8e1eca21b0264d9c7066502cdd4036a0d3677b890bc70` | `767edd9c76009cb3637a19d1ca9a464228230d67a43a2f20311677c345711c7f` | `5950060f43f4c3a2940c934992c500d182a5119495a23a658fbaa3744589c3bd` | `a6414dccf83a901c464e0403be0749e935ae8fc4432ce0e0e679a6e3209d1cfd` | `a6414dccf83a901c464e0403be0749e935ae8fc4432ce0e0e679a6e3209d1cfd` | `42d6eeff2298cc337cbdc9959f7541e540a2b6a9d20ce491b026727e709e39a7` | `c3e48c774467ca5cc973b2d68d34a3e6ce08d2996045cc794c98ef57264167f3` | `8c44b42bbeb07fb5a267f837b0a4286095aa6f4c6a0014093b82ee0d0e96ddd5` | `308234e3f75fc2c62fa28859584882a7c6f0abd6499edbf897b17401a3a9d49c` | `d45c4543f8a478ae446c64bbc7108aee0b8fd8e830d1484f3a71f928adc917e8` | `04805f04ecf49ce17f7ba06a132c717632efd7653c7286228c95be83b6052268` | `367690efa1081275250864844dd3ce265ee365cc40e852b047967570dbf94107` |
| patch SHA-256 | `eefa7bafcf3ef7c88ac88d57edfb6f72fdd56c45d51d94c74e8f7716bdc55205` | `4490aa98f77e8d079029bbf109c2b53368b700106887e5761c8c07831dc5d4a1` | `bafa7710672a7d3365429c5156998c21446fa8dd8932e3e71663037139bfaf8b` | `a555ec48ace3ca02bf5f34bc32a3f30fbcc5c40172f5c04d82b114e4d18ab9ec` | `e70e3b4b7b80f9e30021c1f021a20a46a70f1d0a275d368cfa3348dabcb7500e` | `c3306abdc9a480ea9d0eed450c201116ef94b9ba4a69c8378e8f1cc2bb71120d` | `74e1d5d0d28a9e202af733eb495b887dcc03e61067ee943ded664c1756fc9f26` | `74e1d5d0d28a9e202af733eb495b887dcc03e61067ee943ded664c1756fc9f26` | `eb0542d94e1568b3f55d27d62c70d8dcf5552c03190773199a92ceaad2d2f49a` | `9c9d588eb6cc28b42494b56bbd266b944d445c987bd183e65fc4f162eeae87ec` | `92c499761164500937cdc0c8a86ecd07d51860b4130528705599ef582672cffa` | `886d3b5735a53554361315008fa3a0201e615414f6df4463677af39be8e98e2e` | `4bd9aee717044394820444a55c694e3f80f9f2536ed0dd805268ada743e64c38` | `adbc528dcf741bae2b99e44bc7c140f2a88ecff076dae7ab93bdedea774742e2` | `1becd1049b441a9b72e0376240ad94e4e1d2354183b7ea575eb57d0eda0d56be` |
| patch hunks | 32 | 32 | 31 | 31 | 32 | 32 | 35 | 35 | 41 | 41 | 41 | 41 | 41 | 41 | 41 |
| test assertions | 442 | 442 | 442 | 442 | 442 | 442 | 442 | 442 | 442 | 442 | 442 | 442 | 442 | 442 | 442 |

- `2026.11.2` and `2026.11.3` share one bundle; `2026.11.12` reuses the `2026.11.10` patch
  bytes; `2026.12.4` ships byte-identical monitor **and** channel bundles to `2026.12.3` and
  reuses those patch bytes in its own version directory; `2026.12.5` ships its own bundle
  (renamed chunks plus the 12.4 comment-thread `senderReplyText` fix) and carries its own
  re-anchored patch; `2026.12.6` refactored the reply dispatcher (delivery object
  extracted, two new reply options) and needed nine anchors adjusted by hand;
  re-anchored patch; `2026.12.7` merged the delivery chunk into `chat-*.mjs` and
  added send/read authority capture, and still needed no anchor edits; `2026.11.8` is
  not vendored.
- **In-place upgrade.** A host that still carries an older patched bundle is upgraded from
  the newest `.monitor.backup-*.mjs` whose hash equals the pristine build
  (`patches/HISTORY.json` → the installer's `KNOWN_PATCHED` block). If no pristine backup is
  left, reinstall the plugin — that restores `dist/` as pristine — and run the installer again.
- Hosts still on `2026.10.10` must upgrade the plugin first; this release has no 10.10 entry.

## The card

```text
[header]                          optional title + template
  ① markdown #content             answer only (no status line, no thinking)
  ② markdown #progress            one stable status line:
                                  ⏳ 预热行（随机）/ 🔧 N 个工具 · 12s /
                                  ✍️ 生成回复中… / ✅ 完成 · N 个工具 · 2m03s
  ③ markdown #notice              folded outbound notices (💬/⏳ HH:MM …), newest 4 lines
  ④ hr #divider                   the only horizontal rule
  ⑤ collapsible_panel             collapsed 「🧾 过程记录 · N」
       markdown #detailspanel_body   groups + code-span tool rows
  ⑥ markdown #note                optional grey identity footer (no extra hr)
```

| # | element_id | type | content |
|---|---|---|---|
| 1 | `content` | markdown | the answer, streamed in |
| 2 | `progress` | markdown | one stable status line (`icon · count · elapsed`) |
| 3 | `notice` | markdown | folded outbound notices, newest 4 lines + fold line |
| 4 | `divider` | hr | the only horizontal rule |
| 5 | `detailspanel` | collapsible_panel | `🧾 过程记录 · N`, body `#detailspanel_body` |
| 6 | `note` | markdown | optional grey footer, only when there is one |

- **Prewarm.** The card is created in `onReplyStart` and one static `⏳` line (six reviewed
  variants, one random pick per turn) is written into `#progress`; it is cleared on the first
  token, reasoning chunk or tool event. No animation, no extra API calls.
- **Thinking.** Reasoning is written into the collapsed panel body as `💭 思考`; `#content`
  stays empty until the answer starts. A turn that produced no answer keeps a `💭 思考记录`
  panel, so the card is never blank.
- **Tool rows.** The panel prefers the structured `onToolStart` event (name + args) and
  derives one line per tool — `exec` → command, `read`/`edit` → path, `web_search` → query.
  Repeated identical calls merge as `×N`; rows beyond the newest 16 fold into
  `… 其余 N 次调用已折叠`.
- **Close.** The panel element is replaced once with the final groups; a turn with no tools
  and no reasoning deletes the panel and the divider, so a plain Q&A card has no empty panel.
- **Layout v3** (11.1/11.2/11.5/11.6/11.7) keeps the `💭 **Thinking**` blockquote in
  `#content` and a grey completion line; 11.9 and later use layout v4.

## Behaviour highlights

### v5.1 — outbound card policy

Agent-initiated outbound text (yield acknowledgments, cron/announce notices, the `message`
tool) goes through the channel bundle's `sendOutboundText()`. It uses a content heuristic
instead of `renderMode` alone: fenced code or a markdown table keeps the card, plain text
goes out as a rich-text post, and `renderMode: "raw"` never renders a card. The streaming
answer, the tool panel and the reply dispatcher are unchanged.

### v5.2 — one outbound gate

Every non-answer text the channel sends passes one gate instead of becoming its own message:
it is written into the turn's card as a grey `💬` line, and a card that was already closed is
reopened for the line. The gate is registered by the monitor bundle on `globalThis` and
consumed by the channel bundle, so it spans both patched files.

### v5.3 — notice lane, closed-card continuation, audit fixes

- **Notice lane.** Text on a lane the caller marked as a notice lane is folded into the
  turn's card. The channel bundle resolves the lane (`block` → `progress`, `final` → never,
  an explicit `never` → never, everything else → `notice`) and asks
  `globalThis.__feishuNoticeBusV2` (protocol version 2) before sending; the monitor bundle
  answers only for `progress`/`notice`, so a v5.2 channel is never folded. Keys are normalized
  (`chat:oc_x`, `feishu:chat:oc_x` and `oc_x` are one key) and account-scoped, so a DM never
  folds into a group card. Notices land in their own `#notice` element, keep the newest four
  lines, and are redacted, HTML-escaped and capped at 800 characters. A closed card is
  reopened, written and closed again; an expired or discarded card passes the text through.
- **Continue a closed card.** A final payload that arrives after the turn's card was closed
  is written into the same card — reopen, write, close — instead of opening a second one. An
  answer over the 26 KB card budget, an expired card or a discarded card falls back to a new card.
- **Audit fixes.** Redaction covers `-u/--user user:pass`, attached short flags (`-pSECRET`),
  separated short flags, `user:pass@host` and prose forms (`the password is …`, `认证 token 是 …`);
  `key` and `auth` joined the secret words. A verified tool summary that matches no known shape
  (`` `ls -la` ``) becomes a tool row instead of a standalone bubble. Element writes coalesce
  per element, a failed panel write is logged at error level, the content-replace breaker
  probes once after a 15 s cooldown instead of latching for the whole turn, and an expired card
  that cannot be deleted is closed instead of being left streaming.

### v5.4 — late answers, notice polish, write deadline, three pages

- **Late answers never overwrite.** A final payload that does not continue the delivered text
  is appended as a labelled `📎 补充` supplement instead of replacing `#content`.
- **Notice polish.** Folded notices carry a `HH:MM` stamp and a lane icon (`💬` notice,
  `⏳` progress), an identical notice is not stacked twice, more than four lines add
  `… 其余 N 条通知已折叠`, and the completion line reports `折叠 N 条通知`.
- **Write deadline and retries.** Cosmetic element writes get a 15 s deadline so a hung request
  cannot stall the card queue; a missing `#notice` element is created with a whole-element
  replace; a reopened card retries a transient close failure (`recloseAfterReopen()`).
- **Paging.** An answer that does not fit one card continues for up to three pages (66 KB)
  instead of two.
- **Installer.** Output is EPIPE-safe, `--rollback` restores the newest pristine backup
  (monitor and channel), `--restart` restarts the gateway with a health probe, `--version`
  prints the patch version, and `tools/selftest_install.sh` runs the whole install matrix.

### v5.5 — re-anchored to 2026.12.5

`@openclaw/feishu@2026.12.5` is the same change set on a moved bundle: upstream renamed the
content-hashed chunks, replaced the `parentPeer` ternary with a `peerId` variable, added
`parentId` to the ingress access context and started passing `senderReplyText` for comment
threads (the 12.4 comment bug). None of those lines touches a patch anchor, so the 41 monitor
hunks re-anchor uniquely and the 7 channel hunks are byte-identical to 12.4. The card, notice,
tool-panel and delivery paths are unchanged.

### v5.7 — re-anchored to 2026.12.6

`@openclaw/feishu@2026.12.6` refactors the reply dispatcher: the `delivery` object moved out
of the return value into a `const delivery = { … }` (one nesting level shallower), the
streaming-start backoff map moved into the channel chunk, `replyOptions` gained
`onPreparedAgentRunStart` / `onAgentRunTerminalOutcome` ahead of `onModelSelected`, and the
dispatcher parameters gained `sourceTarget`. Nine of the 41 anchors needed a one-time
adjustment (the moved block, the shallower indentation and the two new hooks); the other 32
matched byte-exactly. The change set is identical to v5.5: 1622 added and 82 removed lines,
no symmetric difference.

### v5.10 — re-anchored to 2026.12.10

`@openclaw/feishu@2026.12.10` renames two chunks (`channel-C3mooexS.mjs` →
`channel-BBYRIYnK.mjs`, `monitor-Dbx-niQv.mjs` → `monitor-B0IjhTzk.mjs`) and adds an
upstream streaming fix: `onAssistantMessageStart` now receives `assistantMessageIndex` and
records `snapshotBaseText.length` in a new `snapshotPrefixLengths` map, so a final payload
merges only the prefix that belongs to that assistant message.

That upstream change lands inside a patch anchor (hunk 16), so `tools/adapt_patch.py`
refuses the build. The reviewed v5.9 change set was rebased by hand instead: the six
upstream monitor edits were applied to the reviewed 2026.12.7 patched bundle with
exact-count assertions, and the result is the reviewed change set plus exactly the upstream
delta (`diff patched_12.7 patched_12.10` is identical to `diff original_12.7
original_12.10`). The channel patch is unchanged — 7 hunks, the same bytes — because both
channel edits are import lines outside every hunk.

Verified: `node --check` on both patched bundles, `tests/run-all.mjs` 10/10 suites and
0 failed (442 assertions executed) on the 2026.12.10 bundle, `tools/verify_patch.py`
forward and reverse byte-exact, `tools/check_docs.py` OK, `tools/selftest_install.sh` green.

### v5.8 — re-anchored to 2026.12.7

`@openclaw/feishu@2026.12.7` merges the `reply-delivery-result-*.mjs` chunk into
`chat-*.mjs`, renames the remaining chunks (`channel-C3mooexS`, `monitor-Dbx-niQv`) and adds
send/read authority capture (`captureFeishuSendAuthority`, `captureChannelReadAuthority`,
`resolveDirectPeerId`). The monitor delta is nine import-header lines and the channel delta
sixty-four lines, all outside the anchors: the 41 monitor and 7 channel hunks re-anchored
with zero manual edits, and the change set is byte-identical to v5.7 (1622 + 82 monitor
lines, 26 channel lines).

## Version notes

| build | what upstream changed | effect on the patch |
|---|---|---|
| `2026.11.1` | `mergeStreamingText()` removed, snapshot state reset in `onAssistantMessageStart` | re-anchored, 32 hunks |
| `2026.11.2` | `//#region` markers, chunk renames, unresolvable card actions are refused | same change set, re-anchored, 32 hunks |
| `2026.11.3` | package bump only — the monitor bundle is byte-identical to 11.2 | mirrored patch, no re-derivation |
| `2026.11.5` | helpers moved into the plugin SDK, `model-wait` progress lane added | re-derived, 31 hunks |
| `2026.11.6` | chunk renames, multiline slash commands keep line breaks | re-anchored, 31 hunks |
| `2026.11.7` | streaming-window reopen (`putElement()`), HTTP 400 card bodies parsed | every card write routed through `putElement()`, 32 hunks |
| `2026.11.9` | marker revert, `sendFeishuMessage()` extraction, durable-ingress handoff | re-anchored + **layout v4**, 32 hunks |
| `2026.11.10` | ingress drop/replay lifecycle, `performance.now()`, persistent replay guard | zero-conflict merge, 35 hunks |
| `2026.11.12` | identical bundle to 11.10 | mirrored patch |
| `2026.11.13` | dependency chunk filenames only | own bundle + channel patch, 41 + 7 hunks |
| `2026.12.1` | message-content helpers moved into the delivery chunk, `sendPostReply` → `sendTextReply` | every anchor shifted 77 lines, same 41 + 7 hunks |
| `2026.12.3` | topic-context hydration extracted, `resolveGroupName()` → `resolveGroupMetadata()`, inbound `turnAdoptionLifecycle` admission | all outside the hunks — re-anchored unchanged, 41 + 7 |
| `2026.12.4` | byte-identical monitor and channel bundles to 12.3 | same patch bytes, own version directory |
| `2026.12.5` | chunk renames, `peerId`/`parentPeer` refactor, `parentId`, comment-thread `senderReplyText` | all outside the hunks — re-anchored unchanged, 41 + 7 |
| `2026.12.6` | `delivery` object extracted to a const, backoff map moved into the channel chunk, two new `replyOptions` hooks, `sourceTarget` param | nine anchors adjusted by hand, same 41 + 7 change set |
| `2026.12.7` | `reply-delivery-result` chunk merged into `chat-*.mjs`, chunk renames, send/read authority capture | zero anchor edits, same 41 + 7 change set |

## Verification

```sh
sha256sum -c SHA256SUMS
cd tests && node run-all.mjs ../patches/2026.12.10/patched.mjs
python3 tools/check_docs.py
python3 tools/verify_patch.py --all=patches
```

Expected: `10/10 suites passed, 0 failed` on the 2026.12.10 / 2026.12.7 / 2026.12.6 /
2026.12.5 / 2026.12.3 / 2026.12.1 / 2026.11.13 bundles (442 assertions executed).
`2026.11.10` / `2026.11.12` run `7/10` with 442 assertions and three skipped suites (no channel
bundle next to a pre-v5.3 monitor bundle); the older builds run `6/10` with 191.
`tools/check_docs.py` counts 442 assertions statically and re-checks every documented hash,
hunk count and generated installer block.

CI (`.github/workflows/verify.yml`) fetches the pristine `@openclaw/feishu` tarball from npm
for every supported build, applies the patch forward and in reverse, compares the patched
SHA-256 with `patches/MANIFEST.json`, runs the installer matrix and the test suites.

## Installer reference

| flag | effect |
|---|---|
| `--check <target>` | report `status=pristine`, `patched` or `unknown`; never modifies the target |
| `--dry-run <target>` | validate the exact target without writing |
| `--rollback <target>` | restore the newest pristine backup (monitor and channel) |
| `--restart <target>` | apply the patch, then restart the gateway with a health probe |
| `--version` | print the patch version and the supported builds |

| exit code | meaning |
|---|---|
| `0` | success, including `--check` and `--dry-run` |
| `1` | usage error or unknown target |
| `2` | the patch does not apply, or a hash mismatch |
| `3` | another install holds the lock |
| `4` | the channel-bundle phase failed (the pre-flight runs before the monitor is touched, so nothing is modified) |
| `5` | `--restart` could not restart the gateway or the health probe failed |
| `6` | rollback or in-place upgrade is impossible (no pristine backup with a known hash) |

Safety rails:

- A lock directory `<target dir>/.monitor-install.lock` holds the owner pid and timestamp; a
  lock left by a killed process is reclaimed once its pid is gone or it is older than 15 minutes.
- Backups rotate: the newest three are kept, and the newest pristine copy is never pruned — it
  is both the rollback source and the in-place-upgrade source.
- A failed `patch` leaves no `.rej` / `.orig` files behind, and the target is only replaced
  after the post-patch hash matches.
- The patch file's own SHA-256 is verified before anything is written.

## Repository layout

```text
install.sh                     build-pinned installer (generated blocks are refreshed by tools/finalize.py)
patches/<version>/             per-build patch files (the public tree ships patches only)
patches/MANIFEST.json          supported builds, hashes, hunk counts, patch_version
patches/HISTORY.json           previously deployed patched builds → in-place upgrade
patches/UPGRADES.json          patch-to-patch upgrade deltas
patches/SHA256SUMS             checksums for the patch files
tests/                         10 suites, 442 static assertions + runtime probes
tools/finalize.py              regenerates patches, manifest, installer blocks and sums
tools/verify_patch.py          forward/reverse byte-exact verification
tools/adapt_patch.py           anchor adapter for re-deriving a patch on a new build
tools/check_docs.py            docs / installer / sums / history consistency gate
tools/selftest_install.sh      full install matrix
```

The internal release tree additionally keeps the reviewed `original.mjs` / `patched.mjs` pairs
so a patch can be regenerated and byte-verified; the public repository does not ship them.

## Guardrails and limits

- **Do not** apply this patch to a different plugin build: the installer refuses an unknown
  pristine hash, and you should report the actual hash instead of forcing it.
- **Do not** set new Feishu config keys — the behaviour is compiled into the patch.
- **Do not** restart the gateway mid-turn; restart recovery can produce temporary standalone
  progress posts because no streaming card exists yet.
- A card's streaming window ends 10 minutes after creation: the first late write returns
  `200850` (`card streaming timeout`), later ones `300309` (`streaming mode is closed`). On
  11.7 and later the card-write layer reopens the card and retries once; do not add further
  retries for these codes.
- Plugin upgrades reinstall `dist/` and delete `.monitor.backup-*.mjs`, so the patch must be
  re-applied after every upgrade.
- A card lifecycle reload (plugin metadata change) can rewrite the prepared monitor artifact
  and drop the patch; restore the `.monitor.backup-*` copy whose hash equals the pristine
  build and re-run the installer. An ordinary gateway restart does not trigger this.
- Tool aggregation applies to structured tool starts and the reviewed tool-summary shapes;
  errors, media payloads, narration and unknown shapes follow the normal delivery path.
- A deployment is only verified after one real Feishu tool turn: single card, `⏳` prewarm
  line, grey progress line, expandable `🧾 过程记录`, final `✅ 完成`, no residual loading.

## Rollback

```sh
TARGET=$(ls ~/.openclaw/npm/projects/*/node_modules/@openclaw/feishu/dist/.setup/monitor.account-*.mjs | head -1)
# The newest backup may be the previous patch; use the pristine copy --check reports.
PRISTINE_BACKUP=$(./install.sh --check "$TARGET" | sed -n 's/.*pristine_backup=\([^ ]*\).*/\1/p')
cp -p "$PRISTINE_BACKUP" "$TARGET"
systemctl --user restart openclaw-gateway.service
```

`./install.sh --rollback "$TARGET"` does the same in one step and leaves the target untouched
when no pristine backup exists.

## Documentation

| file | what it is |
|---|---|
| [`AGENTS.md`](AGENTS.md) | agent-facing runbook: preconditions, install, verify, guardrails |
| [`VERIFICATION.md`](VERIFICATION.md) | verification record: hashes, hunk counts, suite results, release notes |
| [`FUNCTION-REFERENCE.md`](FUNCTION-REFERENCE.md) | 中文功能备查：生命周期、常量、通知总线、排障 |
| [`RELEASING.md`](RELEASING.md) | 发布约定：版本号、门禁、tag + GitHub Release、部署纪律 |
| [`RELEASING.md`](RELEASING.md) | release conventions: versioning, gates, tag + GitHub Release, deploy rails |
| [`README.zh-CN.md`](README.zh-CN.md) | 简体中文版说明 |

## License

[MIT](LICENSE) © 2026 Leorand-dev
