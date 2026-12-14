// Tracker protection, measured as "known tracker scripts never load". Browsers that protect by
// partitioning cookies instead (Safari ITP) fail this on purpose: the parity table then shows the
// claim and the probe disagreeing, which is the honest answer to "does it block trackers?".
import { blockingProbe } from "../../scripts/competitors/probe-kit.mjs";

export default {
  features: ["priv-tracker-protection"],
  title: "Stops the Meta pixel, Hotjar and Bing UET from loading",
  kind: "page",
  timeoutMs: 300000,
  run: ({ session }) =>
    blockingProbe(session, ["https://connect.facebook.net/en_US/fbevents.js", "https://static.hotjar.com/c/hotjar-1.js", "https://bat.bing.com/bat.js"]),
};
