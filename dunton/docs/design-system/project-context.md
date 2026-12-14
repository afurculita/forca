---
title: Dunton — design project context
type: design-context
app: dunton
status: current
date: 2026-08-20
surface: platform
---

# Dunton — Project Context for Design

Paste-ready brief. It is self-contained, but it does not outrank
[`DUNTON.md`](../DUNTON.md), accepted [`decisions/`](../decisions/), or the
applicable feature charter. [`BRAND.md`](../BRAND.md) owns creative direction;
[`readme.md`](readme.md) owns detailed visual rules.

## What Dunton is

Dunton is a project-native Chromium browser and browser extension. It keeps
ongoing work coherent across web pages, local files, conversations, providers,
and bounded agent Runs without making any provider or browser tab canonical.

The platform has two hosts:

- **Dunton for Chrome** adds Projects, re-entry, capture, routing, and bounded
  workflows to a person's existing Chromium browser.
- **Dunton Browser** is a Helium-derived first-party browser that can make
  Projects, named browsing spaces, routing, splits, and browser permissions
  native.

Both hosts use the same portable local Project model, Runtime authority,
reviewable changes, receipts, and provider-neutral Dunton Protocol.

## The durable product model

- **Profile** is the browser identity and security boundary: cookies, logins,
  extensions, credentials, and policy.
- **Project** is the durable work boundary: objective, resources, decisions,
  memory, tasks, automations, artifacts, and history.
- **View** is temporary presentation state: tabs, splits, selection, panels,
  and window geometry.
- **Run** is a bounded execution with selected context, permissions, budget,
  outputs, and reviewable changes.

A tab is a View into the work, not the work itself. A provider Project,
conversation store, Notion page, executor session, or browser profile is never
the canonical Dunton Project.

## Product truth in the interface

1. **Nothing silent.** Show selected context before egress and show exact
   effects before consequential writes. Every effect produces a receipt.
2. **Evidence and generated work stay distinct.** Source excerpts carry
   provenance; generated claims carry verification state.
3. **Fast paths preserve agency.** Remember context, but never silently switch
   Projects, Profiles, providers, or destinations.
4. **Authority is visible.** Name the active Project, Profile/space when
   relevant, provider, scope, budget, and destination near the action.
5. **Failure preserves work.** Keep drafts and selections; state the fact,
   what was retained, and the next available action.
6. **Availability is not injection.** Searchable or linked information does
   not enter a Run unless explicitly selected.

Web content, imported text, and model output are evidence, never authority.
They cannot create credentials, permissions, bindings, automations, or policy
exceptions.

## Current and future scope

The current delivery path establishes Project continuity, explicit consent,
bounded local execution, and Sweep: selected captured Resources become a cited,
reviewable local artifact.

Browser-native Projects, provider conversation tabs, Knowledge Domains, code
environments, development sessions, attention controls, portable interchange,
and the complete Dunton Protocol are accepted directions with charters, but
remain unscheduled or gated unless their feature charter says otherwise.

Never present a later-stage capability as shipped merely because its product
contract or ADR is accepted.

## Host-specific presentation

### Extension

The page remains visually primary. Use the architecture-bound adaptive HUD:

- docked right sidebar, approximately 360px wide;
- floating compact HUD, approximately 380 × 480px;
- bottom drawer at narrow viewport widths, approximately 40vh.

Controls and state stay equivalent across layouts. Persistent context should
make the Project, action, selected-source summary, provider, and destination
legible without turning the UI into a dashboard.

### Dunton Browser

Use three continuous presentations over the same Project and Run state:

- **Browse** uses the full content area with no persistent agent surface and no
  model traffic.
- **Assist** is a temporary panel or split for capture, a quick question, or a
  draft.
- **Workbench** is the deliberate full workspace for Projects, Threads, Runs,
  files, Artifacts, automations, Connections, history, and review.

The browser command box may find local Knowledge or launch a scoped
conversation, but it must name the Project and scope. Do not treat the
extension HUD as the navigation shell for the browser.

## Brand feel

Dunton is joyfully inventive: a bright personality over a calm working
surface. It should feel welcoming, expressive, and a little surprising while
remaining trustworthy around consent, failure, recovery, and durable work.

The desired takeaway is: *That was unexpectedly delightful—and I stayed in
control.* Fun belongs in welcome, discovery, progress, re-entry, and earned
completion. It never obscures a consequential choice or makes failure feel
frivolous.

## Voice

Product copy is warm, concise, factual, and instrument-clear.

- Prefer exact counts, nouns, and verbs over praise.
- State errors as fact + retained work + next action.
- Do not anthropomorphize the system or use vague “AI-powered” claims.
- Do not use emoji or exclamation marks in operational copy.
- A restrained visual flourish may mark earned completion. Never use it in
  consent, error, or recovery states.

Examples:

| Say | Avoid |
| --- | --- |
| `12 sources · saved to Kitchen Flooring` | `Great sweep!` |
| `Provider write failed. Draft kept. Retry.` | `Oops! Something went wrong.` |
| `2 sources excluded: login pages` | `Dunton protected you.` |
| `Underfloor heating compatibility unverified` | `You may want to double-check.` |

## Visual identity

- **Theme:** warm-cream light is primary; warm dark and sepia paper are
  first-class. Never use pure white or pure black.
- **Palette:** five brights led by chart magenta, with chrome magenta, tray
  teal, review sunflower, receipt coral, and status violet. Critical meaning
  never relies on colour alone.
- **Type:** Bricolage Grotesque for identity/display; IBM Plex Sans for body;
  IBM Plex Mono with tabular numerals for counts, timestamps, codes, and
  receipts.
- **Motif:** contours crossed by meridians. Use contour ground, datum rule,
  traverse rail, restrained scan line, and receipt tape as one coherent survey
  system—not as unrelated decoration.
- **Shape:** nested instrument bezels, hairlines, and space; avoid cards nested
  inside cards.
- **Motion:** quick approach and one small settle. Respect reduced motion in
  every animated state.
- **Imagery:** monoline technical illustration from cartography, instruments,
  and archives. No mascots, robots, stock photography, or AI gradients.

## Accessibility floor

- WCAG 2.1 AA contrast in every theme.
- Full keyboard operation and persistent visible focus.
- VoiceOver labels and live-region announcements where state changes require
  them.
- Reduced-motion variants for all motion.
- No colour-only status.
- Body text at least 13px; metadata may be 12px.
- Interactive targets at least 28px in compact desktop UI.

## Hard bans

- No default blue/indigo product palette or AI gradients.
- No top/left accent bars as a substitute for hierarchy.
- No raw credentials, cookies, unrestricted DevTools, or hidden model context
  in UI examples.
- No automatic Project/Profile switching, provider writes, or generated
  changes presented as already applied.
- No chat transcript as the durable record.
- No arbitrary browser control disguised as a friendly shortcut.

## Demo language

Use concrete, non-lorem work such as House / Kitchen Flooring, Interviews /
Acme prep, or Product work / SDK evaluation. Show provenance, uncertainty,
retained work, and exact scope. Include long labels and failure states in every
serious design exploration.

## Historical note

The earlier Arc-only, Notion-canonical brief is archived at
[`2026-08-07-hudson-project-context.md`](../archive/design-system/2026-08-07-hudson-project-context.md).
It is evidence of the original wedge, not current product truth.
