# runs-leases · full review · opus

Evidence: `review/shots/full-runs-opus/`. All four strips read once. Ledger written (7 felt, 2 cold).
Felt lines read: for · press first · heaviest · squint blobs · rate · delete.

## Where is the action happening? (the check asked for)

**No. These views hold up only while I stay on the tab the Run bar or panel is on.**
- **Hatch points the wrong way.** In 50/a restricted and 53/a, the selected tab Pricing · Persona has no hatch. The hatched tab is Document verification. The eye goes there, but the Run is sending on Pricing.
- **53/a contradicts itself.** Banner: "has access to 1 tab". Log: "Opened Pricing · Persona", then "Opened Document verification · Onfido". The hatched tab is not the one named as the action.
- **Leaving the tab removes everything.** In 53/a submit I clicked Document verification with the send 3 seconds away. Banner, panel, Stop and all hatch were gone. The only trace is the line "Run r-412 is about to send a form on Pricing · Persona in 3 seconds. Stop is available.", in the snapshot and not on screen. 50/a restricted loses everything the same way. This may be a limit of the mock, but it is what the screen shows.
- **The page shows no form.** The log says "Filled a form on Pricing · Persona · 2 fields: Company, Monthly volume". Pricing shows three plan cards. I cannot see what is being sent.
- **Good:** every log row names its tab in words. But rows are not links, so I cannot jump to the tab.

## 50-run-context/a

- **Quiet · disposable:** watch an agent task read a GitHub issue, sealed off from me · Back to my tabs · two-line cream Run bar with hatched frame · 3 · **3** · delete toolbar chip "Run: Summarize Tokio issue #6431", menu item "Open the Run".
- **Task · restricted:** watch a Run use my real Pricing tab · not sure, five controls compete (End access, Take over, Stop this Run, Back to my tabs, ···) · pink banner stacked on cream bar, two full-width bars for one Run · 4 · **4** · delete one of the two bars, End access or Stop this Run, "until 15:35" or "15 min left". 960: no change.
- **Cold · Chrome newcomer · ai.acts/run-window-menu · FAIL.** Expected: Chrome's ⋮ has a Runs switch, I turn it off everywhere, this Run stops. Steps: Browser menu (wrong turn: New tab, New window, Bigger browser text, Settings) → Run menu → Turn off Runs for Studio.
  - Changed: toast "Runs are off for Studio · Undo". Page goes blank. Open menu still says "Runs: On · Same as Studio". Nothing says if Run r-415 stopped.
  - Scope: Studio or one Project. No "everywhere" choice, so "at all" is not offered. I cannot say if Personal still runs.
  - Put back: Undo while the toast lasts, then I guess Settings. Confidence 2.
- **Confusions:** "its own window" (it sits in my tab strip) · tab title "What a Run can see" against the task "Summarize Tokio issue #6431" · address bar shows "Search or type an address" over a live tokio-rs page · menu names "Studio" and "Halden onboarding redesign" while the toolbar shows only "Run" · "Open the Run" while I watch it · "End access" against "Stop this Run" · "Back to my tabs" on a bar saying "in your tab" · "Your clicks do nothing here" on my own tab, beside a small "Take over".

## 51-lease-grant/a

- **Quiet and task · requested (same state):** a Run asks to use my Pricing tab for 30 minutes · Allow · dialog, then magenta Allow · 2 · **3** (overlay scale) · delete "started by you", "Project Halden onboarding redesign". 960: no change.
- **Cold:** owns no moments.
- **Confusions:** "send them" has the same weight as "Read pages", so the riskiest word is the quietest · "Change tabs or time" offers only "1 tab" and "30 minutes", so I cannot say read but do not send · "r-412" leads the title, the task comes second and smaller · state `fresh` says "until 15:35" and "Its earlier access ended 15:35" in one line · snapshot says "FOCUS: nothing (the page)" when the dialog opens · "Not now": does the Run wait or give up?

## 52-lease-audit/a

- **Quiet · none:** a record of what access Runs had · nothing, or Change in Settings · title "Access you gave Runs" · 2 · **2** · delete one of the two "Runs ask you each time".
- **Task · active:** see which Run holds my tabs and end it · End access · hatched banner, which repeats the Now row · 3 · **3** · delete one End access, "until 15:35" or "15 min left". 960: no change.
- **Cold · Chrome newcomer · ai.acts/audit-menu · FAIL.** Expected: Change in Settings opens the Runs setting, I switch it off, this page says Runs are off. Steps: Change in Settings (wrong turn: opens at the top, focus in Search, no jump, and the setting is "Acts" inside "Shape") → back → Runs menu → Turn off Runs for Studio. I did not flip the Acts switch.
  - Changed: same as 50: toast, blank page, menu still "Runs: On". In state `active` the page also goes blank, so I cannot tell if r-412 lost access.
  - Scope: Studio or one Project. Personal is not mentioned, and I asked for "nothing".
  - Put back: Undo, then I guess Settings → Acts. Confidence 3.
- **Confusions:** "Runs ask you each time · Change in Settings" sounds like asking less, not turning off · "Acts" in Settings against "Runs" everywhere else · the ··· "Runs menu" is almost invisible · "What it did · 8 actions, 1 sent, 1 download": what was sent is folded away.

## 53-brokered-actions/a

- **Quiet · navigate:** follow what a Run does in my tab · End access · hatched banner · 4 · **4** · delete panel End access, panel line "1 tab in Studio …", the Opened rows. 960: panel squeezes and wraps, still 4.
- **Task · submit:** the Run will send a form in 3 seconds · End access, though the right answer is Stop · banner; the send row is the smallest thing in the window · 4, and the send row is not one of them · **4** · delete panel End access, panel line "1 tab in Studio …", banner's "Read pages, fill forms and send them".
- **Cold:** owns no moments.
- **Confusions:** hatched tab against acting tab (see top) · "Stop" against "End access" in one panel · log times 13:41 to 13:48 but the grant ran 15:05 to 15:35, so the Run seems to act before I allowed it · a 300 px panel repeats the banner: Run r-412, 1 tab in Studio, Read pages…, End access.

## Where two views disagree

- **Who can click.** 50/a says "Your clicks do nothing here" for r-412 on Pricing. 53/a shows the same Run on the same tab with no such line.
- **Where the Run is shown.** 50/a uses a bar. 53/a uses a side panel for the same situation.
- **Tab count.** 51 and 53 say 1 tab. 50 and 52 say 2 tabs, for the same r-412.
- **Stop words.** 50: "Stop this Run" and "End access". 53: "Stop" and "End access". 52: only "End access".
- **Turning off.** Menus say "Runs". Settings says "Acts".

## Verdicts

- 50-run-context: **ship after named fixes:** one bar not two; pick End access or Stop this Run; show the URL; hatch the tab the Run acts in; keep a visible Run sign and Stop on every tab; add an "everywhere" off.
- 51-lease-grant: **ship after named fixes:** give "send" its own line; let me allow reading without sending; fix the `fresh` times; put focus in the dialog.
- 52-lease-audit: **ship after named fixes:** Turn off must not blank the page and must update the menu; Change in Settings jumps to the setting; say "Runs" not "Acts"; show what was sent unfolded.
- 53-brokered-actions: **refuse:** the 3-second send has its smallest control on one tab only, and the hatch points at a different tab.
