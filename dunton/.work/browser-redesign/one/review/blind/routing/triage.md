# Triage: routing

Reviewer: triage2-routing. Sheets in `review/shots/triage2-routing/`. One extra single shot: `20-routeplan/g` state `rule-selected`, so the everyday state of g could be judged next to a and d.

| view | keep | keep | why these two, in one line | why the others lost, in one line |
| --- | --- | --- | --- | --- |
| 20-routeplan | a | d | Both tell me where the page opened, why ("your rule for figma.com from 3 Oct"), and give Undo and Change right there; a is one calm line under the toolbar, d points at the site button so I learn where to look next time. | g's everyday bar says only "Opened in Halden onboarding · Studio Profile · Saved rule · Why here?": the reason hides behind a click and there is no Undo at hand; its password-hazard dialog is clear but that is the rare case. |
| 21-route-conflict | a | d | Both ask "Where should this open?" with the two spaces as plain rows and a plain reason under each ("your rule from 3 Oct", "the link asked for it"); d's checkbox "Always use the space I pick for docs.google.com/spreadsheets" says exactly what remembering does. | g repeats "Choose …" on every row and labels one option "Requested space", which I had to decode; "Nothing opens yet" is a good sentence but the options read like a log. |
| 22-external-link | g | d | g keeps one small header over the glance ("From Slack · General · Studio Profile", Close Glance) and the first-week line reads as one sentence with three plain buttons; d adds a visible "Open as a tab" and names the site in "Always open calendar.google.com links in…". | a puts a dropdown inside the sentence ("Opened as [a glance ▾] in General · Studio") with small grey text, the page behind is cut mid-word ("le only on"), and I could not see how to turn the glance into a tab. |
| 23-route-announce | a | d | Same two families as 20 and they stay consistent: a's one-line sentence with Undo and Change, d's site-button popover that also handles "Rule paused" with Undo and See all rules in plain words. | g writes the move as "General · Personal Profile → Halden onboarding · Studio Profile · Saved rule": the arrow and two long names need a second read, and "Why here?" again hides the reason. |
| 24-route-rules | g | a | Both are one calm page: a title, one short explanation, rules grouped by space, one line per site; g's "Active / Paused" column and "Add a rule" are Chrome-plain, a's "opens here · last used today 13:04" reads like a sentence and needs no legend. | d stacks two segmented controls with four long labels ("General of the Profile I used last", …) and a wrapping left label before the list starts; I scanned twice before finding the rules, which is Busy. |

Notes for Stage 2

- 20 and 23 share the a and d designs; 21 shares the dialog shape with 20's hazard. If one family wins, it should win in both views.
- d's popover covers the page heading under the site button (Confluence "Mob…ges"); watch this at 960.
- a's text is small on the rules page and in the glance header; check it at 1024 with the 65-year-old persona.
