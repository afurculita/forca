# Fable: the hover card, "what can I do with this page", and the chat

Lens: a cold person on a blog post. What they notice, what feels calm, what makes them feel clever.

## 1. Pick

- **Hover card:** title, site, one state line, four plain-word buttons. Same card on every tab, the current one included, so there is one thing to learn.
- **"What can I do":** one short list called **This page**, in the three places a cold person already reaches: the address bar when clicked into, the right-click menu on the page, and the tab's hover card. ⌘K shows the same words. Nothing new at rest.
- **Chat:** the chat knows the This page list and can do any item; each is reported as one line with Undo. The hover card's Ask button is a way into the address bar.
- Answers off: the list keeps its local items (Reading view, Keep, Split); Ask and the chat items are simply absent. No "turn on Answers" line.
- The founder's moment ends on his first click into the address bar: "This page · Reading view · Keep · Split · Ask about it".

## 2. Hover card

A cold person wants two things from a tab they are not on: "which one is this?" and "do the thing without switching". That is a title, a site, and a few buttons. No thumbnail: loud, and the title already answers.

```text
┌────────────────────────────────────┐
│ Why stepped lenses are lighter     │
│ lighthouse-heritage.org            │
│ Reading view · in Lighthouse lenses│
│ [Keep]  [Split]  [Ask]  [Close]    │
└────────────────────────────────────┘
```

Only the state line and buttons change by tab kind:

| Tab | State line | Buttons |
| --- | --- | --- |
| Plain (current or not) | none | Keep · Split · Ask · Close |
| Reading view on | "Reading view" | same |
| Already kept | "Kept · in Library" | Split · Ask · Close |
| In a Project space | "In Lighthouse lenses"; Keep reads "Keep in Lighthouse lenses" | same |
| Banking | "Banking · answers off" | Keep · Split · Close |
| A Run is working here | "A Run is working here · Comparing prices", in the Run colour | Watch · Stop |

**Timing.** 600 ms after the pointer rests; gone the moment it leaves tab and card. Never during a drag or while a menu is open. Sliding along the tab list moves the card with no new delay, like tooltips.

**Where.** Tab strip and One row: below the tab. Vertical tabs and Sidebar only: to the right. Never over another tab.

**Keyboard.** Arrow keys move between tabs and show the card after the same delay; Tab enters its buttons; Esc closes.

**Phone.** Long-press a tab in the tab grid opens the same card as a bottom sheet. Same words, same order.

## 3. Page actions

Offer-once is right for calm and wrong only when it is the *only* door. The fix is not a second nudge; it is predictable doors.

**A — the lock menu grows a This page section.** Calm, but nobody clicks a lock to find features.

**B — a page-menu button at the end of the address** (Safari's page menu). Found by the curious, but one more resting icon, and a wordless icon is a mystery for a week.

**C — the address bar on focus.** Click into the address (to copy the URL, to ask) and one quiet row appears under it: **This page · Reading view · Keep · Split · Ask about it**. Nothing at rest; it shows at the moment a person reaches.

**D — right-click the page.** The context menu starts with a This page section. Right-click is how cold people explore every browser.

**Pick: C and D, same words, plus the hover card and ⌘K.** One list drawn in four places, not four features. Learn it once, recognise it everywhere, feel clever.

**Golden rule.** Nothing is added at rest; the book icon stays the only resting signal. No badge, toast or try-this: the row appears only on a click made for the person's own reason. The offer still shows once; the list is where it lives after.

**Where the moment ends better.** On the blog post, offer missed, he clicks the address bar for any reason and sees "This page · Reading view". Or right-clicks the article and sees it first. One click, nothing shouted.

**Items.** Reading view (when the page has one), Keep this page, Split with…, Ask about this page, Summarise this page. "Arrange this page" stays the book icon's own choice when no layout fits; Glance stays on links; "Save as a Skill" belongs to a receipt, not a page.

**Other browsers.** Safari: Reader in the bar, right; hidden behind "aA", wrong. Arc: one command bar, right; found only by shortcut, wrong. Dia: actions by the tab, right; wordless icons, wrong. Edge: a pile of resting icons, not calm. Chrome: Reading mode behind a side-panel chevron, where nobody looks.

## 4. Chat

Ask is typed in the address bar, so the This page row already sits under the question as you type: chat and actions in one place.

- **The chat does the list.** "Make this easier to read" opens Reading view; the answer says "Opened Reading view · Undo". Same for Keep, Split, Summarise. Only list items, same words; nothing hidden behind the model.
- **An action in reply only.** An answer about a long page may end "Reading view would help here · Open". A reply to a question is not a try-this.
- **Hover card Ask** focuses the address bar with a chip "About: Why stepped lenses are lighter". "About this page · not kept" stays; the row sits above it.

**Answers off.** No Ask, no Summarise, no chip. The row still says Reading view · Keep · Split; nothing explains what is missing. Banking: Keep · Split only.

## 5. Words

- Header: **This page**
- Items: **Reading view** · **Keep this page** (Project: **Keep in Lighthouse lenses**) · **Split with…** · **Ask about this page** · **Summarise this page**
- Card buttons: **Keep** · **Split** · **Ask** · **Close**; Run tab: **Watch** · **Stop**
- State lines: **Reading view** · **Kept · in Library** · **In Lighthouse lenses** · **Banking · answers off** · **A Run is working here · Comparing prices**
- Chat reply: **Opened Reading view · Undo**

## 6. Risks / rejected

- Risk: a card on every tab nags if fast; 600 ms and none during drag. Test it.
- Risk: the row competes with address suggestions; one line, above them, always.
- Rejected: a thumbnail on the card (loud; the title answers).
- Rejected: a resting page-menu icon (a second mystery beside the book).
- Rejected: re-offering Reading view later (breaks "once"; the list makes it unneeded).
- Rejected: Dia's icon-only buttons; words for the first week.
