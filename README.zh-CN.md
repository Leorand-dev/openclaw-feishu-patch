<div align="center">

# openclaw-feishu-patch

**每个回合一张流式卡片 —— 面向 OpenClaw 飞书通道插件**

[![verify-patch](https://github.com/Leorand-dev/openclaw-feishu-patch/actions/workflows/verify.yml/badge.svg)](https://github.com/Leorand-dev/openclaw-feishu-patch/actions/workflows/verify.yml)
&nbsp;·&nbsp; [English](README.md) · **简体中文**

当前补丁版本：**v5.24** · 当前目标：`2026.12.24`

由 **微智实验室** 使用 **MiniMax M4** 开发。

</div>

---

## 这个项目解决什么问题

本仓库把飞书 agent 的一个回合整理成一张清晰的 CardKit 卡片：

- 最终答案始终留在同一张流式卡片里；
- 工具调用集中到折叠的 `🧾 过程记录` 面板；
- 状态、思考和模型解说不会混入答案正文；
- 出站通知折叠进同一张卡片；
- 迟到的最终内容只追加，不覆盖用户已经读到的文字；
- 长答案最多自动续到三页；
- 安装器只接受明确评审过的插件 build。

本仓库包含补丁、安装器和测试，不分发上游插件本体。

## 快速开始

### 1. 找到网关真正加载的插件目录

先运行：

```sh
openclaw plugins list --json
```

使用其中报告的飞书插件路径。升级过的主机可能同时存在多个插件目录。

常见安装中的 monitor 路径如下：

```sh
TARGET=$(find ~/.openclaw/npm/projects/*/node_modules/@openclaw/feishu/dist/.setup \
  -maxdepth 1 -name 'monitor.account-*.mjs' -print -quit)
```

如果主机上匹配到多个文件，不要直接使用第一个。请把 `TARGET` 手动设置为当前插件目录下实际加载的 monitor。

### 2. 检查、安装并重启

```sh
./install.sh --check "$TARGET"
./install.sh --restart "$TARGET"
```

`--check` 只读，不会修改文件。`--restart` 会安装补丁、通过主机服务管理器重启网关，并等待健康检查通过。

飞书回合进行中不要重启。如果只想安装、不立即重启，运行 `./install.sh "$TARGET"`，之后通过正常服务管理器重启。

依赖：Linux、macOS 或 WSL；`bash`；`patch`；以及安装器使用的系统完整性校验工具。

## 支持的 build

| 上游系列 | 支持的 build |
|---|---|
| 2026.11 | `2026.11.1`、`2026.11.2`、`2026.11.3`、`2026.11.5`、`2026.11.6`、`2026.11.7`、`2026.11.9`、`2026.11.10`、`2026.11.12`、`2026.11.13` |
| 2026.12 | `2026.12.1`、`2026.12.3`、`2026.12.4`、`2026.12.5`、`2026.12.6`、`2026.12.7`、`2026.12.10`、`2026.12.12`、`2026.12.13`、`2026.12.15`、`2026.12.16`、`2026.12.17`、`2026.12.18`、`2026.12.19`、`2026.12.20`、`2026.12.21`、`2026.12.22`、`2026.12.24` |

本发布不支持 `2026.11.8` 和 `2026.10.10`。

安装器根据已安装文件识别精确的受评审 build，不会只相信版本号字符串。遇到未知或无法唯一判断的输入时，会在修改任何文件前拒绝操作。

详细的 build 记录保留在 [`AGENTS.md`](AGENTS.md)、[`VERIFICATION.md`](VERIFICATION.md) 和 [`FUNCTION-REFERENCE.md`](FUNCTION-REFERENCE.md) 中，因此本 README 只聚焦安装和使用行为。

## 卡片长什么样

```text
① 答案
   这里只写最终答案。

② 状态
   ⏳ 准备中 → 🔧 工具运行中 → ✍️ 正在生成 → ✅ 已完成

③ 通知
   非答案类出站通知折叠在这里。

④ 过程记录
   折叠面板，包含思考过程和分组后的工具行。

⑤ 可选脚注
   只有存在身份信息时才显示。
```

卡片设计用于避免：

- 工具结果另发一条消息；
- 答案重复出现多个气泡；
- 状态文字混入答案；
- 思考或模型解说泄漏到答案正文；
- 迟到的最终内容覆盖用户已经读到的文字；
- 普通问答留下空的“过程记录”面板。

## v5.23 改了什么

- **支持上游 `2026.12.22`。** 为官方 12.22 飞书 bundle 增加经评审的补丁。
- **上游重构出站与动作发送。** 12.22 将 channel 的文本、媒体与动作回复迁移到基于上下文的回复锚点接口，包含主题锚点与投递回执；现有通知折叠和卡片模式策略已适配到新接口。
- **主题路由。** monitor 现在从主题根或原生回复目标推导 `topicThreadId`，并传入入口、路由与回复上下文。
- **补丁形态。** 43 个 monitor hunk 全部直接重新锚定；channel 补丁经手工 rebase 后为 9 个 hunk，涵盖上游新增的媒体回退调用。

## v5.24 改了什么

- **支持上游 `2026.12.24`。** 为官方 12.24 飞书 bundle 增加经评审的补丁；本版支持 28 个 build。
- **上游加固租户令牌与 CardKit 请求。** 12.24 新增按 client 隔离的租户令牌缓存、重放权限校验，以及 CardKit 调用与托管消息删除在令牌失效（99991663）时的一次性刷新重试；monitor 的卡片请求层改为共用按凭据所有者隔离的令牌源。
- **补丁形态。** channel bundle 仅重命名 chunk/import，补丁字节不变（9 hunks）。原 43 个 monitor hunk 中有 6 个位于被重写的令牌/CardKit 层，已手工合入；monitor 补丁现为 45 hunks，保留经评审的重试、重开窗口与过期保护规则。

## 安装安全

安装器会：

1. 识别已安装的 monitor build；
2. 根据 monitor import 找到对应 channel 文件；
3. 准备两份替换文件；
4. 在修改任何目标前校验两份结果；
5. 保留用于回滚的纯净备份；
6. 替换文件，并在第二个文件失败时尝试补偿；
7. 如果补偿也失败，如实报告当前剩余状态。

双文件替换无法在强制终止或断电时保证整体原子性。如果安装器报告 `recovery=incomplete`，请先核对报告中的文件状态和保留备份，再重启网关。

## 验证

对已安装目标运行：

```sh
./install.sh --check "$TARGET"
node tests/run-all.mjs "$TARGET"
python3 tools/check_docs.py
python3 tools/verify_patch.py --all=patches
python3 tools/pin_release.py --check
```

v5.24 当前结果：

- 当前 build：11/11 个套件通过，0 失败，执行 485 条断言；
- 全部 28 个受支持 build：运行时矩阵通过；
- 安装器自测：50 个用例通过，0 失败；
- CI：GitHub Actions 的 28 个矩阵任务全部通过，覆盖补丁正反向、安装器检查与测试套件；
- 客户端视觉验收：v5.24 尚未记录。

v5.20 客户端视觉验收已于 2026-12-24 确认通过，该确认不沿用到后续版本。本地测试与服务健康仍是独立证据；本次发布或客户端布局变化时仍应重新进行视觉确认。

## 安装器参考

| 参数 | 作用 |
|---|---|
| `--check <target>` | 报告 `pristine`、`patched` 或 `unknown`，不修改目标 |
| `--dry-run <target>` | 校验精确目标但不写入 |
| `<target>` | 安装补丁，不重启 |
| `--restart <target>` | 安装、重启网关并等待健康检查 |
| `--rollback <target>` | 还原最新的纯净 monitor 和 channel 备份 |
| `--version` | 打印补丁版本与支持的 build |

| 退出码 | 含义 |
|---|---|
| `0` | 成功，包括 `--check` 和 `--dry-run` |
| `1` | 用法错误或未知目标 |
| `2` | 补丁无法应用或校验失败 |
| `3` | 另一个安装进程持有锁 |
| `4` | channel 选择、校验或替换失败，需要检查补偿结果 |
| `5` | 网关重启或健康检查失败 |
| `6` | 回滚或就地升级失败 |

## 回滚

```sh
./install.sh --rollback "$TARGET"
```

随后通过主机正常使用的服务管理器重启网关。回滚会先校验两份纯净来源，再替换文件；缺少恢复来源时，两个目标都保持不变。

## 常见问题

- **显示 `status=unknown`**：当前安装的 build 不受支持。不要强制打补丁，请升级到受支持 build，或等待新的评审发布。
- **主机上有多个插件目录**：使用 `openclaw plugins list --json` 报告的当前路径。
- **插件升级后补丁消失**：升级会替换 `dist/`，请重新运行安装器。
- **网关正在处理回合**：等回合结束后再重启。
- **出现 `recovery=incomplete`**：重启前先核对报告的目标状态和保留备份。
- **上线后的视觉确认**：在飞书中运行一次真实工具回合，检查状态行、过程记录、最终答案以及是否残留 loading。

## 相关文档

| 文件 | 用途 |
|---|---|
| [`AGENTS.md`](AGENTS.md) | agent 操作手册、精确 build 记录、安装与恢复规则 |
| [`VERIFICATION.md`](VERIFICATION.md) | 发布验证、测试矩阵与版本历史 |
| [`FUNCTION-REFERENCE.md`](FUNCTION-REFERENCE.md) | 中文功能与行为备查 |
| [`RELEASING.md`](RELEASING.md) | 发布、CI、公开与部署规则 |
| [`README.md`](README.md) | 英文 README |

## 许可证

[MIT](LICENSE) © 2026 Leorand-dev
