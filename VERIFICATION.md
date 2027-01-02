# Verification — openclaw-feishu-patch 2026.11.1 / 2026.11.2 / 2026.11.3 / 2026.11.5 / 2026.11.6 / 2026.11.7 / 2026.11.9 / 2026.11.10 / 2026.11.12 / 2026.11.13 / 2026.12.1 / 2026.12.3 / 2026.12.4 / 2026.12.5 / 2026.12.6 / 2026.12.7 / 2026.12.10 / 2026.12.12 / 2026.12.13 / 2026.12.15 / 2026.12.16 / 2026.12.17 / 2026.12.18 / 2026.12.19 / 2026.12.20 / 2026.12.21 / 2026.12.22 / 2026.12.24 / 2026.12.27

Current supported builds: **`@openclaw/feishu@2026.12.27`** (current),
**`@openclaw/feishu@2026.12.24`**,
**`@openclaw/feishu@2026.12.22`**,
**`@openclaw/feishu@2026.12.21`**,
**`@openclaw/feishu@2026.12.20`**,
**`@openclaw/feishu@2026.12.19`**,
**`@openclaw/feishu@2026.12.18`**,
**`@openclaw/feishu@2026.12.17`**,
**`@openclaw/feishu@2026.12.16`**,
**`@openclaw/feishu@2026.12.15`**,
**`@openclaw/feishu@2026.12.13`**,
**`@openclaw/feishu@2026.12.12`**,
**`@openclaw/feishu@2026.12.10`**,
**`@openclaw/feishu@2026.12.7`**,
**`@openclaw/feishu@2026.12.6`**,
**`@openclaw/feishu@2026.12.5`**,
**`@openclaw/feishu@2026.12.4`**, **`@openclaw/feishu@2026.12.3`**,
**`@openclaw/feishu@2026.12.1`**,
**`@openclaw/feishu@2026.11.13`**,
**`@openclaw/feishu@2026.11.12`**,
**`@openclaw/feishu@2026.11.10`**, **`@openclaw/feishu@2026.11.9`**,
**`@openclaw/feishu@2026.11.7`**, **`@openclaw/feishu@2026.11.6`**,
**`@openclaw/feishu@2026.11.5`**, **`@openclaw/feishu@2026.11.3`**,
**`@openclaw/feishu@2026.11.2`** and **`@openclaw/feishu@2026.11.1`**.
2026.11.8 is not vendored. 2026.11.12 ships the byte-identical monitor bundle to
2026.11.10 and reuses its patch bytes. 2026.11.13 ships a new pristine bundle
(`fc492c8c…`, same 246,305 bytes) whose only differences are dependency chunk
filenames in the import header, outside every hunk; its own 41-hunk patch
re-anchors cleanly and lands on `26510bf2…`.

2026.12.15 is a runtime-changing upstream build: the monitor bundle rewrites streaming
close, delivery finalization/fallback, media replies and reply progress callbacks, strips
JSDoc comments and renames chunks/imports; the channel bundle only renames chunks/imports
and strips comments. The reviewed v5.14 change set was rebased by hand onto it (28 monitor
hunks re-anchored byte-exactly, 13 merged) and the regenerated monitor patch has 42 hunks
while the channel patch keeps 7; see `## v5.15 — manually rebased onto 2026.12.15`.

2026.12.16 is a small upstream step: the monitor bundle renames two chunk imports and the
channel bundle renames two dynamic imports and reorders the message-action sender (media
URL resolved first, `text`/`message`/`caption` for a media thread-reply). Every edit is
outside the patch hunks, so the v5.15 change set re-anchors byte-exactly with the same
patch bytes (42 + 7 hunks); see `## v5.16 — re-anchored onto 2026.12.16`.

2026.12.17 is a build-only re-chunk: the monitor bundle renames three chunk imports and the
channel bundle renames the same `chat-*.mjs` import plus two dynamic imports; no runtime
code changed. Every edit is outside the patch hunks, so the v5.16 change set re-anchors
byte-exactly with the same patch bytes (42 + 7 hunks); see
`## v5.17 — re-anchored onto 2026.12.17`.

2026.12.18 is a small runtime-changing upstream build: the monitor bundle renames chunks and
re-exports `readProviderJsonResponse` through a local `provider-http-*.mjs` chunk (three
call sites now use the `provider_http_exports` member call); `senderOpenId` is derived from
`event.sender.sender_id.open_id`, the command probe body is gated on
`isFeishuSenderAuthoredContent(ctx)`, dispatch adds `CommandInterpretationSuppressed` and
non sender-authored content keeps the base sequential key. The channel bundle only
renames imports. 41 of 42 monitor hunks re-anchor byte-exactly and hunk 2 is merged at the
provider-http call-site line; channel 7 hunks are unchanged; see
`## v5.18 — re-anchored onto 2026.12.18`.

2026.12.19 is a runtime-changing upstream build: the monitor bundle renames `channel-*` and
`monitor-*` imports and hardens WebSocket ingress lifecycle cleanup. A captured terminator can
no longer close or report against a newer socket, reconnect installs a fresh terminator, and
cleanup clears the active client and terminator consistently. The channel bundle only renames
two dynamic imports. All 15 monitor and 2 channel upstream edit blocks are outside the reviewed
hunks, so all 43 monitor and 8 channel hunk bodies re-anchor byte-exactly and both patch files
keep their 12.18 bytes. The 12.19 patched outputs change because they carry the upstream code;
see `## v5.20 — re-anchored onto 2026.12.19`.

2026.12.20 is a build-only re-chunk of 12.19: the monitor bundle renames its `channel-*` and
`monitor-*` imports, and the channel bundle renames its two dynamic imports. No runtime code
changed and every upstream edit is outside the reviewed hunks, so all 43 monitor and 8 channel
hunk bodies re-anchor byte-exactly and both patch files keep their 12.19 bytes. The 12.20
patched outputs change because they carry the renamed imports; see
`## v5.21 — re-anchored onto 2026.12.20`.

2026.12.21 is a runtime-changing upstream build: the monitor bundle renames its `chat-*`,
`channel-*` and `monitor-*` imports and changes two runtime lines. `rawBody` for the inbound
agent message is now an empty string when an audio transcript exists and `ctx.content`
otherwise; the bitable comment-flow session peer id uses `commentTarget` instead of the
generic `comment-doc:...` key. The channel bundle renames its `chat-*` import plus two
dynamic imports. All upstream edits are outside the reviewed hunks, so all 43 monitor and
8 channel hunk bodies re-anchor byte-exactly and both patch files keep their 12.20 bytes.
The patched outputs change because they carry the upstream code; see
`## v5.22 — re-anchored onto 2026.12.21`.

2026.12.22 is a runtime-changing upstream build. The channel bundle moves outbound text and
action replies to a context/reply-anchor API, adds topic-aware reply anchoring
(`resolveFeishuPartReply`, `resolveFeishuActionAnchor`) and payload-receipt tracking, and
adds a direct `sendOutboundText` call for the media fallback. The monitor bundle derives
`topicThreadId` from the topic root or a native reply target and passes it through ingress,
route and reply contexts. The reviewed change set was manually rebased: all 43 monitor
hunks re-anchor cleanly, while the channel patch becomes 9 hunks to keep the new media
fallback on the never lane. See `## v5.23 — re-anchored onto 2026.12.22`.

2026.12.24 is a runtime-changing upstream build centred on tenant-token handling and
CardKit request reliability. The client chunk adds per-client tenant-token caches
(`createSdkTokenCache`), replay-authority checks (`captureTenantReplayAuthority`) and
one-time token-refresh retries for CardKit requests and managed message deletes
(`createManagedMessageAttempt`). The monitor bundle derives the card-token cache from the
credential owner (`createCardTokens` / `getCardTokens` / `fetchToken`) and rewrites
`requestCardKit` as a single replay-checked request path that refreshes the token once on
code 99991663 and classifies non-zero responses; `discard()` deletes through
`createManagedMessageAttempt`. The channel bundle only renames chunks/imports, and the
other supporting chunks only carry renamed import/re-export lines. See
the v5.24 section for the original rebase and v5.25 for subsequent fixes.

2026.11.3 is a mirrored build: its `monitor.account-*.mjs` is byte-identical
to the 2026.11.2 pristine bundle, so the release adds it without new patch
bytes (see "Why 2026.11.3 is a mirrored build").

The current release ships layout v4 on 2026.11.9 and later (layout v3 on older
builds), the per-turn rotating prewarm line (static `⏳ 思考中...` on older
builds), the 250 ms streaming throttle and the per-turn Feishu API call counter;
v5.11 adds the paging, notice-close and HTML-escaping fixes. The 2026.10.10
release is not part of this tree; hosts still on 10.10 must upgrade the plugin
before installing.

v5.26 adds `2026.12.27` as a mirror of `2026.12.24`. The two upstream files match
byte for byte. The current build therefore retains the following v5.25 behavior:

Failed late writes attempt to close a reopened card and retain the highest sequence.
Rate limits no longer trigger a notice replacement. Cosmetic writes cancel on timeout,
coalesced updates keep the latest value and CardKit counters include token replays.
Each inbound turn has a private notice bus. Detached sends use normal delivery rather
than guessing a card. Deduplication only considers the four visible notices.
The monitor has 48 hunks; the channel retains its 9 hunks. There are now 29 supported builds.

## Artifacts

| file | SHA-256 |
| --- | --- |
| `patches/2026.11.1/feishu-tool-aggregation.patch` | `96e8d56000099b288abd3f4ad18b5a1c25d48e970178f79a5f568402af7fe78d` |
| `patches/2026.11.2/feishu-tool-aggregation.patch` | `7c7bd2e92f065e534ea1b5a3af1f68f98718310e33bce8cbc1e4e81ff4a50b35` |
| `patches/2026.11.3/feishu-tool-aggregation.patch` | `7c7bd2e92f065e534ea1b5a3af1f68f98718310e33bce8cbc1e4e81ff4a50b35` |
| `patches/2026.11.5/feishu-tool-aggregation.patch` | `f8854896382e11bfa59b309721fb43fcb5377cee62190e00aee1d94ab6d1769e` |
| `patches/2026.11.6/feishu-tool-aggregation.patch` | `6cfb4e64dab5822619ce826ae61d57d3ffaa4ceb9fb71896e827c391a1728133` |
| `patches/2026.11.7/feishu-tool-aggregation.patch` | `60176a5546782dc821a7611015c96d2bb72da4ad0b3762035cbd901fbf9769c5` |
| `patches/2026.11.9/feishu-tool-aggregation.patch` | `7dc969f49c0da7a7f18569c772ba0a27b93de7b637990d3f5f8af42e03cb42a0` |
| `patches/2026.11.10/feishu-tool-aggregation.patch` | `51a0fc65db158f4ba2e71b67827758ef3e3fe772fff0ddd77803bfeda8a2538d` |
| `patches/2026.11.12/feishu-tool-aggregation.patch` | `51a0fc65db158f4ba2e71b67827758ef3e3fe772fff0ddd77803bfeda8a2538d` |
| `patches/2026.11.13/feishu-tool-aggregation.patch` | `6c5caadbe3d4b5b67a98a90bf226cbda6187d318228662362afdb8c092799e04` |
| `patches/2026.12.1/feishu-tool-aggregation.patch` | `8661adf4afa31a67bf07dd405d28ca22b652dfa8f3a3df7e37b033848c55398d` |
| `patches/2026.12.1/channel.patch` | `6123935d7eb80cf69c3194bf4f746e130bf77106b6b49d5da00d95be7539996c` |
| `patches/2026.11.13/channel.patch` | `6123935d7eb80cf69c3194bf4f746e130bf77106b6b49d5da00d95be7539996c` |
| pristine channel bundle, 2026.12.1 | `553a51b9493f22510ffa7d05ff187ce69c86878bd1a3c9aee620d44745395d78` |
| patched channel bundle, 2026.12.1 | `8faceb4898ebbaa8fd6536cb0a7e15648846b61b9369ee94d4a1e5c6ea456875` |
| pristine channel bundle, 2026.11.13 | `cb2e5061d1215ce632b12136ae678966e490f4fed6847fc542ac133787728527` |
| patched channel bundle, 2026.11.13 | `18c94a789d7c161e63549e66345c3c2a3e56d4476adb7c12b8ecb69d44e5ffcb` |
| pristine bundle, 2026.11.1 | `6dbfa74bcad154b68d206f7d54883b8679a3b308332954a29f2d0f91af7bddb7` |
| patched bundle, 2026.11.1 | `258a4c484ce018f1bf23330488f103ce059fd01c113b11df90a23169213c17ec` |
| `patches/HISTORY.json` (previous patched builds) | every previous patched build; installer `KNOWN_PATCHED` block |
| pristine bundle, 2026.11.2 | `44f6d50f1fe6dbfa9cfb12aef47e954589391929721d985deb2ecf976de4aab6` |
| patched bundle, 2026.11.2 | `3f881e87fd5f763ad9bcf2b599858618eca17f98872aa0deb8bdcfa0480cd38e` |
| pristine bundle, 2026.11.5 | `8d5cfbd6d9baf330da775a20850de522e62802d211d43f8af91f5063266d9e07` |
| patched bundle, 2026.11.5 | `cb9c1eedd73958b3084c72e5a44aa3df3871cd088c9b87e281c4e97f82f3e7e1` |
| pristine bundle, 2026.11.6 | `36a2c58e4e0b8887e372cf881321c4c0c876a35e9039f5b6b72326122d29517c` |
| patched bundle, 2026.11.6 | `8e7f5f5f4ffbea6fa5b2291953cc323c61881981ee1e58b3e238c5bb736587dd` |
| pristine bundle, 2026.11.7 | `1bee687d4849b1628d536ee8490f66b6ae761d2bfc980fd24ffaa53a4259d74e` |
| patched bundle, 2026.11.7 | `c5175b2cbe946cd60c1df09871e0ccdb25e2c99ccb22a1774105df4ab8b35965` |
| pristine bundle, 2026.11.9 | `359a1e8eb4e072a0f6cccd3f0b7cb63a4cec4194d678e87c286737a4bab5b880` |
| patched bundle, 2026.11.9 | `07b165dd19a4b529571b22646d7f8441fa34b07f41926cf37f1e8e268e091bc7` |
| pristine bundle, 2026.11.10 | `b29209583f72f4469788834539de9a28c7ecef4f2366c82da95b1a7760a75cdc` |
| pristine bundle, 2026.11.13 | `fc492c8c6d931114832958dca857a7c95c2c9ae49384fafb4bf9cf042c67b327` |
| patched bundle, 2026.11.10 | `4b2a5a25fbcab1c78d22ce03e931262b88f160c702d7f16aec98928eb8022008` |
| patched bundle, 2026.11.13 | `26510bf2d28d68e626a4ac4750518122643415a4f86d71c5706b1d1858c3a1bc` |
| pristine bundle, 2026.12.1 | `edf7751f083494d54130cb2f0a8c53859e85bd0e28fa3348841cf599dbca2abf` |
| patched bundle, 2026.12.1 | `20dac2495f5e3e3a2b4eb1aada58286637e65c2b5ed9d494d30783ddf13f826e` |
| `patches/2026.12.3/feishu-tool-aggregation.patch` | `9ae1ec2ec69954e3168fb02859c14581e59ca8755d227e7a1c34e77b756f7b77` |
| `patches/2026.12.4/feishu-tool-aggregation.patch` | `9ae1ec2ec69954e3168fb02859c14581e59ca8755d227e7a1c34e77b756f7b77` |
| `patches/2026.12.4/channel.patch` | `6123935d7eb80cf69c3194bf4f746e130bf77106b6b49d5da00d95be7539996c` |
| pristine bundle, 2026.12.4 | `40bb788ef026b58e6f6a9f5e99f31a5a6d0ba3c3df1b5434fd19acac705db6d6` |
| patched bundle, 2026.12.4 | `da2fdfdb2446c0a062cc140bb8325ba8b4f0fc0b22b7500097ac79f168587622` |
| `patches/2026.12.3/channel.patch` | `6123935d7eb80cf69c3194bf4f746e130bf77106b6b49d5da00d95be7539996c` |
| pristine channel bundle, 2026.12.3 | `c5abbbb12076e5b2a22ad5e08d36141bc3c77f80790929d480cf570bedf60abb` |
| patched channel bundle, 2026.12.3 | `bd1f398152a072135768f0cc62356fdb5e322601a3752ab8435955e07948fe49` |
| pristine bundle, 2026.12.3 | `40bb788ef026b58e6f6a9f5e99f31a5a6d0ba3c3df1b5434fd19acac705db6d6` |
| patched bundle, 2026.12.3 | `da2fdfdb2446c0a062cc140bb8325ba8b4f0fc0b22b7500097ac79f168587622` |
| `patches/2026.12.5/feishu-tool-aggregation.patch` | `9562d4bd87b250bb0a2f6a3d5cf1a28d9a8fa8b054a5cc0ef02969a87bf3cd4d` |
| `patches/2026.12.5/channel.patch` | `6123935d7eb80cf69c3194bf4f746e130bf77106b6b49d5da00d95be7539996c` |
| pristine channel bundle, 2026.12.5 | `45eee7f09b95ee346a2f42643638998d8d06c1c6ce6beb8af435330887d08e77` |
| patched channel bundle, 2026.12.5 | `dfdc698e35d572fe17cf775b8798a1a599874518122261a9ca95c825fb488bc0` |
| pristine bundle, 2026.12.5 | `f7b7a4e088c0ed9678281655c9ac6939dfa202ccdb4b2f7a82a116687160a972` |
| patched bundle, 2026.12.5 | `b04bb8970f311a7f9cab606b28d83217488a3290f8d63d36d6cb8b3d9345bc1f` |
| `patches/2026.12.6/feishu-tool-aggregation.patch` | `8c9bafb5cf3b6c273874c8dda80fdbc5daed6f3b377455aa0e887548ccc4d446` |
| `patches/2026.12.6/channel.patch` | `24da58f6bb6bc18f36e20e4feefa0000c34501f9a40225992fe6569f0ec30ea3` |
| pristine channel bundle, 2026.12.6 | `5888794d3e49e605aad1b9c35bf7e72b5c945f0e4dcd11cae628d9d570bba60d` |
| patched channel bundle, 2026.12.6 | `06f02d68e8f04023e6173658347ac223fc33e809c5bbc5339f6edd818b36aee8` |
| pristine bundle, 2026.12.6 | `ef377fc23399b307d57e4857a7c7710409a62772ad8886dc45676666bda0671e` |
| patched bundle, 2026.12.6 | `ab38b9a766ea2b52c63a52e23775c2903e432819faaa789d545c09dc8035f1d3` |
| `patches/2026.12.7/feishu-tool-aggregation.patch` | `3b5e865002b5398110aeeb83a8e3ae1939c1c76c0b353b251262f05a1859e810` |
| `patches/2026.12.7/channel.patch` | `0d168da014d363cc6f46ee0e3972067c9dc1e29cc0fbbfc39d9974674841e3c3` |
| pristine channel bundle, 2026.12.7 | `25322483e98b380fc14e563abff8c8d6a5de951402a01941836657e743a53865` |
| patched channel bundle, 2026.12.7 | `accf2b92f3b749a2fb8834c66a7e761ad72f2363957cd20069cf9ea0efa5ea9f` |
| pristine bundle, 2026.12.7 | `cf423ac5003f8af67e35dc996b0b32ec6d05e9b1b1a01c87a0841c3c8f5d29b0` |
| patched bundle, 2026.12.7 | `2e2aa1469554f72c1f43b6ca478646ebe164543042d535164da64d59df37125c` |
| `patches/2026.12.10/feishu-tool-aggregation.patch` | `76d1c697da02738745d276ec4f11620ebe56e44b3decd30e36b262f867789c7e` |
| `patches/2026.12.10/channel.patch` | `0d168da014d363cc6f46ee0e3972067c9dc1e29cc0fbbfc39d9974674841e3c3` |
| pristine channel bundle, 2026.12.10 | `77c009eb8ce0502de8300962a8b5db2b57f537af32d1b15c639bbcdda7373aab` |
| patched channel bundle, 2026.12.10 | `357f18c8d510e33793dca1008e94ee1a4ba0af90e77e531ce0febdf5684b4dd1` |
| pristine bundle, 2026.12.10 | `ce27ba40f42d2e868cd0bdec16ed3940dc3432badfb9700c17cccba3fa900709` |
| patched bundle, 2026.12.10 | `12447487d5c3c65d5558b8d6494049b212facb45fefb740ad171e175960a59e6` |
| `patches/2026.12.12/feishu-tool-aggregation.patch` | `bc531dd7ae328eff8e6b34ae807c83b2ddf3384aac8cf612e31398855a3fd8b6` |
| `patches/2026.12.12/channel.patch` | `0d168da014d363cc6f46ee0e3972067c9dc1e29cc0fbbfc39d9974674841e3c3` |
| pristine channel bundle, 2026.12.12 | `becb90667303ed49d2a0fe32f6acad634f7d9aa1c2336ab3593b8d6b4c73fe53` |
| patched channel bundle, 2026.12.12 | `65e86e054dd898b2cc71b099c5c5570d028ab0f8b647adf19a7f79d58f85b064` |
| pristine bundle, 2026.12.12 | `88472966d80142df786f13d2a0eb076b23169f366f471261d8a6b4dccaf6750a` |
| patched bundle, 2026.12.12 | `4af8bad374cb8af7a8b2f732ef81b0bac98f2508da73dfa8bfa818833c13e041` |
| `patches/2026.12.13/feishu-tool-aggregation.patch` | `bc531dd7ae328eff8e6b34ae807c83b2ddf3384aac8cf612e31398855a3fd8b6` |
| `patches/2026.12.13/channel.patch` | `a622550e73ced6f2a250abda7fe3aafd2fc3ea84805c3ff4f90685e1c2c423c4` |
| pristine channel bundle, 2026.12.13 | `4071b2003d8df548d4863ff72f96a0668cef685fd7c93039116095a696c50817` |
| patched channel bundle, 2026.12.13 | `a9ccf8c899d9753cbdc0faf8fa8351c1e7011de591d994276a19f76e94ee5d7b` |
| pristine bundle, 2026.12.13 | `f4f9335649f30377d6a6f45ace85b9703683c0ff6009e197ec8441a8a4797000` |
| patched bundle, 2026.12.13 | `bd7e668f8134bea237f789ffdc5b0ed8cbd2302120a1d587abcc8ab64a4bb451` |
| `patches/2026.12.15/feishu-tool-aggregation.patch` | `2bc3e5d5fb42bdb94374fa700f5467b3afab20d1d59685053b6d3d4b0ba33c7b` |
| `patches/2026.12.15/channel.patch` | `cc6fb6016041616be9635aa6c4addf69898f28d23aa49c825812b18c3ff61ce3` |
| pristine channel bundle, 2026.12.15 | `71f1bc79679de8c733ac85c887b31f9ffec532b8874b848bd9203ed1bc5f1ff5` |
| patched channel bundle, 2026.12.15 | `420a049932fd923be5c4d36754190d90613d92d3bfb15fb2dc5e1114801222d3` |
| pristine bundle, 2026.12.15 | `b083e4b21c5a44e29e71d26a47dd11569162e8487def73b27259a43b1a990a05` |
| patched bundle, 2026.12.15 | `4829fe77f6e61a2654a3fb048c770240b785472d3cf1788751a2013ec0d33671` |
| `patches/2026.12.16/feishu-tool-aggregation.patch` | `2bc3e5d5fb42bdb94374fa700f5467b3afab20d1d59685053b6d3d4b0ba33c7b` |
| `patches/2026.12.16/channel.patch` | `cc6fb6016041616be9635aa6c4addf69898f28d23aa49c825812b18c3ff61ce3` |
| pristine channel bundle, 2026.12.16 | `46932f3ce2d20d77f45a7865345005d5d042b9e335ea190e7ace0575e79e3226` |
| patched channel bundle, 2026.12.16 | `9d628e466a45eba19bda74ecebae365202421f9487d348584dfc213d16494ee4` |
| pristine bundle, 2026.12.16 | `2a90c5e4286ba98792fcac9b9caa4865df2432fe67d36e95af1308ba8f22f26b` |
| patched bundle, 2026.12.16 | `482f3468baa17cc43314f5e8ed7a9ec510b48f3b5412dbe8ce0ba7352d135c3e` |
| `patches/2026.12.17/feishu-tool-aggregation.patch` | `2bc3e5d5fb42bdb94374fa700f5467b3afab20d1d59685053b6d3d4b0ba33c7b` |
| `patches/2026.12.17/channel.patch` | `cc6fb6016041616be9635aa6c4addf69898f28d23aa49c825812b18c3ff61ce3` |
| pristine channel bundle, 2026.12.17 | `0d98a6afdb4c189f0f6e4b14e567d3d2ef43a4100d245b5a7bf23531c094fb23` |
| patched channel bundle, 2026.12.17 | `bfb453425795d0e461eb22af9fdd7e3d02373ce321b4ed9ac64f5ded7812bb4b` |
| pristine bundle, 2026.12.17 | `8fd7ba0751a00db814cf9c9ebed80a1deff70dcf680da2839f0e484dfa33bd39` |
| patched bundle, 2026.12.17 | `bf3e9ce209e3104998c2faa8aff922effa2c6eb2b45421b6e139d658c604f82a` |
| `patches/2026.12.18/feishu-tool-aggregation.patch` | `12200450c4ec25936ca4e5a2cebbf87c85830bafd9f85d5cfd5972a765841eb3` |
| `patches/2026.12.18/channel.patch` | `cc6fb6016041616be9635aa6c4addf69898f28d23aa49c825812b18c3ff61ce3` |
| pristine channel bundle, 2026.12.18 | `33ad233af759e27217fcbb993c27f3653e088e05b61365ff8e90d9b4fba93a00` |
| patched channel bundle, 2026.12.18 | `511585bb050d819957d5bd9a5a3c9798a0c5882e131d73bf6450caf986a1c3ec` |
| pristine bundle, 2026.12.18 | `4f88e6c6307612eb78d46ea24a704be1b8859875bbd8114e8157568444a35f7d` |
| patched bundle, 2026.12.18 | `0e288c2bf353d9bc7b362e8b36f7357ac8a1034f30864e672bfdf798cad3e1b7` |
| `patches/2026.12.19/feishu-tool-aggregation.patch` | `12200450c4ec25936ca4e5a2cebbf87c85830bafd9f85d5cfd5972a765841eb3` |
| `patches/2026.12.19/channel.patch` | `cc6fb6016041616be9635aa6c4addf69898f28d23aa49c825812b18c3ff61ce3` |
| pristine channel bundle, 2026.12.19 | `377c2a845fdf3d0b81c8226ac3e4a441c3fa671dd74db60bd853eed0ea96fd62` |
| patched channel bundle, 2026.12.19 | `0966b433f7b4c14397da2a8763dc91ef25cfc3f8d5efff713cb9bb3bbbad492f` |
| pristine bundle, 2026.12.19 | `df8cd26dd1c85d3a6ec7edb0cc2412373a4bede965a001a57cbe66e6cd0b38c8` |
| patched bundle, 2026.12.19 | `7447d295760f3ccbfcaaa6f40b8307a089c350e9bcc51ccb81010511a961d12b` |
| `patches/2026.12.20/feishu-tool-aggregation.patch` | `12200450c4ec25936ca4e5a2cebbf87c85830bafd9f85d5cfd5972a765841eb3` |
| `patches/2026.12.20/channel.patch` | `cc6fb6016041616be9635aa6c4addf69898f28d23aa49c825812b18c3ff61ce3` |
| pristine channel bundle, 2026.12.20 | `68cd8ac9fecfe5608aba2c04f008656c53a11bb090b1dde50f149c559da014aa` |
| patched channel bundle, 2026.12.20 | `090092a5fe016e92a31fd9ac45164e9cca507d4cab8c2f1c81ae0ec946313fe5` |
| pristine bundle, 2026.12.20 | `b5b9dfb4aaa932a98dddf94d13e53149ba0f3749ab486f1540a074211d4d2a53` |
| patched bundle, 2026.12.20 | `ab722d914a4fb81c4ebaae1f522488ad5c04068ae69d77a16b8c010227b2c1d7` |
| `patches/2026.12.21/feishu-tool-aggregation.patch` | `12200450c4ec25936ca4e5a2cebbf87c85830bafd9f85d5cfd5972a765841eb3` |
| `patches/2026.12.21/channel.patch` | `cc6fb6016041616be9635aa6c4addf69898f28d23aa49c825812b18c3ff61ce3` |
| pristine channel bundle, 2026.12.21 | `e83de3c9edcb42423e46dcb213c833ef2d5680087ad8341533e0a4d83760565d` |
| patched channel bundle, 2026.12.21 | `3e354e3944da712185d91a3c84d18ddce803b319cc297f28b3705e3f5ed202cb` |
| pristine bundle, 2026.12.21 | `27c502e2669e6e70ec8b01e17dff5f46071efd51e2b9b602655e6eb232b7cb74` |
| patched bundle, 2026.12.21 | `593478a43af234aa957f31e70c2bcad47a24d7dd57a9af2ddf53d9d827dd713f` |
| `patches/2026.12.22/feishu-tool-aggregation.patch` | `071e33f372944b364fe488ff7ca94546f9cb478a1dcc600bfb8f1c408b05aa3e` |
| `patches/2026.12.22/channel.patch` | `ca8d5fd2843f386b7dfbdde3efe661ee067f8df4205d43e8afefcd10fa41bb32` |
| pristine channel bundle, 2026.12.22 | `b0a38b9a671edb746c1a0664838220e167d898ac0f5779fa03b4397dbffefc5f` |
| patched channel bundle, 2026.12.22 | `78cc9afbe022ba97437ae3ecbd60251f154f47a0cffdfecae8a1b3ff88b5c48b` |
| pristine bundle, 2026.12.22 | `eb0869b7d8bc6172557a177cd77ab56aea81ae9eaae31c65f42905f59051364f` |
| patched bundle, 2026.12.22 | `c674a5adfa2d9a88d2a06afa890cb5df231ba15432afa2d50714120212fa69ef` |
| `patches/2026.12.24/feishu-tool-aggregation.patch` | `60c3d7cb5d0410a0e1529d681a1618553fa499a60b23a3deefac02e73b681906` |
| `patches/2026.12.24/channel.patch` | `ca8d5fd2843f386b7dfbdde3efe661ee067f8df4205d43e8afefcd10fa41bb32` |
| pristine channel bundle, 2026.12.24 | `7821e749b71fea4dd2ab24c9673e35d3ac5fe1aeadfb1bea89169a5d346448cf` |
| patched channel bundle, 2026.12.24 | `49d633146a3ef18b3d5c11803de0d556483e8492d4bd37b7fcbe95495593bfc7` |
| pristine bundle, 2026.12.24 | `6280379bc98a4cca22dfdb9efe9d7fb51217548f79055652e55b914384d8f59a` |
| patched bundle, 2026.12.24 | `f813219378f67409215cfd30d32847277d1dd6b93dddcf4f7bd5b29b5b812fc1` |
| `patches/2026.12.27/feishu-tool-aggregation.patch` | `60c3d7cb5d0410a0e1529d681a1618553fa499a60b23a3deefac02e73b681906` |
| `patches/2026.12.27/channel.patch` | `ca8d5fd2843f386b7dfbdde3efe661ee067f8df4205d43e8afefcd10fa41bb32` |
| pristine channel bundle, 2026.12.27 | `7821e749b71fea4dd2ab24c9673e35d3ac5fe1aeadfb1bea89169a5d346448cf` |
| patched channel bundle, 2026.12.27 | `49d633146a3ef18b3d5c11803de0d556483e8492d4bd37b7fcbe95495593bfc7` |
| pristine bundle, 2026.12.27 | `6280379bc98a4cca22dfdb9efe9d7fb51217548f79055652e55b914384d8f59a` |
| patched bundle, 2026.12.27 | `f813219378f67409215cfd30d32847277d1dd6b93dddcf4f7bd5b29b5b812fc1` |

The bundle files are not redistributed in the public release; hashes are
reference values for the exact supported builds.

## Patch shape

| item | 2026.11.1 | 2026.11.2 / 2026.11.3 | 2026.11.5 | 2026.11.6 | 2026.11.7 | 2026.11.9 | 2026.11.10 | 2026.11.12 | 2026.11.13 | 2026.12.1 | 2026.12.3 / 2026.12.4 | 2026.12.5 | 2026.12.6 | 2026.12.7 | 2026.12.10 | 2026.12.12 | 2026.12.13 | 2026.12.15 | 2026.12.16 | 2026.12.17 | 2026.12.18 | 2026.12.19 | 2026.12.20 | 2026.12.21 | 2026.12.22 | 2026.12.24 / 2026.12.27 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| hunks | 32 | 32 | 31 | 31 | 32 | 32 | 40 | 40 | 44 | 44 | 44 | 44 | 44 | 44 | 44 | 44 | 44 | 43 | 43 | 43 | 43 | 43 | 43 | 43 | 43 | 48 |
| forward apply | `6dbfa74b…` -> `258a4c48…`, 32/32 anchors unique | `44f6d50f…` -> `3f881e87…`, 32/32 anchors unique | `8d5cfbd6…` -> `cb9c1eed…`, 31/31 anchors unique | `36a2c58e…` -> `8e7f5f5f…`, 31/31 anchors unique | `1bee687d…` -> `c5175b2c…`, 32/32 anchors unique | `359a1e8e…` -> `07b165dd…`, 32/32 anchors unique | `b2920958…` -> `4b2a5a25…`, 40/40 anchors unique | `b2920958…` -> `4b2a5a25…`, 40/40 anchors unique | `fc492c8c…` -> `26510bf2…`, 44/44 anchors unique | `edf7751f…` -> `20dac249…`, 44/44 anchors unique | `40bb788e…` -> `da2fdfdb…`, 44/44 anchors unique | `f7b7a4e0…` -> `b04bb897…`, 44/44 anchors unique | `ef377fc2…` -> `ab38b9a7…`, 44/44 anchors unique | `cf423ac5…` -> `2e2aa146…`, 44/44 anchors unique | `ce27ba40…` -> `12447487…`, 44/44 anchors unique | `88472966…` -> `4af8bad3…`, 44/44 anchors unique | `f4f93356…` -> `bd7e668f…`, 44/44 anchors unique | `b083e4b2…` -> `4829fe77…`, 43/43 anchors unique | `2a90c5e4…` -> `482f3468…`, 43/43 anchors unique | `8fd7ba07…` -> `bf3e9ce2…`, 43/43 anchors unique | `4f88e6c6…` -> `0e288c2b…`, 43/43 anchors unique | `df8cd26d…` -> `7447d295…`, 43/43 anchors unique | `b5b9dfb4…` -> `ab722d91…`, 43/43 anchors unique | `27c502e2…` -> `593478a4…`, 43/43 anchors unique | `eb0869b7…` -> `c674a5ad…`, 43/43 anchors unique | `6280379b…` -> `f8132193…`, 48/48 anchors unique |
| reverse apply | `258a4c48…` -> `6dbfa74b…`, byte-exact | `3f881e87…` -> `44f6d50f…`, byte-exact | `cb9c1eed…` -> `8d5cfbd6…`, byte-exact | `8e7f5f5f…` -> `36a2c58e…`, byte-exact | `c5175b2c…` -> `1bee687d…`, byte-exact | `07b165dd…` -> `359a1e8e…`, byte-exact | `4b2a5a25…` -> `b2920958…`, byte-exact | `4b2a5a25…` -> `b2920958…`, byte-exact | `26510bf2…` -> `fc492c8c…`, byte-exact | `20dac249…` -> `edf7751f…`, byte-exact | `da2fdfdb…` -> `40bb788e…`, byte-exact | `b04bb897…` -> `f7b7a4e0…`, byte-exact | `ab38b9a7…` -> `ef377fc2…`, byte-exact | `2e2aa146…` -> `cf423ac5…`, byte-exact | `12447487…` -> `ce27ba40…`, byte-exact | `4af8bad3…` -> `88472966…`, byte-exact | `bd7e668f…` -> `f4f93356…`, byte-exact | `4829fe77…` -> `b083e4b2…`, byte-exact | `482f3468…` -> `2a90c5e4…`, byte-exact | `bf3e9ce2…` -> `8fd7ba07…`, byte-exact | `0e288c2b…` -> `4f88e6c6…`, byte-exact | `7447d295…` -> `df8cd26d…`, byte-exact | `ab722d91…` -> `b5b9dfb4…`, byte-exact | `593478a4…` -> `27c502e2…`, byte-exact | `c674a5ad…` -> `eb0869b7…`, byte-exact | `f8132193…` -> `6280379b…`, byte-exact |

| item | 2026.11.1 | 2026.11.2 / 2026.11.3 | 2026.11.5 | 2026.11.6 | 2026.11.7 | 2026.11.9 | 2026.11.10 | 2026.11.12 | 2026.11.13 | 2026.12.1 | 2026.12.3 / 2026.12.4 | 2026.12.5 | 2026.12.6 | 2026.12.7 | 2026.12.10 | 2026.12.12 | 2026.12.13 | 2026.12.15 | 2026.12.16 | 2026.12.17 | 2026.12.18 | 2026.12.19 | 2026.12.20 | 2026.12.21 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| hunks | 32 | 32 | 31 | 31 | 32 | 32 | 40 | 40 | 44 | 44 | 44 | 44 | 44 | 44 | 44 | 44 | 44 | 43 | 43 | 43 | 43 | 43 | 43 | 43 |
| forward apply | `6dbfa74b…` -> `258a4c48…`, 32/32 anchors unique | `44f6d50f…` -> `3f881e87…`, 32/32 anchors unique | `8d5cfbd6…` -> `cb9c1eed…`, 31/31 anchors unique | `36a2c58e…` -> `8e7f5f5f…`, 31/31 anchors unique | `1bee687d…` -> `c5175b2c…`, 32/32 anchors unique | `359a1e8e…` -> `07b165dd…`, 32/32 anchors unique | `b2920958…` -> `4b2a5a25…`, 40/40 anchors unique | `b2920958…` -> `4b2a5a25…`, 40/40 anchors unique | `fc492c8c…` -> `26510bf2…`, 44/44 anchors unique | `edf7751f…` -> `20dac249…`, 44/44 anchors unique | `40bb788e…` -> `da2fdfdb…`, 44/44 anchors unique | `f7b7a4e0…` -> `b04bb897…`, 44/44 anchors unique | `ef377fc2…` -> `ab38b9a7…`, 44/44 anchors unique | `cf423ac5…` -> `2e2aa146…`, 44/44 anchors unique | `ce27ba40…` -> `12447487…`, 44/44 anchors unique | `88472966…` -> `4af8bad3…`, 44/44 anchors unique | `f4f93356…` -> `bd7e668f…`, 44/44 anchors unique | `b083e4b2…` -> `4829fe77…`, 43/43 anchors unique | `2a90c5e4…` -> `482f3468…`, 43/43 anchors unique | `8fd7ba07…` -> `bf3e9ce2…`, 43/43 anchors unique | `4f88e6c6…` -> `0e288c2b…`, 43/43 anchors unique | `df8cd26d…` -> `7447d295…`, 43/43 anchors unique | `b5b9dfb4…` -> `ab722d91…`, 43/43 anchors unique | `27c502e2…` -> `593478a4…`, 43/43 anchors unique |
| reverse apply | `258a4c48…` -> `6dbfa74b…`, byte-exact | `3f881e87…` -> `44f6d50f…`, byte-exact | `cb9c1eed…` -> `8d5cfbd6…`, byte-exact | `8e7f5f5f…` -> `36a2c58e…`, byte-exact | `c5175b2c…` -> `1bee687d…`, byte-exact | `07b165dd…` -> `359a1e8e…`, byte-exact | `4b2a5a25…` -> `b2920958…`, byte-exact | `4b2a5a25…` -> `b2920958…`, byte-exact | `26510bf2…` -> `fc492c8c…`, byte-exact | `20dac249…` -> `edf7751f…`, byte-exact | `da2fdfdb…` -> `40bb788e…`, byte-exact | `b04bb897…` -> `f7b7a4e0…`, byte-exact | `ab38b9a7…` -> `ef377fc2…`, byte-exact | `2e2aa146…` -> `cf423ac5…`, byte-exact | `12447487…` -> `ce27ba40…`, byte-exact | `4af8bad3…` -> `88472966…`, byte-exact | `bd7e668f…` -> `f4f93356…`, byte-exact | `4829fe77…` -> `b083e4b2…`, byte-exact | `482f3468…` -> `2a90c5e4…`, byte-exact | `bf3e9ce2…` -> `8fd7ba07…`, byte-exact | `0e288c2b…` -> `4f88e6c6…`, byte-exact | `7447d295…` -> `df8cd26d…`, byte-exact | `ab722d91…` -> `b5b9dfb4…`, byte-exact | `593478a4…` -> `27c502e2…`, byte-exact |

| item | 2026.11.1 | 2026.11.2 / 2026.11.3 | 2026.11.5 | 2026.11.6 | 2026.11.7 | 2026.11.9 | 2026.11.10 | 2026.11.12 | 2026.11.13 | 2026.12.1 | 2026.12.3 / 2026.12.4 | 2026.12.5 | 2026.12.6 | 2026.12.7 | 2026.12.10 | 2026.12.12 | 2026.12.13 | 2026.12.15 | 2026.12.16 | 2026.12.17 | 2026.12.18 | 2026.12.19 | 2026.12.20 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| hunks | 32 | 32 | 31 | 31 | 32 | 32 | 40 | 40 | 44 | 44 | 44 | 44 | 44 | 44 | 44 | 44 | 44 | 43 | 43 | 43 | 43 | 43 | 43 |
| forward apply | `6dbfa74b…` -> `258a4c48…`, 32/32 anchors unique | `44f6d50f…` -> `3f881e87…`, 32/32 anchors unique | `8d5cfbd6…` -> `cb9c1eed…`, 31/31 anchors unique | `36a2c58e…` -> `8e7f5f5f…`, 31/31 anchors unique | `1bee687d…` -> `c5175b2c…`, 32/32 anchors unique | `359a1e8e…` -> `07b165dd…`, 32/32 anchors unique | `b2920958…` -> `4b2a5a25…`, 40/40 anchors unique | `b2920958…` -> `4b2a5a25…`, 40/40 anchors unique | `fc492c8c…` -> `26510bf2…`, 44/44 anchors unique | `edf7751f…` -> `20dac249…`, 44/44 anchors unique | `40bb788e…` -> `da2fdfdb…`, 44/44 anchors unique | `f7b7a4e0…` -> `b04bb897…`, 44/44 anchors unique | `ef377fc2…` -> `ab38b9a7…`, 44/44 anchors unique | `cf423ac5…` -> `2e2aa146…`, 44/44 anchors unique | `ce27ba40…` -> `12447487…`, 44/44 anchors unique | `88472966…` -> `4af8bad3…`, 44/44 anchors unique | `f4f93356…` -> `bd7e668f…`, 44/44 anchors unique | `b083e4b2…` -> `4829fe77…`, 43/43 anchors unique | `2a90c5e4…` -> `482f3468…`, 43/43 anchors unique | `8fd7ba07…` -> `bf3e9ce2…`, 43/43 anchors unique | `4f88e6c6…` -> `0e288c2b…`, 43/43 anchors unique | `df8cd26d…` -> `7447d295…`, 43/43 anchors unique | `b5b9dfb4…` -> `ab722d91…`, 43/43 anchors unique |
| reverse apply | `258a4c48…` -> `6dbfa74b…`, byte-exact | `3f881e87…` -> `44f6d50f…`, byte-exact | `cb9c1eed…` -> `8d5cfbd6…`, byte-exact | `8e7f5f5f…` -> `36a2c58e…`, byte-exact | `c5175b2c…` -> `1bee687d…`, byte-exact | `07b165dd…` -> `359a1e8e…`, byte-exact | `4b2a5a25…` -> `b2920958…`, byte-exact | `4b2a5a25…` -> `b2920958…`, byte-exact | `26510bf2…` -> `fc492c8c…`, byte-exact | `20dac249…` -> `edf7751f…`, byte-exact | `da2fdfdb…` -> `40bb788e…`, byte-exact | `b04bb897…` -> `f7b7a4e0…`, byte-exact | `ab38b9a7…` -> `ef377fc2…`, byte-exact | `2e2aa146…` -> `cf423ac5…`, byte-exact | `12447487…` -> `ce27ba40…`, byte-exact | `4af8bad3…` -> `88472966…`, byte-exact | `bd7e668f…` -> `f4f93356…`, byte-exact | `4829fe77…` -> `b083e4b2…`, byte-exact | `482f3468…` -> `2a90c5e4…`, byte-exact | `bf3e9ce2…` -> `8fd7ba07…`, byte-exact | `0e288c2b…` -> `4f88e6c6…`, byte-exact | `7447d295…` -> `df8cd26d…`, byte-exact | `ab722d91…` -> `b5b9dfb4…`, byte-exact |

| item | 2026.11.1 | 2026.11.2 / 2026.11.3 | 2026.11.5 | 2026.11.6 | 2026.11.7 | 2026.11.9 | 2026.11.10 | 2026.11.12 | 2026.11.13 | 2026.12.1 | 2026.12.3 / 2026.12.4 | 2026.12.5 | 2026.12.6 | 2026.12.7 | 2026.12.10 | 2026.12.12 | 2026.12.13 | 2026.12.15 | 2026.12.16 | 2026.12.17 | 2026.12.18 | 2026.12.19 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| hunks | 32 | 32 | 31 | 31 | 32 | 32 | 40 | 40 | 44 | 44 | 44 | 44 | 44 | 44 | 44 | 44 | 44 | 43 | 43 | 43 | 43 | 43 |
| forward apply | `6dbfa74b…` -> `258a4c48…`, 32/32 anchors unique | `44f6d50f…` -> `3f881e87…`, 32/32 anchors unique | `8d5cfbd6…` -> `cb9c1eed…`, 31/31 anchors unique | `36a2c58e…` -> `8e7f5f5f…`, 31/31 anchors unique | `1bee687d…` -> `c5175b2c…`, 32/32 anchors unique | `359a1e8e…` -> `07b165dd…`, 32/32 anchors unique | `b2920958…` -> `4b2a5a25…`, 40/40 anchors unique | `b2920958…` -> `4b2a5a25…`, 40/40 anchors unique | `fc492c8c…` -> `26510bf2…`, 44/44 anchors unique | `edf7751f…` -> `20dac249…`, 44/44 anchors unique | `40bb788e…` -> `da2fdfdb…`, 44/44 anchors unique | `f7b7a4e0…` -> `b04bb897…`, 44/44 anchors unique | `ef377fc2…` -> `ab38b9a7…`, 44/44 anchors unique | `cf423ac5…` -> `2e2aa146…`, 44/44 anchors unique | `ce27ba40…` -> `12447487…`, 44/44 anchors unique | `88472966…` -> `4af8bad3…`, 44/44 anchors unique | `f4f93356…` -> `bd7e668f…`, 44/44 anchors unique | `b083e4b2…` -> `4829fe77…`, 43/43 anchors unique | `2a90c5e4…` -> `482f3468…`, 43/43 anchors unique | `8fd7ba07…` -> `bf3e9ce2…`, 43/43 anchors unique | `4f88e6c6…` -> `0e288c2b…`, 43/43 anchors unique | `df8cd26d…` -> `7447d295…`, 43/43 anchors unique |
| reverse apply | `258a4c48…` -> `6dbfa74b…`, byte-exact | `3f881e87…` -> `44f6d50f…`, byte-exact | `cb9c1eed…` -> `8d5cfbd6…`, byte-exact | `8e7f5f5f…` -> `36a2c58e…`, byte-exact | `c5175b2c…` -> `1bee687d…`, byte-exact | `07b165dd…` -> `359a1e8e…`, byte-exact | `4b2a5a25…` -> `b2920958…`, byte-exact | `4b2a5a25…` -> `b2920958…`, byte-exact | `26510bf2…` -> `fc492c8c…`, byte-exact | `20dac249…` -> `edf7751f…`, byte-exact | `da2fdfdb…` -> `40bb788e…`, byte-exact | `b04bb897…` -> `f7b7a4e0…`, byte-exact | `ab38b9a7…` -> `ef377fc2…`, byte-exact | `2e2aa146…` -> `cf423ac5…`, byte-exact | `12447487…` -> `ce27ba40…`, byte-exact | `4af8bad3…` -> `88472966…`, byte-exact | `bd7e668f…` -> `f4f93356…`, byte-exact | `4829fe77…` -> `b083e4b2…`, byte-exact | `482f3468…` -> `2a90c5e4…`, byte-exact | `bf3e9ce2…` -> `8fd7ba07…`, byte-exact | `0e288c2b…` -> `4f88e6c6…`, byte-exact | `7447d295…` -> `df8cd26d…`, byte-exact |

- `tools/verify_patch.py --all=patches` -> forward and reverse byte-exact for
  all 29 supported bundle pairs (`ALL_VERSIONS_APPLY_REVERSE_PASS: True`).
- No CRLF, no `\ No newline` markers, no malformed hunks.
- No legacy status-element symbols: `writeStatusContent`, `deleteStatusElement`,
  `statusElementEnabled`, `updateStatus` are absent from both patched bundles.

### Why 2026.11.2 re-anchors instead of re-designing

The 11.1 -> 11.2 upstream delta of `monitor.account-*.mjs` is:

- `//#region` / `//#endregion` markers around every module section (comment-only);
- renamed internal chunk imports (`doctor-contract`, `channel`, `client`, ...);
- card-action hardening: an unresolvable chat type now refuses the action
  instead of defaulting to `p2p`.

None of it touches the streaming-card, progress, details-panel or tool paths.
Re-anchoring the reviewed 11.1 patch onto the 11.2 pristine bundle reproduces
**the same change blocks byte-for-byte**; only the file offsets differ. The core
side is unchanged as well:
`openclaw@2026.11.2` still forwards `replyOptions.onToolStart` in
`dist/dispatch-from-config-*.mjs` and the payload contract is still
`{ itemId, toolCallId, name, phase, args, detailMode }`.

### Why 2026.11.3 is a mirrored build

`@openclaw/feishu@2026.11.3` bumps the package version but ships the same
compiled `.setup/monitor.account-*.mjs` as 2026.11.2 — byte for byte
(`44f6d50f…`, 260608 bytes; checked on six hosts upgraded to
`OpenClaw 2026.11.3`, build `847611d`). The 2026.11.2 patch therefore applies
unchanged and yields `2472f7a1…`. `patches/2026.11.3/` stores only the mirror
of that patch; `tools/finalize.py` maps it through `MIRRORED`, so the
manifest, installer and checksums stay generated from one reviewed pair.



### Why 2026.11.6 is a re-anchored rebuild

`@openclaw/feishu@2026.11.6` ships a new `monitor.account-*.mjs`
(243155 bytes, SHA-256 `36a2c58e…`, chunk `monitor.account-C08HBgRD.mjs`). The
11.5 -> 11.6 delta is 11 diff regions (+22/-14 lines):

- internal chunk renames (`channel-DDrdYVwq.mjs`, `monitor-CDBNol9H.mjs`);
- `normalizeFeishuCommandProbeBody()` keeps line breaks for multiline slash
  commands;
- card actions without a resolvable chat type are refused (with a Feishu notice
  telling the user to retry later) instead of defaulting to `p2p`, and the
  synthetic message event is built with the resolved chat type.

None of it touches the streaming-card, progress, panel or tool paths, so the
reviewed 11.5 patch re-anchors onto the 11.6 pristine bundle unchanged: same 31
hunks and the same change blocks, only offsets and the resulting patched SHA-256
(`a8d6d9fa…`) differ. The card-action hardening is upstream-only behaviour that
this patch does not modify.

### Why 2026.11.10 re-anchors without conflicts

`@openclaw/feishu@2026.11.10` ships a new `monitor.account-*.mjs`
(246305 bytes, SHA-256 `b2920958…`, chunk `monitor.account-x_KliB35.mjs`). The
11.9 -> 11.10 delta is 32 diff regions (+148/-96):

- the broadcast/durable-ingress settlement gains a `drop` terminal state, a
  per-lane `dropped` status, `onDropped` lifecycle plumbing and replay-claim
  commit/release on drop;
- internal caches/backoffs (bot-name cache, streaming-start backoff, reaction
  cache) switch from `Date.now()` to `performance.now()`;
- card-action replay protection moves from an in-memory token map to a
  persistent `createChannelReplayGuard()`, quick-action commands normalize
  through `agentControlText()`, and the invalid-interaction notices are
  consolidated;
- the binding route uses the chat id as its conversation id and `CommandTurn`
  is dropped when no dispatcher exists;
- module/chunk reshuffles (`bot-context-visibility` removed, a new `async-*`
  chunk, renamed `channel`/`chat`/`monitor` chunks, `reply-delivery-result` grew
  by ~3.5 KB).

The streaming-card class (`putElement()` reopen, `writeContent`,
`closeWithResult`), the reply-delivery hook and the layout-v4 card builders are
untouched. The three-way merge (base = 11.9 pristine, ours = 11.9 layout-v4
patched, theirs = 11.10 pristine) therefore produces **zero conflicts**; the
11.9 -> 11.10 diff of the patched bundle equals the upstream delta line for line
(+148/-96), so all 32 reviewed change blocks carry over unchanged. Result: 32
hunks, patched SHA-256 `983a3cc5…`; the 2026-11-25 v4.1 correctness pass
(audit 5.1-5.8) keeps the same 32 hunks and moves the patched SHA-256 to
`5e133638…`, the same-day v4.2 polish pass (batch C) to `cf45c522…`, and the
v4.3 Knowledge fix to `3ba2f9c2…`.
Layout v4, the reopen path, the tool-row
suppression and the prewarm line are unchanged.

### Why 2026.11.9 is a re-anchored rebuild

`@openclaw/feishu@2026.11.9` ships a new `monitor.account-*.mjs`
(244682 bytes, SHA-256 `359a1e8e…`, chunk `monitor.account-DV7uU1MA.mjs`). The
11.7 -> 11.9 delta is 48 diff regions (+217/-213) and is mostly structural:

- section markers revert from `//#region` / `//#endregion` to `// <path>`;
- `dedup-state.ts` / `dedup.ts` and the broadcast-claim helper move earlier in
  the bundle; `bot-context-visibility.ts` is extracted from `bot.ts`;
- the card message send moves from an inline `requestFeishuApi()` call into a
  shared `sendFeishuMessage()` helper imported from the delivery chunk;
- durable ingress gains `deferredLaneOccupancy: "release"` plus a
  deferred/handoff wait (`racePromiseWithAbortSignal`), reaction synthesis
  resolves a missing chat type via `getChatInfo`, and `handleFeishuMessage`
  carries `command` turn metadata.

The streaming-card class (`putElement()` reopen, `writeContent`,
`closeWithResult`), the reply-delivery hook, the tool aggregation and the
`#progress`/panel paths are unchanged. A three-way merge (base = 11.7 pristine,
ours = 11.7 patched, theirs = 11.9 pristine) therefore produces exactly one
conflict, on the section-marker block around
`STREAMING_UPDATE_THROTTLE_MS`: the resolution keeps the 11.9 marker style and
the patch's 250 ms throttle. The 11.7 -> 11.9 diff of the patched bundle equals
the upstream delta line for line (+217/-213), so all 32 reviewed change blocks
survive. Result: 32 hunks, patched SHA-256 `829b2491…`. Card behaviour (reopen,
tool rows, prewarm, progress line) is unchanged.

### Why 2026.11.7 is a re-anchored rebuild

`@openclaw/feishu@2026.11.7` ships a new `monitor.account-*.mjs`
(244117 bytes, SHA-256 `1bee687d…`, chunk `monitor.account-CTBV_Rk9.mjs`). The
11.6 -> 11.7 delta is 12 diff regions (+59/-27 lines) and it touches the
streaming-card path, so the patch had to be re-derived, not merely re-anchored:

- `putElement()` recognises a closed streaming window (`STREAMING_CLOSED_ERROR`
  matches `(code=200850|300309)` at the end of the error), reopens the card with
  two `settings` PATCHes (`streaming_mode: false`, then `true`) and retries the
  PUT once;
- `assertSuccessfulCardKitResponse()` no longer throws on HTTP 400 before
  reading the body, so the CardKit code is available for that decision;
- `updateSettings()` is shared by close and reopen;
- `queueStreamingUpdate()` keeps `previewText`/`previewBlockOffset` and skips a
  replayed delta preview block instead of appending it twice;
- `normalizeFeishuCommandProbeBody()` drops the `@name` stripping, media sends
  pass `mediaAccess`, and two internal chunks are renamed.

The three-way merge (base = 11.6 pristine, ours = 11.6 patched, theirs = 11.7
pristine) produced seven conflicts, all in paths this patch rewrote:
`writeCardContent`, `deleteElementForced`, `updateNoteContent`,
`closeWithResult` (twice), `queueStreamingUpdate` and `onAssistantMessageStart`.
Resolution keeps the patch's layout/progress/panel work and moves every card
write onto the new `putElement()` primitive: `writeCardContent`,
`putElementPayload` and `updateNoteContent` become thin payload builders, while
`putElementWithRetry()` only retries transient 408/429/5xx failures (a closed
window is retried once by `putElement()` itself). The terminal-expiry path
remains as the bounded fallback when the reopen fails. Result: 32 hunks.

The first 11.7 fleet build (`d85f3070…`) still let the chat fill with independent
bubbles during a long turn whose streaming card had already closed: recognized
tool/progress payloads (`Exec`, `Session Search: …`, `Process: <subagent>:<run>`,
`Write: to …`, …) were parsed, failed to join any streaming card (background /
subagent delivery, closed card), and then fell through to the normal text path as
one `post` message each. The follow-up fix keeps the parsed-tool branch terminal:
when a row cannot join a card it is dropped, so the final reply still arrives but no
bare tool row can become its own bubble. The patch is re-hashed as `343976b2…`
(same 32 hunks) and all fleet hosts were re-deployed with it.

### Why 2026.11.5 re-anchors instead of mirroring

`@openclaw/feishu@2026.11.5` genuinely rebuilds `monitor.account-*.mjs`
(242935 bytes, SHA-256 `8d5cfbd6…`, chunk name `monitor.account-B6_SNuhx.mjs`).
The 11.2 -> 11.5 delta is a refactor, not a marker/rename delta:

- helpers moved into the plugin SDK (`readProviderJsonResponse`, `sha256Hex`,
  `enqueueKeyedTask`, `sendJson`, `createStaleWhileRevalidateCache`,
  `truncateWithMarker`, `safeParseJson`, `sliceUtf16Safe`);
- the bespoke `FeishuStreamingFinalizationError` is gone: the card close path
  now returns a channel delivery result and reports partial delivery through
  `createFeishuPartialReplyDeliveryError`;
- the dispatcher gained a core-driven `model-wait` progress lane
  (`modelWaitLine`), and `queueStreamingUpdate` switched from an options object
  to a mode string.

The 11.5 patch was derived with a three-way merge (base = 11.2 pristine, ours =
11.2 patched, theirs = 11.5 pristine), nine reviewed conflicts, then the full
test matrix and a forward/reverse byte-exact check. It is 31 hunks instead of 32
because the upstream refactor removed one anchor region. `model-wait` text is
routed onto the `#progress` line (never into `#content`); the rest of the layout
v3 contract is unchanged.

## Layout v4 + prewarm card contract (2026.11.9)

| element | tag | purpose |
| --- | --- | --- |
| `content` | markdown | answer only (no status line, no reasoning) |
| `progress` | markdown | one stable status line: prewarm, `🔧 N 个工具 · 12s`, `✍️ 生成回复中…`, green `✅ 完成 · N 个工具 · 2m03s`, red failure |
| `divider` | hr | the only horizontal rule (between status line and panel) |
| `detailspanel` | collapsible_panel | collapsed `🧾 过程记录 · N`; body `detailspanel_body` |
| `detailspanel_body` | markdown | `💭 思考` while reasoning; live `🔧 执行中` + groups; final groups with code-span rows |
| `note` | markdown | optional grey identity footer (no extra divider) |

Layout v4 (11.9 patch only; 11.1/11.2/11.5/11.6/11.7 keep layout v3) changes
the card rhythm:

- `#content` is answer-only; reasoning is written into the collapsed panel body
  (`buildThinkingPanelBody`), so the card never shows a blockquote above the
  answer.
- the status line has a fixed `icon · count · elapsed` shape and no longer shows
  the current tool, so it stops reflowing on every tool event; the running tool
  is the `🔧 执行中 · code` line at the top of the panel body.
- tool rows use code spans; the panel body has no summary line (the title carries
  the count, the status line carries elapsed time).
- the completion line is `<font color='green'>✅ 完成 …</font>`; a failed final
  reply writes `<font color='red'>⚠️ 回复失败</font>`.
- the identity note has no `hr` above it.

Prewarm behaviour:

- The patch writes `⏳ 思考中...` into `#progress` as soon as the card is ready
  (log line: `prewarm status ready`); it is cleared (zero-width space) on the
  first token, reasoning chunk or tool event and is not animated.
- `prewarmStatusLine` is reset with the streaming state so a later turn cannot
  inherit it.

Close behaviour:

- tools used: the whole `detailspanel` element is replaced once with
  `🧾 过程记录 · N` plus the final groups; the body fallback keeps the live
  markdown if the panel replace fails.
- no tools, no reasoning: `detailspanel` and `divider` are deleted.
- no tools but reasoning: a `💭 思考记录` panel is kept so the card is not blank.
- `content` is answer-only; the closed card and the delivered reply content are
  the answer.
- the completion line is written to `progress` in green; if that write fails it
  is folded back into `content` so the marker is never lost.

## Streaming window expiry (long turns)

Feishu ends a card's streaming window **10 minutes** after the card is created.
The first write after that returns code `200850` (`ErrMsg: card streaming
timeout`) and every later one `300309` (`ErrMsg: streaming mode is closed`).

Observed before the fix, on a 15-minute turn (2026-11-09):

| time | event |
| --- | --- |
| 16:46:29 | `Started streaming` (card created) |
| 16:56:29 | first `200850` — exactly 600 s after the card start |
| 16:56:29–17:05:02 | 222 failed writes, 130 progress + 46 panel + 46 content |
| 17:05:02 | `turn api calls: total=399 card=396 message=1 reaction=2` |
| 17:05:03 | `Discarded streaming card` |

So roughly half of that turn's 396 card calls were wasted on a card that could
no longer accept writes. The same failure hit the 2026.11.6 build on
2026-11-23: a 14-minute turn made 155 card calls, the card expired exactly 600 s
after creation on a `#progress` write, the turn ended at 07:10:59 and the frozen
card was dropped at 07:11:00, so the answer arrived as a plain message.

Behaviour on 2026.11.7:

- `putElement()` classifies `200850` / `300309` as a closed window, reopens the
  card (`settings`: `streaming_mode: false` then `true`) and retries the write
  once; `isRetryableCardKitError()` still never treats those codes as transient
  retries.
- The patch routes `content`, `#progress`, `#detailspanel_body` and `note`
  writes through `putElement()`, so progress and panel writes recover too — not
  just the answer text. A reopen costs three CardKit calls (two settings PATCHes
  and the retried write) per closed window, i.e. once per 10 minutes per card.
- Reopen is observable: `Streaming window closed; reopening the card` is logged
  and those calls are included in the per-turn `card` counter.
- Fallback: if the reopen itself fails, the session is marked expired, later
  writes are no-ops (one failed call, no retries), `closeWithResult()` deletes
  the frozen card and reports `visibleReplySent: false`, so the normal text
  delivery posts the answer.

Builds 11.1/11.2/11.5/11.6 keep the terminal-expiry behaviour they shipped with:
`isStreamingClosedError()` classifies the two codes as terminal, the first
failure marks the session `expired`, every later write returns `false` before
touching the network, and close deletes the frozen card and reports no visible
reply.

Current patch version: **v5.26** (target build 2026.12.27).

## Test results

The current build passes **12/12 suites, 0 failed, 514 assertions** in the static inventory and
517 assertions executed. Builds through 2026.11.9 execute 191 assertions (6 passed, 6 skipped);
11.10 and 11.12 execute 319 (8 passed, 4 skipped). From 11.13 through 12.22, 485 assertions
run in 11 suites, skipping only the new transport suite.

The installer matrix contains 51 cases. A skipped suite does not count as a pass.

| suite | assertions |
| --- | --- |
| parser/structured-details/content-only helpers | 62 |
| aggregation/status/details | 31 |
| finalization/reliability | 58 |
| streaming-session shape | 71 |
| idle-hold behavior | 6 |
| v5.0 tool outcomes/row chips/paging | 53 |
| v5.1 outbound card policy | 25 |
| v5.3 notice lane/bus/continue-closed | 72 |
| v5.4 CardKit contract | 44 |
| v5.9 reliability/failure injection | 24 |
| v5.19 runtime races/notice routing | 36 |
| v5.25 CardKit transport and recovery | 32 |
| **total** | **514** |

The two version-sensitive suites are branch-aware: `hasReopen` detects the 11.7
`putElement()` layer, so 11.7 asserts the reopen/retry policy while the older
builds assert the terminal-expiry policy, with the same assertion count. The
streaming-session suite locates the upstream module boundary by the bare path
`extensions/feishu/src/streaming-update.ts`, so it works with both the 11.1
`// <path>` and the 11.2+ `//#region <path>` comment styles.

## Additional checks performed

- `node --check` on both patched bundles -> pass.
- `sha256sum -c SHA256SUMS` and `(cd patches && sha256sum -c SHA256SUMS)` ->
  all entries OK.
- `install.sh --check` on pristine 2026.11.2, 2026.11.3, 2026.11.5, 2026.11.6,
  2026.11.7, 2026.11.9 and 2026.11.10 -> `status=pristine version=<build>`
  (11.3 resolves to `version=2026.11.3`, 11.5 to `version=2026.11.5`, 11.6 to
  `version=2026.11.6`, 11.7 to `version=2026.11.7`, 11.9 to
  `version=2026.11.9`, 11.10 to `version=2026.11.10`).
- `install.sh --dry-run` -> `would patch`, target unchanged.
- `install.sh` on a temporary pristine copy -> patched SHA `2472f7a1…`
  (2026.11.2), `9c88ab9b…` (2026.11.5) and `a8d6d9fa…` (2026.11.6); backup
  created; second `--check` ->
  `status=patched`; second install -> `already patched`.
- `patch -R --dry-run` with the 11.2 patch against the patched copy -> OK;
  same for the 11.5 patch (`8d5cfbd6…` <-> `9c88ab9b…`), the 11.6 patch
  (`36a2c58e…` <-> `a8d6d9fa…`), both 31 hunks, and the 11.7 patch
  (`1bee687d…` <-> `343976b2…`), 32 hunks, the 11.9 patch
  (`359a1e8e…` <-> `829b2491…`), 32 hunks, and the 11.10 patch
  (`b2920958…` <-> `5e133638…`), 32 hunks.
- `tools/verify_patch.py --all=patches` -> forward/reverse byte-exact.
- `tools/adapt_patch.py` regeneration -> exact patched SHAs for the reviewed
  bundle pairs.

## Fleet deployment (2026-11-21)

The 2026.11.6 patch was installed on the production fleet (Linux and macOS hosts,
all on `OpenClaw 2026.11.6`, build `06afb10`). Every host reports
`status=patched version=2026.11.6`, keeps one pristine `.monitor.backup-*.mjs`
(`36a2c58e…`) for rollback, passes `5/5` suites, and returns `200` from the
gateway health endpoint after the restart; the plugin log shows
`starting feishu[default] (mode: websocket)` plus a resolved bot `open_id`.

## Fleet deployment (2026-11-23)

The 2026.11.7 patch was deployed to the Linux hosts (all on
`OpenClaw 2026.11.7`, build `e31bbf0`, plugin `@openclaw/feishu@2026.11.7`)
after the plugin upgrade had reset their monitor bundles to pristine. The
rollout was canaried on one host before the rest. Every host reports
`status=patched version=2026.11.7` with bundle SHA-256 `343976b2…` (279915
bytes), keeps one pristine `.monitor.backup-*.mjs` (`1bee687d…`) for rollback,
passes `5/5` suites (181 assertions), and returns `200` from the gateway health
endpoint after the restart; the plugin log shows
`starting feishu[default] (mode: websocket)` plus a resolved bot `open_id` and
`WebSocket client started`.

The macOS hosts followed on 2026-11-24 (`OpenClaw 2026.11.7`, build `393b8ff`,
bun runtime 1.4.4): it also reports `status=patched version=2026.11.7`, bundle
`343976b2…` (279915 bytes), one pristine backup (`1bee687d…`), `5/5` suites
(181 assertions), health `200` and `launchd state=running`. All fleet hosts
run the 11.7 patch; the tool-row suppression follow-up was re-deployed to all of
them. In-place upgrades leave two backups on each host (the previous `d85f3070…`
patch and the pristine `1bee687d…` copy); `install.sh --check` prints the
`pristine_backup=` path, which is the file to restore for a rollback. No `200850`/`300309` event had been logged by then, so
the reopen path still awaits its first real >10-minute turn.

## Fleet deployment (2026-11-25)

The 2026.11.9 patch was deployed to the fleet (Linux and macOS, all on
`OpenClaw 2026.11.9`, build `0032b1d`, plugin `@openclaw/feishu@2026.11.9`) after
the plugin upgrade had reset their monitor bundles to pristine `359a1e8e…`
(244682 bytes). The rollout was canaried on one host first. Every host reports
`status=patched version=2026.11.9` with bundle SHA-256 `829b2491…` (281793
bytes), keeps the pristine `.monitor.backup-*.mjs` (`359a1e8e…`) for rollback
(and the previous 11.9 build as a second backup after the in-place upgrade),
passes `5/5` suites (181 assertions), and returns `200` from the gateway health
endpoint after the restart; the plugin log shows
`starting feishu[default] (mode: websocket)` plus a resolved bot `open_id` and
`WebSocket client started`.

The layout-v4 build (`829b2491…`) was rolled out to the same six hosts after the
v4 card refactor: answer-only `#content`, reasoning in the collapsible panel,
one stable `🔧 N 个工具 · elapsed` status line, counted panel title, green
completion and red failure line, code-span tool rows and no extra dividers.
Every host moved from the v3 11.9 build (`67d9af33…`) in place via the pristine
backup and reports `status=patched version=2026.11.9` with the v4 bundle.

Real-turn check (layout v4, 2026-11-25 12:06-12:13 local): the v4
gateway (started 12:06:33) served a `/new` command through one streaming card
(`Started streaming` 12:12:29 -> `Closed streaming` 12:12:32, prewarm line
present) and opened the health-check turn as a single streaming card at
12:13:05 (`cardId=7711957309862497305`, `prewarm status ready`). The Feishu
message list for the chat shows only `interactive` card messages for these
turns and no standalone `post` tool rows after the v4 build went live, so the
tool-row suppression still holds. The visual layout was confirmed by the
operator on the real client (answer-only content, reasoning inside
`🧾 过程记录`, stable status line, counted panel title, green completion).

## Fleet deployment (2026-11-25, 11.10)

The 2026.11.10 patch was deployed to the four Linux hosts that had been upgraded
(`OpenClaw 2026.11.10`, build `6ea542f`, plugin `@openclaw/feishu@2026.11.10`),
canaried on one host first. Each reports `status=patched version=2026.11.10`
with bundle SHA-256 `983a3cc5…` (289416 bytes), keeps one pristine
`.monitor.backup-*.mjs` (`b2920958…`) for rollback, passes `5/5` suites (181
assertions) and returns `200` from the gateway health endpoint after the
restart; the plugin log shows `starting feishu[default] (mode: websocket)` plus a
resolved bot `open_id` and `WebSocket client started`.

The remaining two hosts (2026.11.9) keep the v4 11.9 patch (`829b2491…`) and
move to the 11.10 patch after their plugin upgrade. Layout v4, the reopen path,
tool-row suppression and the prewarm line are identical on both builds.

## Release checks

- `tools/finalize.py` -> 8 builds, current `2026.11.10`; manifest, installer
  `VERSIONS` block and `patches/SHA256SUMS` agree.
- Root `SHA256SUMS` covers installer, manifest, upgrades and all patches.
- Installer no-upgrade path is bash 3.2 compatible (`${UPGRADES[@]-}`).
- `tools/check_docs.py` -> release checks OK.
- Public-tree hygiene: no hostnames, private IPs, absolute paths or credentials.

## Known limits

- A live Feishu turn is required to confirm the rendered card on a real client:
  prewarm line, progress line placement, compact grouped panel, tool targets and
  the empty-panel removal. Static tests cover the request payloads, not the
  client rendering.
- The `✅ 完成` line applies to the streaming card. A non-streaming static
  fallback card is unchanged.
- Tool rows come from structured `onToolStart` events, with recognized
  tool-summary payloads as the fallback; errors, media, narration and unknown
  payload shapes follow the normal delivery path.
- The panel body is a single markdown element for both renders; no `column_set`
  is used, so the layout is identical on narrow screens.
- The prewarm text is intentionally static (`⏳ 思考中...`); no dot animation and
  no timer.
- The 24-second bounded idle hold is unchanged from the previous release.
- The 11.7 reopen path is covered by unit tests (settings toggle + retried
  write) and a smoke harness, but a real >10-minute Feishu turn is still the only
  end-to-end proof. Watch the first such turn for duplicated text or a reset
  progress/panel element after a reopen; if either appears, the fix is to force
  one element-replace resync after `Streaming window closed; reopening the card`.
- Builds 11.1/11.2/11.5/11.6 keep the terminal behaviour: a turn longer than 10
  minutes freezes the card, close deletes it and the answer arrives as a normal
  message.

## 2026-11-25 v4.1 correctness pass (audit 5.1-5.8) + v4.2 polish pass (batch C)

The 2026-11-25 code-correctness audit (see the audit report) found the panel
tool count could double-count a tool call (guard lagged one HTTP round trip),
the summary lane dropped command detail, the content-write breaker never
recovered, the closed-window judges disagreed, sequence numbers could be
re-read after the token await, and 7 classes of secrets missed redaction.
The v4.1 pass (batch A+B) fixes all of these in the 2026.11.10 patch: the same
32 hunks, patched SHA-256 `5e133638…` (v4: `983a3cc5…`, retained in
`HISTORY.json` for in-place upgrade), 201 assertions. The same-day v4.2 pass
(batch C) adds: HTTP 429 fails fast (single attempt), live panel rows get one
attempt, identical in-flight status lines are not re-sent, panel-write
failures escalate to `runtime.error`, raw/non-preview modes keep tool rows on
the normal message path, the live row no longer echoes the running command,
the dropped-events note is no longer a list item, `lastWriteError` is passed
per call instead of a shared field, `command` aliases to `exec`, and the
sessions/conversations tool names align with the upstream
`TOOL_DISPLAY_CONFIG`. Final patched SHA-256
`90f6b9d8bf3244da903fe13529350e5d07f092424437554110e8099e35b3423b`, patch
SHA-256 `dd53eab8fdfc71859634ffb3c1b13daf1668039e40013baed975da3296c1447d`.

- `tools/verify_patch.py --all=patches` -> forward/reverse byte-exact (8 builds).
- `tools/check_docs.py` -> release checks OK (216 assertions, 3 docs).
- `tests/run-all.mjs` -> **6/6 suites, 0 failed, 275 assertions** against the
  v4.2 bundle (v4.x-gated cases detect their build; older bundles run 181).
- Fleet rollout 23:0x-23:1x local: every deployed host upgraded in place from
  `983a3cc5…` to `5e133638…` (`--check` reports `status=patched`,
  no `outdated` flag), remote run-all 5/5 with 201 assertions, gateway
  restarted outside any open turn, health `200`, `NRestarts=0`, feishu
  websocket reconnects confirmed. A macOS host still needs the 11.10 plugin
  upgrade before this patch applies.

## 2026-11-25 v4.3 Knowledge fix (per-turn standalone tool messages)

While exercising the fleet, one 23:41 local turn emitted 12 messages
(`total=100 card=86 message=12`): the stock openclaw **knowledge** extension
(tools `knowledge_record` "Knowledge Record" / `knowledge_remember`
"Knowledge Remember") was never on `BARE_TOOL_LABELS`, so its tool summaries
escaped the drop lane and rendered as standalone cards. The same leak predates
v4.2 (a 23:13 turn on the v4 bundle already shows `message=2`); the new
workload just called the tool 11 times in one turn. Panel writes were healthy
all day (zero failure log lines), ruling out the fallback chain.

- Fix: `knowledge_record`/`knowledge_remember` added to the bare label set
  (icons 📖/🧠, display names 知识记录/知识记忆), plus a generic fallback — a
  verified kind=tool single-line summary with a title-shaped label (uppercase
  start, ≤4 words) joins the panel instead of leaking, known or not. With the
  v4.1 structured guard in place the fallback mainly suppresses the leak; the
  panel row still comes from the structured lane with real args detail.
- Same 32 hunks, patched SHA-256 `90f6b9d8bf3244da903fe13529350e5d07f092424437554110e8099e35b3423b`,
  patch SHA-256 `dd53eab8fdfc71859634ffb3c1b13daf1668039e40013baed975da3296c1447d`.
- `tools/verify_patch.py --all=patches` -> 8 builds forward/reverse byte-exact;
  `tools/check_docs.py` -> release checks OK (214 assertions); run-all 5/5 with
  214 assertions on the v4.3 bundle (older bundles keep 181).

## 2026-11-25 v4.4 prewarm rotation

The prewarm line `⏳ 思考中...` was the only variant. Per user request the
constant became a reviewed set of six, with one random pick per turn (the
dispatcher is instantiated per inbound message, so the pick is per-turn):

- `⏳ 思考中...`（原句保留）
- `⏳ 正在思考...` / `⏳ 想一想...` / `⏳ 理清思路中...` / `⏳ 稍等片刻...` / `⏳ 组织答案中...`

Still a single static write with no animation and no timer; the variable name
`PREWARM_STATUS_LINE` is kept as the per-turn pick so extraction-based tests are
unchanged. Same 32 hunks, patched SHA-256
`90f6b9d8bf3244da903fe13529350e5d07f092424437554110e8099e35b3423b`, patch
SHA-256 `dd53eab8fdfc71859634ffb3c1b13daf1668039e40013baed975da3296c1447d`,
216 assertions (adds per-turn pick + set-membership checks). Fleet rolled
`3ba2f9c2…` -> `c7d2f94b…` on every deployed host, remote run-all 5/5 with 216
assertions, health 200 on the second probe, `NRestarts=0`.

## 2026-11-26 v4.5 prewarm icon rotation

Per user request the prewarm icon rotates too: the single `⏳` became a reviewed
set of eight (⏳ 🤔 💭 🧠 ⚡ ✨ ☕ 🔮), combined per turn with the six reviewed
texts — 48 combinations, still one static write, no animation, no timer, and the
first real output still clears the line. Icons already carrying meaning
elsewhere on the card (🔧 ✍️ ✅ ⚠️ 💬 🧾) are deliberately excluded. Same 32
hunks, patched SHA-256
`90f6b9d8bf3244da903fe13529350e5d07f092424437554110e8099e35b3423b`, patch
SHA-256 `dd53eab8fdfc71859634ffb3c1b13daf1668039e40013baed975da3296c1447d`,
216 assertions (the two prewarm assertions now pin the icon/text arrays and the
combined pick). Fleet rolled `c7d2f94b…` -> `90f6b9d8…` on every deployed host,
remote run-all 5/5, health 200 on the second probe, `NRestarts=0`.

## 2026-11-26 v4.6 no standalone tool bubbles

One host reported every tool call as its own chat bubble. Forensics on the real
message stream (tenant token, `im/v1/messages` by create time) found **29
interactive messages** in one turn while the gateway logged only **four**
`Started streaming` lines: the 25 extra messages were static cards
(`updated=false`, never written again), not aggregation writes. The cause is a
second, independent sender in core: `dispatch-from-config` posts its own
tool-progress message per tool event unless the channel sets
`replyOptions.suppressToolProgressMessages`, and with `renderMode=card` each of
those plain-text posts is rendered as a card of its own.

Two changes, both compiled into the patch (no new Feishu config keys):

- `replyOptions.suppressToolProgressMessages: previewStreamingEnabled ? true : void 0`
  — while the plugin owns the card, core no longer posts tool progress.
- `recordToolEvent()` now claims a row even when no card is open (state is
  counted, card writes are skipped) and `syncBufferedToolStateToCard()` replays
  the buffered rows into the next card that opens in the same turn, instead of
  the row being posted as a standalone message.

33 hunks, patched SHA-256
`1553e9c3af64aece2b0fb39f50793c40b83ea9a9345ca9d2dd3ec11612971772`, patch
SHA-256 `cb66538bb0bbf720e12989456a1cfe8e130087edcb020d138e84c754d2a035be`,
218 assertions (two version-aware buffering checks in the aggregation suite, two
source checks for the suppression flag and the replay helper). Canary on one host,
then fleet rolled `90f6b9d8…` -> `fafe0a71…` on the rest (the canary was already at the
target build), remote run-all 5/5 with 218 assertions per host, `sha256sum -c`
12/12, health 200 on the second probe, `NRestarts=0`. The deploy
guard also gained a five-minute freshness window: a card left open by an earlier
restart no longer stalls the restart step.

## 2026-11-26 v4.7 structured tool lane restored

v4.6 removed the standalone tool bubbles but also made the rows invisible: core
gates **both** lanes behind one switch. In `agent-runner-run`, `onToolStart` is
wrapped with `shouldEmitToolLifecycle()` =
`progressAllowed() && (shouldEmitStructuredProgress() || allowToolLifecycleWhenProgressHidden)`,
and `shouldEmitStructuredProgress()` is
`progressAllowed() && (suppressDefaultToolProgressMessages === true || shouldEmitToolResult())`.
`suppressToolProgressMessages` alone silenced the text lane **and** left the
lifecycle gate closed, so the card rendered with no tool rows at all.

The fix uses the combination core documents for this case:

- `suppressToolProgressMessages: true` — no per-event text (no bubbles);
- `suppressDefaultToolProgressMessages: true` — core knows the channel renders
  progress itself, which opens the structured lane;
- `allowToolLifecycleWhenProgressHidden: true` — keeps `onToolStart` alive even
  while text progress stays hidden.

`parseBareToolLabel` also admits a single lower-case tool-id token
(`tool_search`, `dispatch_action`); the v4.3 title-shape fallback required an
upper-case first letter, which is exactly why those text rows used to leak as
standalone cards.

33 hunks, patched SHA-256
`1553e9c3af64aece2b0fb39f50793c40b83ea9a9345ca9d2dd3ec11612971772`, patch
SHA-256 `cb66538bb0bbf720e12989456a1cfe8e130087edcb020d138e84c754d2a035be`,
220 assertions. Fleet rolled `fafe0a71…` -> `2aacc800…` on every deployed host
(canary first), remote run-all 5/5 with 220 assertions per host, `sha256sum -c`
12/12, health 200 on the second probe, `NRestarts=0`.

## 2026-11-26 v4.8 no recalled card before the answer

One host showed a card that was then withdrawn right before the answer arrived.
The gateway log named it: `Discarded streaming card: cardId=…` at 21:06:50,
21:09:15, 21:10:59 and 21:20:06. The discard is deliberate code:
`finalTextExceedsStreamingLimit` compared the final answer against
`textChunkLimit` — a *text* chunk setting (1 KB on that host, 4 KB default) —
so any reply past that size deleted the card the user was already reading and
rechunked the answer (the `📄 续页 2/3` cards seen earlier).

The answer now stays in the streaming card up to a card-sized budget:

- `CARD_ANSWER_MAX_BYTES = 26000` (Feishu caps one card near 30 KB of JSON);
- `finalTextExceedsStreamingLimit` measures `Buffer.byteLength(text, "utf8")`
  against that budget, so `textChunkLimit` only governs plain-text chunking.

34 hunks, patched SHA-256
`1553e9c3af64aece2b0fb39f50793c40b83ea9a9345ca9d2dd3ec11612971772`, patch
SHA-256 `cb66538bb0bbf720e12989456a1cfe8e130087edcb020d138e84c754d2a035be`,
223 assertions. Fleet rolled `2aacc800…` -> `d40ad4e1…` on every deployed host
(canary first), remote run-all 5/5 with 223 assertions per host, `sha256sum -c`
12/12, health 200 on the second probe, `NRestarts=0`; the new
fingerprints read `card_answer_budget=2`, `chunk_limit_discard=0`.

User-verified with a real tool turn on a deployed host after the rollout: one card for the
whole turn, tool rows inside `🧾 过程记录`, no standalone tool bubbles, no recalled
card before the answer.

## 2026-11-26 v4.9 one card on block-streaming hosts

One host answered with two cards on every reply. Its `channels.feishu.streaming` carried
`block.enabled: true` (the other hosts do not), and the log showed two streaming
sessions per turn:

```
22:12:41 Started streaming: cardId=…1584 / prewarm ready
22:13:00 Closed streaming:  cardId=…1584
22:13:01 Started streaming: cardId=…1656 / prewarm ready
22:13:03 Closed streaming:  cardId=…1656
```

With block streaming core reports the reply idle after the block phase and sends the
`final` payload about a second later; the idle signal closed the card, so the answer
opened a second one. Two defensive changes, so any host whose config enables block
streaming behaves like the others:

- `BLOCK_IDLE_CLOSE_GRACE_MS = 2500`: while core block streaming is on and a card is live,
  `onIdle` holds the close instead of finalizing; any payload arriving in that window
  cancels the timer and the answer lands in the same card. Hosts without block streaming
  take the original path unchanged.
- `matchesClosedStreamingSettlement`: a `final` payload whose text equals the last cleanly
  closed card's content counts as a duplicate and is not re-sent (block payloads never
  register in `deliveredFinalTexts`, which is why the existing check missed them).

34 hunks, patched SHA-256
`1553e9c3af64aece2b0fb39f50793c40b83ea9a9345ca9d2dd3ec11612971772`, patch
SHA-256 `cb66538bb0bbf720e12989456a1cfe8e130087edcb020d138e84c754d2a035be`,
223 assertions. Fleet is on `1553e9c3…`, remote run-all 5/5 with 223
assertions per host, `sha256sum -c` 12/12, health 200 on the second probe,
`NRestarts=0`; fingerprints `idle_grace=2`, `settlement_dedupe=2`.

### 2026.11.12 rollout (OpenClaw 2026.11.12, build d8f98b6)

`@openclaw/feishu@2026.11.12` ships a `monitor.account-*.mjs` that is
byte-identical to the 2026.11.10 bundle (`b2920958…`, 246,305 bytes), so the
11.10 patch bytes carry over unchanged; the core reply-lane flags the patch
depends on are still present in 2026.11.12
(`suppressToolProgressMessages`, `suppressDefaultToolProgressMessages`,
`allowToolLifecycleWhenProgressHidden`, and
`shouldEmitToolLifecycle = progressAllowed() && (shouldEmitStructuredProgress() || allowToolLifecycleWhenProgressHidden === true)`).

- `patches/2026.11.12/` carries the reviewed bundle pair and the canonical patch
  (`1553e9c3…`, patch `cb66538b…`, 34 hunks); `tools/finalize.py` lists it as the
  current build and keeps `install.sh`, `SHA256SUMS` and the docs in sync.
- `tools/verify_patch.py --all=patches` → forward/reverse byte-exact for every
  bundle pair (`ALL_VERSIONS_APPLY_REVERSE_PASS: True`); `tools/check_docs.py`
  passes with 9 supported versions.
- Verified locally: `5/5 suites passed, 0 failed`, 223 assertions on the
  2026.11.12 bundle.
- Fleet rollout (Linux canary first, then the rest, then macOS): each host reports
  `status=patched version=2026.11.12`, bundle
  `1553e9c3af64aece2b0fb39f50793c40b83ea9a9345ca9d2dd3ec11612971772`, remote
  run-all `5/5` with 223 assertions, gateway `active` (macOS: LaunchAgent
  `running`), health 200 and `NRestarts=0`.

### 2026.11.13 rollout (OpenClaw 2026.11.13, build 4325eea)

`@openclaw/feishu@2026.11.13` ships its own `monitor.account-*.mjs`
(`fc492c8c…`, 246,305 bytes). `cmp` against the 2026.11.12 bundle shows 31
differing bytes and nothing else: the import header's dependency chunk names
(`channel-…`, `reply-delivery-result-…`, `chat-…`, `monitor-…`) were rehashed for
the new build. Every hunk of the reviewed patch sits far below that header, so
the patch text is unchanged (`cb66538b…`, 34 hunks) and the patched bundle is
`c24e1f78…`. The core reply-lane flags are still present in 2026.11.13
(`suppressToolProgressMessages`, `suppressDefaultToolProgressMessages`,
`allowToolLifecycleWhenProgressHidden`, and
`shouldEmitToolLifecycle = progressAllowed() && (shouldEmitStructuredProgress() || allowToolLifecycleWhenProgressHidden === true)`),
so no review block needed rewriting.

- `patches/2026.11.13/` carries the pristine/patched pair and the canonical patch;
  `tools/finalize.py` lists it as the current build (10 supported versions) and
  keeps `install.sh`, both `SHA256SUMS` files and the docs in sync.
- `tools/verify_patch.py --all=patches` → forward/reverse byte-exact for every
  bundle pair (`ALL_VERSIONS_APPLY_REVERSE_PASS: True`); `tools/check_docs.py`
  passes with 10 supported versions; `patch -p1` applies with zero fuzz/offset
  lines and reproduces `c24e1f78…` from `fc492c8c…`.
- Verified locally: `5/5 suites passed, 0 failed`, 223 assertions on the
  2026.11.13 bundle.
- Fleet rollout (canary first, then the rest): each host reports
  `status=patched version=2026.11.13`, bundle
  `c24e1f7828e999b5794ef8fe3d5672fbf3217bb9b6573e525fd25a91d20fc9c5`, remote
  run-all `5/5` with 223 assertions per host, repo `sha256sum -c` 14/14, gateway
  `active`, health 200 on the second probe and `NRestarts=0`.
  A host keeps its previous 2026.11.12 generation directory untouched until the
  installer targets the generation whose `package.json` reports 2026.11.13.

### v5.0 feature set (tool outcomes, row chips, second card)

Shipped on the 2026.11.10 / 2026.11.12 / 2026.11.13 line (the builds that already
carry the v4.6–v4.9 change set). The 11.1–11.9 builds keep their reviewed v4.x
bundles and are not re-derived.

- `patches/{2026.11.10,2026.11.12,2026.11.13}/patched.mjs` carry the same text edits,
  applied by `_v50_edits.py`-style exact replacements: row outcomes from the core
  `item` events, row chips (duration / fan-out / failure), panel folding at 16 rows,
  home-path abbreviation and file-name-only write/edit rows, a 10 s status-line
  heartbeat, subagent rollup, completion-line metadata (failures, subagents, pages,
  duration) and second-card answer paging at 22 KB per page. The completion line carries
  no model label by review decision.
- Every edit is anchored on a unique literal, so a future bundle that changes those
  regions fails loudly instead of silently drifting.
- Local verification: `tools/check_docs.py` passes with 10 supported versions,
  34 hunks on the v5.0 builds and 271 assertions; `tools/verify_patch.py --all=patches`
  returns `ALL_VERSIONS_APPLY_REVERSE_PASS: True`; `tests/run-all.mjs` reports
  `6/6 suites, 0 failed` on 11.10/11.12/11.13 and `6/6` with 181 assertions on the
  older builds (the v5.0 suite self-skips there).
- The new suite covers the page-break state machine directly: page 1 is closed with
  the fitting prefix, page 2 receives the remainder, and a third page is refused
  (`ANSWER_PAGE_MAX_COUNT = 2`).
- Fleet rollout (canary first, then the rest, all in-place upgrades from `c24e1f78…`):
  each host reports `status=patched version=2026.11.13`, bundle
  `3d4515bae3c3164061f6cab069939a75afc9ffc3ee40a33b2e462b793b91a475`, remote run-all
  `6/6` (275 assertions), gateway `active`, health 200, `NRestarts=0`, and the gateway
  log shows `plugins.gateway-load.plugin.feishu loadFailedCount=0.0` plus
  `WebSocket client started` with zero `answer paging failed` / `tool heartbeat failed`
  lines.
### v5.0.1 code review fixes

An independent review of the v5.0 patch (reading every hunk plus a probe that rebuilt the
paging/outcome state machines) found one P0 and two P1 defects; all are fixed for the
2026.11.10 / .12 / .13 line and covered by regressions in `tests/test-v50-1111.mjs`:

- **P0 close-time paging.** `performStreamingClose` captured the session and reset the
  streaming state before its write queue drained, which zeroed `answerPageOffset`. A paged
  answer was then written into one card at full size (a 30 KB write against the 22 KB page
  budget), and a paging task queued by the last flush could open a card during the drain
  that the close never closed (orphan streaming card + duplicate delivery). The close now
  freezes `pageOffsetToClose`, sets `turnClosing` so `ensureAnswerPaging`/`breakAnswerPage`
  refuse to open pages while it drains, slices the close text with that offset, and clears
  the flag in `finally`.
- **P1 non-idempotent tool outcomes.** A repeated `end`/`result` event for one
  `toolCallId` counted the tool (and its failure) twice. Each call id now settles once
  (`settledToolCalls`).
- **P1 stale running chip.** Tools that never emit the item event (MCP, subagent) kept
  `⏳` in the closed card. A row with `running > 0` now drops the chip once
  `toolPhaseCompleted` is set, and the close sets it before rendering the final panel.
- **P2 (same pass).** `exit 1` is no longer a failure; `renderMode: "text"` never pages;
  an over-budget last page is not written (the final fallback takes over); the heartbeat
  only refreshes its own `🔧` line and leaves a commentary/model-wait line alone.

The review nits were closed in v5.0.2 (2026.11.10 / .12 / .13): the dead
`queueFeishuStreamingUpdate` helper is gone, a folded-away group no longer prints an empty
header, a merged row reports the sum of its own call durations instead of the
first-to-last span, and a row pushed out by the 20-row cap leaves the outcome index and
gives back its counted failures (`evictToolRow`), so `❌N` never names a row the panel
cannot show.

- The completion line shows no model and no token count. The model label was reviewed
  out (the card may be read in a group chat); token usage stays in core's session
  metadata (`agentMeta.usage`) and is not exposed to channel reply hooks, so printing a
  number would be fabrication.

### 2026.12.1 rollout (OpenClaw 2026.12.1, build 6a27c35)

`@openclaw/feishu@2026.12.1` ships a smaller `monitor.account-*.mjs`
(`edf7751f…`, 242,935 bytes; the 11.13 bundle was 246,305 bytes). The 11.13 -> 12.1
delta is 12 diff regions (+12/-88 lines) and every change is outside the patch's
reachability surface:

- `parseFeishuMessageEvent`, `parseMessageContent`, `checkBotMentioned`,
  `normalizeFeishuCommandProbeBody` and `FEISHU_MEDIA_MESSAGE_TYPES` moved out of
  the monitor chunk into `reply-delivery-result-*.mjs` (the monitor bundle now
  imports them); the patched file references none of them;
- `agentControlText` is re-exported from `plugin-sdk/interactive-runtime` instead
  of `plugin-sdk/agent-control-runtime` (import header only);
- the reply dispatcher renamed `sendPostReply(text, kind, mentions)` to
  `sendTextReply(text, kind, mentions, useCard = false)`, and the block /
  presentation fallback branch now passes `useCard = !hasPresentationFallback &&
  renderMode === "card" && useStaticCard`. That branch is reachable only when
  streaming is off or backed off, and the patch never called `sendPostReply`;
- the channel chunk switched its Feishu tool actions from a local
  `jsonActionResult()` to the core `jsonResult()`, which is the same
  `textResult(JSON.stringify(value), value)` shape, so tool-result payloads are
  unchanged.

Because the removed 77-line block precedes every hunk, the reviewed 35 hunks
re-anchor at offset -77/-76 with no conflict and no anchor change. Core-side
review: the 11.13 and 12.1 `agent-runner-run` bodies that gate tool progress
(`shouldEmitToolLifecycle`, `shouldEmitStructuredProgress`, the `onToolResult`
handler with `suppressToolProgressMessages` / `allowToolLifecycleWhenProgressHidden`
/ `requiresDurableToolResultDelivery`) are byte-identical, so no review block
needed rewriting.

- `patches/2026.12.3/` is the current build: pristine/patched pair `40bb788e…` ->
  `12af77d7…`, canonical patch `0e428a6a…` (41 hunks), channel pair `c5abbbb1…` ->
  `2185001f…` with the unchanged `6d5d04ae…` patch; `tools/finalize.py` lists it as the
  current build (12 supported versions).
- `tools/verify_patch.py --all=patches` -> forward/reverse byte-exact for every
  bundle pair (`ALL_VERSIONS_APPLY_REVERSE_PASS: True`); the patched bundle loads
  in the real 12.1 plugin module graph (`IMPORT_OK`), which proves the renamed and
  moved chunk imports resolve.
- Verified locally: `6/6 suites passed, 0 failed`, 275 assertions on the
  2026.12.1 bundle.
- The plugin now declares `peerDependencies.openclaw >= 2026.12.1`; the installer
  still selects the patch by the target bundle's SHA-256, so the 12.1 row can
  never be applied to an older build.

### v5.2 unified outbound gate (2026.11.13 and 2026.12.1)

One host also produced standalone messages that were not yield acknowledgments: a
follow-up run's tool progress, a memory extension "Learned" notice and cron/announce
output all reach the channel through the **outbound adapter**, not through the reply
dispatcher, so none of the reply-option switches can see them.

v5.2 routes all of them through one gate:

- the monitor bundle keeps a per-chat registry of the current card (`feishuNoticeBus`,
  published as `globalThis.__feishuNoticeBusV1`) and keeps the closed card's state so it
  can be continued;
- the channel bundle asks the gate before sending any outbound text; when the gate takes
  the text it is written into the card as a grey notice line (up to four lines) and no
  message is sent; a closed card is reopened for the write;
- pass-through stays for media, exec approvals, ask-user cards, cross-chat sends, bare
  links and texts over 800 characters;
- the registry forgets a chat after 15 minutes of inactivity.

Ships for 2026.11.13 (cb2e5061... -> c8ca508e...,
channel patch b72f8a71...) and 2026.12.1
(553a51b9... -> 43c110cd..., channel patch
b72f8a71...). `install.sh` grew a `KNOWN_CHANNEL_PATCHED` block: a host
that carries the previous channel patch restores the pristine `channel-*.mjs` from
`.channel.backup-*.mjs` and patches forward, exactly like the monitor bundle.
`tests/test-outbound-card-1111.mjs` now runs 14 assertions (7/7 suites, 289 total).

## v5.3 — notice lane, continue-closed card and audit fixes

Scope: the 2026.11.13 and 2026.12.1 bundles — monitor `fc492c8c…` -> `fd7382d4…` / `edf7751f…` -> `eab86f51…`, channel `cb2e5061…` -> `cbeb3da8…` / `553a51b9…` -> `57b05a0f…`, monitor patch `78e553d5…` / `bcaee769…`, channel patch `6d5d04ae…` (7 hunks, byte-identical for both builds).

- Notice lane: `resolveFeishuNoticeLane(ctx)` in the channel bundle pins answers, media
  captions, TTS supplement text and comment-target sends to `never`, sends `block`
  payloads on the `progress` lane and everything else on the `notice` lane; the monitor's bus v2
  (`__feishuNoticeBusV2`, `version: 2`) answers only for those two lanes, so a v5.2
  channel is never folded. Keys are normalized (`chat:oc_x` / `feishu:chat:oc_x` / `oc_x`
  collapse to `oc_x`) and account-scoped (`default` and an unnamed account share a key).
- Notices land in a dedicated `#notice` element, keep the newest four lines, and are
  redacted, HTML-escaped and capped at 800 characters; a closed card is reopened, written
  and closed again (`streaming_mode` ends `false`), and an expired or discarded card passes
  the text through. A notice that could not be written leaves the buffer untouched, so a
  later card in the same turn never shows a line the user did not receive.
- A final payload that arrives after the card was closed continues the same card
  (`continueClosed`); an over-budget answer, an expired card or a discarded card falls back
  to a new card.
- Audit fixes: five redaction gaps closed (`curl -u user:pass`, `?key=…`,
  `mysql -pSECRET`, `the password is …`, `认证 token 是 …`), a generic
  tool-summary fallback (`` `ls -la` `` becomes a tool row), detail backticks stripped, the
  panel keeps the newest 16 rows and counts the folded calls, per-element write coalescing,
  error-level logging for undelivered panel writes, a 15 s cooldown probe for the
  content-replace breaker, and an expired card that cannot be deleted is closed instead of
  being left streaming.
- Verified locally: `bash -n install.sh`; `python tools/verify_patch.py --all=patches`
  (forward and reverse byte-exact, monitor and channel); `node tests/run-all.mjs` ->
  `8/8 suites passed, 0 failed` on 2026.11.13 and 2026.12.1, `6/8` on 2026.11.10 /
  2026.11.12 and `5/8` on 2026.11.1 (skipped suites are reported, never counted as
  passes); `python tools/check_docs.py` -> release checks OK; `sha256sum -c` on both
  `SHA256SUMS` files.

## v5.4 — late-answer safety, notice polish, write deadline and installer hardening

Scope: the 2026.11.13 and 2026.12.1 bundles — monitor `fc492c8c…` -> `5ce6e1cc…` / `edf7751f…` -> `3a03e6b6…`, channel `cb2e5061…` -> `cbeb3da8…` / `553a51b9…` -> `57b05a0f…`, monitor patch `d27f414f…` / `043718c0…`, channel patch `6d5d04ae…` (7 hunks, byte-identical for both builds).

- A late final payload that does not continue what the card already shows is appended as a
  labelled `📎 补充` supplement; the answer the user already read is never overwritten.
- `recloseAfterReopen()` retries a retryable close failure exactly like the normal close, so a
  card reopened for a notice or a late answer cannot be left streaming.
- Notices carry a `HH:MM` stamp and a lane icon (`💬` notice, `⏳` progress), an identical
  notice is not stacked twice, and more than four lines add `… 其余 N 条通知已折叠`; the
  completion line reports `折叠 N 条通知`.
- Cosmetic element writes get a 15 s deadline (`withWriteDeadline`) so a hung request cannot
  stall the shared card queue, and a `#notice` element that does not exist yet is created with
  a whole-element replace (that fallback is limited to `#notice`).
- Answer paging covers three pages (66 KB) instead of two.
- `install.sh` output is EPIPE-safe (`out`/`err` + `trap '' PIPE`) and it gained `--rollback`
  (restore the newest pristine monitor/channel backup) and `--restart` (systemd restart plus a
  health probe on Linux, a `launchctl` hint on macOS). `tools/selftest_install.sh` runs the
  whole install matrix (pristine → patch → idempotent → rollback, plus two refusal cases).
- Tests: `tests/suites.json` is the single suite list for `run-all.mjs`, `tools/check_docs.py`
  and these docs; the audit probes moved to `tests/probes/` (removed in v5.14); and a strict-CardKit contract
  suite rejects updates to missing elements, writes while the card is closed and more than ten
  requests per second per card.
- The root `SHA256SUMS` no longer covers `.github/workflows/verify.yml` (a workflow-only commit
  used to make the preceding code commit fail), `patches/HISTORY.json` entries carry a
  `deployed` flag, and the publish script validates the public tree (both sums files plus
  `check_docs.py`) before it pushes anything.

2026.12.3 re-anchors this release unchanged: upstream moved the topic-context hydration
into `resolveFeishuInboundTopicContext()`, renamed `resolveGroupName()` to
`resolveGroupMetadata()` and added an inbound `turnAdoptionLifecycle` admission promise,
all outside the 41 monitor hunks; the channel bundle differs only in three chunk
filenames, so its 7-hunk patch keeps its bytes. Fleet build `40bb788e…` -> `12af77d7…`
(`0e428a6a…`), channel `c5abbbb1…` -> `2185001f…` (`6d5d04ae…`).

Verified locally: `bash -n install.sh`; `python tools/verify_patch.py --all=patches` (forward
and reverse byte-exact, monitor and channel); `node tests/run-all.mjs` -> `9/9 suites passed,
0 failed` on 2026.11.13 and 2026.12.1, `6/9` on 2026.11.10 / 2026.11.12 and `5/9` on
2026.11.1 (skipped suites are reported, never counted as passes);
`python tools/check_docs.py` -> release checks OK; `sha256sum -c` on both `SHA256SUMS` files;
`bash tools/selftest_install.sh` -> every supported version passes.

## v5.26 — support for 2026.12.27

The official `@openclaw/feishu@2026.12.27` package has the same monitor and channel
bytes as `2026.12.24`. Both builds use the same reviewed patches (48 monitor hunks
and 9 channel hunks), including the v5.25 recovery and notice-isolation changes.
The release publishes both patch files under the new build and reuses the original
bundle pair internally. No new patched digest is needed. Hash-based installer output
names the last matching row (12.27) for both packages.

Both builds run all 12 suites (514 static assertions, 517 executed). Real Feishu tool-turn
and client visual acceptance have not been recorded for v5.26.

Publication: `v5.26` points to `167a2ae968be1e090e98b1cfb71c407efacc15f0`.
All 29 matrix jobs and the documentation check passed on this commit.

## v5.25 — CardKit recovery and turn isolation

v5.25 hardens streaming recovery on `2026.12.24` without changing the upstream target.
Failed late writes attempt to close a reopened card and retain the highest sequence.
Rate limits no longer trigger a notice replacement. Cosmetic writes cancel on timeout,
coalesced updates keep the latest value and CardKit counters include token replays.
Each inbound turn has a private notice bus. Detached sends use normal delivery rather
than guessing a card. Deduplication only considers the four visible notices.

The new suite uses the production request method with offline transport and fault injection.
No real Feishu tool turn or visual acceptance is recorded for v5.25.

Publication: `v5.25` points to `f9c467b50e5a542b398142a1098b3f4c0e69df1f`. All 28 patch matrix jobs and the documentation check passed on the tagged commit.

## v5.24 — re-anchored onto 2026.12.24

The supported set grows to **28 builds**, with `2026.12.24` current. The official
`@openclaw/feishu@2026.12.24` npm tarball supplies the reviewed pristine bundles. The
2026.12.22 upstream code remains unchanged in its own build; 12.24 receives its own
reviewed pair.

12.24 is a runtime-changing upstream release centred on tenant-token handling and CardKit
request reliability. The client chunk adds per-client tenant-token caches, replay-authority
checks and one-time token-refresh retries for CardKit calls and managed message deletes.
In the monitor bundle the card-token cache is derived from the credential owner
(`createCardTokens` / `getCardTokens` / `fetchToken`) and `requestCardKit` becomes a single
replay-checked request path that refreshes the token once on code 99991663; the streaming
card's `discard()` deletes through `createManagedMessageAttempt`. The channel bundle only
renames its chunk imports.

The reviewed change set was merged by hand into the new request layer. All 43 prior monitor
hunks were checked: 37 re-anchor byte-exactly and six hunks around the token/CardKit layer
were resolved against upstream. The monitor patch now has 45 hunks: the resolved request
path keeps the reviewed transient-retry classification, the closed-window reopen in
`putElement`, the `this.onApiCall?.("card")` counter and the expired-card guards, while
adopting the upstream token source and replay checks. The channel patch keeps byte-identical
bytes to v5.23 (9 hunks). Test stubs were updated to accept both the old and the new
`requestCardKit` call shape so every supported build still runs the same 11 suites.

Local verification: the current 12.24 build passes **11/11 suites, 0 failed, 482 static
assertions, 485 executed assertions**; all 28 supported builds passed the runtime matrix;
the 50-case installer self-test passed; forward/reverse patch checks, pins and
documentation checks passed.

No real Feishu tool turn or client visual acceptance has been completed for v5.24.
Local function tests and installer fault injection remain separate from real-client
acceptance. Visual acceptance was not recorded for v5.23; the v5.20 confirmation on
2026-12-24 is not carried forward.

Publication: GitHub Release `v5.24` was published from tag commit
`e48f846a8dee1dc62f4f7a9531842503bbbe2321`; GitHub Actions passed all 28 matrix jobs for
the release. The tag is immutable.

## v5.23 — re-anchored onto 2026.12.22

The supported set grows to **27 builds**, with `2026.12.22` current. The official
`@openclaw/feishu@2026.12.22` npm tarball supplies the reviewed pristine bundles. The
2026.12.21 upstream code remains unchanged in its own build; 12.22 receives its own
reviewed pair.

12.22 is a runtime-changing upstream release. In the channel bundle, outbound text and
action replies now use the context/reply-anchor API; new helpers resolve topic and native
message anchors and track outbound payload receipts. The upstream code also adds a direct
`sendOutboundText` call for the media fallback. The monitor bundle derives `topicThreadId`
from the topic root or a native reply target and passes it through ingress, route and reply
contexts. All 43 monitor hunks re-anchor cleanly. The channel change set was manually
rebased across the outbound refactor and now has 9 hunks; the new media fallback call is
explicitly kept on the never notice lane. The notice-lane gating, card-mode policy and
media fallback behavior remain intact.

Local verification: the current 12.22 build passes **11/11 suites, 0 failed, 482 static
assertions, 485 executed assertions**; all 27 supported builds passed the runtime matrix;
the 49-case installer self-test passed; forward/reverse patch checks, pins and
documentation checks passed.

No real Feishu tool turn or client visual acceptance has been completed for v5.23.
Local function tests and installer fault injection remain separate from real-client
acceptance. Visual acceptance was not recorded for v5.21 or v5.22; the v5.20 confirmation
on 2026-12-24 is not carried forward.

Publication: GitHub Release `v5.23` was published from tag commit
`71029d25ded3c3c25ab638309c072bfdd3f6f1ac`; GitHub Actions passed all 27 matrix jobs for
the release. The tag is immutable.

## v5.22 — re-anchored onto 2026.12.21

The supported set grows to **26 builds**, with `2026.12.21` current. The official
`@openclaw/feishu@2026.12.21` npm tarball supplies the reviewed pristine bundles, whose
hashes exactly match the active plugin directories on all six production hosts. The
2026.12.20 upstream code remains unchanged in its own build; 12.21 receives its own
re-anchored reviewed pair.

12.21 renames chunk imports in both bundles and changes two monitor runtime lines: the
inbound message's `rawBody` is now an empty string when an audio transcript exists and
`ctx.content` otherwise; the bitable comment-flow session peer id uses `commentTarget`
instead of the generic `comment-doc:...` key. The channel bundle renames its `chat-*` import
plus two dynamic imports. All upstream edits are outside the reviewed hunks, so the anchor
adapter applied all 43 monitor and 8 channel hunks uniquely; their bodies are byte-identical
to v5.21 and both regenerated `.patch` files keep their 12.20 bytes. The patched monitor and
channel outputs change because they carry the upstream code. Diffing 12.20 patched against
12.21 patched reproduces exactly the upstream delta, with no patch-introduced drift.

Local verification: the current 12.21 build passes **11/11 suites, 0 failed, 482 static
assertions, 485 executed assertions**; all 26 supported builds passed the runtime matrix;
the 48-case installer self-test passed; forward/reverse patch checks, pins and documentation
checks passed. The v5.22 monitor and channel bundles were deployed to all six production hosts
(Linux and macOS). Each host passed the installer check, release checksum verification,
the current-build 11/11 runtime suites, pristine backup verification, service-state and
health checks, Feishu connection status and every enabled account probe. The deployed
monitor and channel entries are marked in `patches/HISTORY.json`. No status issues or
reconnect attempts were reported.

No real Feishu tool turn or client visual acceptance has been completed for v5.22.
Local function tests, installer fault injection, service health and connection readiness
remain separate from real-client acceptance. Visual acceptance was not recorded for v5.21;
the v5.20 confirmation on 2026-12-24 is not carried forward.

Publication: GitHub Release `v5.22` was published from tag commit
`d5652c84d6b07681e525e3ebc111359e2e4d4bc6`; GitHub Actions passed all 26 matrix jobs for
the release. The tag is immutable.

## v5.21 — re-anchored onto 2026.12.20

The supported set grows to **25 builds**, with `2026.12.20` current. The official
`@openclaw/feishu@2026.12.20` npm tarball supplies the reviewed pristine bundles, whose
hashes exactly match the active plugin directories on all six production hosts. The
2026.12.19 upstream code remains unchanged in its own build; 12.20 receives its own
re-anchored reviewed pair.

12.20 is a build-only re-chunk of 12.19: the monitor bundle renames its `channel-*` and
`monitor-*` imports and the channel bundle renames its two dynamic imports. No runtime
code changed. All upstream edits are outside the reviewed hunks, so the anchor adapter
applied all 43 monitor and 8 channel hunks uniquely; their bodies are byte-identical to
v5.20 and both regenerated `.patch` files have the same bytes as 12.19. The patched
monitor and channel outputs change because they carry the renamed imports. Diffing 12.19
patched against 12.20 patched reproduces exactly the upstream chunk-name delta, with no
patch-introduced drift.

Local verification: the current 12.20 build passes **11/11 suites, 0 failed, 482 static
assertions, 485 executed assertions**; all 25 supported builds passed the runtime matrix;
the 47-case installer self-test passed; forward/reverse patch checks, pins and documentation
checks passed. The v5.21 monitor and channel bundles were deployed to all six production hosts
(Linux and macOS). Each host passed the installer check, release checksum verification,
the current-build 11/11 runtime suites, pristine backup verification, service-state and
health checks, Feishu connection status and every enabled account probe. The deployed
monitor and channel entries are marked in `patches/HISTORY.json`. No status issues or
reconnect attempts were reported.

No real Feishu tool turn or client visual acceptance has been completed for v5.21.
Local function tests, installer fault injection, service health and connection readiness
remain separate from real-client acceptance. The v5.20 visual acceptance was confirmed on
2026-12-24 and is not carried forward to v5.21.

Publication: GitHub Release `v5.21` was published from tag commit
`8e80d486868e4cea53f50ea5e5d2b43511b1d2ab`; GitHub Actions passed all 25 matrix jobs for
the release. The tag is immutable.

## v5.20 — re-anchored onto 2026.12.19

The supported set grows to **24 builds**, with `2026.12.19` current. The official
`@openclaw/feishu@2026.12.19` npm tarball supplies the reviewed pristine bundles, whose
hashes exactly match the active plugin directories on all six production hosts. The
2026.12.18 upstream code remains unchanged in its own build; 12.19 receives its own
re-anchored reviewed pair.

Upstream 12.19 renames the monitor `channel` and `monitor` imports and changes the WebSocket
ingress lifecycle (captured socket terminators, reconnect-safe replacement, consistent
cleanup and persistence-failure reporting). The channel bundle only renames its two dynamic
imports. All 15 monitor and 2 channel upstream edit blocks are outside the reviewed hunks.
The anchor adapter applied all 43 monitor and 8 channel hunks uniquely; their bodies are
byte-identical to v5.19 and both regenerated `.patch` files have the same bytes as 12.18.
The patched monitor and channel outputs necessarily change because they include the new
upstream code. Diffing 12.18 patched against 12.19 patched reproduces exactly the upstream
delta (15 monitor blocks, 2 channel blocks), with no patch-introduced drift.

Local verification: the current 12.19 build passes **11/11 suites, 0 failed, 482 static
assertions, 485 executed assertions**; all 24 supported builds passed the runtime matrix;
the 46-case installer self-test passed; forward/reverse patch checks, pins and documentation
checks passed. The v5.20 monitor and channel bundles were deployed to all six production hosts
(Linux and macOS). Each host passed the installer check, release checksum verification,
the current-build 11/11 runtime suites, pristine backup verification, service-state and
health checks, Feishu connection status and every enabled account probe. The deployed
monitor and channel entries are marked in `patches/HISTORY.json`. No status issues or
reconnect attempts were reported.

The v5.20 client visual acceptance was confirmed as passed on 2026-12-24. This closes the
acceptance boundary recorded at release time. Local function tests, installer fault
injection, service health and connection readiness remain separate evidence layers, and
future releases or client layout changes should still be visually confirmed.

Publication: GitHub Release `v5.20` was published from tag commit
`09751a87584345c45abce0639b56ecee668763fc`; GitHub Actions passed all 24 matrix jobs for
the release. The tag is immutable. The later client-acceptance confirmation was recorded
in main-branch docs and in the Release body without moving the tag.

## v5.19 — runtime races and installer failure recovery

The supported set remains **23 builds**, with `2026.12.18` current. The upstream pristine
bundles are unchanged. The release fixes the seven issues confirmed during the v5.18
review and regenerates the affected monitor/channel patches.

1. Final close coordinates with an in-flight page transition before capturing the active
   session and resetting shared state. The transition rechecks closing state after the
   old page closes, preventing a new active card from escaping finalization.
2. A notice write refreshes the bus timestamp only if the registered entry still has the
   identity that accepted the write. Completion on an old card preserves a newer route.
3. Explicit `noticeLane=never` takes priority over `block`. TTS supplement text and the
   text part of `separateMediaAndText` use `never` and follow normal text delivery.
4. Channel selection follows the monitor import. Extra sibling channel files cannot
   redirect selection. Ambiguous or unsupported imports are refused before modification.
5. Install and rollback stage and validate both files before replacing either target.
   A second-file replacement failure triggers compensation for the first replacement.
   Each replacement is individually atomic. Compensation can fail, so failure output must
   report the remaining state and retained recovery material accurately. Recovery emits
   `recovery=restored` or `recovery=incomplete`, target actual/expected hashes and backup
   paths/hashes. Compensation failure preserves the original exit code. Forced termination
   or power loss cannot execute compensation.
6. Installer self-tests isolate service managers and health probes with command stubs,
   including the Darwin restart path. Tests must never restart a real gateway.
7. Rotation protects only the newest backup for each distinct pristine hash. Duplicate
   pristine copies participate in normal retention for monitor and channel separately.

The new runtime suite extracts production functions and uses deferred sessions and
in-memory transport stubs to exercise the relevant interleavings and delivery lanes.
Installer regression tests use temporary targets and injected command failures.
The suite inventory contains 482 assertions, with 485 assertions executed on the current
build. The new runtime suite executes 36 assertions. The installer matrix contains 45 cases.
Artifact hashes and hunk counts are synchronized from the manifest and reviewed bundle pairs.

The v5.19 monitor and channel bundles were deployed to all six production hosts (Linux and
macOS). Each host passed the installer check, release checksum verification, the current-build
11/11 runtime suites, pristine backup verification, service-state and health checks, Feishu
connection status and every enabled account probe. No status issues or reconnect attempts were
reported. The deployed monitor and channel entries are marked in `patches/HISTORY.json`.

At the time of the v5.19 release, no real Feishu tool turn or client visual acceptance had
been recorded for that build. Local function tests, installer fault injection, service
health and connection readiness provided their respective evidence only. The current
v5.20 visual acceptance is recorded above and is not retroactively claimed for v5.19.

## v5.18 — re-anchored onto 2026.12.18

`@openclaw/feishu@2026.12.18` changes a little runtime code and re-chunks the bundles. The
monitor bundle renames the chat/channel/monitor chunks and replaces the direct SDK import of
`readProviderJsonResponse` with `(0, provider_http_exports.readProviderJsonResponse)(...)`
calls from the new local `provider-http-*.mjs` chunk at three sites. It also derives
`senderOpenId` from `event.sender.sender_id.open_id?.trim()` instead of `ctx.senderOpenId`,
gates the command probe body on `isFeishuSenderAuthoredContent(ctx)`, adds
`CommandInterpretationSuppressed: senderAuthored ? void 0 : true` to the dispatch extra, and
returns the base sequential key for non sender-authored content. The channel bundle only
renames imports/chunks (chat-*.mjs, monitor-*.mjs, app-registration-*.mjs,
channel.runtime-*.mjs).

Of the 42 monitor hunks, 41 re-anchor byte-exactly; hunk 2 is merged at one context line
(`assertSuccessfulCardKitResponse` calls
`(0, provider_http_exports.readProviderJsonResponse)(response, auditContext)` upstream), and
the regenerated clean diff keeps **42 monitor hunks**. The channel patch stays at **7 hunks**
with byte-identical patch bytes to 2026.12.17. `2026.12.18` is current and the supported set
is **23 builds**.

Hashes (2026.12.18): monitor pristine `4f88e6c6…` -> patched `d944d8ff…`, patch
`72191717…`; channel pristine `33ad233a…` -> patched `22ba9ba2…`, patch `d903e9f2…`.

Verified: `tools/check_docs.py` OK (23 builds, 42/7 hunks, 445 static assertions),
`tools/verify_patch.py --all=patches` -> `ALL_VERSIONS_APPLY_REVERSE_PASS: True`,
`tools/pin_release.py --check` OK, `tools/selftest_install.sh` 34/34,
`tests/run-all.mjs` 10/10 suites on the 2026.12.18 bundle (448 assertions executed),
`node --check` on both patched bundles, `sha256sum -c` on both checksum files.

## v5.17 — re-anchored onto 2026.12.17

`@openclaw/feishu@2026.12.17` is a build-only re-chunk. The monitor bundle renames three chunk
imports (`chat-*.mjs`, `channel-*.mjs`, `monitor-*.mjs`); the channel bundle renames the same
`chat-*.mjs` import plus two dynamic imports (`monitor-*.mjs`, `channel.runtime-*.mjs`). No
runtime code changed. None of these edits lands inside a patch hunk, so the reviewed v5.16
change set re-anchors byte-exactly: every hunk is re-located by its full old block with a
unique-match assertion and the regenerated patch files are byte-identical to the 2026.12.16
ones (**42 + 7 hunks**). `2026.12.17` is current and the supported set is **22 builds**.

Hashes (2026.12.17): monitor pristine `8fd7ba07…` -> patched `6d236844…`, patch
`562d8144…`; channel pristine `0d98a6af…` -> patched `81f5f8fb…`, patch `d903e9f2…`.

Verified: `tools/check_docs.py` OK (22 builds, 42/7 hunks, 445 static assertions),
`tools/verify_patch.py --all=patches` -> `ALL_VERSIONS_APPLY_REVERSE_PASS: True`,
`tools/pin_release.py --check` OK, `tools/selftest_install.sh` 33/33,
`tests/run-all.mjs` 10/10 suites on the 2026.12.17 bundle (448 assertions executed),
`node --check` on both patched bundles, `sha256sum -c` on both checksum files.

## v5.16 — re-anchored onto 2026.12.16

`@openclaw/feishu@2026.12.16` is a small upstream step. The monitor bundle renames two chunk
imports (`channel-*.mjs`, `monitor-*.mjs`) and changes nothing else; the channel bundle renames
two dynamic imports and reorders the message-action sender so the attachment media URL is
resolved first and a `thread-reply` that carries media reads its text from `text` / `message` /
`caption`. None of these edits lands inside a patch hunk, so the reviewed v5.15 change set
re-anchors byte-exactly: every hunk is re-located by its full old block with a unique-match
assertion and the regenerated patch files are byte-identical to the 2026.12.15 ones
(**42 + 7 hunks**). `2026.12.16` is current and the supported set is **21 builds**.

Hashes (2026.12.16): monitor pristine `2a90c5e4…` -> patched `80959ba5…`, patch
`562d8144…`; channel pristine `46932f3c…` -> patched `b0b782ba…`, patch `d903e9f2…`.

Verified: `tools/check_docs.py` OK (21 builds, 42/7 hunks, 445 static assertions),
`tools/verify_patch.py --all=patches` -> `ALL_VERSIONS_APPLY_REVERSE_PASS: True`,
`tools/pin_release.py --check` OK, `tools/selftest_install.sh` 32/32,
`tests/run-all.mjs` 10/10 suites on the 2026.12.16 bundle (448 assertions executed),
`node --check` on both patched bundles, `sha256sum -c` on both checksum files.

## v5.15 — manually rebased onto 2026.12.15

`@openclaw/feishu@2026.12.15` changes runtime code and is not a build-only re-chunk. The
monitor bundle strips JSDoc comments, regenerates imports and chunk filenames, merges
`sendChunkedTextReply` into `sendTextReply(text, infoKind, options)`, rewrites
`sendMediaReplies`, adds `unpackDeliveryError` / `finalizeStreamingDelivery` fallback
recovery and `SUPPRESSED_FINAL_REASONS`, and restructures streaming close, deferred
finalization and reply progress callbacks. The channel bundle renames chunks/imports and
strips comments; its 7 patch hunks re-anchor unchanged.

The reviewed v5.14 change set was rebased by hand onto the new structure. Of 41 monitor
hunks, 28 re-anchored byte-exactly and 13 were merged around the refactored close,
delivery, reasoning/commentary routing and reply-callback paths. After regenerating from
the reviewed pairs, the monitor patch has **42 hunks** (one merged edit region is split by
the upstream refactor in the clean diff) and the channel patch has **7 hunks**.
`2026.12.15` is current and the supported set is **20 builds**.

Hashes (2026.12.15): monitor pristine `b083e4b2…` -> patched `29256a68…`, patch
`562d8144…`; channel pristine `71f1bc79…` -> patched `637ba52f…`, patch `d903e9f2…`.

Verified: `tools/check_docs.py` OK (20 builds, 42/7 hunks, 445 static assertions),
`tools/verify_patch.py --all=patches` -> `ALL_VERSIONS_APPLY_REVERSE_PASS: True`,
`tools/pin_release.py --check` OK, `tools/selftest_install.sh` 31/31,
`tests/run-all.mjs` 10/10 suites on the 2026.12.15 bundle (448 assertions executed),
`node --check` on both patched bundles, `sha256sum -c` on both checksum files.

## v5.14 — repository cleanup (no bundle change)

No upstream or bundle change: every build keeps the v5.13 pristine/patched/patch SHA-256
values (19 builds, 41 + 7 hunks). `2026.12.13` remains current and its monitor
`f4f93356…` -> `440dbfa3…` (`bd8ddff2…`) and channel `4071b200…` -> `1ab6e5dc…`
(`d23e2f43…`) are unchanged.

- Removed the five obsolete `tests/probes/` audit scripts (not in `tests/suites.json`;
  `_probe_sequence` / `_probe_sequence_reuse` no longer execute against the current
  bundle). `tools/finalize.py` and `tools/check_docs.py` no longer include probes in the
  root `SHA256SUMS`.
- The internal release tree mirrors `2026.11.12` on `2026.11.10` and `2026.12.4` on
  `2026.12.3` through `MIRRORED`; the six duplicate pristine/patched bundle files are gone
  and every emitted patch file stays byte-identical.
- `.gitignore` ignores `channel.original.mjs` / `channel.patched.mjs`; docs mark
  `tools/selftest_install.sh` as an internal release-tree gate requiring the pristine
  bundles.

Verified: `tools/check_docs.py` OK, `tools/verify_patch.py --all=patches` forward and
reverse byte-exact (`ALL_VERSIONS_APPLY_REVERSE_PASS: True`), `tools/pin_release.py --check`
OK, `tools/selftest_install.sh` 30/30, `tests/run-all.mjs` 10/10 suites on the 2026.12.13
bundle (448 assertions executed), `node --check` on both patched bundles, `sha256sum -c`
on both checksum files (60 root entries + 80 patch entries after dropping 5 probe
entries). No fleet re-deploy is needed because the bundles are unchanged.

## v5.13 — re-anchor to 2026.12.13

`@openclaw/feishu@2026.12.13` is a build-only re-chunk of 2026.12.12: the monitor and
channel import headers are regenerated (`runtime-api` and `rolldown-runtime` imports moved
or folded in), the chunk filenames change (`doctor-contract-DZ2kUlEa.mjs`,
`chat-w-RUltTx.mjs`, `client-CBQV8ahC.mjs`, `monitor-CUQe96y6.mjs`, `channel-BpBFhIZM.mjs`,
`probe-MXRTYJBt.mjs`, `channel.runtime-09Y6Sa_g.mjs`), and the six dynamic import paths are
updated. No runtime code changed.

The reviewed v5.12 change set was rebased by replacing the import headers and the two
monitor / four channel dynamic-import lines with exact-count assertions:

- applying the same edit list to the pristine 2026.12.12 bundle reproduces the pristine
  2026.12.13 bundle byte-for-byte, so the edit list is the complete upstream delta;
- every hunk body is byte-identical to the 12.12 patch and the change set is unchanged
  (41 + 7 hunks); the monitor patch bytes are identical to 12.12 (`bd8ddff2…`) and the
  channel patch differs only in its hunk headers (+1 line offset);
- monitor pristine `f4f93356…` -> patched `440dbfa3…`; channel pristine `4071b200…` ->
  patched `1ab6e5dc…`.

Verified: `node --check` on both patched bundles, `tests/run-all.mjs` 10/10 suites and
0 failed (448 assertions executed) on the 2026.12.13 bundle, `tools/verify_patch.py --all`
forward and reverse byte-exact, `tools/check_docs.py` OK, `tools/pin_release.py --check` OK,
`tools/selftest_install.sh` 30/30.

## v5.12 — re-anchor to 2026.12.12

`@openclaw/feishu@2026.12.12` renames three chunks (`channel-edr10UT3.mjs`,
`chat-DPteIB3C.mjs`, `monitor-Bv_M957I.mjs`), switches to
`resolveAllowlistProviderRuntimeGroupPolicy`, passes `{ toolIcons: true }` to the progress
draft entry, hoists the pre-dispatch/reply target selection above the authorization block,
moves the `replyTargetMessageId` computation earlier, and adds `Provider` / `Surface` /
`SessionKey` to the audio transcription context. The channel bundle renames the `chat-*`,
`monitor-*` and `channel.runtime-*` chunks and rewords the open-group policy warning.

The reviewed v5.11 change set was rebased by applying the 13 monitor and 4 channel upstream
edits to the 2026.12.10 patched bundles with exact-count assertions:

- applying the same edit list to the pristine 2026.12.10 bundle reproduces the pristine
  2026.12.12 bundle byte-for-byte, so the edit list is the complete upstream delta;
- the change set is unchanged (41 + 7 hunks) and the channel patch bytes are identical to
  12.10 (`b41ddb10…`);
- monitor pristine `88472966…` -> patched `0cd6ee81…`; channel pristine `becb9066…` ->
  patched `569822ec…`.

Verified: `node --check` on both patched bundles, `tests/run-all.mjs` 10/10 suites and
0 failed (448 assertions executed) on the 2026.12.12 bundle, `tools/verify_patch.py --all`
forward and reverse byte-exact, `tools/check_docs.py` OK, `tools/pin_release.py --check` OK,
`tools/selftest_install.sh` 29/29.

## v5.11 — review fixes: paging delivery, notice re-close, tooling gates

An audit of v5.10 found one behavioural defect (answer paging advanced even when a page was never
delivered) and several robustness/gate gaps. This release fixes them; every build keeps its hunk
count (32 / 31 / 32 / 35 / 41 + channel 7).

- `breakAnswerPage()` now advances the page offset only when the close result reports the full page
  text as visible (`visibleReplySent === true` and `content === pageText`). `closeWithResult()` can
  resolve with `visibleReplySent: false` (card already closed, expired or discarded) and a
  partial-delivery error can carry part of a page; both stop paging now.
- `appendNoticeNow()` / `continueClosedNow()`: text already written to a reopened card counts as
  delivered even when the re-close fails; the notice buffer keeps the line, and a duplicate notice
  no longer increments the folded-notice counter.
- Commentary and model-wait status lines are HTML-escaped like notices.
- CI matrix covers all 17 builds (2026.12.10 was missing); `tools/check_docs.py` checks the matrix
  against the manifest, checks `FUNCTION-REFERENCE.md` (version line, build rows, suite table) and
  `RELEASING.md` (current build), and refuses local host information in the public docs.
- `tools/selftest_install.sh` strips CR from the manifest rows so the channel-build checks pass on
  Windows; `tools/finalize.py` no longer rewrites an "assertions executed" number to the static
  total.

Verified: 17/17 bundle pairs forward+reverse byte-exact, `check_docs` OK, `pin_release --check` OK,
`selftest_install.sh` green, `tests/run-all.mjs` 10/10 suites (448 assertions executed on 2026.11.13
and later, 293 on 2026.11.10/11.12, 191 on 2026.11.1-11.9; 445 static).

## v5.10 — re-anchor to 2026.12.10

`@openclaw/feishu@2026.12.10` renames two chunks (`channel-C3mooexS.mjs` →
`channel-BBYRIYnK.mjs`, `monitor-Dbx-niQv.mjs` → `monitor-B0IjhTzk.mjs`) and adds an
upstream streaming fix: `onAssistantMessageStart` receives `assistantMessageIndex` and
records `snapshotBaseText.length` in a new `snapshotPrefixLengths` map (cleared with the
other per-turn state), and the final merge uses
`snapshotBaseText.slice(0, prefixLength)`.

The anchor adapter refuses this build — hunk 16's old block contains the changed
declaration block — so the reviewed v5.9 change set was rebased by hand:

- the six upstream monitor edits were applied to the reviewed 2026.12.7 patched bundle with
  exact-count assertions (a missing or ambiguous anchor aborts before any write);
- `diff patched_12.7 patched_12.10` is identical to `diff original_12.7 original_12.10`, so
  the reviewed change set is untouched and only the upstream delta was added;
- the channel patch is byte-identical to 2026.12.7 (7 hunks), because both channel edits are
  import lines outside every hunk.

Verified: `node --check` on both patched bundles, `tests/run-all.mjs` 10/10 suites and
0 failed (445 assertions executed) on the 2026.12.10 bundle, `tools/verify_patch.py --all`
forward and reverse byte-exact, `tools/check_docs.py` OK, `tools/selftest_install.sh` green.

## v5.9 — failure paths stop reporting success

v5.9 is the reliability release: the change set is the same on all 16 builds, and it only
touches failure handling plus the installer and the release gates.

- `breakAnswerPage()` advances `answerPageOffset` only when the page was really written; a
  failed page close stops paging instead of skipping that text for the rest of the turn.
- `appendNotice()` / `continueClosed()` respect the result of `recloseAfterReopen()`: a card
  that could not be closed again is reported as not delivered (`false` / `null`), so the
  caller falls back to a standalone message or a new card.
- The card entry points (`appendNotice`, `continueClosed`, `closeWithResult`,
  `deleteElementForced`) run on one serialised chain (`enqueueSessionOp`), and
  `closeWithResult` re-checks `this.state` after every await.
- Card capacity is a JSON budget (`cardContentJsonBytes`, 24 KB per card / 20 KB per page,
  4 KB reserved for the other elements) instead of a raw text budget.
- Feishu breaker codes (`429`, `99991400`, `99991403`) and HTTP 429 are never retried, on
  every build (2026.11.1 – 2026.11.9 used to retry them).
- `onCleanup` releases the tool heartbeat interval and the block-idle grace timer.
- The partial-update chain carries a `.catch`, so one rejected link cannot poison the turn.
- Installer: TAB-separated generated rows with repository-relative paths (a repository path
  with spaces used to break every mode), glob-safe backup enumeration, channel pre-flight
  before the monitor is touched, an exit-code contract (0/1/2/3/4/5/6) enforced by
  `tools/check_docs.py`, atomic lock reclaim, per-hash pristine retention, `--` argument
  support and a non-zero `--restart` health result.
- Release gates: `tools/check_docs.py` recomputes every artifact hash, `RELEASE-PINS.json`
  is an out-of-tree trust anchor that `tools/finalize.py` never writes, and
  `tools/verify_patch.py` asserts the supported set against `patches/MANIFEST.json`.

Verified: `node --check` on all 17 bundles, `tests/run-all.mjs` 10/10 on 2026.11.13 and
later (445 assertions executed), 7/10 on 2026.11.10/2026.11.12, 6/10 on 2026.11.1 – 2026.11.9,
`tools/verify_patch.py --all=patches` forward/reverse byte-exact, `tools/check_docs.py` OK
with the new pins, `bash tools/selftest_install.sh` green.

## v5.8 — re-anchor to 2026.12.7

`@openclaw/feishu@2026.12.7` restructures the chunks instead of the card code: the
`reply-delivery-result-*.mjs` chunk is merged into `chat-*.mjs`, the remaining chunks are
renamed (`channel-C3mooexS.mjs`, `monitor-Dbx-niQv.mjs`, `chat-BM45JnAp.mjs`), and a new
send/read authority layer appears (`captureFeishuSendAuthority`,
`captureChannelReadAuthority`, `resolveDirectPeerId`). The monitor bundle delta is nine
import-header lines; the channel bundle delta is sixty-four lines in that authority path.

Unlike 12.6, every anchor survives: the 41 monitor hunks and the 7 channel hunks matched
uniquely with no manual adjustment, and the applied change set is byte-identical to v5.7
(monitor 1622 added / 82 removed lines, channel 26 added lines, zero symmetric difference).

| bundle | pristine | patched |
| --- | --- | --- |
| `monitor.account-DiAylZCv.mjs` | `cf423ac5003f8af67e35dc996b0b32ec6d05e9b1b1a01c87a0841c3c8f5d29b0` | `04805f04ecf49ce17f7ba06a132c717632efd7653c7286228c95be83b6052268` |
| `channel-C3mooexS.mjs` | `25322483e98b380fc14e563abff8c8d6a5de951402a01941836657e743a53865` | `e62c578b86147821fdc99c8dc25647e62d29a231cb0cb2bf226bb29ab2e59065` |

Verified: `node --check` on both bundles, `tests/run-all.mjs` 9/9 (423 assertions),
`tools/verify_patch.py --all=patches` forward/reverse byte-exact, `tools/selftest_install.sh`
19/19 and `tools/check_docs.py` OK with 16 supported builds.

## v5.7 — re-anchor to 2026.12.6

`@openclaw/feishu@2026.12.6` refactors the reply dispatcher, so twelve of the reviewed
anchors moved for the first time since 12.1. The upstream delta is 364 changed lines in the
monitor bundle and 214 in the channel bundle:

- `delivery` is no longer an inline property of the factory's return value but a
  `const delivery = { … }` declared before it (one nesting level shallower), and the
  message-tool reply path now calls `delivery.deliver(...)` directly;
- the streaming-start backoff map and `activeFeishuReplySenders` moved into the channel
  chunk (the monitor imports them);
- `replyOptions` gained `onPreparedAgentRunStart` and `onAgentRunTerminalOutcome` before
  `onModelSelected`, and `createFeishuReplyDispatcher` params gained `sourceTarget`;
- the delivery result now carries a `finalization` promise resolved by the dispatcher.

Nine anchors were adjusted by hand for this build — the streaming-card prelude (backoff map
imported now), the six hunks inside `delivery.deliver` (dedented one level), the
`replyOptions` insertion (anchored on `disableBlockStreaming` instead of `onModelSelected`)
and the `noticeTargets` insertion (`sourceTarget` now sits between them). The remaining 32
anchors matched byte-exactly, and the applied change set is identical to v5.5: 1622 added
and 82 removed lines, zero symmetric difference.

| bundle | pristine | patched |
| --- | --- | --- |
| `monitor.account-CeJ5a_s-.mjs` | `ef377fc23399b307d57e4857a7c7710409a62772ad8886dc45676666bda0671e` | `d45c4543f8a478ae446c64bbc7108aee0b8fd8e830d1484f3a71f928adc917e8` |
| `channel-qiGUqsxN.mjs` | `5888794d3e49e605aad1b9c35bf7e72b5c945f0e4dcd11cae628d9d570bba60d` | `72192aa537179b20e901ee06a34ae0830b426e442d7558e825a8ba5d28eb98a3` |

Verified: `node --check` on both bundles, `tests/run-all.mjs` 9/9 (423 assertions),
`tools/verify_patch.py --all=patches` forward/reverse byte-exact, `tools/selftest_install.sh`
17/17 and `tools/check_docs.py` OK with 15 supported builds.

## v5.6 — release conventions documented

Documentation-only release: `RELEASING.md` now states the standing rule that every change
ships as a tagged release, with the versioning scheme, the gate checklist, the required
release-note contents, the tag rules and the deploy rails. `AGENTS.md` points to it, the
READMEs list it, and `tools/finalize.py` / `tools/check_docs.py` cover it in the root
`SHA256SUMS`. No bundle changed: the pristine/patched pairs, patch bytes and hunk counts
are byte-identical to v5.5 (monitor `f7b7a4e0…` -> `518bb75a…`, channel `45eee7f0…` ->
`e19b57cf…`, 41 + 7 hunks), so a host already on v5.5 needs no re-install.

## v5.5 — re-anchor to 2026.12.5

`@openclaw/feishu@2026.12.5` moves the upstream bundle and leaves this release's change set
untouched. Upstream renamed the content-hashed chunks, replaced the `parentPeer` ternary with
a `peerId` variable, added `parentId` to the ingress access context and started passing
`senderReplyText` for comment threads (the 12.4 comment bug). None of those lines touches a
patch anchor: the 41 monitor hunks re-anchor uniquely and the 7 channel hunks are
byte-identical to 12.4 (`6d5d04ae2f8d3ae294cd018a1b134fc3b2868a4ebb40e4dc6099a0711379afd0`).

| bundle | pristine | patched |
| --- | --- | --- |
| `monitor.account-1R42d3MO.mjs` | `f7b7a4e088c0ed9678281655c9ac6939dfa202ccdb4b2f7a82a116687160a972` | `308234e3f75fc2c62fa28859584882a7c6f0abd6499edbf897b17401a3a9d49c` |
| `channel-A_vY4gTn.mjs` | `45eee7f09b95ee346a2f42643638998d8d06c1c6ce6beb8af435330887d08e77` | `e19b57cfd6416fba0610a41e51cc6c79d321cf853be88eddf0a27d3884d5a1c9` |

`tools/verify_patch.py --all=patches` passes forward and reverse for all fourteen builds,
`tools/selftest_install.sh` passes 17/17, and `tests/run-all.mjs` runs 9/9 suites on the
2026.12.5 patched bundle.

## Fleet deployment (2026-12-09, 12.5)

Every deployed host moved to `@openclaw/feishu@2026.12.5` (`OpenClaw 2026.12.5`, build `7dea2a3`)
and was re-patched to v5.5. The Linux hosts were patched and restarted on 2026-12-08; the macOS
hosts followed on 2026-12-09, after their own plugin upgrade had wiped `dist/` and left the
pristine 12.5 bundle (`f7b7a4e0…`). Both layouts resolve to the release pair exactly:

| platform | monitor | channel | service | health |
| --- | --- | --- | --- | --- |
| Linux | `518bb75a…` | `e19b57cf…` | systemd `active`, `NRestarts=0` | 200 |
| macOS (bun 1.4.4) | `518bb75a…` | `e19b57cf…` | launchd `state=running` | 200 |

Each host ran `tests/run-all.mjs` against its installed bundle (9/9 suites, 0 failed, 423
assertions), passed `sha256sum -c SHA256SUMS` (50/50), and keeps one pristine
`.monitor.backup-*.mjs` plus `.channel.backup-*.mjs` pair for rollback. The macOS rollout restarted
through `launchctl kickstart -k gui/$(id -u)/ai.openclaw.gateway` and logged
`starting feishu[default] (mode: websocket)`, a resolved bot `open_id` and
`WebSocket client started`; the Linux hosts returned health 200 with `NRestarts=0` after their
systemd restart. Per-host details stay in the internal deploy record.

## Fleet deployment (2026-12-09, 12.6)

The Linux hosts moved to `OpenClaw 2026.12.6` (`d2bdde9`) and were re-patched to v5.7:
monitor `154051ba…`, channel `72192aa5…`, health `200`, `NRestarts=0`, Feishu WebSocket
reconnected after the restart. Two layouts are supported: the npm generation copy
(`…__openclaw-generation__g-<hash>`) and `~/.openclaw/extensions/feishu`; the installer resolves
whichever the CLI reports (the deploy script gained the `extensions/*` layout) and patched it in
place. Remote `tests/run-all.mjs` is 9/9 (423 assertions) on every host, `sha256sum -c SHA256SUMS`
passes 53/53, and each host keeps a pristine `.monitor.backup-*.mjs` / `.channel.backup-*.mjs`
pair. Hosts still on 2026.12.5 keep the v5.5/v5.6 bytes (`518bb75a…` / `e19b57cf…`); the
2026.12.6 entry is ready for their upgrade.

## Fleet deployment (2026-12-10, 12.7)

Every deployed host moved to `OpenClaw 2026.12.7` (`717efdc`) and was re-patched to v5.8:
monitor `beb26538…`, channel `e62c578b…`, health `200`. The Linux hosts were patched and
restarted through systemd (`NRestarts=0`); the macOS hosts followed through
`launchctl kickstart -k` (launchd `state=running`, bun 1.4.4) after their own 12.7 upgrade.
Both plugin layouts are covered (`~/.openclaw/extensions/feishu` and the generation copy
`…__openclaw-generation__g-<hash>`). Remote `tests/run-all.mjs` is 9/9 (423 assertions) on every
host, `sha256sum -c SHA256SUMS` passes 56/56, and each host keeps a pristine
`.monitor.backup-*.mjs` / `.channel.backup-*.mjs` pair for rollback. Per-host details stay in the
internal deploy record.

## History scrub (2026-12-12)

The public history was rewritten once to drop non-secret local identifiers that had slipped into
early commits and commit messages: a home directory carrying a real user name (test fixtures), a
generation directory hash, an internal checkout path, and two commit messages naming a host. No
credential, token, internal IP or chat content was ever committed — the internal host table and the
per-host deploy detail only ever existed in the local release tree.

The tree of every release is unchanged; only commit hashes moved, so each `v5.x` tag now points at
the rewritten commit with the same content and subject. The pre-scrub history is archived as a git
bundle outside this repository for reference.

Verified after the rewrite: `git log --all -G` finds no remaining match for the identifier set (no
commit tree, no commit message, no working-tree file), every tag still points at the commit that
carries the same release content and is an ancestor of `main`, the patches and their hashes are
byte-identical, and `tools/check_docs.py` passes on the resulting tree. Test fixtures that used the
old home directory now carry neutral names (`/home/alice`, `/Users/alice`); the abbreviation
assertions are unchanged in count and still pass. The tags were recreated in that same operation,
under the single documented exception in [`RELEASING.md`](RELEASING.md).

Note that a rewritten commit can stay reachable by its old SHA until GitHub garbage-collects the
dangling objects; the pre-scrub history is preserved as a bundle outside this repository, so nothing
is lost for reference.
