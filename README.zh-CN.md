<div align="center">

# openclaw-feishu-patch

**每个回合一张流式卡片 —— 面向 OpenClaw 飞书通道插件**

[![verify-patch](https://github.com/Leorand-dev/openclaw-feishu-patch/actions/workflows/verify.yml/badge.svg)](https://github.com/Leorand-dev/openclaw-feishu-patch/actions/workflows/verify.yml)
&nbsp;·&nbsp; [English](README.md) · **简体中文**

当前补丁版本：**v5.18**（目标 build 2026.12.18）。

由 **微智实验室** 使用 **MiniMax M4** 开发。

</div>

---

## 目录

- [它解决什么问题](#它解决什么问题)
- [快速开始](#快速开始)
- [支持的 build](#支持的-build)
- [卡片长什么样](#卡片长什么样)
- [行为要点](#行为要点)
- [发布历史](#发布历史)
- [各版本说明](#各版本说明)
- [验证](#验证)
- [安装器参考](#安装器参考)
- [仓库结构](#仓库结构)
- [边界与限制](#边界与限制)
- [回滚](#回滚)
- [相关文档](#相关文档)
- [许可证](#许可证)

## 它解决什么问题

- **一个回合只有一张卡。** 答案、工具面板、状态行、折叠进来的出站通知全部在同一张
  CardKit 2.0 流式卡片里 —— 不再出现「回忆气泡」「重复气泡」，工具结果也不会另发一条。
- **状态行不抖动。** `⏳` 预热 → `🔧 N 个工具 · 12s` → `✍️ 生成回复中…` →
  绿色 `✅ 完成 · N 个工具 · 2m03s`；回复失败写红色 `⚠️ 回复失败`。
- **折叠的工具面板。** `🧾 过程记录 · N` 记录跑了什么工具、动了什么文件，带结果标记
  （`✅` / `⏳` / `❌ exit 2`）、耗时与 `并行 ×N`；行内容是代码样式，做了截断与凭据脱敏。
- **正文只放答案。** 思考过程进面板（`💭 思考`），模型解说进状态行（`💬 …`），
  两者都不会进入 `#content`。
- **出站文本折叠进卡片。** 通知类出站文本（yield 确认、cron/announce、agent `message` 发送）
  写入卡片自己的 `#notice` 元素，而不是再发一条消息。
- **迟到的答案绝不覆盖。** 卡片关闭后才到的最终内容，以 `📎 补充` 追加，不覆盖已读答案。
- **按 build 钉死、按哈希校验。** 安装器拒绝任何未经评审的 bundle：不做模糊匹配、
  不新增飞书配置项、仓库里不放任何凭据。

> [!NOTE]
> 本仓库只发布补丁、安装器和测试，**不再分发**上游插件 bundle。

## 快速开始

依赖：Linux/macOS（或 WSL）、`bash`、`patch`、`sha256sum` 或 `shasum`。

```sh
TARGET=$(ls ~/.openclaw/npm/projects/*/node_modules/@openclaw/feishu/dist/.setup/monitor.account-*.mjs | head -1)
./install.sh --check "$TARGET"      # status=pristine | patched | unknown
./install.sh "$TARGET"              # 备份 → 打补丁 → 校验哈希 → 原子替换
systemctl --user restart openclaw-gateway.service
```

安装器会打印备份路径和打完后的 SHA-256，校验通过才替换目标，失败自动还原。
`--check` 不会修改目标文件。

> [!IMPORTANT]
> **一定要打在网关真正加载的那份上。** 升级过的主机会同时存在多个插件目录
> （`openclaw-feishu-…` 与 `openclaw-feishu-…__openclaw-generation__g-<hash>`），
> 只有 `openclaw plugins list --json` 解析出来的那份会生效。主机上没有 CLI 时，
> 用网关 state DB（`~/.openclaw/state/openclaw.sqlite`）里记录的 generation 目录。

## 支持的 build

安装器按目标文件的 **SHA-256** 选补丁，**不看版本号字符串**。

| 项目 | 2026.11.1 | 2026.11.2 / 2026.11.3 | 2026.11.5 | 2026.11.6 | 2026.11.7 | 2026.11.9 | 2026.11.10 | 2026.11.12 | 2026.11.13 | 2026.12.1 | 2026.12.3 / 2026.12.4 | 2026.12.5 | 2026.12.6 | 2026.12.7 | 2026.12.10 | 2026.12.12 | 2026.12.13 | 2026.12.15 | 2026.12.16 | 2026.12.17 | 2026.12.18 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 插件 build | `2026.11.1` | `2026.11.2`, `2026.11.3` | `2026.11.5` | `2026.11.6` | `2026.11.7` | `2026.11.9` | `2026.11.10` | `2026.11.12` | `2026.11.13` | `2026.12.1` | `2026.12.3`, `2026.12.4` | `2026.12.5` | `2026.12.6` | `2026.12.7` | `2026.12.10` | `2026.12.12` | `2026.12.13` | `2026.12.15` | `2026.12.16` | `2026.12.17` | `2026.12.18` |
| 纯净 SHA-256 | `6dbfa74bcad154b68d206f7d54883b8679a3b308332954a29f2d0f91af7bddb7` | `44f6d50f1fe6dbfa9cfb12aef47e954589391929721d985deb2ecf976de4aab6` | `8d5cfbd6d9baf330da775a20850de522e62802d211d43f8af91f5063266d9e07` | `36a2c58e4e0b8887e372cf881321c4c0c876a35e9039f5b6b72326122d29517c` | `1bee687d4849b1628d536ee8490f66b6ae761d2bfc980fd24ffaa53a4259d74e` | `359a1e8eb4e072a0f6cccd3f0b7cb63a4cec4194d678e87c286737a4bab5b880` | `b29209583f72f4469788834539de9a28c7ecef4f2366c82da95b1a7760a75cdc` | `b29209583f72f4469788834539de9a28c7ecef4f2366c82da95b1a7760a75cdc` | `fc492c8c6d931114832958dca857a7c95c2c9ae49384fafb4bf9cf042c67b327` | `edf7751f083494d54130cb2f0a8c53859e85bd0e28fa3348841cf599dbca2abf` | `40bb788ef026b58e6f6a9f5e99f31a5a6d0ba3c3df1b5434fd19acac705db6d6` | `f7b7a4e088c0ed9678281655c9ac6939dfa202ccdb4b2f7a82a116687160a972` | `ef377fc23399b307d57e4857a7c7710409a62772ad8886dc45676666bda0671e` | `cf423ac5003f8af67e35dc996b0b32ec6d05e9b1b1a01c87a0841c3c8f5d29b0` | `ce27ba40f42d2e868cd0bdec16ed3940dc3432badfb9700c17cccba3fa900709` | `88472966d80142df786f13d2a0eb076b23169f366f471261d8a6b4dccaf6750a` | `f4f9335649f30377d6a6f45ace85b9703683c0ff6009e197ec8441a8a4797000` | `b083e4b21c5a44e29e71d26a47dd11569162e8487def73b27259a43b1a990a05` | `2a90c5e4286ba98792fcac9b9caa4865df2432fe67d36e95af1308ba8f22f26b` | `8fd7ba0751a00db814cf9c9ebed80a1deff70dcf680da2839f0e484dfa33bd39` | `4f88e6c6307612eb78d46ea24a704be1b8859875bbd8114e8157568444a35f7d` |
| 打完后 SHA-256 | `258a4c484ce018f1bf23330488f103ce059fd01c113b11df90a23169213c17ec` | `3f881e87fd5f763ad9bcf2b599858618eca17f98872aa0deb8bdcfa0480cd38e` | `cb9c1eedd73958b3084c72e5a44aa3df3871cd088c9b87e281c4e97f82f3e7e1` | `8e7f5f5f4ffbea6fa5b2291953cc323c61881981ee1e58b3e238c5bb736587dd` | `c5175b2cbe946cd60c1df09871e0ccdb25e2c99ccb22a1774105df4ab8b35965` | `07b165dd19a4b529571b22646d7f8441fa34b07f41926cf37f1e8e268e091bc7` | `a2bc2cb01b0ba24dc8a359926c5c784003083dad91910247b663a461df463d9b` | `a2bc2cb01b0ba24dc8a359926c5c784003083dad91910247b663a461df463d9b` | `c5a2def42b1f6f1738aff6ab1abfade257754f73ba66a070be996c845d3d0705` | `9ff89040f423c76815baf6fe7a12aa823aaac791564c68667497cf8ccf249779` | `a25c26d7b0d58f378c57c37477aae31b7122c39c5c3d5c3346b83b3bb323c196` | `88b2d71466242d6d0ade024313100dcb61be5c53324f6a9986dd0581c06ff73d` | `d4ecb25356a92f3b85b62fa53ea8c9da53d286bb1c8b54b8e49f5e9935aba5bd` | `145e06b25e3db54b7617a3e6c4cb94e95d96a3b5dafc9e83c734be4fee1527b4` | `7a10db8760c9ec579c8fcd5d8a7ec811a4effd422118811556d767047a0ccb3f` | `0cd6ee81a1b12611392f8cbfd87d43c4ee8483ec8cb5d46fc637d9210dbce310` | `440dbfa3b88a6ea753263bd561bc0b827a8745b9f7474f99b851439578c38a44` | `29256a68779e25d48824ce4456c515c355abbcc3e06dbdc65bc1929102cd0dbe` | `80959ba5f2d56218f2194ccb3afcd33b579a9ebbcd4e5be5b440834ea7ec8be5` | `6d236844ea75903ff3374d7252dab347d0b73865981ce0d14046f9fbe3159c39` | `d944d8ffed5e25b2ca47637ef1c04c781208f01cad2edb28cc9f7b34b273684e` |
| patch SHA-256 | `96e8d56000099b288abd3f4ad18b5a1c25d48e970178f79a5f568402af7fe78d` | `7c7bd2e92f065e534ea1b5a3af1f68f98718310e33bce8cbc1e4e81ff4a50b35` | `f8854896382e11bfa59b309721fb43fcb5377cee62190e00aee1d94ab6d1769e` | `6cfb4e64dab5822619ce826ae61d57d3ffaa4ceb9fb71896e827c391a1728133` | `60176a5546782dc821a7611015c96d2bb72da4ad0b3762035cbd901fbf9769c5` | `7dc969f49c0da7a7f18569c772ba0a27b93de7b637990d3f5f8af42e03cb42a0` | `6bf7536c8b70c0fe58290791e6f6d9e8bfde98de91b10b456a7379bd5889f2b5` | `6bf7536c8b70c0fe58290791e6f6d9e8bfde98de91b10b456a7379bd5889f2b5` | `5d6fd5ecf6a3393db7289fb4474c74b50aaaf013f66c8c56f2cf1bc5ac6077b5` | `0cf4ad2c45f7de23c88126af1dd499bfb8a9936598002fc76f75dc22b914c615` | `5cf36f8e392800c67848ca615e0b328e4ff4a91753fc634e047881d3c49a2e05` | `1a7bd212b86d5490c3f7a1debecb9ef95c8493049aa81b8b0ab62612934737f3` | `73ecf83056fd8e95285c768b86125975ac68968447e8b1a9cfe7a55f10cc46ff` | `f54b24d316d1848a1c3c8b1d9fc3cea4972b14df9a8bd8d496fdea0435d495a5` | `744054439a65c68867a57a51c050d4ed962d966e574ac033362ac9f505f54814` | `bd8ddff2aee41167d7cda69aa4a415c768959396206fa59ddca6a53d462b7a53` | `bd8ddff2aee41167d7cda69aa4a415c768959396206fa59ddca6a53d462b7a53` | `562d81445319f88e8acc1c999516597474a058e690e882d868a3cfe1a7bc51c3` | `562d81445319f88e8acc1c999516597474a058e690e882d868a3cfe1a7bc51c3` | `562d81445319f88e8acc1c999516597474a058e690e882d868a3cfe1a7bc51c3` | `721917177eff2d976cb4acbbcebde4aa0b41390f4fedf1f24f4e697f1b26f1e8` |
| 补丁 hunk 数 | 32 | 32 | 31 | 31 | 32 | 32 | 35 | 35 | 41 | 41 | 41 | 41 | 41 | 41 | 41 | 41 | 41 | 42 | 42 | 42 | 42 |
| 测试断言 | 445 | 445 | 445 | 445 | 445 | 445 | 445 | 445 | 445 | 445 | 445 | 445 | 445 | 445 | 445 | 445 | 445 | 445 | 445 | 445 | 445 |

- `2026.11.2` 与 `2026.11.3` 共用同一 bundle；`2026.11.12` 复用 `2026.11.10` 的 patch 字节；
  `2026.12.4` 的 monitor 与 channel bundle 与 `2026.12.3` 逐字节相同，因此在自己的版本目录里
  复用同一份 patch 字节；`2026.12.5` 换了上游 bundle（chunk 重命名 + 12.4 评论线程
  `senderReplyText` 修复），带一份自己的重新锚定补丁；
  `2026.12.7` 把 `reply-delivery-result` 合并进 `chat-*.mjs` 并新增发送/读取授权捕获，仍无需改锚点；
  `2026.12.6` 重构了回复调度器
  （`delivery` 对象外提、新增两个 reply option），有 9 个锚点手工调整；`2026.11.8` 未收录。
- `2026.12.15` 是带运行时改动的上游 build：monitor bundle 去掉 JSDoc 注释、重生成 import 与
  chunk 文件名，把 `sendChunkedTextReply` 包装合并成 `sendTextReply(text, infoKind, options)`，重写
  `sendMediaReplies`，新增 `unpackDeliveryError` / `finalizeStreamingDelivery` 回退恢复与
  `SUPPRESSED_FINAL_REASONS`，并重构流式关闭、延迟收尾和回复进度回调；channel bundle 仅重命名
  chunk/import 并删除注释。评审过的 v5.14 改动集在新结构上手工 rebase：41 个 monitor hunk 中
  28 个按锚点原样应用、13 个围绕重构后的关闭/投递/commentary 路径合并；重新生成的 monitor 补丁为
  **42 hunks**，channel 补丁保持 **7 hunks**。
- `2026.12.16` 是一次很小的上游更新：monitor bundle 只重命名了两处 chunk import
  （`channel-*.mjs`、`monitor-*.mjs`）；channel bundle 重命名了两处动态 import，并调整了 message action
  发送器 —— 先解析附件媒体 URL，带媒体的 `thread-reply` 的文本改从 `text` / `message` / `caption` 读取。
  所有改动都落在补丁 hunk 之外，评审过的 v5.15 改动集原样重新锚定：monitor 补丁保持 **42 hunks**、
  channel 补丁保持 **7 hunks**，补丁字节与 `2026.12.15` 相同。
- `2026.12.17` 是纯构建重打包：monitor bundle 重命名了三处 chunk import（`chat-*.mjs`、`channel-*.mjs`、
  `monitor-*.mjs`）；channel bundle 重命名了同一处 `chat-*.mjs` import，外加两处动态 import
  （`monitor-*.mjs`、`channel.runtime-*.mjs`）。运行时逻辑未变，也没有任何改动落在补丁 hunk 之内，
  评审过的 v5.16 改动集原样重新锚定：monitor 补丁保持 **42 hunks**、channel 补丁保持 **7 hunks**，
  补丁字节与 `2026.12.16` 相同。
- `2026.12.18` 是带少量运行时改动的上游 build：monitor bundle 重命名 chat/channel/monitor 等 chunk，
  不再直接从 `openclaw/plugin-sdk/provider-http` 导入 `readProviderJsonResponse`，改由新的本地
  `provider-http-*.mjs` chunk 以 `(0, provider_http_exports.readProviderJsonResponse)(...)` 形式在三处调用；
  `senderOpenId` 改为从 `event.sender.sender_id.open_id?.trim()` 取值（不再用 `ctx.senderOpenId`），
  命令探测体以 `isFeishuSenderAuthoredContent(ctx)` 为门控，dispatch extra 新增
  `CommandInterpretationSuppressed: senderAuthored ? void 0 : true`，非发送者自产内容的顺序键直接返回基础键。
  channel bundle 只有 import/chunk 重命名。42 个 monitor hunk 中 41 个原样锚定、hunk 2 在 provider-http
  调用行合并；channel 补丁保持 **7 hunks**（补丁字节与 `2026.12.17` 相同）。
- **就地升级。** 已经带着旧补丁的主机，会从哈希等于纯净 build 的那份
  `.monitor.backup-*.mjs` 出发重打（`patches/HISTORY.json` → 安装器的 `KNOWN_PATCHED` 块）。
  如果没有纯净备份了，先重装插件（`dist/` 恢复为纯净）再跑安装器。
- 仍在 `2026.10.10` 的主机需要先升级插件，本发布没有 10.10 条目。

## 卡片长什么样

```text
[header]                          可选标题 + 模板
  ① markdown #content             只有答案（没有状态行、没有思考）
  ② markdown #progress            一条稳定的状态行：
                                  ⏳ 预热行（随机）/ 🔧 N 个工具 · 12s /
                                  ✍️ 生成回复中… / ✅ 完成 · N 个工具 · 2m03s
  ③ markdown #notice              折叠的出站通知（💬/⏳ HH:MM …），保留最新 4 行
  ④ hr #divider                   全卡唯一的分隔线
  ⑤ collapsible_panel             折叠面板「🧾 过程记录 · N」
       markdown #detailspanel_body   分组 + 代码样式的工具行
  ⑥ markdown #note                可选的灰色身份脚注（不再加分隔线）
```

| 顺序 | element_id | 类型 | 内容 |
|---|---|---|---|
| 1 | `content` | markdown | 流式写入的答案正文 |
| 2 | `progress` | markdown | 一条稳定状态行（图标 · 数量 · 用时） |
| 3 | `notice` | markdown | 折叠的出站通知，最新 4 行 + 折叠提示行 |
| 4 | `divider` | hr | 全卡唯一的分隔线 |
| 5 | `detailspanel` | collapsible_panel | `🧾 过程记录 · N`，正文 `#detailspanel_body` |
| 6 | `note` | markdown | 可选灰色脚注，有才创建 |

- **预热。** 卡片在 `onReplyStart` 创建后，立刻往 `#progress` 写一条静态 `⏳` 预热行
  （6 个评审过的文案，每回合随机一条）；首个 token、思考片段或工具事件到达时清掉。
  没有动画，也没有额外 API 调用。
- **思考。** 思考文本写入折叠面板正文（`💭 思考`），`#content` 保持为空直到答案开始；
  没有产生答案的回合也会保留 `💭 思考记录` 面板，卡片不会空白。
- **工具行。** 面板优先用结构化 `onToolStart` 事件（工具名 + 参数），每个工具推出一行：
  `exec` → 命令、`read`/`edit` → 路径、`web_search` → 查询。相同调用合并为 `×N`；
  超过最新 16 行的部分折叠为 `… 其余 N 次调用已折叠`。
- **收尾。** 面板元素整体替换为最终分组；没有工具也没有思考的回合会删掉面板和分隔线，
  纯问答卡片不会留一个空面板。
- **layout v3**（11.1/11.2/11.5/11.6/11.7）把 `💭 **Thinking**` 引用块放在 `#content`、
  完成行为灰色；11.9 及以后使用 layout v4。

## 行为要点

### v5.1 —— 出站卡片策略

agent 主动发起的出站文本（yield 确认、cron/announce 通知、`message` 工具）走通道 bundle 的
`sendOutboundText()`，改用内容启发式而不是只看 `renderMode`：带围栏代码或 markdown 表格仍出卡片，
纯文本走富文本 post，`renderMode: "raw"` 永远不出卡片。流式答案、工具面板与回复分发不受影响。

### v5.2 —— 统一出站闸门

通道发出的所有非答案文本都过同一个闸门，不再各发一条：写进本回合卡片作为灰色 `💬` 行，
卡片已关闭则重开写入。闸门由 monitor bundle 注册在 `globalThis`、由 channel bundle 消费，
因此横跨两个被补丁的文件。

### v5.3 —— 通知 lane、续写已关闭的卡、审计修复

- **通知 lane。** 调用方标记为通知 lane 的出站文本折叠进本回合卡片。channel bundle 解析 lane
  （`block` → `progress`，`final` → never，显式 `never` → never，其余 → `notice`），
  发送前询问 `globalThis.__feishuNoticeBusV2`（协议版本 2）；monitor bundle 只对
  `progress`/`notice` 应答，所以 v5.2 的 channel 永远不会被折叠。key 做归一化
  （`chat:oc_x`、`feishu:chat:oc_x`、`oc_x` 是同一个 key）且按账号隔离，私聊不会折叠进群卡片。
  通知写进卡片自己的 `#notice` 元素（绝不覆盖状态行/完成行），保留最新 4 行，做脱敏、
  HTML 转义并限制 800 字符。已关闭的卡片会重开→写入→再关闭；过期或已丢弃的卡片直接透传。
- **续写已关闭的卡。** 卡片关闭后才到的最终内容写回同一张卡（重开 → 写 → 关闭），而不是开第二张；
  超过 26 KB 预算、卡片过期或已丢弃时回退为新卡。
- **审计修复。** 脱敏覆盖 `-u/--user user:pass`、连写短参数（`-pSECRET`）、分离短参数、
  `user:pass@host` 以及散文形式（`the password is …`、`认证 token 是 …`），`key`、`auth`
  也加入敏感词。已确认是工具摘要但匹配不到已知形态（如 `` `ls -la` ``）时变成一行工具行，
  而不是单独发气泡。元素写入按元素合并，失败的面板写入记 error 级日志，内容替换熔断在
  15 s 冷却后探测一次而不是整回合锁死，删不掉的过期卡会被关闭而不是留着 streaming。

### v5.4 —— 迟到答案、通知打磨、写入超时、三页答案

- **迟到的答案绝不覆盖。** 不是已交付文本续写的最终内容，以 `📎 补充` 追加，不替换 `#content`。
- **通知打磨。** 折叠的通知带 `HH:MM` 时间戳和 lane 图标（`💬` notice、`⏳` progress），
  同文同 lane 不重复堆叠，超过 4 行补 `… 其余 N 条通知已折叠`，完成行显示 `折叠 N 条通知`。
- **写入超时与重试。** 装饰性元素写入加 15 s 超时，避免挂死的请求卡住写入队列；缺失的
  `#notice` 元素用整元素替换创建；重开的卡片遇到可重试的关闭失败会重试（`recloseAfterReopen()`）。
- **分页。** 一张卡放不下的答案最多续到 3 页（66 KB），之前是 2 页。
- **安装器。** 输出 EPIPE 安全，`--rollback` 还原最新的纯净备份（monitor + channel），
  `--restart` 打补丁并重启网关 + 健康探针，`--version` 打印补丁版本，
  `tools/selftest_install.sh` 跑完整安装矩阵。

## 发布历史

### v5.18 —— 重新锚定到 2026.12.18

`@openclaw/feishu@2026.12.18` 带少量运行时改动并重新分包：monitor bundle 重命名 chat/channel/monitor 等
chunk，不再直接从 `openclaw/plugin-sdk/provider-http` 导入 `readProviderJsonResponse`，改由新的本地
`provider-http-*.mjs` chunk 以 `(0, provider_http_exports.readProviderJsonResponse)(...)` 形式在三处调用；
同时 `senderOpenId` 改为从 `event.sender.sender_id.open_id?.trim()` 取值（不再用 `ctx.senderOpenId`），
命令探测体以 `isFeishuSenderAuthoredContent(ctx)` 为门控，dispatch extra 新增
`CommandInterpretationSuppressed: senderAuthored ? void 0 : true`，非发送者自产内容的顺序键直接返回基础键。
channel bundle 只有 import/chunk 重命名。

42 个 monitor hunk 中 41 个原样锚定、hunk 2 在 provider-http 调用行合并（`assertSuccessfulCardKitResponse`
里的 `readProviderJsonResponse` 上下文行）；重新生成的 monitor 补丁为 **42 hunks**，channel 补丁保持
**7 hunks** 且补丁字节逐字节相同。`2026.12.18` 成为当前 build，支持集增至 **23 个 build**；新的纯净/打完
哈希记录在 `patches/MANIFEST.json`、`patches/SHA256SUMS` 与 `RELEASE-PINS.json`。

已验证：两个打完 bundle `node --check` 通过；`tests/run-all.mjs` 在 `2026.12.18` bundle 上
10/10 套件、0 failed（执行 448 条断言）；`tools/verify_patch.py` 正反向逐字节一致
（`ALL_VERSIONS_APPLY_REVERSE_PASS: True`）；`tools/check_docs.py` OK；
`tools/pin_release.py --check` OK；`tools/selftest_install.sh` 34/34。

### v5.17 —— 重新锚定到 2026.12.17

`@openclaw/feishu@2026.12.17` 是纯构建重打包：monitor bundle 重命名了三处 chunk import
（`chat-*.mjs`、`channel-*.mjs`、`monitor-*.mjs`）；channel bundle 重命名了同一处 `chat-*.mjs`
import，外加两处动态 import（`monitor-*.mjs`、`channel.runtime-*.mjs`）。运行时逻辑未变，也没有
任何改动落在补丁 hunk 之内，因此评审过的 v5.16 改动集原样重新锚定：重新生成的 monitor 补丁与
`2026.12.16` 的补丁逐字节相同（**42 hunks**），channel 补丁同样逐字节相同（**7 hunks**）。
`2026.12.17` 成为当前 build，支持集增至 **22 个 build**；新的纯净/打完哈希记录在
`patches/MANIFEST.json`、`patches/SHA256SUMS` 与 `RELEASE-PINS.json`。

已验证：两个打完 bundle `node --check` 通过；`tests/run-all.mjs` 在 `2026.12.17` bundle 上
10/10 套件、0 failed（执行 448 条断言）；`tools/verify_patch.py` 正反向逐字节一致
（`ALL_VERSIONS_APPLY_REVERSE_PASS: True`）；`tools/check_docs.py` OK；
`tools/pin_release.py --check` OK；`tools/selftest_install.sh` 33/33。

### v5.16 —— 重新锚定到 2026.12.16

`@openclaw/feishu@2026.12.16` 是一次很小的上游更新：monitor bundle 只重命名了两处 chunk import
（`channel-*.mjs`、`monitor-*.mjs`）；channel bundle 重命名了两处动态 import，并调整了 message action
发送器 —— 先解析附件媒体 URL，带媒体的 `thread-reply` 的文本改从 `text` / `message` / `caption` 读取。
所有改动都落在补丁 hunk 之外，因此评审过的 v5.15 改动集原样重新锚定：重新生成的 monitor 补丁与
`2026.12.15` 的补丁逐字节相同（**42 hunks**），channel 补丁同样逐字节相同（**7 hunks**）。
`2026.12.16` 成为当前 build，支持集增至 **21 个 build**；新的纯净/打完哈希记录在
`patches/MANIFEST.json`、`patches/SHA256SUMS` 与 `RELEASE-PINS.json`。

已验证：两个打完 bundle `node --check` 通过；`tests/run-all.mjs` 在 `2026.12.16` bundle 上
10/10 套件、0 failed（执行 448 条断言）；`tools/verify_patch.py` 正反向逐字节一致
（`ALL_VERSIONS_APPLY_REVERSE_PASS: True`）；`tools/check_docs.py` OK；
`tools/pin_release.py --check` OK；`tools/selftest_install.sh` 32/32。

### v5.15 —— 手工重新锚定到 2026.12.15

`@openclaw/feishu@2026.12.15` 不只是重新打包：monitor bundle 去掉 JSDoc 注释、重生成 import 与
chunk 文件名，把 `sendChunkedTextReply` 包装合并成 `sendTextReply(text, infoKind, options)`，
重写 `sendMediaReplies`，新增 `unpackDeliveryError` / `finalizeStreamingDelivery` 回退恢复与
`SUPPRESSED_FINAL_REASONS`，并重构流式关闭、延迟收尾和回复进度回调。channel bundle 仅重命名
chunk/import 并删除注释，7 个 hunk 原样重新锚定。

评审过的 v5.14 改动集在新结构上手工 rebase：41 个 monitor hunk 中 28 个按锚点原样应用，13 个围绕
重构后的流式关闭、投递收尾、reasoning/commentary 路由与回复回调代码合入。重新生成的 monitor 补丁
为 **42 hunks**（上游重构使原本合并的改动区域在干净 diff 中拆成两段），channel 补丁保持
**7 hunks**。`2026.12.15` 成为当前 build，支持集增至 **20 个 build**；新哈希记录在
`patches/MANIFEST.json`、`patches/SHA256SUMS` 与 `RELEASE-PINS.json`。

已验证：两个打完 bundle `node --check` 通过；`tests/run-all.mjs` 在 `2026.12.15` bundle 上
10/10 套件、0 failed（执行 448 条断言）；`tools/verify_patch.py` 正反向逐字节一致
（`ALL_VERSIONS_APPLY_REVERSE_PASS: True`）；`tools/check_docs.py` OK；
`tools/pin_release.py --check` OK；`tools/selftest_install.sh` 31/31。

### v5.14 —— 仓库清理，补丁字节不变

无上游或补丁 bundle 变化：全部 19 个 build 的纯净、打完与 patch SHA-256 都与 v5.13 相同
（41 + 7 hunks）。

- 删除 `tests/probes/` 下 5 个已过期的审计探针。它们不在 `tests/suites.json` 中，套件和 CI
  都不执行，其中两个 sequence 探针已无法在当前 bundle 上运行；`tools/finalize.py` 与
  `tools/check_docs.py` 不再把 `tests/probes/` 计入根校验和。
- 内部发布树改为通过 `MIRRORED` 让 `2026.11.12` 复用 `2026.11.10`、`2026.12.4` 复用
  `2026.12.3`，不再保留重复的纯净/打完 bundle；发布的 patch 文件仍逐字节相同。
- `.gitignore` 补充忽略 `channel.original.mjs` / `channel.patched.mjs`。
- `tools/selftest_install.sh` 在文档中明确为内部发布树门禁：它依赖公开仓库不发布的纯净
  bundle 对。

已验证：`tools/check_docs.py` OK，`tools/verify_patch.py --all=patches` 正反向逐字节一致，
`tools/pin_release.py --check` OK，`tools/selftest_install.sh` 30/30，2026.12.13 bundle 上
`tests/run-all.mjs` 10/10 套件（执行 448 条断言），两份校验和 `sha256sum -c` 通过。

### v5.13 —— 重新锚定到 2026.12.13

`@openclaw/feishu@2026.12.13` 是对 2026.12.12 的纯构建重打包：monitor 与 channel 的 import
头重新生成（`runtime-api`、`rolldown-runtime` 的 import 前移或并入），chunk 文件名变化
（`doctor-contract-DZ2kUlEa.mjs`、`chat-w-RUltTx.mjs`、`client-CBQV8ahC.mjs`、
`monitor-CUQe96y6.mjs`、`channel-BpBFhIZM.mjs`、`probe-MXRTYJBt.mjs`、
`channel.runtime-09Y6Sa_g.mjs`），6 处动态 import 路径同步更新。运行时逻辑没有任何变化。

这些改动都不落在补丁 hunk 内：在 2026.12.12 patched bundle 上按“精确计数”替换 import 头与
2 处 monitor / 4 处 channel 动态 import 行，即得到 v5.13 改动集。同一份编辑列表作用在
2026.12.12 纯净 bundle 上可逐字节复现 2026.12.13 纯净 bundle，因此改动集不变（41 + 7 hunks）；
monitor 补丁字节与 12.12 相同，channel 补丁只因文件头多一行而使全部 hunk 行号整体 +1。

已验证：两个 patched bundle `node --check` 通过；2026.12.13 bundle 上 `tests/run-all.mjs`
10/10 suites、0 failed（执行 448 条断言）；`tools/verify_patch.py` 正反向逐字节一致；
`tools/check_docs.py` OK；`tools/selftest_install.sh` 全绿。

### v5.12 —— 重新锚定到 2026.12.12

`@openclaw/feishu@2026.12.12` 重命名了三个 chunk（`channel-edr10UT3.mjs`、
`chat-DPteIB3C.mjs`、`monitor-Bv_M957I.mjs`），组策略 helper 改为
`resolveAllowlistProviderRuntimeGroupPolicy`，进度草稿入口传入 `{ toolIcons: true }`，
把预分发/回复目标选择提到授权块之前，把 `replyTargetMessageId` 的计算前移，并在音频转写
上下文里补上 `Provider` / `Surface` / `SessionKey`。channel bundle 重命名
`chat-*`、`monitor-*` 与 `channel.runtime-*` chunk，并改写了 open 组策略告警文案。

这些改动都不落在补丁 hunk 内：按“精确计数”断言把 13 处 monitor 与 4 处 channel 上游改动
移到已评审的 2026.12.10 patched bundle 上，得到 v5.12 改动集。同一份编辑列表作用在
2026.12.10 纯净 bundle 上可逐字节复现 2026.12.12 纯净 bundle，因此改动集不变
（41 + 7 hunks）；channel 补丁字节与 12.10 相同。

已验证：两个 patched bundle `node --check` 通过；2026.12.12 bundle 上 `tests/run-all.mjs`
10/10 suites、0 failed（执行 448 条断言）；`tools/verify_patch.py` 正反向逐字节一致；
`tools/check_docs.py` OK；`tools/selftest_install.sh` 全绿。

### v5.11 —— 审计修复：分页投递、通知重关与发布门禁

对 v5.10 做代码审计后修复了一处行为问题与若干健壮性/门禁问题；支持的 build 与各 hunk 数均未变。

- **分页。** `breakAnswerPage()` 只在关闭结果报告整页文本可见（`visibleReplySent === true` 且
  `content === pageText`）时才推进 `answerPageOffset`。卡片已关闭或已过期会以
  `visibleReplySent: false` 返回，部分投递错误只带页的一部分；两种情况都会停止分页，不再跳过正文。
- **通知重关。** 已写入重开卡片的通知或迟到答案，即使再关闭失败也按“已投递”返回，避免调用方再发
  一条重复的独立消息；重复通知不再让折叠通知计数 +1。
- **转义。** 评论行与模型等待行写入 `<font>` 状态行之前会像通知一样做 HTML 转义。
- **发布门禁。** CI 矩阵补齐全部 17 个 build（此前缺 2026.12.10）；`tools/check_docs.py` 在 workflow
  矩阵与支持 build 不一致、`FUNCTION-REFERENCE.md` / `RELEASING.md` 漂移、或公开文档含本地主机信息时
  失败；`tools/selftest_install.sh` 会去掉原生 Windows Python 输出的 `\r`。
- **测试。** v5.9 可靠性套件新增“关闭成功但未投递”和“部分投递”两种情况（21 → 24 条测试断言）；
  文档数字由套件清单生成。

### v5.10 —— 重新锚定到 2026.12.10

`@openclaw/feishu@2026.12.10` 重命名了两个 chunk（`channel-C3mooexS.mjs` →
`channel-BBYRIYnK.mjs`、`monitor-Dbx-niQv.mjs` → `monitor-B0IjhTzk.mjs`），并带来一个上游
流式修复：`onAssistantMessageStart` 现在会收到 `assistantMessageIndex`，并把
`snapshotBaseText.length` 记进新的 `snapshotPrefixLengths`，final 合并时只取属于该助手消息的
前缀。

该改动落在补丁锚点内（第 16 个 hunk），因此 `tools/adapt_patch.py` 会拒绝这个 build。
改动集改为手工 rebase：把 6 处上游 monitor 改动按“精确计数”断言应用到已评审的 2026.12.7
patched bundle 上，结果 = 已评审改动集 + 上游 delta（`diff patched_12.7 patched_12.10` 与
`diff original_12.7 original_12.10` 完全一致）。channel 补丁不变——仍是 7 个 hunk、同一份
字节——因为两处 channel 改动都是 hunk 之外的 import 行。

已验证：两个 patched bundle `node --check` 通过；2026.12.10 bundle 上 `tests/run-all.mjs`
10/10 suites、0 failed（执行 445 条断言）；`tools/verify_patch.py` 正反向逐字节一致；
`tools/check_docs.py` OK；`tools/selftest_install.sh` 全绿。

### v5.9 —— 失败路径不再谎报成功

v5.9 是可靠性发布：16 个 build 的改动集完全相同，只动失败处理、安装器与发布门禁。

- **写不进去的分页不再推进 offset。** `breakAnswerPage()` 直接停止分页，不再把这一页文本整段跳过。
- **重开后关不掉的卡片不再算“已投递”。** `appendNotice()` 返回 `false`、`continueClosed()` 返回 `null`，
  由调用方回退为独立消息或新卡片，不会留下一张永远“生成中”的卡。
- **卡片入口统一串行。** `appendNotice` / `continueClosed` / `closeWithResult` / `deleteElementForced`
  都走 `enqueueSessionOp()`，`closeWithResult` 在每次 await 之后重新校验 `this.state`。
- **卡片容量按 JSON 预算。** `cardContentJsonBytes()` 量的是序列化后的元素（单卡 24 KB、单页 20 KB，
  另留 4 KB 给状态行、通知 lane、分隔线、工具面板与脚注），不再按原始文本。
- **限流一律不重试。** `429` / `99991400` / `99991403` 与 HTTP 429 在所有 build 上都不再重试
  （2026.11.1 – 2026.11.9 之前会重试）。
- **不再泄漏定时器。** `onCleanup` 释放工具心跳 interval 与 block-idle 宽限定时器；流式更新链补了 `.catch`。
- **安装器。** 生成块改为 TAB 分隔 + 仓库相对路径（仓库路径含空格时以前所有模式都失效）、目录枚举不再被
  glob 元字符污染、channel 预检前置到改动 monitor 之前、退出码契约 `0/1/2/3/4/5/6` 由
  `tools/check_docs.py` 强制、锁回收改为原子操作、按纯净哈希保留备份、支持 `--` 传参、
  `--restart` 健康探测失败返回非 0。
- **发布门禁。** `tools/check_docs.py` 重算每个产物哈希；`RELEASE-PINS.json` 是 `tools/finalize.py`
  永不写入的树外信任锚；`tools/verify_patch.py` 以 `patches/MANIFEST.json` 为准断言受支持集合。

### v5.8 —— 重新锚定到 2026.12.7

`@openclaw/feishu@2026.12.7` 把 `reply-delivery-result-*.mjs` 合并进 `chat-*.mjs`，重命名其余 chunk（`channel-C3mooexS`、`monitor-Dbx-niQv`），并新增发送/读取授权捕获（`captureFeishuSendAuthority`、`captureChannelReadAuthority`、`resolveDirectPeerId`）。monitor 只变 9 行 import 头、channel 变 64 行，全在锚点之外：41 个 monitor 与 7 个 channel hunk 零手工调整全部命中，改动集与 v5.7 逐字节相同（monitor 1622 + 82 行，channel 26 行）。

### v5.7 —— 重新锚定到 2026.12.6

`@openclaw/feishu@2026.12.6` 重构了回复调度器：`delivery` 对象从返回值里提出来变成 `const delivery = { … }`（少一层缩进），流式启动退避表移进 channel chunk，`replyOptions` 在 `onModelSelected` 之前新增 `onPreparedAgentRunStart` / `onAgentRunTerminalOutcome`，调度参数新增 `sourceTarget`。41 个锚点里有 9 个需要一次性调整（移动的代码块、少一层缩进、两个新钩子），其余 32 个逐字节命中。改动集与 v5.5 完全一致：新增 1622 行、删除 82 行，无差异行。

### v5.6 —— 发布约定成文

仅文档发布：`RELEASING.md` 写明“每次改动都要以带 tag 的 Release 发布”的常设规则，包括版本号
方案、门禁清单、Release 说明必须包含的内容、tag 规则与部署纪律；`AGENTS.md` 指向它，两份
README 列出它，`tools/finalize.py` / `tools/check_docs.py` 把它纳入根 `SHA256SUMS`。bundle 未变：
纯净/patched 产物、补丁字节与 hunk 数都与 v5.5 一致，已在 v5.5 上的主机无需重装。

### v5.5 —— 重新锚定到 2026.12.5

`@openclaw/feishu@2026.12.5` 是同一套改动落在挪过位置的 bundle 上：上游重命名了带哈希的 chunk，把 `parentPeer` 三元表达式改成 `peerId` 变量，给 ingress 上下文加了 `parentId`，评论线程开始传 `senderReplyText`（12.4 的评论 bug 修复）。这些行都不在补丁锚点里，41 个 monitor hunk 全部唯一命中，7 个 channel hunk 与 12.4 逐字节相同。卡片、通知、工具面板与投递路径都没有变化。

## 各版本说明

| build | 上游改了什么 | 对补丁的影响 |
|---|---|---|
| `2026.11.1` | 移除 `mergeStreamingText()`，`onAssistantMessageStart` 重置快照状态 | 重新锚定，32 hunks |
| `2026.11.2` | `//#region` 标记、chunk 重命名、无法解析的卡片动作改为拒绝 | 同一改动集，重新锚定，32 hunks |
| `2026.11.3` | 仅版本号提升 —— monitor bundle 与 11.2 逐字节相同 | 镜像补丁，无需重导 |
| `2026.11.5` | 部分 helper 移入插件 SDK，新增 `model-wait` 进度 lane | 重新推导，31 hunks |
| `2026.11.6` | chunk 重命名、多行斜杠命令保留换行 | 重新锚定，31 hunks |
| `2026.11.7` | 流式窗口重开（`putElement()`）、解析 HTTP 400 卡片响应体 | 所有卡片写入改走 `putElement()`，32 hunks |
| `2026.11.9` | 标记回退、抽出 `sendFeishuMessage()`、durable ingress 交接 | 重新锚定 + **layout v4**，32 hunks |
| `2026.11.10` | ingress drop/replay 生命周期、`performance.now()`、持久化重放保护 | 零冲突合并，35 hunks |
| `2026.11.12` | 与 11.10 完全相同的 bundle | 镜像补丁 |
| `2026.11.13` | 仅依赖 chunk 文件名变化 | 自带 bundle + channel 补丁，41 + 7 hunks |
| `2026.12.1` | 消息内容 helper 移入 delivery chunk，`sendPostReply` → `sendTextReply` | 所有锚点整体偏移 77 行，仍是 41 + 7 hunks |
| `2026.12.3` | 抽出 topic 上下文注水、`resolveGroupName()` → `resolveGroupMetadata()`、入站 `turnAdoptionLifecycle` 准入 | 全部落在 hunk 之外 —— 原样重新锚定，41 + 7 |
| `2026.12.4` | monitor 与 channel bundle 与 12.3 逐字节相同 | 复用同一份 patch 字节，独立版本目录 |
| `2026.12.5` | chunk 重命名、`peerId`/`parentPeer` 重构、`parentId`、评论线程 `senderReplyText` | 均在锚点之外 —— 原样重新锚定，41 + 7 |
| `2026.12.6` | `delivery` 对象外提为 const、退避表移入 channel chunk、两个新 `replyOptions` 钩子、新增 `sourceTarget` | 9 个锚点手工调整，同一套 41 + 7 改动 |
| `2026.12.7` | `reply-delivery-result` 合并进 `chat-*.mjs`、chunk 重命名、发送/读取授权捕获 | 零锚点调整，同一套 41 + 7 改动 |
| `2026.12.10` | 快照前缀表、chunk 重命名 | 第 16 个 hunk 手工 rebase，同一套 41 + 7 改动 |
| `2026.12.12` | chunk 重命名、组策略 helper 改名、进度 `toolIcons`、预分发/回复目标重构、音频上下文字段、open 组策略告警改写 | 均在锚点之外 —— 原样重新锚定，41 + 7 |
| `2026.12.13` | 仅构建重打包：import 头重生成、chunk 文件名重命名、6 处动态 import 更新 | 无运行时改动 —— 原样重新锚定，41 + 7 |
| `2026.12.15` | 运行时重构：流式关闭/收尾、投递回退、`sendTextReply`/`sendMediaReplies`、import/chunk 变更、删除注释 | 手工 rebase；自带 bundle + channel 补丁，42 + 7 hunks |
| `2026.12.16` | monitor import 头与 channel 动态 import 的 chunk 重命名；message action 发送器先解析媒体 URL，带媒体的 thread-reply 改读 `text`/`message`/`caption` | 全部落在 hunk 之外 —— 原样重新锚定，补丁字节仍是 42 + 7 |
| `2026.12.17` | 仅构建重打包：monitor import 头三处 chunk 重命名（`chat-*.mjs`、`channel-*.mjs`、`monitor-*.mjs`）；channel 同一处 `chat-*.mjs` import 加两处动态 import 重命名（`monitor-*.mjs`、`channel.runtime-*.mjs`） | 无运行时改动 —— 原样重新锚定，补丁字节仍是 42 + 7 |
| `2026.12.18` | chunk 重命名与本地 `provider_http_exports` 重新导出 `readProviderJsonResponse`（3 处调用）；`senderOpenId` 改从事件取值、命令探测体加 `isFeishuSenderAuthoredContent` 门控、`CommandInterpretationSuppressed`、非自产内容用基础顺序键 | 41/42 monitor hunk 原样锚定；hunk 2 在 provider-http 调用行合并；channel 不变，42 + 7 hunks |

## 验证

```sh
sha256sum -c SHA256SUMS
cd tests && node run-all.mjs ../patches/2026.12.18/patched.mjs
python3 tools/check_docs.py
python3 tools/verify_patch.py --all=patches
python3 tools/pin_release.py --check
```

预期：2026.12.18 / 2026.12.17 / 2026.12.16 / 2026.12.15 / 2026.12.13 / 2026.12.12 / 2026.12.10 / 2026.12.7 / 2026.12.6 / 2026.12.5 / 2026.12.3 / 2026.12.1 / 2026.11.13
的 bundle 上 `10/10 suites passed, 0 failed`（执行 448 条断言）；`2026.11.10` / `2026.11.12`
跑 `7/10`（执行 293 条断言，缺少 channel bundle / pre-v5.3 monitor bundle，三个套件跳过）；
更老的 build 跑 `6/10`（191 条）。`tools/check_docs.py` 静态统计 445 条断言，并复核文档里的
每个哈希、hunk 数与安装器生成块。

CI（`.github/workflows/verify.yml`）会为每个受支持的 build 从 npm 拉取纯净的
`@openclaw/feishu` 包，正向/反向各打一次补丁，把打完后的 SHA-256 与
`patches/MANIFEST.json` 比对，再跑安装器矩阵和测试套件。

## 安装器参考

| 参数 | 作用 |
|---|---|
| `--check <target>` | 报告 `status=pristine` / `patched` / `unknown`，不修改目标 |
| `--dry-run <target>` | 校验目标但不写入 |
| `--rollback <target>` | 还原最新的纯净备份（monitor + channel） |
| `--restart <target>` | 打补丁后重启网关并做健康探针 |
| `--version` | 打印补丁版本与支持的 build |

| 退出码 | 含义 |
|---|---|
| `0` | 成功（含 `--check` / `--dry-run`） |
| `1` | 用法错误或未知目标 |
| `2` | 补丁打不上或哈希不匹配 |
| `3` | 另一个安装持有锁 |
| `4` | channel bundle 阶段失败：预检失败不会修改任何文件（预检在改动 monitor 之前执行）；若 channel bundle 在预检与写入之间变化，monitor 已打上补丁，可用 `--rollback` 还原 |
| `5` | `--restart` 重启网关失败或健康探测失败 |
| `6` | 回滚或就地升级不可能（没有哈希匹配的纯净备份） |

安全护栏：

- 锁目录 `<target dir>/.monitor-install.lock` 记录持有者 pid 与时间戳；进程已退出或超过
  15 分钟的残留锁会自动回收。
- 备份轮转：保留最新 3 份，且最新的纯净副本永不被清理 —— 它同时是回滚源和就地升级源。
- `patch` 失败不留 `.rej` / `.orig`；只有打完后的哈希匹配才会替换目标。
- 写任何东西之前，先校验补丁文件自身的 SHA-256。

## 仓库结构

```text
install.sh                     按 build 钉死的安装器（生成块由 tools/finalize.py 刷新）
patches/<version>/             每个 build 的补丁文件（公开仓库只发补丁，不发 bundle）
patches/MANIFEST.json          受支持 build、哈希、hunk 数、patch_version
patches/HISTORY.json           历史已部署的 patched build → 就地升级
patches/UPGRADES.json          patch 之间的升级增量
patches/SHA256SUMS             补丁文件校验和
tests/                         10 个套件，445 条静态断言
tools/finalize.py              重新生成补丁、清单、安装器块与校验和
tools/verify_patch.py          正向/反向逐字节校验
tools/adapt_patch.py           在新 build 上重新推导补丁的锚点适配器
tools/check_docs.py            文档 / 安装器 / 校验和 / 历史一致性闸门
tools/selftest_install.sh      内部发布树安装矩阵（34 个用例，需纯净 bundle）
tools/pin_release.py           RELEASE-PINS.json 维护（--check / --accept）
tools/release_common.py        发布工具共用函数
RELEASE-PINS.json              树外信任锚，finalize.py 绝不写入
```

内部发布树还会保留评审过的 `original.mjs` / `patched.mjs`、channel 成对文件以及
`tools/selftest_install.sh`（34 个用例的安装矩阵），用于重新生成补丁、逐字节校验与临时
沙箱安装自检；公开仓库都不发布。

## 边界与限制

- **不要**把补丁打到别的插件 build 上：安装器会拒绝未知纯净哈希，此时应报告实际哈希而不是硬打。
- **不要**新增飞书配置项 —— 行为已经编译进补丁。
- **不要**在回合中途重启网关；重启恢复期可能因为还没有流式卡片而出现临时独立进度消息。
- 卡片的流式窗口在创建 10 分钟后结束：第一次迟到写入返回 `200850`（`card streaming timeout`），
  之后返回 `300309`（`streaming mode is closed`）。11.7 及以后由卡片写入层重开并重试一次，
  不要为这两个码再加更多重试。
- 插件升级会重装 `dist/` 并删除 `.monitor.backup-*.mjs`，每次升级后都必须重新打补丁。
- 插件 lifecycle reload（元数据变化）可能重写准备好的 monitor 产物、冲掉补丁；此时把哈希等于
  纯净 build 的那份 `.monitor.backup-*` 拷回去再重跑安装器。普通重启不会触发。
- 工具聚合只适用于结构化工具开始事件与评审过的工具摘要形态；错误、媒体负载、旁白与未知形态
  走正常投递路径。
- 部署只有在跑过一次真实飞书工具回合后才算验证通过：单张卡、`⏳` 预热行、灰色进度行、
  可展开的 `🧾 过程记录`、最终 `✅ 完成`、无残留 loading。

## 回滚

```sh
TARGET=$(ls ~/.openclaw/npm/projects/*/node_modules/@openclaw/feishu/dist/.setup/monitor.account-*.mjs | head -1)
# 最新备份可能是上一版补丁；用 --check 报告的那份纯净副本。
PRISTINE_BACKUP=$(./install.sh --check "$TARGET" | sed -n 's/.*pristine_backup=\([^ ]*\).*/\1/p')
cp -p "$PRISTINE_BACKUP" "$TARGET"
systemctl --user restart openclaw-gateway.service
```

`./install.sh --rollback "$TARGET"` 一步完成同样的事；没有纯净备份时保持目标不动。

## 相关文档

| 文件 | 内容 |
|---|---|
| [`AGENTS.md`](AGENTS.md) | 面向 agent 的操作手册：前置条件、安装、验证、护栏 |
| [`VERIFICATION.md`](VERIFICATION.md) | 验证记录：哈希、hunk 数、套件结果、发布说明 |
| [`FUNCTION-REFERENCE.md`](FUNCTION-REFERENCE.md) | 中文功能备查：生命周期、常量、通知总线、排障 |
| [`README.md`](README.md) | English version |

## 许可证

[MIT](LICENSE) © 2026 Leorand-dev
