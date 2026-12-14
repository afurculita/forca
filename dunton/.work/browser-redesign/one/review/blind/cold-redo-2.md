# Cold-find redo 2 (rows 11–19) · fable-fresh

Result: 4 pass, 5 fail. Steps count choices, not arrow or Tab presses.

| # | moment | result | steps | wrong turns | conf | scope answer |
| --- | --- | --- | --- | --- | --- | --- |
| 11 | 07-command/d search.engine/typing (Arc) | fail | 4 | 1 (⌘K) | 4 | Studio only ("Only in Studio"); I expected all my searches |
| 12 | 11-spaces/b frame.profile/profile-actions (Keys) | pass | 2 | 0 | 4 | all 4 spaces in Studio; Personal and Halden unchanged; Undo |
| 13 | 11-spaces/b frame.space/space-menu (Keys) | fail | 2 | 0 | 3 | only Halden onboarding ("Tab strip here"); Undo |
| 14 | 14-restore/d launch/reopened (Arc) | fail | 3 | 1 (⌘K) | 4 | all of Dunton; unclear if only the next launch or every launch |
| 15 | 17-workbench/e ai.project/sensitive (Arc) | fail | 5 | 2 (⌘K, space switcher) | 3 | whole Halden onboarding redesign Project, not only Bank review |
| 16 | 17d-run-review/d ai.acts/before-run-profile (Chrome) | pass | 3 | 0 | 4 | Studio Profile, all its Projects; Undo or switch back on |
| 17 | 17d-run-review/d ai.acts/while-running (Chrome) | pass | 1 | 0 | 4 | this run only; later Runs still allowed; "Start a new run like this" |
| 18 | 22-external-link/d links.external/as-tab (Chrome) | pass | 2 | 0 | 4 | links from every other app, not only Slack; Undo |
| 19 | 23-route-announce/d routes/why-here (Chrome) | fail | 3 | 1 (dead menu item) | 3 | the "why" was on screen; the rule only for halden.atlassian.net |

## Confusions (exact words on screen)

- 07-command/d: ⌘K opens "Find · only in Halden onboarding redesign" and typing "search engine" changes nothing. Focus stays "nothing (the page)". The engine menu shows only "Google" as its header. I learn the scope ("Only in Studio") only after I pick.
- ⌘K does three different things: Project Find in 07-command/d, the address bar in 14-restore/d and 17-workbench/e. An Arc user cannot build a habit.
- 11-spaces/b: "Browser frame: Tab strip · From Everywhere". To keep plain tabs here I must pick the option that is already checked. Nothing says that picking it pins it. "Everywhere" reads like a place, not a level.
- 11-spaces/b: "Plain tabs in Halden" fits both the Profile "Halden (client)" and the space "Halden onboarding".
- 14-restore/d: the button says "Next time", but the menu says "When Dunton opens ·" with nothing after the dot. Neither "Reopen my windows" nor "Start fresh" is checked. The toast "Next time Dunton starts fresh" does not say if this lasts.
- 17-workbench/e: ⌘K "bank" shows only "Bank review space · Studio · switches to its Window". No Project and no AI control. I only learned from the space switcher ("Bank review Halden onboarding redesign") that the bank work is a space in this Project. So "Turn off AI in this Project" also turns AI off in onboarding. The toast "AI is off in this Project" names no spaces.
- 17-workbench/e Project menu: "Browser and Projects · Only in Studio" over "Show less: just a browser"; "AI in this Project · From Profile".
- 17d Settings: "Agent Runs Off · From Studio" reads as inherited, but I just set it here. The same page says "AI in this Project From Profile". Profile and Studio are two names for one source.
- 17d progress: the window is "Project: Async runtime evaluation", but the back button reads "Back to the Project: Halden onboarding redesign". Which Project owns the run?
- 22-external-link/d: the control's visible words are "From Calendar · Studio · General · no rule for calendar.google.com". "Change" is only in its accessible name. Section labels end in a bare dot: "Open as ·", "Links from other apps open in ·".
- 23-route-announce/d: "Change rule" > "Open in another space…" closes the menu and opens nothing. The working path ("Undo", then "Open here instead") is not under "Change rule".
