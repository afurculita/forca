# Dunton — Cross-Cutting Design Challenges

Open design decisions with explicit options and trade-offs. **No defaults
are picked here** — UI/UX challenges (`ui-ux: yes`) are materialized as
per-option prototype variations in the affected pages' Claude Design
prompts, so the founder decides by comparing prototypes. Anything labeled
*(working assumption)* is exactly that.

Navigation-model exploration (sidebar-primary vs alternatives) lives in
`README.md` § Primary navigation — architecture §3.1 binds the three-layout
adaptive chrome, so it is not an open challenge; the challenges below are
the genuine forks inside that chrome.

---

## C1 — Within-HUD flow model

`ui-ux: yes` · `affects-pages: 10, 30, 31, 32, 33, 34, 40`

How does one 360px column host arm → run → review → confirm?

- **A. Scrolling thread.** Actions append downward; history visible by
  scrolling up. + Familiar (Zeigarnik-friendly, past states persist);
  − risks chat-tab resemblance the product explicitly rejects (spec §1),
  and long drafts push the verbs away.
- **B. Staged swap.** The body swaps wholesale per phase; back affordance
  returns. + Maximum space per phase, no scroll archaeology (Hick);
  − state can feel teleport-y; where did my tray go mid-run?
- **C. Fixed zones.** Persistent regions (context / tray / action area)
  change state in place. + Spatial stability (Jakob, muscle memory);
  − draft review cramped inside a fixed zone; zones idle when unused.

## C2 — Draft-review information architecture

`ui-ux: yes` · `affects-pages: 31, 33, 34, 60, 61`

What leads the cited draft: the synthesis, the evidence, or the write?

- **A. Answer-first.** Synthesis, then claims, then proposed write.
  + Matches "what did we learn?" (serial position); − invites trusting
  the answer without scanning evidence.
- **B. Claims-first.** Evidence table leads; answer renders as a
  synthesis footer. + Forces evidence contact — on-brand for a
  trust-first tool; − slower to the point on routine sweeps.
- **C. Write-preview-first.** "This is what would land in Notion";
  expand for evidence. + Centers the write policy, shortest path to
  confirm (Doherty); − buries open questions and contradictions.

## C3 — Picker interaction mechanics

`ui-ux: yes` · `affects-pages: 11`

- **A. Anchored popovers** per chrome segment. + Native macOS feel
  (Jakob), context stays visible; − three separate mini-UIs.
- **B. Full-panel takeover** per picker. + Room for filter/create flows;
  − heavyweight for a 3-item project list.
- **C. Single command palette** fuzzy-matching projects, Briefs, engines
  in one field. + Fastest for keyboard users, one mechanism; − hides
  structure; suggestion chip has no anchor.

## C4 — Source-tray representation

`ui-ux: yes` · `affects-pages: 20, 21, 34, 63`

- **A. Vertical list rows.** + Scannable titles, natural remove/inspect
  targets (Fitts); − 12 rows eat the sidebar.
- **B. Favicon chip grid.** + Dense, whole tray visible at once; − titles
  hidden, sensitive flags harder to isolate (Von Restorff strained).
- **C. Grouped-by-origin accordion.** + Mirrors source-health thinking
  (manufacturer vs forum), scales past 15 tabs; − one more interaction
  before removal.

## C5 — Compact ready-state grammar

`ui-ux: yes` · `affects-pages: 10, 11`

The `12 sources · House · Kitchen Flooring · Codex` line.

- **A. One-line dot-string.** + Minimal, the spec's own phrasing;
  − four tap targets in one line strain Fitts at 360px.
- **B. Segmented chips.** + Each segment a clear target/anchor for its
  picker; − chip-soup risk, visual noise in chrome.
- **C. Two-row context block.** + Room for badge prominence (identity
  surfaces deserve weight) and full Brief names; − taller chrome, less
  page for the drawer.

## C6 — Confirmation ergonomics

`ui-ux: yes` · `affects-pages: 01, 32, 64, 70`

How diff + specific-confirmation physically appears.

- **A. Inline stacked card.** + Flow continuity, no context loss;
  − weakens the "stop and look" moment for material changes.
- **B. Modal takeover with focus trap.** + Unmistakable specific
  confirmation (write-policy weight made physical); − modal fatigue on a
  daily tool breeds reflex-clicking — the exact failure the policy
  guards against.
- **C. Side-by-side before/after panes.** + Best diff comprehension;
  − needs width the sidebar lacks (drawer/floating only).

## C7 — Onboarding depth

`ui-ux: yes` · `affects-pages: 00, 01`

- **A. Full guided checklist.** + Never lost during a 4-dependency
  terminal setup (Goal-Gradient); − ceremony for a technical founder.
- **B. Progressive blocking.** Minimal UI; explain each dependency only
  when first needed. + Fastest to first value; − first sweep hits three
  sequential blocks — worst possible first impression of reliability.
- **C. Terminal-first.** One composite command, HUD shows a single
  status line. + Most respectful of the persona; − opaque when a middle
  step fails.

## C8 — T3 ambient-signal placement

`ui-ux: yes` · `affects-pages: 10, 62, 65, 66`

Resume banner + related-Brief banner + revisit chips may coincide on one
HUD open.

- **A. Stacked cards.** + Each signal fully legible with actions;
  − three cards push the primary verb below the fold — signals start
  taxing the tool's core act.
- **B. Single digest strip.** One line ("resume · 1 revisit · related
  findings ▾") expanding on tap. + Chrome stays calm (Miller);
  − two interactions to any signal's action.
- **C. Badge-count popover.** Signals live behind a chrome glyph with a
  count. + Zero intrusion; − easy to never open; resurfacing loses its
  moment (the feature's entire value is the moment).

## C9 — Approval-mode visibility

`ui-ux: yes` · `affects-pages: 32, 50, 51, 67`

- **A. Always-visible tag** on every action/receipt state. + Maximum
  policy honesty (P1); − chrome noise for confirm-everything users who
  never change modes.
- **B. On-deviation only.** Tag appears only when a site override or
  non-default mode acted. + Signal equals information; − silent-default
  periods erode the mental model of what "normal" is.
- **C. Receipt-line only.** Mode recorded in receipts + history, absent
  from live states. + Cleanest chrome; − user learns which mode acted
  only after it acted — weakest for Auto trust-building.

---

## Non-UI challenges (logged, not prototyped)

- **C10 — Source-index cache scope** (`ui-ux: no`): how much of the
  Notion source index is cached locally for F-23 URL matching, and its
  staleness policy. Owner: architecture; affects S-47 accuracy copy only.
- **C11 — Export filename collisions** (`ui-ux: no`): slug strategy for
  one-file-per-Brief across projects with duplicate Brief names. Affects
  S-51 copy only.
