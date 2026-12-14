# Browser Shape — synthesis of Fable and Astra (2026-11-03)

## 1. Merged recommendation

1. Per-tool switches are the only stored truth. Three presets are one-click starting sets that write the switches. A preset is a name on the Profile, never a mode.
2. Minimal / Standard dies as a setting. Every shape rests on the same calm frame: tabs, address bar, space label, safety indicators. "Standard" made a heavier screen sound normal.
3. Switches sit in four groups. Browser and Projects rows say "Show …". Answers and Agent Runs rows say "Allow …" and keep every ADR-0034 AI rule (Profile limit, off means gone, fail closed).
4. Presets: *Just a browser*, *Browser and Projects*, *Research desk*. Only Research desk turns an AI master on (Answers), shown on its card. No preset ever turns Agent Runs on. Developer tools are switches that arrive off.
5. Reveal = context plus learned. Context fills only slots that already exist, on known facts, at stable boundaries. Learned pins a tool into one of two fixed slots after use on five separate days of fourteen, applies at the next window, shows its reason, and can be unpinned or forgotten.

## 2. Where they agree

- Switches are the truth; presets are editable starting sets; levels lose because tools and screen weight are different numbers.
- Minimal / Standard retires. The rest state is the same in every shape.
- Three presets is the cap. No "Everything" preset; the all-on setup lives in Heft testing only.
- Answers and Agent Runs stay as masters with per-feature switches. AI: Profile is the limit, Project only stricter. Interface: a Project may change each switch.
- Every new Profile gets the offer; skipping it means Just a browser with AI off. The offer never repeats.
- Context triggers are deterministic facts the browser already holds. No history analysis, no remote classification, no new permissions. Reveal never takes focus or opens a panel by itself.
- Learned promotion is local, per Profile, counts only deliberate uses, stores no URLs or content, is visible with its reason, and reversible.
- Two fixed learned slots that swap, never grow. Nothing moves under the hand; changes apply at a boundary.
- Learned shortcuts never change the resting frame's Heft above budget and never displace identity, consent, access or safety.
- No "try this", badges, toasts, pulsing icons or welcome panels. The palette lists every tool that is on.
- Editing a switch marks the scope as changed, with a one-click reset to the preset name. Undo on the space label restores the exact previous values.
- "Agent Runs" must be renamed Agent Runs in ADR-0034 and the charter (verified: `docs/product/16-heft-and-reach.md:287`).

## 3. Where they differ

| Topic | Fable | Astra | Pick + why |
| --- | --- | --- | --- |
| Preset names | Just a browser / Browser and Projects / Research desk | Browse / Research / Build software | Fable. "Browse" already names one of the three presentations in `docs/DUNTON.md:55` (verified); reusing it would confuse. Founder names in the end. |
| Third preset | Research desk: Answers on, Agent Runs off | Build software: dev tools on, no AI | Fable. ADR-0034 item 12 already ships a "Projects and AI" start with Answers on (verified `:92-95`). Dev tools become switches that arrive off (Astra's list kept). Founder decision 2. |
| Does a preset turn AI on? | Yes, Research desk turns Answers on | Never; AI shown beside the preset: "Research · Answers off" | Fable's content, Astra's label. The card must read "Research desk · Answers on · Agent Runs off" so nobody mistakes it. |
| Switch grouping | Four groups: Browser (no master), Projects (master), Answers, Agent Runs | Flat tool list; "Show …" vs "Allow …" verbs | Both. Fable's groups, Astra's verbs on every row. |
| Learned slot placement | Two toolbar slots right of the address bar; empty paints nothing | Two positions inside a deliberately opened tool menu | Fable, with Astra's guards. A shortcut inside a menu barely shortens a path. Founder decision 3. |
| Learned threshold | Five separate days in the last 14 | Five uses across at least three days in 28 | Fable. Days, not uses, so one busy afternoon pins nothing. Both call it a testable start. |
| When a promotion applies | Next window opens | Next time the menu opens | Follows placement: toolbar slots change at the next window. |
| Demotion | Never by decay; Unpin, Pin for good | Remove shortcut (never auto-returns), Forget learned choices; turning learning off deletes counters | Both. Add Astra's exclusions (Private, Guest, locked Profile) and deletion rules. |
| Changed-preset label | "Research desk, edited" + Reset | "Research · changed" + See changes + Reset | "edited" with See changes and Reset. |
| Preset versioning | Not covered | Store the preset version; updates never rewrite existing Profiles | Astra. Matches ADR-0034 item 10 (updates never turn AI on). |
| "needs … on" card | The only reactive surface for an off tool | Contradicts "off means gone" (`16-heft-and-reach.md:195` vs ADR item 6) | Verified: ADR item 6 says the Shape list is the only place an off feature appears; the Heft doc shows a card on a link. Founder decision 4. |
| Where AI can be turned on | Space label, Settings, ⌘K | Same, and ADR item 8 must be amended to name the popover as Dunton's own settings UI | Astra. Verified: ADR `:70-73` says "Dunton's own settings UI" and `16-heft-and-reach.md:197` says "two places only". Both need the amendment. |
| Migration of today's values | Not covered | Minimal → Browse; Standard → an edited starting set; AI values kept | Astra, with the new names. |
| Checker feature count | Not covered | Checker says seven, charter has eight rows | Verified (`16-heft-and-reach.md:194`, charter `:42-54`). Fix in the Heft doc. |
| Sitemap 12 | Not covered | Create Profile asks only name and group; add Shape | Verified (`12-create-profile.md:24`). Add. |

Everything in this table was checked against the docs. Nothing is unverified.

## 4. Merged preset table

| Preset | On | At rest | On need |
| --- | --- | --- | --- |
| **Just a browser** | Browser group: Library, Bangs, Attention Controls. Projects, Answers, Agent Runs masters off. Lens reading, Glance, Personas, Splits, dev tools off. Learning off. | Tabs, address bar, space label, security indicators. Nothing else. | Star on ⌘D; a bang's destination when typed; the Quiet Mode line when one runs. |
| **Browser and Projects** | All Browser rows plus the Projects master: Project UI, Project-aware history and downloads, Workshop, Vaults and export, Knowledge. Dev tools (Code Environments, Development Sessions) off. AI masters off. Learning on. | Same frame plus the Project button inside the space label. Kept zone only in the Sidebar frame. | "Read with Dunton" in the site button on a supported page; capture at the tide line; Glance on a link that asks; Project rows in the palette. |
| **Research desk** | Everything above plus the Answers master with all four features. Agent Runs off until chosen in Settings. Card reads "Research desk · Answers on · Agent Runs off". | Same frame. No Thread button, no AI button. | Thread from the Project button or ⌘K; Lens AI inside a Lens View; Sweep in a Thread when two or more Resources are selected; provider chats as tabs when a Project binds one. |

Rules for all three: ordinary browsing, identity, safety, Settings, the palette, native bookmarks, history and downloads stay. A preset never starts Quiet Mode, removes an attention rule, changes identity or routing, or restarts a stopped Run. Shares and Outposts, Team Knowledge and external destinations are off in every preset and switch on one by one.

## 5. The reveal rule, merged

**Context.** A trigger is a fact the browser already knows (DUNTON.md principle 4, "rules before guesses"). Four kinds only:

1. Page kind: the URL matches a Lens pattern, or a browser-confirmed loopback dev origin. The site button changes; nothing else.
2. Selection: text inside a Lens View with Lens AI on; two or more Resources selected in a Thread (Sweep).
3. Project state: the space is bound to a Project; a tab crosses the tide line; a Thread is open.
4. Running work: a Run holds a lease (access bar band); Runtime degraded (footer line); Quiet Mode active (its line); a pending review.

A trigger fills only a slot that already exists: site button, selection menu, Project button, palette, band, footer. It never adds a toolbar button. It fires at a stable boundary: navigation done, a selection made, a menu opened, a Project entered. It reveals an action; it never performs it or takes focus. The palette lists every tool that is on, one sentence each: the discovery floor.

**Learned.**

- Slots: two fixed toolbar slots, right of the address bar, Project-button size. Empty paints nothing. The heaviest Heft setup is measured with both full. A pin is a duplicate route; the tool's normal place never moves.
- Counting: one count per (Profile, tool, day) of deliberate uses: click, palette pick, shortcut. Views and hovers never count. Private, Guest and locked-Profile activity is excluded. No URLs, titles, queries or Project names are stored. Nothing leaves the device, goes to a model, or into the portable Project.
- Threshold: used on five separate days in the last fourteen. Candidates refresh at most once a day.
- Timing: a pin or swap applies when the next window opens. An open window never changes shape. Nothing moves under pointer or keyboard focus.
- Swap: with both slots full, the least-used pin's own menu shows one line, "Lens reading is used more than Glance now · Swap". It is inside a menu the person opens; it is not a prompt.
- Transparency: a pinned slot carries a small "pinned by use" mark. Its menu says "Pinned because you used Lens reading on 6 of the last 14 days", with **Unpin**, **Pin for good**, and **Forget learned choices**. Settings → Shape lists every pin with the same reason.
- Undo: Unpin returns the tool to its context slots and it never auto-returns until the person allows it. Pin for good takes it out of the count. Turning a tool off removes its pin. Turning the **Pin tools I use often** switch off deletes the counters. Dunton never unpins on its own; no decay.
- Discovery without nagging: the preset card names what is on; the settings row of a tool says where it will appear and offers **Open**; the palette lists it; the first trigger is the only announcement. No "try this", badge, toast or panel.

## 6. Decisions only the founder can make

**Decision 1 — Preset names.**
- A (recommended): Just a browser / Browser and Projects / Research desk. Plain words, no quality ladder, "Browse" stays free for the presentation in DUNTON.md.
- B: Browse / Research / Build software. Shorter, but "Browse" collides with the Browse presentation and "Build" drops Projects-without-AI.
- C: Keep A's contents and rename later from Cold-find wording.

**Decision 2 — May a preset turn Answers on?**
- A (recommended): Yes, only Research desk, and only Answers; the card says "Answers on · Agent Runs off". Matches ADR-0034 item 12 today and the founder's "all the tools necessary".
- B: No preset touches AI; Answers is a separate check on the same card, off by default. Safer, one more click for every researcher.
- C: Research desk turns Answers on but asks once more before the first model call.

**Decision 3 — Where learned pins live.**
- A (recommended): two fixed toolbar slots right of the address bar; empty paints nothing; heaviest Heft setup includes both full.
- B: two fixed positions inside the Project button or site button menu; zero rest Heft, but shortens almost nothing.
- C: one toolbar slot only, upgrade to two if Heft stays green.

**Decision 4 — The "needs … on" card versus "off means gone".**
- A (recommended): keep the card only when the person follows their own link (palette, deep link, Thread link), never when Dunton surfaces it; amend ADR item 6 to name this one exception.
- B: drop the card; a link into an off tool opens Shape settings on that row with no mention outside it.
- C: keep the card as written today and soften ADR item 6.

## 7. Merged draft wording

**Soul thesis W-09 — Tools wait; the screen rests** (`docs/soul/01-future-of-the-desktop-web.md`, after W-08 at `:169`, same Claim / Why / Falsified / For Dunton format as `:39-58`).

> **Claim.** As the browser gains agents, lenses and Projects, its calmest state must be its normal state. A tool a person turned on waits out of sight until the page, the selection, the Project or the person's own habit calls for it. The number of tools that exist and the weight of the screen at rest stop being the same number.
>
> **Why we believe it.** People leave browsers over clutter and pushed AI. The browsers people call calm hide more than they show and are not poorer for it. A person's work changes within a day; the tools for research at noon need not sit on the screen while they read at night. Control over what appears will matter more than the count of tools available.
>
> **Falsified if.** People with every tool on cannot find the tool they need at the moment they need it without help, so an on-but-hidden tool is used less than the same tool shown at rest; or people choose permanently visible controls because contextual reveal makes work slower; or experienced people find the adaptive browser more distracting than a stable, fuller one.
>
> **For Dunton.** No interface levels. Switches say what exists; presets set them in one click; the frame at rest is the same in every shape. A tool appears in a slot that already exists when a known fact calls for it, or in one of two fixed slots when the person's own use earned it, and the person can always see why and undo it. Identity, consent and safety stay visible.

**DUNTON.md principle 14** (`docs/DUNTON.md:369-397`, after principle 13):

> 14. **Progressive discovery and enhancement.** Dunton at rest looks the same whether one tool or every tool is on: tabs, address bar, the space label, and the safety indicators. Each Profile starts small and adds tools through editable presets and plain switches. A tool that is on appears when the page, the selection, the Project or running work needs it, and only in a slot that already exists. A tool a person uses often may earn one of two fixed slots; the person can see why and undo it, and nothing moves under their hand. Nothing that is on is unreachable, because the palette lists it all. Nothing that is off is hinted at, and off AI leaves no interface or execution behind.

**ADR-0034 amendment outline** (`docs/decisions/ADR-0034-browser-shape.md`):

- Title: "Browser Shape — tool switches, presets, and the reveal rule". Add "Amended 2026-11-03". Context: the founder's 2026-11-03 direction; rename Agent Runs to Agent Runs throughout.
- Replace item 1: Shape is a set of per-tool switches in four groups (Browser, Projects, Answers, Agent Runs). No Interface level. Browser and Projects rows read "Show …"; AI rows read "Allow …". Define available, visible and authorised as three separate things.
- Keep items 2, 3, 5, 6, 7, 9, 10, 13. Amend item 6 per founder decision 4. Amend item 8: the space-label popover and ⌘K are Dunton's own settings UI; web text, agents and CLI or MCP clients still cannot turn a switch on.
- Replace item 4: interface scope stays "a Project may change it", now per switch; a Project preset writes interface overrides only. Project overrides cannot touch Profile-owned rules, indexing consent, identities or connections.
- Replace item 11 with the rest-state rule: every shape rests on tabs, address bar, space label and safety indicators; the Project button sits inside the space label when the Projects master is on.
- Replace item 12: the three presets are offered at every Profile creation, from the space label (with undo), in Settings and in ⌘K. Until answered: Just a browser, AI off. The offer never repeats.
- Add item 14, presets: a preset writes switches and leaves a name and a version; an edit shows "edited" with See changes and Reset; a preset never turns Agent Runs on; a preset never changes attention rules, identity, routing or stopped Runs; undo is one exact reversal.
- Add item 15, the reveal rule: the four context triggers, the existing-slot rule, stable boundaries, reveal never performs, the palette as the discovery floor.
- Add item 16, learned promotion: local per-Profile day counts, five of fourteen, exclusions, no content stored, two fixed slots, apply at next window, visible reason, Unpin, Pin for good, Forget, no decay, its own switch.
- Add item 17: no "try this", badge, toast or panel for any tool, on or off. The settings row says where a tool appears and offers Open.
- Add item 18, migration: Minimal → Just a browser; Standard → Browser and Projects marked "edited" where its tools differ; every AI value kept.
- Consequences: Heft setups renamed (default = Just a browser, Tab strip; heaviest = Research desk, Agent Runs on, both slots full, Vertical tabs); add competing-trigger and max-pins cases; fix "seven features" to eight; fix "two places only" at `16-heft-and-reach.md:197`; new Reach moments for "turn on Lens reading", "unpin a tool", "change Shape from the label".
- Revisit when: tools on but never found in Cold finds; nobody edits a switch within a release; more than a third of pins unpinned within a week; Research desk with both slots full lands above reference plus five; people predict model use wrongly from a preset name.
- Follow-on docs: charter (`browser-shape/README.md`) gains Browser and Projects groups with "what off removes" and the learning switch; sitemap 08 replaces the level row and states; sitemap 00 replaces the first-run choices; sitemap 12 adds Shape to Create Profile; Heft doc `:79-82` and `:194-197` updated; redesign picks re-measured.

## 8. Founder decisions (2026-11-03)

- Names: Just a browser / Browser and Projects (decision 1 A).
- AI: changed after decision 2. Founder asked "what if I want browser with AI?". Research desk was only
  Browser and Projects plus Answers, so presets mixed two questions. Final: two presets plus one separate
  "Answers" choice on the card, off by default. No preset or card turns Agent Runs on.
- Learned pins: two toolbar slots by the address bar (decision 3 A).
- Off tool reached on purpose: card only when the person asked (decision 4 A).
- Moving between presets later writes only Browser and Projects switches; AI stays; nothing is deleted.
- Written into: ADR-0034 amendment items 14–20, DUNTON.md principle 14, soul W-09.
