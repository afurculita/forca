// DRM playback: asks for a Widevine (or, in Safari, FairPlay) key system and creates MediaKeys.
// Creating MediaKeys loads the CDM itself, which is the step that failed on stock Helium in the
// 2026-08-30 Widevine spike (registered but blocked from loading) — a registered CDM is not enough.
// A fresh profile downloads Widevine in the background, so the probe retries for about a minute.
import { sleep } from "../../scripts/competitors/probe-kit.mjs";

export default {
  features: ["drm-playback"],
  title: "Creates DRM MediaKeys (Widevine; FairPlay in Safari)",
  kind: "page",
  timeoutMs: 150000,
  run: async ({ session, competitor }) => {
    const keySystems = competitor.id === "safari" ? ["com.apple.fps", "com.widevine.alpha"] : ["com.widevine.alpha"];
    await session.goto("https://example.com/");
    let outcome;
    for (let attempt = 0; attempt < 5; attempt++) {
      outcome = await session.evaluate(`(async () => {
        const out = {};
        for (const keySystem of ${JSON.stringify(keySystems)}) {
          try {
            const access = await navigator.requestMediaKeySystemAccess(keySystem, [{ initDataTypes: ["cenc", "sinf", "skd"], videoCapabilities: [{ contentType: 'video/mp4; codecs="avc1.42E01E"' }] }]);
            await access.createMediaKeys();
            out[keySystem] = "media-keys-created";
          } catch (error) {
            out[keySystem] = String(error && error.name ? error.name + ": " + error.message : error);
          }
        }
        return out;
      })()`);
      const working = Object.entries(outcome).filter(([, state]) => state === "media-keys-created").map(([keySystem]) => keySystem);
      if (working.length > 0) return { result: "pass", detail: `MediaKeys created for ${working.join(", ")}` };
      await sleep(15000);
    }
    return { result: "fail", detail: Object.entries(outcome).map(([keySystem, state]) => `${keySystem}: ${state}`).join("; ") };
  },
};
