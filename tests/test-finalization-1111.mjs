// 2026.11.1 batch6 — final status line, progress element, details finalization, retries.
import { loadBundle, makeCounter, extractArrow, extractConstLine, v50Prelude, normalizeCardKitArgs } from "./_harness.mjs";

const src = loadBundle();
const hasV4 = src.includes("const LAYOUT_V4 = true;");
const hasV41 = src.includes("lastContentWriteFailureAt");
const hasV50 = src.includes("ANSWER_PAGE_MAX_BYTES");
const { ok, finish } = makeCounter();

const finalLine = extractArrow(src, "buildFinalStatusLine");
const combined = extractArrow(src, "buildCombinedStreamText");
const progress = extractConstLine(src, "formatProgressLine");
const finalSandbox = new Function(`
  let aggregatedToolTotal = 2;
  let cardStartedAt = Date.now() - 62000;
  let statusLine = "";
  ${v50Prelude(src)}
  const formatReasoningPrefix = () => "";
  const formatElapsedDuration = (ms) => { const s = Math.max(0, Math.floor(ms / 1000)); return s < 60 ? s + "s" : Math.floor(s / 60) + "m" + String(s % 60).padStart(2, "0") + "s"; };
  ${finalLine}
  ${combined}
  ${progress}
  const formatDoneLine = (v) => v ? \`<font color='green'>\${v}</font>\` : "";
  const line = buildFinalStatusLine();
  statusLine = line;
  return { line, text: buildCombinedStreamText("", "answer"), progressLine: formatProgressLine(line), doneLine: formatDoneLine(line) };
`)();

ok("final line includes completion and tool count", finalSandbox.line.startsWith("✅ 完成") && (hasV4 ? finalSandbox.line.includes("2 个工具") && !finalSandbox.line.includes("已执行") : finalSandbox.line.includes("已执行 2 个工具")));
ok("final line includes duration", /1m0[12]s/.test(finalSandbox.line));
ok("answer text no longer embeds the status line", finalSandbox.text === "answer");
ok("final status line is rendered as grey progress text", hasV4 ? finalSandbox.doneLine.startsWith("<font color='green'>✅ 完成") && finalSandbox.doneLine.endsWith("</font>") : finalSandbox.progressLine.startsWith("<font color='grey'>✅ 完成") && finalSandbox.progressLine.endsWith("</font>"));

// Layout v3: the 💭 blockquote is only a "still reasoning" placeholder; it disappears as soon
// as answer text arrives, both in the live card and in the closed card.
const reasoningSandbox = new Function(`
  ${extractArrow(src, "formatReasoningPrefix")}
  ${extractArrow(src, "buildCombinedStreamText")}
  ${hasV4 ? src.match(/const buildContentText = [^\n]+/)[0] : extractArrow(src, "buildContentText")}
  ${hasV4 ? extractArrow(src, "buildThinkingPanelBody") : "const buildThinkingPanelBody = () => '';"}
  return { buildContentText, buildThinkingPanelBody };
`)();
ok("reasoning phase is answer-empty and lives in the panel on v4", hasV4
  ? reasoningSandbox.buildContentText("先看一下这个文件", "") === "" && reasoningSandbox.buildThinkingPanelBody("先看一下这个文件").includes("先看一下这个文件")
  : reasoningSandbox.buildContentText("先看一下这个文件", "").includes("💭 **Thinking**"));
ok("answer start drops the thinking blockquote", reasoningSandbox.buildContentText("先看一下这个文件", "答案是 42") === "答案是 42");
ok("long thinking never survives into answer content", !reasoningSandbox.buildContentText("很长的思考".repeat(50), "答案").includes("Thinking"));
ok("no-answer turns keep the thinking text visible", hasV4
  ? reasoningSandbox.buildThinkingPanelBody("先看一下这个文件").includes("先看一下这个文件")
  : reasoningSandbox.buildContentText("先看一下这个文件", "   ").includes("💭 **Thinking**"));
ok("every live preview write uses the same builder", (src.match(/flushStreamingCardUpdate\(buildContentText\(reasoningText, streamText\)\);/g) || []).length === (src.includes("ANSWER_PAGE_MAX_BYTES") ? 12 : src.includes("syncBufferedToolStateToCard") ? 11 : hasV4 ? 10 : 9));
ok("close writes the answer-only content", hasV50
  ? src.includes('const text = buildContentText(finalizedReasoningText, String(finalizedAnswerText ?? "").slice(pageOffsetToClose));')
  : src.includes("const text = buildContentText(finalizedReasoningText, finalizedAnswerText);"));
ok("non-extending snapshots use the element replace endpoint", src.includes("const replace = !isStreamingContentExtension(this.state.sentText, nextText);"));
ok("a shrinking content snapshot bypasses the throttle", src.includes("!isStreamingContentExtension(this.state.sentText, text) || shouldPushStreamingUpdate(this.state.sentText, text)"));

// Card writes differ by build: 11.7 routes them through `putElement()` (reopen on a
// closed window), older builds write inline and freeze the card on expiry. Evaluate
// the real card-write methods of the bundle under test.
const hasReopen = src.includes("async putElement(element, operation, action, body, token) {") || src.includes("async putElement(element, operation, action, body) {");
// v5.4: the completion line reports folded notices; older bundles call it without arguments.
const hasV519 = src.includes("buildFinalStatusLine(streamingToClose?.noticeCount)");
const hasV54 = hasV519 || src.includes("buildFinalStatusLine(streamingToClose.noticeCount)");
const finalStatusCall = hasV519
  ? "heldClose ? buildHeldStatusLine() : buildFinalStatusLine(streamingToClose?.noticeCount)"
  : hasV54
  ? "heldClose ? buildHeldStatusLine() : buildFinalStatusLine(streamingToClose.noticeCount)"
  : "heldClose ? buildHeldStatusLine() : buildFinalStatusLine()";
const methodStart = hasReopen
  ? src.indexOf(src.includes("\tasync putElement(element, operation, action, body, token) {") ? "\tasync putElement(element, operation, action, body, token) {" : "\tasync putElement(element, operation, action, body) {")
  : src.indexOf("\tasync writeCardContent(text, replace, onError) {");
const methodEnd = src.indexOf("\n\tasync writeElementContent", methodStart);
if (methodStart < 0 || methodEnd < 0) throw new Error("card write methods missing");
const methodsSrc = src.slice(methodStart, methodEnd);
// Use the real CardKit classifiers so reopen/retry/terminal decisions are exercised.
const helperStart = src.indexOf("/** CardKit codes that mean this card's streaming window is already over. */");
const helperEnd = src.indexOf("const delayMs = ", helperStart);
if (helperStart < 0 || helperEnd < 0) throw new Error("cardkit error helpers not found");
const cardKitHelpers = src.slice(helperStart, helperEnd);
const buildSession = new Function(`
  const STREAMING_CLOSED_ERROR = /\\(code=(200850|300309)\\)$/;
  const CARD_WRITE_RETRY_MAX_ATTEMPTS = 3;
  const CARD_WRITE_RETRY_BASE_DELAY_MS = 1;
  const CARD_CONTENT_REPLACE_MAX_FAILURES = 2;
  const CARD_CONTENT_WRITE_MAX_FAILURES = 3;
  ${cardKitHelpers}
  const delayMs = async () => {};
  const getCardTokens = () => () => Promise.resolve({ token: 'token', expiresAt: 0 });
  const createManagedMessageAttempt = (_client, fn) => async () => fn();
  const assertSuccessfulCardKitResponse = async () => {};
  return class {
    constructor(calls, errors, log) {
      this.state = { cardId: "card", sequence: 0 };
      this.expired = false;
      this.lastWriteError = void 0;
      this.contentReplaceBlocked = false;
      this.contentReplaceFailures = 0;
      this.contentWriteBlocked = false;
      this.contentWriteFailures = 0;
      this.calls = calls;
      this.errors = errors;
      this.log = log;
    }
    markStreamingExpired() { this.expired = true; }
    async requestCardKit(...kitArgs) {
      const [path, operation, method, body] = ["POST", "PUT", "PATCH", "DELETE"].includes(kitArgs[2]) ? kitArgs : [kitArgs[0], kitArgs[1], kitArgs[3], kitArgs[4], kitArgs[2]];
      const payload = typeof body === "function" ? body() : body;
      this.calls.push({ path, operation, method, payload });
      const error = this.errors[this.calls.length - 1];
      if (error) throw error;
      return { code: 0 };
    }
    ${methodsSrc}
  };
`);

const closedWriteError = (code = 200850) => {
  const error = new Error(`Update card element content failed: ErrMsg: card streaming timeout;  (code=${code})`);
  error.feishuCode = code;
  return error;
};

async function runWrite(errors) {
  const calls = [];
  const logs = [];
  const Session = buildSession();
  const session = new Session(calls, errors, (line) => logs.push(line));
  let reported;
  const sent = await session.writeCardContent("hello", false, (error) => { reported = error; });
  return { sent, calls, reported, session, logs };
}

const transient = await runWrite([{ httpStatus: 500 }, null]);
ok("transient card write retries", transient.sent === true && transient.calls.length === 2);
ok("recovered retry does not report finalization error", transient.reported === undefined);
ok("each card write attempt targets the same element", new Set(transient.calls.map((call) => call.path)).size === 1);
ok("a retry either replays or refreshes the write sequence", hasReopen ? transient.calls[0].payload.sequence !== transient.calls[1].payload.sequence : transient.calls[0].payload.sequence === transient.calls[1].payload.sequence);
const permanent = await runWrite([{ httpStatus: 400 }]);
ok("permanent card write does not retry", permanent.sent === false && permanent.calls.length === 1);
ok("permanent card write reports error once", permanent.reported?.httpStatus === 400);

const reopened = await runWrite([closedWriteError(200850), null, null, null]);
ok("a closed window follows the build's reopen policy", hasReopen ? reopened.sent === true && reopened.session.expired === false : reopened.sent === false && reopened.session.expired === true);
ok("reopen patches streaming_mode only when supported", hasReopen ? reopened.calls.filter((call) => call.operation === "reopen").length === 2 : reopened.calls.every((call) => call.operation !== "reopen"));
ok("closed-window write handling is bounded", reopened.calls.length <= 4);
ok("closed-window detector is version-appropriate", src.includes("STREAMING_CLOSED_ERROR_CODES") && (src.includes("const STREAMING_CLOSED_ERROR = ") === hasReopen));
ok("HTTP 400 card responses are parsed when reopen is supported", src.includes("response.status !== 400") === hasReopen);
ok("card reopen is logged when supported", src.includes("reopening the card") === hasReopen);
ok("delta preview dedupe is adopted when supported", src.includes("previewBlockOffset") === hasReopen);

ok("idle hold defers mid-tool idle close", src.includes("const CARD_IDLE_HOLD_MS = 8e3;") && src.includes("onIdle: () => {") && src.includes("scheduleIdleHold();"));
ok("idle hold is bounded and re-checks tool activity", src.includes("idleHoldRenewals < CARD_IDLE_HOLD_MAX_RENEWALS") && src.includes("const stillHolding = aggregatedToolTotal > 0 && !streamText.trim() && streaming?.isActive();"));
ok("activity refreshes an armed hold", src.includes("const refreshIdleHold = () => {") && src.includes("refreshIdleHold();"));
ok("held close keeps tool counts and uses neutral line", src.includes("if (!heldClose) {") && src.includes(finalStatusCall));
ok("cleanup cancels a pending hold and the v5.9 timers", src.includes("clearIdleHold();")
  && src.includes("if (typeof stopToolHeartbeat === \"function\") stopToolHeartbeat();")
  && src.includes("clearTimeout(blockIdleGraceTimer);"));
ok("tool phase completes when answer starts", (src.match(/toolPhaseCompleted = true;/g) || []).length >= 2);
ok("close settings writes retry", src.includes("Close failed after retries"));
ok("close writes completion line via finalStatusLine", src.includes(finalStatusCall) && (hasV4 ? src.includes("heldClose ? formatProgressLine(finalStatusLine) : formatDoneLine(finalStatusLine)") : src.includes("statusLine: formatProgressLine(finalStatusLine)")));
ok("no dead status-line assignment after the state reset", !src.includes("statusLine = finalStatusLine;"));
ok("final details are computed before state reset", src.indexOf("const finalDetails = disposition") > 0 && src.indexOf("const finalDetails = disposition") < src.indexOf("resetStreamingState();"));
ok("final card close passes status line and details", src.includes("closeWithResult(text, {") && (hasV4 ? src.includes("heldClose ? formatProgressLine(finalStatusLine) : formatDoneLine(finalStatusLine)") && src.includes("detailsElement: finalDetails") : src.includes("statusLine: formatProgressLine(finalStatusLine)") && src.includes("details: finalDetails")));
ok("reasoning payloads never become answer text", src.includes("if (payload.isReasoning === true)") && src.includes("reasoningText = formatReasoningMessage(payload.text);"));
ok("commentary payloads are routed to the progress line", src.includes("if (payload.isCommentary === true)") && src.includes("noteCommentaryLine(payload.text);"));
ok("recognized tool rows are built for the bundle's card policy", hasReopen
  ? src.includes("if (parsedToolSummary) {") && src.includes("if (await aggregateToolSummary(parsedToolSummary)) return noVisibleFeishuReplyDelivery;")
  : src.includes("if (parsedToolSummary && await aggregateToolSummary(parsedToolSummary)) return noVisibleFeishuReplyDelivery;"));
ok("tool rows that cannot join a card never fall back to a message bubble", hasReopen
  ? !src.includes("if (parsedToolSummary && await aggregateToolSummary(parsedToolSummary)) return noVisibleFeishuReplyDelivery;")
  : !src.includes("if (parsedToolSummary) {"));
ok("empty tool turn removes the details panel", src.includes('deleteElementForcedNow("detailspanel")') && src.includes('deleteElementForcedNow("divider")'));
ok("non-empty tool turn replaces details with column_set", hasV4 ? src.includes('putElementPayload("detailspanel", options.detailsElement, "replace")') : src.includes('putElementPayload("detailspanel_body", options.details, "replace")'));
ok("discard path preserved", src.includes("if (disposition === \"discarded\") closed = await streamingToClose.discard();"));
if (src.includes("CARD_ANSWER_MAX_BYTES")) {
  ok("v4.8 card capacity, not the text chunk limit, decides the discard",
    src.includes("const CARD_ANSWER_MAX_BYTES = ")
    && src.includes("cardContentJsonBytes(text) > CARD_ANSWER_MAX_BYTES")
    && !src.includes("text.length > textChunkLimit"));
  ok("v5.9 the card budget is measured on the serialised element",
    src.includes("const cardContentJsonBytes = (text) => Buffer.byteLength(JSON.stringify(String(text ?? \"\")), \"utf8\");")
    && src.includes("const CARD_OTHER_ELEMENTS_RESERVE_BYTES = 4e3;"));
}
if (src.includes("BLOCK_IDLE_CLOSE_GRACE_MS")) {
  ok("v4.9 block streaming holds the card open for the late final payload",
    src.includes("const BLOCK_IDLE_CLOSE_GRACE_MS = 2500;")
    && src.includes("if (coreBlockStreamingEnabled && streaming?.isActive()) {")
    && src.includes("blockIdleGraceTimer.unref?.();"));
  ok("v4.9 a final reply already visible in the closed card is not re-sent",
    src.includes("const matchesClosedStreamingSettlement = lastStreamingSettlement !== void 0")
    && src.includes("(deliveredFinalTexts.has(text) || matchesClosedStreamingSettlement)"));
}
ok("no legacy status element in finalizer", !src.includes("deleteStatusElement") && !src.includes("keepStatus"));
ok("prewarm status line is wired", src.includes("const PREWARM_STATUS_LINE") && src.includes("applyPrewarmStatus();"));
ok("prewarm is cleared when output starts", src.includes('updateProgress(statusLine ? formatProgressLine(statusLine) : "\\u200B")'));
ok("prewarm marker resets with streaming state", (src.match(/prewarmStatusLine = "";/g) || []).length >= 2);
ok("per-turn api call counter exists", src.includes("const feishuApiCallCounts = { card: 0, message: 0, reaction: 0 };") && src.includes("const noteFeishuApiCall = (kind) => {"));
ok("cardkit requests are counted", src.includes("this.onApiCall?.(\"card\");"));
ok("message sends and deletes are counted", (src.match(/this\.onApiCall\?\.\("message"\);/g) || []).length >= 2);
ok("typing reactions are counted", (src.match(/noteFeishuApiCall\("reaction"\);/g) || []).length >= 2);
ok("streaming session receives the counter callback", src.includes("new FeishuStreamingSession(createFeishuClient(account), creds,") && src.includes(", noteFeishuApiCall);"));
ok("turn api call total is logged at cleanup", src.includes("turn api calls: total=${apiCalls} card=${feishuApiCallCounts.card} message=${feishuApiCallCounts.message} reaction=${feishuApiCallCounts.reaction}"));

if (hasV41) {
  ok("v4.2 raw or non-preview modes keep tool rows on the normal message path",
    src.includes('previewStreamingEnabled && renderMode !== "raw" ? parseCollapsibleToolSummary'));
}

finish("2026.11.1 finalization/reliability");
