---
page: 06a-thread-flow
section: threads
traces-to: 06-project-threads; ADR-0024; features/project-threads; 10-hud-layouts; 20-source-tray; 22-run-grant-and-egress-review
covers: the unified Thread interaction flow, click budgets, sigil grammar, inline ceremony
status: current
---

# 06a — The Thread flow

## Design thesis

The launch bundle — floating Thread, skills, memory, connectors — is **one
flow, not four features**. Its grammar:

```text
one input · four sigils · zero modals

type        →  Tier-0 local answer over the visible chips
+  (chips)  →  context: this page, tabs, Working Set, Knowledge
/  (skills) →  structured Run kinds: /sweep first
@  (connectors) → governed MCP connections
```

Every consequence renders **in the conversation**: Tier-1 consent lives in
the Send button, Tier-2 grants are inline cards in the thread, receipts are
messages. Nothing interrupts; the thread is simultaneously the interface and
the audit trail. [06 — Project Threads](06-project-threads.md) owns the state
contract; this page owns ergonomics and flow. Where they differ, 06 wins.

## Click budgets (contract, not aspiration)

Budgets are measured from a bound window, HUD summoned. "Interaction" = one
click or one keystroke chord. Keyboard path must always match or beat mouse.

| Journey | Path | Budget |
| --- | --- | --- |
| J1 — Ask over saved context | summon → type → Enter | **0 extra interactions** |
| J2 — Ask about this page | summon → Tab (accept ghost chip) → Enter (confirm capture) → type → Enter | **2** |
| J3 — First cloud send | type → Send to {Provider} ▸ → Send once / Send & remember | **2** |
| J4 — Remembered cloud send | type → Enter (⚑ indicator visible) | **0 extra** |
| J5 — Skill run (/sweep) | /sweep → adjust source chips → Review Run → Approve (inline card) | **3 + selection** |
| J6 — Connector action | @connector in message → Enter → Approve inline grant card | **2** |
| J7 — Remember an answer | ☆ Remember on the message | **1** |

A design change that raises a budget is a contract regression and needs a
recorded decision.

## The resting surface

The 10b workbench geometry frames the Thread: Continuity above, Context as
chips, conversation center, composer below. First open with nothing captured
is a truthful empty state — suggestion chips, never a dead chat field.

```text
┌ Dunton · Kitchen renovation ─────────────────────────────── [×] ┐
│ “Choose a durable kitchen plan.” · resumed 2d ago · ✓ 2 saved   │
├ Context ────────────────────────────────────────────────────────┤
│ [Contractor quote ×] [Plan v3 ×]  ⊕ This page — add?  [+ Add]   │
├─────────────────────────────────────────────────────────────────┤
│  …thread history; grants and receipts inline as cards…          │
│                                                                 │
│  ☆ Remember · appears on hover/focus of any answer              │
├─────────────────────────────────────────────────────────────────┤
│ > Ask, / for skills, @ for connectors…          [ Send · local ]│
└ Esc preserves the draft · ⌥Space summons ───────────────────────┘
```

The **ghost chip** (`⊕ This page — add?`) renders at reduced opacity whenever
the current page is capturable and not in context. Accepting it (Tab or
click) expands it into the capture confirmation *in place* — exact title,
origin, size, one Enter to confirm — then it solidifies. Explicit capture is
preserved; the reflex "ask about this page" costs two keystrokes. Dismissed
ghosts stay dismissed for that page + Thread.

## Tier ceremony, rendered in-flow

**Tier 0 — the button says where it runs.** `Send · local` is the resting
state: local model, selected chips, no ceremony. The label is the truth; if
the executor changes, the label changes.

**Tier 1 — consent lives in the Send button.** With a cloud provider active
and no remembered consent, the button reads `Send to Claude ▸`. Pressing it
opens an anchored popover — not a modal; Esc returns to the draft:

```text
┌──────────────────────────────────────────────┐
│ Sends 2 chips to Anthropic / Claude:         │
│ · Contractor quote (4.1 KB excerpt)          │
│ · Plan v3 (Knowledge)                        │
│ [ Send once ]   [ Send & remember for 30d ]  │
└──────────────────────────────────────────────┘
```

Choosing **remember** adds the persistent `⚑ Remembered — Claude · expires
{date} [✕]` chip beside the Send button (the F2 indicator; state row in 06).
While it shows, sends are one keystroke and the chip is the standing truth.
Revoke is one click on the chip, in place.

**Tier 2 — grants are cards in the thread.** A skill or connector action
posts its grant review *as a message* where the answer will land:

```text
│ ▶ Sweep — cited synthesis                                   │
│   Sources: 6 tabs (2 held: login pages)  · edit             │
│   Executor: local model → none leaves this device           │
│   Result: cited draft + reviewable change · expires 10 min  │
│   [ Approve & run ]              [ Edit sources ] [ Cancel ]│
```

Approve is one click; the card then becomes the live progress row and finally
the receipt — one object, three lifecycle states, no navigation. Denied,
expired, revoked, and failed states all offer the same single verb: **start a
new Run request** (22's standardized recovery).

## Composer lineage (boards 32a–32e)

ADR-0024 repeals the prior TIMELINE composer, not the five refusals settled
at board 28a: keep selection visible, keep source vs. generated text
distinct, name egress, price consequence, keep the artifact durable. The
tier ceremony above is that principle in practice — friction scales with
consequence, never with typing. The name **Thread** was kept (board 32d);
**Fieldbook** was the considered identity-register alternative, not adopted.

## Skills: `/` transforms the composer

Typing `/` lists day-one skills — **/sweep**, /compare, /summarize — each a
structured Run kind, not a text macro. Choosing one morphs the composer into
that skill's parameter row; for `/sweep`, the [Source tray](20-source-tray.md)
renders as the chip rail in selection mode with held-sensitive pages visibly
excluded. The primary action becomes `Review Run`, which posts the Tier-2
card above. Esc restores the plain composer with the draft intact.

## Connectors: `@` mentions authority, never assumes it

Typing `@` lists governed MCP connections with their state — `@notion ✓`,
`@github (connect…)`. A mention becomes a connector chip in the message. On
send, the acting part renders as the Tier-2 card naming the exact tool call,
target, and scope; first use of any scope shows the scope line in the card.
Availability is visible everywhere; authority exists only inside an approved
card. Connector receipts land in the thread like every other receipt.

## Memory: suggested in, one click out

- **In:** when Project Knowledge holds something relevant to the draft, it
  appears as a ghost Knowledge chip (`⊕ Plan v3 relates — add?`). Accept to
  include; never auto-included, never silent.
- **Out:** every answer carries `☆ Remember` on hover/focus. One click files
  it as a reviewable Knowledge proposal (ADR-0018 path) and stamps the
  message with its receipt chip. The Thread never writes memory silently.

## Keyboard parity

`⌥Space` summon · `Tab` accept ghost chip · `Enter` send / confirm ·
`/` skills · `@` connectors · `Esc` always one level up, draft always
preserved · every card's primary action reachable in ≤2 Tab stops from the
composer. Focus and announcement rules follow 06's state rows.

## Claude Design prompt

> Build the Thread flow into the unified Dunton for Chrome prototype (pinned
> top-of-canvas). Surface: HUD floating workbench (C1-B) with side panel and
> New Tab mounts sharing the same components. Render pages 06/06a as one
> living flow: resting bound state with ghost chip; Tier-1 send popover
> (axis C9); ⚑ remembered chip; /sweep composer morph (axis C10); Tier-2
> grant card → progress → receipt as one object in three states; ☆ Remember
> affordance; ghost Knowledge suggestion (axis C11); truthful empty state
> with suggestion chips. Dark primary, compact + comfortable densities,
> narrow drawer variant. No modals anywhere in the flow; no fake browser
> chrome; every consequence is an inline card in the conversation. State
> vocabulary and permitted actions are exactly 06's table — do not invent
> states. Beauty bar: the thread should read like a calm, well-set document
> where consent and receipts are typographic events, not chrome.

## Cross-references

- [06 — Project Threads](06-project-threads.md) — state contract (wins on conflict)
- [ADR-0024](../../decisions/ADR-0024-central-project-threads.md) — tiers, launch bundle
- [10b — workbench geometry](10b-hud-project-workbench.md) · [20 — Source tray](20-source-tray.md) · [22 — Run Grant](22-run-grant-and-egress-review.md)
- [_unified-prototype.md](_unified-prototype.md) — axes C9–C11 registered there
