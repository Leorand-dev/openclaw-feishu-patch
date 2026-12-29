// v5.1 outbound card policy — renderMode "card" must not turn every agent-initiated
// outbound text (yield acknowledgments, cron/announce notices, message-tool sends) into
// its own card. Card-worthy content (fenced code / markdown table) keeps the card; plain
// status lines go out as rich-text posts, exactly like renderMode "auto".
//
// The fix lives in the *channel* bundle (the module that owns the outbound adapter), so
// this suite reads a channel bundle next to the monitor bundle it is given: the release
// copy `channel.patched.mjs`, or the live `channel-*.mjs` of an installed plugin (so the
// assertions also run on a deployed host). A live bundle that carries no patch belongs to
// a build this release does not patch, so the suite self-skips instead of describing a
// different file — the deploy scripts check the installed channel hash themselves.
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { loadBundle, makeCounter } from "./_harness.mjs";

const bundlePath = process.argv[2]
  || path.join(path.dirname(fileURLToPath(import.meta.url)), "../patches/2026.12.1/patched.mjs");
const bundleDir = path.dirname(bundlePath);
const PATCHED_MARKER = 'const useCard = renderMode !== "raw" && shouldUseFeishuCard(text)';
const manifest = JSON.parse(fs.readFileSync(new URL("../patches/MANIFEST.json", import.meta.url), "utf8"));
const patchedSha = createHash("sha256").update(fs.readFileSync(bundlePath)).digest("hex");
const releaseRow = manifest.versions.find((row) => row.patched_sha256 === patchedSha);
const resolveChannel = () => {
  const release = path.join(bundleDir, "channel.patched.mjs");
  if (fs.existsSync(release)) return { path: release, text: fs.readFileSync(release, "utf-8") };
  const monitorText = fs.readFileSync(bundlePath, "utf-8");
  const imports = [...new Set([...monitorText.matchAll(/\bfrom\s+["']\.\/(channel-[^/"']+\.mjs)["']/g)].map((match) => match[1]))];
  if (imports.length !== 1) return null;
  const full = path.join(bundleDir, imports[0]);
  if (fs.existsSync(full)) {
    const text = fs.readFileSync(full, "utf-8");
    if (text.includes(PATCHED_MARKER)) return { path: full, text };
    // Supported legacy builds deliberately have no channel patch. Their monitor
    // bundle is still reviewed, but this channel-owned suite is not applicable.
    if (releaseRow && !releaseRow.channel) return null;
    throw new Error(`The imported channel bundle is missing the outbound patch: ${imports[0]}`);
  }
  return null;
};
const resolvedChannel = resolveChannel();
const { ok, finish } = makeCounter();

if (!resolvedChannel) {
  console.log("SKIP  v5.1 outbound card suite (no patched channel bundle next to the monitor bundle)");
  finish("v5.1 outbound card policy (not applicable)");
}

const channelPath = resolvedChannel.path;
const channel = resolvedChannel.text;
const monitor = loadBundle();

const OLD_RULE = 'const useCard = (renderMode === "card" || renderMode === "auto" && shouldUseFeishuCard(text)) && withinCardTableLimit(text);';
const NEW_RULE = 'const useCard = renderMode !== "raw" && shouldUseFeishuCard(text) && withinCardTableLimit(text);';

ok("v5.1 the outbound adapter no longer makes every outbound text a card", !channel.includes(OLD_RULE));
ok("v5.1 the outbound card decision is content-based", channel.includes(NEW_RULE));
ok("v5.1 the new decision appears exactly once", channel.split(NEW_RULE).length - 1 === 1);
ok("v5.1 raw render mode still never renders a card", NEW_RULE.includes('renderMode !== "raw"'));
ok("v5.1 the shared card-worthy heuristic is still what decides", channel.includes("as shouldUseFeishuCard"));
ok("v5.1 card chunking for card-worthy content is still wired", channel.includes("chunkFeishuCardMarkdown"));
ok("v5.1 card delivery for card-worthy content is unchanged", channel.includes("sendStructuredCardFeishu"));
ok("v5.1 the streaming answer path still renders cards", monitor.includes("useCard: true"));
const hasV53 = monitor.includes('const FEISHU_NOTICE_BUS_KEY = "__feishuNoticeBusV2";');
if (hasV53) {
ok("v5.3 the monitor bundle publishes the v2 notice bus", monitor.includes('const FEISHU_NOTICE_BUS_KEY = "__feishuNoticeBusV2";'));
ok("v5.3 the outbound adapter asks the v2 notice bus with a lane", channel.includes("globalThis.__feishuNoticeBusV2") && channel.includes("lane: noticeLane"));
ok("v5.3 a closed card keeps its state so it can be continued", monitor.includes("this.lastState = finalState;"));
ok("v5.3 the card accepts a delivery notice and reopens for it", monitor.includes('async appendNotice(text, lane = "notice")') && monitor.includes('await entry.session.appendNotice(clean, lane === "progress" ? "progress" : "notice")'));
ok("v5.3 the dispatcher registers the card under every outbound target", monitor.includes("feishuNoticeBus.register(noticeTargets?.length ? noticeTargets : sendTarget, session, account.accountId);"));
ok("v5.3 long texts are never swallowed into the card", monitor.includes("clean.length > FEISHU_NOTICE_MAX_CHARS"));
ok("v5.19 answers, captions, tts and comment targets are pinned to the never lane", channel.split('noticeLane: "never"').length - 1 >= 5);
ok("v5.3 the reply text lane follows the turn hook", channel.includes("noticeLane: resolveFeishuNoticeLane(ctx),"));
ok("v5.3 the gate is skipped for an explicit reply anchor", channel.includes('if (noticeLane !== "never" && !replyToMessageId && !replyInThread)') || channel.includes('if (noticeLane !== "never" && !params.replyToId && !ctx.threadId)'));
ok("v5.3 a v5.2 channel is never folded by the v2 bus", monitor.includes('if (lane !== "progress" && lane !== "notice") return null;'));

// behavioral: the lane resolver is pure, so it can be evaluated directly
const laneStart = channel.indexOf("function resolveFeishuNoticeLane(ctx) {");
const laneEnd = channel.indexOf("\n}\n", laneStart);
if (laneStart >= 0 && laneEnd > laneStart) {
  const resolveLane = new Function(`${channel.slice(laneStart, laneEnd + 3)}\nreturn resolveFeishuNoticeLane;`)();
  ok("v5.3 a block payload rides the progress lane", resolveLane({ replyPayloadSendingHook: { kind: "block" } }) === "progress");
  ok("v5.3 a final payload never folds", resolveLane({ replyPayloadSendingHook: { kind: "final" } }) === "never");
  ok("v5.3 an agent-initiated send rides the notice lane", resolveLane({}) === "notice");
  ok("v5.3 an explicit never lane wins", resolveLane({ noticeLane: "never" }) === "never");
  ok("v5.19 an explicit never lane wins over a block hook", resolveLane({ noticeLane: "never", replyPayloadSendingHook: { kind: "block" } }) === "never");
  ok("v5.3 a hook-less final answer never folds", resolveLane({ replyPayloadSendingHook: { kind: "final" }, noticeLane: "notice" }) === "never");
} else {
  ok("v5.3 the lane resolver is present in the channel bundle", false);
}

}
finish("v5.1 outbound card policy");
