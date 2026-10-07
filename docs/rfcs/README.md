# Requests for comments

RFCs are review-first proposals. They do not change Dunton's product truth,
portable schema, or implementation commitments on their own. A disposition
either records accepted ADR and contract work, or—only for presentation/read-
model work that changes no authority boundary—explicit amendments to named
owning product or sitemap contracts. The governing owner remains normative;
the RFC remains review history.

| RFC | Proposal | Status |
| --- | --- | --- |
| [0001a](RFC-0001a-code-environment-and-coding-run-model.md) | Code Environment and Coding Run Model | Accepted as [ADR-0023](../decisions/ADR-0023-code-environments-and-bounded-coding-runs.md) — retained as review history |
| [0001b](RFC-0001b-native-project-files-and-change-review.md) | Native Project Files and Change Review | Accepted through amendments to [ADR-0010](../decisions/ADR-0010-browser-core-and-shared-ui.md), [ADR-0022](../decisions/ADR-0022-open-project-vaults-and-external-edit-reconciliation.md), and [ADR-0023](../decisions/ADR-0023-code-environments-and-bounded-coding-runs.md) — retained as review history |
| [0001c](RFC-0001c-vscode-and-agent-host-exploration.md) | VS Code and Agent Host Exploration | Parked by the [ADR-0008](../decisions/ADR-0008-integrate-agent-harnesses.md) amendment — five-working-day Phase 0 spike plus production-tag/compatibility-policy and six-month wire-stability gate required |
| [0002](RFC-0002-project-attention-and-external-agent-sessions.md) | Project Attention Projection and Observed External Agent Sessions | Accepted through amendments to [Re-entry Brief and Attention Inbox](../product/04-reentry-brief-and-attention-inbox.md) and [Agent Gateway](../architecture/04-agent-gateway.md) — retained as review history |
| [0003](RFC-0003-project-attention-and-run-review.md) | Project Attention and Review Packets | Accepted through amendments to [Re-entry Brief and Attention Inbox](../product/04-reentry-brief-and-attention-inbox.md) and [New Tab Project Home](../sitemap/browser/03-new-tab-project-home.md) — retained as review history |
| [0004](RFC-0004-protected-profiles-and-hidden-browsing-spaces.md) | Protected Profiles and Hidden Browsing Spaces | Accepted through amendments to [Browser contexts, browsing spaces, and routing](../product/09-browser-contexts-and-routing.md) and [ADR-0012](../decisions/ADR-0012-profile-bound-browser-contexts-and-routing.md) — delivery stays gated and unscheduled; retained as review history |
| [0005](RFC-0005-chrome-compatible-bookmarks-and-profile-library.md) | Chrome-Compatible Bookmarks and a Profile Library | Accepted as [ADR-0025](../decisions/ADR-0025-profile-bookmarks-and-library.md) — retained as review history |
| [0006](RFC-0006-dunton-bangs.md) | Dunton Bangs | Accepted as [ADR-0026](../decisions/ADR-0026-browser-local-direct-search-bangs.md) — all six review questions dispositioned; delivery stays gated on the RFC's product, routing, and catalogue gates; retained as review history |
| [0007](RFC-0007-project-scoped-ephemeral-browsing.md) | Project-Scoped Ephemeral Browsing — Private and Guest windows | Accepted through amendments to [Browser contexts, browsing spaces, and routing](../product/09-browser-contexts-and-routing.md) and [ADR-0012](../decisions/ADR-0012-profile-bound-browser-contexts-and-routing.md) — delivery stays gated on the RFC's host proofs; retained as review history |
| [0008](RFC-0008-guest-first-safe-link-preview.md) | Guest-First Safe Link Preview | Accepted through amendments to [Browser contexts, browsing spaces, and routing](../product/09-browser-contexts-and-routing.md) and [ADR-0012](../decisions/ADR-0012-profile-bound-browser-contexts-and-routing.md) — delivery stays gated on the host spike and typed RoutePlan verdict extension; retained as review history |
| [0009](RFC-0009-profile-local-personas.md) | Profile-local Personas | Accepted through amendments to [Browser contexts, browsing spaces, and routing](../product/09-browser-contexts-and-routing.md) and [ADR-0012](../decisions/ADR-0012-profile-bound-browser-contexts-and-routing.md) — delivery stays gated on the RFC's Chromium storage-isolation proof and wrong-account safety research; retained as review history |
| [0010](RFC-0010-major-platform-navigation-adapters.md) | Major Platform Navigation Adapters | Accepted as [ADR-0028](../decisions/ADR-0028-platform-navigation-adapters.md) — all seven review questions dispositioned; launch reduced to four evidence-backed platforms and Route Sets capped at five; delivery stays gated on the RFC's Phase 0 contract and fixture proof; retained as review history |
| [0011](RFC-0011-local-development-sessions-and-developer-tools.md) | Local Development Sessions and Developer Tools | Accepted as [ADR-0029](../decisions/ADR-0029-development-sessions-and-feature-verification-runs.md) — all six decisions and ten open questions dispositioned, three carried as live research; delivery stays gated on the RFC's seven gates; retained as review history |
| [0012](RFC-0012-attention-controls-and-quiet-browsing.md) | Attention Controls and Quiet Browsing | Accepted as [ADR-0030](../decisions/ADR-0030-attention-controls-and-quiet-browsing.md) — delivery stays gated on the RFC's Phase 0 foreground-time semantic contract and user research; retained as review history |
| [0013](RFC-0013-stable-dunton-protocol-architecture.md) | Stable Dunton Protocol Architecture | Accepted in part as [ADR-0031](../decisions/ADR-0031-dunton-protocol-architecture.md) — Decision A (P1, P2, P3, P5, P6) ratified with the governing invariants, recovery contract, and prepare/start split; Decision B (P4, P7 — port count and stable `/1` promises) deferred to Work package A, which may reduce the port count; retained as review history |
| [0014](RFC-0014-attention-admission-and-deferral-intents.md) | Attention Admission and Deferral Intents | **Proposed — open for review.** The inbound half of attention: source admission, three deferral intents, bounded review sessions, and personal projections. Phase 0 behavioural validation gates any ADR |
| [0015](RFC-0015-dunton-internal-app-platform.md) | Dunton Internal App Platform | **Proposed — open for review.** One first-party modular WebUI platform, maintained product overlay, isolated untrusted content, fast development shell, and a reserved seam for later signed plugins |
| [0016](RFC-0016-profile-owned-content-blocking.md) | Profile-Owned Content Blocking and the Inherited Helium Baseline | **Proposed — open for review.** Blocking policy at the Profile boundary, a verified first-launch answer inherited from Helium, a benchmark-gated native matcher as the durable end state, no MV2 restoration in the Dunton patch layer. Phase 0 verification (Helium 0.16.2 out-of-box blocking) gates any ADR |
| [0017](RFC-0017-consent-gated-widevine-drm.md) | Consent-Gated Widevine and the DRM Posture | **Proposed — open for review.** Staged D→A posture on the Brave pattern: off-by-default per-Profile consent, user-initiated CDM fetch from Google with nothing redistributed, honest standard-quality claims, official VMP licence pursued at the branded-derivative trigger. Spike E3 playback test gates implementation |
| [0018](RFC-0018-transparent-observation-and-activity-log.md) | Transparent Observation and the Activity Log | **Proposed — open for review.** Carries the F-02 founder amendment of 2026-09-11: two ADR-0034 AI Feature Switches (Activity detection, Browsing journal), named deterministic Detectors that suggest but never authorize, and a plain-file Activity Log as the privacy contract. The log ships before any Detector. Q1, Q3, Q4 answered by the founder (detection on in new AI-enabled Profiles; configurable retention; full URLs); Q2, Q5, Q6 open |

## Adoption state

Every RFC in this index is dispositioned except
[RFC-0014](RFC-0014-attention-admission-and-deferral-intents.md),
[RFC-0015](RFC-0015-dunton-internal-app-platform.md),
[RFC-0016](RFC-0016-profile-owned-content-blocking.md),
[RFC-0017](RFC-0017-consent-gated-widevine-drm.md), and
[RFC-0018](RFC-0018-transparent-observation-and-activity-log.md), which are
open for review.

Dispositioned does **not** mean scheduled. RFC-0004, 0006, 0007, 0008, 0009,
0010, 0011, and 0012 are all accepted at the model level with delivery
explicitly gated; their gates live in the owning ADR and are carried into the
feature charter under [`../features/`](../features/README.md). RFC-0013's
Decision B is deferred by design and remains the only open *decision* among
the dispositioned records.
