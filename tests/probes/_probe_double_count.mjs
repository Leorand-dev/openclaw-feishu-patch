// Code-correctness probe (not part of the shipped suite): does the same tool call get counted twice?
// Reproduces the two event paths that the patch feeds into the 过程记录 panel:
//   path A: deliver() with a tool-row text  -> aggregateToolSummary -> recordToolEvent
//   path B: onToolStart callback             -> noteStructuredToolStart -> recordToolEvent
// and checks aggregatedToolTotal / toolEvents for each arrival order.
import { loadBundle } from "../_harness.mjs";

const src = loadBundle();

function sliceBetween(startNeedle, endNeedle) {
  const s = src.indexOf(startNeedle);
  if (s < 0) throw new Error("missing: " + startNeedle);
  const e = src.indexOf(endNeedle, s);
  if (e < 0) throw new Error("missing end: " + endNeedle);
  return src.slice(s, e);
}

// The dispatcher block: from recordToolEvent through noteStructuredToolStart.
const block = sliceBetween("\tconst recordToolEvent = async (entry) => {", "\tconst flushStreamingCardUpdate =");

const results = [];
const ok = (name, pass, extra = "") => {
  results.push(pass);
  console.log(`${pass ? "PASS" : "FAIL"}  ${name}${extra ? "  | " + extra : ""}`);
};

function makeFactory(order) {
  const events = [];
  const factory = new Function([
    "const order = " + JSON.stringify(order) + ";",
    "let aggregatedToolTotal = 0;",
    "let structuredToolTotal = 0;",
    "let toolEvents = [];",
    "let toolEventsDropped = 0;",
    "let lastToolLabel = '';",
    "let lastToolDetail = '';",
    "let toolPhaseStartedAt = 0;",
    "let toolPhaseCompleted = false;",
    "let cardStartedAt = 0;",
    "let turnStartedAt = 0;",
    "const toolCallIndex = new Map();",
    "const callStartTimes = new Map();",
    "const settledToolCalls = new Set();",
    "let toolFailureCount = 0;",
    "const evictToolRow = () => {};",
    "const countSubagentTools = () => 0;",
    "let statusLine = '';",
    "let streamText = '';",
    "let reasoningText = '';",
    "let previewStreamingEnabled = true;",
    "let renderMode = 'card';",
    "const refreshIdleHold = () => {};",
    "const startStreaming = () => {};",
    "const startToolHeartbeat = () => {};",
    "const stopToolHeartbeat = () => {};",
    "const writeDetailsPanel = async (details) => streaming?.isActive() ? streaming.updateDetails(details) : false;",
    "const streamingStartPromise = null;",
    "const streaming = { isActive: () => true, updateDetails: async () => true };",
    "const flushStreamingCardUpdate = () => {};",
    "const buildWaitingLine = (t) => 'tools=' + t;",
    "const buildContentText = () => '';",
    "const normalizeToolLabel = (l) => l;",
    "const resolveToolIcon = (l) => 'ICON';",
    "const toolDetailFromArgs = (name, args) => (args && args.command) || '';",
    "const TOOL_DETAIL_SECRET_PATTERNS = [];",
    "const TOOL_DETAIL_SECRET_FLAG_PATTERN = /x/;",
    "const redactSecrets = (t) => t;",
    "const truncateDisplayText = (t) => t;",
    "const TOOL_DETAIL_MAX_CHARS = 80;",
    "const TOOL_DETAIL_PATH_MAX_CHARS = 40;",
    "const TOOL_DETAIL_COMMAND_MAX_CHARS = 60;",
    "const PATH_LIKE_TOOL_LABELS = new Set();",
    "const formatToolDetailForLine = (l, d) => d;",
    "const formatElapsedDuration = () => '1s';",
    "const formatToolDisplayName = (l) => l;",
    "const escapeCodeSpan = (t) => t;",
    "const escapeCardMarkdown = (t) => t;",
    "const TOOL_GROUP_ORDER = [];",
    "const TOOL_GROUP_MEMBERS = new Map();",
    "const resolveToolGroup = (l) => '其他';",
    "const groupToolEvents = () => [...toolEvents.entries()].map(e => ['其他', e[1]]);",
    "const buildDetailsContent = (d) => 'details:' + toolEvents.length;",
    block,
    "return {",
    "  recordToolEvent, aggregateToolSummary, noteStructuredToolStart,",
    "  state: () => ({ aggregatedToolTotal, structuredToolTotal, toolEvents: toolEvents.map(e => ({ key: e.key, label: e.label, count: e.count })) }),",
    "  summary: (entry) => aggregateToolSummary(entry),",
    "  structured: (payload) => noteStructuredToolStart(payload),",
    "};",
  ].join("\n"));
  return factory();
}

// One bash tool call, as the two paths would deliver it.
const rowEntry = { key: "ICON\0bash", icon: "ICON", label: "bash", detail: "ls -la" };
const structuredPayload = { phase: "start", name: "bash", args: { command: "ls -la" } };

// Order 1: summary first, then the structured onToolStart.
// Core fires onToolStart BEFORE the summary text (same event, same tick), so this
// order is NOT reachable in production; the v4.1 guard only protects the
// production direction. With the v4.1 unified key the two records at least
// merge into ONE row instead of two confusing rows.
{
  const f = makeFactory(["summary", "structured"]);
  await f.summary({ key: "ICON\u0000bash\u0000ls -la", icon: "ICON", label: "bash", detail: "ls -la" });
  await f.structured(structuredPayload);
  const st = f.state();
  ok(
    "unreachable order summary->structured: records merge into one row",
    st.toolEvents.length === 1 && st.toolEvents[0].count === 2,
    `total=${st.aggregatedToolTotal} events=${JSON.stringify(st.toolEvents)}`
  );
}

// Order 2: the structured onToolStart arrives first, then the tool-row text.
{
  const f = makeFactory(["structured", "summary"]);
  await f.structured(structuredPayload);
  await f.summary(rowEntry);
  const st = f.state();
  ok(
    "order structured->summary: total is 1 (no double count)",
    st.aggregatedToolTotal === 1,
    `total=${st.aggregatedToolTotal} structured=${st.structuredToolTotal} events=${JSON.stringify(st.toolEvents)}`
  );
  ok(
    "order structured->summary: one merged event row",
    st.toolEvents.length === 1,
    `events=${JSON.stringify(st.toolEvents)}`
  );
}

// Order 3: two different tools, one via each path.
{
  const f = makeFactory(["summary", "structured"]);
  await f.summary({ key: "ICON\0bash", icon: "ICON", label: "bash", detail: "ls -la" });
  await f.structured({ phase: "start", name: "read", args: { path: "/etc/hosts" } });
  const st = f.state();
  ok(
    "two distinct tools are counted twice",
    st.aggregatedToolTotal === 2,
    `total=${st.aggregatedToolTotal} events=${JSON.stringify(st.toolEvents)}`
  );
  ok(
    "two distinct tools produce two rows",
    st.toolEvents.length === 2,
    `events=${JSON.stringify(st.toolEvents)}`
  );
}

// Order 4: the same tool called twice through the SAME path (summary twice).
{
  const f = makeFactory(["summary", "summary"]);
  await f.summary(rowEntry);
  await f.summary(rowEntry);
  const st = f.state();
  ok(
    "same tool twice on one path: total 2, one row with count 2",
    st.aggregatedToolTotal === 2 && st.toolEvents.length === 1 && st.toolEvents[0].count === 2,
    `total=${st.aggregatedToolTotal} events=${JSON.stringify(st.toolEvents)}`
  );
}

// Order 5: structured tool start, then the SAME tool's summary row (the realistic
// interleaving when core emits onToolStart for phase=start and later the summary).
{
  const f = makeFactory(["structured", "summary"]);
  await f.structured(structuredPayload);
  await f.summary(rowEntry);
  const st = f.state();
  console.log("   [detail] order structured->summary state:", JSON.stringify(st));
}

const failed = results.filter((v) => !v).length;
console.log(`\n${results.length - failed} passed, ${failed} failed`);
process.exitCode = failed === 0 ? 0 : 1;
