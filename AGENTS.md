# Agent instructions — openclaw-feishu-patch

This repository installs a build-pinned patch for the OpenClaw Feishu channel
plugin. Use these steps when a user asks you to install, verify or roll back the
patch.

Current patch version: **v5.18** (target build 2026.12.18).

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
  **`@openclaw/feishu@2026.12.7`**, **`@openclaw/feishu@2026.12.10`**,
  **`@openclaw/feishu@2026.12.12`**,
  **`@openclaw/feishu@2026.12.13`**,
  **`@openclaw/feishu@2026.12.15`**,
  **`@openclaw/feishu@2026.12.16`**,
  **`@openclaw/feishu@2026.12.17`** or
  **`@openclaw/feishu@2026.12.18`** (11.12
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
sha256: 258a4c484ce018f1bf23330488f103ce059fd01c113b11df90a23169213c17ec   # 2026.11.1
sha256: 3f881e87fd5f763ad9bcf2b599858618eca17f98872aa0deb8bdcfa0480cd38e   # 2026.11.2 / 2026.11.3
sha256: cb9c1eedd73958b3084c72e5a44aa3df3871cd088c9b87e281c4e97f82f3e7e1   # 2026.11.5
sha256: 8e7f5f5f4ffbea6fa5b2291953cc323c61881981ee1e58b3e238c5bb736587dd   # 2026.11.6
sha256: c5175b2cbe946cd60c1df09871e0ccdb25e2c99ccb22a1774105df4ab8b35965   # 2026.11.7
sha256: 07b165dd19a4b529571b22646d7f8441fa34b07f41926cf37f1e8e268e091bc7   # 2026.11.9
sha256: a2bc2cb01b0ba24dc8a359926c5c784003083dad91910247b663a461df463d9b   # 2026.11.10
sha256: a2bc2cb01b0ba24dc8a359926c5c784003083dad91910247b663a461df463d9b   # 2026.11.12
sha256: c5a2def42b1f6f1738aff6ab1abfade257754f73ba66a070be996c845d3d0705   # 2026.11.13
sha256: 9ff89040f423c76815baf6fe7a12aa823aaac791564c68667497cf8ccf249779   # 2026.12.1
sha256: a25c26d7b0d58f378c57c37477aae31b7122c39c5c3d5c3346b83b3bb323c196   # 2026.12.3 / 2026.12.4
sha256: 88b2d71466242d6d0ade024313100dcb61be5c53324f6a9986dd0581c06ff73d   # 2026.12.5
sha256: d4ecb25356a92f3b85b62fa53ea8c9da53d286bb1c8b54b8e49f5e9935aba5bd   # 2026.12.6
sha256: 145e06b25e3db54b7617a3e6c4cb94e95d96a3b5dafc9e83c734be4fee1527b4   # 2026.12.7
sha256: 7a10db8760c9ec579c8fcd5d8a7ec811a4effd422118811556d767047a0ccb3f   # 2026.12.10
sha256: 0cd6ee81a1b12611392f8cbfd87d43c4ee8483ec8cb5d46fc637d9210dbce310   # 2026.12.12
sha256: 440dbfa3b88a6ea753263bd561bc0b827a8745b9f7474f99b851439578c38a44   # 2026.12.13
sha256: 29256a68779e25d48824ce4456c515c355abbcc3e06dbdc65bc1929102cd0dbe   # 2026.12.15
sha256: 80959ba5f2d56218f2194ccb3afcd33b579a9ebbcd4e5be5b440834ea7ec8be5   # 2026.12.16
sha256: 6d236844ea75903ff3374d7252dab347d0b73865981ce0d14046f9fbe3159c39   # 2026.12.17
sha256: d944d8ffed5e25b2ca47637ef1c04c781208f01cad2edb28cc9f7b34b273684e   # 2026.12.18
```

`./install.sh --rollback "$TARGET"` restores the newest pristine backup (monitor and
channel) and leaves the target untouched when no pristine backup exists;
`./install.sh --restart "$TARGET"` applies the patch and restarts the gateway with a health
probe (Linux) or prints the `launchctl` command (macOS). `tools/selftest_install.sh` (internal
release tree; it needs the pristine bundles the public repository does not ship) runs the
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
(2026.12.1 / 2026.12.3 / 2026.12.4 / 2026.12.5 / 2026.12.6 / 2026.12.7 / 2026.12.10 / 2026.12.12 / 2026.12.13 / 2026.12.15 / 2026.12.16 / 2026.12.17 / 2026.12.18), with
448 assertions executed; 2026.11.10/2026.11.12 run `7/10` with 293 assertions and three
skipped suites, the older builds `6/10` with 191. `tools/check_docs.py` counts 445 assertions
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
- v5.18: 23 builds supported, `2026.12.18` is current. Upstream 12.18 renames chunks and
  re-exports `readProviderJsonResponse` through a local `provider-http-*.mjs` chunk (3
  call sites now `(0, provider_http_exports.readProviderJsonResponse)(...)`), derives
  `senderOpenId` from the event sender, gates the command probe body on
  `isFeishuSenderAuthoredContent(ctx)`, adds `CommandInterpretationSuppressed` and returns
  the base sequential key for non sender-authored content; the channel bundle only
  renames imports. 41 of 42 monitor hunks re-anchored byte-exactly, hunk 2 merged at the
  provider-http call-site line; channel 7 hunks unchanged (same patch bytes as 12.17).
  The monitor patch now hashes to the new merged bytes; all tables, pins and the
  installer carry the new 12.18 hashes.
- v5.17: 22 builds supported, `2026.12.17` is current. 12.17 is a build-only re-chunk:
  three chunk import renames in the monitor header (`chat-*.mjs`, `channel-*.mjs`,
  `monitor-*.mjs`) and, in the channel bundle, the `chat-*.mjs` import plus two dynamic
  import renames (`monitor-*.mjs`, `channel.runtime-*.mjs`); no runtime code changed, so
  the change set re-anchored unchanged (42 + 7 hunks, same patch bytes as 12.16). All
  tables, pins and the installer carry the new 12.17 hashes.
- v5.16: 21 builds supported, `2026.12.16` is current. Upstream renamed two monitor chunk
  imports and two channel dynamic imports and reordered the message-action sender (media
  URL first, `text`/`message`/`caption` for a media thread-reply); every edit is outside
  the patch hunks, so the change set re-anchored unchanged (42 + 7 hunks, same patch
  bytes as 12.15). All tables, pins and the installer carry the new 12.16 hashes.
- v5.15: 20 builds supported, `2026.12.15` is current. Upstream rewrote streaming close,
  delivery finalization/fallback, media replies and reply progress callbacks, stripped
  comments and renamed chunks/imports. The change set was rebased by hand (28 monitor
  hunks re-anchored byte-exactly, 13 merged); the monitor patch now has 42 hunks and the
  channel patch 7. All tables, pins and the installer carry the new 12.15 hashes.
- v5.14: docs/tooling-only release, no bundle change. All 19 builds keep their v5.13
  pristine/patched/patch hashes (41 + 7 hunks). The obsolete `tests/probes/` scripts are
  removed and the root checksums no longer cover them; the internal release tree mirrors
  `2026.11.12` from `2026.11.10` and `2026.12.4` from `2026.12.3` instead of keeping
  duplicate bundles. `tools/selftest_install.sh` is an internal-tree gate (it needs the
  pristine bundles the public repository does not ship).
- v5.13: the supported set is 19 builds and `2026.12.13` is current. 2026.12.13 is a build-only
  re-chunk of 2026.12.12: the import headers are regenerated, chunk filenames change and six
  dynamic import paths are updated; no runtime code changed and the change set is unchanged
  (41 + 7 hunks).
- v5.12: the supported set was 18 builds and `2026.12.12` was current. Upstream 12.12 moves the
  progress `toolIcons` flag, the pre-dispatch/reply target selection, the group-policy helper name
  and the audio transcription context, and renames chunks; every edit is outside the patch hunks,
  so the change set is unchanged (41 + 7 hunks).
- v5.11: answer paging advances only when the page result reports the full page text as
  visible (`visibleReplySent === true` and `content === pageText`); a notice or late answer
  written to a reopened card counts as delivered even when the re-close fails; commentary and
  model-wait lines are HTML-escaped like notices.
- v5.10: 17 builds were supported and `2026.12.10` was current. Upstream 12.10 records the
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

| item | 2026.11.1 | 2026.11.2 / 2026.11.3 | 2026.11.5 | 2026.11.6 | 2026.11.7 | 2026.11.9 | 2026.11.10 | 2026.11.12 | 2026.11.13 | 2026.12.1 | 2026.12.3 / 2026.12.4 | 2026.12.5 | 2026.12.6 | 2026.12.7 | 2026.12.10 | 2026.12.12 | 2026.12.13 | 2026.12.15 | 2026.12.16 | 2026.12.17 | 2026.12.18 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| plugin build | `2026.11.1` | `2026.11.2`, `2026.11.3` | `2026.11.5` | `2026.11.6` | `2026.11.7` | `2026.11.9` | `2026.11.10` | `2026.11.12` | `2026.11.13` | `2026.12.1` | `2026.12.3`, `2026.12.4` | `2026.12.5` | `2026.12.6` | `2026.12.7` | `2026.12.10` | `2026.12.12` | `2026.12.13` | `2026.12.15` | `2026.12.16` | `2026.12.17` | `2026.12.18` |
| pristine SHA-256 | `6dbfa74bcad154b68d206f7d54883b8679a3b308332954a29f2d0f91af7bddb7` | `44f6d50f1fe6dbfa9cfb12aef47e954589391929721d985deb2ecf976de4aab6` | `8d5cfbd6d9baf330da775a20850de522e62802d211d43f8af91f5063266d9e07` | `36a2c58e4e0b8887e372cf881321c4c0c876a35e9039f5b6b72326122d29517c` | `1bee687d4849b1628d536ee8490f66b6ae761d2bfc980fd24ffaa53a4259d74e` | `359a1e8eb4e072a0f6cccd3f0b7cb63a4cec4194d678e87c286737a4bab5b880` | `b29209583f72f4469788834539de9a28c7ecef4f2366c82da95b1a7760a75cdc` | `b29209583f72f4469788834539de9a28c7ecef4f2366c82da95b1a7760a75cdc` | `fc492c8c6d931114832958dca857a7c95c2c9ae49384fafb4bf9cf042c67b327` | `edf7751f083494d54130cb2f0a8c53859e85bd0e28fa3348841cf599dbca2abf` | `40bb788ef026b58e6f6a9f5e99f31a5a6d0ba3c3df1b5434fd19acac705db6d6` | `f7b7a4e088c0ed9678281655c9ac6939dfa202ccdb4b2f7a82a116687160a972` | `ef377fc23399b307d57e4857a7c7710409a62772ad8886dc45676666bda0671e` | `cf423ac5003f8af67e35dc996b0b32ec6d05e9b1b1a01c87a0841c3c8f5d29b0` | `ce27ba40f42d2e868cd0bdec16ed3940dc3432badfb9700c17cccba3fa900709` | `88472966d80142df786f13d2a0eb076b23169f366f471261d8a6b4dccaf6750a` | `f4f9335649f30377d6a6f45ace85b9703683c0ff6009e197ec8441a8a4797000` | `b083e4b21c5a44e29e71d26a47dd11569162e8487def73b27259a43b1a990a05` | `2a90c5e4286ba98792fcac9b9caa4865df2432fe67d36e95af1308ba8f22f26b` | `8fd7ba0751a00db814cf9c9ebed80a1deff70dcf680da2839f0e484dfa33bd39` | `4f88e6c6307612eb78d46ea24a704be1b8859875bbd8114e8157568444a35f7d` |
| patched SHA-256 | `258a4c484ce018f1bf23330488f103ce059fd01c113b11df90a23169213c17ec` | `3f881e87fd5f763ad9bcf2b599858618eca17f98872aa0deb8bdcfa0480cd38e` | `cb9c1eedd73958b3084c72e5a44aa3df3871cd088c9b87e281c4e97f82f3e7e1` | `8e7f5f5f4ffbea6fa5b2291953cc323c61881981ee1e58b3e238c5bb736587dd` | `c5175b2cbe946cd60c1df09871e0ccdb25e2c99ccb22a1774105df4ab8b35965` | `07b165dd19a4b529571b22646d7f8441fa34b07f41926cf37f1e8e268e091bc7` | `a2bc2cb01b0ba24dc8a359926c5c784003083dad91910247b663a461df463d9b` | `a2bc2cb01b0ba24dc8a359926c5c784003083dad91910247b663a461df463d9b` | `c5a2def42b1f6f1738aff6ab1abfade257754f73ba66a070be996c845d3d0705` | `9ff89040f423c76815baf6fe7a12aa823aaac791564c68667497cf8ccf249779` | `a25c26d7b0d58f378c57c37477aae31b7122c39c5c3d5c3346b83b3bb323c196` | `88b2d71466242d6d0ade024313100dcb61be5c53324f6a9986dd0581c06ff73d` | `d4ecb25356a92f3b85b62fa53ea8c9da53d286bb1c8b54b8e49f5e9935aba5bd` | `145e06b25e3db54b7617a3e6c4cb94e95d96a3b5dafc9e83c734be4fee1527b4` | `7a10db8760c9ec579c8fcd5d8a7ec811a4effd422118811556d767047a0ccb3f` | `0cd6ee81a1b12611392f8cbfd87d43c4ee8483ec8cb5d46fc637d9210dbce310` | `440dbfa3b88a6ea753263bd561bc0b827a8745b9f7474f99b851439578c38a44` | `29256a68779e25d48824ce4456c515c355abbcc3e06dbdc65bc1929102cd0dbe` | `80959ba5f2d56218f2194ccb3afcd33b579a9ebbcd4e5be5b440834ea7ec8be5` | `6d236844ea75903ff3374d7252dab347d0b73865981ce0d14046f9fbe3159c39` | `d944d8ffed5e25b2ca47637ef1c04c781208f01cad2edb28cc9f7b34b273684e` |
| patch SHA-256 | `96e8d56000099b288abd3f4ad18b5a1c25d48e970178f79a5f568402af7fe78d` | `7c7bd2e92f065e534ea1b5a3af1f68f98718310e33bce8cbc1e4e81ff4a50b35` | `f8854896382e11bfa59b309721fb43fcb5377cee62190e00aee1d94ab6d1769e` | `6cfb4e64dab5822619ce826ae61d57d3ffaa4ceb9fb71896e827c391a1728133` | `60176a5546782dc821a7611015c96d2bb72da4ad0b3762035cbd901fbf9769c5` | `7dc969f49c0da7a7f18569c772ba0a27b93de7b637990d3f5f8af42e03cb42a0` | `6bf7536c8b70c0fe58290791e6f6d9e8bfde98de91b10b456a7379bd5889f2b5` | `6bf7536c8b70c0fe58290791e6f6d9e8bfde98de91b10b456a7379bd5889f2b5` | `5d6fd5ecf6a3393db7289fb4474c74b50aaaf013f66c8c56f2cf1bc5ac6077b5` | `0cf4ad2c45f7de23c88126af1dd499bfb8a9936598002fc76f75dc22b914c615` | `5cf36f8e392800c67848ca615e0b328e4ff4a91753fc634e047881d3c49a2e05` | `1a7bd212b86d5490c3f7a1debecb9ef95c8493049aa81b8b0ab62612934737f3` | `73ecf83056fd8e95285c768b86125975ac68968447e8b1a9cfe7a55f10cc46ff` | `f54b24d316d1848a1c3c8b1d9fc3cea4972b14df9a8bd8d496fdea0435d495a5` | `744054439a65c68867a57a51c050d4ed962d966e574ac033362ac9f505f54814` | `bd8ddff2aee41167d7cda69aa4a415c768959396206fa59ddca6a53d462b7a53` | `bd8ddff2aee41167d7cda69aa4a415c768959396206fa59ddca6a53d462b7a53` | `562d81445319f88e8acc1c999516597474a058e690e882d868a3cfe1a7bc51c3` | `562d81445319f88e8acc1c999516597474a058e690e882d868a3cfe1a7bc51c3` | `562d81445319f88e8acc1c999516597474a058e690e882d868a3cfe1a7bc51c3` | `721917177eff2d976cb4acbbcebde4aa0b41390f4fedf1f24f4e697f1b26f1e8` |
| patch hunks | 32 | 32 | 31 | 31 | 32 | 32 | 35 | 35 | 41 | 41 | 41 | 41 | 41 | 41 | 41 | 41 | 41 | 42 | 42 | 42 | 42 |
| test assertions | 445 | 445 | 445 | 445 | 445 | 445 | 445 | 445 | 445 | 445 | 445 | 445 | 445 | 445 | 445 | 445 | 445 | 445 | 445 | 445 | 445 |

See `README.md` for behavior and limitations.
