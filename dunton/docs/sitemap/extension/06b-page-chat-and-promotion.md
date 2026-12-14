---
page: 06b-page-chat-and-promotion
section: threads
traces-to: 06-project-threads; 06a-thread-flow; 10-hud-layouts; ADR-0024; ADR-0024-note-provisional-page-threads
covers: page-local provisional Thread, mount choice, deferred capture, promotion receipt, session hold
status: current
supersedes: 33-ask-this-page (deferred)
---

# 06b — Page chat and promotion

## Purpose

Let a person start a conversation about the page they are on, in the mount they
prefer, before deciding which Project it belongs to — and make the moment it
becomes durable a single, receipted event. This replaces the deferred
[33 — Ask this page](33-ask-this-page.md) brief: a page chat is not a separate
feature but a **Thread in a provisional state**, per
[ADR-0024's note](../../decisions/ADR-0024-note-provisional-page-threads.md).

## Decisions this page encodes

| Decision | Choice |
| --- | --- |
| Where an unpromoted chat lives | Page-local: it belongs to the page and its View until promoted. |
| Object identity | One object. A Thread with `provisional` state; promotion is a state change, not a conversion. |
| Reading | Capture-first, and **deferred to first send**. Opening a page chat reads no document body; the excerpt is taken when the first message is sent, held View-local, and written only at promotion. |
| Promotion trigger | Automatic when a Project is bound (first send); explicit otherwise. |
| Promotion target | A new Thread in that Project, titled from the page. |
| Mount | The chat carries its mount: Sidebar · Floating · Drawer, plus **Open in a tab**. |
| Leaving | Held for the session and offered again on return to that page. |

## Layout contract

The provisional Thread uses 06's two clusters unchanged, with two additions: a
`page chat` marker with the sentence that states what is not yet durable, and a
**pending capture** chip in Context — dashed, mono, never styled as a kept
Resource.

```text
┌ Dunton · House ─────────────────────────────── [mount] [×] ┐
│ ⌾ page chat · nothing durable yet ·                        │
│   House is bound, so sending files it there                │
│ Oak Mist 7 mm — rigid core LVP                             │
│ plankmfg.com · nothing read yet · excerpt on first send    │
├ Context ───────────────────────────────────────────────────┤
│ [⊕ Oak Mist 7 mm — pending capture]              [+ Add]   │
├ Thread ────────────────────────────────────────────────────┤
│ …empty, with two suggestions, never a dead field…          │
├ Composer ──────────────────────────────────────────────────┤
│ > Ask, / skills, @ connectors            [ Send · local ]  │
│ runs local · sending captures the page and files this as a  │
│ new thread in House · one receipt for both                  │
└────────────────────────────────────────────────────────────┘
```

The mount control is a menu on the chat, not a setting: **Sidebar (360px) ·
Floating (380×480) · Drawer (40vh)** with a tick on the current one, then a
primary **Open in a tab**. Where the chat is still provisional that button
reads `Open in a tab — keeps it first` and states its consequence, because a
tab is durable and a provisional Thread is not.

## State contract

| State | Trigger and visible state | Preserved data | Allowed action and recovery | Owner | Accessibility |
| --- | --- | --- | --- | --- | --- |
| Provisional · bound | A chat is opened on a page in a window bound to a Project. The marker names the Project that a send would file it in. **No document body has been read.** | Draft and selected chips — View-local. The pending chip carries only tab metadata: title and canonical-safe URL. | Send (takes the excerpt and promotes in one operation, see below); change mount; add context; close (held for the session). | View (extension), Runtime only after promotion | Marker and consequence are text; the pending chip states `pending capture · not read yet`. |
| Provisional · unbound | The same chat with no Project bound. The marker says keeping it is a choice. | As above until the first send, which takes the excerpt View-local; `Keep in a project…` promotes it later. | `Keep in a project…` promotes explicitly; Tier 0 answers are allowed because nothing durable is claimed. | View | The keep action is the only durable verb, and it is labelled. |
| Promoting | A send (bound) or an explicit keep. One operation: capture the page as a Resource, create the Thread, file the message. | Everything above. | None — it either completes with a receipt or fails with the draft intact. | Runtime | Announced once as a receipt, not as a toast. |
| Promoted | The Thread is durable and titled from the page; the pending chip is now a kept Resource chip. | Thread id, Resource id, receipt. | Ordinary 06 behaviour from here; the receipt stays in the conversation. | Runtime Thread store | Receipt is structured labelled text: `captured 1 page · res_04 · thread thr_09 · 14:58`. |
| Held | The tab was closed or navigated away without promotion. | The chat is kept for the session only. | Returning to that page offers it: `a held page chat for this page · 3 turns · nothing durable` with resume or dismiss. A dismissed offer stays dismissed. | View | The offer is a labelled row with two verbs, never a badge. |
| Promotion failed | The Runtime rejected the capture or the write. | Draft, excerpt, chips. | Retry; nothing partial is left behind — no Resource without a Thread, no Thread without its first message. | Runtime | Names what is preserved. |

## Guardrails

- A provisional Thread is **not** durable state: it has no Project, no receipt,
  no audit record, and it never appears in Project Knowledge or activity.
- Capture stays explicit, capture-first, and **deferred to first send**.
  Opening a page chat reads no document body — the pending chip shows title and
  canonical-safe URL from tab metadata only. The excerpt is taken when the first
  message is sent and written only by the promotion operation. This preserves
  ADR-0024's promise that opening a Thread reads no page body, and keeps
  provenance stable: excerpt and message are captured in one moment, so the chip
  can never describe a page state the message was not written against. There is
  no live-tab read, and `untrusted_web_content` handling is unchanged.
- Promotion is atomic and receipted. A failed promotion writes nothing.
- Mount is presentation. Changing Sidebar → Floating → Drawer → tab never
  changes tier, authority, or what is durable — except that opening in a tab
  requires promotion first, and says so.
- Tier ceremony is unchanged: a provisional Thread at Tier 0 runs locally; a
  cloud send still passes 06a's consent step, and a provisional Thread may not
  hold a remembered consent (there is no Project to scope it to).
- The chat is Project-scoped the moment it is durable. There is no global
  assistant identity and no cross-Project page chat.

## Cross-references

- [06 — Project Threads](06-project-threads.md) — state contract (wins on conflict)
- [06a — The Thread flow](06a-thread-flow.md) — sigils, click budgets, tier ceremony
- [10 — HUD layouts](10-hud-layouts.md) — the three mounts this page adds a control for
- [04 — Capture, Resource and re-entry](04-capture-resource-and-reentry.md) — the capture this defers
- [33 — Ask this page](33-ask-this-page.md) — the deferred brief this supersedes
- Browser equivalent: [06 — LLM conversation tabs](../browser/06-llm-conversation-tabs.md) (sidecar → thread tab)

## Click budget

| Journey | Path | Budget |
| --- | --- | --- |
| P1 — ask about this page, bound | open chat → type → Enter | **0 extra** |
| P2 — ask about this page, unbound | open chat → type → Enter → Keep in a project… | **1** |
| P3 — move the chat | mount menu → Floating | **2** |
| P4 — make it a tab | mount menu → Open in a tab | **2**, promotion included |
| P5 — resume a held chat | return to the page → resume | **1** |
