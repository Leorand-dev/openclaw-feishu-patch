// Offline regression tests: execute the shipped queue, page transition, close, idle,
// delivery recovery, notice bus and outbound adapter against in-memory transports.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { cardJsonBudget, extractArrow, extractConstLine, loadBundle, makeCounter } from "./_harness.mjs";

const label = "v5.19 runtime races/notice routing";
const { ok, finish } = makeCounter();
const file = process.argv[2] || process.env.BUNDLE || fileURLToPath(new URL("../patches/2026.12.18/patched.mjs", import.meta.url));
const src = loadBundle([null, null, file]);
const paging = src.includes("const breakAnswerPage = async");
const notices = src.includes("function createFeishuNoticeBus()");
if (!paging && !notices) {
  console.log("SKIP  " + label + " (no answer paging or notice bus)");
  finish(label);
}

function between(source, first, last) {
  const start = source.indexOf(first);
  const end = source.indexOf(last, start + first.length);
  if (start < 0 || end < 0) throw new Error(`Missing source boundaries: ${first} ... ${last}`);
  return source.slice(start, end);
}
function deferred() {
  let resolve, reject;
  const promise = new Promise((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
}

if (paging) {
  const queueSource = [
    cardJsonBudget(src), extractConstLine(src, "ANSWER_PAGE_MAX_COUNT"),
    extractConstLine(src, "buildContentText"),
    between(src, "const answerPageText = ", "const applyPrewarmStatus = "),
    between(src, "const resetStreamingState = ", "const updateStreamingStatusLine = "),
    between(src, "const streamingRecoveries = ", "const throwStreamingDeliveryFailure = ")
  ].join("\n");
  // Tiny budgets exercise UTF-16 offsets versus UTF-8/JSON byte counts. Closing
  // retires a session immediately, before the transport acknowledges the old page.
  const makeTurn = new Function("deferred", "mode", "pageBudget", `
    "use strict";
    const ANSWER_PAGE_MAX_BYTES = pageBudget;
    let streamingEnabled = true, renderMode = "card", toolEvents = [], reasoningText = "", streamText = "", statusLine = "";
    let streamingStartPromise = null, partialUpdateQueue = Promise.resolve(), answerPageIndex = 1, answerPageOffset = 0, answerPagePrefix = "";
    let answerPagePending = false, turnClosing = false, idleHeldClose = false, lastClosedSession, lastPartial;
    let streaming, inFlightStreamingClose, closingStreamingText, lastStreamingSettlement, visibleReplySent = false;
    let aggregatedToolTotal = 0, lastToolLabel, lastToolDetail, toolPhaseStartedAt, toolPhaseCompleted, toolEventsDropped, cardStartedAt;
    let prewarmStatusLine, commentaryStatusLine, structuredToolTotal, modelWaitLine, snapshotBaseText, hasStreamingFinalText, toolFailureCount, turnStartedAt;
    const snapshotPrefixLengths = new Map(), toolCallIndex = new Map(), settledToolCalls = new Set(), callStartTimes = new Map();
    let idleRequestedForReply = false, idleSideEffectsPromise = Promise.resolve(), activeIdleSideEffectsPromise;
    const typingCallbacks = {}, pendingStreamingDeliveries = [], createDeferred = deferred;
    const params = {runtime:{log:()=>{},error:()=>{}}}, account = {accountId:"acc"}, agentId="a", identity={}, responsePrefixContextProvider=()=>undefined;
    const resolveCardNote=()=>"note", formatProgressLine=x=>x, formatDoneLine=x=>x, buildHeldStatusLine=()=>"held", buildFinalStatusLine=()=>"done";
    const buildDetailsElement=()=>"details", buildThinkingDetailsElement=()=>"thinking", buildDetailsContent=()=>"", noVisibleFeishuReplyDelivery={visibleReplySent:false};
    const deliveredFinalTexts=new Set(), stopToolHeartbeat=()=>{}, clearIdleHold=()=>{}, withinCardTableLimit=()=>true;
    const isChannelPartialDeliveryError=e=>Boolean(e?.deliveryResult), toStringifiedError=e=>e;
    const createFeishuPartialReplyDeliveryError=(e,r)=>Object.assign(new Error(e.message),{deliveryResult:r, cause:e});
    const unpackDeliveryError=e=>({cause:e.cause??e, partial:e.deliveryResult});
    const mergeFeishuReplyDeliveryResults=(results,content)=>({visibleReplySent:results.some(r=>r.visibleReplySent),content,receipt:{platformMessageIds:[...new Set(results.flatMap(r=>r.receipt?.platformMessageIds??[]))]}});
    const entered=deferred(), release=deferred(), started=deferred(), ready=deferred();
    const sessions=[], visible=[], fallback=[], updates=[];
    const sendTextReply=async content=>{
      fallback.push(content);
      if(mode==="partial-fallback-failure")throw new Error("fallback failed before send");
      if(mode==="partial-fallback-partial"){
        const accepted=content.slice(0,1);visible.push(accepted);
        throw createFeishuPartialReplyDeliveryError(new Error("fallback partially sent"),{content:accepted,visibleReplySent:true,receipt:{platformMessageIds:["fallback"]}});
      }
      visible.push(content);visibleReplySent=true;return {content,visibleReplySent:true,receipt:{platformMessageIds:["fallback"]}}
    };
    const sendChunkedTextReply=({text})=>sendTextReply(text);
    const makeSession=()=>{
      const index=sessions.length;
      const session={
        active:true, closes:0, discards:0, isActive(){return this.active}, updateProgress:async()=>true,
        async update(text){updates.push({index,text});return true},
        async discard(){this.active=false;this.discards++;return noVisibleFeishuReplyDelivery},
        async closeWithResult(content){
          this.closes++;this.active=false;
          if(!index){entered.resolve();await release.promise;}
          if(index && mode==="missing")return noVisibleFeishuReplyDelivery;
          if(index && (mode==="partial" || mode==="partial-fallback-failure" || mode==="partial-fallback-partial")){
            const prefix=content.slice(0,2);visible.push(prefix);
            throw createFeishuPartialReplyDeliveryError(new Error("final write failed"),{visibleReplySent:true,content:prefix,finalTextAccepted:false,receipt:{platformMessageIds:["page"+index]}});
          }
          visible.push(content);return {visibleReplySent:true,content};
        }
      };
      sessions.push(session);return session;
    };
    streaming=makeSession();
    const startStreaming=()=>{
      if(mode==="no-start")return;
      streaming=makeSession();
      streamingStartPromise=(async()=>{
        started.resolve();if(mode==="slow-start")await ready.promise;
        // Same non-awaited flush as the buffered tool replay in startStreaming.
        flushStreamingCardUpdate(streamText);
      })();
    };
    ${queueSource}
    return {
      entered,release,started,ready,sessions,visible,fallback,updates,deliveredFinalTexts,
      write(text){streamText=text;flushStreamingCardUpdate(text)},
      defer(content=streamText){return deferStreamingDelivery({content},"final").finalization},
      idle:queueIdleSideEffects,close:closeStreaming,discard:discardStreamingPreview,
       state:()=>({streaming,answerPageOffset,answerPagePrefix,answerPageIndex,answerPagePending,turnClosing,lastStreamingSettlement,inFlightStreamingClose})
    };
  `);
  const prefix = "💡abcdefgh", suffix = "末尾!", answer = prefix + suffix;
  const begin = async (mode, text = answer, budget = 12) => {
    const turn = makeTurn(deferred, mode, budget);
    turn.write(text);
    await turn.entered.promise;
    return turn;
  };
  const clean = turn => {
    const s = turn.state();
    return !s.streaming && !s.turnClosing && !s.inFlightStreamingClose && !s.answerPagePending && s.answerPageOffset === 0 && s.answerPageIndex === 1 && turn.sessions.every(session => !session.active);
  };

  const preview = await begin();
  const idle = preview.idle();
  await Promise.resolve();
  ok("v5.19 idle waits for the pending page handoff before reset", preview.state().inFlightStreamingClose && preview.state().answerPagePending);
  preview.release.resolve();
  await idle;
  ok("v5.19 idle closes both cards exactly once", clean(preview) && preview.sessions.length === 2 && preview.sessions.every(s => s.closes === 1));
  ok("v5.19 preview-only idle preserves the exact answer", preview.visible.join("") === answer && preview.visible[1] === suffix && !preview.fallback.length);
  ok("v5.19 idle reports the visible final page and remembers the full answer", preview.state().lastStreamingSettlement.result.visibleReplySent && preview.state().lastStreamingSettlement.content === answer && preview.deliveredFinalTexts.has(answer));

  const final = await begin();
  final.write(answer + "!");
  const pending = final.defer();
  const finalize = final.idle();
  await Promise.resolve();
  final.release.resolve();
  const [delivered] = await Promise.all([pending, finalize]);
  ok("v5.19 finalization takes the newest queued snapshot", delivered.visibleReplySent && delivered.content === answer + "!" && final.visible.join("") === answer + "!");
  ok("v5.19 page offset counts UTF-16 units, not bytes", final.state().lastStreamingSettlement.pageOffset === prefix.length && final.visible[0] === prefix);
  ok("v5.19 start replay cannot leave an active card or trigger duplicate fallback", clean(final) && !final.fallback.length && final.updates.every(e => e.index === 1 && e.text.startsWith(suffix)));

  const discarded = await begin();
  const cancel = discarded.discard();
  discarded.release.resolve();
  const retained = await cancel;
  ok("v5.19 discard during page close does not start a fresh preview", clean(discarded) && discarded.sessions.length === 1 && discarded.state().lastStreamingSettlement.disposition === "discarded");
  ok("v5.19 discard preserves the confirmed prefix for separate delivery", retained === prefix && discarded.visible.join("") === prefix && !discarded.fallback.length);

  const slow = await begin("slow-start");
  slow.release.resolve();
  await slow.started.promise;
  const drop = slow.discard();
  slow.ready.resolve();
  await drop;
  ok("v5.19 discard after next-page start retires that session without writing the tail", clean(slow) && slow.sessions[1].discards === 1 && !slow.updates.length);

  const missing = await begin("missing");
  const first = missing.defer(), repeated = missing.defer();
  const finishMissing = missing.idle();
  await Promise.resolve();
  missing.release.resolve();
  const [one, two] = await Promise.all([first, repeated, finishMissing]);
  ok("v5.19 undelivered final page recovers the suffix exactly once", clean(missing) && missing.visible.join("") === answer && missing.fallback.length === 1 && missing.fallback[0] === suffix);
  ok("v5.19 repeated completions retain full delivery content", one.content === answer && two.content === answer && one.visibleReplySent && two.visibleReplySent);

  const failedStart = await begin("no-start");
  const finishPreview = failedStart.idle();
  await Promise.resolve();
  failedStart.release.resolve();
  await finishPreview;
  ok("v5.19 failed next-page start still delivers a preview-only idle tail", clean(failedStart) && failedStart.visible.join("") === answer && failedStart.fallback[0] === suffix);

  const partial = await begin("partial");
  const outcomes = Promise.allSettled([partial.defer(), partial.idle()]);
  await Promise.resolve();
  partial.release.resolve();
  const [completion, close] = await outcomes;
  ok("v5.19 failed final write recovers only bytes not already visible", clean(partial) && partial.visible.join("") === answer && partial.fallback[0] === "!");
  ok("v5.19 recovery keeps the provider error and full delivery record", close.status === "rejected" && completion.status === "rejected" && completion.reason.deliveryResult.content === answer && completion.reason.deliveryResult.visibleReplySent);
  ok("v5.19 recovery retains the original card and fallback receipts", completion.reason.deliveryResult.receipt.platformMessageIds.join() === "page1,fallback" && completion.reason.deliveryResult.finalTextAccepted !== false);

  const failure = await begin("partial-fallback-failure");
  const failedOutcomes = Promise.allSettled([failure.defer(), failure.idle()]);
  await Promise.resolve();
  failure.release.resolve();
  const [failedCompletion] = await failedOutcomes;
  ok("v5.19 fallback failure reports exactly the visible prefix and partial tail", failedCompletion.status === "rejected" && failedCompletion.reason.deliveryResult.content === failure.visible.join("") && failedCompletion.reason.deliveryResult.content === answer.slice(0, -1));
  ok("v5.19 fallback failure retains the original card receipt", failedCompletion.reason.deliveryResult.receipt.platformMessageIds.join() === "page1");

  const partialFallback = await begin("partial-fallback-partial", prefix + "xyzmore");
  const partialFallbackOutcomes = Promise.allSettled([partialFallback.defer(), partialFallback.idle()]);
  await Promise.resolve();
  partialFallback.release.resolve();
  const [partialFallbackCompletion] = await partialFallbackOutcomes;
  ok("v5.19 partial fallback failure reports only confirmed text across both transports", partialFallbackCompletion.status === "rejected" && partialFallbackCompletion.reason.deliveryResult.content === partialFallback.visible.join("") && partialFallbackCompletion.reason.deliveryResult.content === prefix + "xyz");
  ok("v5.19 partial fallback failure retains both delivery receipts", partialFallbackCompletion.reason.deliveryResult.receipt.platformMessageIds.join() === "page1,fallback");

  const revised = await begin();
  const revisedClose = revised.idle();
  await Promise.resolve();
  revised.write("revised");
  revised.release.resolve();
  await revisedClose;
  ok("v5.19 a revised snapshot during close never inherits an old page offset", clean(revised) && revised.visible.at(-1) === "revised" && revised.state().lastStreamingSettlement.pageOffset === 0);

  const revisedDiscard = await begin();
  revisedDiscard.write("revised");
  const discardRevision = revisedDiscard.discard();
  revisedDiscard.release.resolve();
  ok("v5.19 discard returns the actual confirmed page text after snapshot revision", await discardRevision === prefix);

  const other = await begin("missing");
  const otherCompletion = other.defer("different completion");
  const finishOther = other.idle();
  await Promise.resolve();
  other.release.resolve();
  await Promise.all([otherCompletion, finishOther]);
  ok("v5.19 an unrelated completion never inherits the page offset", other.fallback[0] === "different completion");

  if (src.includes("const ANSWER_PAGE_MAX_COUNT = 3;")) {
    const long = prefix + "abcdefghijkl" + suffix;
    const three = await begin("ok", long);
    const closing = three.close();
    three.release.resolve();
    await closing;
    ok("v5.19 one draining update may finish three pages without an oversize preview", clean(three) && three.visible.length === 3 && three.visible.join("") === long && three.updates.every(e => Buffer.byteLength(e.text) <= 12));

    const growing = await begin("ok", "a".repeat(25000), 20000);
    const growthClose = growing.idle();
    await Promise.resolve();
    const newest = "a".repeat(25000) + "b".repeat(30000);
    growing.write(newest);
    growing.release.resolve();
    await growthClose;
    ok("v5.19 close pages a snapshot growing from 25 KB to 55 KB while draining", clean(growing) && growing.visible.length === 3 && growing.visible.join("") === newest && growing.visible.every(text => Buffer.byteLength(JSON.stringify(text)) <= 24000));
  }
}

if (paging) {
  const deliveryStart = src.indexOf("deliver: async (inputPayload, info) => {");
  const deliveryRest = src.slice(deliveryStart);
  const deliveryEnd = deliveryRest.search(/\n\s+},\n\s+onError: handleDeliveryError/);
  if (deliveryStart < 0 || deliveryEnd < 0) throw new Error("Missing reply delivery source boundaries");
  const makeDelivery = new Function("env", "with(env) { return ({" + deliveryRest.slice(0, deliveryEnd) + "\n}}).deliver; }");
  const deliverAfterFailedPageStart = async (text, discard = false) => {
    const sent = [], confirmedPrefix = "A".repeat(19999);
    const env = {
      blockIdleGraceTimer: null, previewStreamingEnabled: false, clearIdleHold() {},
      renderFeishuReplyPayload: async payload => ({ payload }), sendTarget: "oc_test", identity: {}, requiredMentionTargets: [],
      consumeFeishuPresentationFallbackMarker: payload => ({ payload }),
      streaming: null, params: { runtime: { error() {} } }, account: { accountId: "account" },
      resolveSendableOutboundReplyParts: payload => ({ text: payload.text, hasText: Boolean(payload.text), hasMedia: false, mediaUrls: [] }),
      snapshotPrefixLengths: new Map(), snapshotBaseText: "", streamText: confirmedPrefix + "preview tail", hasStreamingFinalText: false,
      mergeStreamingFinalText: (_previous, next) => next, getReplyPayloadTtsSupplement: () => undefined,
      streamingEnabled: true, renderMode: "card", coreBlockStreamingEnabled: false,
      cardContentJsonBytes: text => Buffer.byteLength(JSON.stringify(text)), ANSWER_PAGE_MAX_BYTES: 20000, ANSWER_PAGE_MAX_COUNT: 3, CARD_ANSWER_MAX_BYTES: 24000,
      withinCardTableLimit: () => true, lastStreamingSettlement: undefined, deliveredFinalTexts: new Set(),
      noVisibleFeishuReplyDelivery: { visibleReplySent: false }, mergeFeishuReplyDeliveryResults: (results, content) => ({ results, content }),
      inFlightStreamingClose: undefined, closingStreamingText: undefined, lastClosedSession: null,
      startStreaming() {}, streamingStartPromise: null, answerPagePending: false,
      isStreamingStartBackedOff: () => true, sentIndependentBlockText: false, mentionTargets: [], answerPageOffset: confirmedPrefix.length, answerPagePrefix: confirmedPrefix
    };
    const send = async content => { sent.push(content); return { visibleReplySent: Boolean(content), content }; };
    env.sendTextReply = send;
    env.sendPostReply = send;
    env.sendChunkedTextReply = ({ text }) => send(text);
    env.answerPageText = value => value.length > env.answerPageOffset ? value.slice(env.answerPageOffset) : "";
    env.discardStreamingPreview = async () => {
      if (!discard) throw new Error("Unexpected preview discard");
      env.answerPageOffset = 0;
      env.answerPagePrefix = "";
      env.streamText = "";
      return confirmedPrefix;
    };
    await makeDelivery(env)({ text }, { kind: "final" });
    return sent;
  };
  const revisedFinal = "replacement final answer";
  const revisedSent = await deliverAfterFailedPageStart(revisedFinal);
  ok("v5.19 a revised final after next-page start failure retains its full text", revisedSent.length === 1 && revisedSent[0] === revisedFinal);
  const retainedPrefix = "A".repeat(19999), finalTail = "final tail";
  const matchingSent = await deliverAfterFailedPageStart(retainedPrefix + finalTail);
  ok("v5.19 a matching final after next-page start failure sends only its missing tail", matchingSent.length === 1 && matchingSent[0] === finalTail);
  const oversizedTail = "B".repeat(41000);
  const discardedSent = await deliverAfterFailedPageStart(retainedPrefix + oversizedTail, true);
  ok("v5.19 separate delivery after discard retains the confirmed page prefix", discardedSent.length === 1 && discardedSent[0] === oversizedTail);
}

if (notices) {
  const bus = new Function(between(src, "const FEISHU_NOTICE_BUS_KEY =", "const feishuNoticeBus = ") + "\nreturn createFeishuNoticeBus();")();
  const routes = [], wait = deferred();
  const session = (id, gate) => ({
    isActive: () => true, noticeMessageId: () => id, noticeCardId: () => id,
    async appendNotice(text, lane) { routes.push([id, text, lane]); await gate; return true; }
  });
  const ctx = { to: "oc_test", accountId: "account" };
  const gate = text => bus.gate({ ...ctx, text, lane: "notice" });
  bus.register(ctx.to, session("old", wait.promise), ctx.accountId);
  const old = gate("one");
  bus.register("chat:" + ctx.to, session("new"), ctx.accountId);
  const next = await gate("two");
  wait.resolve();
  const previous = await old;
  const last = await gate("three");
  ok("v5.19 late notice completion returns its own receipt", previous.messageId === "old" && next.messageId === "new");
  ok("v5.19 a stale notice cannot restore the previous turn", last.messageId === "new" && routes.map(r => r[0]).join() === "old,new,new");

  const dir = path.dirname(file);
  const channelName = path.basename(file) === "patched.mjs" ? "channel.patched.mjs" : src.match(/from "\.\/(channel-[\w-]+\.mjs)"/)?.[1];
  if (!channelName) throw new Error("Cannot identify the imported channel bundle");
  const channel = fs.readFileSync(path.join(dir, channelName), "utf8");
  const sends = [];
  const env = {
    globalThis: { __feishuNoticeBusV2: bus }, FEISHU_TEXT_CHUNK_LIMIT: 4000,
    resolvePayloadMediaUrls: p => p.mediaUrls, normalizeStringEntries: x => x,
    isRecord: () => false, chunkFeishuMarkdown: x => x.split("|"), createReplyToFanout: () => () => undefined,
    normalizePossibleLocalImagePath: () => null, parseFeishuCommentTarget: () => null, readNativeFeishuCardJson: () => null,
    sendCommentThreadReply: async () => null, resolveFeishuAccount: () => ({ config: { renderMode: "raw" } }),
    resolveMarkdownTableMode: () => "off", materializeFeishuPostMarkdownSoftBreaks: x => x, convertMarkdownTables: x => x,
    resolveTextChunkLimit: () => 4000, resolveChunkMode: () => "length", chunkFeishuPostMarkdown: ({text}) => [text],
    createMessageReceiptFromOutboundResults: () => ({}), attachChannelToResult: (_, r) => r,
    sendMessageFeishu: async ({text}) => { sends.push(text); return { messageId: text, chatId: ctx.to }; },
    sendMedia: async ({mediaUrl}) => { sends.push(mediaUrl); return { messageId: mediaUrl }; }
  };
  // 12.22 moved the outbound adapter to the anchored context API and put the
  // reply helpers before toFeishuOutboundResult. Keep the old boundary for
  // earlier supported builds and include the two new helpers for 12.22+.
  const anchoredReplyMode = channel.includes("async function resolveFeishuPartReply(");
  const outboundHelpers = anchoredReplyMode ? [
    between(channel, "function resolveFeishuReplyMode(params) {", "async function resolveFeishuReplyAnchorMessageId("),
    between(channel, "async function resolveFeishuPartReply(ctx, replyToId) {", "function anchored(send) {"),
    'const topicAnchor = Symbol("feishuTopicAnchor");'
  ].join("\n") : "";
  const outboundSegment = between(channel,
    "function toFeishuOutboundResult(",
    anchoredReplyMode ? "const feishuOutbound = withFeishuOutboundSendAnchor({" : "function withFeishuOutboundSendContext(");
  const api = new Function(...Object.keys(env), [
    outboundHelpers,
    outboundSegment,
    "const feishuOutbound = {sendMedia,",
    between(channel, "\n\t\tsendText: async (ctx) => {", "\n\t\tsendMedia: async (ctx) => {"),
    "}; return { send:feishuOutbound.sendText, resolveFeishuNoticeLane, sendFeishuFallbackPayload, sendFeishuTtsSupplementPayload };"
  ].join("\n"))(...Object.values(env));
  const block = { ...ctx, replyPayloadSendingHook: { kind: "block" } };
  ok("v5.19 explicit never beats a block hook", api.resolveFeishuNoticeLane({ ...block, noticeLane: "never" }) === "never");
  await api.send({ ...block, text: "progress" });
  await api.send({ ...ctx, text: "notice" });
  ok("v5.19 ordinary progress and notices still fold", routes.slice(-2).map(r => r[2]).join() === "progress,notice");
  const count = routes.length;
  await api.send({ ...block, text: "pinned", noticeLane: "never" });
  await api.send({ ...ctx, text: "answer", replyPayloadSendingHook: { kind: "final" } });
  ok("v5.19 pinned blocks and finals send independently", sends.join() === "pinned,answer" && routes.length === count);
  await api.sendFeishuTtsSupplementPayload({ ctx: block, payload: { text: "tts", mediaUrls: ["voice"] }, supplement: {} });
  ok("v5.19 TTS text survives a block hook and precedes audio", sends.slice(-2).join() === "tts,voice" && routes.length === count);
  await api.sendFeishuFallbackPayload({ ctx, payload: { text: "caption", mediaUrls: ["photo"] }, separateMediaAndText: true });
  ok("v5.19 separate media fallback sends its own caption", sends.slice(-2).join() === "photo,caption" && routes.length === count);
  await api.sendFeishuFallbackPayload({ ctx: block, payload: { text: "first|second", mediaUrls: ["file"] } });
  ok("v5.19 all media text chunks stay independent under block hooks", sends.slice(-3).join() === "file,first,second" && routes.length === count);
}
finish(label);
