// Code-correctness probe #5 (DECISIVE): the double count in the production path.
//
// Timeline inside the plugin:
//   onToolStart (core, fire-and-forget at patched.mjs:2843)
//     -> noteStructuredToolStart (2116)
//        -> recordToolEvent (2079)
//           aggregatedToolTotal += 1            (2084)  <-- counted immediately
//           await streaming.updateDetails(...)   (2108)  <-- an HTTP PUT, one RTT
//        -> if (recorded) structuredToolTotal += 1 (2128) <-- counted AFTER the RTT
//
//   deliver(tool-summary payload) (2655)
//     -> aggregateToolSummary (2111)
//        if (structuredToolTotal > 0) return true;   (2113) <-- guards on the LAGGING counter
//        return recordToolEvent(entry);                (2114)
//
// The guard therefore reads a counter that is one HTTP round-trip behind. If the
// tool-summary payload arrives while updateDetails is still in flight, the guard
// sees 0 and the summary is recorded AGAIN -- and because the two paths use
// different key formats, the rows never merge.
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

// `detailsDelayMs` models the updateDetails HTTP round trip.
const factory = new Function("detailsDelayMs", [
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
  "const streaming = { isActive: () => true, updateDetails: async () => { await new Promise(r => setTimeout(r, detailsDelayMs)); return true; } };",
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

// --- The production race: summary arrives while updateDetails is in flight ---
{
  const inst = factory(120);   // 120 ms element-update round trip
  const started = Date.now();

  // core -> onToolStart -> noteStructuredToolStart (NOT awaited by the plugin)
  const structuredCall = inst.noteStructuredToolStart({ phase: "start", name: "bash", args: { command: "ls -la" } });

  // The tool finished and its summary row is delivered while the panel update
  // for that very tool is still in flight.
  await new Promise((r) => setTimeout(r, 10));
  const summaryResult = await inst.aggregateToolSummary({ key: "ICON\0bash", icon: "ICON", label: "bash", detail: "ls -la" });

  await structuredCall;
  const st = inst.state();
  console.log("   [detail] race state:", JSON.stringify(st), "elapsed=" + (Date.now() - started) + "ms");
  console.log("   [detail] aggregateToolSummary returned:", summaryResult);

  ok("PROD: a single tool call must be counted once",
    st.aggregatedToolTotal === 1,
    `aggregatedToolTotal=${st.aggregatedToolTotal} structuredToolTotal=${st.structuredToolTotal}`);
  ok("PROD: a single tool call must produce a single detail row",
    st.toolEvents.length === 1,
    `rows=${JSON.stringify(st.toolEvents)}`);
}

// --- Same call, but the panel update completed before the summary arrived ---
{
  const inst = factory(0);
  const structuredCall = inst.noteStructuredToolStart({ phase: "start", name: "bash", args: { command: "ls -la" } });
  await structuredCall;                       // fully settled
  await inst.aggregateToolSummary({ key: "ICON\0bash", icon: "ICON", label: "bash", detail: "ls -la" });
  const st = inst.state();
  console.log("   [detail] settled state:", JSON.stringify(st));
  ok("PROD-CONTROL: when the panel update finished first there is no double count",
    st.aggregatedToolTotal === 1, `aggregatedToolTotal=${st.aggregatedToolTotal} rows=${st.toolEvents.length}`);
}

// --- Two DISTINCT tools must still count twice (the guard must not over-fire) ---
{
  const inst = factory(120);
  const a = inst.noteStructuredToolStart({ phase: "start", name: "bash", args: { command: "ls -la" } });
  const b = inst.noteStructuredToolStart({ phase: "start", name: "read", args: { command: "cat x" } });
  await Promise.all([a, b]);
  const st = inst.state();
  console.log("   [detail] two-tools state:", JSON.stringify(st));
  ok("PROD-CONTROL2: two distinct tools count twice",
    st.aggregatedToolTotal === 2, `aggregatedToolTotal=${st.aggregatedToolTotal} rows=${st.toolEvents.length}`);
}

const failed = results.filter((v) => !v).length;
console.log(`\n${results.length - failed} passed, ${failed} failed`);
