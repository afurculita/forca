# Strawberry study: interface craft (Fable)

Screenshots cited by file name, all in `inspiration/strawberry/`.

## 1. In five lines

- Strawberry gives every kept thing a row with a type, a time and a state ("Needs input"). Dunton has the objects (ADR-0035) but no rows for them.
- Every page opens with the noun defined in one sentence (`23.08.54`). Dunton's parts have no such line.
- A routine is one first-person sentence that is also its whole spec (`23.07.47`). Dunton's Scheduled Runs have no shape yet.
- A setting that costs something says when it runs and what it costs, beside the toggle (`23.10.16`).
- Steal first: the chat's right panel (`chat-page`), which shows what a chat is made of: who answers, what it can reach, where it works, what it cost. That is Dunton's Project parts drawn beside the answer, with no persona needed.

## 2. How they do it

**Sidebar** (`chat-page`). A 3×3 favicon grid, no labels; seven nav rows with outline icons at ~48 px pitch; a collapsible "Chats" section whose row wears the companion's face; then "Tabs", favicon + truncated title. Selected row: filled grey pill. Bottom: avatar initial, email, outlined "FREE PLAN" badge. Works: small-caps section labels read as headings; chats above tabs says "what you asked outlasts what you opened". Fails: the first tab starts 45 % down; a chat looks like a tab with a face; the nav is global, so a person with no routines still sees Routines.

**Tab-group folders** (`chat-page`, top row). Named places always visible, but no selected state, and four words cost a row of chrome. Dunton's space label does this in one slot.

**Chat page** (`chat-page`). Answer: plain text with an avatar, in a 40 %-wide column over 1,500 px of empty dark. Right panel: General (Ari; "Connect apps" with Gmail/Slack/Notion glyphs), Files ("Work in a folder"), Credits (Used this chat 3 · Available now 1,189), a yellow "View plans" button. The model picker wears the face. Works: the panel is a "made of" card; "Work in a folder" is a verb phrase; cost per chat is honest. Fails: 40 % of the panel is billing; the persona is in three places.

**Prompt box and chips** (`23.08.43`). Chips Create · Skills · Meetings · Apps (three logos) · Help. The address bar above says "Search or enter URL…": two inputs on one screen; the chips repeat the sidebar. The good part: Apps shows the logos of what is connected, so the chips say what this box can reach.

**Chat History** (`23.05.46`). Chips Unread · Needs input · Archived · Routines ⌄ · Companion ⌄; groups Today / Last month; row = face, title, relative time. Model: a routine's transcript is a chat; a chat can wait on you, which Dunton needs for Runs in Ask mode (ADR-0033). The face on every row is noise.

**Routines** (`23.07.47`). Segmented control Calendar · All routines · Run history. "Suggested for you": four cards, each one first-person sentence naming the person's own sites ("Every weekday morning, I review the last 24 hours of Deqo prod…"). A week grid 8 AM–10 PM, an unexplained "Show trigger runs" toggle. Empty state: a modal over the grid with a 1:53 video and "Ask your companion to do something on a schedule, like 'Every Monday at 9…', or when something happens, like…". Works: the sentence is the spec; suggestions come from the person's browsing; the empty-state line teaches both kinds by example. Fails: 70 % of the screen is an empty grid for zero items; the video belongs in help.

**Library** (`23.08.00`, `23.09.17`). Tabs Artifacts · Projects · Companion files · All files. Artifacts: one card and a floating "Watch tutorial". All files: a table Name · Type · Shared with · Last modified · Size, rows typed by chip (Browser profile, Folder), relative times, item counts. Works: density, the type chip, "Last modified". Fails: tabs mix three axes (what was made, a container, who made it, everything); profiles as folders is the disk leaking; "Shared with —" is empty on every row.

**Skills** (`23.08.54`). "Create and manage reusable instructions for your companions." + "+ Create Skill". Tabs My skills · Shared with me · Official Skills. Empty state: "No skills yet", two buttons. Works: the definition line; both paths offered. Fails: three tabs for zero items; a page-sized void.

**Apps** (`23.09.04`). "2 accounts connected…" + "+ Add Custom MCP". Connected Apps first (›), then Essentials, Productivity, Sales & CRM; row = logo tile, name, one line of reach ("Gmail, Google Calendar…"), + or ›. Works: connected first; the line says reach; + vs › is the state. Fails: "MCP" on a top-level button; Notion twice; a store, where Dunton's Connections are signed-in sites (ADR-0036).

**Settings** (`23.10.16`, `23.10.48`). A page in a tab; the sidebar collapses. Groups Personal · Team · AI & Connected Apps · Browser · Data. Each page: title, one-sentence subtitle, cards. Memory: a "Dream every night" card that says what, when ("after 03:00 on the first of your devices that's open") and cost ("uses credits. If you're low, the night is skipped") beside the toggle. AI Provider: an allowance bar and "● In use". Works: the subtitle; why + when + cost on the card; a live state. Fails: 22 rows, no search; "AI" as a group name.

## 3. Steal list

Dunton's look: cream paper, ink type, hairline rules, tinted paper rows instead of grey pills, small-caps labels instead of dark badges, Run colours as the only tints. Layouts: Tab strip, Vertical tabs, One row, Sidebar only.

1. **The "made of" card beside a chat** (`chat-page`) · In a Project's Chat view, a right card with hairline-ruled groups: *Answered from* (Knowledge and Files used), *Could reach* (Connections, Skills), *Ran on* (this Mac / provider), *Cost* only with a paid provider. No upsell. All layouts · Changes: none; ADR-0035 parts per chat · M.
2. **A Run is one sentence** (`23.07.47`) · A Scheduled Run's title is its sentence, in the person's voice: "Every weekday at 9, summarise what Deqo prod logged overnight." Edit the sentence, edit the Run · Changes: shapes scheduled-runs · S.
3. **"Needs input" as a state** (`23.05.46`) · A Run in Ask mode waiting on you shows "Waiting for you" as a dot on the space label and a row in the Runs part · Changes: none (ADR-0033) · S.
4. **A definition line under every part title** (`23.08.54`, `23.10.16`) · Each part gets one ink-grey sentence on the Project page and in Settings: "Skills are steps Dunton learned from you and can repeat." · Changes: none · S.
5. **Why + when + cost beside a toggle** (`23.10.16`) · Every Agent Runs row in Settings reads like the Dream card: "Scheduled Runs — run while Dunton is open, on this Mac; a Run that needs a provider stops if Answers is off." · Changes: none; fits ADR-0034 item 10 · S.
6. **Connections: signed-in first, reach in one line** (`23.09.04`) · The Connections part lists "Signed in on this Mac" first: favicon, site, what a Run may read, "Lent to: the Tuesday Run". No catalogue · Changes: none (ADR-0036) · S.
7. **Chats above tabs, in a Project space only** (`chat-page`) · In Vertical tabs and Sidebar only, a Project space shows a "Chats" heading with its last three chats above the tabs, only when there are any; a plain space shows nothing. Tab strip and One row: Chats stay on the Project page (⌘J) · Changes: ADR-0034 "at rest only tabs…" gains one row kind for Project spaces · M.
8. **Library as one typed table** (`23.09.17`) · One list: name, a small-caps type on a rule (Page · File · Chat · Craft · Skill), last changed, count; filters as chips, not tabs; Expand widens the same table · Changes: none (ADR-0025) · M.
9. **A kept-sites grid per space** (`chat-page`) · Top of the vertical tab list: the sites this space pins, favicon tiles on paper, labelled on hover. Vertical tabs and Sidebar only · Changes: none · S.
10. **Three verb rows on a Project's Home** (`23.08.43`) · Never on a plain space, never with a face: at most three lines naming the person's own things ("Summarise what Avocabo kept this week"), each a Run or Ask, with "Not these" · Changes: amends ADR-0034 item 20 for Project Home only; settles the open Home line · M.

## 4. Do not steal

- The face in four places: no persona, and it costs three slots a screen (`chat-page`, `23.08.43`).
- Billing and "View plans" inside the chat panel: cost belongs in Settings (`chat-page`).
- Two inputs on one screen: Dunton's Ask lives in the address bar (`23.08.43`).
- Chips that repeat the sidebar: a second nav to drift (`23.08.43`).
- An empty week grid plus a video modal as the empty state: the sentence is the empty state (`23.07.47`).
- "Add Custom MCP", "Sandbox", "AI & Connected Apps", "Dreams": jargon or metaphor on screen (`23.09.04`, `23.10.16`).
- "Official Skills" as a store tab: Skills come from the person (`23.08.54`).

## 5. Questions for the founder

1. Chats in the sidebar: **A** a "Chats" heading inside a Project space's own vertical sidebar (steal 7, only when non-empty), or **B** chats stay on the Project page and in Library, and every sidebar stays tabs only?
2. Suggested Runs: **A** the journal may offer a Scheduled Run in one sentence ("Teach a Skill?" widened to Runs, once Agent Runs is on), or **B** Skills only, as ADR-0036 item 13 says?
3. The "made of" card: **A** one card per chat, as Strawberry does, or **B** a receipt line under each answer ("From 3 pages in Knowledge · ran on this Mac") with the card only on request?
