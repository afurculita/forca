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

## Strategic notes

| Research | Disposition | Downstream owner |
| --- | --- | --- |
| [Cursor analysis](2026-08-17-cursor-analysis-and-dunton-implications.md) | design input | [Project attention and review](../product/04-reentry-brief-and-attention-inbox.md), [Runs](../product/05-runs-review-and-merge.md) |
| [Herdr analysis](2026-08-17-herdr-analysis-and-dunton-implications.md) | graduated | [RFC-0002](../rfcs/RFC-0002-project-attention-and-external-agent-sessions.md) |
| [Chrome bookmarks and Library](2026-08-18-chrome-bookmarks-and-dunton-library.md) | graduated | [ADR-0025](../decisions/ADR-0025-profile-bookmarks-and-library.md), [profile-bookmark-library](../features/profile-bookmark-library/README.md) |
| [Future of the desktop web](2026-08-19-future-of-desktop-web-and-dunton.md) | partially graduated; awaiting decision | Worldview → [`soul/`](../soul/README.md); six contract edits remain in the note's disposition backlog |
| [Protected browser profiles](2026-08-19-ios-hidden-apps-and-protected-browser-profiles.md) | graduated | [RFC-0004](../rfcs/RFC-0004-protected-profiles-and-hidden-browsing-spaces.md) |
| [Attention controls](2026-08-20-browser-attention-controls-and-digital-wellbeing.md) | graduated | [ADR-0030](../decisions/ADR-0030-attention-controls-and-quiet-browsing.md), [attention-controls](../features/attention-controls/README.md) |
| [Browser foundation and licensing](2026-08-20-browser-foundation-licensing-commercial-model-and-openwork.md) | graduated | [ADR-0027](../decisions/ADR-0027-use-helium-as-dunton-browser-upstream.md), [helium-browser-foundation](../features/helium-browser-foundation/README.md) |
| [Helium, DuckDuckGo, and Bangs](2026-08-20-helium-duckduckgo-and-dunton-bangs.md) | graduated | [ADR-0026](../decisions/ADR-0026-browser-local-direct-search-bangs.md), [dunton-bangs](../features/dunton-bangs/README.md) |
| [HEY and attention design](2026-08-20-hey-email-attention-and-dunton.md) | design input | Existing re-entry, routing, Knowledge, Thread, and review contracts; no RFC needed |
| [Provider workspace APIs and anchors](2026-08-20-provider-workspace-apis-and-anchors.md) | awaiting decision | A future provider-anchor RFC; no product or feature contract yet |

## Open research-to-contract work

Only two strategic notes currently have unapplied decisions:

1. **Deferred Project classification and the General inbox.** Decide whether
   the six edits listed in the [desktop-web pressure test](2026-08-19-future-of-desktop-web-and-dunton.md#disposition-backlog)
   graduate into product truth. Until then, General inbox is not accepted
   vocabulary.
2. **Provider workspace anchors.** Convert the verified provider matrix,
   compliance boundary, recognition rules, and locator-migration requirement
   into an RFC before adding an anchor feature charter or UI contract.

## Research rounds and standing references

- [`00-ai-browser-landscape/`](00-ai-browser-landscape/) — competitive browser landscape
- [`01-ai-research-and-agentic-extensions/`](01-ai-research-and-agentic-extensions/) — research and agentic extensions
- [`02-site-lenses/`](02-site-lenses/) — site-lens evidence
- [`03-native-content-blocking/`](03-native-content-blocking/) — native content-blocking evidence
- [`04-internal-app-platform/`](04-internal-app-platform/) — internal-app hosting, development-loop, trust-boundary, and future signed-plugin evidence; proposal in [RFC-0015](../rfcs/RFC-0015-dunton-internal-app-platform.md)
- [`SOURCES.md`](SOURCES.md) — source registry
- [`REVALIDATION.md`](REVALIDATION.md) — claims requiring freshness checks
- [`PRODUCT_MATRIX.md`](PRODUCT_MATRIX.md) — product comparison matrix

When adding research, add a row here in the same change. If the result is
`awaiting decision`, name exactly what decision document must be created.
