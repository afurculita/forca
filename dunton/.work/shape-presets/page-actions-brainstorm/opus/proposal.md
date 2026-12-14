# Opus: tab hover card and "what can I do with this page?"

Lens: interaction design and the system.

## 1. Pick

- **One list, many doors.** Each page action is written down once (when it applies, label, key). The site menu, the right-click menu, ⌘K, address-bar typing, the hover card and Ask all read that list. New actions need no new chrome.
- **Hover card:** title, domain, one status line, then **Keep · Split · Ask · More**. More opens that tab's "This page" list.
- **What can I do:** the lock opens **This page** (actions above the helper switches). The Reading view chip shows the *word* until used once or refused.
- **Chat:** Ask can do any listed action. View changes happen at once with Undo. Keeping or sending becomes a button you press.
- **Answers off:** Ask goes. Every other door works, and typing "read" still finds Reading view.

## 2. Hover card

```text
                  ┌──────────────────────────────┐
 [Stepped gab…] → │ Why are stepped gables Dutch?│
                  │ lighthouse-lenses.org        │
                  │ Harbor Co. · kept            │  ← only if true
                  │  Keep   Split   Ask    ···   │
                  └──────────────────────────────┘
```

A button that does not apply is left out, not greyed. The others keep their order.

| Tab | Status line | Buttons |
| --- | --- | --- |
| Current | none | Keep · Split with… · Ask about this page · More |
| Not current | "Not looked at for 2 h" | Keep · Open beside this page · Ask about this tab (you stay put) · More |
| Project space | "Harbor Co. · kept" | Keep in Knowledge (filled when kept) · Split · Ask Harbor Co. · More |
| Banking | "Banking" | Split · More |
| Run working in it | "A Run is working here · step 3 of 7", stripe in your Run colour | Go to the Run · Stop the Run (nothing that could disturb it) |

**Timing.** Opens after a 500 ms rest, not while sweeping across tabs; once one is open, neighbours open at once. Closes 150 ms after leaving tab and card (safe path between). Never during a drag, with a menu open, or on a tab just clicked.

**Layouts.** Tab strip, One row: below the tab. Vertical tabs, Sidebar only: right of the row (collapsed sidebar: only while peeked). One row cuts titles shortest, so the card helps most there.

**Keyboard.** A focused tab opens its card after the same delay; ↓ or → enters the buttons; Esc returns. The status line is the tab's spoken description. The tab's right-click menu holds the same buttons, so nothing lives only in the card.

**Phone.** Long-press a tab in the switcher. The same card opens as a sheet, with labels written out.

## 3. Page actions

**A. Named until known.** Today the note shows once, then only the book icon is left. Miss the note and you lose the word. New rule: *explained once, named until known*. The note still pops up once. The chip reads "Reading view" in words on every eligible page until you open it once or press "Not on this site".

**B. "This page" in the lock menu.** A top section lists only what this page has, each with its key. The helper switches and "Connection is secure" stay below.

**C. The same list, first in other places:** at the top of the page's right-click menu, and first in ⌘K when nothing is typed yet.

**D. Type it.** In the address bar, "read", "split" or "keep" shows that action as a row above the Ask row.

**Pick: A + B; C and D come free.** A fixes the helper that matters on arrival. B gives every action a home you can name ("click the lock").

**Golden rule.** Nothing new rests on the page. The only change is a word in the chip, and it goes once you know it. It is the control's own name, not a badge, toast or "try this". Menus list only what applies here.

**The founder's blog post, replayed.** The chip by the address reads "Reading view", even if the note was missed elsewhere. The lock, a right-click, or the tab's More each show "Reading view ⇧⌘R" first. Typing "read" finds it. You cannot land on the post without seeing the word.

**Other browsers.**

- **Safari:** the Reader button was right; Safari 18 moved it into a page menu and people lost it.
- **Arc:** strong command bar, if you know what to ask.
- **Dia:** cheap hover card; but chat is the only full door.
- **Edge:** icon per feature: seen, but crowded and unexplained.
- **Chrome:** side panel is one list (good), but heavy.

## 4. Chat

- **Ask knows the list** for the page or tab it is about.
- **View changes, it just does them.** "Make this easier to read" → "Turned on Reading view. Undo · Always on this site". Same for Glance and Split.
- **Keeping or sending, it shows a button and waits.** Keep this page, Arrange this page (a Run) and Summarise are this kind. Ask never keeps anything quietly.
- **An answer offers an action only when that answers the question.** No standing tips.
- **The hover card's Ask** opens "Ask about ‹tab title›". For a tab that is not current, the answer opens beside the page you are on. Pick several tabs with ⌘-click and the card says "3 tabs · Ask about these".
- **Answers off:** no Ask button, no Summarise, no Arrange this page. A sentence in the address bar is just a search. Keyword typing, the lock, right-click, ⌘K and the hover card all still work. The list never depends on the chat.

## 5. Words

Besides those above: This page · Read it this way · Not on this site · Open in a Glance · Summarise this page · Kept · Always on this site. Tooltip form: "Reading view ⇧⌘R" (Safari's key).

## 6. Risks and rejected

- **Risk:** the word may nag someone who never wants Reading view. "Not on this site" or the Profile's Never ends it in one press.
- **Risk:** the lock menu now holds actions, switches and security. Fix the order (actions, switches, security) and keep it short.
- **Tension:** ADR-0034 item 20 bans "try this". I say a labelled chip is a name, not a prompt. Founder rules.
- **Tension:** with Answers off, is Arrange this page (a local Run) also gone? I assume yes.
- **Save as a Skill** stays on a Run's receipt. It is about a Run, not a page.
- **Rejected:** a resting row of action icons (Edge, Chrome). Heavy at rest.
- **Rejected:** greyed buttons, card thumbnails (noise, weight).
- **Rejected:** a tour or first-run tip. Breaks the golden rule.
