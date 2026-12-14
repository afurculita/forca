## UX review 2 — Fable (visual and interaction craft)

Looked at: the 11 montages in `review/ux2/shots/`, plus 14 dark-mode shots at 1440×900 and 12 phone shots at 390×844 driven with headless Playwright. Scratch files: `/private/tmp/claude-501/-Users-afurculita-Developer-workspace/669f078a-2f9a-4369-9078-9bef71cddd77/scratchpad/ux2-craft/` (`m-dark-a.png`, `m-dark-b.png`, `m-phone-a.png`, `m-phone-b.png`, `m-zoom.png`, `shoot.mjs`).

### Verdict
The browser is one calm, editorial product: cream ground, one magenta accent, Bricolage headings, serif pages, quiet menus. The watercolour harbour and the browser are two products joined at the hip: the onboarding uses a dark ink pill for its primary button, the browser uses magenta, and the sheet grammar differs. Dark mode is 90% there; two surfaces (the Run bar and the "This page" row) still carry light-mode colours. The phone width holds for menus and sheets but fails the onboarding and crowds the Project page.

### Improvements (ranked)

1. **Two primary-button styles, one product** (onboarding steps 1–3 vs every browser sheet; all layouts). Onboarding: dark ink pills ("Begin →", "Continue", "Not now", "Open Dunton"). Browser: magenta pills ("Make Project", "Start", "Create space"). The eye learns "dark = go" in the harbour and must relearn "magenta = go" ten seconds later. Fix: keep the paper sheets, make their primary the same magenta `--primary` pill at the same 36px height and 8px radius. **S**

2. **Onboarding step 3 fills "Not now" as if it were the recommended action** (3 of 3 · Answers). Before a choice, the only filled button says "Not now". A filled button should be the yes. Fix: render "Not now" as the quiet text button beside "Back" until a radio is chosen; the filled button appears as "Continue" once one is chosen. **S**

3. **Phone: the step-3 sheet is taller than the screen and its buttons are unreachable** (onboarding, 390×844). The sheet measures 889px in an 844px viewport; it is bounded by the window element, not the screen, so "Back / Not now" sit below the fold with no scroll (Playwright could not click them either). The figure caption "Fig. 4 — 18:10…" moves inside the sheet and spends three lines. Fix: `.ob-sheet{max-height:calc(100dvh - 24px);overflow:auto}`, drop the caption under 720px, put "Back" and the primary on one row. **S**

4. **Dark mode: the Run bar and its Appearance preview stay light lavender** (Run bar, step 62; Settings › Appearance › Run colour). On a dark window a pale lavender slab sits between dark chrome and the page; it reads as part of the site, not Dunton. Fix: the bar and the preview use `--status-ground/--status-ink` (`#2B2448/#C5B5FF` in dark), same as the lavender window edge. **S**

5. **Dark mode: the "This page" row draws on a white band** (address bar, step 55). Clicking into the address shows a dark pill ("This page · Reading view · Keep · Split") inside a white rectangle. Fix: the suggestions container takes `--pop`, the row takes `--raised`. **S**

6. **Project page: three nested frames before the first fact** (Project page, step 19, all layouts). Card "Knowledge" › pink box "Instructions" › dotted box "Proposed… [Adopt] [Dismiss]". The eye lands on the Adopt button, not on the Project name or the kept pages. Fix: Instructions as a plain list with a small "Edit"; each proposal one quiet line: "Proposed: 'Give sizes in metric first.' · Adopt · Dismiss" in link weight; no pink wash, no dotted border. Keep pink for the one thing that is new today. **M**

7. **Project page right column: five parts in two row styles** (same page). "Skills / Connections / Runs" are 56px cards with icon, count and chevron; "Files / Questions you asked" are 36px plain rows. They are the same kind of thing. Fix: one row style for all five (icon · name · one-line count · chevron), 44px each, in one card. **S**

8. **Settings repeats its subtitle on every page** (Settings › General, Answers, Agent Runs, Pages, Shape). "What Dunton brings to the Personal Profile. Other Profiles keep their own." appears under each H1. Say it once, under "PERSONAL PROFILE" in the left nav, and give each page a one-line subtitle that is its own ("New tabs, Library, bangs, attention"). **S**

9. **Two magenta outlines compete in one bar** (every page inside a Project). The space pill "Lighthouse lenses · Personal" and the "Reading view" chip are both magenta-outlined at rest. The address bar's one accent should be the place you are in. Fix: Reading view chip at rest = grey outline, book icon, grey text; magenta fill only while Reading view is on. Same for the New tab search field: magenta ring only on focus, not at rest. **S**

10. **Toasts land in three places** ("This space is now the Project…" bottom-right; "Kept in Lighthouse lenses" bottom-centre; "Welcome to Dunton…" bottom-left). Fix: always bottom-centre, 12px above the window edge; actions in the toast as two links with different weight: "Undo" bold, "Open Library" regular. **S**

11. **Reader bar carries six same-weight controls** (Reading view, step 3). "Reading view · Article ▾ · Always use it on this site · Not on this site · Aa · Back to the page · Esc". The two site rules are set once and never again. Fix: bar = "Reading view · Article ▾ · Aa · Back to the page (Esc)"; move "Always on this site / Not on this site" into the Aa menu under a "This site" label. **S**

12. **Phone: Project rows and the New tab grid break** (390). Kept rows wrap "kept 2 days ago" onto two lines beside a two-line title; the four site icons wrap 3+1 with "Maps" orphaned. Fix: under 720px the date sits under the title in `--muted` 12px; icons in a 4-column grid at 48px. Menus with two-line sub-lines ("Set up this space… Kits: Browse · Research · Build · Banking · yours") wrap to three lines; cut menu sub-lines to one line everywhere ("Pick a kit"). **S**

Smaller, if time: "Clients" under PROFILES looks like a disabled item (it is a group label) — set it in the same small caps as "SPACES"; the Save-as-a-Skill note box uses the same yellow as the "Draft" tag (yellow means two things).

### Words
- "Make this a Project…" / "Make this space a Project" / "Make Project" → one form: menu "Make this a Project…", sheet title "Make this space a Project", button "Make it a Project".
- "Not on this site" → "Not for this site".
- Toast "Kept in Lighthouse lenses. Undo Library" → "Kept in Lighthouse lenses · Undo · Open Library".
- Settings subtitle → say once (see 8).
- "Set up this space… — Kits: Browse · Research · Build · Banking · yours" → "Set up this space… — Pick a kit".

### Keep
- The cream + one magenta + lavender-for-Runs palette; it survives dark mode almost untouched.
- The Run bar: one line, title · step · access chip · two buttons; the lavender window edge under Full access.
- "Back after 3 days" on the New tab: best hierarchy in the prototype.
- Sheets: Cancel left, primary right, one sentence of consequence under the title ("Nothing is deleted…").
- The onboarding's torn-paper sheets on the painting, and the mono "2 of 3 · Bring your things" eyebrow.

Cost note: the guide-step numbering in the shots differs from the live file, and the onboarding's buttons are not all `data-ob="next"`, which cost two reshoot rounds → the brief should ship a `window.Place.open(stepId)` helper or a `?step=` URL hook so reviewers can jump to a state without clicking through the onboarding.
