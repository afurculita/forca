# runs-leases · reviewer fable · Stage 2

Shots: `review/shots/full-runs-fable/`. Ledger calls: `shots/full-runs-fable/ledger.sh`.

## 50-run-context/d

- quiet (disposable): (1) Figma page with a side panel showing a Run browsing in its own signed-out browser. (2) Look closer. (3) The dark Figma sidebar, then the thumbnail. (4) Squint: 3 blobs (sidebar, blue buttons, thumbnail). (5) **3**. (6) Shorten "Opened 15:02 · browsing now · closes when the Run ends".
- task (restricted): (1) Same page; a Run may read, fill and send in one of my tabs, with a striped bar on top. (2) End access (bar). (3) The striped bar. (4) Squint: 4 blobs (sidebar, bar, buttons, panel). (5) **4**. (6) Second End access in the panel; "Signed in as Studio only in these 2 tabs" paragraph; "Local worker".
- 960: no change.
- Cold (keyboard only, browsing-alone): expected Shift+Tab to reach "Turn off Runs" from the page end, Enter, a choice for this Project. Got exactly that: menu "Turn off Runs in this Project / for all of Studio". Picked this Project. Toast "Runs are off in Halden onboarding redesign. Undo". Scope: this Project only; Studio and other Projects untouched. Put back: Undo, or the same control (not visible after: the panel goes blank). **Pass**, confidence 4.
- Confusions: bar says "in 1 tab **here**" while shown over the Onboarding tab, which the Run may not touch. Panel says "1 tab" and lists one, then "Signed in as Studio only in these **2** tabs". The Run's tab is marked by stripes only; its tab label carries no text (aria has none). "Local worker" unexplained.

## 51-lease-grant/d

- quiet (requested): (1) A dialog: a Run asks to use one of my tabs for 30 minutes. (2) Allow 30 minutes (after reading). (3) The dialog title. (4) Squint: 1 blob (dialog) plus the sidebar. (5) **3**. (6) "Halden onboarding redesign · Local worker"; "ends at 15:35" repeats the duration.
- task (narrowed): same with 15 minutes; (2) Allow 15 minutes. (5) **3**. (6) Same two.
- 960: no change.
- Cold: no settings moments.
- Confusions: "Read pages, fill forms and **send them**" is the only place sending is granted; fine, but "send them" reads as "send the pages" for a second. The asked-for tab is named in the strip ("Run asks") and in the dialog; good. "1 tab ▾" looks like a count, not a picker, until hovered.

## 52-lease-audit/d

- quiet (no-leases): (1) Figma page; panel says no Run can use my tabs now and lists two earlier ones. (2) Run r-409 row. (3) Dark sidebar; panel is light. (4) Squint: 2 blobs. (5) **3**. (6) "Kept on this Mac only"; "Show older (4)" while nothing is live.
- task (action-log): (1) A Run is using one tab; the panel lists what it did. (2) End access (bar). (3) The striped bar, then the dense log. (4) Squint: 4 blobs. (5) **4**. (6) "Earlier" list under a live log; the summary sentence "It sent 1 form, downloaded 1 file and uploaded 1 file" (the list says it); second End access.
- 960: no change (log pushes Earlier below the fold, which helps).
- Cold (keyboard only, ended-it): expected Shift+Tab, Enter, then an "everywhere" choice. Menu offers only "in this Project" and "for all of Studio". Took "all of Studio". Toast "Runs are off for all of Studio. Undo". Scope: every Project under Studio; I cannot tell from the screen whether Studio is the whole browser or one Profile among several. After the choice the side panel stays open but empty, so there is no "Runs: Off" line and no visible way back once the toast goes. **Fail** (confidence 3, scope unsure).
- Confusions: times run backwards against the grant: "you allowed it at 15:05", yet the log shows Filled 13:44, Sent 13:45, Downloaded 13:46, Uploaded 13:47, Refused 13:48, then Opened 15:05. Actions before access. "Refused opening Inbox (12) · ilinca@tessellate.studio" lands next to "Opened Pricing · Persona" with the same weight; refusal should look different from a thing it did. "r-409", "r-407" are codes, not names.

## 53-brokered-actions/d

- quiet (navigate): (1) A Run is working in one tab; the panel is its log. (2) End access. (3) Striped bar. (4) Squint: 4 blobs. (5) **4**. (6) Second End access; "Local worker"; summary sentence.
- task (submit): (1) A Run will send a form in 10 seconds; I can stop it. (2) Don't send. (3) Striped bar with two buttons. (4) Squint: 4 blobs. (5) **4**. (6) End access from the countdown bar (one choice: Don't send); the panel hint "Don't send is in the bar above the page"; "Local worker".
- 960: no change.
- Cold (65 on a small laptop, almost-sent): expected a "Turn off Runs" control at the panel foot with a this-Project choice. Clicked Turn off Runs, then "Turn off Runs in this Project". Toast "Runs are off in Halden onboarding redesign. Access to your tabs ended. Undo". Scope: this Project; Studio untouched. Put back: Undo. **Pass**, confidence 4. The label "Turn off Runs" is small grey at 1024; I found it because it was the only sentence with "Runs" in it.
- Confusions: the countdown bar sits over the Onboarding tab, but the form is on Pricing · Persona. The bar names the tab, so I knew, but the page under the bar is not the page being sent. Where the Run acts is shown by stripes on a tab plus a tab name in text; not by anything on the page itself. Interrupted state reads "Not sent the form … The 2 fields it filled are still filled": clear and honest.

## Where the action is happening

Panel on the Onboarding tab, Run acting in Pricing · Persona. The design names the tab in the panel list and in the submit bar, and stripes the tab in the strip. It is clear on a second look, not the first: the striped bar spans the page I am looking at and says "here", and the stripes on the tab are a pattern with no word. A reader who misses the list reads the bar as "this page".

## Verdicts

- **50-run-context/d**: ship after named fixes: "here" → the tab's name; "2 tabs" vs "1 tab"; a text mark on the Run's tab (aria too); one End access.
- **51-lease-grant/d**: ship. Optional: drop "Local worker" or say what it is.
- **52-lease-audit/d**: ship after named fixes: an "everywhere" choice or say that Studio is the whole browser; log times after the grant time; the panel must show "Runs: Off" with a way back after turning off; refusals styled apart from actions.
- **53-brokered-actions/d**: ship after named fixes: countdown bar shows only Don't send; the bar names the tab first ("Pricing · Persona: sending in 10 s"); drop the "bar above the page" hint by moving Don't send into the panel too.
- Shared across 50/52/53: after Turn off Runs the side panel goes blank. One fix covers all three.
- Disagreement between views: none; the four views share one panel and one bar. The bar's "here" (50) and the bar's tab name (53) do disagree on how to say where the Run is; use the tab name everywhere.
