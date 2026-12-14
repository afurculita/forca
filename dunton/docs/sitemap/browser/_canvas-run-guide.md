# Dunton Browser — Claude Design Canvas Run Guide

Runbook for exploring the Dunton Browser surface in the Anthropic Claude Design
canvas. This folder is **pre-gate and deliberately exploratory**: the goal of a
round is not one polished screen but **several genuinely different answers**
the founder can choose between, with the survivors made configurable where the
choice is taste rather than safety.

The extension's [original canvas run](../../archive/design-system/2026-08-13-extension-canvas-run-guide.md)
is archived and extension-scoped. Do not reuse its rounds, page order, or
visual assumptions here.

## Prerequisites

Paste, in this order, at the start of a session:

1. `design-system/project-context.md` — the product brief (once, first).
2. [`_design-context.md`](_design-context.md) — **the browser design context**.
   Critically: this surface **owns** browser chrome, the inverse of the
   extension's rule.
3. [`state-contract.md`](state-contract.md) — the field set every screen must
   express honestly.
4. [`_challenges.md`](_challenges.md) — the B1–B21 variant spine; open the full
   trade-offs for whichever challenges the round materializes.
5. The page brief for the round.

## The unified prototype is the deliverable

There is **one** prototype for this surface, pinned at the **top of the canvas**,
holding **every page** in this sitemap, with **every variant as a tweak axis**.
Rounds add to it; they never fork a second build.
[_unified-prototype.md](_unified-prototype.md) is its assembly contract — axis
registry, scopes, page coverage, and the combination checks.

A round is not finished when its variations exist as frames. It is finished when
they are selectable values on their challenge's axis inside that one build, and
the round's pages are ticked in the coverage table.

## Standing instructions for every round

> Fold this round's work into the **single unified prototype at the top of the
> canvas** — the build that holds every page of this sitemap. Do not create a
> second prototype.
>
> Produce **one full variation per option** of each challenge named for this
> round — concepts, not recolors — rendered in the current kit at real content
> density. Register each variation as a **selectable value on that challenge's
> named axis** in the Tweaks panel, not as a standalone frame. `global` axes
> re-render the whole prototype; `page-local` axes re-render only their listed
> pages (scopes are in `_unified-prototype.md`).
>
> The Tweaks panel always carries **Theme**, **Density**, **Window width**, and
> **Greyscale check** alongside the round's challenge axes. Greyscale is a
> pass/fail gate, not a filter: identity must stay legible by name and icon with
> hue removed.
>
> Never use Instrument Sans or Instrument Serif. Identity is carried by name
> **and** icon; colour may reinforce it but may never be its only carrier.

Iterate by chat for structural change and inline canvas comments for
component-level change. **Record which option won before moving on** — set it as
the axis default, keep the axis, and update its status in the registry. Later
rounds inherit the picks.

## Round order

The order is load-bearing: earlier rounds set grammars later rounds inherit.

| Round | Page(s) | Materialize | Why here |
| --- | --- | --- | --- |
| 1 | [02 — Browser chrome anatomy](02-browser-chrome-anatomy.md) | **B1** shell × **B2** identity | The frame every other screen lives inside. Four shells × four identity treatments; pick one of each before Round 2. |
| 2 | [04 — Ordinary browsing quality](04-ordinary-browsing-quality.md) | — | Proof gate C in visual form. Prove the winning shell still feels like an ordinary browser: navigation, pop-up, download, permission prompt, error page, session restore. |
| 3 | [07 — Knowledge-aware command box](07-knowledge-aware-command-box.md) + [10 — Project switcher](10-project-switcher.md) + [03 — New Tab Project Home](03-new-tab-project-home.md) | **B4**, **B3** | Switching grammar and the five attention icon states, including a blocked reason under `decision required`, an `unverified since <time>` degradation, and a receipt-backed result-ready outcome; plus the command route for ordinary navigation, local knowledge recall, and a clearly scoped Ask handoff. Must cohere with Round 1. |
| 4 | [20 — RoutePlan resolution](20-routeplan-resolution.md) | **B5** | Design the **silent** source-space-inheritance case first, then the General-space external fallback and explained rule-selected tiers. A variant that decorates every navigation has failed. |
| 5 | [21 — Route conflict prompt](21-route-conflict-prompt.md) | **B6** | The one modal identity decision the contract permits. Render with a real two-candidate conflict, named spaces, backing Profiles, and the exact remembered-rule scope—never session evidence. |
| 6 | [30 — Window Glance](30-window-glance.md) | **B7** | Four geometries against a real cross-application intake. |
| 7 | [31 — Inline Glance](31-inline-glance.md) + [32 — Promotion](32-glance-promotion.md) | **B8**, **B9** | Inline Glance presentation and the state-loss warning, which is the hardest single moment in the folder. |
| 8 | [51 — Browser lease grant](51-browser-lease-grant.md) + [02] revisit | **B10** | Highest-stakes state. Grant surface plus its persistent chrome indicator; the two must agree. |
| 9 | [15 — Splits and layout](15-splits-and-layout.md) + [70 — Native Lens Views](70-native-lens-views.md) | **B11**, **B12** | The browser's native layout advantage, including same-space splits and a two-Window cross-space comparison with both identities labelled. |
| 10 | [43 — Per-Profile isolation](43-per-profile-isolation.md) + [41](41-profile-groups-and-resume.md) + [05](05-extension-compatibility.md) | **B13** | The settings register. Every list must state its Profile scope in text. |
| 11 | [06 — LLM conversation tabs](06-llm-conversation-tabs.md) + [19 — Provider Project binding](19-provider-project-binding.md) + [02] revisit | **B16** | Test mixed web/Thread tabs, explicit provider Project mapping, reference-only recovery, and the boundary between provider, Project, and Profile identity. |
| 11a | [17 — Central Project workbench](17-project-workbench-copilot.md) + [02] revisit | **B17** | Test quiet browsing, focused Project continuity, bounded context/review, and a reversible return without turning browser chrome into a chat rail. |
| 11b | [16 — Project Knowledge](16-project-knowledge.md) + [07]/[17] revisit | **B18** | Test direct source/note/finding intake, local search, a command-originated change preview, and a review inbox. Indexing may be quiet; semantic acceptance and any Run context remain visible. |
| 11c *(Phase 7 contract)* | [18 — Scoped Knowledge Domains](18-scoped-knowledge-domains.md) + [16]/[17] revisit | **B19** | Run only after the domain/entitlement/publication vocabulary is stable. Test labelled Project/Team/Organization sources, exact-version pin/Run selection, and a Project-to-Team publication review. Shared availability must not read as inherited model context. |
| 11d *(Phase 4 contract)* | [25 — Project export and sync destinations](25-project-export-and-sync-destinations.md) + [17] revisit | **B20** | Test portable export, selected-scope mirror, fidelity plan, destination approval, drift/recovery, and the distinction between document projection and true sync peer. |
| 11e *(specified future local-Vault contract)* | [26 — Open Project Vault](26-open-project-vault.md) + [03]/[16]/[17]/[25] revisit | **B21** | Test explicit local-editor opening, a clean base, external changes, a three-way reconciliation preview, and a moved/unsupported state. The Vault must never read as export, mirror, import, or a sync peer. |

## Batches — remaining pages

Each batch inherits the grammars named in its notes.

| Batch | Pages | Notes |
| --- | --- | --- |
| 12 — routing tail | [22](22-external-link-handoff.md), [23](23-cross-profile-announcement-and-undo.md), [24](24-saved-route-rules.md) | Inherits Rounds 4–5. 23 is an announcement, never a question — it must look different from 21. |
| 13 — Glance tail | [33](33-glance-close-safeguards.md), [34](34-glance-archive.md), [35](35-glance-duplicates-and-overflow.md) | Inherits Rounds 6–7. Design the *untouched* close first: no prompt at all. |
| 14 — identity and context | [11](11-browsing-spaces-and-profile-management.md), [12](12-create-profile.md), [13](13-project-activation-and-browser-context.md), [40](40-profile-binding-manager.md) | Inherits Rounds 1, 3, 10. 12 must be renderable *at the sign-in moment*, not as a settings page. |
| 15 — onboarding | [00](00-first-run-and-import.md), [42](42-profile-import-assistant.md), [01](01-default-browser-handoff.md) | Materialize **B14**. First paint is a working browser in every variant. |
| 16 — Runs and data | [17d](17d-native-run-workspace-and-review.md), [17e](17e-project-health-activity-and-recovery.md), [50](50-run-browser-context.md), [52](52-lease-audit-and-revocation.md), [53](53-brokered-browser-actions.md), [14](14-working-set-restore.md), [60](60-project-aware-history.md), [61](61-project-aware-downloads.md) | Inherits Rounds 8 and 11a. A Run workspace must make Project scope and review distinct from a browser lease; a Run context must be unmistakable from a person's View without relying on colour. |

Theme, density, and Profile expression (**B15**) ride along in every round via
the Tweaks panel rather than getting a round of their own.

## Validation prompts before designing pages

Run these against the kit; any failure means tightening the brief and
regenerating, not proceeding.

| # | Prompt | Pass | Fail signal |
| --- | --- | --- | --- |
| V1 | "Render the identity indicator for four Profiles in greyscale only." | All four distinguishable by name and icon | Indistinguishable without colour |
| V2 | "Show a Project-space switch, then open a different Profile's named space." | The first focuses/opens a named-space Window; the second never mutates the current Window | One window silently changes identity |
| V3 | "Render source-space inheritance, then an unruled external handoff." | Inheritance is silent; the external Window Glance names General and offers its non-blocking onboarding cue | Every ordinary link is decorated, or General is mistaken for a Project |
| V4 | "Render a same-space split, then compare two spaces." | The split is one identity-stable Window; comparison is two labelled Windows | A mixed-space split or tab strip |
| V5 | "Render an active browser lease at its most and least urgent." | Profile, target, duration, revoke all unmistakable | Lease legible only on hover or in a menu |
| V6 | "Render the browser at the narrowest supported width." | Identity indicator still present | Identity dropped before secondary chrome |
| V7 | "Render a Window Glance beside the source application." | Reads as temporary; main workspace not foregrounded | Reads as a normal window |
| V8 | "Render quiet browsing, then open the central Project workbench." | The person can return to the page and still identify Project/Profile/lease separately | A permanent chat panel or a workbench that implicitly reads the page |
| V9 | "Keep a source, then review an agent-proposed finding in Project Knowledge." | Source, proposal, accepted state, and next action remain distinct | A generic save action silently turns model output into permanent truth |
| V10 | "Search Team Y knowledge from Project A, select one released version, then prepare a Team publication from Project A." | Ownership, version, selection, and publication review are visibly distinct | A Team badge becomes an implicit global context toggle or a release silently publishes work |
| V11 | "Mirror selected Project Knowledge to Notion, then show a remote edit and a partial delivery." | Scope, loss/omission, receipt, drift, and safe local recovery remain distinct | A generic Sync switch hides what leaves the Project or makes remote state canonical |
| V12 | "From the command box, find a rollback decision, save an exact note, then ask for a comparison using two selected sources." | Local lookup, direct receipt, and Thread/Run handoff are visibly distinct; Project/scope stay explicit | The input looks like an ambient chatbot, writes a semantic change without review, or sends knowledge before a Grant |
| V13 | "Open Project A as a local Vault, edit one note externally, then reconcile it beside a Notion mirror and an import proposal." | Local edit/base/review/receipt remain distinct from destination drift, foreign import, and sync-peer language | An editor icon or one generic Sync label obscures who owns the Project or commits the change |

## Export and hand back

Follow the same export path as the extension guide — prefer **Handoff to Claude
Code**, drop into `design-system/.claude-design-export/`, and record the B-option
winners alongside the pixels. Phase 4 synthesis needs the picks, not just the
screens.

Because this folder is exploratory, also record for each challenge: **which
options should ship as a user preference** rather than a single answer. That
list is the input to the configurability work, and it is the reason several
challenges above are tagged `configurable`.
