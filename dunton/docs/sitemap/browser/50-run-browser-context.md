---
page: 50-run-browser-context
section: runs-and-leases
status: proposed
phase: 6
delivery-sequence: 4
---

# 50 — Run Browser Context

## Purpose

Give a Run somewhere to browse that is not a person's identity. The default
browser target for a Worker Run is a **disposable or restricted** Browser
Context, and isolated contexts must exist before any agent action in a human
Profile ([roadmap Phase 6](../../roadmap/00-implementation-sequence.md)).

## State brief

| Concern | Contract |
| --- | --- |
| Trigger | A Run requires browser access; the Runtime requests a Browser Context from browser core through the capability broker and names the originating browsing space plus any leased target. |
| Visible content | The Run; the context kind (`disposable` or `restricted`); its lifetime; what it can reach; the originating named space and any leased target in Browser-owned chrome; and that it holds no human identity. |
| Allowed actions | Observe the Run's context; open it for inspection; terminate it; escalate to a leased human-Profile target only through [51](51-browser-lease-grant.md). |
| Identity and route | A disposable context has **no** Profile (`profileId: null`). A restricted context is Profile-backed only under an active lease and carries its `leaseId`. The Run names one originating human browsing space and one lease target; it never inherits an active Profile, Project, Window, or same-Profile space by proximity. |
| Preserved data | Context storage is ephemeral and destroyed with the context. Run outputs are Runtime-owned and reviewable; they are not browser storage. |
| Durable owner | Browser core owns the context; the Runtime owns the Run and its audit record. `authority` is `both`. |
| Recovery / next state | `requested → created → used → destroyed`; `Run ends or is cancelled → context destroyed`; `escalation needed → 51`; `denied → Run reports the boundary rather than degrading silently`. |
| Focus / accessibility | Inspection is a normal, keyboard-navigable surface. A Run context is visually unmistakable from a person's View — this must not rely on colour alone. |

## Required states

- **Disposable** — the default. No Profile, no persisted storage, destroyed on
  completion.
- **Restricted** — Profile-backed under an active lease only; scope and expiry
  are always visible.
- **Created / active / destroyed** — lifecycle is legible and bounded; a
  context outliving its Run is a defect the UI must surface.
- **Inspected** — a person can look inside a Run's context at any time without
  granting it anything.
- **Terminated by the person** — immediate, and the Run is told.
- **Denied** — the request failed policy; the Run reports the boundary and does
  not retry with a broader target.
- **Never ambient** — there is no state in which a Run reaches the active
  Profile, another space sharing a Profile, or a Window because it happened to
  be active.

## Boundaries

A Run never obtains cookies, profile storage, raw credentials, or a DevTools
endpoint — in any context kind. A Browser Context is not a Project and confers
no Project semantics; its `projectId` is an association only
([13](13-project-activation-and-browser-context.md)). Browser Core may render a
Profile label to the person, but the Runtime and Worker receive only the
approved opaque space/lease references and scope. No local integration or MCP
tool may enumerate raw browser storage or export a session. A restricted Run
context is never a named browsing space and cannot host human Views.

## UX laws

- **Von Restorff Effect** — a Run's container must be unmistakable from a
  person's View. This is the clearest legitimate use of visual distinction in
  the whole product.
- **Law of Common Region** — containment communicates "this is somewhere else",
  which is exactly the message.
- **Jakob's Law, deliberately broken** — a Run context *should not* look like an
  ordinary window. Familiarity is the wrong goal here.

## Open challenges

- **B10 — lease visibility** (shared with 51/52): the restricted-context
  treatment and the lease indicator are the same visual problem.
- **B1 — shell geometry**: where a Run's context appears relative to the
  person's Views.

See [_challenges.md](_challenges.md).

## Claude Design prompt

> **Goal.** Give an agent somewhere to browse that could never be mistaken for
> the person's own identity.
>
> **Layout.** Show a Run context alongside a person's ordinary Views so the
> contrast is directly judgeable. Render both `disposable` and `restricted`.
>
> **Content.** A disposable context with **no Profile** (state that plainly —
> `profileId: null`), and a restricted context that is Profile-backed under an
> active lease and carries its expiry. Show the lifecycle: created, active,
> destroyed. Show a person inspecting a Run's context without granting it
> anything, and a denied request where the Run reports the boundary.
>
> **Audience.** Someone who is willing to let an agent browse but not willing
> to let it be them.
>
> **Variations.** Three distinction treatments — window-frame, chrome band, and
> a distinct container presentation in the shell. Each must work in greyscale.
>
> **Must hold.** Disposable is the default. No cookies, profile storage, raw
> credentials, or DevTools endpoint in any context kind. A Browser Context is
> not a Project — `projectId` is association only. The request names one
> originating space and any leased target, but Runtime/Worker surfaces receive
> no raw Profile metadata. There is **no** state in which a Run reaches the
> active Profile or another same-Profile space by proximity.

## Contract links

- [state contract](state-contract.md)
- [51 — Browser lease grant](51-browser-lease-grant.md)
- [53 — Brokered browser actions](53-brokered-browser-actions.md)
- [ADR-0012](../../decisions/ADR-0012-profile-bound-browser-contexts-and-routing.md)
- [Permissions, security, and egress](../../architecture/05-permissions-security-and-egress.md)
