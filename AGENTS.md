# Agent instructions — openclaw-feishu-patch

This repository installs a build-pinned patch for the OpenClaw Feishu channel
plugin. Use these steps when a user asks you to install, verify or roll back the
patch.

Current patch version: **v5.26** (target build 2026.12.27).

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
  **`@openclaw/feishu@2026.12.17`**,
  **`@openclaw/feishu@2026.12.18`**,
  **`@openclaw/feishu@2026.12.19`**,
  **`@openclaw/feishu@2026.12.20`**,
  **`@openclaw/feishu@2026.12.21`**,
  **`@openclaw/feishu@2026.12.22`**,
  **`@openclaw/feishu@2026.12.24`** or
  **`@openclaw/feishu@2026.12.27`** (11.12
  ships the byte-identical monitor bundle to 11.10 and reuses its patch bytes; 12.4
  ships the byte-identical monitor and channel bundles to 12.3 and reuses its patch
  bytes; 12.27 mirrors 12.24 for both files; 12.5 moves the bundle upstream without touching a patch anchor; each other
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
sha256: 4b2a5a25fbcab1c78d22ce03e931262b88f160c702d7f16aec98928eb8022008   # 2026.11.10
sha256: 4b2a5a25fbcab1c78d22ce03e931262b88f160c702d7f16aec98928eb8022008   # 2026.11.12
sha256: 26510bf2d28d68e626a4ac4750518122643415a4f86d71c5706b1d1858c3a1bc   # 2026.11.13
sha256: 20dac2495f5e3e3a2b4eb1aada58286637e65c2b5ed9d494d30783ddf13f826e   # 2026.12.1
sha256: da2fdfdb2446c0a062cc140bb8325ba8b4f0fc0b22b7500097ac79f168587622   # 2026.12.3 / 2026.12.4
sha256: b04bb8970f311a7f9cab606b28d83217488a3290f8d63d36d6cb8b3d9345bc1f   # 2026.12.5
sha256: ab38b9a766ea2b52c63a52e23775c2903e432819faaa789d545c09dc8035f1d3   # 2026.12.6
sha256: 2e2aa1469554f72c1f43b6ca478646ebe164543042d535164da64d59df37125c   # 2026.12.7
sha256: 12447487d5c3c65d5558b8d6494049b212facb45fefb740ad171e175960a59e6   # 2026.12.10
sha256: 4af8bad374cb8af7a8b2f732ef81b0bac98f2508da73dfa8bfa818833c13e041   # 2026.12.12
sha256: bd7e668f8134bea237f789ffdc5b0ed8cbd2302120a1d587abcc8ab64a4bb451   # 2026.12.13
sha256: 4829fe77f6e61a2654a3fb048c770240b785472d3cf1788751a2013ec0d33671   # 2026.12.15
sha256: 482f3468baa17cc43314f5e8ed7a9ec510b48f3b5412dbe8ce0ba7352d135c3e   # 2026.12.16
sha256: bf3e9ce209e3104998c2faa8aff922effa2c6eb2b45421b6e139d658c604f82a   # 2026.12.17
sha256: 0e288c2bf353d9bc7b362e8b36f7357ac8a1034f30864e672bfdf798cad3e1b7   # 2026.12.18
sha256: 7447d295760f3ccbfcaaa6f40b8307a089c350e9bcc51ccb81010511a961d12b   # 2026.12.19
sha256: ab722d914a4fb81c4ebaae1f522488ad5c04068ae69d77a16b8c010227b2c1d7   # 2026.12.20
sha256: 593478a43af234aa957f31e70c2bcad47a24d7dd57a9af2ddf53d9d827dd713f   # 2026.12.21
sha256: c674a5adfa2d9a88d2a06afa890cb5df231ba15432afa2d50714120212fa69ef   # 2026.12.22
sha256: f813219378f67409215cfd30d32847277d1dd6b93dddcf4f7bd5b29b5b812fc1   # 2026.12.24 / 2026.12.27
```

`./install.sh --rollback "$TARGET"` restores the newest pristine backup (monitor and
channel) and leaves the target untouched when no pristine backup exists;
`./install.sh --restart "$TARGET"` applies the patch and restarts the gateway with a health
probe through `systemctl` on Linux or `launchctl` on macOS. `tools/selftest_install.sh` (internal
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

The v5.26 current build passes `12/12 suites passed, 0 failed`, with 514 assertions
in the static inventory and 517 assertions executed. Builds through 2026.11.9 execute
191 assertions in 6 suites and skip 6 suites. Builds 2026.11.10 and 2026.11.12 execute
319 assertions in 8 suites and skip 4 suites. The installer matrix contains 51 cases.
On a pristine target of any supported build, `--check` reports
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
- v5.26 supports 29 builds, with `2026.12.27` current. Its monitor and channel match
  12.24 byte for byte, so both patches and their outputs are unchanged from v5.25.
  The v5.26 hash-based check reports `2026.12.27` for either package. Use package metadata
  to distinguish them, never to bypass the file checks.
- v5.25 hardens streaming recovery on `2026.12.24` without changing the upstream target.
  Failed late writes attempt to close a reopened card and retain the highest sequence.
  Rate limits no longer trigger a notice replacement. Cosmetic writes cancel on timeout,
  coalesced updates keep the latest value and CardKit counters include token replays.
  Each inbound turn has a private notice bus. Detached sends use normal delivery rather
  than guessing a card. Deduplication only considers the four visible notices.
- v5.24 adds `2026.12.24` as current and supports 28 builds. 12.24 is a runtime-changing
  upstream step centred on tenant-token handling and CardKit request reliability. The client
  chunk adds per-client tenant-token caches, replay-authority checks and one-time token
  refresh retries for CardKit calls and managed message deletes. The monitor bundle derives
  card-token caching from the credential owner (`createCardTokens` / `getCardTokens` /
  `fetchToken`) and rewrites `requestCardKit` as a single replay-checked request path that
  refreshes the token once on code 99991663; `discard()` deletes through
  `createManagedMessageAttempt`. The channel bundle and the remaining supporting chunks only
  rename imports. Of the 43 prior monitor hunks, 37 re-anchor byte-exactly and six hunks
  around the token/CardKit layer were merged by hand, so the monitor patch now has 45 hunks.
  The channel patch keeps its 9 hunks and byte-identical bytes. The reviewed transient-retry
  classification, closed-window reopen and never-lane notice gating are preserved. All 28
  supported builds passed the local runtime matrix. GitHub Actions passed all 28 matrix jobs
  for the release.
- v5.23 adds `2026.12.22` as current and supports 27 builds. 12.22 is a runtime-changing
  upstream step. The monitor derives `topicThreadId` from the topic root or a native reply
  target and passes it through ingress, route and reply contexts. The channel moves outbound
  text and action sends to a context/reply-anchor API, adds topic-aware reply anchoring and
  payload-receipt tracking, and adds a direct media-fallback send. The reviewed change set
  was manually rebased: all 43 monitor hunks re-anchor cleanly, while the channel patch
  grows from 8 to 9 hunks to keep the new media fallback on the never lane. Notice-lane
  gating, card-mode policy and media fallback behavior are preserved. All 27 supported
  builds passed the local runtime matrix. GitHub Actions passed all 27 matrix jobs for the
  release.
- v5.22 adds `2026.12.21` as current and supports 26 builds. 12.21 renames the monitor
  `chat-*`/`channel-*`/`monitor-*` imports and the channel `chat-*` import plus two dynamic
  imports. It also changes two monitor runtime lines: `rawBody` is an empty string when an
  audio transcript exists (otherwise `ctx.content`), and bitable comment-flow session ids use
  `commentTarget`. All upstream edits are outside the reviewed hunks, so 43 monitor and 8
  channel hunk bodies are byte-identical to v5.21 and both `.patch` files keep their 12.20
  bytes. The patched outputs change because they carry the upstream code. All 26 supported
  builds passed the local runtime matrix. All six production hosts completed the v5.22
  rollout and passed independent remote checks. GitHub Actions passed all 26 matrix jobs
  for the release.
- v5.21 adds `2026.12.20` as current and supports 25 builds. 12.20 is a build-only
  re-chunk of 12.19: the monitor bundle renames its `channel-*` and `monitor-*` imports
  and the channel bundle renames two dynamic imports; no runtime code changed. All
  upstream edits are outside the reviewed hunks, so 43 monitor and 8 channel hunk bodies
  are byte-identical to v5.20 and both `.patch` files keep their 12.19 bytes. The patched
  outputs change because they carry the renamed imports. All 25 supported builds passed
  the local runtime matrix. All six production hosts completed the v5.21 rollout and passed
  independent remote checks. GitHub Actions passed all 25 matrix jobs for the release.
- v5.20 adds `2026.12.19` as current and supports 24 builds. Upstream renames the
  monitor `channel` and `monitor` imports and hardens WebSocket ingress lifecycle cleanup,
  reconnect terminators and persistence-failure handling; channel only renames dynamic
  imports. All upstream edit blocks are outside the reviewed hunks: 43 monitor and 8 channel
  hunk bodies are byte-identical, and both patch files keep their 12.18 bytes. The patched
  outputs change because they include the new upstream code. All 24 supported builds passed
  the local runtime matrix. All six production hosts completed the v5.20 rollout and passed
  independent remote checks. Client visual acceptance was confirmed as passed on 2026-12-24.
- v5.19 keeps 23 builds and current `2026.12.18`. Paging transitions coordinate with final
  close before session capture and reset, and recheck the closing state after awaiting a
  page. Notice completion refreshes only the same registered entry. Explicit `never`
  wins over block hooks and is set for TTS and separately sent media text. Channel
  selection follows the monitor import. Install and rollback stage and validate both
  files before replacement and attempt compensation on a second-file failure. Compensation
  can fail and its remaining state must be reported. Installer tests stub service managers
  and health probes, including Darwin. Backup rotation protects only the newest copy of
  each distinct pristine hash and counts duplicates normally. The new runtime suite brings
  the list to 11 suites. All six production hosts passed the v5.19 deployment and independent
  remote checks. At the time of the v5.19 release, real Feishu tool-turn and visual acceptance had not been recorded.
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
  every page. Paging is refused in `renderMode: "text"`. Since v5.19 final close drains
  page transitions before capturing the active session and page offset, then resets state
  and writes that page's slice. Discard marks the turn closing before awaiting the chain,
  and a page transition rechecks closing state after awaiting the old page.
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
bundle resolves the lane with `resolveFeishuNoticeLane(ctx)` (explicit `never` first,
then `final` → `never`, `block` → `progress`, otherwise `notice`) and asks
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
- Install and rollback stage and hash-check both files before replacing either target.
  A second-file replacement failure triggers compensation for the first file. Compensation
  can also fail, so report the actual remaining hashes and retained recovery material.
  Do not restart a mixed pair or retry with fuzzy patching.
- Recovery reports `recovery=restored` or `recovery=incomplete`, actual/expected target
  hashes and backup paths/hashes. Compensation failure preserves the original error code.
  Forced termination or power loss cannot execute compensation.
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
- The channel bundle is selected from the monitor import and pre-flighted before either
  target changes. An ambiguous import or pre-flight failure changes neither target and
  exits `4` for installation or `6` for rollback. A later replacement failure requires
  checking the compensation result.
- Backup rotation protects the newest pristine copy **per distinct pristine hash** for
  monitor and channel separately. Duplicate pristine copies count toward normal retention.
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
then tag `v<version>` and write a GitHub Release whose body is the update introduction only.
Say what changed upstream and why the patch re-anchored; do not include verification or CI
results, deployment status, host details, supported-build tables, install commands or
download information. The full checklist, the release-note requirements and the deploy
rails live in [`RELEASING.md`](RELEASING.md); a published tag is never moved — a fix is a
new version.

## Rollback

```sh
TARGET=$(ls ~/.openclaw/npm/projects/*/node_modules/@openclaw/feishu/dist/.setup/monitor.account-*.mjs | head -1)
./install.sh --rollback "$TARGET"
systemctl --user restart openclaw-gateway.service
```

## Current build reference

| item | 2026.11.1 | 2026.11.2 / 2026.11.3 | 2026.11.5 | 2026.11.6 | 2026.11.7 | 2026.11.9 | 2026.11.10 | 2026.11.12 | 2026.11.13 | 2026.12.1 | 2026.12.3 / 2026.12.4 | 2026.12.5 | 2026.12.6 | 2026.12.7 | 2026.12.10 | 2026.12.12 | 2026.12.13 | 2026.12.15 | 2026.12.16 | 2026.12.17 | 2026.12.18 | 2026.12.19 | 2026.12.20 | 2026.12.21 | 2026.12.22 | 2026.12.24 / 2026.12.27 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| plugin build | `2026.11.1` | `2026.11.2`, `2026.11.3` | `2026.11.5` | `2026.11.6` | `2026.11.7` | `2026.11.9` | `2026.11.10` | `2026.11.12` | `2026.11.13` | `2026.12.1` | `2026.12.3`, `2026.12.4` | `2026.12.5` | `2026.12.6` | `2026.12.7` | `2026.12.10` | `2026.12.12` | `2026.12.13` | `2026.12.15` | `2026.12.16` | `2026.12.17` | `2026.12.18` | `2026.12.19` | `2026.12.20` | `2026.12.21` | `2026.12.22` | `2026.12.24`, `2026.12.27` |
| pristine SHA-256 | `6dbfa74bcad154b68d206f7d54883b8679a3b308332954a29f2d0f91af7bddb7` | `44f6d50f1fe6dbfa9cfb12aef47e954589391929721d985deb2ecf976de4aab6` | `8d5cfbd6d9baf330da775a20850de522e62802d211d43f8af91f5063266d9e07` | `36a2c58e4e0b8887e372cf881321c4c0c876a35e9039f5b6b72326122d29517c` | `1bee687d4849b1628d536ee8490f66b6ae761d2bfc980fd24ffaa53a4259d74e` | `359a1e8eb4e072a0f6cccd3f0b7cb63a4cec4194d678e87c286737a4bab5b880` | `b29209583f72f4469788834539de9a28c7ecef4f2366c82da95b1a7760a75cdc` | `b29209583f72f4469788834539de9a28c7ecef4f2366c82da95b1a7760a75cdc` | `fc492c8c6d931114832958dca857a7c95c2c9ae49384fafb4bf9cf042c67b327` | `edf7751f083494d54130cb2f0a8c53859e85bd0e28fa3348841cf599dbca2abf` | `40bb788ef026b58e6f6a9f5e99f31a5a6d0ba3c3df1b5434fd19acac705db6d6` | `f7b7a4e088c0ed9678281655c9ac6939dfa202ccdb4b2f7a82a116687160a972` | `ef377fc23399b307d57e4857a7c7710409a62772ad8886dc45676666bda0671e` | `cf423ac5003f8af67e35dc996b0b32ec6d05e9b1b1a01c87a0841c3c8f5d29b0` | `ce27ba40f42d2e868cd0bdec16ed3940dc3432badfb9700c17cccba3fa900709` | `88472966d80142df786f13d2a0eb076b23169f366f471261d8a6b4dccaf6750a` | `f4f9335649f30377d6a6f45ace85b9703683c0ff6009e197ec8441a8a4797000` | `b083e4b21c5a44e29e71d26a47dd11569162e8487def73b27259a43b1a990a05` | `2a90c5e4286ba98792fcac9b9caa4865df2432fe67d36e95af1308ba8f22f26b` | `8fd7ba0751a00db814cf9c9ebed80a1deff70dcf680da2839f0e484dfa33bd39` | `4f88e6c6307612eb78d46ea24a704be1b8859875bbd8114e8157568444a35f7d` | `df8cd26dd1c85d3a6ec7edb0cc2412373a4bede965a001a57cbe66e6cd0b38c8` | `b5b9dfb4aaa932a98dddf94d13e53149ba0f3749ab486f1540a074211d4d2a53` | `27c502e2669e6e70ec8b01e17dff5f46071efd51e2b9b602655e6eb232b7cb74` | `eb0869b7d8bc6172557a177cd77ab56aea81ae9eaae31c65f42905f59051364f` | `6280379bc98a4cca22dfdb9efe9d7fb51217548f79055652e55b914384d8f59a` |
| patched SHA-256 | `258a4c484ce018f1bf23330488f103ce059fd01c113b11df90a23169213c17ec` | `3f881e87fd5f763ad9bcf2b599858618eca17f98872aa0deb8bdcfa0480cd38e` | `cb9c1eedd73958b3084c72e5a44aa3df3871cd088c9b87e281c4e97f82f3e7e1` | `8e7f5f5f4ffbea6fa5b2291953cc323c61881981ee1e58b3e238c5bb736587dd` | `c5175b2cbe946cd60c1df09871e0ccdb25e2c99ccb22a1774105df4ab8b35965` | `07b165dd19a4b529571b22646d7f8441fa34b07f41926cf37f1e8e268e091bc7` | `4b2a5a25fbcab1c78d22ce03e931262b88f160c702d7f16aec98928eb8022008` | `4b2a5a25fbcab1c78d22ce03e931262b88f160c702d7f16aec98928eb8022008` | `26510bf2d28d68e626a4ac4750518122643415a4f86d71c5706b1d1858c3a1bc` | `20dac2495f5e3e3a2b4eb1aada58286637e65c2b5ed9d494d30783ddf13f826e` | `da2fdfdb2446c0a062cc140bb8325ba8b4f0fc0b22b7500097ac79f168587622` | `b04bb8970f311a7f9cab606b28d83217488a3290f8d63d36d6cb8b3d9345bc1f` | `ab38b9a766ea2b52c63a52e23775c2903e432819faaa789d545c09dc8035f1d3` | `2e2aa1469554f72c1f43b6ca478646ebe164543042d535164da64d59df37125c` | `12447487d5c3c65d5558b8d6494049b212facb45fefb740ad171e175960a59e6` | `4af8bad374cb8af7a8b2f732ef81b0bac98f2508da73dfa8bfa818833c13e041` | `bd7e668f8134bea237f789ffdc5b0ed8cbd2302120a1d587abcc8ab64a4bb451` | `4829fe77f6e61a2654a3fb048c770240b785472d3cf1788751a2013ec0d33671` | `482f3468baa17cc43314f5e8ed7a9ec510b48f3b5412dbe8ce0ba7352d135c3e` | `bf3e9ce209e3104998c2faa8aff922effa2c6eb2b45421b6e139d658c604f82a` | `0e288c2bf353d9bc7b362e8b36f7357ac8a1034f30864e672bfdf798cad3e1b7` | `7447d295760f3ccbfcaaa6f40b8307a089c350e9bcc51ccb81010511a961d12b` | `ab722d914a4fb81c4ebaae1f522488ad5c04068ae69d77a16b8c010227b2c1d7` | `593478a43af234aa957f31e70c2bcad47a24d7dd57a9af2ddf53d9d827dd713f` | `c674a5adfa2d9a88d2a06afa890cb5df231ba15432afa2d50714120212fa69ef` | `f813219378f67409215cfd30d32847277d1dd6b93dddcf4f7bd5b29b5b812fc1` |
| patch SHA-256 | `96e8d56000099b288abd3f4ad18b5a1c25d48e970178f79a5f568402af7fe78d` | `7c7bd2e92f065e534ea1b5a3af1f68f98718310e33bce8cbc1e4e81ff4a50b35` | `f8854896382e11bfa59b309721fb43fcb5377cee62190e00aee1d94ab6d1769e` | `6cfb4e64dab5822619ce826ae61d57d3ffaa4ceb9fb71896e827c391a1728133` | `60176a5546782dc821a7611015c96d2bb72da4ad0b3762035cbd901fbf9769c5` | `7dc969f49c0da7a7f18569c772ba0a27b93de7b637990d3f5f8af42e03cb42a0` | `51a0fc65db158f4ba2e71b67827758ef3e3fe772fff0ddd77803bfeda8a2538d` | `51a0fc65db158f4ba2e71b67827758ef3e3fe772fff0ddd77803bfeda8a2538d` | `6c5caadbe3d4b5b67a98a90bf226cbda6187d318228662362afdb8c092799e04` | `8661adf4afa31a67bf07dd405d28ca22b652dfa8f3a3df7e37b033848c55398d` | `9ae1ec2ec69954e3168fb02859c14581e59ca8755d227e7a1c34e77b756f7b77` | `9562d4bd87b250bb0a2f6a3d5cf1a28d9a8fa8b054a5cc0ef02969a87bf3cd4d` | `8c9bafb5cf3b6c273874c8dda80fdbc5daed6f3b377455aa0e887548ccc4d446` | `3b5e865002b5398110aeeb83a8e3ae1939c1c76c0b353b251262f05a1859e810` | `76d1c697da02738745d276ec4f11620ebe56e44b3decd30e36b262f867789c7e` | `bc531dd7ae328eff8e6b34ae807c83b2ddf3384aac8cf612e31398855a3fd8b6` | `bc531dd7ae328eff8e6b34ae807c83b2ddf3384aac8cf612e31398855a3fd8b6` | `2bc3e5d5fb42bdb94374fa700f5467b3afab20d1d59685053b6d3d4b0ba33c7b` | `2bc3e5d5fb42bdb94374fa700f5467b3afab20d1d59685053b6d3d4b0ba33c7b` | `2bc3e5d5fb42bdb94374fa700f5467b3afab20d1d59685053b6d3d4b0ba33c7b` | `12200450c4ec25936ca4e5a2cebbf87c85830bafd9f85d5cfd5972a765841eb3` | `12200450c4ec25936ca4e5a2cebbf87c85830bafd9f85d5cfd5972a765841eb3` | `12200450c4ec25936ca4e5a2cebbf87c85830bafd9f85d5cfd5972a765841eb3` | `12200450c4ec25936ca4e5a2cebbf87c85830bafd9f85d5cfd5972a765841eb3` | `071e33f372944b364fe488ff7ca94546f9cb478a1dcc600bfb8f1c408b05aa3e` | `60c3d7cb5d0410a0e1529d681a1618553fa499a60b23a3deefac02e73b681906` |
| patch hunks | 32 | 32 | 31 | 31 | 32 | 32 | 40 | 40 | 44 | 44 | 44 | 44 | 44 | 44 | 44 | 44 | 44 | 43 | 43 | 43 | 43 | 43 | 43 | 43 | 43 | 48 |
| test assertions | 514 | 514 | 514 | 514 | 514 | 514 | 514 | 514 | 514 | 514 | 514 | 514 | 514 | 514 | 514 | 514 | 514 | 514 | 514 | 514 | 514 | 514 | 514 | 514 | 514 | 514 |

See `README.md` for behavior and limitations.
