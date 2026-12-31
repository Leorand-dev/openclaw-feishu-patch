// 2026.11.1 batch6 — CardKit session shape: content + progress + divider + details panel.
import { loadBundle, makeCounter, extractClass, cardJsonBudget, numericConst, normalizeCardKitArgs } from "./_harness.mjs";

const src = loadBundle();
const hasV4 = src.includes("const LAYOUT_V4 = true;");
const hasV41 = src.includes("lastContentWriteFailureAt");
const hasV53 = src.includes('const FEISHU_NOTICE_BUS_KEY = "__feishuNoticeBusV2";');
const { ok, finish } = makeCounter();

// Brace-balanced slice: independent of the upstream section-comment style that
// changed from `// <path>` to `//#region <path>` in 2026.11.2.
const classSrc = extractClass(src, "var FeishuStreamingSession = class {");

// The CardKit error classifiers are real code under test, not stubs.
const helperStart = src.indexOf("/** CardKit codes that mean this card's streaming window is already over. */");
const helperEnd = src.indexOf("const delayMs = ", helperStart);
if (helperStart < 0 || helperEnd < 0) throw new Error("cardkit error helpers not found");
const cardKitHelpers = src.slice(helperStart, helperEnd);
// v5.4: the soft write deadline only exists on v5.4+ bundles.
const deadlineStart = src.indexOf("const withWriteDeadline = ");
const deadlineHelper = deadlineStart < 0 ? "" : src.slice(deadlineStart, src.indexOf("\n});", deadlineStart) + 4);

const Session = new Function([
  "const STREAMING_UPDATE_THROTTLE_MS = 250;",
  "const STREAMING_SIGNIFICANT_DELTA_CHARS = 18;",
  "const STREAMING_CLOSED_ERROR = /\\(code=(200850|300309)\\)$/;",
  "const CARD_WRITE_RETRY_MAX_ATTEMPTS = 3;",
  "const CARD_WRITE_RETRY_BASE_DELAY_MS = 1;",
  "const CARD_CONTENT_REPLACE_MAX_FAILURES = 2;",
  "const CARD_CONTENT_WRITE_MAX_FAILURES = 3;",
  "const CARD_CONTENT_WRITE_COOLDOWN_MS = 15e3;",
  "const CARD_CONTENT_REPLACE_COOLDOWN_MS = 15e3;",
  cardKitHelpers,
  cardJsonBudget(src),
  "const delayMs = async () => {};",
  deadlineHelper,
  "const CARD_ELEMENT_WRITE_DEADLINE_MS = 25;",
  "const assertSuccessfulCardKitResponse = async () => {};",
  "const cancelUnreadResponseBody = () => {};",
  "const resolveFeishuCardTemplate = (value) => value;",
  "const requestFeishuApi = async (fn) => await fn();",
  // 2026.11.9 moved the card message send into a shared helper; the class still
  // expects the same { code, data: { message_id } } shape.
  "const sendFeishuMessage = async () => ({ code: 0, data: { message_id: 'm1' } });",
  "const readFeishuJsonResponse = async () => ({ code: 0, data: { card_id: 'c1' } });",
  "const readProviderJsonResponse = async () => ({ code: 0, data: { card_id: 'c1' } });",
  "const createFeishuReplyDeliveryResult = (params) => ({ visibleReplySent: params.visibleReplySent === true, ...(params.content === void 0 ? {} : { content: params.content }) });",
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
  "class FeishuStreamingFinalizationError extends Error { constructor(cause, result) { super(String(cause)); this.cause = cause; this.result = result; } }",
  classSrc,
  "return { FeishuStreamingSession, isRetryableCardKitError, isStreamingClosedError };"
].join("\n"));
const { FeishuStreamingSession: StreamingSession, isRetryableCardKitError, isStreamingClosedError } = new Session();

const calls = [];
const client = {
  im: {
    message: {
      create: async () => ({ code: 0, data: { message_id: "m1" } }),
      delete: async () => ({ code: 0 })
    }
  }
};
const session = new StreamingSession(client, { domain: "feishu", appId: "a", appSecret: "s" }, () => {});
session.requestCardKit = async (...kitArgs) => {
  const [path, operation, method, body] = normalizeCardKitArgs(kitArgs);
  const payload = typeof body === "function" ? body() : body;
  calls.push({ path, operation, method, payload });
  if (path === "" && method === "POST") return { code: 0, data: { card_id: "c1" } };
  return { code: 0 };
};

await session.start("chat1", "chat_id", { header: { title: "Bot" } });
const createCall = calls.find((call) => call.path === "" && call.method === "POST");
if (!createCall) throw new Error("create call missing");
const cardJson = JSON.parse(createCall.payload.data);
const elements = cardJson.body.elements;
const indexOf = (id) => elements.findIndex((el) => el.element_id === id);

ok("card keeps a content element", elements.some((el) => el.element_id === "content"));
ok("card adds a dedicated progress element", elements.some((el) => el.tag === "markdown" && el.element_id === "progress"));
ok("card separates content and panel with a divider", elements.some((el) => el.tag === "hr" && el.element_id === "divider") && indexOf("divider") > indexOf("content") && indexOf("divider") < indexOf("detailspanel"));
ok("card adds a collapsible details panel", elements.some((el) => el.tag === "collapsible_panel" && el.element_id === "detailspanel"));
ok("card has no legacy status element", !elements.some((el) => el.element_id === "status"));
ok("details panel starts collapsed", elements.find((el) => el.element_id === "detailspanel")?.expanded === false);
ok("streaming_mode remains enabled", cardJson.config?.streaming_mode === true);

ok("progress write is element-scoped", await session.updateProgress("<font color='grey'>⏳ 2 个工具</font>") === true);
const progressCall = calls.find((call) => call.path.includes("/elements/progress/content"));
ok("progress write targets the progress element", progressCall?.path === "/c1/elements/progress/content" && progressCall?.method === "PUT");
ok("progress payload carries the grey status line", progressCall?.payload?.content === "<font color='grey'>⏳ 2 个工具</font>");
ok("progress write dedupes identical text", await session.updateProgress("<font color='grey'>⏳ 2 个工具</font>") === true && calls.filter((call) => call.path.includes("/elements/progress/content")).length === 1);
ok("progress can be cleared with a zero-width space", await session.updateProgress("\u200B") === true && calls.filter((call) => call.path.includes("/elements/progress/content")).length === 2);

// Layout v3: content is a prefix-extending snapshot until the answer starts; dropping the
// thinking blockquote is a shrink, so it goes through the element replace endpoint.
const liveCalls = [];
const liveSession = new StreamingSession(client, { domain: "feishu", appId: "a", appSecret: "s" }, () => {});
liveSession.requestCardKit = async (...kitArgs) => {
  const [path, operation, method, body] = normalizeCardKitArgs(kitArgs);
  const payload = typeof body === "function" ? body() : body;
  liveCalls.push({ path, operation, method, payload });
  if (path === "" && method === "POST") return { code: 0, data: { card_id: "c5" } };
  return { code: 0 };
};
await liveSession.start("chat1", "chat_id", {});
await liveSession.update("> \ud83d\udcad **Thinking**\n> pondering");
const thinkCall = liveCalls.filter((call) => call.method === "PUT").pop();
ok("reasoning snapshot streams through the content endpoint", thinkCall?.path === "/c5/elements/content/content" && String(thinkCall?.payload?.content ?? "").includes("Thinking"));
await liveSession.update("answer text");
const clearCall = liveCalls.filter((call) => call.method === "PUT").pop();
ok("answer start replaces the element instead of appending", clearCall?.path === "/c5/elements/content" && String(clearCall?.payload?.element ?? "").includes("answer text"));
await liveSession.update("answer text, continued");
const extendCall = liveCalls.filter((call) => call.method === "PUT").pop();
ok("later answer snapshots extend through the content endpoint", extendCall?.path === "/c5/elements/content/content" && extendCall?.payload?.content === "answer text, continued");

ok("details write is element-scoped", await session.updateDetails("- 💻 终端 ×2") === true);
const detailCall = calls.find((call) => call.path.includes("detailspanel_body"));
ok("details write uses nested body element", detailCall?.path === "/c1/elements/detailspanel_body/content");
ok("details payload carries grouped row", detailCall?.payload?.content === "- 💻 终端 ×2");

const result = await session.closeWithResult("answer", { statusLine: "<font color='grey'>✅ 完成</font>" });
ok("close reports visible reply", result.visibleReplySent === true);
ok("close returns final content", result.content === "answer");
const contentCall = calls.find((call) => call.path.includes("/elements/content") && call.method === "PUT");
ok("final content write exists", contentCall?.payload?.content === "answer");
ok("final content does not carry the status line", !String(contentCall?.payload?.content ?? "").includes("✅ 完成"));
const closeProgress = calls.filter((call) => call.path === "/c1/elements/progress/content").pop();
ok("close writes the final status line to progress", closeProgress?.payload?.content === "<font color='grey'>✅ 完成</font>");
const settingsCall = calls.find((call) => call.path.endsWith("/settings"));
ok("close disables streaming mode", settingsCall?.payload?.settings?.includes('"streaming_mode":false'));

// close with an empty details panel removes panel + divider
calls.length = 0;
const session2 = new StreamingSession(client, { domain: "feishu", appId: "a", appSecret: "s" }, () => {});
session2.requestCardKit = async (...kitArgs) => {
  const [path, operation, method, body] = normalizeCardKitArgs(kitArgs);
  const payload = typeof body === "function" ? body() : body;
  calls.push({ path, operation, method, payload });
  if (path === "" && method === "POST") return { code: 0, data: { card_id: "c2" } };
  return { code: 0 };
};
await session2.start("chat1", "chat_id", {});
await session2.closeWithResult("answer", hasV4 ? { statusLine: "<font color='green'>✅ 完成</font>", detailsElement: "empty" } : { statusLine: "<font color='grey'>✅ 完成</font>", details: "empty" });
ok("empty details panel is deleted at close", calls.some((call) => call.path === "/c2/elements/detailspanel" && call.method === "DELETE"));
ok("divider is deleted together with the empty panel", calls.some((call) => call.path === "/c2/elements/divider" && call.method === "DELETE"));

// close with a column_set details body replaces the nested element
calls.length = 0;
const session3 = new StreamingSession(client, { domain: "feishu", appId: "a", appSecret: "s" }, () => {});
session3.requestCardKit = async (...kitArgs) => {
  const [path, operation, method, body] = normalizeCardKitArgs(kitArgs);
  const payload = typeof body === "function" ? body() : body;
  calls.push({ path, operation, method, payload });
  if (path === "" && method === "POST") return { code: 0, data: { card_id: "c3" } };
  return { code: 0 };
};
const columns = { tag: "column_set", element_id: "detailspanel_body", columns: [{ tag: "column", elements: [{ tag: "markdown", content: "**共 2 个工具**" }] }] };
await session3.start("chat1", "chat_id", {});
await session3.closeWithResult("answer", hasV4 ? { detailsElement: columns, detailsFallback: "- 💻 终端" } : { details: columns, detailsFallback: "- 💻 终端" });
const replaceCall = calls.find((call) => call.path === (hasV4 ? "/c3/elements/detailspanel" : "/c3/elements/detailspanel_body") && call.method === "PUT");
ok("final details use the element replace endpoint", replaceCall !== undefined);
ok("final details payload is a column_set", String(replaceCall?.payload?.element ?? "").includes('"column_set"'));

ok("streaming throttle is 250ms", src.includes("const STREAMING_UPDATE_THROTTLE_MS = 250;"));
ok("punctuation no longer forces a flush", !src.includes("/[\\n。！？!?；;：:]$/") && src.includes("nextText.length - previousText.length >= STREAMING_SIGNIFICANT_DELTA_CHARS;"));

// ---- content write breaker (batch 12, audit F1) ----
const breakerCalls = [];
const breakerSession = new StreamingSession(client, { domain: "feishu", appId: "a", appSecret: "s" }, () => {});
breakerSession.requestCardKit = async (...kitArgs) => {
  const [path, operation, method, body] = normalizeCardKitArgs(kitArgs);
  const payload = typeof body === "function" ? body() : body;
  breakerCalls.push({ path, operation, method, payload });
  if (path === "" && method === "POST") return { code: 0, data: { card_id: "c9" } };
  if (path === "/c9/elements/content") throw new Error("replace not supported");
  return { code: 0 };
};
await breakerSession.start("chat1", "chat_id", {});
await breakerSession.update("> \ud83d\udcad **Thinking**\n> pondering");
await breakerSession.update("answer");
await breakerSession.update("answer more");
await breakerSession.update("answer more still");
const breakerPuts = breakerCalls.filter((call) => call.method === "PUT");
ok("two replace failures disable element replaces", breakerSession.contentReplaceBlocked === true);
ok("content falls back to streaming updates after replace failures", breakerPuts.slice(-1)[0].path === "/c9/elements/content/content");

// ---- v5.3: the replace breaker gets a cooldown probe instead of latching for the turn ----
if (hasV53) {
const probeCalls = [];
let replaceHealthy = false;
const probeSession = new StreamingSession(client, { domain: "feishu", appId: "a", appSecret: "s" }, () => {});
probeSession.requestCardKit = async (...kitArgs) => {
  const [path, operation, method, body] = normalizeCardKitArgs(kitArgs);
  const payload = typeof body === "function" ? body() : body;
  probeCalls.push({ path, operation, method, payload });
  if (path === "" && method === "POST") return { code: 0, data: { card_id: "c11" } };
  if (path === "/c11/elements/content" && !replaceHealthy) throw new Error("replace not supported");
  return { code: 0 };
};
await probeSession.start("chat1", "chat_id", {});
await probeSession.update("> \ud83d\udcad **Thinking**\n> pondering");
await probeSession.update("answer");
await probeSession.update("answer more");
ok("v5.3 the breaker still trips on two replace failures", probeSession.contentReplaceBlocked === true);
await probeSession.update("answer more still");
ok("v5.3 a successful append does not silently re-enable replaces", probeSession.contentReplaceBlocked === true);
const realNow = Date.now;
try {
  Date.now = () => realNow() + 20000;
  replaceHealthy = true;
  await probeSession.update("a completely different answer");
  ok("v5.3 one replace is probed after the cooldown", probeCalls.some((call) => call.path === "/c11/elements/content" && typeof call.payload.element === "string"));
  ok("v5.3 a successful probe re-enables replaces", probeSession.contentReplaceBlocked === false);
} finally {
  Date.now = realNow;
}
}

const freezeCalls = [];
const freezeSession = new StreamingSession(client, { domain: "feishu", appId: "a", appSecret: "s" }, () => {});
freezeSession.requestCardKit = async (...kitArgs) => {
  const [path, operation, method, body] = normalizeCardKitArgs(kitArgs);
  const payload = typeof body === "function" ? body() : body;
  freezeCalls.push({ path, operation, method, payload });
  if (path === "" && method === "POST") return { code: 0, data: { card_id: "c10" } };
  throw new Error("card write rejected");
};
await freezeSession.start("chat1", "chat_id", {});
await freezeSession.update("a");
await freezeSession.update("ab");
await freezeSession.update("abc");
const frozenCallCount = freezeCalls.filter((call) => call.method === "PUT").length;
await freezeSession.update("abcd");
ok("repeated content failures freeze the element", freezeSession.contentWriteBlocked === true && freezeCalls.filter((call) => call.method === "PUT").length === frozenCallCount);
let frozenError;
try {
  await freezeSession.closeWithResult("final answer", {});
} catch (error) {
  frozenError = error;
}
ok("frozen content reports a failed final write", frozenError?.result?.finalTextAccepted === false);

const raceSession = new StreamingSession(client, { domain: "feishu", appId: "a", appSecret: "s" }, () => {});
raceSession.requestCardKit = async (...kitArgs) => {
  const [path, operation, method, body] = normalizeCardKitArgs(kitArgs);
  if (path === "" && method === "POST") return { code: 0, data: { card_id: "c11" } };
  return { code: 0 };
};
await raceSession.start("chat1", "chat_id", {});
const raceUpdate = raceSession.update("late token").catch(() => false);
const raceClosed = await raceSession.closeWithResult("final answer");
await raceUpdate;
ok("concurrent update before close keeps the final card", raceClosed.visibleReplySent === true && raceClosed.content === "final answer");

ok("every content writer honours the expired flag",
  src.includes("if (!this.state || this.closed || this.expired || !text) return;")
  && src.includes("async deleteElementForcedNow(elementId) {\n\t\tif (!this.state || this.expired) return false;"));

// ---- streaming window expiry (200850 card streaming timeout / 300309) ----
// 2026.11.7 moved every card write onto `putElement()`, which reopens a closed
// streaming window (streaming_mode false -> true) and retries once. Older builds
// keep the terminal-expiry behaviour, so the suite asserts the policy of the
// bundle under test.
const hasReopen = src.includes("async putElement(element, operation, action, body, token) {") || src.includes("async putElement(element, operation, action, body) {");
const timedOutError = new Error("Update card element progress failed: ErrMsg: card streaming timeout;  (code=200850)");
timedOutError.feishuCode = 200850;
const closedModeError = new Error("Update card element progress failed: ErrMsg: streaming mode is closed;  (code=300309)");
closedModeError.feishuCode = 300309;

ok("card streaming timeout is classified as a closed window", isStreamingClosedError(timedOutError) && !isRetryableCardKitError(timedOutError));
ok("closed streaming mode is classified as a closed window", isStreamingClosedError(closedModeError) && !isRetryableCardKitError(closedModeError));
ok("plain network timeouts stay retryable", !isStreamingClosedError({ message: "request timeout" }) && isRetryableCardKitError({ message: "request timeout" }));
ok("v5.9 a rate limit is terminal on every build",
  !isRetryableCardKitError({ feishuCode: 429 })
  && !isRetryableCardKitError({ httpStatus: 429, message: "Update card content failed with HTTP 429" }));

// -- one closed-window error: reopen (11.7) or freeze (legacy) --
calls.length = 0;
let reopenDeletes = 0;
let reopenThrows = 1;
const reopenLogs = [];
const reopenClient = {
  im: {
    message: {
      create: async () => ({ code: 0, data: { message_id: "m6" } }),
      delete: async () => {
        reopenDeletes += 1;
        return { code: 0 };
      }
    }
  }
};
const reopenSession = new StreamingSession(reopenClient, { domain: "feishu", appId: "a", appSecret: "s" }, (line) => reopenLogs.push(line));
reopenSession.requestCardKit = async (...kitArgs) => {
  const [path, operation, method, body] = normalizeCardKitArgs(kitArgs);
  const payload = typeof body === "function" ? body() : body;
  calls.push({ path, operation, method, payload });
  if (path === "" && method === "POST") return { code: 0, data: { card_id: "c6" } };
  if (path.endsWith("/elements/progress/content") && reopenThrows > 0) {
    reopenThrows -= 1;
    throw timedOutError;
  }
  return { code: 0 };
};
await reopenSession.start("chat1", "chat_id", {});
const reopenedFirst = await reopenSession.updateProgress("<font color='grey'>\u23F3 3 个工具</font>");
ok("a closed-window write follows the build's reopen policy", hasReopen ? reopenedFirst === true && reopenSession.expired === false : reopenedFirst === false && reopenSession.expired === true);
ok("a reopened window retries the write once", calls.filter((call) => call.path === "/c6/elements/progress/content").length === (hasReopen ? 2 : 1));
ok("only reopen-capable builds patch card settings", calls.some((call) => call.path === "/c6/settings") === hasReopen);
ok("closed-window handling is observable in the log", reopenLogs.some((line) => /reopening the card|Streaming card expired/.test(line)));
const reopenedClose = await reopenSession.closeWithResult("answer");
ok("a reopened card keeps the answer and a frozen card falls back", hasReopen ? reopenedClose.visibleReplySent === true && reopenedClose.content === "answer" : reopenedClose.visibleReplySent === false && reopenDeletes === 1);

// -- a window that cannot be recovered still ends in the terminal fallback --
calls.length = 0;
let expiredDeletes = 0;
const expiredLogs = [];
const expiredClient = {
  im: {
    message: {
      create: async () => ({ code: 0, data: { message_id: "m4" } }),
      delete: async () => {
        expiredDeletes += 1;
        return { code: 0 };
      }
    }
  }
};
const expiredSession = new StreamingSession(expiredClient, { domain: "feishu", appId: "a", appSecret: "s" }, (line) => expiredLogs.push(line));
expiredSession.requestCardKit = async (...kitArgs) => {
  const [path, operation, method] = normalizeCardKitArgs(kitArgs);
  calls.push({ path, operation, method });
  if (path === "" && method === "POST") return { code: 0, data: { card_id: "c7" } };
  throw timedOutError;
};
await expiredSession.start("chat1", "chat_id", {});
ok("an unrecoverable window write fails", (await expiredSession.updateProgress("<font color='grey'>\u23F3 27 个工具</font>")) === false && expiredSession.expired === true);
const callsAfterFirstFailure = calls.length;
ok("unrecoverable expiry stops element writes", (await expiredSession.updateDetails("- \u{1F4BB} 终端 \u00D72")) === false && (await expiredSession.updateProgress("\u200B")) === false && calls.length === callsAfterFirstFailure);
await expiredSession.update("later token");
ok("unrecoverable expiry stops content writes", calls.length === callsAfterFirstFailure);
ok("expiry is logged once", expiredLogs.filter((line) => line.includes("Streaming card expired")).length === 1);
ok("closed-window handling is bounded to a reopen attempt", callsAfterFirstFailure <= 4);
const expiredResult = await expiredSession.closeWithResult("answer");
ok("expired close reports no visible reply and deletes the frozen card", expiredResult.visibleReplySent === false && expiredDeletes === 1);
ok("expired close does not patch card settings off", calls.filter((call) => call.operation === "close").length === 0);
ok("expired close logs the drop", expiredLogs.some((line) => line.includes("Dropped expired streaming card")));

// -- 2026.11.7 delta-preview dedupe (block streaming) --
ok("delta preview dedupe matches the build", src.includes("previewBlockOffset") === hasReopen);
ok("an assistant message start resets the preview cursor", src.includes("previewBlockOffset = 0;") === hasReopen);

// ---- v4.1 (2026.11.10 audit): breaker cooldown probe, judge unification, sequence capture ----
if (hasV41) {
  let thawed = false;
  const thawCalls = [];
  const thawSession = new StreamingSession(client, { domain: "feishu", appId: "a", appSecret: "s" }, () => {});
  thawSession.requestCardKit = async (...kitArgs) => {
  const [path, operation, method, body] = normalizeCardKitArgs(kitArgs);
    const payload = typeof body === "function" ? body() : body;
    thawCalls.push({ path, operation, method, payload });
    if (path === "" && method === "POST") return { code: 0, data: { card_id: "c12" } };
    if (thawed) return { code: 0 };
    throw new Error("card write rejected");
  };
  await thawSession.start("chat1", "chat_id", {});
  await thawSession.update("a");
  await thawSession.update("ab");
  await thawSession.update("abc");
  ok("v4.1 three failures still freeze the element", thawSession.contentWriteBlocked === true);
  const frozenPuts = thawCalls.filter((call) => call.method === "PUT").length;
  await thawSession.update("abcd");
  ok("v4.1 inside the cooldown a frozen element writes nothing",
    thawCalls.filter((call) => call.method === "PUT").length === frozenPuts && thawSession.contentWriteBlocked === true);
  thawed = true;
  thawSession.lastContentWriteFailureAt = Date.now() - 16e3;
  await thawSession.update("abcde");
  ok("v4.1 after the cooldown exactly one single-attempt probe goes out",
    thawCalls.filter((call) => call.method === "PUT").length === frozenPuts + 1);
  ok("v4.1 a successful probe re-enables content writes",
    thawSession.contentWriteBlocked === false && thawSession.contentWriteFailures === 0);
  const thawedClose = await thawSession.closeWithResult("final answer");
  ok("v4.1 a thawed card closes normally", thawedClose.visibleReplySent === true && thawedClose.content === "final answer");

  const judgeCalls = [];
  const judgeSession = new StreamingSession(client, { domain: "feishu", appId: "a", appSecret: "s" }, () => {});
  judgeSession.requestCardKit = async (...kitArgs) => {
  const [path, operation, method, body] = normalizeCardKitArgs(kitArgs);
    const payload = typeof body === "function" ? body() : body;
    judgeCalls.push({ path, operation, method, payload });
    if (path === "" && method === "POST") return { code: 0, data: { card_id: "c13" } };
    if (path.endsWith("/elements/progress/content") && judgeCalls.filter((call) => call.path.endsWith("/elements/progress/content")).length === 1) {
      const messageOnlyClosed = new Error("Update card element progress failed: streaming mode is closed (code=230002)");
      messageOnlyClosed.feishuCode = 230002;
      throw messageOnlyClosed;
    }
    return { code: 0 };
  };
  await judgeSession.start("chat1", "chat_id", {});
  ok("v4.1 message-form closed errors reopen the window",
    (await judgeSession.updateProgress("<font color='grey'>x</font>")) === true && judgeSession.expired === false);
  ok("v4.1 the reopen patches settings exactly twice", judgeCalls.filter((call) => call.path === "/c13/settings").length === 2);
  ok("v4.1 the write is retried after reopening",
    judgeCalls.filter((call) => call.path.endsWith("/elements/progress/content")).length === 2);

  const seqSession = new StreamingSession(client, { domain: "feishu", appId: "a", appSecret: "s" }, () => {});
  const seqCalls = [];
  seqSession.requestCardKit = async (...kitArgs) => {
  const [path, operation, method, body] = normalizeCardKitArgs(kitArgs);
    await new Promise((resolve) => setTimeout(resolve, 2));
    const payload = typeof body === "function" ? body() : body;
    seqCalls.push({ path, operation, method, payload });
    if (path === "" && method === "POST") return { code: 0, data: { card_id: "c14" } };
    return { code: 0 };
  };
  await seqSession.start("chat1", "chat_id", {});
  await Promise.all([
    seqSession.putElement("progress", "element-update", "Update progress", (sequence) => ({ content: "p", sequence, uuid: `el_${sequence}` })),
    seqSession.putElement("detailspanel_body", "element-update", "Update details", (sequence) => ({ content: "d", sequence, uuid: `el_${sequence}` }))
  ]);
  const seqs = seqCalls.map((call) => call.payload.sequence);
  const seqUuids = seqCalls.map((call) => call.payload.uuid);
  ok("v4.1 concurrent writes never reuse a sequence number", new Set(seqs).size === seqs.length);
  ok("v4.1 concurrent writes never reuse a uuid", new Set(seqUuids).size === seqUuids.length);

  // v4.2: identical in-flight panel lines are not re-sent
  const laneSession = new StreamingSession(client, { domain: "feishu", appId: "a", appSecret: "s" }, () => {});
  const laneCalls = [];
  laneSession.requestCardKit = async (...kitArgs) => {
  const [path, operation, method, body] = normalizeCardKitArgs(kitArgs);
    const payload = typeof body === "function" ? body() : body;
    laneCalls.push({ path, operation, method, payload });
    if (path === "" && method === "POST") return { code: 0, data: { card_id: "c15" } };
    return { code: 0 };
  };
  await laneSession.start("chat1", "chat_id", {});
  await Promise.all([
    laneSession.updateProgress("<font color='grey'>x</font>"),
    laneSession.updateProgress("<font color='grey'>x</font>")
  ]);
  ok("v4.2 identical in-flight progress lines are written once",
    laneCalls.filter((call) => call.path.endsWith("/elements/progress/content")).length === 1);

  // v4.2: live panel rows get one attempt even for retryable errors
  const panelCalls = [];
  const panelSession = new StreamingSession(client, { domain: "feishu", appId: "a", appSecret: "s" }, () => {});
  panelSession.requestCardKit = async (...kitArgs) => {
  const [path, operation, method, body] = normalizeCardKitArgs(kitArgs);
    const payload = typeof body === "function" ? body() : body;
    panelCalls.push({ path, operation, method, payload });
    if (path === "" && method === "POST") return { code: 0, data: { card_id: "c16" } };
    if (path.endsWith("/elements/progress/content")) throw new Error("request timeout");
    return { code: 0 };
  };
  await panelSession.start("chat1", "chat_id", {});
  ok("v4.2 a failed live panel write gets exactly one attempt",
    (await panelSession.updateProgress("<font color='grey'>y</font>")) === false &&
    panelCalls.filter((call) => call.path.endsWith("/elements/progress/content")).length === 1);
}

finish("2026.11.1 streaming-session shape");
