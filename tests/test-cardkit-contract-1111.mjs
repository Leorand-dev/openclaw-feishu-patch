// v5.4 CardKit API contract: a STRICT fake backend (element existence, streaming_mode,
// 10 req/s per-card budget) that the patch must satisfy.
// Self-skips on bundles that predate v5.3 (no __feishuNoticeBusV2) or v5.4 (no withWriteDeadline).
import { loadBundle, makeCounter, extractClass, cardJsonBudget, numericConst, normalizeCardKitArgs } from "./_harness.mjs";

const src = loadBundle();
const { ok, finish } = makeCounter();

if (!src.includes('const FEISHU_NOTICE_BUS_KEY = "__feishuNoticeBusV2";')) {
  console.log("SKIP  v5.4 cardkit contract suite (bundle predates v5.3 notice bus)");
  process.exit(0);
}
if (!src.includes("const withWriteDeadline = ")) {
  console.log("SKIP  v5.4 cardkit contract suite (bundle predates the v5.4 element write deadline)");
  process.exit(0);
}

const classSrc = extractClass(src, "var FeishuStreamingSession = class {");
const helperStart = src.indexOf("/** CardKit codes that mean this card's streaming window is already over. */");
const helperEnd = src.indexOf("const delayMs = ", helperStart);
if (helperStart < 0 || helperEnd < 0) throw new Error("cardkit error helpers not found");
const cardKitHelpers = src.slice(helperStart, helperEnd);

const redStart = src.indexOf("const TOOL_DETAIL_MAX_CHARS =");
const redEnd = src.indexOf("const escapeCardHtml = ", redStart);
if (redStart < 0 || redEnd < 0) throw new Error("redaction helpers not found");
const redaction = src.slice(redStart, src.indexOf("\n", redEnd));

const busStart = src.indexOf("// ---- v5.3 unified outbound-notice bus");
const busEnd = src.indexOf("const feishuNoticeBus = globalThis[FEISHU_NOTICE_BUS_KEY]", busStart);
if (busStart < 0 || busEnd < 0) throw new Error("notice bus block not found");
const busBlock = src.slice(busStart, src.indexOf("\n", busEnd));

const deadlineStart = src.indexOf("const withWriteDeadline = ");
const deadlineHelper = src.slice(deadlineStart, src.indexOf("\n});", deadlineStart) + 4);

const Sandbox = new Function([
  "const STREAMING_UPDATE_THROTTLE_MS = 250;",
  "const STREAMING_SIGNIFICANT_DELTA_CHARS = 18;",
  "const STREAMING_CLOSED_ERROR = /\\(code=(200850|300309)\\)$/;",
  "const CARD_WRITE_RETRY_MAX_ATTEMPTS = 3;",
  "const CARD_WRITE_RETRY_BASE_DELAY_MS = 1;",
  "const CARD_CONTENT_REPLACE_MAX_FAILURES = 2;",
  "const CARD_CONTENT_WRITE_MAX_FAILURES = 3;",
  "const CARD_CONTENT_WRITE_COOLDOWN_MS = 15e3;",
  "const CARD_CONTENT_REPLACE_COOLDOWN_MS = 15e3;",
  `const CARD_ANSWER_MAX_BYTES = ${numericConst(src, "CARD_ANSWER_MAX_BYTES", 26e3)};`,
  cardKitHelpers,
  cardJsonBudget(src),
  redaction,
  busBlock,
  "const delayMs = async () => {};",
  deadlineHelper,
  // The real bundle ships 15e3; the sandbox keeps it small so a hung write is observable.
  "const CARD_ELEMENT_WRITE_DEADLINE_MS = 25;",
  "const assertSuccessfulCardKitResponse = async () => {};",
  "const cancelUnreadResponseBody = () => {};",
  "const resolveFeishuCardTemplate = (value) => value;",
  "const sendFeishuMessage = async () => ({ code: 0, data: { message_id: 'm1' } });",
  "const readProviderJsonResponse = async () => ({ code: 0, data: { card_id: 'c1' } });",
  "const readFeishuJsonResponse = async () => ({ code: 0, data: { card_id: 'c1' } });",
  "const createFeishuReplyDeliveryResult = (params) => ({ visibleReplySent: params.visibleReplySent === true, ...(params.content === void 0 ? {} : { content: params.content }), kind: params.kind });",
  "const createFeishuPartialReplyDeliveryError = (cause, result) => { const error = cause instanceof Error ? cause : new Error(String(cause)); error.result = result; error.deliveryResult = result; return error; };",
  "const getToken = async () => 'token';",
  "const getCardTokens = () => () => Promise.resolve({ token: 'token', expiresAt: 0 });",
  "const createManagedMessageAttempt = (_client, fn) => async () => fn();",
  "const resolveApiBase = () => '';",
  "const fetchWithSsrFGuard = async () => ({ response: {}, release: async () => {} });",
  "const sliceUtf16Safe = (value, start, end) => value.slice(start, end);",
  "const truncateSummary = (value, max = 50) => String(value ?? '').slice(0, max);",
  "const shouldPushStreamingUpdate = () => true;",
  "const isStreamingContentExtension = (previousText, nextText) => !previousText || nextText.startsWith(previousText);",
  classSrc,
  "return { FeishuStreamingSession, isRetryableCardKitError, isStreamingClosedError };"
].join("\n"));
const { FeishuStreamingSession: StreamingSession } = new Sandbox();

const client = { im: { message: { create: async () => ({ code: 0, data: { message_id: "m1" } }), delete: async () => ({ code: 0 }) } } };

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// ---------------------------------------------------------------------------
// Strict CardKit backend.
//  - tracks which elements exist on the card and the card's streaming_mode
//  - rejects a content update / whole-element replace for a missing element
//  - rejects a content update while streaming_mode === false (the card must be reopened)
//  - enforces a rolling 10 requests / second per-card budget (feishuCode 99991400)
//  - records every operation, including the rejected ones
// Time is a virtual clock: each request costs `latencyMs`, and a test advances it
// explicitly between phases, so the budget is deterministic instead of wall-clock flaky.
// ---------------------------------------------------------------------------
const ELEMENT_PATH = /^\/([^/]+)\/elements\/([^/]+)(\/content)?$/;
const SETTINGS_PATH = /^\/([^/]+)\/settings$/;

const elementNotFound = (elementId, what) => {
  const error = new Error(`${what} card element ${elementId} failed: element not found (code=230001)`);
  error.feishuCode = 230001;
  error.httpStatus = 404;
  error.retryable = false;
  return error;
};
const streamingClosed = (elementId) => {
  const error = new Error(`Update card element ${elementId} failed: ErrMsg: streaming mode is closed; (code=200850)`);
  error.feishuCode = 200850;
  return error;
};
const rateLimited = () => {
  const error = new Error("CardKit request rejected: too many requests (code=99991400)");
  error.feishuCode = 99991400;
  error.httpStatus = 429;
  return error;
};

function makeBackend({ cardId = "c1", budget = 10, windowMs = 1000, latencyMs = 5, realDelayMs = 0, rejectContent = [], hangElements = [], selfTest = false } = {}) {
  const elements = new Set();
  const window = [];
  const env = {
    cardId,
    selfTest,
    ops: [],
    rateLimitErrors: 0,
    maxInWindow: 0,
    streamingMode: true,
    clock: 0,
    rejectContent: new Set(rejectContent),
    hangElements: new Set(hangElements),
    failNextClose: false,
    advance(ms) { env.clock += ms; },
    has: (elementId) => elements.has(elementId),
    request: async (...kitArgs) => {
  const [path, operation, method, body] = normalizeCardKitArgs(kitArgs);
      const payload = typeof body === "function" ? body() : body;
      env.clock += latencyMs;
      const op = { path, operation, method, payload, streamingModeAtCall: env.streamingMode, accepted: false, error: null, elementId: null, kind: "other" };
      env.ops.push(op);
      // ---- per-card rate budget ----
      const stamp = env.clock;
      while (window.length && stamp - window[0] >= windowMs) window.shift();
      if (window.length >= budget) {
        env.rateLimitErrors += 1;
        op.kind = "rate-limited";
        op.error = rateLimited();
        throw op.error;
      }
      window.push(stamp);
      env.maxInWindow = Math.max(env.maxInWindow, window.length);
      if (realDelayMs) await sleep(realDelayMs);

      if (path === "" && method === "POST") {
        const card = JSON.parse(payload.data);
        const collect = (list) => {
          for (const element of list ?? []) {
            if (element?.element_id) elements.add(element.element_id);
            collect(element?.elements);
            for (const column of element?.columns ?? []) collect(column?.elements);
          }
        };
        collect(card?.body?.elements);
        env.streamingMode = card?.config?.streaming_mode === true;
        op.kind = "create";
        op.accepted = true;
        return { code: 0, data: { card_id: cardId } };
      }

      const settings = path.match(SETTINGS_PATH);
      if (settings && method === "PATCH") {
        op.kind = "settings";
        const config = JSON.parse(payload.settings).config ?? {};
        if (operation === "close" && env.failNextClose) {
          env.failNextClose = false;
          const error = new Error("Update card settings failed: upstream unavailable");
          error.httpStatus = 503;
          op.error = error;
          throw error;
        }
        if (typeof config.streaming_mode === "boolean") env.streamingMode = config.streaming_mode;
        op.accepted = true;
        return { code: 0 };
      }

      const element = path.match(ELEMENT_PATH);
      if (element) {
        const elementId = element[2];
        const isContent = element[3] === "/content";
        op.elementId = elementId;
        op.kind = method === "DELETE" ? "delete" : isContent ? "content-update" : "element-replace";
        if (!elements.has(elementId)) {
          op.error = elementNotFound(elementId, method === "DELETE" ? "Delete" : isContent ? "Update" : "Replace");
          throw op.error;
        }
        if (isContent && method === "PUT") {
          if (env.hangElements.has(elementId)) await new Promise(() => {});
          if (!env.streamingMode) {
            op.error = streamingClosed(elementId);
            throw op.error;
          }
          if (env.rejectContent.has(elementId)) {
            const error = new Error(`Update card element ${elementId} failed: element content rejected (code=230002)`);
            error.feishuCode = 230002;
            error.httpStatus = 400;
            error.retryable = false;
            op.error = error;
            throw error;
          }
        }
        if (method === "DELETE") elements.delete(elementId);
        op.accepted = true;
        return { code: 0 };
      }

      const error = new Error(`Unexpected CardKit request: ${method} ${path}`);
      op.error = error;
      throw error;
    }
  };
  return env;
}

function makeSession(backend) {
  const session = new StreamingSession(client, { domain: "feishu", appId: "a", appSecret: "s" }, () => {});
  session.requestCardKit = backend.request;
  return session;
}

const envs = [];
function makeEnv(options) {
  const backend = makeBackend(options);
  envs.push(backend);
  return { backend, session: makeSession(backend), ops: backend.ops, cardId: backend.cardId };
}

/** Accepted content updates for one element, in call order (optionally from an op index). */
const writes = (env, elementId, from = 0) => env.ops.slice(from)
  .filter((op) => op.kind === "content-update" && op.elementId === elementId && op.accepted)
  .map((op) => op.payload.content);
/** Every attempt (accepted or rejected) of one kind for one element. */
const attempts = (env, kind, elementId, from = 0) => env.ops.slice(from).filter((op) => op.kind === kind && (elementId === void 0 || op.elementId === elementId));
const settingsModes = (env) => env.ops.filter((op) => op.kind === "settings").map((op) => JSON.parse(op.payload.settings).config?.streaming_mode);
const creates = (env) => env.ops.filter((op) => op.kind === "create").length;

// ---- the fake itself is strict (self-test) ---------------------------------
{
  const env = makeEnv({ cardId: "cfake", selfTest: true });
  await env.session.start("chat1", "chat_id", {});
  const reject = async (...kitArgs) => {
  const [path, operation, method, body] = normalizeCardKitArgs(kitArgs);
    try {
      await env.backend.request(path, operation, method, body);
      return null;
    } catch (error) {
      return error;
    }
  };
  ok("v5.4 the fake rejects a content update for a missing element",
    (await reject("/cfake/elements/ghost/content", "element-update", "PUT", { content: "x" }))?.feishuCode === 230001);
  ok("v5.4 the fake rejects a whole-element replace for a missing element",
    (await reject("/cfake/elements/ghost", "element-replace", "PUT", { element: "{}" }))?.feishuCode === 230001);
  ok("v5.4 the fake tracks the elements the card was created with",
    env.backend.has("content") && env.backend.has("progress") && env.backend.has("notice") && env.backend.has("divider") && env.backend.has("detailspanel") && env.backend.has("detailspanel_body"));
  await env.backend.request("/cfake/settings", "close", "PATCH", { settings: JSON.stringify({ config: { streaming_mode: false } }) });
  ok("v5.4 the fake rejects a content update while streaming_mode is false",
    (await reject("/cfake/elements/notice/content", "element-update", "PUT", { content: "x" }))?.feishuCode === 200850);
  env.backend.advance(1100);
  let limited = null;
  for (let i = 0; i < 11; i += 1) {
    const error = await reject("/cfake/elements/notice/content", "element-update", "PUT", { content: `x${i}` });
    if (error?.feishuCode === 99991400) limited = error;
  }
  ok("v5.4 the fake enforces the 10 requests/second per-card budget", limited !== null && env.backend.maxInWindow === 10);
}

// ---- a notice on a live card ------------------------------------------------
{
  const env = makeEnv({ cardId: "clive" });
  await env.session.start("chat1", "chat_id", {});
  await env.session.updateProgress("<font color='grey'>⏳ 3 个工具</font>");
  const before = env.ops.length;
  const sent = await env.session.appendNotice("cron: nightly backup finished");
  ok("v5.4 a notice on a live card is accepted", sent === true);
  ok("v5.4 a live notice is exactly one content update on the notice element",
    writes(env, "notice").length === 1 && writes(env, "notice")[0].includes("nightly backup") && env.ops.length === before + 1);
  ok("v5.4 a live notice never replaces the notice element", attempts(env, "element-replace", "notice").length === 0);
  ok("v5.4 a live notice never inserts a second card", creates(env) === 1);
  ok("v5.4 a live notice leaves the progress element untouched",
    env.ops.slice(before).every((op) => op.elementId !== "progress") && writes(env, "progress").length === 1);
  ok("v5.4 the live notice write ran with streaming_mode enabled",
    attempts(env, "content-update", "notice").every((op) => op.streamingModeAtCall === true && op.accepted));
}

// ---- a notice on a closed card ---------------------------------------------
{
  const env = makeEnv({ cardId: "cclosed" });
  await env.session.start("chat1", "chat_id", {});
  await env.session.update("final answer text");
  await env.session.closeWithResult("final answer text");
  ok("v5.4 the closed card really is closed before the notice", env.backend.streamingMode === false);
  env.backend.advance(1100);
  const sent = await env.session.appendNotice("notice after close");
  const reopenIndex = env.ops.findIndex((op) => op.kind === "settings" && JSON.parse(op.payload.settings).config?.streaming_mode === true);
  const writeIndex = env.ops.findIndex((op) => op.kind === "content-update" && op.elementId === "notice" && op.accepted);
  ok("v5.4 a notice on a closed card is accepted", sent === true);
  ok("v5.4 the closed card is reopened before the notice write", reopenIndex >= 0 && writeIndex > reopenIndex);
  ok("v5.4 the reopened notice is exactly one accepted content update", writes(env, "notice").length === 1 && writes(env, "notice")[0].includes("notice after close"));
  const noticeAttempts = attempts(env, "content-update", "notice");
  ok("v5.4 the notice write never bypassed the closed streaming window",
    noticeAttempts.length === 2 && noticeAttempts[0].streamingModeAtCall === false && noticeAttempts[0].accepted === false
    && noticeAttempts[1].streamingModeAtCall === true && noticeAttempts[1].accepted === true);
  ok("v5.4 the card is closed again after the notice",
    env.backend.streamingMode === false && settingsModes(env).at(-1) === false && env.session.isActive() === false);
  ok("v5.4 the notice on a closed card does not create a second card", creates(env) === 1);
}

// ---- the whole-element replace fallback is notice-only ----------------------
{
  const env = makeEnv({ cardId: "cfallback", rejectContent: ["notice", "progress"] });
  await env.session.start("chat1", "chat_id", {});
  const progressSent = await env.session.updateProgress("<font color='grey'>⏳ 1 个工具</font>");
  ok("v5.4 a failing progress update produces no second request",
    progressSent === false && attempts(env, "content-update", "progress").length === 1 && attempts(env, "element-replace", "progress").length === 0);
  const sent = await env.session.appendNotice("notice that needs the fallback");
  const replaces = attempts(env, "element-replace", "notice");
  ok("v5.4 a failing notice content update falls back to a whole-element replace",
    sent === true && attempts(env, "content-update", "notice").length === 1 && replaces.length === 1 && replaces[0].accepted);
  ok("v5.4 the notice replace payload is a whole markdown element",
    replaces.length === 1 && JSON.parse(replaces[0].payload.element).element_id === "notice" && String(JSON.parse(replaces[0].payload.element).content).includes("needs the fallback"));
  ok("v5.4 the replace fallback is never used for another element",
    env.ops.filter((op) => op.kind === "element-replace" && op.elementId !== "notice").length === 0);
  ok("v5.4 the fallback still respects the 10 req/s budget", env.backend.rateLimitErrors === 0);
}

// ---- a burst of panel writes coalesces -------------------------------------
{
  const env = makeEnv({ cardId: "cburst", realDelayMs: 5 });
  await env.session.start("chat1", "chat_id", {});
  const texts = ["row 1", "row 2", "row 3", "row 4", "row 5"];
  await Promise.all(texts.map((text) => env.session.updateDetails(text)));
  const panelAttempts = attempts(env, "content-update", "detailspanel_body");
  ok("v5.4 a burst of 5 panel writes coalesces into at most 2 requests", panelAttempts.length >= 1 && panelAttempts.length <= 2);
  ok("v5.4 the last panel text wins", writes(env, "detailspanel_body").at(-1) === "row 5");
  ok("v5.4 every coalesced panel write targets the nested panel body",
    env.ops.filter((op) => op.kind === "content-update").every((op) => op.elementId === "detailspanel_body"));
  ok("v5.4 the coalesced burst stays inside the per-card budget", env.backend.rateLimitErrors === 0 && env.backend.maxInWindow <= 10);
}

// ---- an expired card and a discarded card never write -----------------------
{
  const env = makeEnv({ cardId: "cexpired" });
  await env.session.start("chat1", "chat_id", {});
  env.session.markStreamingExpired(new Error("card streaming timeout"));
  const before = env.ops.length;
  const notice = await env.session.appendNotice("notice after expiry");
  await env.session.updateProgress("<font color='grey'>⏳ 1 个工具</font>");
  await env.session.update("late token");
  const continued = await env.session.continueClosed("late answer");
  ok("v5.4 no request is made after markStreamingExpired()",
    notice === false && continued === null && env.ops.length === before);
}
{
  const env = makeEnv({ cardId: "cdiscard" });
  await env.session.start("chat1", "chat_id", {});
  await env.session.update("draft");
  await env.session.discard();
  const before = env.ops.length;
  const notice = await env.session.appendNotice("notice after discard");
  await env.session.updateProgress("<font color='grey'>⏳ 1 个工具</font>");
  const continued = await env.session.continueClosed("late answer");
  ok("v5.4 no request is made after a discard",
    notice === false && continued === null && env.ops.length === before);
}

// ---- continueClosed --------------------------------------------------------
{
  const env = makeEnv({ cardId: "ccontinue" });
  await env.session.start("chat1", "chat_id", {});
  await env.session.update("delivered answer");
  await env.session.closeWithResult("delivered answer");
  env.backend.advance(1100);
  const mark = env.ops.length;
  const result = await env.session.continueClosed("a completely different answer");
  const content = writes(env, "content", mark).at(-1) ?? "";
  ok("v5.4 continueClosed writes the content element exactly once",
    writes(env, "content", mark).length === 1 && result?.visibleReplySent === true);
  ok("v5.4 continueClosed keeps the previously delivered text", content.includes("delivered answer"));
  ok("v5.4 a non-extending answer is appended as a labelled supplement",
    content.includes("补充") && content.indexOf("delivered answer") < content.indexOf("a completely different answer"));
  ok("v5.4 continueClosed never creates a second card", creates(env) === 1);
  ok("v5.4 continueClosed closes the card again",
    env.backend.streamingMode === false && settingsModes(env).at(-1) === false && env.session.isActive() === false);
  ok("v5.4 continueClosed stayed inside the per-card budget", env.backend.rateLimitErrors === 0);
}

// ---- recloseAfterReopen retries a transient close failure -------------------
{
  const env = makeEnv({ cardId: "creclose" });
  await env.session.start("chat1", "chat_id", {});
  await env.session.update("answer");
  await env.session.closeWithResult("answer");
  env.backend.advance(1100);
  env.backend.failNextClose = true;
  const mark = env.ops.length;
  const sent = await env.session.appendNotice("notice after a flaky close");
  const closes = env.ops.slice(mark).filter((op) => op.kind === "settings" && op.operation === "close");
  ok("v5.4 recloseAfterReopen retries a retryable close failure",
    sent === true && closes.length === 2 && closes[0].accepted === false && closes[0].error?.httpStatus === 503 && closes.at(-1).accepted === true);
  ok("v5.4 the card still ends closed after the retry",
    env.backend.streamingMode === false && env.session.isActive() === false);
}

// ---- a hung element write must not stall the card ---------------------------
{
  const env = makeEnv({ cardId: "chung", hangElements: ["notice"] });
  await env.session.start("chat1", "chat_id", {});
  const started = Date.now();
  const sent = await env.session.appendNotice("slow notice");
  ok("v5.4 a hung notice write is bounded by the element write deadline",
    sent === false && Date.now() - started < 2000 && attempts(env, "content-update", "notice").length === 1);
  ok("v5.4 the bundle ships a 15s element write deadline", src.includes("const CARD_ELEMENT_WRITE_DEADLINE_MS = 15e3;"));
}

// ---- global contract --------------------------------------------------------
{
  // The fake's own self-test deliberately violates the contract; the sweep covers the
  // scenarios that exercise the patch.
  const swept = envs.filter((env) => !env.selfTest);
  const all = swept.flatMap((env) => env.ops);
  ok("v5.4 normal operation never observes a 99991400 rate-limit error",
    swept.every((env) => env.rateLimitErrors === 0) && all.every((op) => op.error?.feishuCode !== 99991400));
  ok("v5.4 no content update was ever accepted while streaming_mode was false",
    all.filter((op) => op.kind === "content-update" && op.accepted).every((op) => op.streamingModeAtCall === true));
  ok("v5.4 no request targeted an element the card does not have",
    all.filter((op) => op.elementId !== null && op.error?.feishuCode === 230001).length === 0);
  ok("v5.4 every whole-element replace stayed on an existing element",
    all.filter((op) => op.kind === "element-replace").every((op) => op.accepted === true));
  ok("v5.4 the per-card budget was never exceeded in any scenario", swept.every((env) => env.maxInWindow <= 10));
}

finish("v5.4 CardKit API contract");
