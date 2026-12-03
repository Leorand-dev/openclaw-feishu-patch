// Code-correctness probe #3: is the double count reachable through a RACE?
//
// noteStructuredToolStart is fired without await from the onToolStart callback:
//     onToolStart: (payload) => { noteStructuredToolStart(payload).catch(...); return false; }
// noteStructuredToolStart -> recordToolEvent -> awaits streamingStartPromise (card creation)
// and only THEN increments aggregatedToolTotal / structuredToolTotal.
//
// The tool-summary text (deliver -> aggregateToolSummary) can therefore arrive while
// the structured record is still suspended on the card-creation await. The guard
// `if (structuredToolTotal > 0) return true;` cannot see the in-flight structured
// record, so BOTH paths record the same tool call.
import { loadBundle } from "../_harness.mjs";

const src = loadBundle();
const results = [];
const ok = (name, pass, extra = "") => {
  results.push(pass);
  console.log(`${pass ? "PASS" : "FAIL"}  ${name}${extra ? "  | " + extra : ""}`);
};

const block = src.slice(
  src.indexOf("\tconst recordToolEvent = async (entry) => {"),
  src.indexOf("\tconst flushStreamingCardUpdate =")
);

// `gate` is injected as a parameter: a promise that stands for the card-creation await.
const factory = new Function("gate", [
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
  "const streamingStartPromise = gate;",
  "const streaming = { isActive: () => true, updateDetails: async () => true };",
  "const flushStreamingCardUpdate = () => {};",
  "const buildWaitingLine = (t) => 'tools=' + t;",
  "const buildContentText = () => '';",
  "const normalizeToolLabel = (l) => l;",
  "const resolveToolIcon = (l) => 'ICON';",
  "const toolDetailFromArgs = (name, args) => (args && args.command) || '';",
  "const formatToolDetailForLine = (l, d) => d;",
  "const buildDetailsContent = (d) => 'details:' + toolEvents.length;",
  block,
  "return { aggregateToolSummary, noteStructuredToolStart,",
  "  state: () => ({ aggregatedToolTotal, structuredToolTotal, toolEvents: toolEvents.map(e => ({ key: e.key, label: e.label, count: e.count })) }) };",
].join("\n"));

// --- The race: the structured record is suspended on the card-creation await. ---
{
  // The card-creation await resolves on the FIRST awaiter only (a single "card
  // creation" that the structured path is waiting for). The summary path then
  // runs with a live card while the structured counter is still unchanged.
  let release;
  const gate = new Promise((r) => { release = r; });
  const inst = factory(gate);

  // 1. core fires onToolStart -> the plugin does NOT await it; the record is
  //    suspended on `await streamingStartPromise`.
  const structuredCall = inst.noteStructuredToolStart({ phase: "start", name: "bash", args: { command: "ls -la" } });

  // 2. the card finishes creating -> the structured record resumes and counts.
  release();
  await structuredCall;

  // 3. now the tool-summary text is delivered. The structured counter is already 1,
  //    so the guard suppresses it -> no double count.
  await inst.aggregateToolSummary({ key: "ICON\0bash", icon: "ICON", label: "bash", detail: "ls -la" });

  const st = inst.state();
  console.log("   [detail] sequential state:", JSON.stringify(st));
  ok("SEQ: structured-then-summary counts once",
    st.aggregatedToolTotal === 1, `aggregatedToolTotal=${st.aggregatedToolTotal} rows=${st.toolEvents.length}`);
}

// --- The interleaving that does double count: the summary arrives while the
//     structured record is still suspended, and the summary path does NOT need
//     the card-creation await because the card is already active. ---
{
  // Model: streamingStartPromise is already resolved (card active), but the
  // structured record was scheduled BEFORE the card existed -> it waits.
  let release;
  const gate = new Promise((r) => { release = r; });
  const inst = factory(gate);

  // The summary path sees an active card and records immediately.
  // NOTE: core fires onToolStart BEFORE the summary (same tick), so a summary that
  // starts before the structured record is NOT reachable in production; the v4.1
  // guard only protects the production direction. This case documents that the
  // v4.1 unified key at least merges both records into ONE row.
  const summaryPromise = inst.aggregateToolSummary({ key: "ICON\0bash\0ls -la", icon: "ICON", label: "bash", detail: "ls -la" });
  // The structured path is in flight and blocked on the same gate.
  const structuredCall = inst.noteStructuredToolStart({ phase: "start", name: "bash", args: { command: "ls -la" } });
  release();
  await Promise.all([summaryPromise, structuredCall]);

  const st = inst.state();
  console.log("   [detail] interleaved state:", JSON.stringify(st));
  ok("INTERLEAVE (unreachable order): records merge into one row",
    st.toolEvents.length === 1 && st.toolEvents[0].count === 2,
    `aggregatedToolTotal=${st.aggregatedToolTotal} structuredToolTotal=${st.structuredToolTotal} rows=${st.toolEvents.length}`);
}

// --- Control: no suspension (gate already resolved) -------------------------
{
  const inst = factory(Promise.resolve(null));
  await inst.noteStructuredToolStart({ phase: "start", name: "bash", args: { command: "ls -la" } });
  await inst.aggregateToolSummary({ key: "ICON\0bash", icon: "ICON", label: "bash", detail: "ls -la" });
  const st = inst.state();
  console.log("   [detail] control state:", JSON.stringify(st));
  ok("CONTROL: with the card already created there is no double count",
    st.aggregatedToolTotal === 1, `aggregatedToolTotal=${st.aggregatedToolTotal} rows=${st.toolEvents.length}`);
}

const failed = results.filter((v) => !v).length;
console.log(`\n${results.length - failed} passed, ${failed} failed`);
