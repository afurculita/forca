---
title: HN on Chrome Dropping MV2, uBlock Origin, and Dunton
type: strategic-research-note
app: dunton
status: design-input
completed: 2026-08-29
tags: [research, browser, content-blocking, extensions, mv2, mv3, helium, trust]
---

# HN on Chrome dropping MV2, uBlock Origin, and Dunton

## Executive call

A high-visibility Hacker News thread on Chrome permanently removing Manifest
V2 support is strong public evidence for three positions Dunton already
holds, and it sharpens one sequencing question. It does not create a new
product model.

Confirmed by the thread:

1. content blocking is treated by users as essential infrastructure, and
   native, non-extension blocking is the praised pattern — the
   [round 03 bottom line](03-native-content-blocking/findings.md);
2. capability built on a platform owner's extension APIs is not durable when
   the owner has adversarial incentives — the F-01 host-ordering position in
   [`soul/`](../soul/README.md);
3. an advertising company structurally cannot ship real attention controls —
   the positioning behind
   [ADR-0030](../decisions/ADR-0030-attention-controls-and-quiet-browsing.md)
   and [RFC-0014](../rfcs/RFC-0014-attention-admission-and-deferral-intents.md).

Sharpened, not decided: a working content-blocking answer is a **first-launch
table stake** for any new Chromium-based browser, not only a "later
browser-only capability." Dunton likely inherits its day-one answer from
Helium, which maintains its own uBlock Origin fork as a first-party
component; the exact mechanism must be verified against the current upstream
(0.16.2 at the time of writing) before this note's sequencing implication is
treated as settled.

Found while writing: the switching-cost advantage of a Chromium base is
**engine-level only**. Widevine DRM is Google-licensed to partners, Helium
ships without it by its own FAQ statement, and Netflix playback is confirmed
failing first-hand. The Widevine posture for a Dunton derivative is a new
open founder decision (research ledger, open work item 5).

## The evidence

Source: ["Chrome is looking to permanently drop MV2 extensions"](https://news.ycombinator.com/item?id=48471970)
(Hacker News, submitted approximately June 2026; 429 points, 453 comments at
read time on 2026-08-29). The submission covers Google removing the remaining
Manifest V2 support paths in Chrome, ending full-capability blocking for
uBlock Origin; MV3's `declarativeNetRequest` model is the constrained
replacement (round 03 sources C1–C3).

The thread is community sentiment, not a requirements document. What makes it
useful evidence is its scale, its specificity about switching criteria, and
how directly the discussed failure modes map onto decisions Dunton has
already recorded.

## What the thread confirms

### Native blocking at the Profile boundary (round 03)

The dominant sentiment is that the web is unusable without uBlock Origin, and
the dominant praise pattern is for browsers whose blocking does not depend on
extension APIs at all (Brave's native blocker is the recurring example).
That is precisely the round 03 recommendation: one compiled, Profile-local
matcher in the browser's network path, owned by the Profile boundary, with
Projects, Views, and Runs unable to weaken it.

The thread also strengthens the agent-era version of that boundary: as
assistant-driven browsing grows, "can an agent weaken my blocker?" becomes a
trust question users will ask explicitly. Round 03's boundary table already
answers it — a Run cannot alter a Profile's blocking policy. That answer is a
differentiator worth keeping visible, not an internal detail.

### Platform-dependency risk (F-01)

MV2 removal is a canonical case study for the F-01 worldview: uBlock Origin
built durable, load-bearing capability on APIs controlled by a platform owner
whose revenue the capability attacks, and the owner closed the opening.
Dunton for Chrome lives under the same MV3 regime. The existing posture —
the extension is a narrow, explicit-capture companion
([product/08](../product/08-dunton-for-chrome-mvp.md)); durable capability
lives in the browser — is the correct hedge, and this thread is the public
evidence for why it exists.

### The trust vacuum is articulable

The thread's most-quoted resignation — Google is an advertising company and
was always going to close this — is the structural conflict of interest that
Dunton's attention-controls direction positions against
([RFC-0012](../rfcs/RFC-0012-attention-controls-and-quiet-browsing.md),
[ADR-0030](../decisions/ADR-0030-attention-controls-and-quiet-browsing.md),
[RFC-0014](../rfcs/RFC-0014-attention-admission-and-deferral-intents.md)).
Blocking is the table stake; attention controls are the layer above it that
an ad-funded browser cannot credibly ship. This is a positioning claim worth
a soul-level evidence citation if the founder amends F-01's discussion.

## What the thread adds

### MV3 events are switching windows, and users evaluate on a checklist

Each capability-removal event produces a visible migration moment. The
thread's evaluation checklist is explicit: import from Chrome, sync, site
compatibility (DRM, banking, video conferencing), devtools quality, raw
performance. A Chromium base means Dunton pays none of the **engine-level**
site-compat or devtools switching costs that dominate the thread's Firefox
complaints — a concrete, user-visible argument for the Helium upstream
choice ([ADR-0027](../decisions/ADR-0027-use-helium-as-dunton-browser-upstream.md)).

**DRM is the exception, and it fails the same checklist.** Widevine is not
part of open-source Chromium: it is a proprietary CDM that Google licenses
to Chrome and selected partners, with VMP binary signing on top. Helium's
FAQ states plainly that Helium does not support Widevine because "Google
restricts Widevine licensing to its partners," and the founder confirmed
first-hand that Netflix playback fails on Helium (observed 2026-08-29,
Helium 0.16.x). So the checklist item the thread holds against Firefox —
"Netflix, DRM" — currently fails on Dunton's chosen base too, and fixing it
requires a licence from the same platform owner whose extension politics
motivated this note. That is a second, independent instance of the F-01
platform-dependency thesis: even the escape route from Google's extension
platform runs through Google's DRM licensing desk. Whether Dunton pursues a
Widevine licence, accepts a documented DRM gap, or treats DRM playback as
out of scope for a project-work browser is an open founder decision — it is
a distribution-facing gap (daily-driver credibility), not a Project-model
gap.

### Blocking is a first-launch table stake

Round 03 scopes native blocking as a later browser-only capability. The
thread suggests the harsher external test: a new Chromium browser that
cannot answer "does uBlock work?" on day one fails evaluation instantly.
Dunton's likely day-one answer is inherited: Helium maintains a first-party
fork of uBlock Origin among its services. If that holds at the current
upstream, Helium carries the short-term maintenance tax of keeping
full-capability blocking alive, while round 03's native matcher remains the
durable end state Dunton owns itself. The two are complementary, not
competing: inherited answer now, owned capability later.

### Do not restore MV2 in the fork

Patching MV2 support back into a Chromium fork is a permanent rebase tax
against an upstream actively removing it. The thread's ecosystem survey shows
the sustainable pattern is owning the capability natively (Brave), not
preserving the deprecated API surface. Dunton should treat any "just keep
MV2" shortcut as ruled out; the question to track is only how *Helium*
answers this and for how long.

### Under-delivery costs more than silence

Orion's public commitment to dual Chrome-and-Firefox extension support
earned goodwill in the thread, then drew sustained criticism for memory
leaks, performance, and an overstated Linux claim. Browser audiences audit
claims brutally and remember. This supports the existing evidence-first
discipline on the Helium baseline (distribution stays `NO-GO` until the
asset, endpoint, and ledger gates clear) and should extend to public product
claims generally: ship evidence, not roadmap promises.

### Users now read funding models as survival predictors

The thread's Firefox anxiety is about money, not code: a browser funded by
its adversary's search deal is "controlled opposition." Commenters evaluate
browsers on how they are funded. This adds a user-perception dimension to the
[browser foundation and licensing note](2026-08-20-browser-foundation-licensing-commercial-model-and-openwork.md):
Dunton's commercial story must not only avoid ad and search-deal dependence
in fact, it must be legible enough that a skeptical evaluator can verify the
independence quickly.

## Disposition

Graduated on 2026-08-29 into
[RFC-0016](../rfcs/RFC-0016-profile-owned-content-blocking.md), which carries
this note's sequencing implication as a proposed decision and its open
verification as Phase 0 gate G1. An evidence note was added to
[ADR-0027](../decisions/ADR-0027-use-helium-as-dunton-browser-upstream.md).
Concretely:

- **Round 03** gains demand-side evidence for its bottom line and one
  sequencing input (first-launch table stake). It remains preliminary; its
  revalidation checklist stands; RFC-0016 is the graduation vehicle.
- **Open verification (RFC-0016 gate G1; owner: helium-upstream-baseline):** confirm
  against current Helium stable (0.16.2 as of 2026-08-29) exactly what
  blocking ships out of the box — whether the Helium uBlock Origin fork is
  bundled, what manifest/API mechanism it uses, and what Helium's stated
  plan is as Chromium removes MV2 remnants. Until verified, "Dunton inherits
  a day-one blocking answer" is an expectation, not a fact.
- **Awaiting decision — DRM playback.** Helium ships no Widevine CDM, and
  full support needs a Google licence — but the substrate builds with
  `enable_widevine=true`, so the loading path likely exists and only
  delivery is missing. Four candidate postures: (A) pursue a Widevine/VMP
  licence, (B) document a DRM gap, (C) scope DRM out of the daily-driver
  claim, (D) unlicensed CDM side-load with consent-gated delivery. The
  [round 05 spike](05-widevine-cdm-spike/prompt.md) gathers the evidence
  (chartered 2026-08-29, founder-approved); the posture proposal is
  [RFC-0017](../rfcs/RFC-0017-consent-gated-widevine-drm.md). Separate
  from RFC-0016, which stays blocking-scoped.
- **Soul:** the F-01 discussion may cite this thread as observed evidence for
  the platform-dependency thesis — now on two independent counts (MV2
  removal; Widevine partner-gating). Founder-owned; by amendment only.
- **No change** to the extension's narrow permission posture, to RFC-0012 /
  RFC-0014 scope, or to the two-stage release discipline.

## Sources

- [HN thread 48471970](https://news.ycombinator.com/item?id=48471970) —
  community sentiment; scale and switching criteria, not requirements.
- [Helium upstream repository](https://github.com/imputnet/helium) — lists a
  first-party uBlock Origin fork among Helium services; bundling mechanism
  unverified at 0.16.2.
- [Helium FAQ](https://helium.computer/) — primary source: no Widevine DRM
  support; "Google restricts Widevine licensing to its partners."
- Founder observation, 2026-08-29 — Netflix/DRM playback fails on Helium
  0.16.x, confirming the FAQ statement first-hand.
- Round 03 [findings](03-native-content-blocking/findings.md) and
  [source index](03-native-content-blocking/source-index.md) — engine and
  MV3-limit primary sources (B1–B5, C1–C3).
