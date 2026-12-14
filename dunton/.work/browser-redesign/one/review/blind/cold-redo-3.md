# Cold-find redo 3 (fable-fresh, rows 20–28)

Shots: `review/shots/cold-redo-3`. Steps count decisions (open a control, pick an option). Tab travel is noted separately.

| # | variant · moment | result | steps | wrong turns | conf | scope answer |
| --- | --- | --- | --- | --- | --- | --- |
| 20 | 24-route-rules/g · saved-rule-correction (Arc) | fail | 2 after the detour | 1 (⌘K) | 3 | right: only links to figma.com; Undo in the toast |
| 21 | 30-window-glance/d · as-tabs (Chrome) | fail | 3 | 1 ("Open as tab") | 2 | right once found: every link from other apps |
| 22 | 30-window-glance/d · why-here (Chrome) | pass | 2 | 0 | 4 | right: all other apps, not only Slack; this Glance stays put |
| 23 | 34-glance-archive/a · kept-for (Chrome) | pass | 2 | 0 | 4 | right: "everywhere", from now on; what is already gone stays gone |
| 24 | 50-run-context/a · run-window-menu (Chrome) | pass | 2 | 0 | 4 | right: all Studio Projects, plus scheduled Runs and outside agents |
| 25 | 52-lease-audit/a · audit-menu (Chrome) | pass | 2 | 0 | 4 | right: Studio only; Personal and Halden not named |
| 26 | 60-history/d · clear (Keyboard) | pass | 2 (+14 Tab) | 0 | 4 | right: Studio only; "Personal and Halden keep their own" |
| 27 | 63-bangs/a · card-foot (65 at 1024) | pass | 2 | 0 | 4 | right: Studio only (said after the change) |
| 28 | 70-lens/g · bright-article (Keyboard) | pass | 2 | 0 | 5 | right: Studio only; Undo in the toast |

## Confusions (exact words on screen)

- 20: ⌘K, then I typed "where links". The top row says "Links from this site: No rule". But the page I am on shows a rule ("Always open figma.com in Studio · Halden onboarding"). ⌘K does not reach this rule. Typing "figma" only offers tabs. On the page, "Change rule" works cleanly.
- 21: "Open as tab" is the obvious button. It opens this one link only, and it moved me to Personal's window ("Personal’s window came forward"). It never offers "always". The real setting sits behind the chip "Personal · General ▾". That chip looks like a space picker, not "how links open". "More ways to open" is one-off too.
- 22: Space names flip order. The chip says "Personal · General". The menu says "General · Personal" and "General · Studio". There is no Slack-only choice, so "Slack links" becomes "all apps". The menu does say this plainly.
- 23: Does "Kept for 30 days, everywhere" mean every Profile, or just every space? The person's page from last week is not brought back, and nothing on screen says so.
- 24: The Run is about "Summarize Tokio issue #6431" (Async runtime). But the menu offers "Turn off Runs for Halden onboarding redesign". Which Project started this Run? "Stop Run" is the most visible button, but it ends this Run only.
- 24/25: After turning Runs off, it reads "This is turned off. It is turned on in Settings." That sounds like it is still on. "Agent Runs: On · From Studio": does "From Studio" mean the setting comes from Studio?
- 26: Focus starts on the page, not in the open "Clear history" panel. It takes 14 Tabs through the browser bar to reach "Keep history for". The control sits next to "Cancel" and "Clear history". Would Cancel undo the 30 days? The toast "Studio keeps history for 30 days" says it saved at once.
- 27: "!wiki", "built in" and "Pin !wiki" are not explained. The menu title is "Google", not "Search engine". "Only in Studio" shows only after the change, and there is no "everywhere" choice.
- 28: None.
