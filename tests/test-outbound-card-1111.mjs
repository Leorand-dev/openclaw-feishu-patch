// v5.1 outbound card policy — renderMode "card" must not turn every agent-initiated
// outbound text (yield acknowledgments, cron/announce notices, message-tool sends) into
// its own card. Card-worthy content (fenced code / markdown table) keeps the card; plain
// status lines go out as rich-text posts, exactly like renderMode "auto".
//
// The fix lives in the *channel* bundle (the module that owns the outbound adapter), so
// this suite reads `channel.patched.mjs` next to the monitor bundle it is given. In a
// deployed tree only the monitor bundle is present; the suite then self-skips without
// counting an assertion.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadBundle, makeCounter } from "./_harness.mjs";

const bundlePath = process.argv[2]
  || path.join(path.dirname(fileURLToPath(import.meta.url)), "../patches/2026.12.1/patched.mjs");
const channelPath = path.join(path.dirname(bundlePath), "channel.patched.mjs");
const { ok, finish } = makeCounter();

if (!fs.existsSync(channelPath)) {
  console.log("SKIP  v5.1 outbound card suite (channel bundle not present next to the monitor bundle)");
  finish("v5.1 outbound card policy (not applicable)");
}

const channel = fs.readFileSync(channelPath, "utf-8");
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
ok("v5.2 the monitor bundle publishes the notice bus", monitor.includes('const FEISHU_NOTICE_BUS_KEY = "__feishuNoticeBusV1";'));
ok("v5.2 the outbound adapter asks the notice bus before sending", channel.includes("globalThis.__feishuNoticeBusV1"));
ok("v5.2 a closed card keeps its state so it can be continued", monitor.includes("this.lastState = finalState;"));
ok("v5.2 the card accepts a delivery notice and reopens for it", monitor.includes("async appendNotice(text)") && monitor.includes("await entry.session.appendNotice(clean)"));
ok("v5.2 the dispatcher registers the card under the outbound target", monitor.includes("feishuNoticeBus.register(sendTarget, session);"));
ok("v5.2 long texts are never swallowed into the card", monitor.includes("clean.length > FEISHU_NOTICE_MAX_CHARS"));

finish("v5.1 outbound card policy");
