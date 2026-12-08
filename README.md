# openclaw-feishu-patch

An installable, **build-pinned** patch for the OpenClaw Feishu channel plugin.

It folds tool progress into one streaming card: a grey progress line (starting
with a `⏳` prewarm line (six reviewed variants, one random pick per turn) as soon as the card exists), a collapsed `🧾 过程记录` panel
that lists which tools ran and what they touched, and a single final `✅ 完成`
line. Tool names and targets come from the structured `onToolStart` callback
(the reviewed text shapes remain a fallback), and model commentary is shown on
the progress line instead of leaking into the answer.

- **Supported plugin builds:** `@openclaw/feishu` **2026.11.1**, **2026.11.2**,
  **2026.11.3**, **2026.11.5**, **2026.11.6**, **2026.11.7**, **2026.11.9**,
  **2026.11.10**, **2026.11.12**, **2026.11.13** and **2026.12.1** (11.3 installs the same
  monitor bundle as
  11.2; 11.12 installs the byte-identical monitor bundle to 11.10, so it reuses
  the 11.10 patch bytes; 11.13 changes only dependency chunk filenames, outside
  every hunk, so it reuses those same patch bytes; 12.1 moves the message-content
  helpers into the delivery chunk and renames `sendPostReply` to `sendTextReply`,
  which shifts every hunk by 77 lines but changes no anchor, so the patch is
  re-anchored with the same 35 hunks; each other build ships its own bundle, so
  its patch is re-anchored). 11.7 reopens a closed streaming window, 11.9 unifies the card
  send path and 11.10 reworks the ingress drop/replay lifecycle while leaving
  the streaming-card and reply delivery paths untouched; 11.12 keeps the 11.10
  bundle and the reply-lane flags the patch relies on.
- **Patch type:** unified diff against the installed
  `dist/.setup/monitor.account-*.mjs`
- **Install:** exact SHA-256 check; backup; atomic replace; idempotent
- **No credentials required by this repository**

> This repository ships the patch, installer and tests. It does not redistribute
> the upstream plugin bundle.

Current patch version: **v5.4** (target build 2026.12.4).

## Supported builds

| item | 2026.11.1 | 2026.11.2 / 2026.11.3 | 2026.11.5 | 2026.11.6 | 2026.11.7 | 2026.11.9 | 2026.11.10 | 2026.11.12 | 2026.11.13 | 2026.12.1 | 2026.12.3 / 2026.12.4 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| plugin | `@openclaw/feishu@2026.11.1` | `@openclaw/feishu@2026.11.2`, `@openclaw/feishu@2026.11.3` | `@openclaw/feishu@2026.11.5` | `@openclaw/feishu@2026.11.6` | `@openclaw/feishu@2026.11.7` | `@openclaw/feishu@2026.11.9` | `@openclaw/feishu@2026.11.10` | `@openclaw/feishu@2026.11.12` | `@openclaw/feishu@2026.11.13` | `@openclaw/feishu@2026.12.1` | `@openclaw/feishu@2026.12.3`, `@openclaw/feishu@2026.12.4` |
| pristine bundle | `6dbfa74bcad154b68d206f7d54883b8679a3b308332954a29f2d0f91af7bddb7` | `44f6d50f1fe6dbfa9cfb12aef47e954589391929721d985deb2ecf976de4aab6` | `8d5cfbd6d9baf330da775a20850de522e62802d211d43f8af91f5063266d9e07` | `36a2c58e4e0b8887e372cf881321c4c0c876a35e9039f5b6b72326122d29517c` | `1bee687d4849b1628d536ee8490f66b6ae761d2bfc980fd24ffaa53a4259d74e` | `359a1e8eb4e072a0f6cccd3f0b7cb63a4cec4194d678e87c286737a4bab5b880` | `b29209583f72f4469788834539de9a28c7ecef4f2366c82da95b1a7760a75cdc` | `b29209583f72f4469788834539de9a28c7ecef4f2366c82da95b1a7760a75cdc` | `fc492c8c6d931114832958dca857a7c95c2c9ae49384fafb4bf9cf042c67b327` | `edf7751f083494d54130cb2f0a8c53859e85bd0e28fa3348841cf599dbca2abf` | `40bb788ef026b58e6f6a9f5e99f31a5a6d0ba3c3df1b5434fd19acac705db6d6` |
| patched bundle | `a5664b511b5004199dba5cbe777c12d7c39fc4c7a70e585fd81236646ecf7a84` | `2472f7a1637391eeb07ba133c61d4acd190031ccf4c82a42551534216ded2864` | `9c88ab9bd55e443d38c6c7f6e5bcbe2c47b5847c459f37a768d00a01e1cb2032` | `a8d6d9fab77b8ad8ab9545e14e38e9cc00a8ee5c4cfeb267639ea992c5c16781` | `343976b23d06fd98b08679cc8a9d3b04ecb4e4904312f0452b01cc33c007b0b1` | `829b2491e276ddd9c914c77be8e4f528a3a76b6cb5204e170c7c8f6d83e5f527` | `f9a3dabbcf14a1d2368062dcc75e48840deca9e774e3f3eb43ddeb14e3017e68` | `f9a3dabbcf14a1d2368062dcc75e48840deca9e774e3f3eb43ddeb14e3017e68` | `5ce6e1cc63400b49da12e725c8cd29521600dda65da60370d636bcb44b7bb548` | `3a03e6b6a5d2a62725e9d8b29f4ee72b4035f58292172bfd6770a9110fa3e0e1` | `12af77d78b137dfe3289b1e65cc51d0f9b2557a336aee0cc279ea92d15858574` |
| patch | `485950c853b37ede8fa02da5a53a8be064f119a212ff4e6294a11b9d1006c1dd` | `de564abef3ba8d746f33b39db41b6b22e1b38931f02a0dc6ca9445395a6a9348` | `8164c44d84f965d318285adaec2f95b68284b24dae33c52e3d2a60b74a24570c` | `83f827ed1f24bbb0785c80115a3423299f2a9768de69d070e87235575d2477ce` | `14095f5b37f955632e069385c5e657fb702d4a1fa826c81b08707bf58def5d9e` | `55e3f7ebafcd2f0d680bd278e205c27f54b2852d615dc8b3c1fc1d18040eb590` | `27c6ea00403f778421b28e154f2bb4b7aa5c289848f457b3e80b496ff6797d40` | `27c6ea00403f778421b28e154f2bb4b7aa5c289848f457b3e80b496ff6797d40` | `d27f414f3f39ab625781b1d148d04d2758256ae558ade0d3a3eaac1c3f0aff0a` | `043718c00aeaa46fe6bb795c658013c85bee02020d81359e9603ae79387a70a8` | `0e428a6a75fecc433d4fc4d8a6f68842e415477135e968c6b9b79c33384adbad` |
| patch hunks | 32 | 32 | 31 | 31 | 32 | 32 | 35 | 35 | 41 | 41 | 41 |
| test assertions | 419 | 419 | 419 | 419 | 419 | 419 | 419 | 419 | 419 | 419 | 419 |

The installer selects the patch by the target's SHA-256. It accepts a pristine
2026.11.1/2026.11.2/2026.11.3/2026.11.5/2026.11.6/2026.11.7 bundle, the **current** patched bundle, and any earlier
patched bundle listed in `patches/HISTORY.json` (the `KNOWN_PATCHED` block).
Because the patch is generated against pristine bytes, upgrading an older
patched host means: take the newest `.monitor.backup-*.mjs` next to the target
whose hash equals the pristine build, patch that copy, then replace the target
atomically. The installer does this by itself and refuses (with instructions) if
no pristine backup is left — in that case reinstall the plugin, which restores
`dist/` as pristine, and re-run. Hosts still on 2026.10.10 must upgrade the
plugin first.

2026.11.2 is a small upstream delta over 2026.11.1: `//#region` /
`//#endregion` section markers around every module, chunk-name renames, and a
card-action hardening (an unresolvable chat type now refuses the action instead
of defaulting to `p2p`). None of it touches the streaming-card, progress or tool
paths, so the 2026.11.2 patch carries the same change blocks as 2026.11.1 —
re-anchored, not re-designed.

2026.11.3 does not change this bundle at all: `@openclaw/feishu@2026.11.3`
installs a `monitor.account-*.mjs` byte-identical to the 2026.11.2 pristine
bundle (SHA-256 `44f6d50f…`). `patches/2026.11.3/` therefore mirrors the
reviewed 2026.11.2 patch verbatim (patch SHA-256 `de564abe…`); the installer
reports `version=2026.11.3` and produces the same patched bundle
(`2472f7a1…`). Hosts on `OpenClaw 2026.11.3` need no re-derivation.

2026.11.5 is a real upstream delta: the monitor bundle shrinks from 260608 to
242935 bytes because several helpers moved into the plugin SDK
(`readProviderJsonResponse`, `sha256Hex`, `enqueueKeyedTask`, `sendJson`,
`createStaleWhileRevalidateCache`), the bespoke
`FeishuStreamingFinalizationError` is replaced by the channel partial-delivery
error, and the reply dispatcher gains a core-driven `model-wait` progress lane.
The 11.5 patch is therefore re-derived, not mirrored: 31 hunks instead of 32
(one 11.2 hunk disappeared with the upstream refactor) and a new patched bundle
SHA-256. `model-wait` text is routed to `#progress`, so it behaves like the
other status lines and never enters `#content`.

2026.11.6 is a small upstream delta on top of 2026.11.5 (bundle 242935 -> 243155
bytes): the internal chunk names change (`channel-DDrdYVwq`, `monitor-CDBNol9H`),
`normalizeFeishuCommandProbeBody()` keeps line breaks for multiline slash
commands, and card actions whose chat type cannot be resolved are now refused
(with a user notice) instead of defaulting to `p2p`. None of it overlaps the
streaming-card, progress, panel or tool paths, so the 11.6 patch is the reviewed
11.5 change set re-anchored onto the new bundle: same 31 hunks, new offsets, and
a new patched bundle SHA-256.

2026.11.9 is a sizeable but mostly mechanical upstream delta on top of
2026.11.7 (bundle 244117 -> 244682 bytes, +217/-213 lines in 48 regions): the
section markers revert from `//#region` to `// <path>`, `dedup-state`/`dedup`
and the broadcast claim helper move earlier, `bot-context-visibility` is
extracted from `bot.ts`, the card message send moves into a shared
`sendFeishuMessage()` helper, durable ingress gains `deferredLaneOccupancy:
"release"` with a deferred/handoff wait, and `handleFeishuMessage` carries
`command` turn metadata. The streaming-card class (`putElement()` reopen,
`writeContent`, `closeWithResult`) and the reply-delivery hook are unchanged, so
the reviewed 11.7 change set survives with one three-way conflict (the
section-marker block); result: 32 hunks. The 11.9 patch additionally ships layout v4
(answer-only content, reasoning in the panel, stable status line, green
completion, counted panel title); older builds keep layout v3.

2026.11.10 is a smaller upstream delta on top of 2026.11.9 (bundle 244682 ->
246305 bytes, 32 diff regions, +148/-96): the broadcast/durable-ingress
settlement gains a `drop` terminal state with per-lane `dropped` status and an
`onDropped` lifecycle, several internal caches/backoffs switch from
`Date.now()` to `performance.now()`, card-action replay protection moves to a
persistent `createChannelReplayGuard()`, card quick actions normalize their
command text through `agentControlText()`, and the binding route uses the chat
id as its conversation id. The streaming-card class (`putElement()` reopen,
`writeContent`, `closeWithResult`), the reply-delivery hook and the layout-v4
card builders are untouched, so the reviewed 11.9 change set lands with a
zero-conflict merge: 32 hunks; the 2026-11-25 v4.1 correctness pass
(audit 5.1-5.8) keeps the same 32 hunks, patched SHA-256 `5e133638…`
(v4: `983a3cc5…`); the same-day v4.2 polish pass (batch C) lands on
`cf45c522…`, and the v4.3 Knowledge-fix pass on `3ba2f9c2…`.

2026.11.7 is the streaming-window release (bundle 243155 -> 244117 bytes): a
card's 10-minute streaming window is no longer terminal. Upstream adds
`putElement()`, which recognises `200850`/`300309`, reopens the card with two
`settings` PATCHes (`streaming_mode: false` then `true`) and retries the write
once; `assertSuccessfulCardKitResponse()` now parses HTTP 400 bodies so that
CardKit code survives, and `queueStreamingUpdate()` skips a replayed delta
preview block instead of appending it twice. The same delta also drops the
`@name` stripping in the command probe, passes `mediaAccess` to media sends and
renames two internal chunks. Because the reopen lives in the card-write layer,
the 11.7 patch routes every write it adds (`content`, `#progress`,
`#detailspanel_body`, `note`) through `putElement()`: a 14-minute tool turn now
keeps updating the same card instead of freezing at 10:00. Seven three-way merge
conflicts were reviewed (all in the card-write/close/preview paths); result:
32 hunks.

## Card layout (layout v4 on 2026.11.9; older builds keep v3)

```
[header]                          optional title + template
  ① markdown #content             answer only (no status line, no thinking)
  ② markdown #progress            one stable status line:
                                  ⏳ 预热行（六选一随机）/ 🔧 N 个工具 · 12s /
                                  ✍️ 生成回复中… / ✅ 完成 · N 个工具 · 2m03s
  ③ markdown #notice              v5.3: folded outbound notices (💬 …), newest 4 lines;
                                  zero-width space until the first notice
  ④ hr #divider                   the only horizontal rule
  ⑤ collapsible_panel             collapsed 「🧾 过程记录 · N」
       markdown #detailspanel_body   groups + code-span tool rows
  ⑥ markdown #note                optional grey identity footer (no extra hr)
```

Layout v4 keeps the card calm while work runs: `#content` is answer-only,
reasoning is written into the collapsible panel body as `💭 思考`, and the
status line has a fixed `icon · count · elapsed` shape so it does not reflow on
every tool — the running tool is shown inside the panel as a `🔧 执行中` line.
Tool rows use code spans (e.g. `- git status --short ×2`),
the collapsed panel title carries the tool count (`🧾 过程记录 · 12`), the
completion line is green and a failed reply writes a red `⚠️ 回复失败` line. The
identity note sits under the panel without an extra divider.

Prewarm: the patch creates the card in `onReplyStart`, writes the static
one `⏳` prewarm line (six variants, random per turn) into `#progress` as soon as the card is ready, and clears it
(zero-width space) when the first token, reasoning chunk or tool event arrives.
No animation, no extra API calls beyond that one write.

Thinking: while the model reasons, the reasoning text is written into the
collapsed panel body (`💭 思考` / blockquote lines); `#content` stays empty. The
first answer characters go to `#content` and never carry the reasoning, so the
live card and the closed card read the same. A turn that produced no answer
(aborted / held close) keeps a `💭 思考记录` panel so the card is never blank.

Tool details: the panel prefers the structured `onToolStart` event (tool name +
args) and derives a one-line target per tool — `exec` → command, `read`/`edit` →
path, `web_search` → query, and so on. A single-tool group carries the tool name
in its title (`**命令 · 终端**`) so rows only show the target; multi-tool groups
prefix each row with the tool icon. Repeated identical calls merge as `×N`;
calls beyond the newest 20 fold into `… 另有 N 个较早调用`. Command text keeps
its head, paths keep their tail, and credential-looking substrings are redacted.

Commentary: assistant commentary ("我先看一下这个文件…") is written to
`#progress` as a grey `💬 …` line instead of the answer, so `#content` stays
answer-only.

At close, the panel element is replaced once with `🧾 过程记录 · N` and the
final groups; a turn with no tools and no reasoning deletes the panel and the
divider so a plain Q&A card has no empty panel.

Older builds (11.1/11.2/11.5/11.6/11.7) keep layout v3: the `💭 **Thinking**`
blockquote lives in `#content` while reasoning, the panel keeps a summary line
and the completion line is grey.

## What it does

- Records every tool start from the structured `onToolStart` callback (name +
  args) and falls back to recognized tool payloads (`Exec`, `Read: ...`,
  `Web Fetch: ...`, emoji-prefixed tool summaries) when the callback is absent.
- Writes the live status into the dedicated `#progress` element as one stable
  grey line (layout v4): a `⏳` prewarm variant between reply start and the first output,
  `🔧 N 个工具 · 12s` while tools run (the running tool lives in the panel),
  `✍️ 生成回复中…` when the answer starts, `⏳ N 个工具 · 处理中…` if the bounded
  idle hold expires, and a green `✅ 完成 · N 个工具 · 2m03s` on final close. A
  failed final reply writes a red `⚠️ 回复失败` line.
- Writes the collapsed `🧾 过程记录 · N` panel with code-span tool rows grouped as
  `命令` / `文件` / `网络` / `会话` / `其他`, e.g. `**命令 · 终端**`,
  `- git status --short ×2`, and a live `🔧 执行中` row while tools run. The old
  summary line is gone (the title carries the count, the status line carries the
  elapsed time).
- Never posts a bare tool row as its own message: a recognized tool/progress payload
  that cannot join the streaming card (background process, subagent turn, raw render
  mode, card already closed) is dropped, so a long turn's tail cannot flood the chat
  with independent `Exec` / `Session Search` bubbles. The final answer still uses the
  normal delivery path.
- Uses the CardKit 2.0 element APIs only: `PUT .../elements/{id}/content`
  (streaming text), `PUT .../elements/{id}` (replace the panel body with the
  final markdown), `DELETE .../elements/{id}` (drop the empty panel). The legacy
  `status` element, `writeStatusContent`, `updateStatus` and
  `deleteStatusElement` paths are intentionally not present.
- Keeps the native `closeWithResult()` / `discard()` finalization paths.
- Counts the Feishu API calls it makes per turn (card, message, reaction) and logs
  one line at cleanup: `turn api calls: total=N card=X message=Y reaction=Z`.
- Defers a core idle close for up to 24 seconds (three 8-second windows) while a
  tool turn has no answer text, so normal tool batches and the final reply stay
  on one card. If the bound is reached, it closes with a neutral `处理中` line
  instead of a false `完成` and keeps tool counters for the next card.
- Retries transient content, element and close-settings writes (HTTP 408/429/5xx
  and Feishu backoff codes) with bounded backoff; permanently rejected writes
  fail without retry.
- Keeps a long reply on one card on 2026.11.7: Feishu ends streaming **10
  minutes** after a card starts (first late write `200850` `card streaming
  timeout`, later ones `300309` `streaming mode is closed`), but the 11.7 write
  path (`putElement()`) reopens the card (`streaming_mode: false` then `true`)
  and retries the write once. The patch routes `content`, `#progress`,
  `#detailspanel_body` and `note` through it, so tool progress keeps updating
  after the 10-minute mark instead of freezing mid-turn. Reopen costs three
  CardKit calls once per closed window and logs `Streaming window closed;
  reopening the card`.
- Keeps a bounded terminal fallback: if the reopen itself fails (deleted card,
  repeated `200850`/`300309`), the session is marked expired, further writes
  become no-ops (no retries, no API calls), and at close the frozen card is
  deleted and the turn reports "no visible reply" so the answer is delivered as
  a normal message instead of being lost. Builds 11.1/11.2/11.5/11.6 keep the
  terminal behaviour.
- Fails open: if the progress element write fails the completion line is folded
  back into the content; if the final panel replace fails the live grouped
  markdown is kept; if the empty-panel delete fails the panel simply stays.
### v5.0 additions (2026.11.10 / .12 / .13)

- **Tool outcomes.** The structured `item` events (`toolCallId`, `phase`, `status`,
  `exitCode`) are attached to the row they belong to, so the panel shows `✅` for a
  finished tool, `⏳` while it runs, `❌ exit 2` when it failed, and the panel title gains
  `· ❌N` when anything failed. Rows without a structured call id (legacy text-shaped
  summaries) claim no outcome.
- **Durations, fan-out and folding.** A row shows its duration once the call took at
  least 500 ms, `并行 ×N` when the same call is in flight several times, and a panel
  longer than 16 rows collapses the tail into `… 其余 N 行已折叠`.
- **Readable, less revealing rows.** The user's home prefix becomes `~`, a deep path
  keeps its last two segments, `write` / `edit` rows show the file name only, and the
  command/path truncation and credential redaction of v4.x still apply.
- **Heartbeat on long tool phases.** While tools run and the answer has not started, the
  grey line refreshes its elapsed time every 10 s (unref'd timer, no extra message).
- **Completion metadata.** The green line now carries the failed-tool count, the subagent
  count, the page count and the turn duration: `✅ 完成 · 8 个工具 · 1 失败 · 1m12s`.
  It deliberately names no model: a card that may be read in a group chat should not carry
  the model id, and core does not expose token usage to channel plugins.
- **Second card for a long answer.** An answer that outgrows one card continues in a
  second card (`📄 第 1 页 · 已续下一页`), instead of deleting the card the reader is on.
  Two pages (2 × 22 KB) are covered; beyond that the old fallback applies (drop the
  preview, deliver the answer as messages).
- **Subagent rollup.** Subagent tools (`sub_agent`, `sessions_spawn`, `agents_wait`,
  `wait_for_agents`) are summarised in the parent card as `🧩 子代理 N 个任务` and
  counted in the waiting/completion lines; their details stay in their own session.

- Does not inject new Feishu config keys.

## Quick install

Requirements: Linux/macOS (or WSL), `bash`, `patch`, `sha256sum` or `shasum`.

```sh
TARGET=$(ls ~/.openclaw/npm/projects/*/node_modules/@openclaw/feishu/dist/.setup/monitor.account-*.mjs | head -1)
./install.sh --check "$TARGET"
./install.sh "$TARGET"
```

Restart the OpenClaw gateway after installation. The installer prints the
backup path and the patched SHA-256, verifies the post-patch hash, and restores
the backup on failure.

`--check` reports `status=pristine`, `status=patched` or `status=unknown`.
`--dry-run` validates the exact target without changing it.

## Verify

```sh
sha256sum -c SHA256SUMS
cd tests
node run-all.mjs ../patches/2026.12.1/patched.mjs
node run-all.mjs ../patches/2026.11.13/patched.mjs
node run-all.mjs ../patches/2026.11.12/patched.mjs
node run-all.mjs ../patches/2026.11.10/patched.mjs
node run-all.mjs ../patches/2026.11.9/patched.mjs
node run-all.mjs ../patches/2026.11.7/patched.mjs
node run-all.mjs ../patches/2026.11.6/patched.mjs
node run-all.mjs ../patches/2026.11.5/patched.mjs
node run-all.mjs ../patches/2026.11.2/patched.mjs   # 11.3 has the same bytes
node run-all.mjs ../patches/2026.11.1/patched.mjs
```

Expected: `9/9 suites passed, 0 failed` on the 2026.12.1 / 2026.11.13 bundle (423
assertions executed). The 2026.11.10 / 2026.11.12 bundle runs `6/9` with 275
assertions and reports the outbound-card, notice-lane and CardKit-contract suites as
skipped (no channel bundle / pre-v5.3 monitor bundle next to it); the older builds run
`5/9` with 181 assertions and four skipped suites. `tools/check_docs.py` counts 419 assertions
statically (the `ok("` calls in the suite sources).

Mechanical checks:

```sh
python3 tools/check_docs.py
python3 tools/verify_patch.py --all=patches
```

## Patch architecture

- `patches/2026.11.1/` and `patches/2026.11.2/` — reviewed pristine/patched
  bundle pairs and their canonical unified diffs.
- `patches/2026.11.3/` — mirror of the 2026.11.2 patch (its upstream bundle is
  byte-identical), so only the patch file is stored there.
- `patches/2026.11.5/` — reviewed pristine/patched bundle pair and canonical
  patch for the 2026.11.5 monitor bundle (upstream refactor, 31 hunks).
- `patches/2026.11.6/` — reviewed pristine/patched bundle pair and canonical
  patch for the 2026.11.6 monitor bundle (small upstream delta, 31 hunks).
- `patches/2026.11.7/` — reviewed pristine/patched bundle pair and canonical
  patch for the 2026.11.7 monitor bundle (streaming-window reopen, 32 hunks).
- `patches/2026.11.9/` — reviewed pristine/patched bundle pair and canonical
  patch for the 2026.11.9 monitor bundle (marker revert, send refactor and
  layout v4, 32 hunks).
- `patches/2026.12.1/` — reviewed pristine/patched bundle pair, the canonical
  monitor patch and the companion `channel.patch` (outbound card policy, see
  below); the same companion patch ships for 2026.11.13.
  patch for the 2026.12.1 monitor bundle (message-content helpers moved into the
  delivery chunk, `sendTextReply` carries `useCard`; same 35 hunks, every anchor
  shifted by 77 lines).
- `patches/2026.11.10/` — reviewed pristine/patched bundle pair and canonical
  patch for the 2026.11.10 monitor bundle (ingress drop lifecycle and clock
  refresh, 35 hunks).
- `patches/MANIFEST.json` / `patches/UPGRADES.json` — build metadata.
- `patches/HISTORY.json` — previous patched bundle hashes; feeds the installer's
  `KNOWN_PATCHED` block so an older patched host upgrades in place.
- `patches/SHA256SUMS` — bundle and patch checksums for the internal tree.
- `tools/finalize.py` — regenerates each patch, the manifest, the installer
  block and `patches/SHA256SUMS` from the reviewed bundle pairs.
- `tools/verify_patch.py` — forward/reverse byte-exact verification.
- `tools/adapt_patch.py` — anchor adapter for re-deriving the patch against a
  different minor build (review the result manually).

The public release may omit `original.mjs` and `patched.mjs`; the patch and
installer remain usable without them. The internal tree keeps both bundles so
the patch can be regenerated.

### Upgrading a host that already carries an older patch

```sh
TARGET=$(ls ~/.openclaw/npm/projects/*/node_modules/@openclaw/feishu/dist/.setup/monitor.account-*.mjs | head -1)
./install.sh --check "$TARGET"     # status=patched version=2026.11.3 outdated=true ...
./install.sh "$TARGET"             # restores pristine from .monitor.backup-*.mjs, then patches
systemctl --user restart openclaw-gateway.service
```

`--check` reports `status=patched version=<ver> outdated=true pristine_backup=<path|missing>`.
`--dry-run` prints `would upgrade (rebase) ...` without touching the target.
`patches/HISTORY.json` is append-only release history (last 20 patched builds);
`tools/finalize.py` keeps it and the installer's `KNOWN_PATCHED` block in sync,
and CI fails when they drift.

### Installer safety rails

- A lock directory `<target dir>/.monitor-install.lock` holds the owner pid and
  timestamp; a lock left by a killed process is removed automatically once its
  pid is gone or it is older than 15 minutes (`LOCK_STALE_SECONDS`).
- Backup copies are rotated: the newest 3 are kept, and the newest pristine copy
  is never pruned (it is the rollback and in-place-upgrade source).
- A failed `patch` leaves no `.rej`/`.orig` files behind.
- `--check` never modifies the target; the patch file's own SHA-256 is verified
  before anything is written.

Secret redaction covers `token=…` / `authorization: Bearer …`
forms, provider token shapes (`sk-…`, `ghp_…`, `xox*-…`) and `--password value`
style flags; the same redaction runs on the assistant commentary that goes into
`#progress`.


### Reasoning / commentary payload lanes (batch 13)

`openclaw` can hand a channel reply payloads flagged `isReasoning: true` or
`isCommentary: true`. The Feishu plugin does not enable those lanes
(`replyOptions.reasoningPayloadsEnabled` / `commentaryPayloadsEnabled` are unset),
so they are normally never delivered — but the delivery hook now refuses them
anyway: a reasoning payload only feeds the `💭` preview, a commentary payload only
writes the grey `💬` progress line, and neither can become answer text in
`#content`.

### Card write breaker (batch 12)

If Feishu rejects an element replace twice, the session stops replacing and
falls back to streaming content updates instead of burning one failed request
per snapshot. If content writes fail three times in a row, the content element
is frozen, the remaining progress/details writes stop, and the close reports
`finalTextAccepted:false` so the reply is delivered as a normal message instead
of showing a half-written card. Both doors log once
(`Card content replace disabled…` / `Card content writes disabled…`).

- **Unified outbound gate (v5.2).** Every non-answer text the channel sends — a
  `sessions_yield` acknowledgment, follow-up tool progress, a memory "Learned" notice,
  cron/announce output, a `message`-tool send — now goes through one gate instead of
  becoming its own message: it is written into the turn's card as a grey `💬`
  line, and if that card was already closed the card is reopened for the line. Only
  media, exec approvals, ask-user cards, cross-chat sends and texts over 800 characters
  still leave as messages. The gate is registered by the monitor bundle on `globalThis`
  and consumed by the channel bundle, so it spans both patched files.

- **Outbound card policy (v5.1).** The outbound adapter used to render every text it
  sent as a card while `renderMode` was `card` — a `sessions_yield` acknowledgment, a
  cron/announce notice or an agent `message` send each arrived as its own card next to
  the turn's streaming card. Those sends now use the same content heuristic as
  `renderMode: "auto"`: fenced code or a markdown table still becomes a card, plain
  text and short status lines go out as rich-text posts. The streaming answer, the tool
  panel and `renderMode: "raw"` are unchanged.
- **Notice lane (v5.3).** Outbound text the channel sends on a lane the caller marked as a
  notice lane (`sessions_yield` follow-ups, cron/announce notices, agent `message` sends)
  is folded into the turn's card instead of becoming its own message. The channel bundle
  resolves the lane (`block` → `progress`, `final` → never, an explicit `never` → never,
  everything else → `notice`) and asks `globalThis.__feishuNoticeBusV2` (protocol
  version 2) before sending; the monitor bundle answers only for lane `progress`/`notice`,
  so a v5.2 channel is never folded. Keys are normalized (`chat:oc_x`,
  `feishu:chat:oc_x` and `oc_x` are one key) and account-scoped, so a DM never folds into
  a group card and two accounts never share a card. Notices land in their own `#notice`
  element (never over the status line or the completion line), keep the newest four lines,
  and are redacted, HTML-escaped and capped at 800 characters. A closed card is reopened,
  written and closed again, so it never stays in streaming mode; an expired or discarded
  card passes the text through. Answers, media captions, TTS supplement text and anything
  with an explicit reply anchor or a comment target are never folded. A notice that could
  not be written leaves the buffer untouched, so a later card in the same turn never shows
  a line the user did not receive.
- **Continue a closed card (v5.3).** A final payload that arrives after the turn's card was
  already closed (the idle hold ran out first) is written into the same card — reopen,
  write, close — instead of opening a second card. An answer over the 26 KB card budget, an
  expired card or a discarded card falls back to a new card.
- **Audit fixes (v5.3).** Tool-detail redaction now covers `-u/--user user:pass`, attached
  short flags (`-pSECRET`), separated short flags, `user:pass@host` and prose forms
  (`the password is …`, `认证 token 是 …`); `key` and `auth` joined the secret
  words. A verified tool summary that matches no known shape (`` `ls -la` ``) becomes a tool
  row instead of a standalone bubble, and backticks around a detail are stripped. The
  details panel keeps the newest 16 rows and counts the folded ones in calls
  (`… 其余 N 次调用已折叠`). Element writes coalesce per element (a burst of
  tool events no longer queues one PUT per event), a failed panel write is logged at error
  level, the content-replace breaker probes once after a 15 s cooldown instead of latching
  for the whole turn, and an expired card that cannot be deleted is closed
  (`streaming_mode: false`) instead of being left streaming.
- **Late answers never overwrite (v5.4).** A final payload that arrives after the card was
  closed and does not continue the delivered text is appended as a labelled `📎 补充`
  supplement instead of replacing `#content`.
- **Notice polish (v5.4).** Folded notices carry a `HH:MM` stamp and a lane icon
  (`💬` notice, `⏳` progress), an identical notice is not stacked twice, more than four lines
  add `… 其余 N 条通知已折叠`, and the completion line reports `折叠 N 条通知`.
- **Write deadline and retries (v5.4).** Cosmetic element writes get a 15 s deadline so a hung
  request cannot stall the card queue, a missing `#notice` element is created with a
  whole-element replace, and a reopened card retries a transient close failure.
- **Paging (v5.4).** An answer that does not fit one card now continues for up to three pages
  (66 KB) instead of two.
- **Installer (v5.4).** Output is EPIPE-safe, `--rollback` restores the newest pristine backup
  (monitor and channel), `--restart` restarts the gateway with a health probe, and
  `tools/selftest_install.sh` runs the whole install matrix.
- **Installer exit codes.** `0` success (including `--check` / `--dry-run`), `1` usage or
  unknown target, `2` a patch that does not apply or a hash mismatch, `3` a locked
  install (`another install is starting`), `4` the channel bundle phase failed (the live
  channel file is left untouched).

## Notes and known limits

- The patch is pinned to exact monitor bundles (2026.11.1, 2026.11.2,
  2026.11.3, 2026.11.5, 2026.11.6, 2026.11.7, 2026.11.9, 2026.11.10, 2026.11.12,
  2026.11.13, 2026.12.1 and 2026.12.3 — 11.2 and 11.3 share one bundle, 11.12 reuses
  the 11.10 patch bytes, and 11.8 is not vendored). Do not apply it to a different
  version; the installer refuses unknown hashes.
- **2026.12.3 (v5.4 carry-over).** Upstream moved the topic-context hydration into
  `resolveFeishuInboundTopicContext()`, renamed `resolveGroupName()` to
  `resolveGroupMetadata()` (it now returns `name` plus `chat_mode`) and gated the inbound
  dispatch on a `turnAdoptionLifecycle` admission promise. None of it touches the
  streaming-card, progress, tool-panel, notice or paging paths, so the 2026.12.1 patch
  re-anchors with all 41 hunks unchanged; the channel bundle differs only in three chunk
  filenames (`reply-delivery-result-t516X8u5.mjs`, `monitor-DludsRr-.mjs`,
  `channel.runtime-DO7LGNgL.mjs`), so its 7-hunk patch keeps its bytes. The fleet build
  is `40bb788e…` -> `12af77d7…` (`0e428a6a…`, 41 hunks), channel `c5abbbb1…` ->
  `2185001f…` (`6d5d04ae…`, 7 hunks).

- 2026.11.1 removed `mergeStreamingText()` and `lastSnapshotTextLength`, and
  `onAssistantMessageStart` now resets `snapshotBaseText` / `lastPartial`. The
  patch keeps that upstream behaviour and layers the tool state machine on top;
  the four hunks that touch those areas are re-anchored for 11.1.
- 2026.11.2 adds `//#region` / `//#endregion` section markers and renames the
  internal chunk imports. The 11.2 patch is the same reviewed change set
  re-anchored onto that build (32 hunks, same count as 11.1); its change blocks
  are byte-identical to the 11.1 patch's. The core side is unchanged:
  `openclaw@2026.11.2` still calls `replyOptions.onToolStart` with
  `{ name, args, phase }`.
- 2026.11.3 was checked against the same code: the plugin package bumped its
  version but ships the 2026.11.2 monitor bundle unchanged, so the patch does
  not need to be re-anchored for `OpenClaw 2026.11.3` (build `847611d`).
- 2026.11.5 is a genuine rebuild: helpers moved into the plugin SDK, the card
  finalization error became the channel partial-delivery error, and the
  dispatcher gained the core `model-wait` progress lane. The patch was
  re-derived from the 11.2 patched bundle with a three-way merge plus nine
  reviewed conflicts; it keeps the layout v3 contract, maps `model-wait` text
  onto `#progress`, and is 31 hunks.
- 2026.11.6 only renames internal chunks, keeps line breaks in multiline slash
  commands and refuses unresolvable card actions. The 11.5 patch applies with
  re-anchored offsets (31 hunks, patched SHA-256 `a8d6d9fa…`); the captured
  review from 11.5 still describes the behaviour.
- 2026.11.10 reworks the ingress drop/replay settlement (per-lane `dropped`
  status, `onDropped` lifecycle, replay-claim commit/release), switches internal
  caches/backoffs to `performance.now()`, moves card-action replay protection to
  a persistent guard and normalizes quick-action command text. The
  streaming-card, reply-delivery and layout-v4 paths are untouched, so the 11.9
  card behaviour carries over unchanged (32 hunks; the v4.1 correctness pass
  moved the patched SHA-256 to `5e133638…`, the v4.2 polish pass to
  `cf45c522…`, the v4.3 Knowledge fix to `3ba2f9c2…`).
- 2026.11.9 reverts the section markers to `// <path>`, moves the dedupe and
  broadcast-claim modules, extracts `sendFeishuMessage()` for the card message
  send and adds `command` turn metadata / durable-ingress deferred handoff. The
  streaming-card and delivery paths are untouched, so the 11.7 patch re-anchors
  with a single reviewed conflict (32 hunks, patched SHA-256 `829b2491…`); the
  tool-row, reopen and prewarm behaviour is unchanged.
- 2026.11.7 reopens a closed streaming window (`putElement()`), parses HTTP 400
  card responses for the CardKit code and dedupes replayed delta previews. The
  patch was re-derived through a seven-conflict three-way merge: every card
  write (content, progress, panel, note) now goes through `putElement()`, the
  terminal-expiry path stays as the bounded fallback, and the reviewed layout
  contract is unchanged (32 hunks, patched SHA-256 `343976b2…`).
- `✅ 完成` is written to the progress element. If the turn falls back to a
  non-streaming static send, that static card is unchanged.
- Tool aggregation only applies to structured tool starts and the reviewed
  tool-summary shapes; errors, media payloads, narration and unknown shapes
  follow the normal delivery path.
- The panel body stays a single markdown element for both the live and the final
  render, so it works on narrow screens and never depends on `column_set`.
- The prewarm line is static, picked randomly per turn from six reviewed variants
  (`⏳ 思考中...` among them). It is cleared on the first token,
  reasoning chunk or tool event; a turn that produces no visible reply closes the
  card with the normal completion line.
- A canary deployment must be validated with one real Feishu tool turn after
  installing on a new host (single card, prewarm line, progress line,
  expandable panel, final `✅ 完成`, no residual loading).

## Rollback

```sh
TARGET=$(ls ~/.openclaw/npm/projects/*/node_modules/@openclaw/feishu/dist/.setup/monitor.account-*.mjs | head -1)
# Newest backup may be the previous patch; use the pristine copy --check reports.
PRISTINE_BACKUP=$(./install.sh --check "$TARGET" | sed -n 's/.*pristine_backup=\([^ ]*\).*/\1/p')
cp -p "$PRISTINE_BACKUP" "$TARGET"
systemctl --user restart openclaw-gateway.service
```
