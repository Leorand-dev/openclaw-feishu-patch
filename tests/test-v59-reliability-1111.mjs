// v5.9 reliability suite — failure injection for the paths that used to report success
// while losing content: a page that cannot be written, a reopened card that cannot be
// closed again, an interleaved notice/finalisation, a retried breaker code and a card
// budget measured on raw text instead of the serialised element.
// Self-skips on bundles that predate the v5.9 change set.
import { loadBundle, makeCounter, extractClass, extractArrow, extractAsyncArrow, cardJsonBudget, numericConst, normalizeCardKitArgs } from "./_harness.mjs";

const src = loadBundle();
const { ok, finish } = makeCounter();

const hasV59 = src.includes("enqueueSessionOp(run) {");
const hasJsonBudget = src.includes("const cardContentJsonBytes = ");
const hasNotice = src.includes('const FEISHU_NOTICE_BUS_KEY = "__feishuNoticeBusV2";');
const hasPaging = src.includes("const breakAnswerPage = async");

if (!hasV59) {
  console.log("SKIP  v5.9 reliability suite (bundle predates the v5.9 change set)");
  process.exit(0);
}

// ------------------------------------------------------------------ static contract
ok("v5.9 a page that could not be written never advances the offset",
  !hasPaging || src.includes("if (!pageClosed) return false;"));
ok("v5.9 a failed re-close is never reported as delivered",
  !hasNotice || src.includes("const reclosed = await this.recloseAfterReopen();"));
ok("v5.9 the turn cleanup releases the heartbeat and the block-idle timer",
  src.includes('if (typeof stopToolHeartbeat === "function") stopToolHeartbeat();')
  && src.includes("clearTimeout(blockIdleGraceTimer);"));
ok("v5.9 the card entry points are serialised on one chain",
  src.includes("return this.enqueueSessionOp(() => this.closeWithResultNow(finalText, options));")
  && src.includes("return this.enqueueSessionOp(() => this.deleteElementForcedNow(elementId));"));

// ------------------------------------------------------------- session-level sandbox
const classSrc = extractClass(src, "var FeishuStreamingSession = class {");
const helperStart = src.indexOf("/** CardKit codes that mean this card's streaming window is already over. */");
const helperEnd = src.indexOf("const delayMs = ", helperStart);
if (helperStart < 0 || helperEnd < 0) throw new Error("cardkit error helpers not found");
const cardKitHelpers = src.slice(helperStart, helperEnd);

const redStart = src.indexOf("const TOOL_DETAIL_MAX_CHARS =");
const redEnd = src.indexOf("const escapeCardHtml = ", redStart);
const redaction = redStart < 0 || redEnd < 0 ? "" : src.slice(redStart, src.indexOf("\n", redEnd));

const deadlineStart = src.indexOf("const withWriteDeadline = ");
const deadlineHelper = deadlineStart < 0 ? "" : src.slice(deadlineStart, src.indexOf("\n});", deadlineStart) + 4);

const busStart = src.indexOf("// ---- v5.3 unified outbound-notice bus");
const busEnd = src.indexOf("const feishuNoticeBus = globalThis[FEISHU_NOTICE_BUS_KEY]", busStart);
const busBlock = !hasNotice || busStart < 0 || busEnd < 0 ? "" : src.slice(busStart, src.indexOf("\n", busEnd));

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
  `const CARD_ANSWER_MAX_BYTES = ${numericConst(src, "CARD_ANSWER_MAX_BYTES", 24e3)};`,
  cardKitHelpers,
  cardJsonBudget(src),
  redaction,
  busBlock,
  "const delayMs = async () => {};",
  deadlineHelper,
  "const CARD_ELEMENT_WRITE_DEADLINE_MS = 25;",
  "const assertSuccessfulCardKitResponse = async () => {};",
  "const cancelUnreadResponseBody = () => {};",
  "const resolveFeishuCardTemplate = (value) => value;",
  "const requestFeishuApi = async (fn) => await fn();",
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
  "return { FeishuStreamingSession, isRetryableCardKitError, isStreamingClosedError, cardContentJsonBytes };"
].join("\n"));
const { FeishuStreamingSession: StreamingSession, isRetryableCardKitError, cardContentJsonBytes } = new Sandbox();

const client = { im: { message: { create: async () => ({ code: 0, data: { message_id: "m1" } }), delete: async () => ({ code: 0 }) } } };

function makeSession() {
  const control = { failClose: false };
  const session = new StreamingSession(client, { domain: "feishu", appId: "a", appSecret: "s" }, () => {});
  session.requestCardKit = async (...kitArgs) => {
  const [path, operation, method, body] = normalizeCardKitArgs(kitArgs);
    const payload = typeof body === "function" ? body() : body;
    if (path === "" && method === "POST") return { code: 0, data: { card_id: "c1" } };
    if (path.endsWith("/settings") && method === "PATCH") {
      const config = JSON.parse(payload.settings).config;
      if (config.streaming_mode === false && control.failClose) throw new Error("Close streaming card failed: gateway refused");
      return { code: 0 };
    }
    return { code: 0 };
  };
  return { session, control };
}

// ---- rate limiting: breaker codes must fail fast --------------------------------------
ok("v5.9 a Feishu breaker code is never retried",
  isRetryableCardKitError({ feishuCode: 99991400 }) === false
  && isRetryableCardKitError({ feishuCode: 99991403 }) === false
  && isRetryableCardKitError({ feishuCode: 429 }) === false);
ok("v5.9 HTTP 429 is never retried", isRetryableCardKitError({ httpStatus: 429 }) === false);
ok("v5.9 transient failures stay retryable",
  isRetryableCardKitError({ httpStatus: 500 }) === true && isRetryableCardKitError({ httpStatus: 408 }) === true);
ok("v5.9 the body-code path marks breaker codes terminal", src.includes("error.retryable = false;"));

// ---- serialisation --------------------------------------------------------------------
{
  const { session } = makeSession();
  await session.start("chat1", "chat_id", {});
  const order = [];
  const tick = () => new Promise((resolve) => setTimeout(resolve, 5));
  const first = session.enqueueSessionOp(async () => { order.push("a1"); await tick(); order.push("a2"); });
  const second = session.enqueueSessionOp(async () => { order.push("b1"); await tick(); order.push("b2"); });
  await Promise.all([first, second]);
  ok("v5.9 two card operations never interleave", order.join(",") === "a1,a2,b1,b2");
  const rejected = await session.enqueueSessionOp(async () => { throw new Error("boom"); }).then(() => false, () => true);
  const afterRejection = await session.enqueueSessionOp(async () => "ok");
  ok("v5.9 a rejected operation does not break the chain", rejected === true && afterRejection === "ok");
}

// ---- a reopened card that cannot be closed again --------------------------------------
if (hasNotice) {
  const { session, control } = makeSession();
  await session.start("chat1", "chat_id", {});
  await session.closeWithResult("answer");
  const bufferedBefore = session.noticeLines?.length ?? 0;
  control.failClose = true;
  const sent = await session.appendNotice("cron: nightly backup finished");
  ok("v5.11 a notice written before a failed re-close is reported as delivered", sent === true);
  ok("v5.11 the delivered notice stays in the buffer", (session.noticeLines?.length ?? 0) === bufferedBefore + 1);
  ok("v5.9 the session does not stay open after a failed re-close", session.state === null && session.closed === true);

  const late = makeSession();
  await late.session.start("chat1", "chat_id", {});
  await late.session.closeWithResult("answer");
  late.control.failClose = true;
  const continued = await late.session.continueClosed("late answer", {});
  ok("v5.11 a late answer written before a failed re-close is still delivered", continued?.visibleReplySent === true);

  const healthy = makeSession();
  await healthy.session.start("chat1", "chat_id", {});
  await healthy.session.closeWithResult("answer");
  const delivered = await healthy.session.continueClosed("late answer", {});
  ok("v5.9 a late answer that can be closed again is still continued", delivered?.visibleReplySent === true);
}

// ---- the card budget is a JSON budget -------------------------------------------------
if (hasJsonBudget && hasNotice) {
  const budget = numericConst(src, "CARD_ANSWER_MAX_BYTES", 24e3);
  const quoteHeavy = '"'.repeat(Math.floor(budget / 2));
  ok("v5.9 a quote-heavy answer is measured on the serialised element",
    cardContentJsonBytes(quoteHeavy) > budget && Buffer.byteLength(quoteHeavy, "utf8") < budget);
  const { session } = makeSession();
  await session.start("chat1", "chat_id", {});
  await session.closeWithResult("answer");
  const refused = await session.continueClosed(quoteHeavy, {});
  ok("v5.9 an answer that only fits as raw text is refused", refused === null);
}

// ---- a page that cannot be written ----------------------------------------------------
if (hasPaging) {
  const pageMaxBytes = numericConst(src, "ANSWER_PAGE_MAX_BYTES", 20e3);
  const pageMaxCount = Number((src.match(/const ANSWER_PAGE_MAX_COUNT = (\d+);/) || [])[1] ?? 3);
  const pageTextFn = extractArrow(src, "answerPageText");
  const pageCutFn = extractArrow(src, "fitAnswerPageCut");
  const breakFn = extractAsyncArrow(src, "breakAnswerPage");
  const ensureFn = extractAsyncArrow(src, "ensureAnswerPaging");
  const makePagingBox = (sessionFactory) => new Function(`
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
    const written = [];
    const params = { runtime: { log: () => {}, error: () => {} } };
    const account = { accountId: "acc" };
    const responsePrefixContextProvider = () => undefined;
    const resolveCardNote = () => "note";
    const formatProgressLine = (line) => line;
    const buildDetailsElement = () => "details";
    const buildThinkingDetailsElement = () => "thinking";
    const buildDetailsContent = () => "";
    const answerPageBytes = (text) => cardContentJsonBytes(text);
    ${pageTextFn}
    ${pageCutFn}
    let streaming = ${sessionFactory};
    const startStreaming = () => { streaming = ${sessionFactory}; streamingStartPromise = null; };
    ${breakFn}
    ${ensureFn}
    return {
      run: ensureAnswerPaging,
      written: () => written,
      index: () => answerPageIndex,
      offset: () => answerPageOffset
    };
  `)();

  const bigAnswer = "行内容".repeat(12000) + "\nEND";

  const healthyBox = makePagingBox(`({ isActive: () => true, closeWithResult: async (text) => ({ visibleReplySent: true, content: text }), update: async (text) => { written.push(text); return true; } })`);
  const healthy = await healthyBox.run(bigAnswer);
  ok("v5.9 a healthy page break still advances", healthy === true && healthyBox.offset() > 0 && healthyBox.index() > 1);

  const failingBox = makePagingBox(`({ isActive: () => true, closeWithResult: async () => { throw new Error("page close failed"); }, update: async (text) => { written.push(text); return true; } })`);
  const failed = await failingBox.run(bigAnswer);
  ok("v5.9 a page that could not be written stops paging", failed === false);
  ok("v5.9 the unwritten page is not skipped", failingBox.offset() === 0 && failingBox.index() === 1);
  ok("v5.9 no partial page text was written", failingBox.written().length === 0);

  const undeliveredBox = makePagingBox(`({ isActive: () => true, closeWithResult: async () => ({ visibleReplySent: false }), update: async (text) => { written.push(text); return true; } })`);
  const undelivered = await undeliveredBox.run(bigAnswer);
  ok("v5.11 a page whose close resolved without delivery stops paging", undelivered === false);
  ok("v5.11 the undelivered page is not skipped", undeliveredBox.offset() === 0 && undeliveredBox.index() === 1);

  const partialBox = makePagingBox(`({ isActive: () => true, closeWithResult: async (text) => ({ visibleReplySent: true, content: text.slice(0, 8) }), update: async (text) => { written.push(text); return true; } })`);
  const partial = await partialBox.run(bigAnswer);
  ok("v5.11 a partially delivered page does not advance the offset", partial === false && partialBox.offset() === 0);
}

finish("v5.9 reliability");
