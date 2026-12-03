// Code-correctness probe #4: is the sequence REUSE (not just skipping) reachable?
//
// requestCardKit builds an object literal:
//     init: { method, headers: { Authorization: `Bearer ${token ?? await getToken(...)}` }, body: JSON.stringify(body()) }
// Object-literal properties evaluate in source order, so `headers` (which awaits
// getToken) is evaluated BEFORE `body: JSON.stringify(body())`. The body closure
// therefore reads `state.sequence` AFTER the token await, while the reservation
// `state.sequence += 1` happened BEFORE it.
//
// Compare deleteElementForced (line 1510), which captures the value locally:
//     const sequence = this.state.sequence += 1;   // correct
//
// This probe reproduces the real evaluation order and checks whether two
// concurrent element writes can emit the SAME sequence (and the SAME uuid).
import { loadBundle, extractClass } from "./_harness.mjs";

const src = loadBundle();
const results = [];
const ok = (name, pass, extra = "") => {
  results.push(pass);
  console.log(`${pass ? "PASS" : "FAIL"}  ${name}${extra ? "  | " + extra : ""}`);
};

const classBody = extractClass(src, "var FeishuStreamingSession = class {");

// Faithful stub of the real requestCardKit, including the header-before-body
// evaluation order and an async token lookup. It is installed on the INSTANCE
// after construction, so the class body keeps its own definition.
const REQUEST_STUB = `
function installRequestStub(session, tokenDelayMs) {
  session.requestCardKit = async function (path, operation, method, body, readResponse, token) {
    const init = {
      method,
      headers: {
        Authorization: \`Bearer \${token ?? await getToken(session.creds)}\`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(body())
    };
    session.__wire.push({ path, operation, method, body: init.body });
    return { code: 0 };
  };
}`;

const PREAMBLE = [
  "const STREAMING_UPDATE_THROTTLE_MS = 250;",
  "const STREAMING_SIGNIFICANT_DELTA_CHARS = 18;",
  "const CARD_WRITE_RETRY_MAX_ATTEMPTS = 3;",
  "const CARD_WRITE_RETRY_BASE_DELAY_MS = 1;",
  "const CARD_CONTENT_REPLACE_MAX_FAILURES = 2;",
  "const CARD_CONTENT_WRITE_MAX_FAILURES = 3;",
  "const CARD_CONTENT_WRITE_COOLDOWN_MS = 15e3;",
  "const CARD_IDLE_HOLD_MS = 8e3;",
  "const CARD_IDLE_HOLD_MAX_RENEWALS = 2;",
  "const PREWARM_STATUS_LINE = 'x';",
  "const STREAMING_CLOSED_ERROR = /\\(code=(200850|300309)\\)$/;",
  "const isStreamingClosedError = (e) => false;",
  "const isRetryableCardKitError = (e) => false;",
  "const delayMs = async () => {};",
  "const isStreamingContentExtension = (a, b) => !a || b.startsWith(a);",
  "const shouldPushStreamingUpdate = (a, b) => true;",
  "const assertSuccessfulCardKitResponse = (r, c, a) => r;",
  "const resolveApiBase = (d) => 'https://x';",
  "const resolveAllowedHostnames = (d) => ['x'];",
  "const getFeishuUserAgent = () => 'ua';",
  "const fetchWithSsrFGuard = async (o) => ({ response: {}, release: async () => {} });",
  "const truncateSummary = (t) => t;",
  "const createFeishuReplyDeliveryResult = (opts) => ({ visibleReplySent: false, content: '', ...(opts || {}) });",
  "const createFeishuPartialReplyDeliveryError = (cause, result) => { const e = new Error('partial'); e.deliveryResult = result; return e; };",
];

function makeFactory(tokenDelayMs) {
  const F = new Function([
    ...PREAMBLE,
    `const getToken = async () => { await new Promise(r => setTimeout(r, ${tokenDelayMs})); return 'tok'; };`,
    classBody,
    REQUEST_STUB,
    "return { S: FeishuStreamingSession, installRequestStub };",
  ].join("\n"));
  return F();
}

// ---- S4: two concurrent element writes through the real requestCardKit ----
{
  const { S, installRequestStub } = makeFactory(5);
  const s = new S({ im: { message: { delete: async () => ({ code: 0 }) } } }, { domain: "d" }, () => {}, () => {});
  s.state = { cardId: "C4", sequence: 1, currentText: "", sentText: "", hasNote: false };
  s.__wire = [];
  installRequestStub(s);

  // Two DIFFERENT elements written concurrently. writeElementContent serialises
  // through this.queue, so also try the un-queued path (putElement directly) that
  // closeWithResult uses.
  await Promise.all([
    s.putElement("progress", "element-update", "Update progress", (seq) => ({ content: "p", sequence: seq, uuid: `el_C4_${seq}` })),
    s.putElement("detailspanel_body", "element-update", "Update details", (seq) => ({ content: "d", sequence: seq, uuid: `el_C4_${seq}` })),
  ]);

  const seqs = s.__wire.map((w) => JSON.parse(w.body).sequence);
  const uuids = s.__wire.map((w) => JSON.parse(w.body).uuid);
  console.log("   [detail] wire:", JSON.stringify(s.__wire.map((w) => ({ p: w.path, seq: JSON.parse(w.body).sequence, uuid: JSON.parse(w.body).uuid }))));
  ok("S4-1 concurrent putElement calls must not reuse a sequence number",
    new Set(seqs).size === seqs.length, "seqs=" + JSON.stringify(seqs));
  ok("S4-2 concurrent putElement calls must not reuse a uuid",
    new Set(uuids).size === uuids.length, "uuids=" + JSON.stringify(uuids));
}

// ---- Control: the same scenario with a synchronous (cached) token ----
{
  const { S, installRequestStub } = new Function([
    ...PREAMBLE,
    "const getToken = async () => 'tok';",
    classBody,
    REQUEST_STUB,
    "return { S: FeishuStreamingSession, installRequestStub };",
  ].join("\n"))();
  const s = new S({ im: { message: { delete: async () => ({ code: 0 }) } } }, { domain: "d" }, () => {}, () => {});
  s.state = { cardId: "C5", sequence: 1, currentText: "", sentText: "", hasNote: false };
  s.__wire = [];
  installRequestStub(s);
  await Promise.all([
    s.putElement("progress", "element-update", "Update progress", (seq) => ({ content: "p", sequence: seq, uuid: `el_C5_${seq}` })),
    s.putElement("detailspanel_body", "element-update", "Update details", (seq) => ({ content: "d", sequence: seq, uuid: `el_C5_${seq}` })),
  ]);
  const seqs = s.__wire.map((w) => JSON.parse(w.body).sequence);
  console.log("   [detail] control wire seqs:", JSON.stringify(seqs));
  ok("S4-CONTROL: cached token path does not reuse sequences",
    new Set(seqs).size === seqs.length, "seqs=" + JSON.stringify(seqs));
}

// ---- The real production path: writeElementContent goes through this.queue ----
{
  const { S, installRequestStub } = makeFactory(5);
  const s = new S({ im: { message: { delete: async () => ({ code: 0 }) } } }, { domain: "d" }, () => {}, () => {});
  s.state = { cardId: "C6", sequence: 1, currentText: "", sentText: "", hasNote: false };
  s.__wire = [];
  installRequestStub(s);
  await Promise.all([
    s.writeElementContent("progress", "p"),
    s.writeElementContent("detailspanel_body", "d"),
  ]);
  const seqs = s.__wire.map((w) => JSON.parse(w.body).sequence);
  console.log("   [detail] queued wire seqs:", JSON.stringify(seqs));
  ok("S4-3 queued element writes must not reuse a sequence number",
    new Set(seqs).size === seqs.length, "seqs=" + JSON.stringify(seqs));
}

const failed = results.filter((v) => !v).length;
console.log(`\n${results.length - failed} passed, ${failed} failed`);
