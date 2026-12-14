# Blind consistency review (Fable) — Sidebar layout, 1440 and 1024

Sampled 26 picks from `final/picks.txt`, both states where present, in `--frame sidebar` at 1440 and 1024 (52 shots).
Judged only the pixels. No notes, briefs or other reviews read.

## 1. Verdict

**Almost.** The shell, internal pages, rails and palettes read as one product. The small surfaces (popovers, notices, confirm rows) do not yet agree on secondary-button style, button stacking and how a surface closes.

## 2. Inconsistencies, by surface type

### Buttons and confirm rows
- **Secondary button has three looks.** `04-browsing.d` permission: "Don't allow" is a grey outlined button. `33-glance-close.d`: "Close anyway" is a magenta outlined button. `17d-run-review.d`, `16-knowledge.d`, `21-route-conflict.d`, `51-lease-grant.d`, `26-vault.a`, `62-library.d`: "Not now" / "Cancel" / "Don't open" / "Don't allow" / "Remove" are plain text. Right: plain text (the majority, and the quietest).
- **Stacked vs side-by-side.** `04-browsing.d` and `51-lease-grant.d` put the secondary on its own line above the primary (looks like a wrap, not a choice). `17d`, `16`, `26`, `62` put secondary left of primary on one line. Right: one line, secondary left, primary right.
- **Primary order in banners.** `01-default-browser.g` banner: primary first ("Make it", then "Not now"). Everywhere else primary is last. Right: primary last, matching the rest.
- **Banner with no primary.** `14-restore.d` launch banner: three text controls ("2 tabs need you", "Next time", "Undo"), no filled button; `01-default-browser.g` banner has a filled primary. Both are top notices in the same slot. Right: `14-restore` (a notice should not shout); drop the filled button in `01` or make `14` match. Pick one.
- **Outlined button pairs with no primary.** `24-route-rules.g` ("Add a rule", "Test a link") vs `14-restore.d` ws ("Open 4 tabs" filled) vs `03-home.d` ("Go there" outlined, "Resume" filled). Fine as hierarchy, but `03-home` also uses bold text for "Open Knowledge" and plain text for "Review" — four affordances for "go somewhere" on one page. Right: outlined for in-page actions, text for links; `03-home` should pick two.

### Close and dismiss
- **Rails** (`06-threads.d`, `16-knowledge.d`, `62-library.d` placement): "···" + "×" top-right, icon only. **Glance windows** (`22`, `30`, `33`): "× Close" with a label, top-left. **Workbench drawer** (`17-workbench.e`): a "⌄" chevron top-right, no ×. **Reader mode** (`70-lens.g`): only "···", no way out visible. **Dialogs and popovers** (`12`, `21`, `04`, `51`): no close control at all. Right: rails and drawers share one icon-only "×" top-right; glance keeps its labelled "× Close" (it is a window); reader mode needs an exit in the strip.

### Dropdowns and filters in page headers
- `60-history.a` and `61-downloads.d`: bordered chip ("all spaces ⌄"). `17d-run-review.d` ("Runs ⌄"), `17e-health.a` ("Show: everything ⌄"), `14-restore.d` ws ("This window ⌄"), `61-downloads` body ("Downloads ⌄"): plain text with chevron. Right: plain text; the chip next to a 22 px title looks like a tag.
- Capitalisation: `60-history.a` "all spaces" vs `61-downloads.d` "All spaces". Right: "All spaces".
- `60-history.a` has a stray "···" between the chip and the search field; `61-downloads.d` does not. Right: downloads.

### Selection and control colours
- Toggles are magenta (`05-extensions.a`, `12-create-profile.g`); radio rows are pink wash + check (`17d`, `51`); checkboxes are black filled (`14-restore.d` ws) or grey outline (`21-route-conflict.d`); the download progress bar is black (`61-downloads.d` progress). Right: magenta for all "on" states; black is a second accent that appears only here.
- `11-spaces.b` sheet: the "···" overflow sits in a magenta outlined circle. Every other "···" is plain grey (`05`, `60`, `26`, `70`). Right: plain grey; the ring reads as a stuck focus state.

### Palettes and popovers
- `10-switcher.e`: large input "Go to a Project…" as the header. `07-command.d` find: small grey caption "Find · only in Onboarding redesign", no input, the query lives in the address bar. Same shape, same place, different header height and weight. Right: both are fine alone; they should share one header size — the switcher's input size is the better anchor.
- `07-command.d` lists result types with icons; `10-switcher.e` lists rows without a leading icon but with a trailing colour square and shortcut chip. Right: pick one row anatomy for list palettes.
- Tip popovers: `22-external-link.d` cue has "Hide this tip" + "Change"; `30-window-glance.d` route tip has only "Change". Right: `22` — a tip should always be dismissable.
- Popover anchor: `04` and `51` and `62` save hang off the sidebar item; `12` and `21` float centred; `61` progress hangs under the address bar. Acceptable, but `12-create-profile.g` (a sign-in question) and `21-route-conflict.d` (a link question) are both "pick one of three" and one floats with a dim backdrop while the other floats without. Right: same dim rule for both.

### Internal pages
- Title row is consistent (icon · 22 px title · grey one-liner) across `00`, `05`, `14`, `17d`, `17e`, `24`, `26`, `60`, `61`. Good. Only `03-home.d` breaks rhythm with three section weights and a large preview card between two rows of text; it reads busier than its siblings.
- `26-vault.a` puts its toolbar ("Show in Finder · Open in VS Code · New note · ···") as text, while `24-route-rules.g` uses outlined buttons for equal actions. Right: outlined (matches `03-home`, `24`).

### Type
- Reader mode (`70-lens.g`) uses a different, heavier sans at ~18 px, with its own heading face; the rest of the product is one sans. Deliberate for reading, but the strip above it uses the product font so the page looks like two products stacked. Right: keep the reading face for the body, set the strip and headings in the product font.

## 3. Five most visible polish problems
1. `51-lease-grant.d` at 1024: the popover is clipped by the window bottom; "Allow 30 minutes" is cut in half.
2. `62-library.d` save at 1024: the Name input is narrower than its own value ("HAL-212 Step-") and the title wraps to two lines; the popover is too narrow for its sidebar anchor.
3. `04-browsing.d` / `51-lease-grant.d`: the secondary button wraps above the primary and right-aligns, which reads as a layout bug at both widths.
4. `11-spaces.b`: the magenta ring around "···" looks like a focus ring that never cleared.
5. `70-lens.g`: no visible exit from Reader mode; only "···" in the strip.

## 4. Three things done very well
- The internal-page header (icon, title, grey one-line summary, actions top-right) is identical across nine different pages; History, Downloads, Record, Files and Run review feel like one family.
- The magenta accent is used sparingly and always means "the one action that changes something" (Start run, Keep page, Compare both, Done); the eye finds it instantly on every surface.
- The sidebar holds up at 1024 without losing a single affordance: active tab wash, close ×, the thread bubble glyph and the Library footer stay put while the content narrows.
