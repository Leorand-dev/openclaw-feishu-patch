// Code-correctness probe #2 (not part of the shipped suite):
//  A) sequence monotonicity / uuid uniqueness across the three write paths
//  B) the contentReplaceBlocked fallback writing a NON-extending text through the
//     streaming endpoint (does the card end up with "old + new" glued together?)
//  C) closeWithResult when the final content write fails
import { loadBundle, extractClass } from "../_harness.mjs";

const src = loadBundle();
const results = [];
const ok = (name, pass, extra = "") => {
  results.push(pass);
  console.log(`${pass ? "PASS" : "FAIL"}  ${name}${extra ? "  | " + extra : ""}`);
};

const classBody = extractClass(src, "var FeishuStreamingSession = class {");
const PREAMBLE = [
  "const STREAMING_UPDATE_THROTTLE_MS = 250;",
  "const STREAMING_SIGNIFICANT_DELTA_CHARS = 18;",
  "const CARD_WRITE_RETRY_MAX_ATTEMPTS = 3;",
  "const CARD_WRITE_RETRY_BASE_DELAY_MS = 1;",
  "const CARD_CONTENT_REPLACE_MAX_FAILURES = 2;",
  "const CARD_CONTENT_WRITE_MAX_FAILURES = 3;",
  "const CARD_CONTENT_WRITE_COOLDOWN_MS = 15e3;",
  "const CARD_CONTENT_REPLACE_COOLDOWN_MS = 15e3;",
  "const CARD_IDLE_HOLD_MS = 8e3;",
  "const CARD_IDLE_HOLD_MAX_RENEWALS = 2;",
  "const PREWARM_STATUS_LINE = 'x';",
  "const isStreamingClosedError = (e) => false;",
  "const isRetryableCardKitError = (e) => false;",
  "const delayMs = async () => {};",
  "const isStreamingContentExtension = (a, b) => !a || b.startsWith(a);",
  "const shouldPushStreamingUpdate = (a, b) => true;",
  "const getToken = async () => 'tok';",
  "const truncateSummary = (t) => t;",
  "const createFeishuReplyDeliveryResult = (opts) => ({ visibleReplySent: false, content: '', ...(opts || {}) });",
  "const createFeishuPartialReplyDeliveryError = (cause, result) => { const e = new Error('partial'); e.deliveryResult = result; return e; };",
];

function makeSession() {
  const factory = new Function([
    ...PREAMBLE,
    classBody,
    "return FeishuStreamingSession;",
  ].join("\n"));
  const S = factory();
  const s = new S({ im: { message: { delete: async () => ({ code: 0 }) } } }, { domain: "d" }, () => {}, () => {});
  s.state = { cardId: "C1", sequence: 1, currentText: "", sentText: "", hasNote: false };
  return s;
}

// ---- A: sequence / uuid monotonicity -------------------------------------
{
  const s = makeSession();
  const calls = [];
  s.requestCardKit = async (path, operation, method, bodyFn) => {
    const b = bodyFn();
    calls.push({ path, operation, method, sequence: b.sequence, uuid: b.uuid });
    return { code: 0 };
  };
  await Promise.all([
    s.writeCardContent("answer body", false, () => {}),
    s.updateProgress("<font>status</font>"),
    s.updateDetails("**cmd**\n- read"),
  ]);
  const seqs = calls.map((c) => c.sequence);
  const uuids = calls.map((c) => c.uuid);
  ok("A1 concurrent writes use strictly increasing sequence numbers",
    seqs.every((v, i) => i === 0 || v > seqs[i - 1]), "seqs=" + JSON.stringify(seqs));
  ok("A2 concurrent writes use unique uuids",
    new Set(uuids).size === uuids.length, "uuids=" + JSON.stringify(uuids));
  console.log("   [detail] writes:", JSON.stringify(calls.map((c) => ({ p: c.path, op: c.operation, seq: c.sequence, uuid: c.uuid }))));
}

// ---- B: replace blocked -> streaming update with a NON-extending text ----
{
  const s = makeSession();
  s.state = { cardId: "C2", sequence: 1, currentText: "", sentText: "", hasNote: false };
  const calls = [];
  let failReplace = true;
  s.requestCardKit = async (path, operation, method, bodyFn) => {
    const b = bodyFn();
    calls.push({ path, operation, seq: b.sequence, uuid: b.uuid });
    if (failReplace && path.endsWith("/elements/content")) {
      const err = new Error("boom");
      err.httpStatus = 500;
      err.retryable = true;
      throw err;
    }
    return { code: 0 };
  };
  await s.writeCardContent("first answer", true, () => {});
  await s.writeCardContent("second answer", true, () => {});
  ok("B1 replace path blocked after 2 replace failures", s.contentReplaceBlocked === true,
    `contentReplaceBlocked=${s.contentReplaceBlocked} replaceFailures=${s.contentReplaceFailures}`);
  console.log("   [detail] B calls:", JSON.stringify(calls.map((c) => ({ p: c.path, op: c.operation, seq: c.seq }))));

  // B2: after the replace path is blocked, a NON-extending text is written through
  // the streaming endpoint (append semantics) -> the card shows old+new glued.
  failReplace = false;
  await s.writeCardContent("short", true, () => {});
  const last = calls[calls.length - 1];
  ok("B2 a non-extending text falls back to the streaming endpoint after replace is blocked",
    last.path.endsWith("/elements/content/content"),
    "path=" + last.path + " op=" + last.operation);
  console.log("   [detail] B2 fallback write:", JSON.stringify({ path: last.path, op: last.operation, body: last.body }));
}

// ---- C: closeWithResult when the final content write fails ----------------
{
  const s = makeSession();
  s.state = { cardId: "C3", sequence: 1, currentText: "partial answer", sentText: "partial answer", hasNote: false };
  s.requestCardKit = async () => {
    const err = new Error("boom 500");
    err.httpStatus = 500;
    err.retryable = true;
    throw err;
  };
  let closeError;
  let closeResult;
  try {
    closeResult = await s.closeWithResult("the complete final answer", {
      statusLine: "<font color='green'>done</font>",
      detailsElement: "empty",
    });
  } catch (error) {
    closeError = error;
  }
  const res = closeError?.deliveryResult ?? closeResult;
  console.log("   [detail] C deliveryResult:", JSON.stringify(res));
  ok("C1 close reports visibleReplySent=true (partial answer already on card)",
    res?.visibleReplySent === true, "visibleReplySent=" + res?.visibleReplySent);
  ok("C2 final answer text is reported, not silently dropped",
    typeof res?.content === "string" && res.content.length > 0, "content=" + JSON.stringify(res?.content));
  ok("C3 a failed final write is flagged finalTextAccepted:false",
    closeError !== undefined && res?.finalTextAccepted === false, "finalTextAccepted=" + res?.finalTextAccepted);
  console.log("   [detail] C contentWriteBlocked=", s.contentWriteBlocked, "failures=", s.contentWriteFailures);
}

const failed = results.filter((v) => !v).length;
console.log(`\n${results.length - failed} passed, ${failed} failed`);
