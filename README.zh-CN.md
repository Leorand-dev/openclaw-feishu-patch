<div align="center">

# openclaw-feishu-patch

**每个回合一张流式卡片 —— 面向 OpenClaw 飞书通道插件**

[![verify-patch](https://github.com/Leorand-dev/openclaw-feishu-patch/actions/workflows/verify.yml/badge.svg)](https://github.com/Leorand-dev/openclaw-feishu-patch/actions/workflows/verify.yml)
&nbsp;·&nbsp; [English](README.md) · **简体中文**

当前补丁版本：**v5.8**（目标 build 2026.12.7）。

由 **微智实验室** 使用 **MiniMax M4** 开发。

</div>

---

## 目录

- [它解决什么问题](#它解决什么问题)
- [快速开始](#快速开始)
- [支持的 build](#支持的-build)
- [卡片长什么样](#卡片长什么样)
- [行为要点](#行为要点)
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

| 项目 | 2026.11.1 | 2026.11.2 / 2026.11.3 | 2026.11.5 | 2026.11.6 | 2026.11.7 | 2026.11.9 | 2026.11.10 | 2026.11.12 | 2026.11.13 | 2026.12.1 | 2026.12.3 / 2026.12.4 | 2026.12.5 | 2026.12.6 | 2026.12.7 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 插件 build | `2026.11.1` | `2026.11.2`, `2026.11.3` | `2026.11.5` | `2026.11.6` | `2026.11.7` | `2026.11.9` | `2026.11.10` | `2026.11.12` | `2026.11.13` | `2026.12.1` | `2026.12.3`, `2026.12.4` | `2026.12.5` | `2026.12.6` | `2026.12.7` |
| 纯净 SHA-256 | `6dbfa74bcad154b68d206f7d54883b8679a3b308332954a29f2d0f91af7bddb7` | `44f6d50f1fe6dbfa9cfb12aef47e954589391929721d985deb2ecf976de4aab6` | `8d5cfbd6d9baf330da775a20850de522e62802d211d43f8af91f5063266d9e07` | `36a2c58e4e0b8887e372cf881321c4c0c876a35e9039f5b6b72326122d29517c` | `1bee687d4849b1628d536ee8490f66b6ae761d2bfc980fd24ffaa53a4259d74e` | `359a1e8eb4e072a0f6cccd3f0b7cb63a4cec4194d678e87c286737a4bab5b880` | `b29209583f72f4469788834539de9a28c7ecef4f2366c82da95b1a7760a75cdc` | `b29209583f72f4469788834539de9a28c7ecef4f2366c82da95b1a7760a75cdc` | `fc492c8c6d931114832958dca857a7c95c2c9ae49384fafb4bf9cf042c67b327` | `edf7751f083494d54130cb2f0a8c53859e85bd0e28fa3348841cf599dbca2abf` | `40bb788ef026b58e6f6a9f5e99f31a5a6d0ba3c3df1b5434fd19acac705db6d6` | `f7b7a4e088c0ed9678281655c9ac6939dfa202ccdb4b2f7a82a116687160a972` | `ef377fc23399b307d57e4857a7c7710409a62772ad8886dc45676666bda0671e` | `cf423ac5003f8af67e35dc996b0b32ec6d05e9b1b1a01c87a0841c3c8f5d29b0` |
| 打完后 SHA-256 | `a5664b511b5004199dba5cbe777c12d7c39fc4c7a70e585fd81236646ecf7a84` | `2472f7a1637391eeb07ba133c61d4acd190031ccf4c82a42551534216ded2864` | `9c88ab9bd55e443d38c6c7f6e5bcbe2c47b5847c459f37a768d00a01e1cb2032` | `a8d6d9fab77b8ad8ab9545e14e38e9cc00a8ee5c4cfeb267639ea992c5c16781` | `343976b23d06fd98b08679cc8a9d3b04ecb4e4904312f0452b01cc33c007b0b1` | `829b2491e276ddd9c914c77be8e4f528a3a76b6cb5204e170c7c8f6d83e5f527` | `f9a3dabbcf14a1d2368062dcc75e48840deca9e774e3f3eb43ddeb14e3017e68` | `f9a3dabbcf14a1d2368062dcc75e48840deca9e774e3f3eb43ddeb14e3017e68` | `5ce6e1cc63400b49da12e725c8cd29521600dda65da60370d636bcb44b7bb548` | `3a03e6b6a5d2a62725e9d8b29f4ee72b4035f58292172bfd6770a9110fa3e0e1` | `12af77d78b137dfe3289b1e65cc51d0f9b2557a336aee0cc279ea92d15858574` | `518bb75affe05e193677a81dfc6a31b3f438bb7014f63f4318ceb8769e1d0384` | `154051ba2eec34ccb18dd4844f5aba03d0a7c102d61801e34d51eab497f854a6` | `beb265387d1cdd045a8967ef360a157e8addc78f761b147521f737129c78d3d2` |
| patch SHA-256 | `485950c853b37ede8fa02da5a53a8be064f119a212ff4e6294a11b9d1006c1dd` | `de564abef3ba8d746f33b39db41b6b22e1b38931f02a0dc6ca9445395a6a9348` | `8164c44d84f965d318285adaec2f95b68284b24dae33c52e3d2a60b74a24570c` | `83f827ed1f24bbb0785c80115a3423299f2a9768de69d070e87235575d2477ce` | `14095f5b37f955632e069385c5e657fb702d4a1fa826c81b08707bf58def5d9e` | `55e3f7ebafcd2f0d680bd278e205c27f54b2852d615dc8b3c1fc1d18040eb590` | `27c6ea00403f778421b28e154f2bb4b7aa5c289848f457b3e80b496ff6797d40` | `27c6ea00403f778421b28e154f2bb4b7aa5c289848f457b3e80b496ff6797d40` | `d27f414f3f39ab625781b1d148d04d2758256ae558ade0d3a3eaac1c3f0aff0a` | `043718c00aeaa46fe6bb795c658013c85bee02020d81359e9603ae79387a70a8` | `0e428a6a75fecc433d4fc4d8a6f68842e415477135e968c6b9b79c33384adbad` | `6000858ab9852ad11aefb7d1702d999026decf22d8bc196b9e91864b0465157b` | `4be211888580fc2316c3a05cca7dd292eb15fb8c229e022383bac5b81b45a88a` | `143b89841d9fd3d83caa39181983e21f3922a4f0d992547f5efb1410245f2cb2` |
| 补丁 hunk 数 | 32 | 32 | 31 | 31 | 32 | 32 | 35 | 35 | 41 | 41 | 41 | 41 | 41 | 41 |
| 测试断言 | 419 | 419 | 419 | 419 | 419 | 419 | 419 | 419 | 419 | 419 | 419 | 419 | 419 | 419 |

- `2026.11.2` 与 `2026.11.3` 共用同一 bundle；`2026.11.12` 复用 `2026.11.10` 的 patch 字节；
  `2026.12.4` 的 monitor 与 channel bundle 与 `2026.12.3` 逐字节相同，因此在自己的版本目录里
  复用同一份 patch 字节；`2026.12.5` 换了上游 bundle（chunk 重命名 + 12.4 评论线程
  `senderReplyText` 修复），带一份自己的重新锚定补丁；
  `2026.12.7` 把 `reply-delivery-result` 合并进 `chat-*.mjs` 并新增发送/读取授权捕获，仍无需改锚点；
  `2026.12.6` 重构了回复调度器
  （`delivery` 对象外提、新增两个 reply option），有 9 个锚点手工调整；`2026.11.8` 未收录。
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

### v5.5 —— 重新锚定到 2026.12.5

`@openclaw/feishu@2026.12.5` 是同一套改动落在挪过位置的 bundle 上：上游重命名了带哈希的 chunk，把 `parentPeer` 三元表达式改成 `peerId` 变量，给 ingress 上下文加了 `parentId`，评论线程开始传 `senderReplyText`（12.4 的评论 bug 修复）。这些行都不在补丁锚点里，41 个 monitor hunk 全部唯一命中，7 个 channel hunk 与 12.4 逐字节相同。卡片、通知、工具面板与投递路径都没有变化。

### v5.7 —— 重新锚定到 2026.12.6

`@openclaw/feishu@2026.12.6` 重构了回复调度器：`delivery` 对象从返回值里提出来变成 `const delivery = { … }`（少一层缩进），流式启动退避表移进 channel chunk，`replyOptions` 在 `onModelSelected` 之前新增 `onPreparedAgentRunStart` / `onAgentRunTerminalOutcome`，调度参数新增 `sourceTarget`。41 个锚点里有 9 个需要一次性调整（移动的代码块、少一层缩进、两个新钩子），其余 32 个逐字节命中。改动集与 v5.5 完全一致：新增 1622 行、删除 82 行，无差异行。

### v5.8 —— 重新锚定到 2026.12.7

`@openclaw/feishu@2026.12.7` 把 `reply-delivery-result-*.mjs` 合并进 `chat-*.mjs`，重命名其余 chunk（`channel-C3mooexS`、`monitor-Dbx-niQv`），并新增发送/读取授权捕获（`captureFeishuSendAuthority`、`captureChannelReadAuthority`、`resolveDirectPeerId`）。monitor 只变 9 行 import 头、channel 变 64 行，全在锚点之外：41 个 monitor 与 7 个 channel hunk 零手工调整全部命中，改动集与 v5.7 逐字节相同（monitor 1622 + 82 行，channel 26 行）。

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

## 验证

```sh
sha256sum -c SHA256SUMS
cd tests && node run-all.mjs ../patches/2026.12.7/patched.mjs
python3 tools/check_docs.py
python3 tools/verify_patch.py --all=patches
```

预期：2026.12.7 / 2026.12.3 / 2026.12.1 / 2026.11.13 的 bundle 上
`9/9 suites passed, 0 failed`；`2026.11.10` / `2026.11.12` 跑 `6/9`
（缺少 channel bundle / pre-v5.3 monitor bundle，三个套件跳过）；更老的 build 跑 `5/9`。
`tools/check_docs.py` 静态统计 419 条断言，并复核文档里的每个哈希、hunk 数与
安装器生成块。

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
| `4` | channel bundle 阶段失败（线上 channel 文件保持不动） |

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
tests/                         9 个套件，419 条静态断言 + 运行时探针
tools/finalize.py              重新生成补丁、清单、安装器块与校验和
tools/verify_patch.py          正向/反向逐字节校验
tools/adapt_patch.py           在新 build 上重新推导补丁的锚点适配器
tools/check_docs.py            文档 / 安装器 / 校验和 / 历史一致性闸门
tools/selftest_install.sh      完整安装矩阵
```

内部发布树还会保留评审过的 `original.mjs` / `patched.mjs` 成对文件，用于重新生成补丁并做
逐字节校验；公开仓库不发布它们。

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
