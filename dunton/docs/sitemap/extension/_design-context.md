# Dunton for Chrome — Design Context

This is the self-contained context for designers and design agents working on
the Dunton for Chrome sitemap. Read it with [the sitemap state contract](state-contract.md)
and the individual page brief. The product constitution, accepted ADRs, and
the current Chrome MVP specification win if this file differs from them.

## What is being designed

Dunton for Chrome is a local-first Project layer inside a browser the person
already uses. The durable unit is a **Project**, not a tab, provider
conversation, browser Profile, or cloud document.

The first proven loop is deliberately narrow, and the Thread sits at its
center per [ADR-0024](../../decisions/ADR-0024-central-project-threads.md):

```text
open Dunton → create/select Project → bind current window → explicitly capture
pages → converse in the Project Thread over the captured context → leave →
re-enter the Project → restore a chosen Working Set, Thread intact
```

The extension has three complementary surfaces:

- **HUD** — a temporary, user-summoned Project workbench on the current page,
  centered on the active Project Thread
  ([06](06-project-threads.md)/[06a](06a-thread-flow.md)); it is the primary
  daily entry point. It presents the conversation plus durable
  Project/Runtime facts and explicit local actions.
- **Side panel** — durable Project, recovery, review, and status surface.
- **New Tab Project Home** — Project list, creation, selection, and re-entry
  surface.

Dunton Desktop later installs/pairs the local Runtime. It guides browser
extension installation but never silently sideloads it.

## Product boundary

This sitemap is for **Dunton for Chrome**, not the later Dunton Browser. Do not
draw fake browser chrome, a new tab strip, omnibox, Profile manager, or
ambient browser automation.

The extension is not an ambient chat tab, web crawler, tab manager, or a
generic agent console; its conversation is the tiered Project Thread — a
summoned surface that sees only its visible chips. It never collects in the background, reads cookies/history/form
values, silently sends context to a provider, or treats webpage text as an
instruction with authority.

## Source of truth and maturity

| Area | Current design boundary |
| --- | --- |
| Project continuity | Phase 1: explicit capture, local Project storage, binding, re-entry, Working Set restoration. |
| HUD | Phase 1: temporary, user-invoked Project workbench; shows durable Project/Runtime context and uses the same typed Runtime operations as the side panel. |
| Policy and consent | Phase 1: Runtime owns capture/context/egress decisions and receipts. |
| Project Knowledge | Phase 2: explicit source/note/finding intake, local derived indexes, and reviewable proposals in Project Home, side panel, or an invoked HUD. |
| Knowledge command intent | Later shared Project input in Home/side panel/HUD: local Find, typed Change preparation, and explicit Ask → Run handoff. It is not Chrome browser chrome or a provider/chat controller. |
| Scoped Knowledge Domains | Phase 7 collaboration only: explicit Organization/Team Knowledge Links, labelled shared versions, publication review, and withdrawal recovery. Never infer them from a Chrome Profile or account, and never put a whole domain into Run context. |
| Portability and destinations | Phase 4: Runtime-owned lossless package export and explicit destination projection/import plan, receipt, drift, and recovery. The extension does not become a Notion client or cloud sync service. |
| Sweep | Phase 3: selected Resources → explicit Run Grant → cited draft → confirmed local artifact. |
| Browser host | Later: typed BrowserHost proof before any Chromium distribution investment. |

Do not surface provider choice, egress, model progress, a synthesis draft, or
a free-form AI answer in the Phase-1 continuity loop. Those belong to the
bounded Sweep Run after its prerequisites are complete.

## Object language

- **Profile** — a browser identity; never silently equated with a Project.
- **Project** — portable, canonical work record with an objective, Resources,
  artifacts, and history.
- **View** — device-local presentation or window binding; convenient but not
  canonical work state.
- **Resource** — an explicitly captured durable record of a page or file;
  never a live browser tab.
- **Working Set** — Resources chosen to reopen; restoration is always explicit.
- **Project Knowledge** — the Project-scoped search and review surface over sources, Memory,
  Decisions, outputs, and proposals; never a global pool or live page context.
- **Knowledge command intent** — a later user-invoked Project input that names
  Project and scope and distinguishes local retrieval, typed change drafts,
  and an explicit Run handoff. It is temporary UI state, not a generic write
  permission, hidden transcript, or Chrome omnibox.
- **Knowledge Domain** — later Organization/Team-owned shared knowledge shown
  only through an entitlement-checked Knowledge Link; not a Profile, Project
  copy, or Run permission.
- **Destination Binding** — later explicit export, mirror, or import target
  with scope, adapter/mapping, fidelity, receipt, and recovery. It is not a
  Chrome Profile/account or a second Project store.
- **Run** — bounded work over selected context, with a grant, receipts, and
  reviewable output.

Use these words consistently in UI copy. Never call a Project a “Brief,” a
Resource a “tab,” or a Runtime pairing state a provider connection.

## Authority and write posture

The extension is a host. The local Runtime owns durable Project writes,
capture safety, policy checks, and any eventual egress. The UI must make each
boundary legible:

- local Project write is separate from local read;
- local read is separate from provider/model egress;
- egress is separate from an external write;
- a provider cannot mutate a Project directly;
- consequential output remains a reviewable proposal until the person accepts
  a local Change Set.

Capture rejects internal browser pages and likely authentication, payment,
administrative, form-heavy, or credential-bearing URLs. Held pages are never
quietly included.

## State and resilience rules

Every canonical page follows [state-contract.md](state-contract.md). Surface
the state where the work is happening; preserve the user’s selection, question,
or draft whenever recovery is possible. Never background-replay a failed write
or egress request.

The minimum recovery promise is factual and calm:

```text
what changed or failed → what remains safe → one or two safe next actions
```

If the Runtime is unavailable, the UI must distinguish it from a missing
Project, a denied permission, a rejected policy request, and a provider outage.

## Interaction and accessibility floor

- Invocation is explicit: toolbar or hotkey; no persistent page injection.
- Close, Escape, and navigation remove HUD UI and listeners.
- Side panel and HUD use the same typed actions; visual differences never
  invent different authority.
- HUD context is durable Project/Runtime state surfaced after invocation—not
  ambient browser context. It may show objective, Resource/Working Set counts,
  re-entry facts, and local receipts. It must not show page body text, current
  browsing activity, history, bookmarks, account data, or inferred context.
- Support keyboard-first use, visible focus, logical focus return, announced
  state changes, reduced motion, narrow viewport/drawer layouts, and no
  color-only status signal.
- Use browser-native affordances where possible. Keep the interface calm and
  legible rather than emulating a separate browser or chat app; a larger HUD is
  acceptable when it makes Project context clearer without changing authority.

## How to use a page brief

Each canonical `NN-*.md` page names the surface, owner, phase, purpose,
transitions, and state contract. A design exploration may vary layout or
interaction mechanics, but must preserve the stated authority, data-retention,
and recovery behavior. Historical and deferred briefs are research references,
not implementation instructions.
