// Phase-1 spike only — throwaway code, not product surface (console.log allowed).
const HOST = "com.arki.dunton_spike";

function setBadge(text, color) {
  chrome.action.setBadgeText({ text });
  chrome.action.setBadgeBackgroundColor({ color });
}

async function runSpike(trigger) {
  const results = { trigger, at: new Date().toISOString() };
  try {
    results.pong = await chrome.runtime.sendNativeMessage(HOST, { type: "ping" });
    setBadge("1/2", "#cc9900");
    results.cli = await chrome.runtime.sendNativeMessage(HOST, { type: "cli_probe" });
    const ok = Boolean(results.pong?.ok && results.cli?.ok);
    setBadge(ok ? "OK" : "ERR", ok ? "#00aa00" : "#aa0000");
    chrome.action.setTitle({
      title: ok
        ? `Dunton spike OK — parent: ${results.pong.parent}, codex ${results.cli.codex.version}, claude ${results.cli.claude.version}`
        : `Dunton spike partial: ${JSON.stringify(results.cli)}`,
    });
  } catch (e) {
    // Typical failure: "Specified native messaging host not found."
    results.error = String(e?.message ?? e);
    setBadge("ERR", "#aa0000");
    chrome.action.setTitle({ title: `Dunton spike failed: ${results.error}` });
  }
  await chrome.storage.local.set({ lastRun: results });
  console.log("[dunton-spike]", results);
}

chrome.runtime.onInstalled.addListener(() => runSpike("install"));
chrome.runtime.onStartup.addListener(() => runSpike("startup"));
chrome.action.onClicked.addListener(() => runSpike("click"));
