// Helpers shared by probes in competitors/probes/. Probes get a driver-neutral session, so these
// build page-side JavaScript expressions instead of using any one driver's API.

// Requests each URL from the page and reports which reached the network. fetch, not <script>:
// blockers replace well-known ad scripts with harmless stubs so pages keep working, and a stub
// fires onload exactly like the real script. A blocked fetch always rejects.
export function requestsReach(urls) {
  return `Promise.all(${JSON.stringify(urls)}.map(async (url) => {
    try {
      await fetch(url, { mode: "no-cors", cache: "no-store", signal: AbortSignal.timeout(15000) });
      return { url, reached: true };
    } catch (error) {
      return { url, reached: false, why: String(error && error.name) };
    }
  }))`;
}

// A request no blocker stops; if it fails, the network is the problem, not the feature.
export const controlUrl = "https://cdnjs.cloudflare.com/ajax/libs/lodash.js/4.17.21/lodash.min.js";

export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Shared shape for "does the browser stop these requests" probes. A fresh profile downloads its
// filter lists in the background (Brave: about a minute, 2026-10-28), so misses are retried for
// two minutes. Passing needs most canaries blocked: lists differ in their edges, not their core.
// Canaries must be URLs blockers block outright. Google's gpt.js and analytics.js are not: Brave
// lets them through on purpose to avoid breaking sites, so they measure list policy, not blocking.
export async function blockingProbe(session, canaryUrls) {
  await session.goto("https://example.com/");
  const needed = Math.ceil((canaryUrls.length * 2) / 3);
  let reached = [];
  let blocked = [];
  // The first blocking probe in a session waits for the lists; later ones need one attempt.
  const attempts = session.listsWarm ? 1 : 12;
  session.listsWarm = true;
  for (let attempt = 0; attempt < attempts; attempt++) {
    const [control, ...targets] = await session.evaluate(requestsReach([controlUrl, ...canaryUrls]));
    if (!control.reached) return { result: "error", detail: `control request failed (${control.why}); network problem` };
    reached = targets.filter((target) => target.reached).map((target) => new URL(target.url).hostname);
    blocked = targets.filter((target) => !target.reached).map((target) => new URL(target.url).hostname);
    if (blocked.length >= needed) return { result: "pass", detail: `blocked ${blocked.join(", ")}${reached.length ? `; reached ${reached.join(", ")}` : ""}` };
    await sleep(10000);
  }
  return { result: "fail", detail: `reached ${reached.join(", ")}${blocked.length ? `; blocked ${blocked.join(", ")}` : ""}` };
}
