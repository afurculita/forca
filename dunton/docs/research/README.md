---
surface: platform
---

# Research index and disposition ledger

Research is evidence, not product authority. A finding becomes binding only
when it graduates into the constitution, an accepted ADR, or a product or
feature contract. This ledger prevents research conclusions from being lost
or silently treated as accepted scope.

## Disposition states

- **graduated** — the durable conclusion has an explicit downstream owner.
- **design input** — useful evidence with no new product decision required.
- **awaiting decision** — verified work still needs an RFC or founder decision.
- **historical** — retained for provenance; revalidate before reuse.

## September 11 founder discussion

Start with the [complete discussion record](2026-09-11-founder-strategy-discussion.md). It records the evolution of the audience, separates proposals from accepted direction, and links the full research set.

| Research | Disposition | Downstream owner |
| --- | --- | --- |
| [Founder discussion record](2026-09-11-founder-strategy-discussion.md) | discussion record | Links and precedence across this conversation's research |
| [Aside verification addendum](2026-09-11-aside-verification-addendum.md) | design input | Corrections to the earlier Aside analysis and parity map |
| [Market and brand strategy](2026-09-11-aside-market-and-brand-strategy.md) | proposed strategy | Founder-first positioning, validation, open-source and commercial decisions |
| [Aside/OpenWork pricing lessons](2026-09-11-aside-openwork-pricing-lessons.md) | proposed strategy | Current tier snapshot and monetization experiments |
| [Project continuity and 10× thesis](2026-09-11-project-continuity-10x-thesis.md) | hypothesis | Project continuity and measurable re-entry validation |
| [Relationships and shared-knowledge discussion](2026-09-11-project-relationships-and-shared-knowledge-discussion.md) | graduated | [project-composition decisions](../features/project-composition/decisions.md) (Outcome subscription, two relationship words, Area as personal home, Run visibility line), [knowledge-domains decisions](../features/knowledge-domains/decisions.md) (Q7 resolved), [GLOSSARY](../GLOSSARY.md) § Area, § Outcome |

## Strategic notes

| Research | Disposition | Downstream owner |
| --- | --- | --- |
| [Cursor analysis](2026-08-17-cursor-analysis-and-dunton-implications.md) | design input | [Project attention and review](../product/04-reentry-brief-and-attention-inbox.md), [Runs](../product/05-runs-review-and-merge.md) |
| [Aside analysis and parity map](2026-09-11-aside-analysis-and-dunton-implications.md) | partially graduated; awaiting decision | [ADR-0033](../decisions/ADR-0033-run-permission-modes.md) and safety policy data in [runtime-policy-and-consent](../features/runtime-policy-and-consent/README.md); proposed charters [browser-agent-runs](../features/browser-agent-runs/README.md), [agent-control-surface](../features/agent-control-surface/README.md), [scheduled-runs](../features/scheduled-runs/README.md) |
| [Herdr analysis](2026-08-17-herdr-analysis-and-dunton-implications.md) | graduated | [RFC-0002](../rfcs/RFC-0002-project-attention-and-external-agent-sessions.md) |
| [Chrome bookmarks and Library](2026-08-18-chrome-bookmarks-and-dunton-library.md) | graduated | [ADR-0025](../decisions/ADR-0025-profile-bookmarks-and-library.md), [profile-bookmark-library](../features/profile-bookmark-library/README.md) |
| [Future of the desktop web](2026-08-19-future-of-desktop-web-and-dunton.md) | partially graduated; awaiting decision | Worldview → [`soul/`](../soul/README.md); six contract edits remain in the note's disposition backlog |
| [Protected browser profiles](2026-08-19-ios-hidden-apps-and-protected-browser-profiles.md) | graduated | [RFC-0004](../rfcs/RFC-0004-protected-profiles-and-hidden-browsing-spaces.md) |
| [Attention controls](2026-08-20-browser-attention-controls-and-digital-wellbeing.md) | graduated | [ADR-0030](../decisions/ADR-0030-attention-controls-and-quiet-browsing.md), [attention-controls](../features/attention-controls/README.md) |
| [Browser foundation and licensing](2026-08-20-browser-foundation-licensing-commercial-model-and-openwork.md) | graduated | [ADR-0027](../decisions/ADR-0027-use-helium-as-dunton-browser-upstream.md), [helium-browser-foundation](../features/helium-browser-foundation/README.md) |
| [Helium, DuckDuckGo, and Bangs](2026-08-20-helium-duckduckgo-and-dunton-bangs.md) | graduated | [ADR-0026](../decisions/ADR-0026-browser-local-direct-search-bangs.md), [dunton-bangs](../features/dunton-bangs/README.md) |
| [HEY and attention design](2026-08-20-hey-email-attention-and-dunton.md) | graduated | [RFC-0014](../rfcs/RFC-0014-attention-admission-and-deferral-intents.md); clarifications landed in [product/04](../product/04-reentry-brief-and-attention-inbox.md) and [product/12](../product/12-project-knowledge.md) |
| [Provider workspace APIs and anchors](2026-08-20-provider-workspace-apis-and-anchors.md) | awaiting decision | A future provider-anchor RFC; no product or feature contract yet |
| [HN on Chrome dropping MV2](2026-08-29-hn-mv2-removal-and-dunton.md) | graduated (blocking); awaiting decision (DRM) | [RFC-0016](../rfcs/RFC-0016-profile-owned-content-blocking.md); evidence note added to [ADR-0027](../decisions/ADR-0027-use-helium-as-dunton-browser-upstream.md); Helium-blocking verification carried as RFC-0016 gate G1; Widevine posture is open work item 5 |
| [DRM without a Widevine license](2026-08-30-drm-without-widevine-license.md) | design input | [RFC-0017](../rfcs/RFC-0017-consent-gated-widevine-drm.md): license is free but approval-gated (indie denial pattern); macOS has no clean no-license Netflix (ELF-CDM unloadable on Darwin → VMP wall); Linux ChromeOS-CDM+UA path works at 720p; recommend external-handoff on macOS + apply for license; circumvention ruled out |

## Open research-to-contract work

Two strategic notes have unapplied decisions, and one proposal is in review:

1. **Deferred Project classification and the General inbox.** Decide whether
   the six edits listed in the [desktop-web pressure test](2026-08-19-future-of-desktop-web-and-dunton.md#disposition-backlog)
   graduate into product truth. Until then, General inbox is not accepted
   vocabulary.
2. **Provider workspace anchors.** Convert the verified provider matrix,
   compliance boundary, recognition rules, and locator-migration requirement
   into an RFC before adding an anchor feature charter or UI contract.
3. **Attention admission and deferral intents.**
   [RFC-0014](../rfcs/RFC-0014-attention-admission-and-deferral-intents.md) is
   open for review. Its Phase 0 behavioural validation gates any ADR; until
   then, `dismiss` remains the only recorded exit from an attention item and no
   source-admission vocabulary is accepted.
4. **Profile-owned content blocking.**
   [RFC-0016](../rfcs/RFC-0016-profile-owned-content-blocking.md) is open for
   review. Its Phase 0 gates (Helium out-of-box blocking verification,
   benchmark protocol, licence inventory, sequencing check) gate any ADR;
   until then, [round 03](03-native-content-blocking/findings.md) remains
   preliminary and no blocking capability is accepted scope.
5. **Widevine DRM posture.** Helium ships no Widevine (Google restricts
   licensing to partners; Netflix playback confirmed failing first-hand,
   2026-08-29). Four candidate postures: (A) pursue a Widevine/VMP licence,
   (B) document a DRM gap, (C) scope DRM out of the daily-driver claim,
   (D) unlicensed CDM side-load with consent-gated delivery — the substrate
   already builds with `enable_widevine=true`, so D may need no build
   change. The [round 05 spike](05-widevine-cdm-spike/prompt.md) gathers the
   evidence; the posture proposal is
   [RFC-0017](../rfcs/RFC-0017-consent-gated-widevine-drm.md) (open for
   review — staged D→A on the Brave pattern). Spike concluded 2026-08-30,
   split result: (a) the CDM-load/signing question is **proven** — an
   upstream signing bug (hard `library-validation` flag neutralizes the
   exemption entitlement) blocked load; re-signing the helper Brave-style
   made the CDM load and Widevine license negotiation begin, zero source
   divergence for Dunton builds. (b) Netflix on macOS then rejected **all**
   titles (E100/1044) because it enforces **VMP**, which requires the
   licence — so the licence is required for the flagship service, not just
   for quality. Open: does any service play unlicensed on macOS (E5)? The
   accepting ADR closes this item. Evidence in the
   [round 05 findings](05-widevine-cdm-spike/findings.md).

## Research rounds and standing references

- [`00-ai-browser-landscape/`](00-ai-browser-landscape/) — competitive browser landscape
- [`01-ai-research-and-agentic-extensions/`](01-ai-research-and-agentic-extensions/) — research and agentic extensions
- [`02-site-lenses/`](02-site-lenses/) — site-lens evidence
- [`03-native-content-blocking/`](03-native-content-blocking/) — native content-blocking evidence
- [`04-internal-app-platform/`](04-internal-app-platform/) — internal-app hosting, development-loop, trust-boundary, and future signed-plugin evidence; proposal in [RFC-0015](../rfcs/RFC-0015-dunton-internal-app-platform.md)
- [`05-widevine-cdm-spike/`](05-widevine-cdm-spike/) — in progress: can DRM playback work on the Helium base without a Widevine licence (option D); desk legs found the release packaging omits the CDM-hosting Plugin helper entirely; feeds open work item 5
- [`06-password-managers/`](06-password-managers/findings.md) — awaiting decision: password managers as first-class providers (Fable + Astra, merged); recommends a staged browser-owned provider seam proved with KeePassXC, no bundled vault, `credential.use` kept off for passwords; 8 founder decisions (D-1..D-8)
- [`SOURCES.md`](SOURCES.md) — source registry
- [`REVALIDATION.md`](REVALIDATION.md) — claims requiring freshness checks
- [`PRODUCT_MATRIX.md`](PRODUCT_MATRIX.md) — product comparison matrix

When adding research, add a row here in the same change. If the result is
`awaiting decision`, name exactly what decision document must be created.
