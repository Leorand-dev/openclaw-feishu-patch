# OpenClaw 飞书补丁 · 功能备查（v5.18）

> 面向运维/排障的速查文档。权威数据以 `patches/MANIFEST.json`、`patches/SHA256SUMS`、`SHA256SUMS` 为准；本文记录**当前行为**与**常用操作**。
> 最近更新：v5.18 适配 **2026.12.18**（少量运行时改动 + chunk 重命名：`readProviderJsonResponse` 改经本地
> `provider_http_exports` 调用；`senderOpenId` 改从事件取值、命令探测体加 `isFeishuSenderAuthoredContent` 门控）。
> 支持 **23 个 build**、当前 2026.12.18；monitor 补丁 42 hunks、channel 补丁 7 hunks（channel 补丁字节与 v5.17 相同）。
> 发布流程见 `RELEASING.md`。
>
> Current patch version: **v5.18** (target build 2026.12.18).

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

- 支持 **23 个 build**：`2026.11.1 / 11.2 / 11.3 / 11.5 / 11.6 / 11.7 / 11.9 / 11.10 / 11.12 / 11.13 / 12.1 / 12.3 / 12.4 / 12.5 / 12.6 / 12.7 / 12.10 / 12.12 / 12.13 / 12.15 / 12.16 / 12.17 / 12.18`（当前 `2026.12.18`）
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
    12.10 有一处上游改动落在第 16 个 hunk 的锚点内，改动集按“精确计数”手工 rebase（见 README 的 v5.10 一节）；
    12.12 的上游改动都在锚点之外，按“精确计数”把 13 处 monitor + 4 处 channel 改动搬到 12.10 patched bundle；
    12.13 只是重新打包：import 头重排、chunk 文件名重命名、6 处动态 import 更新，运行时逻辑未变，
    在 12.12 patched bundle 上替换 import 头与动态 import 行即可（monitor 补丁字节不变，channel 仅行号整体 +1）
  - **11.8 未收录**
- 安装器按目标文件 **SHA-256** 选行，**不看版本号字符串**；未知哈希直接拒绝（不会“尽力打补丁”）。
  同一个 bundle 被别的版本号包装时，仍然按哈希命中正确的行（版本字符串不参与选行）。
- 内部发布树的原始 bundle 目录 `patches/<ver>/`（镜像版本 11.3 / 11.12 / 12.4 不重复存 bundle）：
  - monitor：`original.mjs`（纯净）、`patched.mjs`（打完后）、`feishu-tool-aggregation.patch`
  - channel（11.13 / 12.1 / 12.3 / 12.5 / 12.6 / 12.7 / 12.10 / 12.12 / 12.13；12.4 镜像自 12.3）：`channel.original.mjs`、
    `channel.patched.mjs`、`channel.patch`
- 全部 23 个 build 的哈希（v5.18，`2026.12.18` 为当前 build；完整哈希见 `patches/MANIFEST.json`、`SHA256SUMS`）：

| 版本 | monitor pristine → patched | monitor patch | channel pristine → patched | channel patch |
|---|---|---|---|---|
| `2026.11.1` | `6dbfa74b` → `258a4c48` | `96e8d560`（32 hunks） | — → — | — |
| `2026.11.2` | `44f6d50f` → `3f881e87` | `7c7bd2e9`（32 hunks） | — → — | — |
| `2026.11.3` | `44f6d50f` → `3f881e87` | `7c7bd2e9`（32 hunks） | — → — | — |
| `2026.11.5` | `8d5cfbd6` → `cb9c1eed` | `f8854896`（31 hunks） | — → — | — |
| `2026.11.6` | `36a2c58e` → `8e7f5f5f` | `6cfb4e64`（31 hunks） | — → — | — |
| `2026.11.7` | `1bee687d` → `c5175b2c` | `60176a55`（32 hunks） | — → — | — |
| `2026.11.9` | `359a1e8e` → `07b165dd` | `7dc969f4`（32 hunks） | — → — | — |
| `2026.11.10` | `b2920958` → `a2bc2cb0` | `6bf7536c`（35 hunks） | — → — | — |
| `2026.11.12` | `b2920958` → `a2bc2cb0` | `6bf7536c`（35 hunks） | — → — | — |
| `2026.11.13` | `fc492c8c` → `c5a2def4` | `5d6fd5ec`（41 hunks） | `cb2e5061` → `cbeb3da8` | `6d5d04ae`（7 hunks） |
| `2026.12.1` | `edf7751f` → `9ff89040` | `0cf4ad2c`（41 hunks） | `553a51b9` → `57b05a0f` | `6d5d04ae`（7 hunks） |
| `2026.12.3` | `40bb788e` → `a25c26d7` | `5cf36f8e`（41 hunks） | `c5abbbb1` → `21850018` | `6d5d04ae`（7 hunks） |
| `2026.12.4` | `40bb788e` → `a25c26d7` | `5cf36f8e`（41 hunks） | `c5abbbb1` → `21850018` | `6d5d04ae`（7 hunks） |
| `2026.12.5` | `f7b7a4e0` → `88b2d714` | `1a7bd212`（41 hunks） | `45eee7f0` → `e19b57cf` | `6d5d04ae`（7 hunks） |
| `2026.12.6` | `ef377fc2` → `d4ecb253` | `73ecf830`（41 hunks） | `5888794d` → `72192aa5` | `ab3eb238`（7 hunks） |
| `2026.12.7` | `cf423ac5` → `145e06b2` | `f54b24d3`（41 hunks） | `25322483` → `e62c578b` | `b41ddb10`（7 hunks） |
| `2026.12.10` | `ce27ba40` → `7a10db87` | `74405443`（41 hunks） | `77c009eb` → `f12c11f6` | `b41ddb10`（7 hunks） |
| `2026.12.12` | `88472966` → `0cd6ee81` | `bd8ddff2`（41 hunks） | `becb9066` → `569822ec` | `b41ddb10`（7 hunks） |
| `2026.12.13` | `f4f93356` → `440dbfa3` | `bd8ddff2`（41 hunks） | `4071b200` → `1ab6e5dc` | `d23e2f43`（7 hunks） |
| `2026.12.15` | `b083e4b2` → `29256a68` | `562d8144`（42 hunks） | `71f1bc79` → `637ba52f` | `d903e9f2`（7 hunks） |
| `2026.12.16` | `2a90c5e4` → `80959ba5` | `562d8144`（42 hunks） | `46932f3c` → `b0b782ba` | `d903e9f2`（7 hunks） |
| `2026.12.17` | `8fd7ba07` → `6d236844` | `562d8144`（42 hunks） | `0d98a6af` → `81f5f8fb` | `d903e9f2`（7 hunks） |
| `2026.12.18` | `4f88e6c6` → `d944d8ff` | `72191717`（42 hunks） | `33ad233a` → `22ba9ba2` | `d903e9f2`（7 hunks） |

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
- 备份：`.monitor.backup-<UTC时间>-<pid>.mjs`、`.channel.backup-*.mjs`（纯净副本，写入前先落备份）。
  备份轮转只保留最新 `KEEP_BACKUPS=3` 份，但**每种不同的 pristine 哈希各留一份**（monitor 与 channel 各自）。
- 锁：`.monitor-install.lock`；并发安装直接拒绝（退出码 `3`）。陈旧锁在 pid 消失**且**锁龄 ≥
  `LOCK_STALE_SECONDS=900` 时通过原子 rename 回收；安装器只删自己创建的锁。`--rollback` 同样加锁。
- channel 先预检（候选文件、哈希、补丁文件）再动 monitor：channel 有问题直接退 `4`，**monitor 一个字节都不改**。
- 输出 EPIPE 安全（`out`/`err` + `trap '' PIPE`），管道接 `grep -q` 不会中断安装。
- `--` 之后的内容一律按目标路径处理（目标路径以 `-` 开头也安全）；多余参数退 `1`。
- **退出码**（由 `tools/check_docs.py` 强制与文档表一致）：

| 退出码 | 含义 |
|---|---|
| `0` | 成功（含 `--check` / `--dry-run` / `--rollback`） |
| `1` | 用法错误、未知目标、多余参数 |
| `2` | 补丁不适用或哈希不符 |
| `3` | 安装锁被占用 |
| `4` | channel 阶段失败：预检失败不改任何文件；若 channel 在预检与写入之间变化，monitor 已打补丁，可用 `--rollback` 还原 |
| `5` | `--restart` 重启或健康探测失败 |
| `6` | 无可用纯净备份，回滚无法进行 |

- `--restart`：Linux `systemctl --user restart $GATEWAY_UNIT` + 8 次 `$HEALTH_URL` 探测；
  健康探测不通过时返回 `5`。macOS 打印 `launchctl kickstart -k gui/<uid>/$LAUNCHD_LABEL` 命令。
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
bash   tools/selftest_install.sh              # 安装矩阵（34 个用例，内部发布树）
node   tests/run-all.mjs ../patches/<ver>/patched.mjs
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
| v5.1 outbound card policy | 24 |
| v5.3 notice lane/bus/continue-closed | 72 |
| v5.4 CardKit contract | 44 |
| v5.9 reliability/failure injection | 24 |
| **合计（静态）** | **445** |

- 执行情况：2026.11.13 及之后（含 12.1 / 12.3 / 12.4 / 12.5 / 12.6 / 12.7 / 12.10 / 12.12 / 12.13 / 12.15 / 12.16 / 12.17 / **12.18**）→ `10/10`，
  执行 **448** 条；11.10 / 11.12 → `7/10`（293 条，三个套件跳过）；
  11.1 – 11.9 → `6/10`（191 条，四个套件跳过）。
- `tools/selftest_install.sh`（内部发布树；需要公开仓库不携带的纯净 bundle 对）跑 34 个用例：23 个 build 的 pristine→patch→幂等→rollback，
  外加仓库路径含空格、glob 目录、`--` 目标、多余参数、channel 预检、锁冲突、目标漂移、
  `--restart` 失败、无纯净备份等负向用例。
- 契约套件用**严格 fake**：拒绝更新不存在的元素、拒绝卡片关闭后写入、强制每卡 10 req/s。

---

## 11. 部署状态（按 build 描述，不含主机标识）

补丁按目标文件 SHA-256 装配，所以部署状态用「build → 哈希 → 服务状态」描述即可，不需要主机信息；
逐台明细只记在内部部署记录里（工作区约定文档，不随仓库发布）。

| 项目 | 值 |
|---|---|
| 目标 build | `@openclaw/feishu@2026.12.18` |
| monitor pristine → patched | `4f88e6c6…` → `d944d8ff…` |
| channel pristine → patched | `33ad233a…` → `22ba9ba2…` |
| 安装后自检 | `status=patched version=2026.12.18`、`10/10` 套件（448 条断言）、`sha256sum -c` 全通过 |
| 服务 | systemd `active` / launchd `state=running`，`NRestarts=0`，health `200`，飞书 WebSocket 已重连 |
| 回滚 | 每个已部署主机保留成对的 `.monitor.backup-*.mjs` / `.channel.backup-*.mjs` |

- 部署时远端都跑了：全量 sums 校验、`tests/run-all.mjs`、mid-turn 保护（`mid_turn=no`）、
  重启后 `NRestarts=0`、WebSocket 已重连。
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
- `HISTORY.json` 的 `deployed` 标记：monitor 记录里已部署过的 build 都标了 `deployed: true`
  （含 12.3）；channel 只有 v5.3/v5.4（12.1、12.3 共用同一份 patch 字节）。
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
