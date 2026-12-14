# ADR-0037: New Tab and Chat — one box, one line at rest

- **Status:** Accepted, founder 2026-11-06 ("I like how New Tab behaves…
  Document it well.")
- **Date:** 2026-11-06
- **Source of truth:** the approved comparison page,
  `.work/ask-composer/compare/index.html` (variant 9 with N1, N2 and N4).
  Exact words for every state live in
  [sitemap 07](../sitemap/browser/07-knowledge-aware-command-box.md#new-tab-and-chat-the-box-2026-11-06-adr-0037)
  (the box and the page chat) and
  [sitemap 03](../sitemap/browser/03-new-tab-project-home.md#new-tab-and-chat-what-t-opens-2026-11-06-adr-0037)
  (what ⌘T opens).

## Context

The founder sent a screenshot on 2026-11-05. In Sidebar only, dark, the
address box was one narrow line. The sentence "every friday at 4 summarise
wha…" was cut off, with the Scheduled Run row below it. The founder asked:
"We need an input more optimized for long texts for Ask, or for invoking
skills and choosing what model to run and so on. Show me some variants."

Later that day the founder widened the ask: "All these should apply somehow
to New Tab too. Consider also opening a new tab when pressing New Tab.
Consider also command palette in the middle of the page. Be more creative.
Be very user friendly. Very."

Then, after trying the variants: "soooo complex… allow the user to do a lot
of things, but not show everything."

Two naming questions came up on the way. Should "New Tab" get a new name,
and should "Ask" become "Chat"? Fable and Astra answered each one blind
(`.work/ask-composer/ideas/naming-{fable,astra}.md`,
`ask-or-chat-{fable,astra}.md`). Fable and Astra also sent bolder ideas
(`ideas/fable.md`, `ideas/astra.md`).

One rule was fixed before any variant was judged: **no layout shifts**
(founder, 05 Nov). Opening, growing or closing the box never moves, pushes or
resizes the tabs, the sidebar, the address box or the page.

## Decision

1. **One box, one line at rest.** The empty box shows its field and the
   words "Chat, search or type an address". Nothing else. Each other part
   shows only at its moment: Skills on `/`, pages on `@`, suggestions and the
   Enter line on typing, extra choices under "More…". At most one tip shows at
   a time.
2. **The box is variant 9, "7 + 8 together".** Once you type, a sentence
   line sits on top: "Chat · On this Mac, quick · about Lighthouse lenses:".
   Each part is a word you can click: what to do, who answers, about what
   (Fable's "sentence with slots"). Pick a Skill in the first word, and your
   words become that Skill's sentence with blanks (Astra's "finish this
   sentence"). The field wraps to many lines and grows over what is below it.
3. **One quiet line always says what Enter will do**, in words: "Enter
   starts a chat · More…", "Enter opens north-light.example in this tab",
   "Enter makes a Scheduled Run · every Friday at 16:00, first on Fri 6 Nov,
   16:00 · More…".
4. **Enter sends. ⇧Enter makes a new line, and the box teaches it.** The
   tip "⇧Enter for a new line" shows the first three times your text wraps
   to a second line, then never again.
5. **"/ for Skills" teaches itself once.** After you have sent three chats
   without a Skill, the tip shows once, the next time you type.
6. **⌘T keeps the name "New Tab"** in menus, the shortcuts list and help, in
   every mode. What it opens is the person's own setting, in Settings as
   "When I open a new tab:", with three choices written as what you see:
   - **N1** "Open a full page with a box to chat, search or go somewhere"
     (the default).
   - **N2** "Show the box over the page I’m on, then open a tab when I pick
     somewhere".
   - **N4** "Keep a draft I can leave and come back to". The draft tab is
     titled "New chat" and tagged "Draft".
7. **The first ⌘T asks once.** A card titled "When I open a new tab:" shows
   the three choices, each with a small picture. One click chooses and opens
   it. Settings keeps the answer.
8. **⌘L and ⌘K open the same box** in every New Tab mode. ⌘L opens it on
   this tab, with the page's address filled in and selected. ⌘K opens it with
   the list of commands under "Commands". Typing up to three words that match
   a command also shows that command as a row. N3 ("one centre for
   everything") is not a mode; this rule is what it left behind.
9. **"Chat" everywhere.** The action, the panel, the place and the setting
   use one word: "Chat about this page", the panel "Chat", the place "Chats"
   (`dunton://chats`), "New chat", and the setting "Chat" (it replaces
   "Answers"; the onboarding question follows). "Ask this space" and "Ask
   about this page" are gone. Run modes "Ask first / Full access" keep their
   names: they mean something else.
10. **Chat about this page is its own action.** It opens a chat whose context
    is the current page. It has three placements, chosen from the panel's own
    button: "Side panel" (the default), "Floating" and "Open in a new tab". The
    side panel lies over the page by default. On a phone it is a sheet "At the
    bottom", and Floating is not offered.
11. **No layout shifts.** The box, its lists, the New Tab palette and the page
    chat float above as layers. Nothing behind them moves. The only planned
    exception is the page chat's "makes room" choice, which stays open (see
    below).
12. **What the box can do is unchanged.** Addresses still go to the address.
    The Scheduled Run sentence still offers "Make this a Scheduled Run". The
    model words, the Mode (Ask first / Full access) and "What it can use" are
    the same parts as before; they now sit behind the sentence words and
    "More…". The rules of
    [ADR-0021](ADR-0021-knowledge-aware-command-box-and-reviewed-changes.md)
    still hold: the Enter line is how the box shows its path and effect before
    anything happens.

## Options weighed

### Where you type (variants on the comparison page)

| Option | Why it lost |
| --- | --- |
| 1 · Grows in place | Removed by the founder on 05 Nov. Its growth over the page lives on inside 9. |
| 2 · Card over the page | "It hides part of the page while you write." |
| 3 · Drawer at the foot | "The text jumps from the top to the foot once it turns into a question, and the drawer covers the foot of the page." |
| 4 · Big overlay | "The page is dimmed and out of reach, and getting there takes ⌘L twice or the 'Chat…' row." |
| 5 · Side panel | "The panel lies over the right side of the page while it is open." Its shape lives on as the page chat's Side panel. |
| 6 · The builder's ("the chrome makes room") | Dropped for breaking the no-layout-shift rule. |
| 7 · Sentence with slots (Fable) | Kept, as the top line of 9. On its own a Skill stayed a plain word with no help. |
| 8 · Finish this sentence (Astra) | Kept, as what a Skill does inside 9. On its own the model and scope had no home. |
| **9 · 7 + 8 together** | **Chosen.** Its cost ("two new ideas at once") is paid only after you type, because the box is one line at rest. |

Other ideas from Fable and Astra that were not built as variants: Fable's
"Margin note" (type anywhere on a page) and "The space's notebook"; Astra's
"Sketch your answer" and "Talk it through". Two survive as small parts:
"Answer as" (a comparison, a checklist, an explanation) and "Speak", both
under "More…". Fable's "Drafts are tabs" and Astra's "Carry your question"
became N4.

### What ⌘T opens

| Option | Outcome |
| --- | --- |
| N1 · a real tab whose page is the box | Kept, the default. Cost: "every ⌘T makes a tab, even when you change your mind." |
| N2 · the box in the middle of the current page | Kept. Cost: "it covers the middle of the page, and an answer opens in a new tab you did not see coming." |
| N3 · one centre for ⌘T, ⌘L and ⌘K | Dropped as a mode on 05 Nov. Its rule (the same box for ⌘L and ⌘K) holds in every mode. |
| N4 · a draft tab (Fable and Astra) | Kept. Cost: "drafts pile up as tabs until you send or close them." |
| One fixed behaviour for everyone | Lost to the person's own setting, asked once (founder, 05 Nov). |

### Names

| Option | Who backed it | Why it lost |
| --- | --- | --- |
| **New View** ⌘T | No one | Fable: "'View' is a menu header in every Mac app, so it reads like 'open the View menu'." Astra: "'View' needs explaining and says little about browsing." |
| New Page, New Question, Go to…, Start | No one | Each fits one mode and misleads in the others (both answers). |
| A name that changes with the setting | No one | Fable: "makes help pages and shortcut lists lie to half the users." |
| **New Tab** ⌘T | Fable and Astra | **Chosen.** People bring ⌘T = New Tab from Chrome, Safari and Arc; Arc already opens a box on ⌘T and still calls it New Tab. |
| **Ask + Answers** | Fable | Two words, a "reference desk" voice, and it avoids "Chats", which can mean messaging people. Lost: the founder wanted one word everywhere. |
| **Ask + Chats** (the split before this ADR) | Astra | "Ask is a clear invitation; Chat is a useful name for the continuing, saved exchange." Lost: it keeps a third word ("Answers") for the setting, and the founder wanted one word. |
| Ask + Conversations | Astra (as the fresh option) | Longer and more formal; still suggests other people. |
| **Chat everywhere** | The founder | **Chosen**, like Dia's button. One word to learn, the same on the action, the panel, the place and the setting. |

## Consequences

### Positive

- Long text fits. The box wraps and grows, so the founder's cut-off sentence
  reads in full, with its Scheduled Run row.
- A first-timer sees one line and one sentence of help. Skills, pages, the
  model and the mode are there, but only when asked for.
- The Enter line removes guessing: you always know what the next key does.
- One word, "Chat", across every surface. "Ask" is left with one meaning: the
  Run mode "Ask first".
- ⌘T, ⌘L and ⌘K behave the same in every mode, so help pages need one
  sentence: "⌘T opens a new tab. In Settings you can choose what it shows
  first." (Fable's wording.)

### Negative

- N2 names the command "New Tab" but shows a box before any tab exists. Both
  advisers accepted this; Arc does the same.
- "Chats" can read as messaging people (Fable and Astra both warned of it).
- Three New Tab modes triple the test grid for ⌘T: each mode, each layout,
  light and dark, and the phone.
- In variant 9 there is no separate "Search the web" row. A search is chosen
  with the third word ("On the web"), or by typing an address.
- Docs that still say "New View", "Ask this space", "Ask about this page" or
  "Answers" must follow this ADR:
  [sitemap 00](../sitemap/browser/00-first-run-and-import.md) (the Answers
  offer; "New View is not asked here"),
  [sitemap 02](../sitemap/browser/02-browser-chrome-anatomy.md) ("Palette
  summoned"),
  [extension 06a](../sitemap/extension/06a-thread-flow.md),
  [the sidebar-only design record](../specs/2026-08-20-sidebar-only-chrome-design.md),
  `sitemap/browser/_unified-prototype.md`, and the
  [Browser Shape charter](../features/browser-shape/README.md) where it names
  the Answers group.

## Still open

1. **The side panel: "lies over" or "makes room".** The default is "lies
   over the page", which keeps the no-layout-shift rule. "Makes room" (Dia's
   way) narrows the page. Both are on the comparison page to try. If chosen,
   "makes room" is the one place that breaks the rule on purpose.
2. **The real shortcut for Chat about this page.** ⌃E is only the preview's
   key: the browser keeps ⌘ keys for itself. ⌃E also clashes with "end of
   line" in Mac text fields. Dunton needs its own key.
3. **Esc on the first-time question.** On the page, Esc closes the card
   without choosing, so the next ⌘T asks again. Confirm that this counts as
   "asked once".
4. **Words for the box with the Chat setting off.** The rule stays (the
   chat parts vanish, and ⌘K's off row gives the reason), but the page does
   not draw that state.

## Supersedes

- **ADR-0034** has no New Tab or command-box item. Only names change, not
  meaning: the switch group "Answers" (items 2 and 12, and item 22's "the
  separate Answers choice") shows on screen as "Chat". The amendment's "kits
  × the Answers choice" reads "kits × the Chat choice". The ⌘K entries in
  items 14–15 ("Make this a Project…", "Set up this space…") stay, as command
  rows in the same box.
- **ADR-0035:** "Models are chosen in Profile Settings › Answers" (decision
  5) and "It works with Answers off" now say "Chat".
- **ADR-0021:** stays. Its "Ask" path shows as "Chat" on screen.
- **[Sitemap 03](../sitemap/browser/03-new-tab-project-home.md):** the
  2026-10-27/28 "New View is the person's choice" block (two modes, asked by
  a quiet line on Home during the first three new tabs).
- **[Sitemap 07](../sitemap/browser/07-knowledge-aware-command-box.md):** the
  2026-08-20 B3 note's key map (⌘T "new intention", ⌘K "the knowledge
  route") and its "no resting omnibox".
- **LOG entries:**
  - 2026-11-04 "Chats replaces Thread … the action stays 'Ask this space'".
  - 2026-11-04 "This page" list item "Ask about this page".
  - 2026-11-04 "Ask knows the same page actions … With Answers off, Ask …
    vanish".
  - 2026-11-04 the onboarding's Answers question ("Skip goes to the Answers
    question"; "The onboarding Answers question never blocks"; "Onboarding
    keeps the Answers question and asks it last"): same question, now named
    Chat.
  - 2026-11-04 "Models live in Profile Settings › Answers".
  - 2026-11-05 "UX review round 2": "Ask still vanishes from the address bar
    when Answers is off" now reads Chat.
  - 2026-11-05 "A Project's page shows up to three lines … each a Run or
    Ask": the label reads "Chat".
  - 2026-11-05 "Asking about the page you are on is its own action": its name
    is "Chat about this page"; its open placement question moves here.
  - 2026-11-05 "⌘T keeps the name New Tab": the draft tab's title "New
    question" is now "New chat".
  - 2026-11-05 "Where you type: the founder's first picks": "N3 must be
    argued for" is settled (dropped as a mode).

## Revisit when

- People open "Chats" expecting messages from people. Fable's check: show
  five people the sidebar with "Chats" and with "Answers" and ask what they
  expect inside.
- Most people never change the first-time answer, or most pick the same mode.
- People miss Skills or the model because they only show after typing.
- The ⇧Enter tip runs out and people still send by mistake.
