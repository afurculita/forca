# Ask composer: variants (2026-11-05)

Founder: "We need an input more optimized for long texts for Ask, or for invoking skills and choosing
what model to run and so on. Show me some variants." Screenshot: `founder-screenshot.png` (Sidebar only,
dark: "every friday at 4 summarise wha…" cut off in the narrow address box; the Scheduled Run row below).

## Build
One comparison page, `compare/index.html` in this folder: a single self-contained HTML file (inline CSS/JS,
Google Fonts only), real interactive screens in the place prototype's look. A switch row at the top picks the
variant, the layout (Sidebar only, Vertical tabs, Tab strip, One row) and light/dark. The founder must be able
to type, open menus and send in every variant. Not ASCII, not static pictures.

Look and data: copy tokens, fonts and chrome from
`/Users/afurculita/Developer/dunton/.work/shape-presets/place-prototype/` (index.html section map, `more/places.*`
for the Project page, `more/pageactions.*` for "This page" rows). Space: "Lighthouse lenses · Personal", a Project.
Read by grep/offset, never whole.

## Every variant shares the same parts (only the place and shape differ)
- A field that wraps to many lines; grows to a limit then scrolls. Enter sends; ⇧Enter new line. Esc closes
  and keeps the draft.
- `/` opens Skills: Project Skills first, then "In Personal, for every space"; each with its one line; picking
  one makes a chip in the field, and the field shows what the Skill needs ("Needs a week of kept pages").
- `@` attaches: this tab, other tabs in the space, kept pages, Files. Chips, removable.
- Model chip: "On this Mac · quick" (default), "On this Mac · careful", "A service · for hard questions"
  (marked "costs"). One line each on what it means. No real model or company names.
- Mode: Ask first / Full access (Full access only when Agent Runs is on; otherwise the row says how to turn
  it on). "What it can use" scope summary in one line, opening the scope card.
- Sentence detection: "every friday at 4 …" offers "Make this a Scheduled Run" (as in the screenshot), shown
  without cutting the sentence.
- Typing an address still goes to the address. Typing a search still offers "Search the web".
- Keyboard: every menu works by arrows/Enter/Esc; focus visible.

## The five variants
1. **Grows in place:** the address box itself grows into a multi-line composer (down, and in Sidebar only
   wider over the page edge when needed); the tool row appears under the text only once you type more than an
   address or press ⇧↵ / `/` / `@`.
2. **Card over the page:** the box opens a wide card anchored to it, laid over the page (sidebar stays);
   field on top, suggestions and tool row below.
3. **Drawer at the foot:** the address stays one line; when the text becomes a question (or ⌘↵), it moves into
   a wide composer docked at the foot of the page, which then holds the answer above it.
4. **Big overlay:** a large centred composer over a dimmed page (opened by ⌘L twice or from the address
   bar's "Ask…" row), with Skills and attachments as a side list inside it.
5. **Side panel:** an Ask panel on the right; tall input at its foot; the page stays visible and shrinks.
Under each variant: one plain line saying what it is good at and what it costs. You may propose one
variant of your own if you see a better one; mark it "6, the builder's".

## Rules
**No layout shifts (founder, 05 Nov).** In every variant and every "Where you start" mode, opening, growing or
closing the composer never moves, pushes, reflows or resizes anything behind it: tabs, sidebar, the address bar's
position, page content, page width. The composer floats above as a layer. Variant 1 grows over what is below it;
variant 3's drawer lies over the page foot; variant 5's panel lies over the page instead of shrinking it; the
address box keeps its own size and place while the layer opens from it. Checked in Playwright: the boxes of the tab
list, the page and the address box are recorded before and after opening and growing the composer; any change
fails. (Variant 6, "the chrome makes room", was dropped for breaking this rule.)
Plain English, short. Banned on screen: AI, Steward, Persona, Agents (allowed: "Agent Runs", "Outside
agents"), Thread/threads, Sweep, Connectors, magic, workspace, Reader mode, "tools" for setup items. Fictional
names, `.example` hosts; sample sites fictional in name, words and look; dates match weekdays (today is
Wed 4 Nov 2026). No AI-UI tropes (no gradients, no sparkle icons, no pulsing dots, no purple glow); warm
cream look, one magenta accent, lavender for Runs. Don't commit; don't edit docs/decisions/LOG.md.

## Done means
Headless Playwright from /Users/afurculita/Developer/dunton: every variant × four layouts × light/dark, plus
390×844 phone (each variant must have a phone form): no page errors, no sideways scroll, no banned words.
Drive the key states (long text, `/` menu, `@` menu, model menu, Scheduled Run row, sent). Look at 2×2
montages at 1960px, fix once. Shots to `compare/shots/`. Scratch:
`/private/tmp/claude-501/-Users-afurculita-Developer-workspace/669f078a-2f9a-4369-9078-9bef71cddd77/scratchpad/ask-composer/`.
Final message: report, at most 300 words (what each variant does, what you checked, open questions).

## CONTEXT ECONOMICS
Grep and offset for big files; montages not single shots; batch tool calls; stop when done holds.

## Addendum (founder, 16:08): New Tab, ⌘T, a palette in the middle; more creative; very user friendly

"All these should apply somehow to New Tab too. Consider also opening a new tab when pressing New Tab.
Consider also command palette in the middle of the page. Be more creative. Be very user friendly. Very."

Add to the page a second switch, **"Where you start"**, shown with every variant:
- **N1. ⌘T opens a real tab** whose page *is* the composer: large, centred, warm; below it the Project's
  three lines and "Back after 3 days". Same `/`, `@`, model and mode as the bar.
- **N2. ⌘T opens a palette in the middle of the current page**: no tab is made until you choose; an address
  or a result opens a new tab; Esc leaves no empty tab behind. The page behind stays visible, dimmed.
- **N3. One centre for everything**: ⌘T, ⌘L and ⌘K open the same centred composer-palette, starting in a
  different place (⌘T: "in a new tab"; ⌘L: "this tab"; ⌘K: commands). A small "Opens in: new tab / this tab"
  toggle shows and changes where Enter goes.
Each with a one-line "good at / costs".

**Very user friendly** (apply to every variant):
- Before Enter, one quiet line always says exactly what Enter will do, in words: "Enter asks Lighthouse lenses
  · On this Mac · quick", "Enter opens lumen-encyclopedia.example in a new tab", "Enter makes a Scheduled Run".
- Empty field: three starting points from this Project's own things (not generic examples), plus the
  shortcut hints `/ Skill  @ add a page  ⇧↵ new line` in plain words.
- Nothing typed is ever lost: Esc keeps the draft; reopening shows "Your draft" first.
- Every chip says what it is in words and can be removed with one click or Backspace.
- Big, calm targets; no tiny icons without words; works with only the keyboard.

**More creative:** push past the obvious. Fold in the ideas the main session forwards to you later (from Fable
and Astra) as variants 7+ if they hold up. Keep "Done means" for everything new, including phone.
