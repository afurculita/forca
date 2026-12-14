# Blind consistency review (Fable) — Sidebar layout, 1440 and 1024

Sampled 43 of the 46 picks in `final/picks.txt`, quiet and task state, Sidebar frame, 1440 and 1024 (not sampled: 32, 35, 41). Judged only the screenshots.

## 1. Verdict

**Almost.** The page frame, the sidebar popovers, the right-side panels and the glance windows each read as one family. What breaks the illusion is a handful of controls that pick a different style per view: checkbox colour, tab style, secondary-button style, and where a list page puts its filter.

## 2. Inconsistencies, by surface type

### Internal pages (Settings, History, Downloads, Knowledge, Record, Working Set, Send, Files, Run)

- **Filter placement.** 60-history.a, 61-downloads.d, 18-domains.a put the filter dropdown ("All spaces", "Design team") right next to the title. 17e-health.a puts "Show: everything" at the far right edge; 17d-run-review.d puts "Runs" at the far right. Right: next to the title (majority, and reads with the title).
- **Page-level secondary actions: outlined pill vs plain bold text.** 24-route-rules.g ("Add a rule", "Test a link"), 19-provider-binding.a ("Check ChatGPT for changes", "Unlink"), 03-home.d ("Go there") use outlined pills. 26-vault.a ("Show in Finder", "Open in VS Code", "New note") and 18-domains.a ("Select items", "Open the Project folder", "Share with Design team") use plain bold text in the same position. Right: outlined pill; plain text should stay for inline row actions ("Open", "Details" in 17e) only.
- **Mixed pair in one row.** 52-lease-audit.a: "Turn off Runs" outlined, "Runs in Settings" plain, side by side. Same in 17-workbench.e footer: "Continue in a Thread" outlined, "Set up a Run" plain. Right: both outlined (as 24-route-rules.g does).
- **Checkbox colour.** 14-restore.d (Working Set) and 42-profile-import.a draw checked boxes black. 43-isolation.d draws them red. Toggles everywhere (08-shape.d, 05-extensions.a) are magenta. Right: one colour; black is the majority, magenta would match the toggles. Red reads as "danger", which the checkboxes in 43 are not.
- **Dismiss label.** 25-export-sync.a (Send), 16-knowledge.d, 19-provider-binding.a, 43-isolation.d say "Cancel". 17d-run-review.d (a form of the same shape as Send) says "Not now". Right: "Cancel" for forms; keep "Not now" for offers (01, 26).
- **Link styling.** 00-first-run.a underlines its link ("Bring over bookmarks and history…"). 03-home.d uses bold plain text ("Open Knowledge") and regular plain text ("Review") on the same page; 05-extensions.a uses bold plain ("Why"). Right: one inline-link style; 03-home.d should not use two weights for two links.

### Popovers (sidebar-anchored)

- **Button layout.** 04-browsing.d, 51-lease-grant.d, 62-library.d, 20-routeplan.d put secondary + primary in one right-aligned row. 61-downloads.d stacks "Show all downloads" above "Cancel", each on its own line. Right: one row (04-browsing.d).

### Palettes and pickers (floating, centred over the page)

- **Selected state.** 10-switcher.e, 07-command.d, 63-bangs.a, 12-create-profile.g, 13-activation.a, 40-space-binding.a all use a pink filled row. 11-spaces.b mixes both in one popover: "Studio" pink filled on the left, "KYC flow" magenta outlined box on the right. Right: pink fill for rows; keep the magenta outline for cards (00-first-run.a) only.
- 19-provider-binding.a chooses between two pills with outline + light fill; nowhere else does a choice look like this. Right: the 17d-run-review.d option list (pink filled row with a check).

### Panels (right side) and tabs

- **Tab selected style.** 06-threads.d / 16-knowledge.d panel header underlines the active tab ("Threads" | "Knowledge"). 17-workbench.e uses a pink pill for the active tab ("Needs you" | "Changed" | "Threads"). Right: pink pill; it matches the selected-row idiom used everywhere else.

### Notices and toasts

- **Bar actions.** 01-default-browser.g bar: magenta "Make it" + plain "Not now". 31-inline-glance.d / 33-glance-close.d bar: plain "Close anyway" + magenta "Keep open". 14-restore.d bar: three plain text actions, two of them dropdowns, no button. 50/52/53 Run bars: lavender tint, outlined "End access" / "Don't send". Right: one cream bar with a right-aligned row; the restore bar should get the same row treatment as 01.
- 23-route-announce.d is the only dark surface in the product (near-black toast with white text, bottom centre). Every other message surface is cream. Either make it cream like the bars, or make it the one documented toast style and keep it to confirmations only.

### Dialogs

- 21-route-conflict.d is the only true modal (dimmed page area, sidebar left bright). It has no close "×" and ends with a lone plain "Don't open" bottom-right. Fine on its own, but it is the only place where the escape is bottom-right text with no primary; every other decision surface has a primary. Consistent enough; noting it because it is the only one of its kind.

## 3. Five most visible polish problems

1. 17-workbench.e footer: "Continue in a Thread" (outlined) next to "Set up a Run" (plain). It looks like one of the two lost its border.
2. 17e-health.a "Show: everything" floats at the far right while the title sits left; every other list page keeps the filter beside the title.
3. 61-downloads.d popover stacks its two actions vertically; the only popover that does.
4. Checkbox ticks: black in Working Set and Bring over, red in Clear from Studio, while every toggle is magenta. Three accent colours for "on".
5. Threads/Knowledge tabs underlined, Workbench tabs pink pills — the two side-by-side "panel with tabs" surfaces disagree.

## 4. Three things done very well

1. **Right-side panels share one header.** Bookmarks (62), Threads/Knowledge (06, 16), What this Run did (53), Reader mode (70): title left, "…" and "×" right, search field directly below. You can tell a panel from a page at a glance.
2. **Sidebar popovers are one card.** Permission (04), lease (51), bookmark (62), route (20), downloads (61): bold one-line question, muted context line, actions bottom-right, anchored under the address bar. The product asks the same way every time.
3. **The page frame holds at both widths.** Icon + title, one muted subtitle line, a single left-aligned column, magenta primary with text secondary to its left (17d, 25, 26, 42, 43). At 1024 nothing reflows badly; the type scale stays the same and columns simply narrow. The glance windows (22, 30, 31, 33) are equally uniform: same header strip, same "Open as tab" + chevron + "×".
