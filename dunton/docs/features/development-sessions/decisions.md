---
title: Dunton — Development Sessions — decisions
type: decisions
app: dunton
feature: development-sessions
---

# Decisions — Development Sessions

Append-only.

## 2026-08-20 — Charter created to own ADR-0029

**Decision**: Create this charter as the accountable owner of
[ADR-0029](../../decisions/ADR-0029-development-sessions-and-feature-verification-runs.md).

**Evidence basis**: the [decision coverage map](../../roadmap/03-decision-coverage.md).

## 2026-08-20 — Depend on code-environments and dunton-protocol, not only the browser

**Decision**: `depends_on: [helium-browser-foundation, code-environments,
dunton-protocol]`.

**Reason**: Gate 4 requires Code Environments, attachments, bounded Coding Runs,
frozen revision, validation, and diff review to exist before **Ask agent to
add** ships. The agent surface separately waits on `dunton.normalized-run`.
Listing only the browser would hide both.

**Evidence basis**: ADR-0029 Gates 4 and 5; ADR-0029's disposition of RFC-0011
open question 9.

## 2026-08-20 — Native Agent Gateway adapter first, not MCP

**Decision**: The first agent stage ships as a native adapter.

**Reason**: Exposing these capabilities over an unstable wire would fix a
contract before it is understood. `dunton.normalized-run` must freeze first.

**Evidence basis**: ADR-0029's disposition of RFC-0011 open question 9;
ADR-0031's freeze-order table.

## 2026-08-20 — Ship no surface named "Dev Mode"

**Decision**: Contract term is *Development Session*; chrome shows the
origin-class label (`Local`, `Remote preview`, `Development`).

**Reason**: A mode name implies a toggle that changes trust. The origin-class
label says what is true — which origin class this is — and nothing more.

**Evidence basis**: ADR-0029 § "A Development Session is transient presentation
state"; its disposition of RFC-0011 open question 1.

## 2026-08-20 — An unobservable criterion is Inconclusive, never a pass

**Decision**: Deterministic four-value aggregation, with the Run unable to pass
while any required criterion is not `Passed`.

**Reason**: This is the entire product promise. An agent that resolves ambiguity
toward "pass" produces exactly the unfalsifiable claim the feature exists to
replace.

**Evidence basis**: ADR-0029 § "A Feature Verification Run decides frozen
criteria"; RFC-0011's verdict contract.
