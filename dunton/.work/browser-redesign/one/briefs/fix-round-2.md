# Fix round 2: the cold-find failures after round 1

Same rules as `briefs/fix-round.md` (§ Rules, § Checks, § Report): picks only, no new features, the design keeps its voice,
§ 4 wording, truth first, never edit core, kit or scripts, no git, never `pkill -f` or `killall`. Core needs go in
`core/REQUESTS.md` as `R-fix2-<n>`.

The evidence is in `review/blind/cold-redo-{1,2,3}.md` (exact words on screen). Read only the lines for your item.

## Fix (one line each; the moment that failed is in brackets)

1. **07/d** (`ports/07-command.d.js`, `views/_shared/opus.command.js`) [search.engine/typing, state `go`]: ⌘K from the
   "typing an address" state opens "Find · only in Halden onboarding redesign" and leaves focus on nothing; typing is
   lost. ⌘K must leave focus in a box where typing works, and "search engine" must reach the Search with row. The engine
   menu should name its scope before the pick ("Only in Studio"), not only after.
2. **24/g** [routes/saved-rule-correction]: ⌘K "where links" shows "Links from this site: No rule" while the page shows
   the figma.com rule. A row must never claim "this site" when the tab has no site; find where the words come from
   (07/d's palette or the core) and fix the owner, or file R-fix2 if it is core.
3. **30/d** [links.external/as-tabs]: "Open as tab" is a one-off and jumps to Personal's window; the lasting setting
   hides behind "Personal · General ▾", which reads as a space picker. Make the lasting control read as the setting
   (its visible words say what it sets), and make the one-off say it is for this link only. Rename and reorder only.
4. **23/d** [routes/why-here]: "Change rule" › "Open in another space…" closes the menu and opens nothing. It must work
   or leave the menu.
5. **14/d** [launch/reopened]: the menu "When Dunton opens ·" shows nothing after the dot and neither choice is checked;
   the toast "Next time Dunton starts fresh" does not say it lasts. Show the current value, check it, and say it lasts.
6. **17d/d**: the window is "Project: Async runtime evaluation" but the back button says "Back to the Project: Halden
   onboarding redesign". One Project owns the Run; say that one.
7. **50/a**: the Tokio Run's menu offers "Turn off Runs for Halden onboarding redesign". Name the Run's own Project.
8. **60/d** [history.keep/clear]: a keyboard user needs 14 Tabs to reach "Keep history for", which sits beside Cancel.
   Move it to where it is reached early and away from Cancel.
9. **22/d**: section labels end in a bare dot ("Open as ·", "Links from other apps open in ·"); "Change" is only in an
   accessible name. Show the value after the dot and the word "Change".
10. **11/b**: "Plain tabs in Halden" fits the Profile "Halden (client)" and the space "Halden onboarding". Use the full
    space name.

## Do not fix (founder questions; write one line each in your report if you see more)

- 17/e: "Keep AI out of the bank work" wants a space-level AI switch; AI scopes are Profile and Project only.
- 11/b: "Everywhere" as a level name, and picking the already-checked option to pin it here.

## Checks

For the variants you touched: `verify.cjs --variants … --no-heft --quick`, `reach.cjs --variants …`, `gone.cjs
--variants …`. Then drive the failed moment once with `review/drive.cjs` and the steps the reviewer took (in its
`cold-redo-*.md` line) and say whether it now passes. Report at most 12 lines.
