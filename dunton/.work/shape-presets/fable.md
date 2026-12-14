# Browser Shape: switches, three presets, and the reveal rule — Fable's answer

## Recommendation (five lines)

1. Per-tool switches are the only stored truth. Three named presets are one-click shortcuts that set the switches; a preset is a starting point, never a mode.
2. "Minimal / Standard" dies as a setting. Minimal becomes the rest state of every shape: a tool that is on exists, but it appears only on need. Standard, as "everything at rest", is exactly the bloat the founder rejects.
3. Switches live in four groups: Browser (no master), Projects (master), Answers (master), Agent Runs (master). The frame choice (tab strip, vertical, sidebar, one row) stays a separate layout question.
4. Presets: *Just a browser*, *Browser and Projects*, *Research desk*. Four is too many: the first-run card and the space-label menu both hold three, and every preset is a measured Heft setup.
5. Reveal rule: context = deterministic page, selection, Project and running-work facts, shown only in slots that already exist. Learned = local per-Profile use counts that pin a tool into one of two fixed toolbar slots, applied only when a new window opens, with the reason and an Unpin shown in the slot itself.

## 1. Inventory — every user-visible tool group

What each puts on screen today, per its charter or sitemap page.

| Tool group | AI? | On screen today | Source |
| --- | --- | --- | --- |
| Projects (switcher, Home, Kept zone, capture, Working Set restore) | no | Kept zone and provenance masthead in the frame; New Tab Home; Project button in Minimal | `docs/sitemap/browser/02-browser-chrome-anatomy.md:48`, `docs/decisions/ADR-0034-browser-shape.md:83-84` |
| Project Threads | yes (Answers) | Thread side panel, HUD entry, Thread tabs in Now | `docs/features/browser-shape/README.md:42`, `docs/sitemap/browser/02-browser-chrome-anatomy.md:68-70` |
| Extension HUD | yes (hosts Threads) | User-summoned temporary workbench centred on the active Thread | `docs/features/extension-hud/README.md:20-22` |
| Sweep | yes (Answers) | A cited-research Run invoked from a Thread | `docs/features/browser-shape/README.md:44` |
| Lens reading (Wikipedia, Hacker News) | no | "Read with Dunton" on a supported public page; a reversible View | `docs/features/wikipedia-reading-lens/README.md:20-22`, `docs/features/hacker-news-discussion-lens/README.md:20-22` |
| Lens AI (questions, timelines, summaries) | yes (Answers) | Inside a Lens View only | `docs/features/browser-shape/README.md:43` |
| Provider conversations | yes (Answers) | ChatGPT or Claude chats as native tabs beside pages | `docs/features/provider-conversations/README.md:19-21` |
| Steward | yes (Agent Runs) | The resident per-Project agent | `docs/features/browser-shape/README.md:51` |
| Browser agent Runs | yes (Agent Runs) | Runs in background tabs; the access bar band under the address | `docs/features/browser-agent-runs/README.md:19-21`, `docs/product/16-heft-and-reach.md:287` |
| Scheduled Runs (Cron, Heartbeat) | yes (Agent Runs) | A schedule on a Project; results land in the Project | `docs/features/scheduled-runs/README.md:19-21` |
| Outside agents (CLI, MCP) | yes (Agent Runs) | A terminal or coding agent delegating to Dunton | `docs/features/agent-control-surface/README.md:19-22` |
| Development Sessions | yes (a Feature Verification Run) | Dev-origin capabilities for a developer and an agent | `docs/features/development-sessions/README.md:19` |
| Glance | no | A provisional link opened in a window or inline, one bar one note | `docs/features/glance/README.md:22-24`, `docs/sitemap/browser/_redesign-picks.md:32-37` |
| Guest and ephemeral browsing | no | Two ephemeral kinds per Project; hand-the-device action | `docs/features/ephemeral-browsing/README.md:22-24` |
| Bookmarks and Library | no | Star and ⌘D; a Profile Library with a sidecar | `docs/features/profile-bookmark-library/README.md:22-24` |
| Bangs | no | One-step service reach from the omnibox | `docs/features/dunton-bangs/README.md:22-24` |
| Attention Controls and Quiet Mode | no | Profile-local boundaries; a visible timed Quiet Mode | `docs/features/attention-controls/README.md:19` |
| Personas | no | Several accounts on one site in one Profile, side by side | `docs/features/profile-local-personas/README.md:22-24` |
| Splits and layout | no | Lean split views | `docs/sitemap/browser/_redesign-picks.md:47` |
| Project-aware history and downloads | no | Scope line on history and downloads pages | `docs/sitemap/browser/_redesign-picks.md:26-27` |
| Workshop tracker | no | A Project-local tracker in the side panel | `docs/features/workshop/README.md:24` |
| Vaults, export and sync | no | Line, menu, page | `docs/features/open-project-vaults/README.md:19`, `docs/sitemap/browser/_redesign-picks.md:52-53` |
| Knowledge domains | no | Governed team knowledge a Project may search | `docs/features/knowledge-domains/README.md:19-21` |
| Not tools (always on): RoutePlan and route rules, Profiles and spaces, Runtime policy and consent, Desktop companion | — | Identity, routing and safety; Minimal never hides them | `docs/decisions/ADR-0034-browser-shape.md:79-83` |

Note: Heft and Reach already renamed "Acts" to **Agent Runs** on 2026-10-31 (`docs/product/16-heft-and-reach.md:287`). ADR-0034 and the charter still say "Acts" (`docs/decisions/ADR-0034-browser-shape.md:39`, `docs/features/browser-shape/README.md:47`). The amendment should fix that.

## 2. The model — switches with named presets

**Recommend: per-tool switches as the truth, three presets as shortcuts.**

Why levels lose. A level ties "what exists" to "what is on screen at rest". The founder's ask separates them: all the tools, but not filling the screen. Concrete case: a researcher wants Lens reading, Threads, Sweep and the Library on, and wants the frame empty while reading. Today only Standard gives her the tools (`docs/decisions/ADR-0034-browser-shape.md:34-37`), and Standard is "the full chrome" (`docs/sitemap/browser/08-browser-shape.md:35-36`). She cannot have both. A second rung never fixes this; the founder already rejected a ladder for AI on 2026-09-11 (`docs/decisions/ADR-0034-browser-shape.md:131-133`) and the same reason holds for the interface. The founder's question "what are all the levels?" has the honest answer: none. Only tools and rest.

Why switches alone lose. Concrete case: the "65 years old at 1024" Cold-find persona (`docs/product/16-heft-and-reach.md:186`) meets twenty-three rows beside a working browser at first run. The offer must never block browsing (`docs/decisions/ADR-0034-browser-shape.md:86-87`). Every new Profile would face the same wall, and shape is set at every Profile creation (founder, decided). One click must be enough.

Why "something else" loses. Shape as a property of which Profile you are in: rejected, because a Profile is identity and security (`docs/decisions/ADR-0034-browser-shape.md:28-29`); nobody should make a new identity to get a quieter screen. Shape as the frame choice: rejected, because every frame carries every contract (`docs/sitemap/browser/02-browser-chrome-anatomy.md:31-32`); the frame is layout, not what exists.

Does Minimal / Standard survive? As a setting, no. As a word, "Minimal" survives: it names the rest state every shape shares, and the first preset. ADR-0034 items 1, 4, 11 and 12 and sitemap 08's "Interface level (Minimal / Standard)" row (`docs/sitemap/browser/08-browser-shape.md:22`) are replaced. The two Heft setups (`docs/product/16-heft-and-reach.md:81-82`) become "default = Just a browser, Tab strip" and "heaviest = Research desk with Agent Runs on, both learned slots full, Vertical tabs".

The switch groups:

- **Browser** (no master; plain rows): Lens reading, Glance, Guest windows, Library, Bangs, Attention Controls, Personas, Splits. No master because "all browser extras off" is not a promise anyone asks for; a master would only add a row.
- **Projects** (master): Project UI (switcher, Home, Kept, capture, restore), Project-aware history and downloads, Workshop, Vaults and export, Knowledge domains, Development Sessions (arrives off; dev-only).
- **Answers** (master, AI): unchanged list (`docs/features/browser-shape/README.md:40-45`).
- **Agent Runs** (master, AI): unchanged list (`docs/features/browser-shape/README.md:49-54`).

A master off means its group is gone; a Project cannot exist with the Projects master off, so "Just a browser" has no Project scope at all.

## 3. The presets

Three. Names are proposals; the founder picks (naming is a founder call).

| Preset | On | At rest | On need |
| --- | --- | --- | --- |
| **Just a browser** | Browser group: Library, Bangs, Attention Controls. Projects, Answers, Agent Runs masters off. Lens reading, Glance, Personas, Splits off. | Tabs, address bar, space label, security indicators. Nothing else. | Star on ⌘D; a bang when typed; a Quiet Mode line when one is running. |
| **Browser and Projects** | Everything in Browser and Projects. Both AI masters off. | The above plus the Project button inside the space label. The Kept zone only in the Sidebar frame, by that frame's own contract. | "Read with Dunton" in the site button on a supported page; capture when a tab crosses the tide line; Glance when a link asks for it; Project rows in the palette. |
| **Research desk** | Everything in Browser and Projects, plus the Answers master with all four features. Agent Runs stays off until chosen in Settings (`docs/decisions/ADR-0034-browser-shape.md:92-95`). | Same frame as Browser and Projects. No Thread button. No AI button. | Thread from the Project button or ⌘K; Lens AI inside a Lens View; Sweep inside a Thread when Resources are selected; provider chats open as tabs when a Project binds one. |

Why three is the limit: the picked first-run design is "One card at home" (`docs/sitemap/browser/_redesign-picks.md:23`), which holds three choices and reads as none / some / all. A fourth ("Everything, Agent Runs on") would make a preset turn on acting AI, which ADR-0034 reserves for Settings. Each preset is also a measured Heft setup in every frame; four presets times four frames doubles the rest-rule matrix for one more row nobody asked for.

## 4. The reveal rule

**Context.** A context trigger is a fact the browser already knows for certain (DUNTON.md principle 4, "rules before guesses", `docs/DUNTON.md:374`). Four kinds, nothing else:

1. **Page kind.** The URL matches a Lens's supported pattern. The site button offers "Read with Dunton". Nowhere else.
2. **Selection.** Text is selected inside a Lens View and Lens AI is on. The selection menu gains one row.
3. **Project state.** The space is bound to a Project. The Project button shows Kept, Threads and capture. A tab dragged across the tide line offers capture. Sweep appears inside a Thread only when two or more Resources are selected.
4. **Running work.** A Run holds a lease: the access bar band appears. Runtime health degraded: the footer line appears. A Quiet Mode is active: its line appears.

A context trigger may only fill a slot that already exists (site button, selection menu, Project button, palette, band, footer). It never adds a toolbar button. The ⌘K palette lists every tool that is on, with one sentence each, always. That is the discovery floor: nothing that is on is unreachable, even before it has ever fired.

**Learned.** Rules, in order:

- **Local, per Profile.** Dunton keeps a count per (Profile, tool) of explicit uses: a click, a palette pick, a shortcut. A view or a hover never counts. The counts never leave the device and are not Project data.
- **Threshold.** A tool used on five separate days within the last fourteen is a candidate. Days, not clicks, so one busy afternoon does not pin anything.
- **Fixed slots, never growth.** The frame reserves two learned slots in the toolbar, right of the address bar, the size of the Project button. The frame page decides where each frame puts them; this rule decides there are two. Empty slots paint nothing and cost no Heft. The "heaviest" setup is measured with both full, so the rest budget (`docs/product/16-heft-and-reach.md:61`) already includes them.
- **Swap, not shove.** When both slots are full and a new candidate appears, nothing moves on its own. The slot menu of the least-used pinned tool shows one line: "Lens reading is used more than Glance now · Swap". It is inside a menu the person opens; it is not a prompt.
- **Never under the hand.** A promotion or a swap applies when the next window opens. An open window's frame never changes shape while it is open.
- **Visible why.** A pinned slot carries a small "pinned by use" mark. Its menu says "Pinned because you used Lens reading on 6 of the last 14 days" with **Unpin** and **Pin for good**. Settings → Shape has a "Pinned by use" list with the same reasons.
- **Reversible.** Unpin returns the tool to its context slots only. "Pin for good" makes it a person's pin, outside the learned count. A fourth switch, **Pin tools I use often**, is the whole mechanism's switch: on in Browser and Projects and Research desk, off in Just a browser, and any person may turn it off.
- **Never demote by decay.** Dunton never unpins on its own. A person's screen does not change because a fortnight passed.

**Discovery without nagging.** Five ways, none of them a prompt: the palette lists it; the preset card names what is on in one line at Profile creation; Settings → Shape shows the group lists with one sentence each; the first time a context trigger fires, the slot it fills is the only announcement (the site button changes, no toast); a link into a tool that is off shows the existing "needs … on" card (`docs/product/16-heft-and-reach.md:192-193`). No "try this" (`docs/decisions/ADR-0034-browser-shape.md:59-62`). The Reach moments for "turn on Lens reading" and "unpin a tool" are added to the primary list and scored like the rest.

## 5. Scope

- **Profile.** The preset picked at Profile creation sets every switch. The Profile's shape then reads "Research desk". Editing any switch makes it read "Research desk, edited", with one-click "Reset to Research desk". Not "Custom": that word tells the person nothing and loses the anchor. The "edited" state is still measured against the heaviest setup, because it can only turn things off that the preset had on, or on things that another preset had on; a person cannot exceed Research desk plus Agent Runs.
- **Project.** A Project inherits its Profile's switches. It may turn any Browser or Projects tool on or off (interface scope, decided). It may only turn an AI tool off (`docs/decisions/ADR-0034-browser-shape.md:48-52`). A Project shows the same three presets plus "Same as Profile"; a preset that would turn AI on under an AI-off Profile applies with those rows locked and says so (`docs/sitemap/browser/08-browser-shape.md:45-46`).
- **The space label.** One click opens the three presets and "Same as Profile" (Project spaces only) and "Edit…". In the General space it sets the Profile; in a Project space it sets that Project. After a pick, the label shows "Just a browser · Undo" in the same place for eight seconds; after that, Settings. Undo restores the exact switch values, including edits.
- **Settings and ⌘K.** Settings → Shape shows the preset row, the four groups, and "Pinned by use". The palette has "Shape: Just a browser", "Shape: Browser and Projects", "Shape: Research desk", and "Unpin …".
- **Learned counts** are per Profile and ignore which Project the use happened in. A Project does not get its own pins; the frame's two slots belong to the Profile.

## 6. Risks and falsifiers

- **Tools are on but never found.** If the "Chrome newcomer" Cold find for "read this article with Dunton" fails under Research desk without help, the reveal rule has failed for that tool, and it needs a rest-state home.
- **Nobody edits a switch.** If most people pick one preset and never touch a row within a release, the switches are dead weight in Settings and should collapse to a single "Advanced" row. This is the inverse of ADR-0034's first revisit trigger (`docs/decisions/ADR-0034-browser-shape.md:129-130`).
- **Pins get unpinned.** If more than a third of learned pins are unpinned within a week, the threshold is wrong or the whole mechanism is; turn "Pin tools I use often" off by default.
- **Two slots break the rest rule.** If Research desk with both slots full lands above its frame's reference plus five (`docs/product/16-heft-and-reach.md:69-71`), cut to one slot before touching anything else.
- **Confusions to design against.** The three names reading as a quality ladder ("Research desk is the real one"): never use basic / pro words. "Projects off" versus "Threads off": the Projects master row must say "Threads need Projects". A Project shape and a Profile shape shown in the same label: the label menu must name the scope in its first line. "Where did Read with Dunton go?" on a non-Lens page: the site button must keep its place and only its contents change. "Edited" read as broken: the reset action sits beside it.

## 7. Doc changes

**Soul thesis W-09 — Tools wait; the screen rests** (for `docs/soul/01-future-of-the-desktop-web.md`, after W-08, same format as `:39-58`).

> **Claim.** As the browser gains agents, lenses and projects, its calmest state has to be its normal state. A tool a person turned on should wait out of sight until the page, the selection, the Project or the person's habit calls for it. The number of tools that exist and the weight of the screen at rest stop being the same number.
>
> **Why we believe it.** People leave browsers over clutter and pushed AI. The browsers people call calm (Safari, Arc) hide more than they show and are not poorer for it. A research browser that shows every tool at once is Edge with everything on, which nobody chose as a rest reference.
>
> **Falsified if.** People with every tool on cannot find the tool they need at the moment they need it without help, so the on-but-hidden tool is used less than the same tool shown at rest, or people keep asking for a "show everything" mode.
>
> **For Dunton.** No interface levels. Switches say what exists; presets set them in one click; the frame at rest is the same in every shape. A tool appears in a slot that already exists, when a known fact calls for it, or in one of two fixed slots when the person's own use earned it, and the person can always see why and undo it.

**DUNTON.md product principle 14** (for `docs/DUNTON.md:369-397`, after principle 13):

> 14. **Progressive discovery and enhancement.** Dunton at rest looks the same whether one tool or every tool is on: tabs, address bar, the space label, and the safety indicators. A tool that is on appears when the page, the selection, the Project or running work needs it, and only in a slot that already exists. A tool a person uses often may earn one of two fixed slots, and the person can see why and undo it. Nothing that is on is ever unreachable, because the palette lists it all. Nothing that is off is ever hinted at.

**ADR-0034 amendment outline** (`docs/decisions/ADR-0034-browser-shape.md`):

- Title: "Browser Shape — tool switches, presets, and the reveal rule". Add "Amended 2026-11-03" under Date.
- Context: add the founder's 2026-11-03 direction and the 2026-10-31 rename of Acts to Agent Runs (`docs/product/16-heft-and-reach.md:287`).
- Replace item 1: Shape is a set of per-tool switches in four groups (Browser, Projects, Answers, Agent Runs); there is no Interface level.
- Keep items 2, 3, 5, 6, 7, 8, 9, 10, 13 as they are, with "Acts" renamed.
- Replace item 4: interface scope stays "a Project may change it", now per switch.
- Replace item 11 with the rest-state rule: every shape rests on tabs, address bar, space label and safety indicators; the Project button sits inside the space label when the Projects master is on.
- Replace item 12: first run offers the three presets; the same three appear at every Profile creation, from the space label (with undo), in Settings and in ⌘K. Until answered, the shape is Just a browser.
- Add item 14, presets: a preset sets switches and leaves a name; an edit shows "edited" with a reset; a preset never turns Agent Runs on.
- Add item 15, the reveal rule: the four context triggers, the existing-slot rule, the palette as the discovery floor.
- Add item 16, learned promotion: local per-Profile day counts, five of fourteen, two fixed slots, apply on next window, visible reason, Unpin and Pin for good, no decay, its own switch.
- Add item 17: no "try this" prompts for any tool, on or off; the "needs … on" card is the only reactive surface.
- Consequences: add the test matrix change (three presets times four frames, heaviest includes both slots) and the Reach moments added.
- Revisit when: add the four falsifiers from §6.
- Charter `docs/features/browser-shape/README.md`: add the Browser and Projects groups with "what off removes" columns, the "Pin tools I use often" switch, and acceptance criteria for the rest rule, the next-window rule and the visible reason. Sitemap 08: replace the Interface level row and the Minimal / Standard required states with the rest state and the two slot states (empty, full). Heft doc `:81-82`: rename the two setups.
