# Port: New Tab and the one-line box into the place prototype (2026-11-06)

Founder: "I like how New Tab behaves, implement it into our one prototype. Document it well." The prototype is
the place prototype: `/Users/afurculita/Developer/dunton/.work/shape-presets/place-prototype/`
(published as https://claude.ai/artifact/WLoU8vbh2sU8U25ufipNBc). You are the only builder there.

## Source of truth
`/Users/afurculita/Developer/dunton/.work/ask-composer/compare/index.html`, the page the founder approved
(read by grep/offset). Take its **variant 9** box, **N1/N2/N4** with the **first-time question**, **same box
for ⌘L and ⌘K**, **Enter sends + the ⇧Enter tip**, the **"/ for Skills" tip**, and **"Chat about this page"**
(side panel, Floating, Open in a new tab; default "lies over the page"). Copy its words exactly. Decisions:
`/Users/afurculita/Developer/dunton/docs/decisions/LOG.md`, the newest `### 2026-11-05` bullets (grep "Chat"
everywhere", "one line", "New Tab", "Where you type").

## Rules (hard)
- **At rest = one line.** The empty box shows its field and "Chat, search or type an address", nothing else.
  Each other part appears only at its moment (`/`, `@`, typing, More…). One tip at a time.
- **No layout shifts.** Nothing behind the box or the page chat moves (except the page chat's "makes room" if you
  include that switch in Settings; default "lies over").
- **"Chat" everywhere**: rename every on-screen "Ask" for this feature across the prototype, including the
  address placeholders, "Ask this space", ⌘K rows, the "This page" list, the tab hover card, Settings
  "Answers" → "Chat" (and its rows), and the onboarding's Answers question (its words become "Chat"). Keep
  Run modes "Ask first / Full access" as they are (a different meaning). Keep the place "Chats".
- **New Tab** keeps its name. The first ⌘T asks once (three mini-screens); the setting lives in Settings as
  "When I open a new tab:" with the three sentences from the source.
- Prototype keys: Chrome keeps ⌘T/⌘L/⌘K, so wire ⌃T/⌃L/⌃K/⌃E as the page's own keys and also make the
  existing buttons/guide steps open each state. Use what the prototype already does if it already solved this.
- Extend through hooks (`hook`, `ACT`, `TOASTS`, `STEPS.push`); new code in `more/newtab.js` + `more/newtab.css`.
  Remove or replace the old New Tab and address-bar Ask parts it supersedes, so there are not two ways that
  disagree. Keep Places, moving between spaces, the 18 UX fixes and onboarding working.
- Banned on screen: AI, Steward, Persona, Agents (allowed "Agent Runs", "Outside agents"), Thread, Sweep,
  Connectors, magic, workspace, Reader mode, "tools" for setup items. Sample sites fictional in name, words and
  look; dates match weekdays (today in the prototype is Wed 4 Nov 2026).
- Add guide steps under a "New Tab and Chat" group, each landing on one moment: first ⌘T question; each of
  N1/N2/N4; the one-line box; typing with the Enter line; `/` Skills; `@` pages; More…; ⌘L same box; ⌘K
  commands; the ⇧Enter tip; Chat about this page in each placement.
- Don't commit; don't edit docs (a writer is documenting it in parallel).

## Done means
Headless Playwright (from /Users/afurculita/Developer/dunton; reuse `scratchpad/build-p2/` or `build-w/`
drivers): every guide step in all four layouts, light and dark, plus 390×844 phone: no page errors, no
sideways scroll, no banned words (add leftover "Ask" for this feature as banned), no layout shift (measure tab
list, page and address box before/after opening and growing the box), empty box no taller than one line.
Side-by-side montages of each ported state against the source page's matching state; fix differences once.
Final message: report, at most 300 words: what you ported, what you replaced, files changed, anything the
founder should confirm.
Scratch: `/private/tmp/claude-501/-Users-afurculita-Developer-workspace/669f078a-2f9a-4369-9078-9bef71cddd77/scratchpad/port-nt/`.

## CONTEXT ECONOMICS
Grep and offset for big files; montages not single shots; batch tool calls; start long suites in the background
with one wait; stop when done holds.
