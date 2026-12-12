# Agent instructions — openclaw-feishu-patch

This repository installs a build-pinned patch for the OpenClaw Feishu channel
plugin. Use these steps when a user asks you to install, verify or roll back the
patch.

Current patch version: **v5.10** (target build 2026.12.10).

## Preconditions

- Target plugin build must be **`@openclaw/feishu@2026.11.1`**,
  **`@openclaw/feishu@2026.11.2`**, **`@openclaw/feishu@2026.11.3`** (11.3 ships
  the same monitor bundle as 11.2, so it uses the 11.2 patch bytes),
  **`@openclaw/feishu@2026.11.5`**, **`@openclaw/feishu@2026.11.6`**,
  **`@openclaw/feishu@2026.11.7`**, **`@openclaw/feishu@2026.11.9`**,
  **`@openclaw/feishu@2026.11.10`**, **`@openclaw/feishu@2026.11.12`** or
  **`@openclaw/feishu@2026.11.13`**, **`@openclaw/feishu@2026.12.1`**,
  **`@openclaw/feishu@2026.12.3`**, **`@openclaw/feishu@2026.12.4`**,
  **`@openclaw/feishu@2026.12.5`**, **`@openclaw/feishu@2026.12.6`** or
  **`@openclaw/feishu@2026.12.7`**, **`@openclaw/feishu@2026.12.10`** (11.12
  ships the byte-identical monitor bundle to 11.10 and reuses its patch bytes; 12.4
  ships the byte-identical monitor and channel bundles to 12.3 and reuses its patch
  bytes; 12.5 moves the bundle upstream without touching a patch anchor; each other
  build ships its own bundle and therefore its own re-anchored
  patch; 11.8 is not vendored).
- The target file is the installed monitor bundle:

  ```
  ~/.openclaw/npm/projects/*/node_modules/@openclaw/feishu/dist/.setup/monitor.account-*.mjs
  ```

- Required tools: `bash`, `patch`, `sha256sum` (or `shasum`).
- No credentials or network access to Feishu are needed for installation.
- The patch is content-only and uses CardKit 2.0 element APIs
  (`elements/{id}/content`, `elements/{id}` replace, `elements/{id}` delete); it
  does not use the legacy `status` element or
  `writeStatusContent`/`updateStatus` paths.
- Hosts still on 2026.10.10 must upgrade the plugin first; this release has no
  10.10 entry.

## Install

```sh
TARGET=$(ls ~/.openclaw/npm/projects/*/node_modules/@openclaw/feishu/dist/.setup/monitor.account-*.mjs | head -1)
./install.sh --check "$TARGET"
./install.sh "$TARGET"
```

Expected installer output (one of):

```
sha256: 7a3f761d3e777d3ea7c0f85fea0387071e2c93f1b6f1c12e7e02c63f5e190385   # 2026.11.1
sha256: 4b9cd5df544d7b61117ea8aa92d7acaf5ae61fe958868dafc020bfb4ccacf8bd   # 2026.11.2 / 2026.11.3
sha256: 1f8664856b41807d0cb6ea1e5fd723e8827f2671f6dd20d36cae1beba8511741   # 2026.11.5
sha256: 26ec3d85305d4ef663a8e1eca21b0264d9c7066502cdd4036a0d3677b890bc70   # 2026.11.6
sha256: 767edd9c76009cb3637a19d1ca9a464228230d67a43a2f20311677c345711c7f   # 2026.11.7
sha256: 5950060f43f4c3a2940c934992c500d182a5119495a23a658fbaa3744589c3bd   # 2026.11.9
sha256: a6414dccf83a901c464e0403be0749e935ae8fc4432ce0e0e679a6e3209d1cfd   # 2026.11.10 / 2026.11.12
sha256: 42d6eeff2298cc337cbdc9959f7541e540a2b6a9d20ce491b026727e709e39a7   # 2026.11.13
sha256: c3e48c774467ca5cc973b2d68d34a3e6ce08d2996045cc794c98ef57264167f3   # 2026.12.1
sha256: 8c44b42bbeb07fb5a267f837b0a4286095aa6f4c6a0014093b82ee0d0e96ddd5   # 2026.12.3 / 2026.12.4
sha256: 308234e3f75fc2c62fa28859584882a7c6f0abd6499edbf897b17401a3a9d49c   # 2026.12.5
sha256: d45c4543f8a478ae446c64bbc7108aee0b8fd8e830d1484f3a71f928adc917e8   # 2026.12.6
sha256: 04805f04ecf49ce17f7ba06a132c717632efd7653c7286228c95be83b6052268   # 2026.12.7
sha256: 367690efa1081275250864844dd3ce265ee365cc40e852b047967570dbf94107   # 2026.12.10
```

`./install.sh --rollback "$TARGET"` restores the newest pristine backup (monitor and
channel) and leaves the target untouched when no pristine backup exists;
`./install.sh --restart "$TARGET"` applies the patch and restarts the gateway with a health
probe (Linux) or prints the `launchctl` command (macOS). `tools/selftest_install.sh` runs the
whole install matrix locally.
Restart the OpenClaw gateway using the host's normal supervisor (for example
`systemctl --user restart openclaw-gateway.service`). Unknown builds are
refused. A host that still carries an older patched bundle is upgraded in place:
the installer finds the pristine copy in `.monitor.backup-*.mjs` (matched by
hash), patches that copy and replaces the target atomically. `patches/HISTORY.json`
lists the recognised previous patched builds; `tools/finalize.py` keeps it and
the installer's `KNOWN_PATCHED` block in sync.

## Verify

```sh
sha256sum -c SHA256SUMS
cd tests && node run-all.mjs "$TARGET"
```

You can inspect state without changing files:

```sh
./install.sh --check "$TARGET"
./install.sh --dry-run "$TARGET"
```

Expected: `10/10 suites passed, 0 failed` on the 2026.11.13 build and every later one
(2026.12.1 / 2026.12.3 / 2026.12.4 / 2026.12.5 / 2026.12.6 / 2026.12.7 / 2026.12.10), with
445 assertions executed; 2026.11.10/2026.11.12 run `7/10` with 290 assertions and three
skipped suites, the older builds `6/10` with 191. `tools/check_docs.py` counts 442 assertions
statically. On a pristine target of any supported build, `--check` reports
`status=pristine`; after installation it reports `status=patched`.

Optional mechanical check:

```sh
python3 tools/verify_patch.py --all=patches
python3 tools/check_docs.py
bash tools/selftest_install.sh
python3 tools/pin_release.py --check
```

## Card layout contract (layout v4 on 2026.11.9; older builds keep v3)

```
① markdown #content      answer only (no status line, no thinking)
② markdown #progress     one stable status line: 预热行（图标×文案随机组合）/ 🔧 N 个工具 · 12s /
                          ✍️ 生成回复中… / green ✅ 完成 · N 个工具 · 2m03s
③ markdown #notice       v5.3/v5.4: folded notices (💬/⏳ HH:MM …), newest 4 lines + fold line;
                          zero-width space until the first notice
④ hr #divider            the only horizontal rule
⑤ collapsible_panel      「🧾 过程记录 · N」, body #detailspanel_body
                          reasoning: 💭 思考; live: 🔧 执行中 + groups
                          close: final groups; no tools & no reasoning: deleted
⑥ markdown #note         optional grey identity footer (no extra hr)
```

- Tool rows prefer the structured `onToolStart` name/args pair; single-tool
  groups carry the tool name in the title, multi-tool groups prefix rows with
  the tool icon. Commands and paths are rendered as code spans, keeping their
  head/tail and redacting credential substrings.
- Assistant commentary is written to `#progress` as `💬 …`, never into
  `#content`.
- Reasoning (`isReasoning`) and commentary (`isCommentary`) reply payloads are
  refused by the delivery hook even if a channel enables those core lanes: a
  reasoning payload only feeds the `💭` panel preview, a commentary payload only
  writes the grey `💬` line. Neither may reach `#content`.
- On 2026.11.9 the reasoning text lives in the collapsed panel body, not in
  `#content`: `buildContentText` is answer-only, and a turn with no answer keeps
  a `💭 思考记录` panel so the card is never blank. A non-extending snapshot is
  written through the element replace endpoint and skips the throttle.
- Status-line shape is fixed (`icon · count · elapsed`); the running tool is
  only shown inside the panel, so the line does not reflow on every tool event.
  The completion line is green, a failed final reply writes a red
  `⚠️ 回复失败` line.

- Prewarm: write one static line into `#progress` once the card is ready — a
  random icon (⏳ and seven variants) combined with a random text (思考中... plus
  five variants), both picked per turn — and clear it (zero-width space) on the
  first token, reasoning chunk or tool event. Still no animation, no timer.
- Live panel updates must stay `PUT .../elements/detailspanel_body/content`; the
  final render replaces the whole `detailspanel` element (title with the tool
  count) with the final markdown body.
- Empty tool turns must not leave a visible panel (a reasoning-only turn keeps
  the thinking panel).
- A recognized tool row that cannot join a streaming card (background process, subagent
  turn, raw render mode, card already closed) is buffered instead of being posted as a
  standalone message: the row is counted and replayed into the next card that opens in the
  same turn. `replyOptions.suppressToolProgressMessages` is set to `true` while preview
  streaming is on, so core never posts its own per-tool progress message (with
  `renderMode=card` each of those became its own bubble); the final reply still uses the
  normal path.
- v5.10: the supported set is 17 builds and `2026.12.10` is current.  Upstream 12.10 records the
  snapshot prefix per assistant message (`snapshotPrefixLengths`) and merges only that prefix
  into the final text; the reviewed change set is unchanged (41 + 7 hunks, rebased by hand
  because the upstream edit lands inside hunk 16).
- v5.9: the card budget is measured on the **serialised** element (`cardContentJsonBytes`),
  not on the raw text, and leaves 4 KB for the status line, notice lane, divider, tool panel
  and note: 24 KB of JSON per card, 20 KB per answer page. An answer that only fits as raw
  text is refused instead of being written oversize.
- The final answer stays in the streaming card up to that 24 KB JSON budget, so the card
  the user is already reading is never deleted for a merely long reply (that discard
  looked like a recalled message). Only an answer that cannot fit one card is
  delivered separately, after `discard()`.
- The completion line belongs to `#progress`; content must stay answer-only. If
  the progress write fails, fold the line back into the content instead.
- v5.0 row chips: `✅` (finished), `⏳` (running), `❌ exit N` (failed), `并行 ×N`,
  `1.4s` (only when the call took >= 500 ms). They only appear on rows that were fed by
  a structured `toolCallId`; legacy summary rows stay plain. Each `toolCallId` settles
  once (a repeated `end` event is ignored), `exit 1` is not a failure (grep/diff/find
  "no match"), and a row whose end event never arrives drops its `⏳` once the answer has
  started.
- v5.0 panel folding: at most 16 rows are rendered; since v5.3 the newest 16 rows are
  kept and the folded ones are counted in calls (`… 其余 N 次调用已折叠`, older builds
  keep the first rows and print `… 其余 N 行已折叠`). Subagent tools are rolled up as
  `🧩 子代理 N 个任务` in the panel and as `N 子代理` in the waiting/completion lines.
- v5.0 heartbeat: while tools run and no answer text exists, `#progress` is refreshed
  every 10 s with the elapsed time. `startToolHeartbeat`/`stopToolHeartbeat` own the
  timer; the timer is unref'd and cleared in `resetStreamingState`.
- v5.0 answer paging: an answer that exceeds 20 KB (v5.9 JSON budget; 22 KB before) opens a second card
  (`📄 第 N 页 · 已续下一页`) instead of discarding the visible one. Up to three pages
  (60 KB) are covered since v5.4 (two pages / 44 KB before); beyond that the v4.8
  fallback (discard + messages) still applies,
  and an over-budget last page is never written oversize. Keep `#content` answer-only on
  every page. Paging is refused in `renderMode: "text"` and while a turn close is
  draining; the close freezes `answerPageOffset` before the state reset and writes that
  page's slice (v5.0.1).
- v5.0 completion line: `✅ 完成 · N 个工具 · K 失败 · S 子代理 · 1m12s · 共 2 页`.
  No model label (reviewed out: the card can be read in a group chat) and no token count
  (core keeps usage in `agentMeta.usage` and does not expose it to channel hooks), so the
  line never fabricates either.

## Outbound sends (v5.1)

Agent-initiated outbound text (yield acknowledgments, cron/announce notices, the
`message` tool) goes through the channel bundle's `sendOutboundText()`, not through the
reply dispatcher. Since v5.1 that path uses the content heuristic instead of
`renderMode` alone: fenced code / markdown table keeps the card, everything else is a
rich-text post, and `renderMode: "raw"` still never renders a card. The streaming card
for the turn answer is unaffected.

## Notice lane (v5.3) and v5.4 hardening

Non-answer text the channel sends on a notice lane (`sessions_yield` follow-ups,
cron/announce notices, agent `message` sends) is folded into the turn's card. The channel
bundle resolves the lane with `resolveFeishuNoticeLane(ctx)` (`block` → `progress`,
`final` → `never`, an explicit `never` → `never`, otherwise `notice`) and asks
`globalThis.__feishuNoticeBusV2` (protocol version 2) before sending; the monitor bundle
answers only for lane `progress`/`notice`, so a v5.2 channel is never folded. Keys are
normalized (`chat:oc_x` / `feishu:chat:oc_x` / `oc_x` → `oc_x`) and account-scoped, so a DM
never folds into a group card and two accounts never share a card. Notices are written to
the card's own `#notice` element (never over `#progress`), keep the newest four lines, and
are redacted, HTML-escaped and capped at 800 characters. A closed card is reopened, written
and closed again (`streaming_mode` ends `false`); an expired or discarded card passes the
text through. Answers, media captions, TTS supplement text and anything with an explicit
reply anchor or a comment target are never folded.

A final payload that arrives after the turn's card was already closed continues the same
card (`continueClosed`: reopen → write → close) instead of opening a second one; an
over-budget answer, an expired card or a discarded card falls back to a new card.

v5.4 adds: a late final payload that does not continue the delivered text is appended as a
labelled `📎 补充` supplement (the delivered answer is never overwritten); `recloseAfterReopen()`
retries a retryable close failure; notices carry a `HH:MM` stamp and a lane icon (`💬` notice,
`⏳` progress), an identical notice is not stacked twice and more than four lines add
`… 其余 N 条通知已折叠`; the completion line reports `折叠 N 条通知`; cosmetic element writes
get a 15 s deadline and a missing `#notice` element is created with a whole-element replace;
answer paging covers three pages (66 KB).

## Guardrails

- **Do not** apply this patch to a different plugin build. The installer will
  refuse an unknown pristine hash; report the actual target hash and stop.
- **Do not** set new Feishu config keys. Behavior is compiled into the patch.
- **Do not** paste credentials, tokens, hostnames, or chat contents into this
  repository.
- **Do not** restart the gateway mid-turn. Restart recovery may produce temporary
  standalone progress posts because no streaming card exists yet; the next turn
  after the gateway is healthy returns to the single-card flow.
- If installation fails the target is left untouched (the patch is applied to a
  temp copy and only `mv`-ed into place after the post-patch hash matches); a
  backup of the previous file stays next to the target. Report the error; do not
  retry with fuzzy patching.
- A new deployment is only verified after one real Feishu tool turn: single
  card, `⏳ 思考中...` prewarm line, grey progress line, expandable
  `🧾 过程记录` with summary + groups, final `✅ 完成`, no residual loading.
- Plugin upgrades reinstall `dist/` and delete `.monitor.backup-*.mjs`. Re-apply
  the patch after every upgrade. Backups rotate automatically (newest 3, and the
  newest pristine copy is never pruned), so keep an out-of-tree copy of the
  pristine bundle if you need a permanent rollback target.
- A stale `.monitor-install.lock` is reclaimed automatically once its pid is gone **and**
  the lock is at least 15 minutes old; the reclaim is an atomic rename, and the installer
  only ever removes a lock it created itself. `--rollback` takes the same lock. Do not
  delete a lock that belongs to a running install.
- The channel bundle is pre-flighted (candidate, hash, patch file) **before** the monitor is
  touched: a channel problem exits `4` with nothing modified.
- Backups rotate (newest three) but one pristine copy **per distinct pristine hash** is kept,
  for the monitor and for the channel bundle.
- A card's streaming window ends 10 minutes after the card is created: the first
  late write returns `200850` (`card streaming timeout`) and later ones `300309`
  (`streaming mode is closed`). On 2026.11.7 the card-write layer (`putElement()`)
  reopens the card (`streaming_mode: false` then `true`) and retries the write
  once, which is why a long reply can finish in the same card; the patch routes
  `content`, `#progress`, `#detailspanel_body` and `note` through it. Only when
  that reopen fails does the session fall back to terminal expiry: writes stop,
  the frozen card is deleted at close and the answer is delivered as a normal
  message. Do not add further retries for these two codes — one reopen per closed
  window is the supported budget.

## Releases

Every change ships as a release: bump `patch_version`, run the gates, publish to `main`,
then tag `v<version>` and write a GitHub Release with the supported-builds hash table and
the install commands. The full checklist, the release-note requirements and the deploy
rails live in [`RELEASING.md`](RELEASING.md); a published tag is never moved — a fix is a
new version.

## Rollback

```sh
TARGET=$(ls ~/.openclaw/npm/projects/*/node_modules/@openclaw/feishu/dist/.setup/monitor.account-*.mjs | head -1)
# Newest backup may be the previous patch; use the pristine copy --check reports.
PRISTINE_BACKUP=$(./install.sh --check "$TARGET" | sed -n 's/.*pristine_backup=\([^ ]*\).*/\1/p')
cp -p "$PRISTINE_BACKUP" "$TARGET"
systemctl --user restart openclaw-gateway.service
```

## Current build reference

| item | 2026.11.1 | 2026.11.2 / 2026.11.3 | 2026.11.5 | 2026.11.6 | 2026.11.7 | 2026.11.9 | 2026.11.10 | 2026.11.12 | 2026.11.13 | 2026.12.1 | 2026.12.3 / 2026.12.4 | 2026.12.5 | 2026.12.6 | 2026.12.7 | 2026.12.10 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| plugin build | `2026.11.1` | `2026.11.2`, `2026.11.3` | `2026.11.5` | `2026.11.6` | `2026.11.7` | `2026.11.9` | `2026.11.10` | `2026.11.12` | `2026.11.13` | `2026.12.1` | `2026.12.3`, `2026.12.4` | `2026.12.5` | `2026.12.6` | `2026.12.7` | `2026.12.10` |
| pristine SHA-256 | `6dbfa74bcad154b68d206f7d54883b8679a3b308332954a29f2d0f91af7bddb7` | `44f6d50f1fe6dbfa9cfb12aef47e954589391929721d985deb2ecf976de4aab6` | `8d5cfbd6d9baf330da775a20850de522e62802d211d43f8af91f5063266d9e07` | `36a2c58e4e0b8887e372cf881321c4c0c876a35e9039f5b6b72326122d29517c` | `1bee687d4849b1628d536ee8490f66b6ae761d2bfc980fd24ffaa53a4259d74e` | `359a1e8eb4e072a0f6cccd3f0b7cb63a4cec4194d678e87c286737a4bab5b880` | `b29209583f72f4469788834539de9a28c7ecef4f2366c82da95b1a7760a75cdc` | `b29209583f72f4469788834539de9a28c7ecef4f2366c82da95b1a7760a75cdc` | `fc492c8c6d931114832958dca857a7c95c2c9ae49384fafb4bf9cf042c67b327` | `edf7751f083494d54130cb2f0a8c53859e85bd0e28fa3348841cf599dbca2abf` | `40bb788ef026b58e6f6a9f5e99f31a5a6d0ba3c3df1b5434fd19acac705db6d6` | `f7b7a4e088c0ed9678281655c9ac6939dfa202ccdb4b2f7a82a116687160a972` | `ef377fc23399b307d57e4857a7c7710409a62772ad8886dc45676666bda0671e` | `cf423ac5003f8af67e35dc996b0b32ec6d05e9b1b1a01c87a0841c3c8f5d29b0` | `ce27ba40f42d2e868cd0bdec16ed3940dc3432badfb9700c17cccba3fa900709` |
| patched SHA-256 | `7a3f761d3e777d3ea7c0f85fea0387071e2c93f1b6f1c12e7e02c63f5e190385` | `4b9cd5df544d7b61117ea8aa92d7acaf5ae61fe958868dafc020bfb4ccacf8bd` | `1f8664856b41807d0cb6ea1e5fd723e8827f2671f6dd20d36cae1beba8511741` | `26ec3d85305d4ef663a8e1eca21b0264d9c7066502cdd4036a0d3677b890bc70` | `767edd9c76009cb3637a19d1ca9a464228230d67a43a2f20311677c345711c7f` | `5950060f43f4c3a2940c934992c500d182a5119495a23a658fbaa3744589c3bd` | `a6414dccf83a901c464e0403be0749e935ae8fc4432ce0e0e679a6e3209d1cfd` | `a6414dccf83a901c464e0403be0749e935ae8fc4432ce0e0e679a6e3209d1cfd` | `42d6eeff2298cc337cbdc9959f7541e540a2b6a9d20ce491b026727e709e39a7` | `c3e48c774467ca5cc973b2d68d34a3e6ce08d2996045cc794c98ef57264167f3` | `8c44b42bbeb07fb5a267f837b0a4286095aa6f4c6a0014093b82ee0d0e96ddd5` | `308234e3f75fc2c62fa28859584882a7c6f0abd6499edbf897b17401a3a9d49c` | `d45c4543f8a478ae446c64bbc7108aee0b8fd8e830d1484f3a71f928adc917e8` | `04805f04ecf49ce17f7ba06a132c717632efd7653c7286228c95be83b6052268` | `367690efa1081275250864844dd3ce265ee365cc40e852b047967570dbf94107` |
| patch SHA-256 | `eefa7bafcf3ef7c88ac88d57edfb6f72fdd56c45d51d94c74e8f7716bdc55205` | `4490aa98f77e8d079029bbf109c2b53368b700106887e5761c8c07831dc5d4a1` | `bafa7710672a7d3365429c5156998c21446fa8dd8932e3e71663037139bfaf8b` | `a555ec48ace3ca02bf5f34bc32a3f30fbcc5c40172f5c04d82b114e4d18ab9ec` | `e70e3b4b7b80f9e30021c1f021a20a46a70f1d0a275d368cfa3348dabcb7500e` | `c3306abdc9a480ea9d0eed450c201116ef94b9ba4a69c8378e8f1cc2bb71120d` | `74e1d5d0d28a9e202af733eb495b887dcc03e61067ee943ded664c1756fc9f26` | `74e1d5d0d28a9e202af733eb495b887dcc03e61067ee943ded664c1756fc9f26` | `eb0542d94e1568b3f55d27d62c70d8dcf5552c03190773199a92ceaad2d2f49a` | `9c9d588eb6cc28b42494b56bbd266b944d445c987bd183e65fc4f162eeae87ec` | `92c499761164500937cdc0c8a86ecd07d51860b4130528705599ef582672cffa` | `886d3b5735a53554361315008fa3a0201e615414f6df4463677af39be8e98e2e` | `4bd9aee717044394820444a55c694e3f80f9f2536ed0dd805268ada743e64c38` | `adbc528dcf741bae2b99e44bc7c140f2a88ecff076dae7ab93bdedea774742e2` | `1becd1049b441a9b72e0376240ad94e4e1d2354183b7ea575eb57d0eda0d56be` |
| patch hunks | 32 | 32 | 31 | 31 | 32 | 32 | 35 | 35 | 41 | 41 | 41 | 41 | 41 | 41 | 41 |
| test assertions | 442 | 442 | 442 | 442 | 442 | 442 | 442 | 442 | 442 | 442 | 442 | 442 | 442 | 442 | 442 |

See `README.md` for behavior and limitations.
