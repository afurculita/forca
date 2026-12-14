# Opus proposal: one line of spaces, three ways to move along it

## 1. Pick
- **Swipe:** a two-finger swipe over the browser frame (sidebar, tab strip or top row, never the page) moves one step along the current Profile's line of spaces. It never crosses a Profile.
- **One window per space:** a setting called **Windows** with three choices. Each choice decides how far one window can move along the line: everything, one Profile, or one space.
- **Overview:** **All spaces** shows every Profile's line, one row per Profile, in swipe order, inside the current window. You open it with a pinch-in, with ⌘⇧\, or from the end of the line.
- **The one model:** *Your spaces sit in a row, one row per Profile. Swiping walks the row. All spaces shows every row. A window shows one space at a time, and the Windows setting says how far it may walk.*

## 2. Swipe

**The line.** It is the current Profile's spaces, in the order of the space menu. You set that order by dragging cards in All spaces. Sub-spaces and a Project's second space sit on the line right after their parent or sibling: General, Lighthouse lenses, Lens drawings, Thesis, Thesis › Sources. Swiping is muscle memory over neighbours. Hiding sub-spaces under the parent would mean learning a second gesture. A vertical swipe is not free either, because it already scrolls the tab column.

**What you see.** The tabs slide with your fingers, 1:1, with a rubber-band feel. The tabs belong to the space, so the tabs move. Where the tabs slide depends on the layout:
- **Vertical tabs and Sidebar only:** the column slides.
- **Tab strip and One row:** the strip slides.

The page under the tabs crossfades to the next space's current tab. The space label shows three names: the previous name small and faded, the current name, and the next name with its colour wash and tab count, for example "Lens drawings · 2 tabs". When the next space is a Project, a small Project mark and a thin bracket join it to its sibling, so "Lighthouse lenses + Lens drawings" reads as one Project. If a Run is working in the next space, its name carries "Run working". Let go past halfway and you commit. Short of halfway, it springs back.

There are no dots. Dots stop working past about eight spaces. Names work at 30.

**Edges.**
- **End of the line:** the swipe resists, and a card shows "Last space in Personal" with a button **All spaces**. It never wraps round, because wrapping hides where the edge is.
- **Profile boundary:** a hard stop, the same card. One swipe must never quietly move you from Personal sign-ins to Work sign-ins. Arc gets this wrong: it allows a Profile per space, and its swipe crosses Profiles with only a colour change.
- **Banking:** it is its own Profile, so it is never on anyone's line. You reach it only from All spaces, the space menu or ⌘K, and it asks for Touch ID when locked.

**Per layout.** One rule covers all four: swipe on the browser frame, not on the page. The page's own two-finger swipe stays Back and Forward. In Tab strip and One row, you swipe over the tab strip or the single top row.

**Keyboard.**
- ⌃1…⌃9: the first nine spaces on the current line.
- ⌘⌥← / ⌘⌥→: previous and next space. Arc uses these keys. Check for a clash with any tab keys we assign.
- ⌘⇧\: All spaces.
- Avoid ⌃← and ⌃→. macOS uses them by default to move between desktops.

**Phone width.** There is no hover, so swipe on the space-name row at the top of the tab sheet. Tap the name to open All spaces, which is the main switcher on phone.

**From 3 spaces to 30.** Swipe stays inside one Profile, so a line rarely passes about 12. Past nine spaces, ⌃number stops covering the line, and All spaces' "Find a space" field takes over.

## 3. Windows

Setting: **Windows**. One window is still one place, and the overview stays the same in every mode.

| Choice | How far one window walks | Swipe | Switching Profile |
|---|---|---|---|
| **One window for everything** | every Profile | moves along the current Profile's line | the same window changes Profile, and its frame gets a short Profile wash |
| **One window per Profile** *(my default)* | one Profile | moves along that line | brings that Profile's window forward, or opens it |
| **One window per space** | one space | off: it resists and shows "Each space has its own window · ⌘\` to cycle" | brings that Profile's last-used space window forward, or opens it |

Rules shared by all three modes:
- **A space shows in at most one window.** If you pick a space that is already open in another window, that window comes forward. You never get two copies of the same tabs.
- **Choosing a space the current window may not walk to** opens that space's window, or brings it forward. This is how "open a new window when I switch" falls out of the model.
- **Banking always gets its own window,** in every mode. The window locks when you are away.
- **Names:** the window title is "Space · Profile", for example "Thesis › Sources · Personal". Mission Control and the Window menu show it. The Window menu groups windows by Profile. ⌘\` cycles windows as macOS does.
- **⌘N** opens a new window on All spaces, so you pick where it goes.
- **Closing a space's last window closes nothing in the space.** Its tabs are kept, and its All spaces card says "No window". Reopening brings back its tabs and its window frame.
- **Changing the mode** leaves open windows alone. The new rule applies to the next switch.

**Middle ground and default:** one window per Profile. Chrome and Safari both already tie a window to a Profile, and our Profiles keep sign-ins apart. It matches the founder's "work in a window and swap between projects". The projects he swaps between are in the same Profile.

## 4. Overview: All spaces

**Opening it:** pinch-in over the browser frame, ⌘⇧\, the **All spaces** row at the top of the space menu, the end-of-line card, ⌘K "All spaces", or a new window. It fills the current window, as Safari's tab overview does. It is not a separate window. Esc or a pinch-out returns you to where you were.

**Layout.** One row per Profile, in the space menu's Profile order. Each row starts with the Profile name and a short count, for example "Personal · 6 spaces". Cards run left to right in swipe order, so the overview teaches the swipe.
- A Project's spaces share one band under their cards, labelled with the Project name.
- A sub-space card sits right after its parent. It is narrower and starts with "›".
- A **New space** card ends each row.
- The Banking row has one locked card: no thumbnail, a lock and "Locked".

**What each card shows at rest:**
- a small picture of the current tab
- the space name and its colour edge
- a Project mark, if it is a Project
- the tab count
- "Run working" in the status colour, if a Run is working there
- "Changed since you were here", shown only when a page in it changed
- "In another window" or "No window", where it applies

On hover, the card adds the top three tab titles. Nothing else appears until you ask, which keeps to the golden rule.

**From 3 spaces to 30.**
- With 3 spaces: one row of large cards.
- Past about 12: cards shrink to compact tiles with name and marks, and no picture.
- Over the whole overview, a **Find a space** field takes typing at once. Arrows move between cards. Return opens one.
- A Profile row folds with a click on its name. Folding is remembered.

**Actions:**
- **Click or Return:** go there. It moves inside the window's reach, or brings forward or opens another window.
- **⌘click:** open in a new window.
- **Drag within a row:** reorders the swipe line.
- **Drag to another row:** refused, and the tile shows "Spaces can't change Profile". Sign-ins don't travel.
- **Right-click:** Open in new window · Rename… · Make this a Project… · Set up this space… · Archive.

**How it differs from the other two pages:**
- Library is *things you kept*, across one Profile.
- The Project page is *what one Project remembers*.
- All spaces is *where you work*: places, not things. It never lists pages, files or chats.

## 5. Words
- **All spaces** (overview title, menu row, ⌘K entry), ⌘⇧\
- **Find a space** (overview field)
- **New space** ⌃⇧N (card and menu)
- **Last space in Personal** (edge card), button **All spaces**
- **Run working** · **Changed since you were here** · **In another window** · **No window** · **Locked**
- **Spaces can't change Profile** (refused drag)
- Settings › **Windows**: **One window for everything** · **One window per Profile** · **One window per space**
- **Each space has its own window · ⌘\` to cycle** (swipe in per-space mode)
- Right-click: **Open in new window** · **Rename…** · **Make this a Project…** · **Set up this space…** · **Archive**
- Window title: **{Space} · {Profile}**

## 6. Rejected and risks
- **Rejected:** swipe that crosses Profiles. Fast, but it posts from the wrong sign-in (Arc's flaw).
- **Rejected:** wrap-around at the end of the line. You lose the sense of where you are.
- **Rejected:** dots for position (Arc). They stop working at about 8 spaces. Names scale.
- **Rejected:** a vertical swipe into sub-spaces. It fights the tab column's scroll.
- **Rejected:** swipe that brings other windows forward in per-space mode. Windows jumping about feels like Mission Control lag.
- **Rejected:** an overview as its own window or a Mission Control-only answer. It splits one place across two.
- **Rejected:** Edge-style workspaces as a fourth idea. A space already is one.
- **Rejected:** a Stage Manager-style "recent stack". Good for two things side by side, but it has no stable order to swipe.
- **Risk:** ⌘⌥←/→ may clash with tab keys. Check before building.
- **Risk:** "Changed since you were here" needs a cheap, honest change signal. If we can't get one, drop the line.
- **Risk:** swipe detection over a thin tab strip (Tab strip, One row) may misfire against horizontal tab scrolling. Test with real trackpads.
- **Risk:** the "at most one window per space" rule surprises people who expect ⌘N to copy a window.

## 7. Two questions for the founder
1. **Default Windows setting:** **One window per Profile** (Work and Personal never share a window; swipe stays inside one) or **One window for everything** (Arc-like; one window changes Profile when you pick a space from another Profile)?
2. **At a Profile's last space:** **hard stop** (the swipe only ever stays inside one Profile; you cross through All spaces) or **cross on a second, deliberate swipe** (a "Continue to Work ›" card, then a second swipe enters Work with a full-frame Profile wash)?
