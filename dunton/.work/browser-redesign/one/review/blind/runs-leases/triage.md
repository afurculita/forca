# Triage: runs-leases

Reviewer: triage2-runs-leases (blind). Sheets only; no single shots were needed.
Shots: `review/shots/triage2-runs-leases/`.

| view | keep | keep | why these two, in one line | why the others lost, in one line |
| --- | --- | --- | --- | --- |
| 50-run-context | a | d | a: the Run's window is unmistakable at a glance (dashed frame, "You are watching. Your clicks do nothing here.", Stop this Run / Back to my tabs); d: my page stays, a small "What Runs can use" panel with a thumbnail, Look closer / Close its browser, and one striped banner when the Run holds a tab; both read as one browser. | g: a full tab of small key/value text ("Run browser · No Profile", "By Local worker · Ask") with three same-weight buttons and an empty "No browser session is open" quiet page; it reads like an admin record, not a browser, and "Review browser access" vs "Inspect browser" made me stop and think. |
| 51-lease-grant | a | d | a: one popover on the tab that asks, in plain words, "Run r-412 wants to use 1 tab of yours for 30 minutes", what it may do, until when, Not now / Allow; d: same ask with the tab count and minutes as inline pickers and "Allow 30 minutes" naming what I agree to; both are one decision, nothing else on screen. | g: a full-page form (Minutes field, two radios, "Choose fewer tabs", Deny / "Review approval") in its own tab; I scanned twice, and "Review approval" does not tell me whether pressing it grants access. |
| 52-lease-audit | a | d | a: "Access you gave Runs" with Now / Before, one End access button, and "What it did · 8 actions, 1 sent, 1 download" as a single link; calm and readable; d: the same record lives in the side panel next to my page, with the action log ("Sent the form…", "Refused opening Inbox… The Run was told") inline. | g: a thin grey bar ("Browser access · Until 15:35 · Details · Stop access") that repeats the page below it, then a For/Run/Run by/From/On/Can table plus View activity / Open Run / Past access; two places say the same thing and the layout looks like a database row. |
| 53-brokered-actions | a | d | a: I see the Run's tab and a right-side timeline ("13:44 Filled a form… 15:20 Sending the form on Pricing · Persona in 3 s · Stop"); the live step and its Stop are obvious; d: the banner says "will send the form… in 10 seconds · Don't send · End access" and the panel repeats it in the log; what to press first is clear in both. | g: a text page titled "Browser action" that asks "Send this pricing request?" but offers no Send answer, says "The complete action preview is not available yet", and in quiet state just says "Waiting for the next browser action"; it reads as broken, and I would not know what to do. |

Notes across the group
- g builds every view as a full tab of key/value text. It is consistent, but no view told me what to press first.
- a and d agree on words: End access, "Read pages, fill forms and send them", the striped banner on leased tabs. Good sign for Stage 2.
- Small confusion in d (50 and 53): the panel sits on the Figma tab while the Run acts in the Persona tab; worth a cold-find check.
