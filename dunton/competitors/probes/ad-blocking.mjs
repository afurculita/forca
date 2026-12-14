// Built-in ad blocking: a fresh profile, a real page, three ad-exchange scripts every major ad list
// blocks outright. Passes when at least two are stopped with no extension installed.
import { blockingProbe } from "../../scripts/competitors/probe-kit.mjs";

export default {
  features: ["priv-ad-blocking"],
  title: "Blocks ad-exchange scripts on a real page, out of the box",
  kind: "page",
  timeoutMs: 300000,
  run: ({ session }) =>
    blockingProbe(session, ["https://ads.pubmatic.com/AdServer/js/pwt.js", "https://static.criteo.net/js/ld/publishertag.js", "https://acdn.adnxs.com/ast/ast.js"]),
};
