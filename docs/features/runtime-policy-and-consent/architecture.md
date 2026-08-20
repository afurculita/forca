---
title: Dunton — Runtime policy and consent — architecture
type: architecture
app: dunton
feature: runtime-policy-and-consent
status: draft
date: 2026-08-20
surface: platform
---

# Architecture — Runtime policy and consent

Specifies the enforcement seam for
[ADR-0006](../../decisions/ADR-0006-steward-and-isolated-workers.md),
[ADR-0007](../../decisions/ADR-0007-native-runtime-and-capability-broker.md),
and [ADR-0008](../../decisions/ADR-0008-integrate-agent-harnesses.md), against
[permissions and egress](../../architecture/05-permissions-security-and-egress.md).

## 1. The authority claim

> An extension origin check is necessary but insufficient.

Every privileged request is validated at the Runtime against Project, actor,
exact target, requested effect, sensitivity, duration, revision, and review
policy — **independently of the calling host**. The tests for this section must
pass with the extension removed.

## 2. First policy verbs

| Verb | Default | Requires |
| --- | --- | --- |
| `resource.capture` | ask | Exact target, classification, one-shot consent |
| `resource.read` | deny | Project scope, exact Resource |
| `network.send` | deny | Fresh reviewable egress grant naming scope, provider, budget |
| `memory.propose` | ask | Draft → Preview → Commit; never a direct write |

Default is deny or ask. There is no verb whose default is allow.

## 3. Conjunctive authority

Per [ADR-0031](../../decisions/ADR-0031-dunton-protocol-architecture.md) P5:

```text
Run Grant  ∧  Runtime policy  ∧  Browser Lease (where applicable)
```

A Binding Use Grant is subordinate to its Run Grant. A Run Grant cannot be
silently broadened, extended, or reinterpreted while its Run is in flight.

## 4. Receipts

A receipt records actor, scope, expiry, decision, and audit entry — for
**denials as well as approvals**. A denial that leaves no record cannot be
distinguished later from a request that was never made.

Receipts survive restart without repeating the action or the prompt, which
makes them idempotent under ADR-0031's commit boundary.

## 5. Web text is data

Content derived from a page carries `untrusted_web_content` through every layer
and can never broaden authority, create a Grant, or become a policy instruction.
This holds through adapters, Threads, Runs, and any future executor.

## 6. Local read is not egress

Local read permission and provider/model egress are separate capabilities. A
readable local file does not become model context without a separate, fresh,
reviewable grant — this is the single property the charter's exit gate turns on.

## 7. Failure posture

Crafted, unknown, or invalid requests fail **before** persistence or egress. A
host cannot broaden target or scope after approval. A Runtime failure leaves no
partial Project write and produces an actionable recovery path.
