# Page actions and the tab hover card: merged (2026-11-04)

Sources: `opus/proposal.md`, `fable/proposal.md`, `astra/proposal.md`. Brief: `BRIEF.md`.

## All three agree

1. **One list of page actions, written once.** Every surface draws from it, with the same words:
   Reading view · Keep this page · Split with… · Ask about this page · Summarise this page ·
   Arrange this page… An action that does not apply is left out, never greyed.
2. **Tab hover card** (Dia's idea, with words, not bare icons):
   ```
   ┌───────────────────────────────────────┐
   │ How the Fresnel lens let a lighthouse │
   │ lighthouse-heritage.org               │
   │ In Lighthouse lenses · not kept       │
   │  Keep    Split    Ask    More…        │
   └───────────────────────────────────────┘
   ```
   - Opens after ~500 ms of still hover, never while sweeping or dragging; Esc closes; keyboard: the
     tab's menu key opens the same list; phone: long-press opens it as a sheet.
   - Below the tab in Tab strip and One row; beside it in Vertical tabs and Sidebar only.
   - Status line: the space or Project, and kept or not ("Kept in Lighthouse lenses").
   - Banking tab: no Ask. Run tab: "A Run is working here · {task}" in the Run colour, with
     **View Run** · **Stop**. Hover reads nothing from the page and sends nothing anywhere.
   - More… opens the full page-actions list for that tab.
3. **Chat (Ask) knows the same list.** "Make this easier to read" opens Reading view at once, with
   **Undo**. Actions that keep or send something (Keep, Summarise, Arrange) show a button and wait for a
   press. An answer offers an action only when the action answers the question; no suggestion rows.
   The card's Ask puts that page into the address bar as "About: {title}"; nothing is sent until you
   press Return.
4. **Answers off:** Ask, Summarise and Arrange disappear everywhere, with no explanation of the gap.
   Reading view, Keep, Split and Glance stay. Banking: Keep and Split only.

## Where they differ: what is on screen at rest

| | Opus | Fable | Astra |
|---|---|---|---|
| At rest | The Reading view chip keeps its word until used once or "Not on this site" | Nothing new; the book icon only | A labelled **Page** menu beside the address, in every layout |
| Where the full list lives | A "This page" section in the lock menu, right-click, ⌘K, the card | A "This page" row under the address bar when you click into it, right-click, ⌘K, the card | The Page menu, ⌘K, the card |
| The blog-post moment | He still sees the words "Reading view" | He sees "This page · Reading view" the first time he clicks the address bar | He sees "Page" and clicks it: "Reading view: read this page in a simpler layout" |
| Golden rule | Bends ADR-0034 item 20 (a word that stays) | Keeps it fully | A structural menu, not a nudge, so item 20 holds; one more word at rest |

Rejected by at least two: the lock menu as the home for actions (the lock is about the site's identity
and permissions; people don't look there for actions), repeating the Reading view offer, a side panel
just to list actions, suggestion chips in answers, and Pin on the card (Dunton has no tab pins).

## Recommendation

**Astra's Page menu**, fed by the one list. It is the only option that answers "what can I do with this
page?" for every action, not just Reading view, without waiting for a click elsewhere. It is one word
at rest, the same in all four layouts, and it never changes, so it is not a "try this". The book icon
stays as the one-click Reading view toggle.
