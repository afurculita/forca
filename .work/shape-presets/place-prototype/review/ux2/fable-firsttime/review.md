## UX review 2 — Fable, cold first-time lens

Driven with headless Playwright (onboarding end to end, then every guide step in order, plus wandering: space label, address bar, lock, ···, right-click, tab hover, three layouts). Shots and montages in `/private/tmp/claude-501/-Users-afurculita-Developer-workspace/669f078a-2f9a-4369-9078-9bef71cddd77/scratchpad/ux2-fable/` (`m-ob-a.png`, `m-ob-b.png`, `m-01.png` … `m-21.png`, `m-layouts.png`). Not checked: phone, Vertical tabs beyond the existing montage.

### Verdict
- The onboarding is calm and honest, and the deeper surfaces (Runs, Banking, Glance, the lock menu, Reading view layouts) say plainly what will happen. A cold person can follow them.
- The first minute after "Open Dunton" is the weakest moment: what was promised ("your first space", 9 tabs) is not what lands, and the Reading view note then sits open over everything you try next.
- Most refusals are words: two names for one thing (End access / Stop; service / provider; Find a command / "What do you need?"), one name for two things (a Project and its own space), and settings that read like homework.

### Improvements (ranked)

1. **Landing after "Open Dunton" (all layouts).** Summary said "9 tabs in your first space"; the window opens on "Lighthouse lenses · Personal" with 5 sample tabs, and the house labelled "your first space" never gets a name. The toast says bookmarks are "in Library (⌘K)", but ⌘K opens the palette. Fix: land in the imported space (named "Chrome · Personal" or "Your first space") holding the 9 tabs, toast "Your 9 tabs are here"; say "space menu › Library" or make ⌘K open Library pre-filtered. **M**
2. **The Reading view note never closes.** It stayed up while I opened the space menu, lock menu, ··· menu and Library (`closeFloating()` in `index.html` does not clear `readOfferOpen`); in Sidebar only it covers the tab list. Fix: any outside click closes it (still offered once per site); never show it in the same second as the Welcome toast. **S**
3. **Onboarding 3 of 3: the dark button says "Not now" before any choice.** A cold person reads the dark button as "Continue", clicks, and Answers is silently off (the only hint is 10 px of footnote). Fix: dark button reads "Continue without Answers"; "Not now" as the quiet text link. Still never blocks. **S**
4. **A Project and its own space share a name.** Project page "Lighthouse lenses" lists "Spaces: Lighthouse lenses · Lens drawings"; Thesis lists "Thesis · Thesis › Sources". "Is Thesis a space or a Project?" Fix: "Spaces: this one · Lens drawings" (hide the line with one space); in the space menu mark the row "Thesis · Project". **S**
5. **Stop has two names.** Run bar: "Take over · End access"; the decided tab card: "View Run · Stop"; guide: "End access stops it". Fix: Run bar "Pause · Stop"; Stop ends access too, say so once. **S**
6. **Reading view settings (step 3, Aa) are homework.** Three tabs (This site / This space / Everywhere "in force"), four radios ("Follow this space (now: Offer it)"), a rule to learn ("The most specific setting wins"), while the bar above already offers "Always use it on this site · Not on this site" — the same decision in two places. Fix: Aa holds Look only (size, paper, width); the bar keeps the two site buttons; space and everywhere live in Settings › Pages behind one link "Other sites and spaces…". **M**
7. **Security row "No answers here" with hint "Profile: on · This Project: on" under an off switch** reads as on; "Project" where the panel says "space". Fix: hint "Answers are on here" / "off here". **S**
8. **"Clients" in the Profiles list looks like a locked third Profile.** It is a group label for Work (`group: 'Clients'` in `index.html`), grey, no count. Fix: no group heading for a group of one; otherwise style it like SPACES / PROFILES. **S**
9. **The palette has three names:** ··· "Find a command", guide "Find anything", placeholder "What do you need? Try "remember" or "simple"". Nobody cold types "simple". Fix: one name "Find anything (⌘K)"; placeholder "A page, a space, or something to do…". **S**
10. **The pin doubles the chip** (step "pin"): "Reading view" chip plus a pinned book icon beside it — one control twice. Fix: the pin *is* the chip once used; never both. **S**
11. **Settings words that need decoding.** Answers: "What answers do · 3 of 4 on" (4 what?); Models: "plus a provider I add" vs onboarding's "plus a service for hard questions"; Appearance: three Layout rows "Every space / The Personal Profile / This space" with "Same as…" selects; the section "Shape" holds kits and pins; "Nothing is running. Runs need Agent Runs, in Settings" is a riddle. Fix: drop the count or name the four; one phrase "service"; Layout one row + "Different for this space…"; "Shape" → "Kits and pins"; "Runs are off. Turn on Agent Runs in Settings." **S–M**
12. **"Make this space a Project" is a paragraph** where Banking uses a Now / After box a cold person reads in a glance (the drawn alternative already has it). Fix: the two-column shape for Make Project. In "Add to this space", "Tasks · You wrote 2 to-dos" — where? add "in a note here"; "A Build item" → "from the Build kit". New space defaults "Inside: Lighthouse lenses"; a cold person expects top level — default "Not inside a Project". **S**

Conflict for the merger: with Answers off, the address bar says "Answers are off for this Profile. Turn them on in Settings › Answers." The 11-04 decision says Ask vanishes "with no explanation". The line is kinder; pick one.

### Words
- "End access" → "Stop"
- "Choose existing…" (sign-in sheet) → "Another Profile…"
- "What do you need? Try "remember" or "simple"" → "A page, a space, or something to do…"
- "plus a provider I add" → "plus a service for hard questions"
- "Shape" (Settings) → "Kits and pins"
- "Runs need Agent Runs, in Settings" → "Runs are off. Turn on Agent Runs in Settings."
- "Skip to the last question" → "Skip the setup" (keep the small text)
- "A folder on the space label" (kit sheet) → "A dot on the space label" (a dot is what shows)
- "Made" (Library chip) → "Made by Runs"
- "Not now" (dark onboarding button) → "Continue without Answers"

### Keep
- Import step: live counts, "You can go on", "Your Mac asks for your permission. You can say no", Change on every summary row.
- The Run start card (Reads / Uses / Model / Keeps; Ask vs Full access in plain words) and the "Lend your signed-in tab… Read only" bar.
- Lock menu teaching lines: "Reading view · Offered on long pages", "Hold a link to open it on top · Called a Glance".
- "Back after 3 days" new tab; "Give Bank its own Profile" Now/After; the Glance toast "Holding the link opened it on top of your page…".
- "on page" anchors in every Reading view layout and the arranged page's "Nothing is rewritten".

Cost note: the existing 3x2 montages at 2424 px were unreadable for 13 px UI text, so I re-shot everything as 2x2 window-only montages at 1960 px → review briefs should ship montages in that shape so reviewers skip the re-drive.
