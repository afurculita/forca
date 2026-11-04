# UX review 7 · fable-onboarding

Scope: the first run, start to end, in all four layouts: `00-first-run.a`, `01-default-browser.g`, `08-shape.d`,
`42-profile-import.a`. Shots: `/private/tmp/claude-501/-Users-afurculita-Developer-workspace/3bcfa9b4-c940-4297-8725-86c4e9754c17/scratchpad/ux7-fable-onboarding/` (`m/` = 2×2 montages, order strip · vtabs / onerow · sidebar; `d/` = driven flows with `log.txt`).
Not reported, per the brief: main button last in runner-ups, the Run colour setting, the title-picker outline.

## 1. Verdict (onboarding, per layout)

Felt 1 calm – 5 bloated: at rest · many tabs · menu or sheet open · ⌘K.

| Layout | Verdict | Rest | Many tabs | Menu/sheet | ⌘K | One line |
| --- | --- | --- | --- | --- | --- | --- |
| Tab strip | almost | 2 | 2 | 2 | 4 | Flow works; ⌘K opens a 1,400 px wide sheet from the address bar over a 520 px question. |
| Vertical tabs | **no** | 2 | 2 | 2 | – (not shot; same full-width field as Strip) | The layout question has no "Vertical tabs" card: the window is vtabs and **nothing is checked**. |
| One row | almost | 2 | 3 | 2 | – | "General · Studio" stacks on two lines in the space button beside the question; 7 tabs shrink to 7 letters. |
| Sidebar only | almost | 1 | 2 | 2 | 3 | Calm. ⌘K opens as a 375 px box over the first card of the question. |

Whole flow, the founder's four questions: does the person know it is for **all spaces**? No, nothing says so; the only
hint is the toast word "everywhere". Can they tell the four apart? No: three cards, two of them with near-identical
24 px glyphs. Can they see what they chose? Yes in three layouts (the window changes live, the card is checked), no in
Vertical tabs. Do they know they can change it later and per space? No; the Layout menu knows ("Only in this space")
but the page never says it. Order: layout → Answers → done, import is a link on the layout page, default browser is
asked later in a working window (good). The first window after onboarding does look like what they picked (driven:
`d/pick-strip-from-sidebar`, `d/next-from-strip`).

## 2. Top problems, ranked by harm

1. **Vertical tabs is not offered.** All layouts, `00-first-run.a` `layout` (`m/00-first-run.a.layout.1440.png`,
   top right). Three cards: "Tab strip · One row · Sidebar only". `views/arrival/arrival.a.js:63` drops vtabs on purpose
   ("reads the same as Sidebar", UX build 2). The founder's 2026-11-04 decision keeps four. In the vtabs window no card
   is checked, so the person reads: "my layout is not one of these". Fix: remove the `LAYOUT_SENTENCE` filter, four
   cards from `settings.values('layout')`, sentence for vtabs: "The address on top, tabs down the left." Owner: the view file.
2. **Nothing says the choice is for every space, or that it can change.** All layouts, same state. Heading "Where
   should tabs go?", then cards, then Next; the trailing `<p>` after Next is empty (aria shows an empty paragraph).
   The person decides the biggest visual setting without knowing its reach (Arc and Edge both say "you can change this
   later"). Fix: one line under the heading: "For every space. Change it any time from Browser menu › Layout…; a space
   can keep its own." Owner: view file.
3. **The cards do not tell the layouts apart.** Tab strip and One row use the same window glyph (a box with a top
   bar), 24 px inside a 160×80 empty card (`m/00-first-run.a.layout.1024.png`). The window behind the page is the real
   preview, but it changes above the person's eye line and the toast is the only cue. Fix: draw a miniature of the
   chrome in each card (see § 3); until then, at least three distinct glyphs. Owner: view file (`layoutPic`).
4. **The question page wears Gmail's address and tab.** All layouts, `layout` and `answers` states: address bar
   "mail.google.com", tab "Inbox (12) · ilinca@tessellate.studio" while the page is a question; after Next a new tab
   "Should a model answer …" appears (`d/next-from-strip`). A first-run person has no inbox yet. Fix: the first run is
   its own tab from first paint, titled plainly ("Set up", synthesis § 5 fix 10), address field empty. Owner:
   `core/router.js` / `core/views.js` (`tabSet: 'one'` fixture) with the view.
5. **Two scopes in one flow, neither said.** Layout toast: "Tab strip everywhere"; Answers toast: "Answers off for
   Studio" (`arrival.a.js:90`, scope `profile`). The person has not met "Studio" yet. Later, `08-shape.d` shows
   "Only in Studio." (`m/08-shape.d.settings-off.1440.png`). Fix: in first run set Answers with the same reach as the
   layout, or say the reach in the sentence under the question ("For Studio, the Profile you are in"). Owner: view +
   `core/settings-page.js` wording.
6. **The import link skips the Answers question.** Layout page, "Bring over bookmarks and history from Chrome › Ilinca"
   is a quiet button between the radios and Next. Taking it goes to the import card (`d/import-back`); the import card's
   Done leaves the flow, Answers is never asked (code: `act === 'done'` goes to answers only from `layout`). Fix: make
   import its own step after the layout (plain "Skip", primary "Bring over N things"), then Answers. Owner: view file.
7. **⌘K in Tab strip and One row is as wide as the address bar.** `d/cmdk-strip` (`m/drive-cmdk-menu.png`, top right):
   a 1,400 px dropdown with four rows and a "Search with Google · Change" footer, over a 520 px question. Safari's and
   Chrome's omnibox menus stay under the field but the field is not the whole window. Fix: cap the palette at ~640 px,
   anchored to the field's left edge. Owner: `core/frame.*` (opus-strip-onerow owns the frame; noted here because it is
   the first ⌘K a person sees).
8. **One row stacks the space name.** `m/00-first-run.a.layout.1440.png` bottom left: the space button reads
   "General" over "Studio" on two lines, 10 px type, beside one tab. Fix: one line, "General · Studio", truncate the
   space not the Profile. Owner: `core/layouts/onerow.css`.
9. **Tab titles are sentences.** `42-profile-import.a`: tab "Bring over from Chrom…", then "Most of it came over fr…"
   (`m/42-profile-import.a.results.1440.png`, strip and vtabs). In One row: "Most of it ca…". Fix: plain titles
   "Bring over" / "Bring over · done" (synthesis § 5 fix 10). Owner: `core/router.js` / `core/views.js`.
10. **"Make it" has no object.** `01-default-browser.g` `offered`, all layouts: "Dunton isn't your default browser.
    Not now · Make it". Chrome: "Set as default". Fix: "Make Dunton the default" (the settings row already says it).
    Owner: view file. Placement is right in all four layouts (band at the top of the page card, under the address).
11. **"Off" has a meaningless icon.** Answers step: "Off" shows a window glyph, "Answers" a speech bubble. Fix: no
    glyph for Off, or a crossed bubble. Owner: view file.
12. **The toast outlives the step.** After Next, "Tab strip everywhere · Undo" still sits under the Answers question
    (`d/next-from-strip`). Undo there would flip the layout behind a different question. Fix: dismiss the toast on
    `ctx.go`. Owner: `core/frame.js`.
13. **Empty right half.** All layouts at 1440: the question column is 520 px in a 950–1,400 px page; cards sit
    left, half the card is blank. Fix: centre the column or let four miniatures fill ~760 px. Owner: view CSS.

## 3. Three big moves

**A. Ask the real question, with four real pictures (build from this).**

Page, same raised card, one column centred, max 760 px:

- H1: **Where should tabs go?**
- Line under it (`ar-sub`): "For every space. Change it any time from Browser menu › Layout…; a space can keep its own."
- Four radio cards in one row (two rows of two at 1024). Each card is a **miniature of the window**, 168×104, drawn
  with the Profile tint for chrome and the raised page card inside, no text in the picture:
  - **Tab strip**: three small tabs on top, an address row under them, page below. Caption: "Tabs across the top, the
    address under them. Like Chrome and Safari."
  - **Vertical tabs**: one address row on top, a narrow column at the left with three bars, page right. Caption: "The
    address on top, tabs down the left. Like Edge."
  - **One row**: one row holding a short address field and three tabs, page below. Caption: "Tabs and the address share
    one row. The most room for the page."
  - **Sidebar only**: a column at the left with an address box, a space line and three bars; page right, no top row.
    Caption: "Address, space and tabs in one sidebar. Like Arc."
  ("Like …" is a founder call; the captions must stand without it.)
- The checked card is the window's current layout. Arrow keys move and apply, click applies: **the window changes
  behind the page at once** (keep) and the card shows a check. No toast is needed on this page because the page shows
  the state; if the frame toast stays, it must close on Next.
- Below the cards, one short line that names the result in words: "Sidebar only, everywhere." It rewrites on each pick.
- Footer: **Next** (primary, last). No other control on this page.
- Right after Next, the person is in the layout they picked and sees the next question in it. Nothing else changes.

**B. Order: layout → bring over → done; ask Answers at first use.** Layout first because the window is its own
preview. Bring over as its own step ("Bring over from Chrome › Ilinca?" with the 42 list; plain "Skip", primary
"Bring over N things"), because the import card is already the best screen in the flow and a link hides it. Answers
("Should a model answer when you ask?") moves to the first time the person asks something: Off is the default, so
nothing is lost, and the question then has context. ADR-0034 § 12 allows one place outside Settings to turn a model on;
that place becomes the first-use ask. If the founder keeps it in first run, it goes last and says its reach (#5).

**C. One vocabulary from first run to Settings.** The first run says "Where should tabs go?"; the menu says
"Layout · All Profiles"; the first run says "Answers"; Settings says "Shape › Answers · Agent Runs · Only in Studio".
Use "Layout" and "Answers" in both places, say the reach with the § 4 words ("Everywhere", "Only in Studio"), and the
Layout menu's "Only in this space" becomes the sentence the first-run page promises.

## 4. Keep

- The window **is** the preview: a pick changes the frame live, arrows apply as they move, the checked radio is the
  Tab stop, Tab → import link → Next is two stops. No other browser does this; do not replace it with static pictures.
- Default browser is not asked at first run. The band comes later, in a working window, with two words and no sheet;
  it sits right in all four layouts.
- The import card: least-sensitive defaults checked, "Each of these asks you first.", the footer sentence "Writes 412
  bookmarks and 6,300 history pages into Studio. Nothing else.", and results rows that keep their tense ("Partly ·
  6,100 of 6,300 … stay in Chrome › Ilinca only"). Same in all four layouts.
