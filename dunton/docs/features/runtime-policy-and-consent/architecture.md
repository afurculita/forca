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

Default is deny or ask. There is no verb whose default is allow. The
**Full access** mode (§ 9) is not a default: it is an explicit, per-Run
Grant that the local user chooses.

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
In Full access mode (§ 9) that grant is the Run Grant itself, issued before
the Run starts.

## 7. Failure posture

Crafted, unknown, or invalid requests fail **before** persistence or egress. A
host cannot broaden target or scope after approval. A Runtime failure leaves no
partial Project write and produces an actionable recovery path.

## 8. Safety policy data

The sensitive URL/content rules read their inputs from **policy data**, not
code: a sensitive-origin list and content detectors (payment amounts,
credential fields, captcha challenges). Detector hits feed the sensitivity
classification (open question Q1).

| Property | Rule |
| --- | --- |
| Direction | Data can only tighten: add `ask` or `deny`. No entry can produce `allow`. |
| Integrity | Each version is signed and monotonically versioned. Unsigned, malformed, or older versions are rejected. |
| Failure | A rejected or missing update leaves the last good version active. With no valid data at all, the sensitive rules treat every target as sensitive. |
| Audit | Every receipt records the policy data version it was decided under. |
| Delivery | Updates ship independently of browser and Runtime releases (channel: Q7). |

Precedent: Aside ships `ActorSafetyLists`, `AmountExtractionHeuristicRegexes`,
and `CaptchaProviders` as Chromium components updated like Safe Browsing lists
([analysis](../../research/2026-09-11-aside-analysis-and-dunton-implications.md)).

## 9. Permission modes

Per [ADR-0033](../../decisions/ADR-0033-run-permission-modes.md):

| | Ask (default) | Full access |
| --- | --- | --- |
| `resource.read`, `file.read` | Project scope; ask outside it | Any path the Runtime can read, minus the floor |
| `network.send` | Fresh reviewable grant per send | Covered by the Run Grant: named provider, model, budget |
| `resource.capture`, `memory.propose` | Unchanged | Unchanged |
| Safety floor (§ 8 hits, Secrets, Runtime state) | Enforced | Enforced |
| Receipts | Every request | Every request, plus each mode switch |
| Who can choose it | — | The person in Dunton's UI. A paired CLI/MCP client only with the person's confirmation or a Full access allowance. Never web text, Threads, skills, Crafts, or channels |

The mode compiles into the Run Grant's dimensions. The Runtime never reads a
single "agent access" flag, so the per-verb tests in § 2 still apply
unchanged. Add one test per floor item proving Full access cannot bypass it.
