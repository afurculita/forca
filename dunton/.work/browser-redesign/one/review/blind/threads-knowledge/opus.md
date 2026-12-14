# threads-knowledge: opus

Shots: `review/shots/full-threads-opus`. Ledger: 7 felt rows, 2 cold rows.
Gaps: 16-knowledge/a lists `browse` as both quiet and task, so it has one felt row. I read the words of `keep` and `inbox` too.
The strip blurs only the quiet state, so task squint counts are my estimate from the plain shot.

## Felt

| Variant, state | For | First press | Heaviest | Blobs | Rate | Delete |
| --- | --- | --- | --- | --- | --- | --- |
| 06/a rail | Working in Figma, with this Project's chats on the right | Row "KYC vendor comparison" | Figma's black sidebar; in Dunton's chrome, the pink Ask link | 2, both from the page | 3 | "Earlier…", "links only", the pink two-line link as styled |
| 06/a open | Reading and continuing one Claude chat in a normal tab | "Reply to Claude…" | Grey bubble of the question | 2 (est.) | 3 | Header title (repeats tab and rail row), "Earlier…", "links only" |
| 16/a browse | All this Project saved, 4 items to decide on top | Top row, "Mark … as out of date" | No single thing: 11 equal rows in 5 groups | 1, the title | 4 | Sources group, "same as a finding from 24 Oct", bare "disagree" |
| 18/a available | My team's shared rules beside this Project's knowledge | "Onboarding copy rules" | The title | 1 | 2 | "All" pill, bare "disagree" |
| 18/a result | One shared rule, its version, what I can do with it | "Pin version 4", though the ring sits on "Open" | Row of four buttons | 2 (est.) | 3 | "Team guide, Design team, version 4", "Now:", "Suggest a correction" (to the menu) |
| 19/a bound | One ChatGPT Project connected here, and its conversations | "Check ChatGPT for changes" | Expanded source block, 4 lines and 2 buttons | 2 | 4 | "Connected to…" sentence, "Connected ChatGPT Project", "Used by" line |
| 19/a consent | Linking a ChatGPT Project after being told what happens | "Connect" | "Connect", the only strong colour. Good | 2 (est.) | 3 | Cookies sentence, "Put it" label, "Nothing is copied yet" (the last paragraph says it) |

960: changes no rating. In 06 the rail costs a quarter of the width and the tab reads "KYC v…".
16/a rates 4 because I scanned twice: the review rows look the same as the kept rows.

## Cold find

Only 06-threads/a owns moments. Keyboard only: 2 of 2 fail. Both failures come from Settings, which is shared, not from Threads.

- `no-chat-here`, "I don't want AI in here". Expected a switch for this space only. Keys: ⌘, then "ai", Tab×6, Space: 4 actions, 9 keypresses, 2 declared.
  Wrong turn: ArrowDown on the radios does nothing. Result: "Off · This Project only", clear, but not the space I expected. Put back: "Same as Profile". Confidence 3.
- `no-threads-in-studio`. Expected a Threads switch naming Studio. Keys: ⌘, then "threads", Tab×5, Space: 4 actions, 8 keypresses.
  Result: "Off · Same as Studio". Toast "Threads: Off" names no scope. Answer is Studio, but only inferred from the radio above. Put back: the same switch. Confidence 3.

Keyboard defects seen:
- After Space, focus falls to "nothing (the page)". The next Tab restarts at "Answers". Undo needs 9 Tabs. ⌘Z does nothing.
- Radios take one Tab stop each and ignore arrow keys.
- ⌘K "threads" lists "Threads: On", but Enter opens all of Settings, unfiltered, focus in search. Top hit is "Answers: On". ⌘K "turn off ai" finds only Google.
- ⌘W on Settings: Thread tab selected, toast "Closed Settings", page still shows Settings. ⌃⇧Tab and ⌘6 do not leave Settings. So I could not see what the Thread tab became.

## Confusions

06-threads/a:
- "links only": links to what, and what is missing against a normal row?
- "Ask about Halden onboarding redesign…": link or button, where does it go, which provider answers?
- "Threads 40" above 5 rows and "Earlier…".
- "Studio ·": a dangling dot in every shot. The snapshot says "Studio · Halden onboarding".
- Space "Halden onboarding" and Project "Halden onboarding redesign": two things, nearly one name.
- Settings: "AI in this Project", "Answers", "Acts", "How much Dunton shows": several answers to "no AI".
- "Same as Profile" against "Same as Studio" for what seems one thing. "Off · Same as Studio" right after I changed it reads as no change.
- Search "ai" also returns "Touch ID again", "Browser frame for this space", "When Dunton opens".

16-knowledge/a:
- "disagree": who disagrees with what?
- The Persona sentence appears twice on one page. It reads as a bug.
- "Where this came from" holds Accept, Edit, Not now, Reject. The name promises history, not the decision.
- "MOB-88": unexplained.

18-domains/a:
- "Search what this Project kept" sits above a selected "Design team" pill. Which do I search?
- "Pin version 4" against "Keep a copy in this Project": both sound like keeping it here. Who else does a pin affect?
- "v4" and "version 4" for one thing. "All": all of what?
- "Button labels use verbs · withdrawn by Design team": can I still rely on it?

19-provider-binding/a:
- "18 conversations added as Threads" against "Used by: 3 Threads". How many Threads do I have?
- "open as a Thread" on 3 of 6 rows: state or action?
- "4 files waiting for your review" and "4 files for review", one line apart.
- "Unlink": no word on what happens to the Threads and files. "Put it": put what?

## Where the views disagree

- One heading, "Halden onboarding redesign · Knowledge", has three tab titles: "Project Knowledge", "Scoped Knowledge Domains", "Provider Project binding". The last two are spec language.
- The same page has no pills in 16, pills in 18, and no search box in 19.
- "Where this came from" is history in 06, but holds the real actions in 16, 18 and 19.

## Verdicts

- **06-threads/a:** ship after named fixes: explain "links only", fix "Studio ·", make Ask a plain action; in Settings keep focus, arrow keys on radios, ⌘K lands on the control, scope in the toast, ⌘W shows the next tab.
- **16-knowledge/a:** ship after named fixes: mark review rows apart, replace "disagree", show Accept and Reject in the row.
- **18-domains/a:** ship after named fixes: search placeholder follows the pill, one sentence on Pin against Keep a copy.
- **19-provider-binding/a:** ship after named fixes: consent is close; in bound, settle the Thread count and "open as a Thread".
