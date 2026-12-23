<div align="center">

# openclaw-feishu-patch

**One streaming card per turn — for the OpenClaw Feishu channel plugin**

[![verify-patch](https://github.com/Leorand-dev/openclaw-feishu-patch/actions/workflows/verify.yml/badge.svg)](https://github.com/Leorand-dev/openclaw-feishu-patch/actions/workflows/verify.yml)
&nbsp;·&nbsp; **English** · [简体中文](README.zh-CN.md)

Current patch version: **v5.18** (target build 2026.12.18).

Developed by **微智实验室** using **MiniMax M4**.

</div>

---

## Contents

- [What you get](#what-you-get)
- [Quick start](#quick-start)
- [Supported builds](#supported-builds)
- [The card](#the-card)
- [Behaviour highlights](#behaviour-highlights)
- [Release history](#release-history)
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

| item | 2026.11.1 | 2026.11.2 / 2026.11.3 | 2026.11.5 | 2026.11.6 | 2026.11.7 | 2026.11.9 | 2026.11.10 | 2026.11.12 | 2026.11.13 | 2026.12.1 | 2026.12.3 / 2026.12.4 | 2026.12.5 | 2026.12.6 | 2026.12.7 | 2026.12.10 | 2026.12.12 | 2026.12.13 | 2026.12.15 | 2026.12.16 | 2026.12.17 | 2026.12.18 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| plugin build | `2026.11.1` | `2026.11.2`, `2026.11.3` | `2026.11.5` | `2026.11.6` | `2026.11.7` | `2026.11.9` | `2026.11.10` | `2026.11.12` | `2026.11.13` | `2026.12.1` | `2026.12.3`, `2026.12.4` | `2026.12.5` | `2026.12.6` | `2026.12.7` | `2026.12.10` | `2026.12.12` | `2026.12.13` | `2026.12.15` | `2026.12.16` | `2026.12.17` | `2026.12.18` |
| pristine SHA-256 | `6dbfa74bcad154b68d206f7d54883b8679a3b308332954a29f2d0f91af7bddb7` | `44f6d50f1fe6dbfa9cfb12aef47e954589391929721d985deb2ecf976de4aab6` | `8d5cfbd6d9baf330da775a20850de522e62802d211d43f8af91f5063266d9e07` | `36a2c58e4e0b8887e372cf881321c4c0c876a35e9039f5b6b72326122d29517c` | `1bee687d4849b1628d536ee8490f66b6ae761d2bfc980fd24ffaa53a4259d74e` | `359a1e8eb4e072a0f6cccd3f0b7cb63a4cec4194d678e87c286737a4bab5b880` | `b29209583f72f4469788834539de9a28c7ecef4f2366c82da95b1a7760a75cdc` | `b29209583f72f4469788834539de9a28c7ecef4f2366c82da95b1a7760a75cdc` | `fc492c8c6d931114832958dca857a7c95c2c9ae49384fafb4bf9cf042c67b327` | `edf7751f083494d54130cb2f0a8c53859e85bd0e28fa3348841cf599dbca2abf` | `40bb788ef026b58e6f6a9f5e99f31a5a6d0ba3c3df1b5434fd19acac705db6d6` | `f7b7a4e088c0ed9678281655c9ac6939dfa202ccdb4b2f7a82a116687160a972` | `ef377fc23399b307d57e4857a7c7710409a62772ad8886dc45676666bda0671e` | `cf423ac5003f8af67e35dc996b0b32ec6d05e9b1b1a01c87a0841c3c8f5d29b0` | `ce27ba40f42d2e868cd0bdec16ed3940dc3432badfb9700c17cccba3fa900709` | `88472966d80142df786f13d2a0eb076b23169f366f471261d8a6b4dccaf6750a` | `f4f9335649f30377d6a6f45ace85b9703683c0ff6009e197ec8441a8a4797000` | `b083e4b21c5a44e29e71d26a47dd11569162e8487def73b27259a43b1a990a05` | `2a90c5e4286ba98792fcac9b9caa4865df2432fe67d36e95af1308ba8f22f26b` | `8fd7ba0751a00db814cf9c9ebed80a1deff70dcf680da2839f0e484dfa33bd39` | `4f88e6c6307612eb78d46ea24a704be1b8859875bbd8114e8157568444a35f7d` |
| patched SHA-256 | `258a4c484ce018f1bf23330488f103ce059fd01c113b11df90a23169213c17ec` | `3f881e87fd5f763ad9bcf2b599858618eca17f98872aa0deb8bdcfa0480cd38e` | `cb9c1eedd73958b3084c72e5a44aa3df3871cd088c9b87e281c4e97f82f3e7e1` | `8e7f5f5f4ffbea6fa5b2291953cc323c61881981ee1e58b3e238c5bb736587dd` | `c5175b2cbe946cd60c1df09871e0ccdb25e2c99ccb22a1774105df4ab8b35965` | `07b165dd19a4b529571b22646d7f8441fa34b07f41926cf37f1e8e268e091bc7` | `a2bc2cb01b0ba24dc8a359926c5c784003083dad91910247b663a461df463d9b` | `a2bc2cb01b0ba24dc8a359926c5c784003083dad91910247b663a461df463d9b` | `c5a2def42b1f6f1738aff6ab1abfade257754f73ba66a070be996c845d3d0705` | `9ff89040f423c76815baf6fe7a12aa823aaac791564c68667497cf8ccf249779` | `a25c26d7b0d58f378c57c37477aae31b7122c39c5c3d5c3346b83b3bb323c196` | `88b2d71466242d6d0ade024313100dcb61be5c53324f6a9986dd0581c06ff73d` | `d4ecb25356a92f3b85b62fa53ea8c9da53d286bb1c8b54b8e49f5e9935aba5bd` | `145e06b25e3db54b7617a3e6c4cb94e95d96a3b5dafc9e83c734be4fee1527b4` | `7a10db8760c9ec579c8fcd5d8a7ec811a4effd422118811556d767047a0ccb3f` | `0cd6ee81a1b12611392f8cbfd87d43c4ee8483ec8cb5d46fc637d9210dbce310` | `440dbfa3b88a6ea753263bd561bc0b827a8745b9f7474f99b851439578c38a44` | `29256a68779e25d48824ce4456c515c355abbcc3e06dbdc65bc1929102cd0dbe` | `80959ba5f2d56218f2194ccb3afcd33b579a9ebbcd4e5be5b440834ea7ec8be5` | `6d236844ea75903ff3374d7252dab347d0b73865981ce0d14046f9fbe3159c39` | `d944d8ffed5e25b2ca47637ef1c04c781208f01cad2edb28cc9f7b34b273684e` |
| patch SHA-256 | `96e8d56000099b288abd3f4ad18b5a1c25d48e970178f79a5f568402af7fe78d` | `7c7bd2e92f065e534ea1b5a3af1f68f98718310e33bce8cbc1e4e81ff4a50b35` | `f8854896382e11bfa59b309721fb43fcb5377cee62190e00aee1d94ab6d1769e` | `6cfb4e64dab5822619ce826ae61d57d3ffaa4ceb9fb71896e827c391a1728133` | `60176a5546782dc821a7611015c96d2bb72da4ad0b3762035cbd901fbf9769c5` | `7dc969f49c0da7a7f18569c772ba0a27b93de7b637990d3f5f8af42e03cb42a0` | `6bf7536c8b70c0fe58290791e6f6d9e8bfde98de91b10b456a7379bd5889f2b5` | `6bf7536c8b70c0fe58290791e6f6d9e8bfde98de91b10b456a7379bd5889f2b5` | `5d6fd5ecf6a3393db7289fb4474c74b50aaaf013f66c8c56f2cf1bc5ac6077b5` | `0cf4ad2c45f7de23c88126af1dd499bfb8a9936598002fc76f75dc22b914c615` | `5cf36f8e392800c67848ca615e0b328e4ff4a91753fc634e047881d3c49a2e05` | `1a7bd212b86d5490c3f7a1debecb9ef95c8493049aa81b8b0ab62612934737f3` | `73ecf83056fd8e95285c768b86125975ac68968447e8b1a9cfe7a55f10cc46ff` | `f54b24d316d1848a1c3c8b1d9fc3cea4972b14df9a8bd8d496fdea0435d495a5` | `744054439a65c68867a57a51c050d4ed962d966e574ac033362ac9f505f54814` | `bd8ddff2aee41167d7cda69aa4a415c768959396206fa59ddca6a53d462b7a53` | `bd8ddff2aee41167d7cda69aa4a415c768959396206fa59ddca6a53d462b7a53` | `562d81445319f88e8acc1c999516597474a058e690e882d868a3cfe1a7bc51c3` | `562d81445319f88e8acc1c999516597474a058e690e882d868a3cfe1a7bc51c3` | `562d81445319f88e8acc1c999516597474a058e690e882d868a3cfe1a7bc51c3` | `721917177eff2d976cb4acbbcebde4aa0b41390f4fedf1f24f4e697f1b26f1e8` |
| patch hunks | 32 | 32 | 31 | 31 | 32 | 32 | 35 | 35 | 41 | 41 | 41 | 41 | 41 | 41 | 41 | 41 | 41 | 42 | 42 | 42 | 42 |
| test assertions | 445 | 445 | 445 | 445 | 445 | 445 | 445 | 445 | 445 | 445 | 445 | 445 | 445 | 445 | 445 | 445 | 445 | 445 | 445 | 445 | 445 |

- `2026.11.2` and `2026.11.3` share one bundle; `2026.11.12` reuses the `2026.11.10` patch
  bytes; `2026.12.4` ships byte-identical monitor **and** channel bundles to `2026.12.3` and
  reuses those patch bytes in its own version directory; `2026.12.5` ships its own bundle
  (renamed chunks plus the 12.4 comment-thread `senderReplyText` fix) and carries its own
  re-anchored patch; `2026.12.6` refactored the reply dispatcher (delivery object
  extracted, two new reply options) and needed nine anchors adjusted by hand;
  re-anchored patch; `2026.12.7` merged the delivery chunk into `chat-*.mjs` and
  added send/read authority capture, and still needed no anchor edits; `2026.11.8` is
  not vendored.
- `2026.12.15` is a runtime-changing upstream build: the monitor bundle strips JSDoc
  comments, regenerates imports and chunk filenames, merges `sendChunkedTextReply` into
  `sendTextReply(text, infoKind, options)`, rewrites `sendMediaReplies`, adds
  `unpackDeliveryError` / `finalizeStreamingDelivery` fallback recovery and
  `SUPPRESSED_FINAL_REASONS`, and restructures streaming close, deferred finalization and
  reply progress callbacks. The channel bundle only renames chunks/imports and drops
  comments. The reviewed v5.14 change set was rebased by hand onto the new structure:
  28 of the 41 monitor hunks re-anchored byte-exactly and 13 were merged around the
  refactored close/delivery/commentary paths; the regenerated monitor patch has **42 hunks**
  and the channel patch keeps **7 hunks**.
- `2026.12.16` is a small upstream step: the monitor bundle only renames two chunk imports
  (`channel-*.mjs`, `monitor-*.mjs`); the channel bundle renames two dynamic imports and
  reorders the message-action sender so the attachment media URL is resolved first and a
  `thread-reply` that carries media reads its text from `text` / `message` / `caption`.
  Every edit is outside the patch hunks, so the reviewed v5.15 change set re-anchors
  byte-exactly: the monitor patch keeps **42 hunks** and the channel patch **7 hunks**, with
  the same patch bytes as `2026.12.15`.
- `2026.12.17` is a build-only re-chunk: the monitor bundle renames three chunk imports
  (`chat-*.mjs`, `channel-*.mjs`, `monitor-*.mjs`) and the channel bundle renames the same
  `chat-*.mjs` import plus two dynamic imports (`monitor-*.mjs`, `channel.runtime-*.mjs`).
  No runtime code changes and nothing lands inside a patch hunk, so the reviewed v5.16
  change set re-anchors byte-exactly: the monitor patch keeps **42 hunks** and the channel
  patch **7 hunks**, with the same patch bytes as `2026.12.16`.
- `2026.12.18` is a small runtime-changing upstream build: the monitor bundle renames chunks
  and stops importing `readProviderJsonResponse` from `openclaw/plugin-sdk/provider-http`
  (it now re-exports it through a local chunk and calls
  `(0, provider_http_exports.readProviderJsonResponse)(...)` at three sites); it also derives
  `senderOpenId` from `event.sender.sender_id.open_id` instead of `ctx.senderOpenId`, gates the
  command probe body on `isFeishuSenderAuthoredContent(ctx)`, adds
  `CommandInterpretationSuppressed` and keeps non sender-authored messages on the base
  sequential key. The channel bundle only renames imports/chunks. Of the 42 monitor hunks,
  41 re-anchor byte-exactly and hunk 2 is merged at the provider-http call-site line; the
  channel patch keeps **7 hunks** (same patch bytes as `2026.12.17`).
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

## Release history

### v5.18 — re-anchored onto 2026.12.18

`@openclaw/feishu@2026.12.18` changes a little runtime code and re-chunks the bundles. The
monitor bundle renames the chat/channel/monitor chunks, drops the direct SDK import of
`readProviderJsonResponse` and calls `(0, provider_http_exports.readProviderJsonResponse)(...)`
from the new local `provider-http-*.mjs` chunk at three sites. It also derives `senderOpenId`
from `event.sender.sender_id.open_id?.trim()` instead of `ctx.senderOpenId`, gates the command
probe body on `isFeishuSenderAuthoredContent(ctx)`, adds
`CommandInterpretationSuppressed: senderAuthored ? void 0 : true` to the dispatch extra and
returns the base sequential key for non sender-authored content. The channel bundle only
renames imports/chunks.

Of the 42 monitor hunks, 41 re-anchor byte-exactly and hunk 2 is merged at one context line
(the `readProviderJsonResponse` call inside `assertSuccessfulCardKitResponse`); the regenerated
monitor patch has **42 hunks** and the channel patch keeps **7 hunks** with byte-identical
patch bytes. `2026.12.18` becomes current and the supported set grows to **23 builds**; the new
pristine/patched hashes are listed in `patches/MANIFEST.json`, `patches/SHA256SUMS` and
`RELEASE-PINS.json`.

Verified: `node --check` on both patched bundles, `tests/run-all.mjs` 10/10 suites, 0 failed
on the `2026.12.18` bundle (448 assertions executed), `tools/verify_patch.py` forward and
reverse byte-exact (`ALL_VERSIONS_APPLY_REVERSE_PASS: True`), `tools/check_docs.py` OK,
`tools/pin_release.py --check` OK and `tools/selftest_install.sh` 34/34.

### v5.17 — re-anchored onto 2026.12.17

`@openclaw/feishu@2026.12.17` is a build-only re-chunk. The monitor bundle renames three chunk
imports (`chat-*.mjs`, `channel-*.mjs`, `monitor-*.mjs`); the channel bundle renames the same
`chat-*.mjs` import plus two dynamic imports (`monitor-*.mjs`, `channel.runtime-*.mjs`). No
runtime code changes and nothing lands inside a patch hunk, so the reviewed v5.16 change set
re-anchors byte-exactly — the regenerated monitor patch is byte-identical to the `2026.12.16`
patch (**42 hunks**) and so is the channel patch (**7 hunks**). `2026.12.17` becomes current and
the supported set grows to **22 builds**; the new pristine/patched hashes are listed in
`patches/MANIFEST.json`, `patches/SHA256SUMS` and `RELEASE-PINS.json`.

Verified: `node --check` on both patched bundles, `tests/run-all.mjs` 10/10 suites, 0 failed
on the `2026.12.17` bundle (448 assertions executed), `tools/verify_patch.py` forward and
reverse byte-exact (`ALL_VERSIONS_APPLY_REVERSE_PASS: True`), `tools/check_docs.py` OK,
`tools/pin_release.py --check` OK and `tools/selftest_install.sh` 33/33.

### v5.16 — re-anchored onto 2026.12.16

`@openclaw/feishu@2026.12.16` is a small upstream step. The monitor bundle renames two chunk
imports (`channel-*.mjs`, `monitor-*.mjs`) and changes nothing else. The channel bundle renames
two dynamic imports and reorders the message-action sender: the attachment media URL is
resolved first, and a `thread-reply` that carries media reads its text from `text` / `message` /
`caption`. Every edit is outside the patch hunks, so the reviewed v5.15 change set re-anchors
byte-exactly — the regenerated monitor patch is byte-identical to the `2026.12.15` patch
(**42 hunks**) and so is the channel patch (**7 hunks**). `2026.12.16` becomes current and the
supported set grows to **21 builds**; the new pristine/patched hashes are listed in
`patches/MANIFEST.json`, `patches/SHA256SUMS` and `RELEASE-PINS.json`.

Verified: `node --check` on both patched bundles, `tests/run-all.mjs` 10/10 suites, 0 failed
on the `2026.12.16` bundle (448 assertions executed), `tools/verify_patch.py` forward and
reverse byte-exact (`ALL_VERSIONS_APPLY_REVERSE_PASS: True`), `tools/check_docs.py` OK,
`tools/pin_release.py --check` OK and `tools/selftest_install.sh` 32/32.

### v5.15 — manually rebased onto 2026.12.15

`@openclaw/feishu@2026.12.15` changes the runtime, not just the packaging. The monitor
bundle strips JSDoc comments, regenerates imports and chunk filenames, replaces the
`sendChunkedTextReply` wrapper with one `sendTextReply(text, infoKind, options)` helper,
rewrites `sendMediaReplies`, adds `unpackDeliveryError` / `finalizeStreamingDelivery`
fallback recovery and `SUPPRESSED_FINAL_REASONS`, and restructures streaming close,
deferred finalization and reply progress callbacks. The channel bundle renames chunks and
imports and strips comments; its 7 hunks re-anchor unchanged.

The reviewed v5.14 change set was rebased by hand onto the new structure: 28 of the 41
monitor hunks applied byte-exactly by anchor and 13 were merged around the refactored
streaming close, delivery finalization, reasoning/commentary routing and reply-callback
code. The regenerated monitor patch has **42 hunks** (the upstream refactor splits one
merged edit region in the clean diff); the channel patch keeps **7 hunks**. `2026.12.15`
becomes current and the supported set grows to **20 builds**; fresh hashes are listed in
`patches/MANIFEST.json`, `patches/SHA256SUMS` and `RELEASE-PINS.json`.

Verified: `node --check` on both patched bundles, `tests/run-all.mjs` 10/10 suites, 0 failed
on the `2026.12.15` bundle (448 assertions executed), `tools/verify_patch.py` forward and
reverse byte-exact (`ALL_VERSIONS_APPLY_REVERSE_PASS: True`), `tools/check_docs.py` OK,
`tools/pin_release.py --check` OK and `tools/selftest_install.sh` 31/31.

### v5.14 — repository cleanup (no bundle change)

No upstream or bundle change: every build keeps its v5.13 pristine, patched and patch
SHA-256 values (19 builds, 41 + 7 hunks).

- Removed the five obsolete `tests/probes/` audit scripts. They were not part of
  `tests/suites.json` or CI, and the two sequence probes no longer run against the current
  bundle; `tools/finalize.py` and `tools/check_docs.py` no longer add `tests/probes/` to the
  root checksums.
- The internal release tree now derives `2026.11.12` from `2026.11.10` and `2026.12.4`
  from `2026.12.3` through `MIRRORED` instead of keeping duplicate pristine/patched
  bundles; the emitted patch files are byte-identical.
- `.gitignore` also ignores `channel.original.mjs` / `channel.patched.mjs`.
- `tools/selftest_install.sh` is documented as an internal release-tree gate: it needs the
  pristine bundle pairs that the public repository does not ship.

Verified: `tools/check_docs.py` OK, `tools/verify_patch.py --all=patches` forward and
reverse byte-exact, `tools/pin_release.py --check` OK, `tools/selftest_install.sh` 30/30,
`tests/run-all.mjs` 10/10 suites (448 assertions executed) on the 2026.12.13 bundle, and
`sha256sum -c` on both checksum files.

### v5.13 — re-anchored to 2026.12.13

`@openclaw/feishu@2026.12.13` is a build-only re-chunk of 2026.12.12: the monitor and
channel import headers are regenerated (`runtime-api` and `rolldown-runtime` imports moved
or folded in), the chunk filenames change (`doctor-contract-DZ2kUlEa.mjs`,
`chat-w-RUltTx.mjs`, `client-CBQV8ahC.mjs`, `monitor-CUQe96y6.mjs`, `channel-BpBFhIZM.mjs`,
`probe-MXRTYJBt.mjs`, `channel.runtime-09Y6Sa_g.mjs`), and the six dynamic import paths are
updated. No runtime code changed.

None of these lines falls inside a patch hunk: the reviewed v5.12 change set was rebased by
replacing the import headers and the two monitor / four channel dynamic-import lines in the
2026.12.12 patched bundles with exact-count assertions. Applying the same edit list to the
pristine 2026.12.12 bundle reproduces the pristine 2026.12.13 bundle byte-for-byte, so the
change set is unchanged (41 + 7 hunks); the monitor patch bytes are identical to 12.12 and
the channel patch differs only by the one-line header offset.

Verified: `node --check` on both patched bundles, `tests/run-all.mjs` 10/10 suites and
0 failed (448 assertions executed) on the 2026.12.13 bundle, `tools/verify_patch.py` forward
and reverse byte-exact, `tools/check_docs.py` OK, `tools/selftest_install.sh` green.

### v5.12 — re-anchored to 2026.12.12

`@openclaw/feishu@2026.12.12` renames three chunks (`channel-edr10UT3.mjs`,
`chat-DPteIB3C.mjs`, `monitor-Bv_M957I.mjs`), switches to
`resolveAllowlistProviderRuntimeGroupPolicy`, passes `{ toolIcons: true }` to the progress
draft entry, hoists the pre-dispatch/reply target selection above the authorization block,
moves the `replyTargetMessageId` computation earlier, and adds `Provider` / `Surface` /
`SessionKey` to the audio transcription context. The channel bundle renames the `chat-*`,
`monitor-*` and `channel.runtime-*` chunks and rewords the open-group policy warning.

None of these lines falls inside a patch hunk: the reviewed v5.11 change set was rebased by
applying the 13 monitor and 4 channel upstream edits to the 2026.12.10 patched bundles with
exact-count assertions. Applying the same edit list to the pristine 2026.12.10 bundle
reproduces the pristine 2026.12.12 bundle byte-for-byte, so the change set is unchanged
(41 + 7 hunks); the channel patch bytes are identical to 12.10.

Verified: `node --check` on both patched bundles, `tests/run-all.mjs` 10/10 suites and
0 failed (448 assertions executed) on the 2026.12.12 bundle, `tools/verify_patch.py`
forward and reverse byte-exact, `tools/check_docs.py` OK, `tools/selftest_install.sh` green.

### v5.11 — review fixes: paging delivery, notice re-close, tooling gates

A code audit of v5.10 produced one behavioural fix and several robustness and gate fixes; the
supported builds and every hunk count are unchanged.

- **Paging.** `breakAnswerPage()` advances `answerPageOffset` only when the close result reports the
  full page text as visible (`visibleReplySent === true` and `content === pageText`). A card that is
  already closed or expired resolves with `visibleReplySent: false`, and a partial-delivery error
  can carry only part of the page; both now stop paging instead of skipping text.
- **Notice re-close.** A notice or late answer already written to a reopened card is reported as
  delivered even when re-closing the card fails, so the caller does not send a duplicate standalone
  message; a duplicate notice no longer increments the folded-notice counter.
- **Escaping.** Commentary and model-wait lines are HTML-escaped like notices before they go into
  the `<font>` progress line.
- **Release gates.** The CI matrix now covers all 17 builds (2026.12.10 was missing);
  `tools/check_docs.py` fails when the workflow matrix differs from the supported builds, when
  `FUNCTION-REFERENCE.md` or `RELEASING.md` drift, or when a public doc contains local host
  information. `tools/selftest_install.sh` strips the CR a native Windows Python emits.
- **Tests.** The v5.9 reliability suite now covers a resolved-without-delivery page and a partially
  delivered page (21 -> 24 test assertions); documentation counts are generated from the suite list.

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
0 failed (445 assertions executed) on the 2026.12.10 bundle, `tools/verify_patch.py`
forward and reverse byte-exact, `tools/check_docs.py` OK, `tools/selftest_install.sh` green.

### v5.9 — failure paths stop reporting success

The reliability release: all 16 supported builds at the time share the same change set, and only
failure handling, the installer and the release gates changed.

- **Failed pages stop paging.** `breakAnswerPage()` advances `answerPageOffset` only when the
  page was really written; a failed page close stops paging instead of skipping that text.
- **A card that cannot be re-closed is not "delivered".** `appendNotice()` returns `false` and
  `continueClosed()` returns `null`, so the caller falls back to a standalone message or a new
  card instead of leaving a card stuck in the generating state.
- **Card entry points are serialised.** `appendNotice`, `continueClosed`, `closeWithResult` and
  `deleteElementForced` run on `enqueueSessionOp()`, and `closeWithResult` re-checks
  `this.state` after every await.
- **Card capacity is a JSON budget.** `cardContentJsonBytes()` measures the serialised elements
  (24 KB per card / 20 KB per page, with 4 KB reserved for the status line, notice lane, divider,
  tool panel and note) instead of raw text.
- **Rate limits are never retried.** `429`, `99991400`, `99991403` and HTTP 429 are no longer
  retried on any build.
- **No leaked timers.** `onCleanup` releases the tool heartbeat interval and the block-idle grace
  timer; the partial-update chain carries a `.catch`.
- **Installer.** Generated rows are TAB-separated with repository-relative paths, backup
  enumeration is glob-safe, the channel pre-flight runs before the monitor is touched, the
  exit-code contract `0/1/2/3/4/5/6` is enforced by `tools/check_docs.py`, lock reclaim is atomic,
  pristine backups are kept per hash, `--` passes through and a failed `--restart` health probe
  returns non-zero.
- **Release gates.** `tools/check_docs.py` recomputes every artifact hash, `RELEASE-PINS.json` is
  an out-of-tree trust anchor that `tools/finalize.py` never writes, and `tools/verify_patch.py`
  asserts the supported set against `patches/MANIFEST.json`.

### v5.8 — re-anchored to 2026.12.7

`@openclaw/feishu@2026.12.7` merges the `reply-delivery-result-*.mjs` chunk into
`chat-*.mjs`, renames the remaining chunks (`channel-C3mooexS`, `monitor-Dbx-niQv`) and adds
send/read authority capture (`captureFeishuSendAuthority`, `captureChannelReadAuthority`,
`resolveDirectPeerId`). The monitor delta is nine import-header lines and the channel delta
sixty-four lines, all outside the anchors: the 41 monitor and 7 channel hunks re-anchored
with zero manual edits, and the change set is byte-identical to v5.7 (1622 + 82 monitor
lines, 26 channel lines).

### v5.7 — re-anchored to 2026.12.6

`@openclaw/feishu@2026.12.6` refactors the reply dispatcher: the `delivery` object moved out
of the return value into a `const delivery = { … }` (one nesting level shallower), the
streaming-start backoff map moved into the channel chunk, `replyOptions` gained
`onPreparedAgentRunStart` / `onAgentRunTerminalOutcome` ahead of `onModelSelected`, and the
dispatcher parameters gained `sourceTarget`. Nine of the 41 anchors needed a one-time
adjustment (the moved block, the shallower indentation and the two new hooks); the other 32
matched byte-exactly. The change set is identical to v5.5: 1622 added and 82 removed lines,
no symmetric difference.

### v5.6 — release conventions documented

Documentation-only release: `RELEASING.md` states the standing rule that every change ships as
a tagged release, with the versioning scheme, gate checklist, required release-note contents,
tag rules and deploy rails. `AGENTS.md` points to it, the READMEs list it, and
`tools/finalize.py` / `tools/check_docs.py` cover it in the root `SHA256SUMS`. No bundle changed:
the pristine/patched pairs, patch bytes and hunk counts are byte-identical to v5.5, so a host
already on v5.5 needs no re-install.

### v5.5 — re-anchored to 2026.12.5

`@openclaw/feishu@2026.12.5` is the same change set on a moved bundle: upstream renamed the
content-hashed chunks, replaced the `parentPeer` ternary with a `peerId` variable, added
`parentId` to the ingress access context and started passing `senderReplyText` for comment
threads (the 12.4 comment bug). None of those lines touches a patch anchor, so the 41 monitor
hunks re-anchor uniquely and the 7 channel hunks are byte-identical to 12.4. The card, notice,
tool-panel and delivery paths are unchanged.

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
| `2026.12.10` | snapshot prefix map, chunk renames | hunk 16 rebased by hand, same 41 + 7 change set |
| `2026.12.12` | chunk renames, group-policy helper rename, progress `toolIcons`, pre-dispatch/reply-target refactor, audio context fields, open-group warning rewording | all outside the hunks — re-anchored unchanged, 41 + 7 |
| `2026.12.13` | build-only re-chunk: import headers regenerated, chunk filenames renamed, six dynamic imports updated | no runtime code change — re-anchored unchanged, 41 + 7 |
| `2026.12.15` | runtime refactor: streaming close/finalization, delivery fallback, `sendTextReply`/`sendMediaReplies`, import/chunk churn, comments stripped | manually rebased; own bundle + channel patch, 42 + 7 hunks |
| `2026.12.16` | chunk renames in the monitor import header and the channel dynamic imports; the message-action sender resolves the media URL first and reads `text`/`message`/`caption` for a media thread-reply | all outside the hunks — re-anchored unchanged, same 42 + 7 patch bytes |
| `2026.12.17` | build-only re-chunk: three chunk import renames in the monitor header (`chat-*.mjs`, `channel-*.mjs`, `monitor-*.mjs`) and, in the channel bundle, the `chat-*.mjs` import plus two dynamic-import renames (`monitor-*.mjs`, `channel.runtime-*.mjs`) | no runtime code change — re-anchored unchanged, same 42 + 7 patch bytes |
| `2026.12.18` | chunk renames and local `provider_http_exports` re-export of `readProviderJsonResponse` (3 call sites); `senderOpenId` from the event, `isFeishuSenderAuthoredContent` gate on the command probe, `CommandInterpretationSuppressed`, base sequential key for non sender-authored content | 41/42 monitor hunks re-anchored; hunk 2 merged at the provider-http call-site line; channel unchanged, 42 + 7 hunks |

## Verification

```sh
sha256sum -c SHA256SUMS
cd tests && node run-all.mjs ../patches/2026.12.18/patched.mjs
python3 tools/check_docs.py
python3 tools/verify_patch.py --all=patches
```

Expected: `10/10 suites passed, 0 failed` on the 2026.12.18 / 2026.12.17 / 2026.12.16 / 2026.12.15 / 2026.12.13 / 2026.12.12 / 2026.12.10 / 2026.12.7 / 2026.12.6 /
2026.12.5 / 2026.12.3 / 2026.12.1 / 2026.11.13 bundles (448 assertions executed).
`2026.11.10` / `2026.11.12` run `7/10` with 293 assertions executed and three skipped suites (no channel
bundle next to a pre-v5.3 monitor bundle); the older builds run `6/10` with 191.
`tools/check_docs.py` counts 445 assertions statically and re-checks every documented hash,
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
| `4` | the channel-bundle phase failed: a pre-flight failure modifies nothing (it runs before the monitor is touched); if the channel bundle changes between the pre-flight and the write, the monitor is already patched and `--rollback` restores it |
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
tests/                         10 suites, 445 static assertions (tests/suites.json)
tools/finalize.py              regenerates patches, manifest, installer blocks and sums
tools/verify_patch.py          forward/reverse byte-exact verification
tools/adapt_patch.py           anchor adapter for re-deriving a patch on a new build
tools/check_docs.py            docs / installer / sums / history consistency gate
tools/selftest_install.sh      internal release-tree install matrix (34 cases; needs pristine bundles)
tools/pin_release.py           RELEASE-PINS.json maintenance (--check / --accept)
tools/release_common.py        shared release helpers
RELEASE-PINS.json              out-of-tree trust anchor that finalize.py never writes
```

The internal release tree additionally keeps the reviewed `original.mjs` / `patched.mjs`
pairs, the channel bundles and `tools/selftest_install.sh` (the 34-case install matrix)
so a patch can be regenerated, byte-verified and installed in a temp sandbox; the
public repository ships none of them.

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
