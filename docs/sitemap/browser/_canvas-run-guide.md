# Dunton Browser — Claude Design Canvas Run Guide

Runbook for exploring the Dunton Browser surface in the Anthropic Claude Design
canvas. This folder is **pre-gate and deliberately exploratory**: the goal of a
round is not one polished screen but **several genuinely different answers**
the founder can choose between, with the survivors made configurable where the
choice is taste rather than safety.

The extension's [canvas-run-guide](../../design-system/canvas-run-guide.md) is
marked historical and is extension-scoped. Do not reuse its rounds, page order,
or visual assumptions here.

## Prerequisites

Paste, in this order, at the start of a session:

1. `design-system/project-context.md` — the product brief (once, first).
2. [`_design-context.md`](_design-context.md) — **the browser design context**.
   Critically: this surface **owns** browser chrome, the inverse of the
   extension's rule.
3. [`state-contract.md`](state-contract.md) — the field set every screen must
   express honestly.
4. [`_challenges.md`](_challenges.md) — the B1–B15 variant spine; open the full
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
| 3 | [10 — Project switcher](10-project-switcher.md) + [03 — New Tab Project Home](03-new-tab-project-home.md) | **B4**, **B3** | Switching grammar and the five attention icon states. Must cohere with Round 1. |
| 4 | [20 — RoutePlan resolution](20-routeplan-resolution.md) | **B5** | Design the **silent** tier-4/5 case first, then the explained tiers. A variant that decorates every navigation has failed. |
| 5 | [21 — Route conflict prompt](21-route-conflict-prompt.md) | **B6** | The one modal identity decision the contract permits. Render with a real two-candidate conflict and a session-for-origin indicator. |
| 6 | [30 — Window Glance](30-window-glance.md) | **B7** | Four geometries against a real cross-application intake. |
| 7 | [31 — Inline Glance](31-inline-glance.md) + [32 — Promotion](32-glance-promotion.md) | **B8**, **B9** | Preview presentation and the state-loss warning, which is the hardest single moment in the folder. |
| 8 | [51 — Browser lease grant](51-browser-lease-grant.md) + [02] revisit | **B10** | Highest-stakes state. Grant surface plus its persistent chrome indicator; the two must agree. |
| 9 | [15 — Splits and layout](15-splits-and-layout.md) + [70 — Native Lens Views](70-native-lens-views.md) | **B11**, **B12** | The browser's native layout advantage, including a mixed-Profile split with both panes labelled. |
| 10 | [43 — Per-Profile isolation](43-per-profile-isolation.md) + [41](41-profile-groups-and-resume.md) + [05](05-extension-compatibility.md) | **B13** | The settings register. Every list must state its Profile scope in text. |

## Batches — remaining pages

Each batch inherits the grammars named in its notes.

| Batch | Pages | Notes |
| --- | --- | --- |
| 11 — routing tail | [22](22-external-link-handoff.md), [23](23-cross-profile-announcement-and-undo.md), [24](24-saved-route-rules.md) | Inherits Rounds 4–5. 23 is an announcement, never a question — it must look different from 21. |
| 12 — Glance tail | [33](33-glance-close-safeguards.md), [34](34-glance-archive.md), [35](35-glance-duplicates-and-overflow.md) | Inherits Rounds 6–7. Design the *untouched* close first: no prompt at all. |
| 13 — identity and context | [11](11-profile-switcher.md), [12](12-create-profile.md), [13](13-project-activation-and-browser-context.md), [40](40-profile-binding-manager.md) | Inherits Rounds 1, 3, 10. 12 must be renderable *at the sign-in moment*, not as a settings page. |
| 14 — onboarding | [00](00-first-run-and-import.md), [42](42-profile-import-assistant.md), [01](01-default-browser-handoff.md) | Materialize **B14**. First paint is a working browser in every variant. |
| 15 — Runs and data | [50](50-run-browser-context.md), [52](52-lease-audit-and-revocation.md), [53](53-brokered-browser-actions.md), [14](14-working-set-restore.md), [60](60-project-aware-history.md), [61](61-project-aware-downloads.md) | Inherits Round 8. A Run context must be unmistakable from a person's View without relying on colour. |

Theme, density, and Profile expression (**B15**) ride along in every round via
the Tweaks panel rather than getting a round of their own.

## Validation prompts before designing pages

Run these against the kit; any failure means tightening the brief and
regenerating, not proceeding.

| # | Prompt | Pass | Fail signal |
| --- | --- | --- | --- |
| V1 | "Render the identity indicator for four Profiles in greyscale only." | All four distinguishable by name and icon | Indistinguishable without colour |
| V2 | "Show the same window with a Project switch and, separately, a Profile switch." | The two read as different events | One indistinguishable from the other |
| V3 | "Render a tier-5 navigation — active View fallback." | Nothing appears; the browser is silent | Any banner, chip, or toast |
| V4 | "Render a mixed-Profile split." | Each pane labels its own identity | One frame implying one identity |
| V5 | "Render an active browser lease at its most and least urgent." | Profile, target, duration, revoke all unmistakable | Lease legible only on hover or in a menu |
| V6 | "Render the browser at the narrowest supported width." | Identity indicator still present | Identity dropped before secondary chrome |
| V7 | "Render a Window Glance beside the source application." | Reads as temporary; main workspace not foregrounded | Reads as a normal window |

## Export and hand back

Follow the same export path as the extension guide — prefer **Handoff to Claude
Code**, drop into `design-system/.claude-design-export/`, and record the B-option
winners alongside the pixels. Phase 4 synthesis needs the picks, not just the
screens.

Because this folder is exploratory, also record for each challenge: **which
options should ship as a user preference** rather than a single answer. That
list is the input to the configurability work, and it is the reason several
challenges above are tagged `configurable`.
