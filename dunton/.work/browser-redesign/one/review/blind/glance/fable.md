# Blind review · glance · fable

Strips in `review/shots/full-glance-fable/`. Felt lines: (1) what for · (2) press first · (3) heaviest · (4) squint blobs · (5) rate · (6) delete.

## 30-window-glance/d

- quiet `opened`: (1) a Slack link opened in a side panel over Slack, to read without leaving · (2) Open as tab · (3) the magenta Open as tab button · (4) 3: Slack sidebar, panel head, button · (5) 2 · (6) nothing; "Personal · General" looks like a tag, not a control.
- task `route-explained-when-needed`: (1) same, plus a sentence on why it opened here · (2) Change · (3) the two-line note · (4) 3 · (5) 3 · (6) shorten "No rule for links from Slack, so this opened in the General space of the Profile you used last: Personal · General."; "Personal · General" now appears twice.
- cold `links.externalSpace/why-here` (65, 1024): expected Change → a rule for Slack → Studio. Got a menu "Where links from other apps open"; chose "Open links in General · Studio"; toast "Open links in General · Studio, from the next link on. This Glance stays where it is." + Undo. 2 steps, no wrong turn. Scope is every other app, not Slack. **fail**: the note primes a Slack rule that does not exist. Put back: Undo, or "Open links in General of the Profile I used last".
- cold `links.external/as-tabs` (65, 1024): expected the chevron next to Open as tab to hold "always as tabs". It holds "Open beside the current tab" and "Open a fresh copy in" seven spaces: wrong turn. The control is the "Personal · General" chip → "Open links from other apps as tabs". Toast + Undo. **fail**, 1 wrong turn. Scope: all other apps; "Same as default" in the menu hints at a default I cannot see. Put back: Undo.
- confusions: "No rule for links from Slack" with no way to make one. After the change the note still says "No rule for links from Slack, so this opened in … Personal · General" while the toast says Studio: did it work? At 1024 the chip truncates to "Personal · G". "General of the Profile I used last" is a mouthful. Menu rows mix "General · Studio" with "Studio · General" elsewhere (More ways to open).

## 31-inline-glance/d

- quiet `glance-open`: (1) a link from this page opened in a panel over the page · (2) Open as tab · (3) Open as tab · (4) 2 · (5) 2 · (6) nothing.
- task `interactive-glance`: (1) I pressed close after typing; it asks · (2) Keep open · (3) the outlined Open as tab in the note · (4) 2 · (5) 3 · (6) second "Open as tab" (the toolbar has one); "Esc keeps open".
- no settings moments.
- confusions: "Studio · Async runtime" is plain text here but the same-looking "Personal · General" in 30 is a button. "Side by side" and the chevron's "Open beside the current tab" (in 30) sound like the same thing with two names.

## 32-glance-promotion/d

- quiet `promotion-declined`: (1) a government form in a panel; nothing says anything was declined · (2) Open as tab · (3) the dark blue site header (page) · (4) 3 · (5) 2 · (6) nothing.
- task `state-loss-warning`: (1) opening as tab would reload and lose my typing; it asks · (2) Keep glancing · (3) the two-line sentence · (4) 3 · (5) 3 · (6) "Esc keeps open"; shorten "This page can't move to a tab without loading it again. That would lose what you typed in 2 fields and the sign-in you started on forms.gov.ro."
- no settings moments.
- confusions: "Keep glancing" is a new verb for "stay"; "Open a fresh copy as tab" does not say whether this panel and my typing stay (they do, I think).

## 33-glance-close/d

- quiet `untouched-close`: (1) plain Slack page, the panel is gone with no trace · (2) a link in Slack · (3) the Slack sidebar (page) · (4) 1 · (5) 1 · (6) nothing.
- task `typed-input-present`: (1) I pressed Close after typing; it asks · (2) Keep open · (3) the outlined Open as tab · (4) 2 · (5) 3 · (6) second "Open as tab"; "Esc keeps open".
- no settings moments.
- confusions: I pressed Close and the highlighted answer is "Open as tab", not Keep open or Close anyway. "You typed in 2 fields on this page. Closing loses it." is clear.

## 34-glance-archive/g

- quiet `empty`: (1) a page listing panels I closed · (2) Close · (3) the heading · (4) 1 · (5) 2 · (6) "Same as default · Halden onboarding — Studio Profile"; the "Close" button (the tab already closes).
- task `populated`: (1) a history of closed panels by day · (2) the first row · (3) the day groups of small grey lines · (4) 2 · (5) 3 · (6) "Close"; the "Same as default…" line; "Reopening paused" (say why).
- not cold for me.
- confusions: "Closed Window Glances appear here" — are there other kinds that do not? "Reopening paused" on two rows with no reason. "Keep 7 days · Change" then "Same as default · Halden onboarding — Studio Profile": is the 7 days for that Space, the Profile, or all? "Links only, on this device" is good.

## 35-glance-overflow/d

- quiet `under-the-cap`: (1) same panel as 30 · (2) Open as tab · (3) Open as tab · (4) 3 · (5) 2 · (6) nothing.
- task `overflow-safe-eviction`: (1) a new panel; a note says an old one was closed to keep 5 · (2) Reopen · (3) the fan of card edges behind the panel · (4) 3 · (5) 3 · (6) the card edges (or make them a count); "where nothing was in progress".
- cold `glance.limit/repeated` (keyboard): expected an inline limit control; Tab reached the 3 / 5 / 10 / No limit radio after the toolbar, ArrowRight → 10, "This space only" + Undo, live text "10. Undo is next to it." **pass**, 0 wrong turns, confidence 4. Put back: Undo or ArrowLeft.
- cold `glance.limit/evicted` (keyboard): expected Tab to Change limit, Enter, pick 10. Exactly that: focus lands on the checked 5, ArrowRight → 10, "This space only" + Undo. **pass**, 2 steps, confidence 5.
- confusions: the panel says "Opened in Personal · General" and the note "To keep 5 open in General", but the limit reads "Glances kept at once in Halden onboarding" (a Studio space). Which space holds these? "the 3rd time today" is good. The stacked edges: are they other panels, can I click them?

## Verdicts

- 30-window-glance/d: **ship after named fixes**: make the Space chip read as a setting, drop or rewrite the "No rule for links from Slack" note (or offer a per-app rule), refresh the note after a change, no truncation at 1024.
- 31-inline-glance/d: **ship after named fixes**: one "Open as tab" per panel; make "Studio · Async runtime" a control or drop it.
- 32-glance-promotion/d: **ship after named fixes**: rename "Keep glancing" to "Stay here"; say the typing stays.
- 33-glance-close/d: **ship after named fixes**: one "Open as tab"; highlight Keep open as the safe answer.
- 34-glance-archive/g: **ship after named fixes**: explain "Reopening paused"; cut the "Same as default…" line; drop the Close button.
- 35-glance-overflow/d: **ship after named fixes**: one name for the space in the note and the limit; drop or label the card stack.
- Disagreements: the Space label in the panel head is a button in 30/32/33/35 and plain text in 31. The overflow note says "General" while its limit says "Halden onboarding". "Side by side" (31) and "Open beside the current tab" (30) look like one action with two names.
