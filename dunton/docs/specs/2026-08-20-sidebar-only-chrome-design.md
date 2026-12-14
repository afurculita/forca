---
surface: browser
status: founder-approved brainstorm record
date: 2026-08-20
resolves: B1, B2, B3, B16
---

# Sidebar-only chrome and the unbundled URL bar

Design record of the 2026-08-20 founder brainstorm (five rounds, every
decision below founder-approved). This document carries the system-level
rationale; the sitemap pages carry per-surface contracts. Where this document
and a page brief disagree, fix the page — this is the newer intent.

> **Amended 2026-10-27 (founder) — this amendment wins over the record below.**
> The shell is no longer one frame. The person picks one of four during
> onboarding (Sidebar only, Vertical tabs, Tab strip, One row) and can override
> it per Profile and per space; the Tab strip is used until they answer. New
> View is also the person's choice (see the amendment in the palette section).
> This record now describes the **Sidebar-only** frame. Contract:
> [02](../sitemap/browser/02-browser-chrome-anatomy.md).

## Decision summary

Dunton Browser ships **one navigation shell: the vertical sidebar**
(challenge B1 → option A, other shells retired). There is no horizontal tab
strip, no resting toolbar, and no bookmarks bar in any configuration. The top
of the viewport belongs to the page; on macOS the window is frameless with
traffic lights inline in the sidebar masthead, so content starts at y=0.

The URL bar is not relocated — it is **unbundled**. Its five jobs get five
explicit homes:

| Job | New home |
| --- | --- |
| Origin / security display | Provenance surfaces (Spine, Hairline, frame chip) |
| Navigation input | Summoned palette (`⌘L` / `⌘T` / type-to-navigate) |
| Command entry | The same palette, explicitly moded (resolves B3) |
| Anchor for transient bubbles | The Seam |
| Progress feedback | Tab-row spinner + hairline progress border |

## The Provenance Invariant (resolves B2)

> At least one always-visible surface carries **Profile + Space + Origin**
> together. Placement is configurable; existence is not. Whichever surface is
> the last one standing inherits the whole provenance stack.

Origin joins the identity stack as its third link: Profile (who you are) →
Space (where you're working) → Origin (who you're talking to). The B2
constraint stands unchanged: name **and** icon, never colour alone; the
provenance surface is the last element dropped at narrow widths.

## The Density Ladder

Chrome density is a ladder of rungs sharing **one provenance component with
one state machine**, mounted in different containers. There is deliberately no
rung where a fat toolbar returns — the Hairline is the ceiling.

| Rung | Chrome at rest | Provenance container |
| --- | --- | --- |
| 0 — Ghost | Sidebar hidden | Frame chip in the OS window-frame slot |
| 1 — Spine | Sidebar only; content at y=0 | Sidebar masthead stack (default) |
| 2 — Hairline | Sidebar + ~24px top strip | Strip: breadcrumb left, route state right |

- **Config scope:** density defaults **per named browsing space**, overridable
  **per window** (chrome state is View state). Density becomes a quiet signal
  of which kind of space you are in.
- **Hairline content:** breadcrumb URL (`🔒 origin ▸ path ▸ segment`), segments
  clickable to navigate up; clicking elsewhere summons the palette. The strip
  is a display that launches the editor, never an inline text field. Its bottom
  border doubles as the progress bar.
- **Auto-hide rule:** the Hairline may hide on scroll-down only while the
  sidebar is visible — the last surface standing never hides.
- **Ghost rung / frame chip:** traffic lights · space-colour dot · Profile
  glyph in the macOS title-bar row; hover shows the full provenance popover;
  click restores the sidebar. Windows/Linux mount the chip in the custom
  title-bar strip Chromium draws there — defined once as "the OS-appropriate
  window-frame slot". In fullscreen the chip becomes a floating corner ghost
  that fades in on mouse movement.
- **Narrow windows:** below a width threshold the sidebar auto-collapses to
  the rail; hover / `⌘S` expands it as an **overlay over content** rather than
  re-docking (reuses Ghost machinery — a behavior, not a new mode).

## The Route Plate

The provenance surface is a state machine, not a static label: quiet origin →
route-pending → resolver announcement + undo (cross-Profile hops per
ADR-0012) → active lease with expiry and revocation. "Address bar" is
replaced by a **route lifecycle surface**; the same states render in every
container.

**Loud-on-risk:** normal HTTPS is a small chip; HTTP, invalid certs, and
lookalike domains swell the surface into a banner across the viewport top
until acknowledged. Vertical pixels are spent only when the user is in
danger — this is the standing answer to the anti-phishing objection against
URL-hiding browsers.

**Split views:** the Spine/Hairline tracks the focused pane; the moment a
window splits, **each pane gains a persistent corner origin tag**. Split view
is when which-site-am-I-typing-into confusion peaks, so per-pane origin is the
safety promise under its hardest test, not decoration.

## Input: the summoned palette (resolves B3)

There is **no resting text field anywhere**. One centered overlay (~700px)
serves navigation and the knowledge-aware command box:

- `⌘L` — palette with current URL loaded (segmented-pill editing: URL renders
  as origin/path/query tokens; option-click edits one token, deleting a token
  strips it).
- `⌘T` — palette empty: a new tab is an **intention, not a page**.
- `⌘K` — knowledge mode (Find / Change / Ask), naming mode, Project, and
  scope per the 07 contract. Ordinary URL/search stays an ordinary route.
- **Type-to-navigate (permanent):** with no text field focused, typing opens
  the palette pre-filled. The lost user's instinct is the recovery path.
- **Slash verbs:** `/capture`, `/thread`, `/space`, `/glance`, `/library`,
  `/project new`, `/home` — navigation, knowledge, and Dunton verbs in one
  explicitly-moded grammar.
- `⌘⇧C` copies a clean URL; copy variants: clean / markdown link / citation.

**No New Tab Page.** `⌘T` floats the palette over current content; a tab
materializes only on commit. Project Home becomes a deliberate destination
(masthead click, `/home`), auto-shown only when a window has no tabs to fill
the viewport.

> **Amended 2026-10-27 (founder):** the palette is now one of two New View
> behaviours the person chooses at first run. The other opens a new tab showing
> Project Home, and it is the behaviour until they choose. See
> [03](../sitemap/browser/03-new-tab-project-home.md).

## Sidebar anatomy: four zones and the tide line

```
┌──────────────────────┐
│ PROVENANCE SPINE     │ 1. Profile ▸ Space ▸ Origin (fixed)
├──────────────────────┤
│ KEPT                 │ 2. durable: working set, captured resources,
│                      │    Threads, Project entry
├ ─ ─ tide line ─ ─ ─ ─┤
│ NOW                  │ 3. ephemeral session tabs, "Earlier today"
├──────────────────────┤
│ UTILITY FOOTER       │ 4. downloads, Library, extensions tray,
└──────────────────────┘    history, settings, mini-player
```

- **The tide line is a gesture:** dragging a tab up across it captures into
  the working set; dragging down demotes. Working-set restore becomes spatial
  and visible.
- **Kept vs Now is the object model made visible:** everything above the line
  is Project state (survives everything); everything below is View state
  (free to compost). Anything in Kept is an object whose tabs are disposable
  views of it.
- **Spartan General space:** outside a Project, the Kept zone and tide line do
  not exist — the column is Now + footer, and the absence is the message.
  Multi-selecting tabs and dragging them onto the masthead (or `/project new`)
  births a Project whose Kept zone materializes in place. No ambient
  inference — any clustering suggestion is explicitly invoked via the palette.

## Tab lifecycle: capture-aware composting

Now tabs sink with time: active → "Earlier today" → project-aware history.
Closing is archiving with Project context — nothing is ever lost forever, so
the close button loses its anxiety. Decay is **capture-aware**: a tab already
captured as a Project resource composts fast (it is safe elsewhere); a
revisited-but-uncaptured tab gets a quiet "keep this?" affordance before it
fades. Tab hygiene and knowledge capture are one mechanism.

## Thread tabs: object/view split (resolves B16)

A Thread is a Project object living in **Kept**; opening it spawns a Now tab
that merely views it. Closing the tab composts the view; the Thread is
untouched — losing a Thread by closing a tab is structurally impossible.

Rendering: thread glyph + the **user's** title; provider as a small
monochrome trailing badge (never brand-dominant); continuation state as the
leading dot (● live run / ◐ awaiting / ○ idle). A live Run's lease renders
through the Route Plate vocabulary.

## Two keep verbs, never conflated (ADR-0025)

Project capture and Profile bookmark are different boundaries:

- Tab rows offer **two distinct actions**: *Keep in Project* (project glyph →
  Kept) and *Bookmark to Library* (Profile glyph → Profile-local Library).
- The Library never appears in the project zones; it lives in the utility
  footer (overlay panel) and the palette (`/library`, results labelled
  Profile-local).
- The palette always names the boundary it writes to.

## The Seam

The vertical edge between sidebar and viewport is the single anchor for all
transient UI that Chromium historically anchored to the toolbar: permission
prompts, extension popups, save-password, zoom, translate, download toasts.
One card anatomy for all of them — **provenance line → body → actions**:

```
┌───────────────────────────────────┐
│ 🔒 arxiv.org · 🟣 Personal ▸ Thesis │
│ wants to send notifications        │
│             [ Allow ]  [ Block ]   │
└───────────────────────────────────┘
```

Permission prompts are provenance-aware — the user grants "for this site in
this identity". A finished-download card can be **dragged into Kept** to
capture the file as a Project resource; otherwise it collects in the footer.
Find-in-page stays a transient overlay at the viewport top-right. Media from
composted/backgrounded tabs docks a **footer mini-player** (title, pause,
jump-to-tab) that names its source space and Profile.

## Keyboard grammar

| Key | Verb |
| --- | --- |
| `⌘L` | palette, current URL loaded |
| `⌘T` | palette, empty |
| `⌘K` | palette, knowledge mode |
| typing | type-to-navigate (palette, pre-filled) |
| `⌘E` | fuzzy finder over Kept + Now + recently composted, space-scoped |
| `⌘1–9` | Kept slots — stable, spatial, per-space |
| `Ctrl+Tab` | MRU cycle within the space |
| `⌘S` | sidebar toggle (Ghost rung) |
| `⌘⇧C` | copy clean URL |

Rule: **every keyboard verb has a pointer twin** (masthead, rail icons,
tab-row affordances). Palette-first never decays into keyboard-only.

## Motion: three verbs only

- **Summon** — palette/overlays scale-fade in (~150ms).
- **Sink** — composting tabs visibly sink below the tide line; this motion is
  the tide line's tutorial.
- **Slide** — sidebar ↔ rail ↔ ghost transitions.

Route announcements unfurl from the provenance chip and settle — never a
modal. Reduced-motion swaps everything for crossfades. Needing a fourth verb
is a design smell.

## First run

- Staged reveal: imported content full-bleed first, then the sidebar slides
  in, then **one** overlay card with three beats — identity spine, `⌘T`, tide
  line. Never a multi-step tour.
- **Ghost-bar echo** (onboarding-only): for the first sessions, a click in the
  top ~40px of the viewport summons the palette with a one-line "`⌘L`
  anytime" hint, then retires after a handful of uses. Nothing is ever drawn
  at rest.

## Engineering notes

- One provenance component, one state machine, three mounting containers —
  states defined once, containers dumb. Configurable placement otherwise
  triples the QA surface (every route/lease/security/degraded state × three
  containers).
- The single biggest implementation cost: Chromium anchors ~20 bubbles to
  `LocationBarView`; every one needs re-anchoring to the Seam. Budget this
  early.
- Degraded-Runtime state renders in the Spine masthead (badge) with detail in
  the footer, per the existing chrome contract.

## Surface boundary

Everything here is **Dunton Browser only**. Dunton for Chrome cannot touch
browser chrome and keeps its HUD/panel model. The surfaces share the
*grammar* — palette verbs, provenance vocabulary, capture semantics — never
the shell. Do not port the tide line into the extension.

## Deliberately unresolved (Claude Design decides)

Exact rail/sidebar widths, hairline height, type ramp, zone visual treatment,
corner-tag styling, seam-card visuals, and all motion curves. Behavior above
is pinned; visuals are the founder's Claude Design pass
([02-browser-chrome-anatomy](../sitemap/browser/02-browser-chrome-anatomy.md)
carries the refreshed prompt). Decay thresholds and the keep-nudge heuristics
are implementation-tuning, not design contracts.
