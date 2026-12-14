# 15 · Splits and layout · Opus variants

## What the current design gets wrong
Covers the sitemap page and Fable's A–C set.

1. Every pane is an equal column that is always visible. At 1440 px, three equal columns get about 330 px each, and desktop pages wrap one word per line (Fable's three-pane states) · Aesthetic–usability effect, Fitts · sitemap Claude Design prompt, "Two- and three-pane arrangements at a realistic window size".
2. A cross-space attempt is designed as a refusal plus a second step ("Open a new Window"). The hard rule only forbids a mixed split; it does not forbid doing what the person asked · Peak-end rule, Postel's law · State brief "Identity and route", required state "Cross-space comparison".
3. Shortcuts break browser muscle memory. ⌥⌘←/→ moves pane focus, but in Chrome it means previous/next tab, and ⌘Z reopens a closed pane where every browser uses ⌘⇧T · Jakob's Law · Fable "Keys".
4. Narrow mode is all or nothing: two panes, or a paused split. Nothing sits between "two unusable pages" and "one View" · Prägnanz, Doherty threshold · required state "Narrow / reflow".
5. A split is always one tab pair. A reference page (the Thread, the KYC PDF) must be split again for every page you check against it · Fitts (repeated travel), Hick · sitemap Audience: "a document and its source".
6. "Which pane does the address apply to" gets one answer per pane, or a moving bar. No answer shows the shape of the layout and the live slot in one glance · Jakob's Law (one omnibox) · State brief "Focus / accessibility".

## Shared answers (D, E, F)
- `⌘[` `⌘]` `⌘L` `⌘W` act on the focused pane. `⌘⇧T` reopens a closed pane in its old place. `⌥⌘←/→` stays "previous/next tab". Pane focus is `⌃⌥←/→` (and `⌃⌥1–3`). Swap or move is `⌃⌥⇧←/→`.
- One modifier: `⌥`-click a link or a tab opens it beside (VS Code "open to the side").
- The picker (`⌘\`) lists this space's Views first. Other spaces follow, each with its space, Profile mark and name, and the outcome "New Window". General · Studio is labelled "same Profile, separate space", so sharing sign-ins never reads as permission to share a split.
- Cross-space never stops at a refusal. Choosing the Lisbon listing opens a real second Window on the Personal Profile and tiles it beside this one in one step. Each Window has its own frame, space and Profile. The new one says why in one line and offers **Put back**.
- Saving is said once, in each split menu: "belongs to this Window on this Mac, comes back after a restart, never saved to the Project." No named layouts.
- Divider: 12–16 px hit area, snaps at ⅓ · ½ · ⅔ with a mono readout, `⌥` skips snapping, double-click resets. Keyboard: arrows move it 2%, `⇧` jumps between snaps, `Enter` resets.
- Restore puts the layout back only in the same space. The lost form text (`DN.lastSession.lost`) is explained inside its pane, with Reload.
- "Open a copy in another space" lists every other space with its Profile (Halden SSO shows its lock). The copy loads fresh in a new tiled Window.

## Variants
### D · Lean (`d-lean.html`)
- Idea in one sentence: the focused page gets the room (64%); the other leans back, fitted so it keeps its desktop layout; when there is no room, it folds to a 46 px spine at the edge.
- Borrows from / beats: Chrome split view (one omnibox, a split is one tab), Arc's split, accordion panels.
  - Beats Fable A, B and C on three pages: two readable pages plus one spine, not three 330 px columns.
  - Beats them at 960 px: a one-click spine plus "Show both at half width", not a pause.
  - The address field has a live pane map: the layout's shape, with the slot it drives filled in, plus the words "left page".
- Fixes: 1, 3, 4, 6.
- Trade-off: widths move when focus moves (a 440 ms morph). People who dislike that pick "Room goes to: Stays put", or just drag the divider. Fitted text is 80% size (`⌘0` gives actual size). Back on the unfocused page is two steps. The divider resizes two pages only; three pages follow focus.
- Keys: `⌘\` open beside (picker) · `⌥`-click link or tab · drag a tab onto the left or right half of the page · `⌃⌥←/→`, `⌃⌥1–3` focus · `⌃⌥⇧←/→` swap · `⌃⌥=` follow focus ↔ stay put · `⌘⇧\` separate into tabs · `⌘0` `⌘-` `⌘+` zoom of the focused page · `⌘W` / `⌘⇧T` · `⌘[` `⌘]` `⌘L` · `⌥⌘←/→` tabs · `Esc`.
- States: split · make (single View + picker + landing ghost) · resize · menu (room, swap, own tab, separate, copy to a space, close, saving line) · three (one folded) · Thread beside Onfido · cross-space tiled · closed with Reopen · restored. Narrow: fold + toast.

### E · Margin (`e-margin.html`)
- Idea in one sentence: the main page keeps the whole browser, and a glass margin docks a reference page beside it (or a small stack, or two pages top and bottom) that stays while you switch tabs.
- Borrows from / beats: Vivaldi web panels and Edge's sidebar (they persist across tabs), and VS Code's second editor group.
  - Beats those because the margin holds a real page in the same space, with history, swap, and "open as a main tab".
  - Beats Fable on "a document and its source": the Thread stays beside Onfido, then beside Persona, with no new split.
  - The empty margin is itself the picker.
  - At 960 px both still fit (560 + 394 px); below that, the margin opens over the page.
- Fixes: 2, 3, 4, 5, 6.
- Trade-off: two roles to learn (main and margin) and two address bars. A wide 50 · 50 compare (Figma + Persona) works with the Half snap, but it is not the natural shape.
- Keys: `⌘\` show or hide the margin (the picker if it is empty) · `⇧⌘\` open in the margin · `⌥`-click a link or tab sends it to the other side · `⌃⌥←/→` main ↔ margin · `⌃⌥↑/↓` top ↔ bottom · `⌃⌥1–4` margin page N · `⌃⌥⇧←/→` swap with main · `⌘W` / `⌘⇧T` · `⌘[` `⌘]` `⌘L` · divider keys as shared.
- States: margin (Onfido + Thread) · make (the margin as picker) · resize (Figma + Persona at Half) · three (top and bottom) · switching tabs keeps the margin (with "Hide it on other tabs") · menu (swap, main tab, divide, side, width, tab rule, copy, saving line) · cross-space tiled · closed with Reopen · restored. Narrow: squeezed at 960 px, over the page below about 930 px.

### F · Columns (`f-columns.html`)
- Idea in one sentence: each column is a small browser with its own tabs, back, forward and address; the divider cuts through the chrome as well as the page; the lit column is the one your keys drive; and no column goes under 480 px (a third page joins a column's tabs instead).
- Borrows from / beats: VS Code editor groups, Edge split screen.
  - Beats Fable A's per-pane bars with per-column tab stacks: three Views, two readable columns, one click apart.
  - Tabs drag between columns. Drop zones name the result, including "No room for another column".
  - At 960 px the columns join into one and keep every tab, with "Side by side" one click away.
  - The focused column is lit with the chrome zone's wash (the brand's own orientation device), not an edge bar.
- Fixes: 1, 2, 3, 4, 6.
- Trade-off: chrome repeats per column (80 px each). It is the most power-user shape. It also drops the single window-wide tab strip, and with it the habit of "all my tabs in one row".
- Keys: `⌘\` open beside (a new column if it fits, else the next column's tabs) · `⌥`-click link or tab · drag a tab to a column, or to a page edge for a new column · `⌃⌥←/→`, `⌃⌥1–3` focus · `⌃⌥⇧←/→` move the tab to the next column · `⌃⌥=` equal widths · `⌥⌘←/→` tabs within the column · `⌘W` / `⌘⇧T` · `⌘[` `⌘]` `⌘L`.
- States: two columns · make (drag a tab to the edge) · resize (at the 480 px limit) · three pages in two columns, with "Use 3 columns anyway" · Thread beside Onfido · column menu (move, swap, equal, join, copy, saving line) · cross-space tiled · closed with Reopen · restored. Narrow: joined, with "Side by side".

## Prototype notes
- Chrome keeps `⌘W`, `⌘⇧T` and `⌘L` for itself, so those keys do nothing in the prototypes. Every one of those actions also has a button or menu item.
- Kit gap: `sites.js` pages are fixed-width, but real sites adapt to narrow widths. `_shared-opus.css` gives them their narrow layout with container queries, raised above the kit's later-injected CSS. The kit also lacks Onfido, Thread, PDF, Linear and form pages; they live in `_shared-opus.js`.

## My pick
D should win. It keeps the model everyone already has from Chrome: one strip, one address bar, and a split is a tab. It fixes the real failure at the root: room follows attention, the other page keeps its layout through fitting, and when there is no room a page folds to the edge instead of breaking. One mechanism handles three pages at 1440 px and two pages at 960 px. D should steal two ideas. From E, the margin as a "keep beside" pin for Threads and PDFs, so a reference page survives tab switches. From F, the stack rule: when a third page would not fit, it joins as a tab, not a column.
