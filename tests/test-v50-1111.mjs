// v5.0 feature suite — tool outcomes, row chips, panel folding, redaction, heartbeat,
// completion-line metadata and second-card answer paging (2026.11.10 / .12 / .13 line).
// The cases are gated: older supported builds carry the v4.x patch only.
import { loadBundle, makeCounter, extractArrow, extractAsyncArrow, v50Prelude, cardJsonBudget, numericConst } from "./_harness.mjs";

const src = loadBundle();
// v5.4 raised the page cap from 2 to 3; read the build's own value instead of hard-coding it.
const pageMaxCount = Number((src.match(/const ANSWER_PAGE_MAX_COUNT = (\d+);/) || [])[1] ?? 2);
const pageMaxBytes = numericConst(src, "ANSWER_PAGE_MAX_BYTES", 22e3);
const hasV50 = src.includes("ANSWER_PAGE_MAX_BYTES");
const hasV53 = src.includes('const FEISHU_NOTICE_BUS_KEY = "__feishuNoticeBusV2";');
const { ok, finish } = makeCounter();

if (!hasV50) {
  // Not applicable: this bundle carries the v4.x change set only. No assertion is counted,
  // so the documented total stays the number the v5.0 builds actually execute.
  console.log("SKIP  v5.0 suite (bundle without the v5.0 change set)");
  finish("v5.0 tool outcomes/paging (not applicable)");
}

// ---------------------------------------------------------------- module helpers (D)
const helperStart = src.indexOf("const TOOL_DETAIL_ARG_KEYS");
const helperEnd = src.indexOf("var FeishuStreamingSession = class");
if (helperStart < 0 || helperEnd < 0) throw new Error("helper block missing");
const h = new Function(`${src.slice(helperStart, helperEnd)}
  return { abbreviateUserPath, summarizeToolDetailValue, toolDetailFromArgs, sanitizeToolDetail, formatToolDetailForLine };`)();

ok("v5.0 home prefix is abbreviated", h.abbreviateUserPath("/home/alice/review/app.js") === "~/review/app.js"
  && h.abbreviateUserPath("/Users/alice/work/a.js") === "~/work/a.js" && h.abbreviateUserPath("/root/x/y") === "~/x/y");
ok("v5.0 a deep path keeps only its last two segments", h.abbreviateUserPath("/home/alice/a/b/c/d.ts") === "…/c/d.ts");
ok("v5.0 paths outside a home prefix are untouched", h.abbreviateUserPath("/var/log/syslog") === "/var/log/syslog");
ok("v5.0 write/edit rows show the file name only",
  h.toolDetailFromArgs("write", { path: "/home/alice/proj/docs/plan.md" }) === "plan.md"
  && h.toolDetailFromArgs("edit", { path: "/Users/alice/a/b/index.ts" }) === "index.ts");
ok("v5.0 read rows keep the abbreviated path", h.toolDetailFromArgs("read", { path: "/home/alice/proj/src/app.ts" }) === "…/src/app.ts"
  && h.toolDetailFromArgs("read", { path: "/home/alice/notes.md" }) === "~/notes.md");
ok("v5.0 commands are not path-rewritten", h.toolDetailFromArgs("exec", { command: "cat /home/alice/a.txt" }) === "cat /home/alice/a.txt");

// ------------------------------------------------------------ row chips (B + C)
const detailsStart = src.indexOf("const TOOL_GROUP_ORDER");
const detailsEnd = src.indexOf("const buildHeldStatusLine");
if (detailsStart < 0 || detailsEnd < 0) throw new Error("panel helpers missing");
const detailsHelpers = src.slice(detailsStart, detailsEnd);
const waiting = extractArrow(src, "buildWaitingLine");
const finalLine = extractArrow(src, "buildFinalStatusLine");

function panelSandbox(rows, options = {}) {
  return new Function(`
  let aggregatedToolTotal = ${options.total ?? 3};
  let lastToolLabel = "exec";
  let lastToolDetail = "";
  let toolPhaseStartedAt = Date.now() - 65000;
  let cardStartedAt = Date.now() - 65000;
  let toolEventsDropped = ${options.dropped ?? 0};
  let toolEvents = ${JSON.stringify(rows)};
  ${v50Prelude(src)}
  toolFailureCount = ${options.failures ?? 0};
  answerPageIndex = ${options.pages ?? 1};
  let toolPhaseCompleted = false;
  const formatElapsedDuration = (ms) => { const s = Math.max(0, Math.floor(ms / 1000)); return s < 60 ? s + "s" : Math.floor(s / 60) + "m" + String(s % 60).padStart(2, "0") + "s"; };
  const escapeCardHtml = (t) => String(t ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const escapeCardMarkdown = (t) => String(t ?? "").replace(/[*_\\[\\]<>]/g, "\\\\$&");
  const formatToolDisplayName = (label) => label === "exec" ? "终端" : label === "read" ? "读取" : label === "sub_agent" ? "子代理" : label;
  const normalizeToolLabel = (label) => String(label ?? "").trim().toLowerCase().replace(/[\\s-]+/g, "_");
  const truncateDisplayText = (t, max) => { const c = Array.from(String(t)); return c.length <= max ? String(t) : c.slice(0, max - 1).join("") + "…"; };
  const truncateDetailTail = (t, max) => { const c = Array.from(String(t)); return c.length <= max ? String(t) : "…" + c.slice(c.length - max + 1).join(""); };
  const formatToolDetailForLine = (label, detail, max = 60) => !detail ? "" : detail;
  const PATH_LIKE_TOOL_LABELS = new Set(["read", "write", "edit"]);
  ${waiting}
  ${finalLine}
  ${detailsHelpers}
  return {
    details: buildDetailsContent(""),
    element: buildDetailsElement(""),
    waiting: buildWaitingLine(aggregatedToolTotal),
    final: buildFinalStatusLine()
  };
`)();
}

const chips = panelSandbox([
  { key: "a", icon: "💻", label: "exec", detail: "git status", count: 1, startedAt: Date.now() - 1500, endedAt: Date.now(), durationMs: 1500, running: 0, failed: 0, callIds: ["t1"] },
  { key: "b", icon: "📖", label: "read", detail: "src/app.ts", count: 1, startedAt: Date.now(), endedAt: 0, durationMs: 0, running: 1, failed: 0, callIds: ["t2"] },
  { key: "c", icon: "💻", label: "exec", detail: "pnpm build", count: 1, startedAt: Date.now() - 4000, endedAt: Date.now(), durationMs: 4000, running: 0, failed: 1, exitCode: 2, callIds: ["t3"] }
], { total: 3, failures: 1 });
ok("v5.0 completed rows carry a check chip", chips.details.includes("✅"));
ok("v5.0 running rows carry an hourglass chip", chips.details.includes("⏳"));
ok("v5.0 failed rows carry the exit code", chips.details.includes("❌ exit 2"));
ok("v5.0 rows carry their duration", chips.details.includes("· 1s") || chips.details.includes("· 1.5s"));
ok("v5.0 failed rows feed the panel header", chips.element.header.title.content.includes("❌1"));

const legacy = panelSandbox([
  { key: "a", icon: "💻", label: "exec", detail: "git status", count: 1 },
  { key: "b", icon: "📖", label: "read", detail: "src/app.ts", count: 1 }
]);
ok("v5.0 rows without a structured call id claim no outcome", !legacy.details.includes("✅") && !legacy.details.includes("⏳"));
ok("v5.0 legacy rows keep the v4 row shape", legacy.details.includes("- `git status`") && legacy.details.includes("- `src/app.ts`"));

const many = panelSandbox(Array.from({ length: 20 }, (_, index) => ({
  key: "k" + index, icon: "💻", label: "exec", detail: "cmd" + index, count: 1, callIds: [], failed: 0, running: 0, durationMs: 0
})), { total: 20 });
ok("v5.0 a long panel folds the tail", many.details.includes(hasV53 ? "… 其余 4 次调用已折叠" : "… 其余 4 行已折叠"));
if (hasV53) ok("v5.3 the panel keeps the newest rows", many.details.includes("cmd19") && !many.details.includes("cmd0"));
ok("v5.0 the folded panel still renders sixteen rows", (many.details.match(/^- /gm) || []).length === 16);

const subagents = panelSandbox([
  { key: "a", icon: "🧩", label: "sub_agent", detail: "fix login", count: 2, callIds: [], failed: 0, running: 0, durationMs: 0 },
  { key: "b", icon: "💻", label: "exec", detail: "ls", count: 1, callIds: [], failed: 0, running: 0, durationMs: 0 }
], { total: 3, failures: 1 });
ok("v5.0 subagent work is summarised in the panel", subagents.details.includes("🧩 子代理 2 个任务"));
ok("v5.0 the waiting line reports failures and subagents",
  subagents.waiting.startsWith("🔧 3 个工具") && subagents.waiting.includes("失败 1") && subagents.waiting.includes("子代理 2"));
ok("v5.0 the completion line reports failures and subagents",
  subagents.final.startsWith("✅ 完成") && subagents.final.includes("1 失败") && subagents.final.includes("2 子代理"));

const done = panelSandbox([
  { key: "a", icon: "💻", label: "exec", detail: "ls", count: 1, callIds: [], failed: 0, running: 0, durationMs: 0 }
], { total: 1, pages: 2 });
ok("v5.0 a paged turn names the page count", done.final.includes("共 2 页"));

// ------------------------------------------------------- outcome state machine (B)
const outcome = extractArrow(src, "applyToolItemOutcome");
const outcomeBox = new Function(`
  const toolCallIndex = new Map();
  const settledToolCalls = new Set();
  const callStartTimes = new Map();
  let toolFailureCount = 0;
  ${outcome}
  const row = { key: "a", label: "exec", startedAt: Date.now() - 2000, running: 2, failed: 0, durationMs: 0, callIds: [] };
  toolCallIndex.set("t1", row);
  toolCallIndex.set("t2", row);
  toolCallIndex.set("t3", row);
  return { row, apply: applyToolItemOutcome, failures: () => toolFailureCount };
`)();

ok("v5.0 an end event marks the row complete", outcomeBox.apply({ kind: "tool", phase: "end", status: "completed", toolCallId: "t1", exitCode: 0 }) === true
  && outcomeBox.row.running === 1 && outcomeBox.row.failed === 0 && outcomeBox.row.durationMs >= 2000);
ok("v5.0 a non-zero exit marks the row failed", outcomeBox.apply({ kind: "tool", phase: "end", status: "completed", toolCallId: "t2", exitCode: 2 }) === true
  && outcomeBox.row.failed === 1 && outcomeBox.row.exitCode === 2 && outcomeBox.failures() === 1);
ok("v5.0 a failed status marks a second call of the same row",
  outcomeBox.apply({ kind: "tool", phase: "end", status: "failed", toolCallId: "t3" }) === true
  && outcomeBox.row.failed === 2 && outcomeBox.failures() === 2);
ok("v5.0 unknown call ids and running events are ignored",
  outcomeBox.apply({ kind: "tool", phase: "end", toolCallId: "nope" }) === false
  && outcomeBox.apply({ kind: "tool", phase: "start", toolCallId: "t1" }) === false);

// ------------------------------------------------------------- answer paging (G)
const pageText = extractArrow(src, "answerPageText");
const pageCut = extractArrow(src, "fitAnswerPageCut");
const pageBox = new Function(`
  let answerPageOffset = 0;
  let answerPagePrefix = "";
  ${cardJsonBudget(src)}
  const answerPageBytes = (text) => cardContentJsonBytes(text);
  ${pageText}
  ${pageCut}
  return { text: answerPageText, bytes: answerPageBytes, cut: fitAnswerPageCut, setOffset: (v) => { answerPageOffset = v; answerPagePrefix = "abcdefghij".slice(0, v); } };
`)();

const wide = "汉".repeat(9000);
const cut = pageBox.cut(wide, pageMaxBytes);
ok("v5.0 the page cut respects the byte budget", pageBox.bytes(wide.slice(0, cut)) <= pageMaxBytes && pageBox.bytes(wide.slice(0, cut + 1)) > pageMaxBytes);
ok("v5.0 the page cut snaps forward to a line boundary", pageBox.cut("aaaa\nbbbbbbbb", 6) === 5 && pageBox.cut("abc", 6) === 3);
ok("v5.0 short text is not cut", pageBox.cut("short answer", pageMaxBytes) === "short answer".length);
pageBox.setOffset(5);
ok("v5.0 a continuation card renders the remainder only", pageBox.text("abcdefghij") === "fghij");
ok("v5.0 the first page renders the whole answer", (() => { pageBox.setOffset(0); return pageBox.text("abcdefghij") === "abcdefghij"; })());

ok("v5.0 paging is wired into the card write path",
  /const ANSWER_PAGE_MAX_BYTES = \d+e\d+;/.test(src)
  && src.includes(`const ANSWER_PAGE_MAX_COUNT = ${pageMaxCount};`)
  && src.includes("await ensureAnswerPaging(combined);")
  && src.includes("const pageText = answerPageText(combined);")
  && src.includes("await session.update(pageText)"));
ok("v5.0 the first page says the answer continues",
  src.includes("第 ${answerPageIndex} 页 · 已续下一页"));
ok("v5.0 a two-page answer keeps the streaming card",
  src.includes("const pagedAnswerEligible = streamingEnabled && renderMode !== \"raw\" && cardContentJsonBytes(text) <= ANSWER_PAGE_MAX_BYTES * ANSWER_PAGE_MAX_COUNT;")
  && src.includes("cardContentJsonBytes(text) > CARD_ANSWER_MAX_BYTES && !pagedAnswerEligible"));
// The page-break state machine itself: close page 1 with the fitting prefix, open page 2,
// write the remainder, and stop at ANSWER_PAGE_MAX_COUNT.
const pageTextFn = extractArrow(src, "answerPageText");
const pageBytesFn = "const answerPageBytes = (text) => cardContentJsonBytes(text);";
const pageCutFn = extractArrow(src, "fitAnswerPageCut");
const breakFn = extractAsyncArrow(src, "breakAnswerPage");
const ensureFn = extractAsyncArrow(src, "ensureAnswerPaging");
const pagingBox = new Function(`
  let streamingEnabled = true;
  const renderMode = "card";
  let toolEvents = [];
  let reasoningText = "";
  let streamingStartPromise = null;
  let partialUpdateQueue = Promise.resolve();
  let answerPageIndex = 1;
  let answerPageOffset = 0;
  let answerPagePrefix = "";
  let answerPagePending = false;
  let turnClosing = false;
  const ANSWER_PAGE_MAX_BYTES = ${pageMaxBytes};
  const ANSWER_PAGE_MAX_COUNT = ${pageMaxCount};
  ${cardJsonBudget(src)}
  const agentId = "a1";
  const identity = {};
  const pages = [];
  const params = { runtime: { log: () => {}, error: () => {} } };
  const account = { accountId: "acc" };
  const responsePrefixContextProvider = () => undefined;
  const resolveCardNote = () => "note";
  const formatProgressLine = (line) => line;
  const buildDetailsElement = () => "details";
  const buildThinkingDetailsElement = () => "thinking";
  const buildDetailsContent = () => "";
  ${pageBytesFn}
  ${pageTextFn}
  ${pageCutFn}
  const makeSession = (record) => ({
    isActive: () => true,
    closeWithResult: async (text) => { record.push(text); return { visibleReplySent: true, content: text }; },
    update: async (text) => { pages.push(text); return true; }
  });
  let streaming = makeSession([]);
  const startStreaming = () => { streaming = makeSession(pages); streamingStartPromise = null; };
  ${breakFn}
  ${ensureFn}
  return {
    run: ensureAnswerPaging,
    pages: () => pages,
    index: () => answerPageIndex,
    offset: () => answerPageOffset,
    setSession: (session) => { streaming = session; }
  };
`)();

const bigAnswer = "行内容".repeat(12000) + "\nEND";
const firstBreak = await pagingBox.run(bigAnswer);
ok("v5.0 the first over-budget write opens a second card", firstBreak === true && pagingBox.index() === pageMaxCount && pagingBox.offset() > 0);
ok("v5.0 page two starts with the remainder", pagingBox.pages().length >= 1 && bigAnswer.slice(pagingBox.offset()).startsWith(pagingBox.pages().at(-1).slice(0, 10)));
const secondBreak = await pagingBox.run(bigAnswer);
ok("v5.4 paging stops at the last card", secondBreak === false && pagingBox.index() === pageMaxCount);

ok("v5.0 paging state resets per turn",
  src.includes("answerPageIndex = 1;") && src.includes("answerPageOffset = 0;") && src.includes("answerPagePending = false;"));

// ---------------------------------------------------------------- heartbeat (E)
ok("v5.0 long tool phases refresh the status line",
  src.includes("const TOOL_HEARTBEAT_MS = 10e3;")
  && src.includes("const startToolHeartbeat = () => {")
  && src.includes("toolHeartbeatTimer.unref?.();")
  && src.includes("if (aggregatedToolTotal === 0 || toolPhaseCompleted || streamText.trim()) return;"));
ok("v5.0 the heartbeat stops with the turn", src.includes("const stopToolHeartbeat = () => {") && src.includes("stopToolHeartbeat();"));

// ------------------------------------------------- completion line metadata (F)
// The completion line reports failures, subagents and pages only: the model label was
// reviewed out (a group-chat card should not carry the model id), and tokens are not
// exposed to channel plugins, so nothing model-shaped is printed.
ok("v5.0 the completion line carries no model label",
  !src.includes("selectedModelLabel") && src.includes("if (answerPageIndex > 1) parts.push(`共 ${answerPageIndex} 页`);"));

// ------------------------------------- v5.0.1 review fixes (regressions) --------
// P0: the turn close captured its session before the queue drained and reset the page offset
// first, so a paged answer was written into one card at full size and a page opened during the
// drain was never closed. The close drains paging, then captures the confirmed prefix
// and the final page offset before resetting state.
const closeStart = src.indexOf("const performStreamingClose = async (");
const closeBody = src.slice(closeStart, src.indexOf("\n\tconst closeStreaming = ", closeStart));
ok("v5.0.1 the close freezes the page offset before the state reset",
  (closeBody.includes("const pageOffsetToClose = answerPageOffset;")
    || closeBody.includes('const pageOffsetToClose = String(finalizedAnswerText ?? "").startsWith(pagePrefixToClose) ? pagePrefixToClose.length : 0;'))
  && closeBody.indexOf("const pageOffsetToClose") < closeBody.indexOf("resetStreamingState();"));
ok("v5.0.1 the close writes the page slice, not the whole answer",
  closeBody.includes('String(finalizedAnswerText ?? "").slice(pageOffsetToClose)')
  && !closeBody.includes("answerPageText(finalizedAnswerText)"));
ok("v5.0.1 the closing flag is cleared on every exit",
  closeBody.includes("} finally {\n\t\t\tturnClosing = false;\n\t\t}"));

const ensureSrc = extractAsyncArrow(src, "ensureAnswerPaging");
ok("v5.0.1 paging is refused while the turn closes",
  ensureSrc.includes("if (turnClosing || !streamingEnabled"));
ok("v5.0.1 text render mode never pages",
  ensureSrc.includes('renderMode === "text"'));
ok("v5.0.1 an over-budget last page is not written oversize",
  ensureSrc.includes("if (answerPageIndex >= ANSWER_PAGE_MAX_COUNT && answerPageBytes(answerPageText(fullText)) > ANSWER_PAGE_MAX_BYTES) return false;")
  && src.includes("if (answerPageIndex >= ANSWER_PAGE_MAX_COUNT && answerPageBytes(pageText) > ANSWER_PAGE_MAX_BYTES) return;"));

// P1: the same toolCallId can deliver more than one end event.
const outcomeOnce = new Function(`
  const toolCallIndex = new Map();
  const settledToolCalls = new Set();
  const callStartTimes = new Map();
  let toolFailureCount = 0;
  ${extractArrow(src, "applyToolItemOutcome")}
  const row = { key: "a", label: "exec", startedAt: Date.now() - 1000, running: 3, failed: 0, durationMs: 0, callIds: [] };
  toolCallIndex.set("t1", row);
  applyToolItemOutcome({ kind: "tool", phase: "end", status: "completed", toolCallId: "t1", exitCode: 2 });
  applyToolItemOutcome({ kind: "tool", phase: "end", status: "failed", toolCallId: "t1" });
  return { row, failures: () => toolFailureCount };
`)();
ok("v5.0.1 a repeated end event settles the tool once",
  outcomeOnce.row.failed === 1 && outcomeOnce.failures() === 1 && outcomeOnce.row.running === 2);

const exitOne = new Function(`
  const toolCallIndex = new Map();
  const settledToolCalls = new Set();
  const callStartTimes = new Map();
  let toolFailureCount = 0;
  ${extractArrow(src, "applyToolItemOutcome")}
  const row = { key: "a", label: "grep", startedAt: Date.now() - 1000, running: 1, failed: 0, durationMs: 0, callIds: [] };
  toolCallIndex.set("t2", row);
  applyToolItemOutcome({ kind: "tool", phase: "end", status: "completed", toolCallId: "t2", exitCode: 1 });
  return { row, failures: () => toolFailureCount };
`)();
ok("v5.0.1 exit 1 (grep/diff: no match) is not a failure", exitOne.row.failed === 0 && exitOne.failures() === 0);

// P1: a tool that never emits its end event must not stay on the running chip in a closed card.
const closedPanel = new Function(`
  let aggregatedToolTotal = 1;
  let toolEventsDropped = 0;
  let toolPhaseCompleted = true;
  let toolFailureCount = 0;
  let toolEvents = [{ key: "a", icon: "💻", label: "exec", detail: "ls", count: 1, startedAt: Date.now() - 5000, endedAt: 0, durationMs: 0, running: 1, failed: 0, callIds: ["t1"] }];
  const SUBAGENT_TOOL_LABELS = new Set(["sub_agent"]);
  const TOOL_PANEL_MAX_ROWS = 16;
  const TOOL_ROW_DURATION_MIN_MS = 500;
  const countSubagentTools = () => 0;
  const formatElapsedDuration = (ms) => Math.round(ms / 1000) + "s";
  const escapeCardHtml = (t) => String(t ?? "");
  const escapeCardMarkdown = (t) => String(t ?? "");
  const formatToolDisplayName = (label) => label;
  const normalizeToolLabel = (l) => l;
  const groupToolEvents = () => [["命令", toolEvents]];
  const TOOL_GROUP_ORDER = ["命令"];
  const escapeCodeSpan = (t) => t;
  const formatToolDetailForLine = (l, d) => d;
  ${src.slice(src.indexOf("const buildToolRowChips"), src.indexOf("const buildHeldStatusLine"))}
  return { body: buildDetailsContent("") };
`)();
ok("v5.0.1 an unfinished row drops its running chip once the turn closes",
  !closedPanel.body.includes("⏳") && closedPanel.body.includes("`ls`"));

// P2: the heartbeat owns only the 🔧 waiting line.
ok("v5.0.1 the heartbeat leaves a commentary/model-wait line alone",
  extractArrow(src, "startToolHeartbeat").includes('startsWith("\\u{1F527}")'));

// ------------------------------------- v5.0.2 review leftovers -----------------
ok("v5.0.2 the superseded streaming-update helper is gone", !src.includes("queueFeishuStreamingUpdate"));

// Folding must not print a group header whose rows are all beyond the cap.
const foldSandbox = new Function(`
  let aggregatedToolTotal = 22;
  let toolEventsDropped = 0;
  let toolPhaseCompleted = true;
  let toolFailureCount = 0;
  const many = (n, label, offset) => Array.from({ length: n }, (_, i) => ({ key: label + i, icon: "x", label, detail: "c" + (offset + i), count: 1, startedAt: 0, endedAt: 0, durationMs: 0, running: 0, failed: 0, callIds: [] }));
  let toolEvents = ${hasV53 ? '[...many(2, "web_fetch", 100), ...many(20, "exec", 0)]' : '[...many(20, "exec", 0), ...many(2, "web_fetch", 100)]'};
  const SUBAGENT_TOOL_LABELS = new Set(["sub_agent"]);
  const TOOL_PANEL_MAX_ROWS = 16;
  const TOOL_ROW_DURATION_MIN_MS = 500;
  const countSubagentTools = () => 0;
  const formatElapsedDuration = () => "1s";
  const escapeCardHtml = (t) => String(t ?? "");
  const escapeCardMarkdown = (t) => String(t ?? "");
  const formatToolDisplayName = (label) => label;
  const normalizeToolLabel = (l) => l;
  const TOOL_GROUP_ORDER = ["命令", "网络"];
  const TOOL_GROUP_MEMBERS = new Map([["命令", ["exec"]], ["网络", ["web_fetch"]]]);
  const resolveToolGroup = (label) => label === "exec" ? "命令" : "网络";
  const formatToolDetailForLine = (l, d) => d;
  ${src.slice(src.indexOf("const groupToolEvents"), src.indexOf("const buildHeldStatusLine"))}
  return { body: buildDetailsContent("") };
`)();
ok("v5.0.2 a folded-away group prints no empty header",
  !foldSandbox.body.includes("**网络**") && foldSandbox.body.includes(hasV53 ? "其余 6 次调用已折叠" : "其余 6 行已折叠") && foldSandbox.body.includes("**命令 · exec**"));

// A merged row reports the sum of its own call durations, not the first-to-last span.
const durationBox = new Function(`
  const toolCallIndex = new Map();
  const settledToolCalls = new Set();
  const callStartTimes = new Map();
  let toolFailureCount = 0;
  const NOW = 10000;
  const RealDate = Date;
  class FakeDate extends RealDate {
    static now() { return NOW; }
  }
  const Date_ = FakeDate;
  ${extractArrow(src, "applyToolItemOutcome").replace(/Date\.now\(\)/g, "NOW")}
  const row = { key: "a", label: "exec", startedAt: 1000, running: 2, failed: 0, durationMs: 0, callIds: [] };
  toolCallIndex.set("c1", row);
  toolCallIndex.set("c2", row);
  callStartTimes.set("c1", 1000);
  callStartTimes.set("c2", 8000);
  applyToolItemOutcome({ kind: "tool", phase: "end", status: "completed", toolCallId: "c1" });
  applyToolItemOutcome({ kind: "tool", phase: "end", status: "completed", toolCallId: "c2" });
  return { row };
`)();
ok("v5.0.2 a merged row sums its calls' durations",
  durationBox.row.durationMs === 11000);

// A row pushed out by the 20-row cap stops contributing failures it cannot show.
const evictBox = new Function(`
  const toolCallIndex = new Map();
  const settledToolCalls = new Set();
  const callStartTimes = new Map();
  let toolFailureCount = 2;
  ${extractArrow(src, "evictToolRow")}
  const row = { key: "a", failed: 2, callIds: ["x1", "x2"], count: 2 };
  toolCallIndex.set("x1", row);
  toolCallIndex.set("x2", row);
  settledToolCalls.add("x1");
  callStartTimes.set("x1", 1);
  callStartTimes.set("x2", 2);
  evictToolRow(row);
  return {
    failures: () => toolFailureCount,
    indexed: () => toolCallIndex.size,
    settled: () => settledToolCalls.size,
    started: () => callStartTimes.size
  };
`)();
ok("v5.0.2 an evicted row leaves the outcome index and the failure total",
  evictBox.failures() === 0 && evictBox.indexed() === 0 && evictBox.settled() === 0 && evictBox.started() === 0);

finish("v5.0 tool outcomes/paging");
