// v5.3 notice lane: dedicated #notice element, lane-aware bus, continue-closed card.
// Self-skips on bundles that predate v5.3 (no __feishuNoticeBusV2).
import { loadBundle, makeCounter, extractClass, cardJsonBudget, numericConst, normalizeCardKitArgs } from "./_harness.mjs";

const src = loadBundle();
const { ok, finish } = makeCounter();

if (!src.includes('const FEISHU_NOTICE_BUS_KEY = "__feishuNoticeBusV2";')) {
  console.log("SKIP  v5.3 notice bus suite (bundle predates v5.3)");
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
if (deadlineStart < 0) throw new Error("write deadline helper not found");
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
  `const CARD_ANSWER_MAX_BYTES = ${numericConst(src, "CARD_ANSWER_MAX_BYTES", 26e3)};`,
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
  "const sendFeishuMessage = async () => ({ code: 0, data: { message_id: 'm1' } });",
  "const readProviderJsonResponse = async () => ({ code: 0, data: { card_id: 'c1' } });",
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
  "return { FeishuStreamingSession, createFeishuNoticeBus, normalizeFeishuNoticeTarget, feishuNoticeKey, sanitizeFeishuNoticeText, parseGenericToolSummary, redactSecrets };"
].join("\n"));
const { FeishuStreamingSession: StreamingSession, createFeishuNoticeBus, normalizeFeishuNoticeTarget, feishuNoticeKey, sanitizeFeishuNoticeText, parseGenericToolSummary, redactSecrets } = new Sandbox();

const client = { im: { message: { create: async () => ({ code: 0, data: { message_id: "m1" } }), delete: async () => ({ code: 0 }) } } };

function makeSession({ closedCardRejectsWrites = false } = {}) {
  const calls = [];
  let cardClosed = false;
  const session = new StreamingSession(client, { domain: "feishu", appId: "a", appSecret: "s" }, () => {});
  session.requestCardKit = async (...kitArgs) => {
  const [path, operation, method, body] = normalizeCardKitArgs(kitArgs);
    const payload = typeof body === "function" ? body() : body;
    calls.push({ path, operation, method, payload });
    if (path === "" && method === "POST") return { code: 0, data: { card_id: "c1" } };
    if (path.endsWith("/settings") && method === "PATCH") {
      const config = JSON.parse(payload.settings).config;
      if (config.streaming_mode === false) cardClosed = true;
      if (config.streaming_mode === true) cardClosed = false;
      return { code: 0 };
    }
    if (closedCardRejectsWrites && cardClosed && path.includes("/elements/") && path.endsWith("/content")) {
      const error = new Error("Update card element failed: streaming mode is closed (code=200850)");
      error.feishuCode = 200850;
      throw error;
    }
    return { code: 0 };
  };
  return { session, calls, streamingModes: () => calls.filter((c) => c.path.endsWith("/settings")).map((c) => JSON.parse(c.payload.settings).config.streaming_mode) };
}

const writes = (calls, element) => calls.filter((c) => c.path === `/c1/elements/${element}/content`).map((c) => c.payload.content ?? c.payload.element);

// ---- card shape --------------------------------------------------------------
{
  const { session, calls } = makeSession();
  await session.start("chat1", "chat_id", {});
  const body = JSON.parse(calls.find((c) => c.path === "").payload.data).body.elements.map((e) => e.element_id);
  ok("v5.3 the card carries a dedicated notice element", body.includes("notice"));
  ok("v5.3 the notice element sits after the status line", body.indexOf("notice") > body.indexOf("progress"));
}

// ---- live card ---------------------------------------------------------------
{
  const { session, calls } = makeSession();
  await session.start("chat1", "chat_id", {});
  await session.updateProgress("<font color='grey'>🔧 3 个工具 · 12s</font>");
  const sent = await session.appendNotice("cron: nightly backup finished");
  ok("v5.3 a notice on a live card is accepted", sent === true);
  ok("v5.3 the notice goes to the notice element", writes(calls, "notice").length === 1 && writes(calls, "notice")[0].includes("nightly backup"));
  ok("v5.3 the live status line is not overwritten", writes(calls, "progress").length === 1 && writes(calls, "progress")[0].includes("3 个工具"));
}

{
  const { session, calls } = makeSession();
  await session.start("chat1", "chat_id", {});
  await session.appendNotice("token=abcdef123456 <b>bold</b>");
  const line = writes(calls, "notice")[0] ?? "";
  ok("v5.3 notice text is redacted", line.includes("***") && !line.includes("abcdef123456"));
  ok("v5.3 notice text is html-escaped", line.includes("&lt;b&gt;") && !line.includes("<b>"));
}

{
  const { session, calls } = makeSession();
  await session.start("chat1", "chat_id", {});
  for (const text of ["one", "two", "three", "four", "five"]) await session.appendNotice(text);
  const last = writes(calls, "notice").at(-1) ?? "";
  ok("v5.3 only the newest four notices stay on the card", last.includes("five") && last.includes("two") && !last.includes("one"));
}

// ---- closed card -------------------------------------------------------------
{
  const { session, calls, streamingModes } = makeSession();
  await session.start("chat1", "chat_id", {});
  await session.update("final answer text");
  const closed = await session.closeWithResult("final answer text", { statusLine: "<font color='green'>✅ 完成 · 3 个工具</font>", detailsElement: "empty" });
  ok("v5.3 close reports a visible reply", closed.visibleReplySent === true);
  const sent = await session.appendNotice("I'm continuing this work and will send the result when it is ready.");
  ok("v5.3 a notice after close is accepted", sent === true);
  ok("v5.3 the completion line survives the notice", writes(calls, "progress").at(-1).includes("完成"));
  ok("v5.3 the reopened card is closed again", streamingModes().at(-1) === false);
  ok("v5.3 the session is inactive again", session.isActive() === false);
  ok("v5.3 the notice ids come from the closed card", session.noticeMessageId() === "m1" && session.noticeCardId() === "c1");
}

{
  const { session, calls, streamingModes } = makeSession({ closedCardRejectsWrites: true });
  await session.start("chat1", "chat_id", {});
  await session.update("final answer text");
  await session.closeWithResult("final answer text", { statusLine: "<font color='green'>✅ 完成</font>" });
  const sent = await session.appendNotice("notice after close");
  ok("v5.3 a closed card that rejects writes is reopened for the notice", sent === true);
  ok("v5.3 the reopen toggles streaming on and back off", streamingModes().slice(-3).join(",") === "false,true,false");
  ok("v5.3 the notice landed on the notice element", writes(calls, "notice").length >= 1);
}

{
  const { session, calls } = makeSession();
  await session.start("chat1", "chat_id", {});
  await session.update("draft");
  await session.discard();
  const before = calls.length;
  const sent = await session.appendNotice("notice after discard");
  ok("v5.3 a discarded card never takes a notice", sent === false && calls.length === before);
}

// ---- continue a closed card with a late final payload ------------------------
{
  const { session, calls, streamingModes } = makeSession({ closedCardRejectsWrites: true });
  await session.start("chat1", "chat_id", {});
  await session.update("partial answer");
  await session.closeWithResult("partial answer", { statusLine: "<font color='green'>✅ 完成</font>" });
  const creates = calls.filter((c) => c.path === "" && c.method === "POST").length;
  const result = await session.continueClosed("partial answer, continued", { statusLine: "<font color='green'>✅ 完成</font>" });
  ok("v5.3 a late final payload continues the closed card", result?.visibleReplySent === true && result?.content === "partial answer, continued");
  ok("v5.3 continuing never creates a second card", calls.filter((c) => c.path === "" && c.method === "POST").length === creates);
  ok("v5.3 the continued card is closed again", streamingModes().at(-1) === false && session.isActive() === false);
}

{
  const { session } = makeSession();
  await session.start("chat1", "chat_id", {});
  await session.update("answer");
  await session.closeWithResult("answer", { statusLine: "<font color='green'>✅ 完成</font>" });
  const huge = "x".repeat(27 * 1024);
  ok("v5.3 an oversized late answer is not squeezed into the card", (await session.continueClosed(huge)) === null);
  const empty = makeSession().session;
  ok("v5.3 a session that never closed has nothing to continue", (await empty.continueClosed("text")) === null);
}

{
  const { session } = makeSession();
  await session.start("chat1", "chat_id", {});
  session.markStreamingExpired(new Error("closed"));
  ok("v5.3 an expired card cannot be continued", (await session.continueClosed("text")) === null);
  ok("v5.3 an expired card cannot take a notice", (await session.appendNotice("text")) === false);
  ok("v5.3 a notice that could not be written leaves the buffer untouched", (session.noticeLines ?? []).length === 0);
}

// ---- bus ---------------------------------------------------------------------
const fakeSession = (live = true) => {
  const seen = [];
  const lanes = [];
  return { seen, lanes, isActive: () => live, appendNotice: async (text, lane) => { seen.push(text); lanes.push(lane); return true; }, noticeMessageId: () => "m1", noticeCardId: () => "c1" };
};

{
  const bus = createFeishuNoticeBus();
  const session = fakeSession();
  bus.register(["chat:oc_x", "oc_x", "user:ou_y"], session, "acct");
  const hit = await bus.gate({ to: "chat:oc_x", text: "hello", accountId: "acct", lane: "notice" });
  ok("v5.3 the bus folds a notice lane", hit?.kind === "card-notice" && session.seen[0] === "hello");
  ok("v5.3 the gate result carries the chat id", hit?.chatId === "chat:oc_x" && hit?.messageId === "m1" && hit?.cardId === "c1");
  ok("v5.3 a bare chat id hits the same card", (await bus.gate({ to: "oc_x", text: "hi", accountId: "acct", lane: "progress" })) !== null);
  ok("v5.3 a prefixed target hits the same card", (await bus.gate({ to: "feishu:chat:oc_x", text: "hi", accountId: "acct", lane: "notice" })) !== null);
  ok("v5.3 a dm target hits its own alias", (await bus.gate({ to: "user:ou_y", text: "hi", accountId: "acct", lane: "notice" })) !== null);
  ok("v5.3 another account never shares a card", (await bus.gate({ to: "chat:oc_x", text: "hi", accountId: "other", lane: "notice" })) === null);
  ok("v5.3 an unknown target passes through", (await bus.gate({ to: "chat:oc_z", text: "hi", accountId: "acct", lane: "notice" })) === null);
}

{
  const bus = createFeishuNoticeBus();
  bus.register(["chat:oc_x"], fakeSession(), "acct");
  ok("v5.3 a v5.2 channel (no lane) never folds", (await bus.gate({ to: "chat:oc_x", text: "hi", accountId: "acct" })) === null);
  ok("v5.3 an answer lane never folds", (await bus.gate({ to: "chat:oc_x", text: "hi", accountId: "acct", lane: "final" })) === null);
  ok("v5.3 an explicit never lane never folds", (await bus.gate({ to: "chat:oc_x", text: "hi", accountId: "acct", lane: "never" })) === null);
  ok("v5.3 an empty text passes through", (await bus.gate({ to: "chat:oc_x", text: "   ", accountId: "acct", lane: "notice" })) === null);
  ok("v5.3 a long text passes through", (await bus.gate({ to: "chat:oc_x", text: "x".repeat(801), accountId: "acct", lane: "notice" })) === null);
  ok("v5.3 a bare link passes through", (await bus.gate({ to: "chat:oc_x", text: "https://example.com/a", accountId: "acct", lane: "notice" })) === null);
  ok("v5.3 a non-string target passes through", (await bus.gate({ to: 42, text: "hi", accountId: "acct", lane: "notice" })) === null);
}

{
  const bus = createFeishuNoticeBus();
  const closedSession = fakeSession(false);
  bus.register(["chat:oc_x"], closedSession, "acct");
  const realNow = Date.now;
  try {
    Date.now = () => realNow() + 16 * 60 * 1000;
    ok("v5.3 a closed card ages out after 15 minutes", (await bus.gate({ to: "chat:oc_x", text: "hi", accountId: "acct", lane: "notice" })) === null);
    Date.now = () => realNow();
    ok("v5.3 the aged entry is dropped", (await bus.gate({ to: "chat:oc_x", text: "hi", accountId: "acct", lane: "notice" })) === null);
    const liveSession = fakeSession(true);
    bus.register(["chat:oc_y"], liveSession, "acct");
    Date.now = () => realNow() + 60 * 60 * 1000;
    ok("v5.3 a card that is still streaming never ages out", (await bus.gate({ to: "chat:oc_y", text: "hi", accountId: "acct", lane: "notice" })) !== null);
  } finally {
    Date.now = realNow;
  }
}

{
  const bus = createFeishuNoticeBus();
  for (let i = 0; i < 40; i += 1) bus.register([`chat:oc_${i}`], fakeSession(), "acct");
  const stillThere = await bus.gate({ to: "chat:oc_0", text: "hi", accountId: "acct", lane: "notice" });
  const newest = await bus.gate({ to: "chat:oc_39", text: "hi", accountId: "acct", lane: "notice" });
  ok("v5.3 the bus evicts the least recently used entries", stillThere === null && newest !== null);
}

{
  ok("v5.3 target keys ignore the channel prefix", normalizeFeishuNoticeTarget("feishu:chat:OC_X") === "oc_x");
  ok("v5.3 an unnamed account and the default account share a key", feishuNoticeKey(void 0, "oc_x") === feishuNoticeKey("default", "oc_x"));
  ok("v5.3 a missing target has no key", feishuNoticeKey("acct", "  ") === "");
  ok("v5.3 notice text is capped", sanitizeFeishuNoticeText("x".repeat(2000)).length <= 800);
  ok("v5.3 empty notice text is dropped", sanitizeFeishuNoticeText("   ") === "");
}

// ---- generic tool-summary fallback ------------------------------------------
{
  const row = parseGenericToolSummary({ text: "`ls -la`", mediaUrls: void 0 }, { kind: "tool" });
  ok("v5.3 a backticked bare command becomes a tool row", row?.label === "ls" && row?.detail === "ls -la");
  ok("v5.3 a non-tool payload is still ignored", parseGenericToolSummary({ text: "hello", mediaUrls: void 0 }, { kind: "final" }) === void 0);
  ok("v5.3 a narration payload is still ignored", parseGenericToolSummary({ text: "💬 hello", mediaUrls: void 0 }, { kind: "tool" }) === void 0);
}

// ---- redaction gaps closed in v5.3 ------------------------------------------
{
  const cases = [
    ["curl -u admin:hunter2 https://x", "hunter2"],
    ["https://host/path?key=abcdef123456&z=1", "abcdef123456"],
    ["mysql -u root -pP@ssw0rd -e \"select 1\"", "P@ssw0rd"],
    ["the password is hunter2", "hunter2"],
    ["认证 token 是 abcdef123456", "abcdef123456"]
  ];
  for (const [input, secret] of cases) ok(`v5.3 redacts ${JSON.stringify(input.slice(0, 24))}`, !redactSecrets(input).includes(secret));
}


// ---- v5.4: stamped notices, lane icons, dedupe, folding ---------------------
{
  const { session, calls } = makeSession();
  await session.start("chat1", "chat_id", {});
  await session.appendNotice("first notice");
  const line = writes(calls, "notice").at(-1) ?? "";
  ok("v5.4 a folded notice carries a clock stamp", /^\u{1F4AC} \d{2}:\d{2} first notice$/u.test(line.trim()));
  ok("v5.4 the notice lane uses the speech icon", line.startsWith("\u{1F4AC}"));
  const progress = makeSession();
  await progress.session.start("chat1", "chat_id", {});
  await progress.session.appendNotice("yield follow-up", "progress");
  const progressLine = writes(progress.calls, "notice").at(-1) ?? "";
  ok("v5.4 the progress lane uses the hourglass icon", progressLine.startsWith("\u23F3"));
}

{
  const { session, calls } = makeSession();
  await session.start("chat1", "chat_id", {});
  await session.appendNotice("same text");
  const again = await session.appendNotice("same text");
  const line = writes(calls, "notice").at(-1) ?? "";
  ok("v5.4 an identical notice is not stacked again", again === true && line.split("same text").length - 1 === 1);
  ok("v5.11 a duplicate notice is not counted again", session.noticeCount === 1);
}

{
  const { session, calls } = makeSession();
  await session.start("chat1", "chat_id", {});
  for (const text of ["n1", "n2", "n3", "n4", "n5", "n6"]) await session.appendNotice(text);
  const line = writes(calls, "notice").at(-1) ?? "";
  ok("v5.4 folded notices are counted on the element", line.includes("其余 2 条通知已折叠"));
  ok("v5.4 the newest four notices stay visible", line.includes("n6") && line.includes("n3") && !line.includes("n2"));
  ok("v5.4 the notice counter follows every fold", session.noticeCount === 6);
}

// ---- v5.4: a late answer never overwrites the delivered one -----------------
{
  const { session, calls, streamingModes } = makeSession();
  await session.start("chat1", "chat_id", {});
  await session.update("delivered answer");
  await session.closeWithResult("delivered answer", { statusLine: "<font color='green'>✅ 完成</font>" });
  const result = await session.continueClosed("a completely different answer", { statusLine: "<font color='green'>✅ 完成</font>" });
  const content = writes(calls, "content").at(-1) ?? "";
  ok("v5.4 a late answer that does not continue the card is appended", result?.visibleReplySent === true && content.includes("delivered answer") && content.includes("a completely different answer"));
  ok("v5.4 the supplement is labelled", content.includes("补充"));
  ok("v5.4 the earlier answer is never overwritten", content.indexOf("delivered answer") < content.indexOf("a completely different answer"));
  ok("v5.4 the continued card is closed again", streamingModes().at(-1) === false && session.isActive() === false);
}

// ---- v5.4: the re-close retries a transient failure -------------------------
{
  let settingsAttempts = 0;
  const { session } = makeSession();
  session.requestCardKit = async (...kitArgs) => {
  const [path, operation, method, body] = normalizeCardKitArgs(kitArgs);
    const payload = typeof body === "function" ? body() : body;
    if (path === "" && method === "POST") return { code: 0, data: { card_id: "c1" } };
    if (path.endsWith("/settings") && method === "PATCH") {
      settingsAttempts += 1;
      if (settingsAttempts === 1) {
        const error = new Error("Update card settings failed: upstream unavailable");
        error.httpStatus = 503;
        throw error;
      }
      return { code: 0 };
    }
    return { code: 0 };
  };
  await session.start("chat1", "chat_id", {});
  await session.update("answer");
  await session.closeWithResult("answer", {});
  const sent = await session.appendNotice("notice after a flaky close");
  ok("v5.4 a transient re-close failure is retried", sent === true && settingsAttempts >= 2);
}

// ---- v5.4: a hung element write must not stall the card ---------------------
{
  const { session } = makeSession();
  session.requestCardKit = async (path) => {
    if (path === "") return { code: 0, data: { card_id: "c1" } };
    if (path.includes("/elements/notice")) await new Promise(() => {});
    return { code: 0 };
  };
  await session.start("chat1", "chat_id", {});
  const started = Date.now();
  const sent = await session.appendNotice("slow notice");
  ok("v5.4 a hung element write does not stall the card", sent === false && Date.now() - started < 2000);
  ok("v5.4 the failed notice is not kept in the buffer", (session.noticeLines ?? []).length === 0);
  ok("v5.4 the bundle ships a 15s element write deadline", src.includes("const CARD_ELEMENT_WRITE_DEADLINE_MS = 15e3;"));
}

// ---- v5.4: the bus hands the lane to the card -------------------------------
{
  const bus = createFeishuNoticeBus();
  const session = fakeSession();
  bus.register(["chat:oc_x"], session, "acct");
  await bus.gate({ to: "chat:oc_x", text: "hello", accountId: "acct", lane: "notice" });
  await bus.gate({ to: "chat:oc_x", text: "hello again", accountId: "acct", lane: "progress" });
  ok("v5.4 the bus hands the lane to the card", session.lanes.join(",") === "notice,progress");
}


// ---- v5.4: a missing notice element is created with a whole-element replace --
{
  const { session } = makeSession();
  const calls = [];
  session.requestCardKit = async (...kitArgs) => {
  const [path, operation, method, body] = normalizeCardKitArgs(kitArgs);
    const payload = typeof body === "function" ? body() : body;
    calls.push({ path, operation, method, payload });
    if (path === "" && method === "POST") return { code: 0, data: { card_id: "c1" } };
    if (path === "/c1/elements/notice/content") {
      const error = new Error("Update card element failed: element not found (code=230001)");
      error.feishuCode = 230001;
      throw error;
    }
    return { code: 0 };
  };
  await session.start("chat1", "chat_id", {});
  const sent = await session.appendNotice("notice on a card without the element");
  ok("v5.4 a missing notice element falls back to a whole-element replace", sent === true && calls.some((c) => c.path === "/c1/elements/notice" && c.method === "PUT"));
  ok("v5.4 the fallback is only used for the notice element", calls.filter((c) => c.path === "/c1/elements/notice/content").length === 1);
}

finish("v5.3 notice lane");
