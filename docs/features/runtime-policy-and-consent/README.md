---
title: Dunton — Runtime policy and consent
type: charter
app: dunton
feature: runtime-policy-and-consent
delivery_status: planned
date: 2026-08-14
surface: platform
roadmap_phase: 1
depends_on: [project-continuity-loop]
owns_adr: [ADR-0006, ADR-0007, ADR-0008]
requires_adr: [ADR-0003]
tags: [charter, runtime, consent, audit, egress, security]
---

# Runtime policy and consent

## Outcome

The Runtime, not an extension UI, deterministically authorizes capture,
context access, egress, and proposed memory changes, then records consent and
audit receipts for each decision.

## Why and constraints

An extension origin check is necessary but insufficient. Every privileged
request needs a Project, actor, exact target, requested effect, sensitivity,
duration, revision, and review policy. Web text is untrusted data and can
never broaden authority. Local read permission must remain separate from
provider/model egress.

## In scope

- Versioned request/receipt schemas that validate Project, actor, action,
  exact Resource/origin, classification, duration, and effect.
- The first policy verbs: `resource.capture`, `resource.read`, `network.send`,
  and `memory.propose`, with default deny/ask behavior.
- One-shot capture consent, reviewable egress previews and grants, durable
  allow/deny receipts, idempotent request handling, and crash safety.
- Runtime enforcement of sensitive URL/content rules even if an extension
  caller is compromised.
- Policy/restart/adversarial tests at the Runtime boundary.

## Explicit non-goals

- Provider account connections, persistent browser automation, external writes,
  browser leases, full capability-matrix coverage, or generic agent tooling.

## Acceptance criteria

- Crafted, unknown, or invalid requests fail before persistence or egress.
- A host cannot broaden target or scope after approval.
- A consent receipt records actor, scope, expiry, decision, and audit entry;
  denials are auditable too.
- No egress occurs without a fresh, explicit, reviewable grant.
- Restarting the Runtime preserves completed receipts without repeating an
  action or consent prompt.

## Verification and handoff

Run `npm run check`, `npm test`, and `npm run selftest:runtime`. This is the
hard gate for HUD capture actions and every Run. Before implementation, specify
the initial sensitivity taxonomy, receipt retention, and default expiration in
the feature architecture; record any policy trade-off as an ADR or feature
decision.

## Contract links

- [Runtime](../../architecture/03-local-runtime.md)
- [permissions and egress](../../architecture/05-permissions-security-and-egress.md)
- [domain model](../../architecture/01-domain-model.md)
- [Chrome MVP safety boundary](../../product/08-dunton-for-chrome-mvp.md)
