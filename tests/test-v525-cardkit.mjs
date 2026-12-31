// Exercise the shipped request layer, cache, retry, queue and lifecycle methods.
// Only the transport, external SDK dependencies and unrelated rendering are fakes.
import { AsyncLocalStorage } from "node:async_hooks";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { cardJsonBudget, extractClass, loadBundle, makeCounter } from "./_harness.mjs";

const label = "v5.25 CardKit transport and lifecycle";
const { ok, finish } = makeCounter();
const file = process.argv[2] || process.env.BUNDLE || fileURLToPath(new URL("../patches/2026.12.24/patched.mjs", import.meta.url));
const src = loadBundle([null, null, file]);
if (!src.includes("function createCardTokens()") && !src.includes("captureTenantReplayAuthority")) {
  console.log("SKIP  " + label + " (legacy request layer)");
  finish(label);
}
function between(start, end) {
  const i = src.indexOf(start), j = src.indexOf(end, i + start.length);
  if (i < 0 || j < 0) throw new Error(`Missing production source: ${start} ... ${end}`);
  return src.slice(i, j);
}
const build = new Function("fetchWithSsrFGuard", "captureTenantReplayAuthority", `
  "use strict";
  const getFeishuCredentialOwner = x => x, getFeishuUserAgent = () => "offline";
  const resolveExpiresAtMsFromDurationSeconds = (seconds, {nowMs}) => nowMs + seconds * 1000;
  const provider_http_exports = {readProviderJsonResponse: r => r.json()};
  const truncateDisplayText = (s, n) => s.slice(0, n), escapeCardHtml = s => s, redactSecrets = s => s;
  ${between("const STREAMING_UPDATE_THROTTLE_MS =", "const CARD_ELEMENT_WRITE_DEADLINE_MS =")}
  const CARD_ELEMENT_WRITE_DEADLINE_MS = 20;
  ${cardJsonBudget(src)}
  ${between("const FEISHU_NOTICE_MAX_CHARS =", "function createFeishuNoticeBus()")}
  ${extractClass(src, "var FeishuStreamingSession = class")};
  return FeishuStreamingSession;
`);
function fixture(...responses) {
  const calls = [], counts = [], control = { tokens: 0, released: 0, current: true };
  const Session = build(async ({ url, init, signal }) => {
    let result;
    if (url.endsWith("/auth/v3/tenant_access_token/internal")) {
      result = { tenant_access_token: `offline-${++control.tokens}`, expire: 7200 };
    } else {
      const payload = JSON.parse(init.body);
      calls.push({ path: new URL(url).pathname, method: init.method, payload, signal: signal ?? init.signal,
        mode: payload.settings && JSON.parse(payload.settings).config.streaming_mode, auth: init.headers.Authorization });
      const next = responses.shift();
      result = typeof next === "function" ? await next() : next ?? {};
    }
    const { status = 200, ...data } = result;
    return { response: new Response(JSON.stringify({ code: 0, ...data }), { status }), release: async () => { control.released++; } };
  }, () => () => { if (!control.current) throw new Error("authority changed"); });
  const session = new Session({}, { appId: "offline", domain: "feishu" }, undefined, kind => counts.push(kind));
  session.state = { cardId: "card", messageId: "message", sequence: 1, sentText: "a", currentText: "a", sentElements: new Map() };
  return { session, calls, counts, control };
}
const expiredToken = { status: 401, code: 99991663 };
{
  const { session, calls, counts, control } = fixture(expiredToken, {});
  ok("refresh succeeds through the real token cache", await session.updateProgress("one") && control.tokens === 2);
  ok("refresh replays the identical payload with a fresh token", calls.length === 2 && calls[0].auth !== calls[1].auth && JSON.stringify(calls[0].payload) === JSON.stringify(calls[1].payload));
  ok("each physical CardKit attempt is counted once", counts.filter(k => k === "card").length === 2);
  ok("both token and both card responses are released", control.released === 4);
  ok("subsequent requests reuse the refreshed token", await session.updateProgress("two") && control.tokens === 2 && calls[2]?.auth === calls[1]?.auth);
}
{
  const { session, calls, control } = fixture(expiredToken, expiredToken);
  ok("a second token rejection stops replay", !await session.updateNotice("stop") && calls.length === 2 && control.tokens === 2);
}
{
  const { session, calls, control } = fixture(() => { control.current = false; return expiredToken; });
  ok("changed authority blocks token refresh and replay", !await session.updateProgress("stop") && calls.length === 1 && control.tokens === 1);
}
async function stops(result) {
  const { session, calls } = fixture(result);
  return !await session.appendNotice("limited") && calls.length === 1 && session.noticeCount === 0;
}
ok("HTTP 429 never triggers a notice replacement", await stops({ status: 429 }));
ok("99991400 never triggers a notice replacement", await stops({ code: 99991400 }));
ok("99991403 never triggers a notice replacement", await stops({ code: 99991403 }));
ok("permission failure never triggers a notice replacement", await stops({ status: 403 }));
{
  const { session, calls } = fixture({ code: 200850 }, {}, {}, { code: 99991400 }, {});
  session.lastState = session.state;
  session.state = null;
  session.closed = true;
  ok("an unwritten late answer still falls back", await session.continueClosed("abc") === null);
  ok("failed late answer closes the reopened card", calls.map(c => c.mode).filter(m => m !== undefined).join() === "false,true,false" && calls.at(-1).mode === false);
  ok("cleanup preserves the highest sequence", session.lastState?.sequence === calls.at(-1).payload.sequence && session.closed && !session.state);
  const last = calls.at(-1).payload.sequence;
  await session.appendNotice("later");
  ok("later notice never reuses a consumed sequence", calls[5]?.payload.sequence > last);
}
{
  const { session, calls } = fixture({ code: 300309 }, {}, {}, { status: 429 }, {});
  session.lastState = session.state;
  session.state = null;
  session.closed = true;
  ok("a failed reopened notice is not reported delivered", !await session.appendNotice("later") && session.noticeCount === 0);
  ok("a failed reopened notice recloses and retains sequence", calls.length === 5 && calls[4].mode === false && session.lastState?.sequence === calls[4].payload.sequence);
}
{
  const { session, calls } = fixture();
  session.state.sentElements.set("progress", "A");
  await Promise.all([session.updateProgress("B"), session.updateProgress("A")]);
  ok("A-B-A coalescing retains latest local and remote progress", session.state.sentElements.get("progress") === "A" && (!calls.length || calls.at(-1).payload.content === "A"));
}
{
  const { session, calls } = fixture();
  for (const text of ["first", "two", "three", "four", "five"]) await session.appendNotice(text);
  await session.appendNotice("first");
  ok("a folded notice can become visible again", session.noticeCount === 6 && calls.at(-1).payload.content.includes("first"));
  await session.appendNotice("first");
  ok("an identical visible notice is still deduplicated", session.noticeCount === 6);
}
{
  // Deliberately ignore cancellation in the transport: late responses must be harmless.
  let resume;
  const delayed = new Promise(resolve => { resume = resolve; });
  const { session, calls } = fixture(() => delayed);
  ok("stalled write leaves the queue at its deadline", !await session.updateProgress("stale"));
  ok("deadline aborts the underlying request", calls[0]?.signal?.aborted === true);
  ok("new write can finish before old response arrives", await session.updateProgress("fresh"));
  resume({ code: 300309 });
  await new Promise(resolve => setImmediate(resolve));
  ok("late closed-window error cannot reopen or expire a fresh card", calls.length === 2 && !session.expired && session.state?.sentElements.get("progress") === "fresh");
}
{
  // Keep the two real per-turn maps and the actual async context selector. The
  // channel prefix falls through to ordinary delivery when no card owns a send.
  const { scoped, makeBus } = new Function("FeishuTurnStorage", `
    "use strict";
    ${between("const FEISHU_NOTICE_MAX_CHARS =", "const feishuNoticeBus = globalThis")}
    return { scoped: createScopedFeishuNotices(), makeBus: createFeishuNoticeBus };
  `)(AsyncLocalStorage);
  const channelName = path.basename(file) === "patched.mjs" ? "channel.patched.mjs" : src.match(/from "\.\/(channel-[\w-]+\.mjs)"/)?.[1];
  if (!channelName) throw new Error("Missing channel import");
  const channel = readFileSync(path.join(path.dirname(file), channelName), "utf8");
  const start = channel.indexOf("async function sendOutboundText(params)");
  const end = channel.indexOf("const commentResult = await sendCommentThreadReply", start);
  if (start < 0 || end < 0) throw new Error("Missing outbound gate");
  const send = new Function("globalThis", "reportFeishuOutboundDelivery", `
    "use strict";
    ${channel.slice(start, end)} return null; }
    return sendOutboundText;
  `)({ __feishuNoticeBusV2: scoped }, result => result);
  const post = (text, overrides = {}) => send({ ctx: { to: "chat:oc_shared", accountId: "account", ...overrides }, text, noticeLane: "notice" });
  const seen = [];
  function turn(id) {
    const bus = makeBus();
    bus.register("oc_shared", {
      appendNotice: async text => { seen.push(`${id}:${text}`); return true; },
      noticeMessageId: () => `message-${id}`, noticeCardId: () => id, isActive: () => true
    }, "account");
    return bus;
  }
  const a = turn("A"), b = turn("B");
  let releaseA, releaseLate, late;
  const ready = new Promise(resolve => { releaseA = resolve; });
  const afterTurn = new Promise(resolve => { releaseLate = resolve; });
  const first = scoped.runTurn(a, async () => {
    await ready;
    late = afterTurn.then(() => post("late"));
    return post("first");
  });
  await scoped.runTurn(b, async () => {
    releaseA();
    const [one, two] = await Promise.all([first, post("second")]);
    ok("same-chat concurrent turn A targets only A", one?.cardId === "A");
    ok("same-chat concurrent turn B targets only B", two?.cardId === "B");
    releaseLate();
    ok("late continuation retains the originating turn", (await late)?.cardId === "A");
    ok("a different account cannot claim the card", await post("account", { accountId: "elsewhere" }) === null);
    ok("thread-targeted delivery bypasses the card gate", await post("thread", { threadId: "other-thread" }) === null);
    ok("a different chat cannot claim the card", await post("chat", { to: "oc_other" }) === null);
  });
  ok("unscoped jobs use normal delivery", await post("detached") === null);
  ok("no rejected or duplicate notice reached a card", seen.sort().join() === "A:first,A:late,B:second");
}
finish(label);
