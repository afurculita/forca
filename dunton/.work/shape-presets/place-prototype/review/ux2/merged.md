# UX review round 2: merged (2026-11-05)

Sources: `opus/review.md` (system), `fable-firsttime/review.md` (cold first time), `fable-craft/review.md`
(visual craft), `astra/review.md` (cold read). Item IDs below are what the builders cite.
Owner: **U** = builder U (menus, Settings, onboarding, address bar, words, visual polish);
**P** = builder P (Places, Project page, Library, Runs). Nobody edits the other's files.

## Settled conflicts (builders follow these; do not reopen)

- **K1 "Not now" on onboarding 3 of 3:** before a choice, "Not now" is a quiet text button beside Back;
  once a radio is picked, the filled primary "Continue" appears. Still never blocks. (craft 2 + first 3)
- **K2 Stop:** one word, "Stop", in the Run bar, the tab card and the guide. Its toast says "Stopped.
  Its access ended." "Take over" stays. (first 5; Astra liked "End access", but one name wins)
- **K3 Reading view bar:** "Reading view · Article ▾ · Aa · Back to the page (Esc)". "Always on this
  site / Not for this site" move into Aa under a "This site" label; Look (size, paper, width) above them.
  Space and everywhere live in Settings › Sites behind "Other sites and spaces…". (craft 11 + first 6)
- **K4 Answers off in the address bar:** the decided rule stands (Ask vanishes from the bar, no line).
  The reason lives in ⌘K's off row with its "Open Settings" button. Flag to the founder. (first vs LOG)
- **K5 Reverse of Make Project:** "Make this a plain space…" (mirrors "Make this a Project…"). (Opus vs Astra)
- **K6 Site choices:** Settings › Sites holds everything about one site; Pages keeps only defaults.
  Lock menu link: "All sites: Settings › Sites". (Opus 6)

## Ranked list

| # | Fix | Who saw it | Size | Owner |
|---|---|---|---|---|
| 1 | **A Project can always be found again.** Library gets a "Projects" chip (In a space / Not in a space / Archived), each with "Open its page" and "Put it in a space…"; ⌘K finds Projects by name; Make-a-plain-space on a Project's only space says so and offers "Archive instead"; its sheet says "Its page leaves this space. Find it in Library › Projects." | Opus 1, 12; Astra 7 | L | P (Library, Project page) + U (⌘K row, the sheet in spaces.js, K5) |
| 2 | **Landing matches the promise.** After "Open Dunton" land in the imported space ("Your first space · Personal") holding the 9 tabs; toast "Your 9 tabs are here"; the bookmarks hint names the real way to Library. | first 1 | M | U |
| 3 | **Onboarding buttons and step 3.** K1; primary buttons in every onboarding sheet use the browser's magenta `--primary` pill (36px, same radius); phone: `.ob-sheet{max-height:calc(100dvh - 24px);overflow:auto}`, caption hidden under 720px, Back + primary on one row. | craft 1–3; first 3 | S | U |
| 4 | **The Reading view note closes** on any outside click and never shows in the same second as the Welcome toast. | first 2 | S | U |
| 5 | **One rule for "this needs a Project / needs a setting".** Page lists leave the action out; ⌘K shows the row with its reason and a button that is the way there; a shortcut that cannot act says once why ("General is a plain space. Make it a Project…"). ⌘D in a plain space offers "Make it a Project and keep this page", which finishes the Keep. | Opus 2; Astra 5 | M | U |
| 6 | **Switches mean what they say.** Every Settings switch governs every entry point (Library off removes it from the space menu and ⌘K; "Ask this space" off removes Ask from the bar). Agent Runs, Reading view defaults and Glance are stored per Profile; Personal → Work → Personal keeps them apart. Profile subtitle said once in the Settings nav, each page its own subtitle. | Astra 1, 2; craft 8 | M | U |
| 7 | **Address bar says what Enter does.** Two placeholders: "Search or type an address"; "Ask this space, search, or type an address" only where Ask works. The highlighted first suggestion row names the destination ("Ask this space" / "Search the web"); Enter does that. | Opus 9; Astra 4 | M | U |
| 8 | **Space menu fits.** The Profile half of the label opens Profiles; the menu shows the current space, its sub-spaces, three recent, then "All spaces…"; height capped to the window in all layouts; in Sidebar only it opens beside the column. | Opus 3 | M | U |
| 9 | **Keyboard and focus.** Menus: focus first row on open, arrows/Home/End move, Esc closes and returns focus to the opener. Sheets (Make Project, New space, Run start): focus the first field, Tab stays inside, focus returns on close; redraws never replace the focused control. Switch roles and checked state on the lock-menu toggles. | Opus 4; Astra 3, 12 | L | U (menus, sheets) + P (Run start, Run progress) |
| 10 | **Undo everywhere it can be.** Every reversible toast has Undo, plus the lasting place named ("Change it from the lock"). Deleting a kit, Dismiss on a proposal, removing a Connection, Forget arrangement get Undo; Instructions gets "Show dismissed". Toasts always bottom-centre; "Undo" bold, the second link regular. | Opus 5; craft 10 | S | U (toast system, kits) + P (Instructions, Connections) |
| 11 | **Make Project sheet tells the truth first.** Lead: "Your 4 tabs stay open. Pages enter this Project only when you choose Keep." Then a Now / After box, as Banking has. Button "Make it a Project". New space defaults to "Not inside a Project". | Astra 6; first 12; craft words | S | U |
| 12 | **Project page reads calm.** Instructions a plain list with "Edit"; each proposal one quiet line "Proposed: '…' · Adopt · Dismiss"; no pink wash or dotted box. The five parts (Skills, Connections, Runs, Files, Chats) in one row style, 44px, in one card. "Spaces: this one · Lens drawings" (hide with one space). | craft 6, 7; first 4 | M | P |
| 13 | **Runs say exactly what they do.** K2 Stop; Full access line "Continues within the access shown here", remaining approvals listed; "Reads 6 pages" opens the list before Start. Banking rows: title "Choose rows for this Run", button "Use these rows on this Mac", count shown. "Runs are off. Turn on Agent Runs in Settings." | first 5, 11; Astra 8, 9 | M | P |
| 14 | **Library search never says "nothing" when something matches** under another chip: a results summary with counts and links. Downloads and History become chips in the Library panel; Expand turns the family into one tab; Browser menu rows all open the same panel. | Astra 10; Opus 7 | M | P |
| 15 | **Dark mode leftovers.** Run bar and its Appearance preview use `--status-ground/--status-ink`; the "This page" suggestions use `--pop` / `--raised`. | craft 4, 5 | S | P (run bar) + U (suggestions, Settings preview) |
| 16 | **One accent at rest.** Reading view chip at rest: grey outline, book icon; magenta only while on. New tab search ring only on focus. The pin replaces the chip once used, never both. Space label in every layout: space first, then Profile; the dot before the space name. | craft 9; first 10; Opus 10 | S | U |
| 17 | **Settings words and shape.** "Shape" → "Kits and pins"; one toast "Saved the kit 'X'." with Undo and "Edit in Settings"; Answers "3 of 4 on" names the four or goes; "service" everywhere (not provider); Layout one row + "Different for this space…"; "Clients" group heading only when a group has 2+ (same small caps as SPACES). | Opus 11; first 8, 11; craft | S | U |
| 18 | **Phone.** Tab actions a compact bottom sheet with Close; narrow layouts collapse the column; Project rows put the date under the title; New tab icons in a 4-column grid; menu sub-lines cut to one line ("Pick a kit"). | Astra 11; craft 12 | M | U (shell, menus) + P (Project rows) |

## Words (U unless the surface is P's)

- "Keep it on" → "Go on remembering"; "Keep it in Personal" → "Leave it in Personal"; "Keep Research" (nothing changed) → "Done". ("Keep" means saving only.)
- Palette: one name "Find anything (⌘K)"; placeholder "A page, a space, or something to do…".
- "Choose existing…" (sign-in sheet) → "Another Profile…".
- "Skip to the last question" → "Skip the setup".
- "A folder on the space label" → "A dot on the space label".
- "Not on this site" → "Not for this site".
- "Start fresh" (re-entry) → "Continue without reopening tabs".
- "Same as Thesis" → "Follow Thesis's setup".
- "Made" Library chip → "Made by Runs" (P).
- Toast "Kept in Lighthouse lenses. Undo Library" → "Kept in Lighthouse lenses · Undo · Open Library".

## Keep (all four agree on the spirit)

The harbour onboarding with editable summary rows; the Run start card and Run bar; the lock menu's
teaching lines; sheets that say what stays and what goes; "Back after 3 days"; the cream + one magenta +
lavender-for-Runs palette; ⌘K off rows with a reason and a way there; the tab hover card in all layouts.

## Process notes (cost)

Reviewers re-shot because the montages were stale and too small: next round, stamp the build number on
montages, shoot 2×2 window-only at 1960px, and give the prototype a `?step=<id>` hook.
