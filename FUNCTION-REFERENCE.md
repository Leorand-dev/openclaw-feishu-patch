# OpenClaw 飞书补丁 · 功能备查（v5.26）

> 面向运维/排障的速查文档。权威数据以 `patches/MANIFEST.json`、`patches/SHA256SUMS`、`SHA256SUMS` 为准；本文记录**当前行为**与**常用操作**。
> v5.26 新增 `2026.12.27`。其 monitor 和 channel 与 12.24 逐字节相同，保留 v5.25 的以下行为：迟到的写入失败时，尝试重新关闭卡片并保留最新序号。通知限流后不再整元素重发；进度写入超时会取消请求，并发更新保留最新状态。CardKit 计数包含令牌刷新后的重发。通知按回合隔离，无法确认归属时正常单独发送；仅对当前可见的四条通知去重。
> v5.20 客户端视觉验收已于 2026-12-24 确认通过；v5.21 / v5.22 / v5.23 / v5.24 / v5.25 / v5.26 尚未记录新的视觉验收。
> 支持 **29 个 build**，当前为 **2026.12.27**。最终补丁哈希与 hunk 数以发布清单为准。
> 发布流程见 `RELEASING.md`。
>
> Current patch version: **v5.26** (target build 2026.12.27).

---

## 1. 这套补丁做什么

把飞书机器人**每一轮回复收敛成一张流式卡片**：答案、工具过程、状态行、出站通知全部在同一张卡里，
不再出现「回忆气泡」「重复气泡」「工具结果另发一条」。

- 卡片元素顺序（schema 2.0，`streaming_mode: true`）：

| 顺序 | element_id | 类型 | 内容 |
|---|---|---|---|
| 1 | `content` | markdown | 答案正文（流式增量） |
| 2 | `progress` | markdown | 状态行（工具数 / 用时 / 完成 / 保持） |
| 3 | `notice` | markdown | 折叠的出站通知（v5.3 起） |
| 4 | `divider` | hr | 分隔线 |
| 5 | `detailspanel` | collapsible_panel | 标题 `🧾 过程记录`，默认折叠，内含 `detailspanel_body` |
| 6 | `note` | markdown（灰） | 仅在有 note 时创建 |

---

## 2. 支持版本与产物

- 支持 **29 个 build**：`2026.11.1 / 11.2 / 11.3 / 11.5 / 11.6 / 11.7 / 11.9 / 11.10 / 11.12 / 11.13 / 12.1 / 12.3 / 12.4 / 12.5 / 12.6 / 12.7 / 12.10 / 12.12 / 12.13 / 12.15 / 12.16 / 12.17 / 12.18 / 12.19 / 12.20 / 12.21 / 12.22 / 12.24 / 12.27`（当前 `2026.12.27`）
  - 11.2 / 11.3 共用同一 bundle；11.12 复用 11.10 的 patch 字节
  - 12.4 的 monitor 与 channel bundle 与 12.3 逐字节相同，复用 12.3 的 patch 字节
  - 12.5 / 12.6 / 12.7 / 12.10 / 12.12 / 12.13 各自换了上游 bundle，重新锚定后仍是 41 + 7 hunks；
    12.15 是运行时重构（流式关闭/收尾投递、媒体回复、进度回调；去注释、重命名 chunk/import），
    41 个旧 monitor hunk 中 28 个原样锚定、13 个手工合入重构代码，干净 diff 为 42 + 7 hunks；
    12.16 只有 chunk 重命名与 message action 发送器的顺序调整，全部落在 hunk 之外，
    改动集原样重新锚定，补丁字节与 12.15 相同（42 + 7 hunks）；
    12.17 是纯构建重打包（monitor 三处 chunk import 重命名；channel 同一处 chat-*.mjs import 加两处动态 import），
    运行时逻辑未变，改动集原样重新锚定，补丁字节与 12.16 相同（42 + 7 hunks）；
    12.18 带少量运行时改动（`readProviderJsonResponse` 改经本地 `provider_http_exports` chunk 调用；`senderOpenId`
    改从事件取值；命令探测体加 `isFeishuSenderAuthoredContent` 门控、新增 `CommandInterpretationSuppressed`；
    非发送者自产内容用基础顺序键），42 个 monitor hunk 中 41 个原样锚定、hunk 2 在调用行合并；channel 仅改 import，
    仍是 7 hunks（字节不变），monitor 补丁字节因该上下文行而更新；
    12.19 重命名 monitor 的 channel/monitor import 并加强 WebSocket 入口清理、重连 terminator 与持久化失败处理，channel 仅重命名两处动态 import；
    全部上游修改在 hunk 之外，43 个 monitor 与 8 个 channel hunk 体保持逐字节一致，两个 `.patch` 文件与 12.18 同字节；12.19 patched bundle 因包含上游新代码而更新；
    12.20 为纯构建重打包：monitor 重命名 channel-*/monitor-* import，channel 重命名两处动态 import，运行时逻辑未变；
    全部上游修改在 hunk 之外，43 个 monitor 与 8 个 channel hunk 体与 12.19 逐字节一致，两个 `.patch` 文件与 12.19 同字节；12.20 patched bundle 因 import 重命名而更新；
    12.21 重命名两个 bundle 的 chunk import 并带两处 monitor 运行时改动：有音频转录时入站消息 `rawBody` 为空串（否则 `ctx.content`），bitable 评论会话的 peer id 改用 `commentTarget`；channel 只改 import；
    全部上游修改在 hunk 之外，43 个 monitor 与 8 个 channel hunk 体与 12.20 逐字节一致，两个 `.patch` 文件与 12.20 同字节；12.21 patched bundle 因包含上游新代码而更新；
    12.22 是运行时改动：channel 将文本、媒体与动作回复迁移到基于上下文的回复锚点接口（含主题锚点、发送上下文和 payload 回执），并新增媒体回退的直接发送调用；monitor 推导并传递 `topicThreadId`；
    monitor 的 43 个 hunk 全部重新锚定，channel 改动集手工 rebase 后为 9 个 hunk；现有通知折叠、卡片模式与媒体回退行为保留；
    12.24 是运行时改动：client 增加按账号的租户令牌缓存、重放权限校验（`captureTenantReplayAuthority`）以及 CardKit 与消息删除在 99991663 时的一次性刷新重试（`createManagedMessageAttempt`）；monitor 的卡片令牌改由 `createCardTokens` / `getCardTokens` / `fetchToken` 按凭据所有者管理，`requestCardKit` 重写为单一重放校验请求路径；channel 与其他 chunk 仅重命名 import；
    43 个旧 monitor hunk 中 37 个原样重新锚定，令牌/CardKit 请求层相关的 6 个 hunk 手工合入，v5.24 monitor 补丁为 45 hunks；channel 补丁字节不变（9 hunks）；
    12.10 有一处上游改动落在第 16 个 hunk 的锚点内，改动集按“精确计数”手工 rebase（见 README 的 v5.10 一节）；
    12.12 的上游改动都在锚点之外，按“精确计数”把 13 处 monitor + 4 处 channel 改动搬到 12.10 patched bundle；
    12.13 只是重新打包：import 头重排、chunk 文件名重命名、6 处动态 import 更新，运行时逻辑未变，
    在 12.12 patched bundle 上替换 import 头与动态 import 行即可（monitor 补丁字节不变，channel 仅行号整体 +1）
  - **11.8 未收录**
- 安装器按目标文件 **SHA-256** 选行，**不看版本号字符串**；未知哈希直接拒绝（不会“尽力打补丁”）。
  同一个 bundle 被别的版本号包装时，仍然按哈希命中正确的行（版本字符串不参与选行）。
  v5.26 对两个版本共用文件的 `--check` 均显示 `2026.12.27`，以插件包元数据区分版本，安装仍以目标哈希为准。
- 内部发布树的原始 bundle 目录 `patches/<ver>/`（镜像版本 11.3 / 11.12 / 12.4 / 12.27 不重复存 bundle）：
  - monitor：`original.mjs`（纯净）、`patched.mjs`（打完后）、`feishu-tool-aggregation.patch`
  - channel（11.13 / 12.1 / 12.3 / 12.5 / 12.6 / 12.7 / 12.10 / 12.12 / 12.13 / 12.15 / 12.16 / 12.17 / 12.18 / 12.19 / 12.20 / 12.21 / 12.22 / 12.24；12.4 镜像自 12.3，12.27 镜像自 12.24）：`channel.original.mjs`、
    `channel.patched.mjs`、`channel.patch`
- 全部 29 个 build 的哈希（v5.26，`2026.12.27` 为当前 build；完整哈希见 `patches/MANIFEST.json`、`SHA256SUMS`）：

| 版本 | monitor pristine → patched | monitor patch | channel pristine → patched | channel patch |
|---|---|---|---|---|
| `2026.11.1` | `6dbfa74b` → `258a4c48` | `96e8d560`（32 hunks） | — → — | — |
| `2026.11.2` | `44f6d50f` → `3f881e87` | `7c7bd2e9`（32 hunks） | — → — | — |
| `2026.11.3` | `44f6d50f` → `3f881e87` | `7c7bd2e9`（32 hunks） | — → — | — |
| `2026.11.5` | `8d5cfbd6` → `cb9c1eed` | `f8854896`（31 hunks） | — → — | — |
| `2026.11.6` | `36a2c58e` → `8e7f5f5f` | `6cfb4e64`（31 hunks） | — → — | — |
| `2026.11.7` | `1bee687d` → `c5175b2c` | `60176a55`（32 hunks） | — → — | — |
| `2026.11.9` | `359a1e8e` → `07b165dd` | `7dc969f4`（32 hunks） | — → — | — |
| `2026.11.10` | `b2920958` → `4b2a5a25` | `51a0fc65`（40 hunks） | — → — | — |
| `2026.11.12` | `b2920958` → `4b2a5a25` | `51a0fc65`（40 hunks） | — → — | — |
| `2026.11.13` | `fc492c8c` → `26510bf2` | `6c5caadb`（44 hunks） | `cb2e5061` → `18c94a78` | `6123935d`（8 hunks） |
| `2026.12.1` | `edf7751f` → `20dac249` | `8661adf4`（44 hunks） | `553a51b9` → `8faceb48` | `6123935d`（8 hunks） |
| `2026.12.3` | `40bb788e` → `da2fdfdb` | `9ae1ec2e`（44 hunks） | `c5abbbb1` → `bd1f3981` | `6123935d`（8 hunks） |
| `2026.12.4` | `40bb788e` → `da2fdfdb` | `9ae1ec2e`（44 hunks） | `c5abbbb1` → `bd1f3981` | `6123935d`（8 hunks） |
| `2026.12.5` | `f7b7a4e0` → `b04bb897` | `9562d4bd`（44 hunks） | `45eee7f0` → `dfdc698e` | `6123935d`（8 hunks） |
| `2026.12.6` | `ef377fc2` → `ab38b9a7` | `8c9bafb5`（44 hunks） | `5888794d` → `06f02d68` | `24da58f6`（8 hunks） |
| `2026.12.7` | `cf423ac5` → `2e2aa146` | `3b5e8650`（44 hunks） | `25322483` → `accf2b92` | `0d168da0`（8 hunks） |
| `2026.12.10` | `ce27ba40` → `12447487` | `76d1c697`（44 hunks） | `77c009eb` → `357f18c8` | `0d168da0`（8 hunks） |
| `2026.12.12` | `88472966` → `4af8bad3` | `bc531dd7`（44 hunks） | `becb9066` → `65e86e05` | `0d168da0`（8 hunks） |
| `2026.12.13` | `f4f93356` → `bd7e668f` | `bc531dd7`（44 hunks） | `4071b200` → `a9ccf8c8` | `a622550e`（8 hunks） |
| `2026.12.15` | `b083e4b2` → `4829fe77` | `2bc3e5d5`（43 hunks） | `71f1bc79` → `420a0499` | `cc6fb601`（8 hunks） |
| `2026.12.16` | `2a90c5e4` → `482f3468` | `2bc3e5d5`（43 hunks） | `46932f3c` → `9d628e46` | `cc6fb601`（8 hunks） |
| `2026.12.17` | `8fd7ba07` → `bf3e9ce2` | `2bc3e5d5`（43 hunks） | `0d98a6af` → `bfb45342` | `cc6fb601`（8 hunks） |
| `2026.12.18` | `4f88e6c6` → `0e288c2b` | `12200450`（43 hunks） | `33ad233a` → `511585bb` | `cc6fb601`（8 hunks） |
| `2026.12.19` | `df8cd26d` → `7447d295` | `12200450`（43 hunks） | `377c2a84` → `0966b433` | `cc6fb601`（8 hunks） |
| `2026.12.20` | `b5b9dfb4` → `ab722d91` | `12200450`（43 hunks） | `68cd8ac9` → `090092a5` | `cc6fb601`（8 hunks） |
| `2026.12.21` | `27c502e2` → `593478a4` | `12200450`（43 hunks） | `e83de3c9` → `3e354e39` | `cc6fb601`（8 hunks） |
| `2026.12.22` | `eb0869b7` → `c674a5ad` | `071e33f3`（43 hunks） | `b0a38b9a` → `78cc9afb` | `ca8d5fd2`（9 hunks） |
| `2026.12.24` | `6280379b` → `f8132193` | `60c3d7cb`（48 hunks） | `7821e749` → `49d63314` | `ca8d5fd2`（9 hunks） |
| `2026.12.27` | `6280379b` → `f8132193` | `60c3d7cb`（48 hunks） | `7821e749` → `49d63314` | `ca8d5fd2`（9 hunks） |

## 3. 一个回合的生命周期

1. **开卡** `start()`：创建卡片（`streaming_mode: true`，`summary: [Generating...]`）。
2. **流式写答案**：节流 `STREAMING_UPDATE_THROTTLE_MS = 250`，显著增量阈值 `18` 字符；
   增量写 `content`（`PUT /{card}/elements/content/content`）。
3. **工具阶段**：工具事件 → 面板行 + 状态行；`TOOL_HEARTBEAT_MS = 10s` 刷新状态行；
   单行最短展示 `TOOL_ROW_DURATION_MIN_MS = 500`。
4. **空闲保持**：工具还在跑但暂无输出时延后关闭 `CARD_IDLE_HOLD_MS = 8s`，最多续 `2` 次。
5. **关闭** `closeWithResult()`：写最终状态行 / 面板 / note，再 `PATCH /{card}/settings` 置
   `streaming_mode: false` + summary；状态行重试最多 `3` 次（退避 400ms × 3^(n-1)）。
6. **续写已关闭的卡** `continueClosed()`（v5.3 起）：重开 → 写 → 再关；**v5.4 起**：
   - 新文本若不是已交付文本的续写 → 以 `📎 补充` 追加，**绝不覆盖已读答案**
   - 同时会重渲染最终面板 / note
   - 合并后超过 `CARD_ANSWER_MAX_BYTES` → 放弃续写，回退新卡
7. **分页**（v5.0 起）：答案超过单卡预算时关掉当前页、续开新卡；**v5.4 起最多 3 页**。
8. **过期 / 丢弃**：`markStreamingExpired()` / `discardExpired()` 后不再发任何请求；
   删不掉的过期卡会被**关闭**而不是留着 streaming。

v5.19 将分页转移与回合最终关闭串行协调。最终关闭在捕获 session 和重置状态前，
先协调正在执行的分页。分页等待旧页关闭后重新检查关闭状态，避免产生无法收尾的新卡。

v5.20 在 12.19 上保留上述行为；上游 WebSocket 入口清理与重连 terminator 更新均落在补丁锚点之外，未被改写。

v5.21 在 12.20 上保留上述行为；12.20 只重命名 chunk import，未改写任何运行时路径。

v5.22 在 12.21 上保留上述行为；上游的音频 rawBody 与 bitable 评论会话 id 改动落在补丁锚点之外，未被改写。

v5.23 在 12.22 上保留上述行为；上游出站/动作回复重构已手工适配，通知折叠边界与媒体回退的 never lane 保持。

v5.24 在 12.24 上保留上述行为；上游把令牌获取、重放权限校验与一次性刷新重试收拢到新的 CardKit 请求层，补丁的重试分类、关闭窗口重开与过期保护已手工合入该层，通知折叠边界不变。

v5.25 在 12.24 上修复卡片重开后的异常清理与序号回退，隔离并发回合的通知。v5.26 在 12.27 上直接复用上述修复。

---

## 4. 出站通知总线（v5.3 / v5.4）

- 全局总线：`globalThis.__feishuNoticeBusV2`（`version: 2`），入口
  `gate({ to, text, accountId, lane })`。
- **lane 决定是否折叠进卡片**：

| lane | 谁在用 | 行为 |
|---|---|---|
| `never` | 答案、caption、TTS、评论目标 | **永不折叠**，照常单独发送 |
| `progress` | block payload | 折叠进 `#notice`（`⏳` 图标） |
| `notice` | agent 主动 send、回复文本（由 `resolveFeishuNoticeLane(ctx)` 决定） | 折叠进 `#notice`（`💬` 图标） |

- 显式回复锚点（`replyToMessageId` / `replyInThread`）时**跳过 gate**，不折叠。
- 折叠规则：
  - 单条上限 `FEISHU_NOTICE_MAX_CHARS = 800`，HTML 转义 + 脱敏
  - 元素只保留最新 `FEISHU_NOTICE_MAX_LINES = 4` 行；缓冲区 `FEISHU_NOTICE_MAX_BUFFER = 32`
  - 超出部分显示 `… 其余 N 条通知已折叠`
  - **v5.4**：每行带 `HH:MM` 时间戳 + lane 图标；**同文同 lane 不重复堆叠**
  - `noticeCount` 计入完成行：`折叠 N 条通知`
- 写失败的 notice 会**回滚缓冲区**（不把用户没收到的行留给下一张卡）。
- 卡片仍在流式时**永不老化**；`FEISHU_NOTICE_MAX_AGE_MS = 15min`。
- 关闭后的卡片收到通知 → 重开写 `#notice` → 再关（v5.4 起关闭带重试）。
- v5.19 中显式 `noticeLane=never` 优先于 `block` hook，TTS 补充文字与
  `separateMediaAndText` 的独立文字部分都显式使用 `never`。
- 通知写入完成后，只在总线仍注册原 entry 时更新时间。旧回合的异步写入不会覆盖新回合的路由。

---

## 5. 工具面板

- 行内容：图标 + 工具名 + 详情（截断：总 80 / 路径 40 / 命令 60 / 进度 32 字符）。
- 面板最多保留最新 `TOOL_PANEL_MAX_ROWS = 16` 行，其余折叠为 `… 其余 N 次调用已折叠`。
- 无法识别的工具摘要（如 `` `ls -la` ``）→ 变成一行工具行，而不是单独发气泡。
- 写入合并：同一元素同时只允许 1 个在途 + 1 个排队请求（突发工具事件不会一事件一 PUT）。
- 面板写失败：记 error 级日志（v5.3），不重试（保留 10 req/s 预算给正文）。

---

## 6. 答案预算与分页

v5.9 起预算按**序列化后的 JSON 字节**（`cardContentJsonBytes`）计算，而不是纯文本长度，
并给状态行 / 通知 / 分隔线 / 面板 / note 预留固定空间：

| 常量 | 值 | 说明 |
|---|---|---|
| `CARD_ANSWER_MAX_BYTES` | 24 KB（JSON） | 单卡答案上限；不可分页时回退普通消息 |
| `ANSWER_PAGE_MAX_BYTES` | 20 KB（JSON） | 每页预算 |
| `ANSWER_PAGE_MAX_COUNT` | 3 | 最多页数（约 60 KB） |
| `CARD_OTHER_ELEMENTS_RESERVE_BYTES` | 4 KB | 其他元素的预留 |
| 页脚 | `📄 第 N 页 · 已续下一页` | 完成行带 `共 N 页` |

- 分页只在 `streamingEnabled && renderMode !== "raw"` 且总预算 ≤ 页数 × 页预算时启用。
- v5.9：分页写失败**不推进** offset，避免把没写出去的正文永久跳过；只装得下纯文本的答案会被拒绝，
  而不是写超限。

---

## 7. 可靠性 / 限流 / 兜底

| 机制 | 行为 |
|---|---|
| 每卡 10 req/s | 面板 / 通知类写入**只尝试一次**（正文才有重试预算） |
| `withWriteDeadline` | 元素写入 15 s 软超时，挂死请求不卡住共享队列 |
| `#notice` 兜底 | 仅 `#notice` 允许整元素 `replace`（元素不存在时创建） |
| 卡片入口串行 | **v5.9**：`appendNotice` / `continueClosed` / `closeWithResult` / `deleteElementForced` 走同一条 `enqueueSessionOp` 链；`closeWithResult` 每次 await 后复查 `this.state` |
| 正文熔断 | 内容更新失败 3 次 / replace 失败 2 次 → 冷却 15 s；冷却后**探测一次**再决定 |
| 写入重试 | `CARD_WRITE_RETRY_MAX_ATTEMPTS = 3`，退避 `400ms × 3^(n-1)` + 抖动 |
| 限流 / 熔断码 | **v5.9**：`429`、`99991400`、`99991403` 与 HTTP 429 **永不重试**（所有 build，11.1–11.9 以前会重试） |
| 流式窗口关闭 | `code=200850/300309` → 重开卡片（`streaming_mode` false→true）后重试一次；重开失败即终端过期 |
| 重开后的关闭 | `recloseAfterReopen()` 走 3 次重试；**v5.9**：关不掉的卡按“未投递”上抛，调用方回退单发/新卡 |
| 回合清理 | **v5.9**：`onCleanup` 释放工具心跳与 block-idle 宽限定时器；局部更新链带 `.catch` |
| 开卡失败退避 | `STREAMING_START_FAILURE_BACKOFF_MS = 60s` |

---

## 8. 脱敏

- 秘密词：`password|passwd|pwd|pass|secret|token|api_key|access_key|access_id|secret_key|client_secret|refresh_token|private_key|auth_token|signature|cookie|credential|key|auth|密码|口令|令牌|密钥`
- 规则覆盖：`-u/--user user:pass`、紧贴短参（`-pSECRET`）、分离短参、`user:pass@host`、
  URL query 里的 key、口语化（`the password is …`、`认证 token 是 …`）。
- 面板行、通知行、工具详情都会过脱敏。

---

## 9. 安装器 `install.sh`

```sh
./install.sh --check    "$TARGET"   # 只看状态，不改文件
./install.sh --dry-run  "$TARGET"   # 试打补丁，不落盘
./install.sh            "$TARGET"   # 打补丁（monitor + channel）
./install.sh --rollback "$TARGET"   # 还原最近一份纯净备份（monitor + channel）
./install.sh --restart  "$TARGET"   # 打补丁后重启网关并做健康探测
./install.sh --version              # 打印补丁版本与支持的 build
./install.sh --help                 # 用法 + 退出码表
```

- `TARGET` 是 `.../node_modules/@openclaw/feishu/dist/.setup/monitor.account-*.mjs`；
  `~/.openclaw/extensions/<plugin>/` 这种布局同样支持。
- 备份使用 `.monitor.backup-<UTC时间>-<pid>.mjs`、`.channel.backup-*.mjs`。
  monitor 与 channel 分别保护每种不同 pristine 哈希的最新一份，重复副本正常参与
  `KEEP_BACKUPS=3` 轮转，避免多次安装与回滚不断积累同哈希副本。
- 锁：`.monitor-install.lock`；并发安装直接拒绝（退出码 `3`）。陈旧锁在 pid 消失**且**锁龄 ≥
  `LOCK_STALE_SECONDS=900` 时通过原子 rename 回收；安装器只删自己创建的锁。`--rollback` 同样加锁。
- channel 从 monitor 实际 import 解析并预检文件、哈希与补丁。无法确定时保持双目标不动，
  安装退 `4`，回滚退 `6`。
- 安装和回滚先暂存并校验双文件结果，再分别替换。第二次替换失败时补偿恢复第一次修改。
  两文件没有整体原子性，补偿也可能失败，必须核对错误报告的剩余状态与保留恢复材料后再重启。
- 恢复报告包含 `recovery=restored` 或 `recovery=incomplete`、实际/预期目标哈希与备份路径/哈希。
  补偿失败保留原错误退出码。强制终止或断电无法执行补偿。
- 输出 EPIPE 安全（`out`/`err` + `trap '' PIPE`），管道接 `grep -q` 不会中断安装。
- `--` 之后的内容一律按目标路径处理（目标路径以 `-` 开头也安全）；多余参数退 `1`。
- **退出码**（由 `tools/check_docs.py` 强制与文档表一致）：

| 退出码 | 含义 |
|---|---|
| `0` | 成功（含 `--check` / `--dry-run` / `--rollback`） |
| `1` | 用法错误、未知目标、多余参数 |
| `2` | 补丁不适用或哈希不符 |
| `3` | 安装锁被占用 |
| `4` | channel 选择、校验或替换失败。预检失败不改目标，替换失败会尝试补偿，须核对实际结果 |
| `5` | `--restart` 重启或健康探测失败 |
| `6` | 回滚或就地升级失败，包括无可用纯净备份、替换失败或补偿失败 |

- `--restart` 在 Linux 使用 `systemctl --user restart $GATEWAY_UNIT`，macOS 使用
  `launchctl kickstart -k gui/<uid>/$LAUNCHD_LABEL`，随后进行 `$HEALTH_URL` 探测。
  服务命令不可用、重启失败或探测失败均返回 `5`。
  可覆盖的环境变量：`HEALTH_URL`（默认 `http://127.0.0.1:18789/health`）、`GATEWAY_UNIT`、
  `LAUNCHD_LABEL`、`KEEP_BACKUPS`、`LOCK_STALE_SECONDS`。
- 升级：OpenClaw / 插件升级会**重装 `dist/` 并删掉备份**，必须重新安装补丁；
  历史 build 的就地升级靠 `patches/HISTORY.json` 的 `KNOWN_PATCHED`（从纯净备份 rebase）。

---

## 10. 校验与测试

```sh
python tools/verify_patch.py --all=patches    # 正向/反向逐版本字节级校验
python tools/check_docs.py                    # 文档/清单/sums/退出码一致性
python tools/pin_release.py --check           # 树外信任锚 RELEASE-PINS.json
bash   tools/selftest_install.sh              # 安装矩阵（51 个用例，内部发布树）
node   tests/run-all.mjs "$PWD/patches/<ver>/patched.mjs"
sha256sum -c SHA256SUMS && (cd patches && sha256sum -c SHA256SUMS)
```

- **套件清单唯一来源：`tests/suites.json`**（`run-all.mjs`、`check_docs.py`、文档都读它）

| 套件 | 断言 |
|---|---|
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
| **合计（静态）** | **514** |

- v5.26 共 12 个套件，当前 build 通过 `12/12`，执行 517 条断言。
  2026.11.9 及以前执行 191 条，通过 6 个套件并跳过 6 个。
  2026.11.10 和 2026.11.12 执行 319 条，通过 8 个套件并跳过 4 个。11.13 至 12.22 通过 11 个，跳过新增的传输测试。跳过不算通过。
- `tools/selftest_install.sh` 需要公开仓库不携带的纯净 bundle 对，共 51 个用例。
  覆盖 29 个 build 的安装/幂等/回滚，以及 import 选择、双文件替换失败、
  补偿失败、重复备份轮转等回归。服务管理与健康探测均使用桩，覆盖 Darwin 分支，禁止调用真实服务。
- `test-v519-runtime.mjs` 提取生产函数并用可延迟 session 与内存传输桩验证分页交错、entry 身份、
  `never` 优先及媒体文字路径，不发送真实飞书消息。
- 契约套件用**严格 fake**：拒绝更新不存在的元素、拒绝卡片关闭后写入、强制每卡 10 req/s。

---

## 11. 部署状态与验收边界

补丁按目标文件 SHA-256 装配，所以部署状态用「build → 哈希 → 服务状态」描述即可，不需要主机信息；
逐台明细只记在内部部署记录里（工作区约定文档，不随仓库发布）。

| 项目 | 值 |
|---|---|
| 目标 build | `@openclaw/feishu@2026.12.27` |
| monitor pristine → patched | `6280379b…` → `f8132193…` |
| channel pristine → patched | `7821e749…` → `49d63314…` |
| v5.26 发布门禁 | 29 个 build，当前 12/12 套件，51 项安装自测 |
| v5.26 部署与服务 | 已部署并通过独立的服务健康和连接检查，客户端视觉验收另计 |
| 真实飞书回合与视觉验收 | v5.26 尚未记录；v5.20 客户端视觉验收已通过（2026-12-24 确认） |
| 回滚材料 | 以公开 pristine 哈希校验；主机上的备份明细只保留在内部记录 |

- 发布门禁、服务健康与连接就绪分别记录。v5.26 尚未记录新的视觉验收（v5.20 已于 2026-12-24 确认通过）；
  后续发布或客户端布局变化仍须重新确认单卡、分页、预热、灰色进度、可展开过程记录、最终完成与无残留 loading，不得从自动化检查推断已经完成。
- **部署目标必须是“活的” generation 目录**：同一个插件可能同时存在
  `openclaw-feishu-<hash>`（普通副本）与
  `openclaw-feishu-<hash>__openclaw-generation__g-<hash>`（真正加载的副本），
  只有 `openclaw plugins list --json` 解析出来的那份生效；找不到 CLI 时
  改用网关 state DB 里记录的 generation 目录（`strings openclaw.sqlite | grep generation` 出现次数最多的那个）。
- GitHub：`Leorand-dev/openclaw-feishu-patch` 的 `main` 与 `v<patch_version>` tag 一一对应；
  公开仓库**不含 bundle**（只有 docs / install.sh / patches(json+patch) / tests / tools / workflow）。

---

## 12. 已知边界

- 契约套件的 fake 比真实 API 更严：真实 CardKit 是否允许用整元素 PUT 创建缺失元素，本仓库无法证实；
  套件只保证正常路径不会触发该分支。
- 15 s 写入超时在沙箱里以缩小的时间常量验证行为（另有断言确认 bundle 里是 `15e3`）。
- `--restart` 的 Linux/macOS 分支在 Windows/MSYS 上无法实跑（部署仍走原有重启路径）。
- v5.26 自测通过命令桩覆盖 Linux/Darwin 分支，仅验证分支和错误处理，未证明真实服务管理或飞书投递。
- `HISTORY.json` 的 `deployed` 标记：v5.23 的 12.22 monitor 与 channel 产物保持已部署；
  v5.24 的 12.24 产物保留原有标记；v5.25 新 monitor 和复用的 channel 均已标为 `deployed: true`；历史条目保持不变。
  v5.26 复用这两个哈希，历史标记不能代替新版本的部署验证。
- **插件 lifecycle reload 会重写 monitor 产物**：2026.12.3 网关在插件元数据变化时会
  重新生成 `.setup/monitor.account-*.mjs`（并留下 `.monitor.backup-<时间戳>.mjs`），
  那一刻补丁会丢（产物会变成另一份 build）。
  真出现时：`cp` 回那份 `.monitor.backup-*`（哈希等于 pristine）再重打；普通重启不会触发。
- 11.8 未收录；OpenClaw 升级后必须重新安装补丁。

---

## 13. 快速排障

| 现象 | 先看 |
|---|---|
| 补丁是否生效 | `./install.sh --check "$TARGET"` → `status=patched`；或对目标文件 `sha256sum` 比对 MANIFEST |
| 卡片没更新 / 卡住 | 网关日志 `feishu[...]: Started streaming / Closed streaming`；看是否有 `Element ... exceeded 15000ms` |
| 通知没出现在卡里 | lane 是否为 `never`（答案/字幕/TTS/评论）；是否有显式回复锚点（会跳过 gate） |
| 出现重复气泡 | 目标版本是否在支持列表；`renderMode` 是否为 `raw` |
| 补丁打不上 | 目标哈希不在 MANIFEST/UPGRADES/HISTORY → 只能从纯净备份重打（`--rollback` 后重装） |
| 安装中途退出 | 检查 `.monitor-install.lock` 是否残留；`--check` 可安全重跑 |
