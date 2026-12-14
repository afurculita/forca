---
page: 06-project-threads
section: threads
traces-to: features/project-threads; ADR-0024; product/11; product/12; sitemap/state-contract
covers: central Thread surface, tiered composer states, remembered-consent indicator, Tier-2 handoff
status: current
---

# 06 — Project Threads

## Purpose

The Project Thread is Dunton's central conversation surface, per
[ADR-0024](../../decisions/ADR-0024-central-project-threads.md): a durable,
Runtime-owned Thread inside the bound Project, presented in the side panel
first and centered by the [HUD](10-hud-layouts.md). A person converses over
explicitly selected context shown as **source chips**; friction scales with
consequence, never with typing. Opening a Thread reads no page body, invokes
no model, and grants nothing.

## Layout contract

The Project read model surrounds the Thread in exactly two clusters —
**Continuity** (objective, re-entry fact, latest receipt) and **Context**
(Resources, Working Set, selected Knowledge). Six independent peripheral
panels are non-conformant.

```text
┌ Dunton · Kitchen renovation ── Connected to local Runtime ──────── [×] ┐
│ Continuity: “Choose a durable kitchen plan.” · resumed 2d ago ·        │
│ last receipt: 2 pages captured                                         │
├ Context ───────────────────────────────────────────────────────────────┤
│ [Contractor quote ×] [Working Set: 2 ×] [Plan v3 (Knowledge) ×] [+Add] │
├ Thread ────────────────────────────────────────────────────────────────┤
│ …conversation history; receipts render inline as labelled facts…       │
├ Composer ──────────────────────────────────────────────────────────────┤
│ ⚑ Remembered — sends to {Provider} without asking · expires {date} [✕] │
│ > Ask about the selected context…                              [Send]  │
└ Escape preserves the draft · focus returns to the invoker ─────────────┘
```

The `⚑ Remembered` chip is the Tier-1 indicator: it renders **whenever** a
remembered provider consent applies to the active Project + provider pair,
with the provider name, expiry, and an inline revoke. A remembered grant must
never make the composer look like Tier 0.

## State contract

| State | Trigger and visible state | Preserved data | Allowed action and recovery | Owner | Accessibility |
| --- | --- | --- | --- | --- | --- |
| No binding | Window has no Project binding; Thread surface shows the unbound explanation. | Nothing is read; a draft from another surface stays there. | **Choose Project** routes to the canonical picker; the composer is unavailable with a visible reason. | Project/window binding in Runtime | Keyboard-first route; the unavailable composer states why in text. |
| Provisional | A Thread opened as a page chat, page-local, before any Project is chosen — a distinct case from `No binding` above, which is a Project Thread opened with no binding at all. | Draft, page excerpt, selected chips; all View-local, nothing durable. | Send (auto-promotes when the window is already bound) or explicit **Keep in a project…**; change mount; close (held for the session). Full states in [06b](06b-page-chat-and-promotion.md). | View (extension), Runtime only after promotion | Marker names the Project a send would file into, or states that keeping is a choice. |
| Promoting | A send (bound) or an explicit keep triggers the one receipted promotion operation: capture the page, create the Thread, file the message. | Draft, excerpt, chips, pending the receipt. | None — it completes with a receipt or fails with the draft intact. | Runtime | Announced once as a receipt, not a toast. |
| Held | The page chat's tab closed or was navigated away before promotion. | Kept for the session only. | Returning to that page offers resume or dismiss; a dismissed offer stays dismissed. | View | Offer is a labelled row with two verbs, never a badge. |
| Promotion failed | The Runtime rejected the capture or the write. | Draft, excerpt, chips. | Retry; nothing partial is left behind. | Runtime | Names what is preserved. |
| Bound, empty Thread | Bound Project with no Thread history; truthful empty state. | Project id, objective, Context/Continuity clusters. | Start typing (Tier 0), add context chips, open a prior Thread, or close. Never invent a summary or capability. | Runtime Thread store | Empty state is stated in words; focus lands in the composer. |
| Composing (Tier 0) | Person types with a local model active; chips name the exact selected context; no indicator chip present. | Unsent draft (View-local), selected context ids. | Send for a local answer — no per-message ceremony; edit chips; Escape preserves the draft. | Runtime Thread store | Chips are labelled text with per-chip remove; selection count is announced. |
| Tier-1 confirmation | Send would egress selected context to a provider with no remembered consent. | Draft, exact payload scope, provider/model name. | Approve once, approve-and-remember (scoped, expiring), change provider to local, or cancel back to the draft. | Runtime consent | Confirmation names provider and exact payload in text; cancel returns focus to the composer. |
| Tier-1 remembered active | A remembered consent covers this Project + provider; the `⚑ Remembered` indicator chip is visible before and after send. | Consent id, provider, expiry; draft. | Send without a confirmation; revoke inline at any time (reverts to Tier-1 confirmation); inspect the consent receipt. | Runtime consent | The indicator is a persistent labelled chip, not color or icon alone; revoke is keyboard-reachable. |
| Tier-2 handoff | The message implies tool/connector use, a durable write, or a browser effect. | Draft, selected Resource ids, proposed capability. | **Review Run** opens the [Run Grant](22-run-grant-and-egress-review.md) with the [Source tray](20-source-tray.md) selection; cancel returns to the composer. Typing alone never starts a Tier-2 action. | Runtime Run manager | The handoff states that the next screen is authorization, not execution. |
| Answer pending | A sent message awaits the executor. | Thread history, message, tier fact, cancel affordance where the Runtime supports it. | Wait or cancel; no invisible retry; a failure is shown with its reason. | Runtime Thread store | Progress announces once without stealing focus. |
| Receipt in Thread | A Tier-1/2 operation completed. | Receipt: what was sent where, capability used, timestamps. | Inspect the receipt inline; open the full record; continue the conversation. | Runtime audit | Receipts are structured labelled text, navigable in reading order. |
| Runtime unavailable | The Runtime cannot accept requests. | Confirmed Thread history; the unsent draft is preserved. | Retry, open connection help, or close; no capability is claimed while unavailable. | Runtime/Desktop | Assertive, non-color-only error naming what is preserved. |
| Re-entry | A Thread is reopened after restart or absence. | Full Thread history, Continuity cluster, last receipts. | Read the re-entry summary; resume typing; restore a Working Set explicitly. | Runtime Thread store | The summary is announced once; history is reachable by keyboard. |

## Guardrails

- Page text stays `untrusted_web_content` and enters a Thread only through the
  explicit capture or selection path; a chip is a reference to a durable
  Resource or Knowledge item, never a live-tab read.
- Threads are Project-scoped. No context, memory, or consent crosses Projects;
  there is no global assistant identity.
- The Runtime validates every tier independently of UI labels; a UI "local"
  badge never substitutes for the egress check.
- No permission-posture change: the composer itself needs no page access, and
  no background or always-on model session exists.
- Connector (MCP) tools are Tier-2 capabilities under the normal Grant; their
  availability may be shown, but availability is not authority.
- The composer's lineage is a board decision, not a fresh design: ADR-0024
  repeals the prior TIMELINE composer, but keeps all five refusals settled at
  board 28a — selection stays visible, source and generated text stay
  distinct, egress is named, consequence is priced, and the artifact stays
  durable. The tier ladder above is that principle in practice: friction
  scales with consequence, never with typing. The name **Thread** was kept
  over the considered alternative **Fieldbook** (board 32d).

## Cross-references

- [06a — The Thread flow](06a-thread-flow.md) — ergonomics, sigil grammar, click budgets
- [06b — Page chat and promotion](06b-page-chat-and-promotion.md) — provisional Thread states before a Project is chosen
- [Project Threads charter](../../features/project-threads/README.md)
- [ADR-0024 — central Project Threads](../../decisions/ADR-0024-central-project-threads.md)
- [HUD layouts](10-hud-layouts.md) · [workbench variant](10b-hud-project-workbench.md)
- [Source tray](20-source-tray.md) · [Run Grant](22-run-grant-and-egress-review.md)
- [Project Knowledge](12-project-knowledge.md)
- [Shared UI state contract](state-contract.md)
