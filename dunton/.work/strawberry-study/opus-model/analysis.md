# Strawberry study: the model (Opus)

Lens: the objects, what holds what, and where each one lives on screen.

## 1. In five lines

- Strawberry's **companion is Dunton's Project with a face.** Each companion has its own instructions, memory, files, routines, skills and connected apps (web: docs.strawberrybrowser.com). ADR-0035 gives a Project the same parts.
- What Strawberry has that Dunton lacks: **each part is owned in one place and listed in one place.** A chat belongs to a companion, but Chat History lists every chat, with a Companion filter. Routines, Skills and Library work the same way.
- Dunton owns the parts well (in a Project) but has no list for them. Skills, Connections and Runs "appear where they are used" (ADR-0035 item 5), so you cannot go to them.
- Dunton's shape is better at the root: one space holds both the tabs and the work. Strawberry has four containers that never meet: tab-group folders, Profiles, companions, and the "My Workspace" Library.
- **Steal first:** owned in a Project, listed per Profile. Each part gets one page with an address, filtered by Project. It shows in the frame only once it holds something.

## 2. How they do it

**The sidebar** (every screenshot). From top to bottom: a grid of pinned sites; then six fixed places (Chat History, Routines, Library, Apps, Skills, Meetings), under a New Tab row; then **Chats** (only the chats open now, with a collapse arrow); then **Tabs**. So a chat is a sibling of a tab. You can stand inside it, and it has an address ("Chat / Evening chat with Alex", `chat-page`). The six places are global lists, not containers. They stay on screen even when empty (`23.08.54`: "No skills yet"). The structure is clear. The cost is noise: six place rows at rest for a new user with nothing in them.

**A chat page** (`chat-page`). The right panel shows what the chat can reach: General (the companion "Ari" and "Connect apps" with Gmail, Microsoft and Notion icons), Files ("Work in a folder") and Credits ("Used this chat 3"). This is the chat's scope, made visible. It is the strongest single idea in the set. The person sees who answers, what it can touch, which folder it works in, and what it costs.

**Chat History** (`23.05.46`). Filters: Unread, Needs input, Archived, Routines ▾, Companion ▾. Two things follow. First, a routine's output lands as a chat: one stream, where the receipt is a conversation. Second, "Needs input" makes waiting work a state you can filter on. Companion is a filter, not a folder. That is the "owned there, listed here" pattern.

**Routines** (`23.07.47`). Tabs: Calendar / All routines / Run history. A week calendar, "App triggers" (event starts, "None yet"), a companion-avatar filter and Create Routine. The empty state teaches with one sentence: "Every Monday at 9, summarize my inbox" or "When a customer emails about an invoice, draft a reply". It works because time is the natural view of scheduled work. "Suggested for you" names the user's private projects (Deqo, Avocabo, ARKI) on first open. That is presumptuous.

**Library** (`23.08.00`, `23.09.17`). A scope picker ("My Workspace") and tabs: Artifacts (made things, e.g. a `.md` file), Projects, Companion files, All files. All files mixes **Browser profiles** ("Personal - Focus", "Temp", "Boxador") with a Folder, in one table. That is a category error: a Profile is a security boundary, not a file. The Artifacts tab is good. It gives "it can also make things" its own shelf. I could not see what Strawberry's "Projects" holds. I will not guess.

**Skills** (`23.08.54`). "Reusable instructions for your companions." Tabs: My skills / Shared with me / Official Skills. The web docs say skills added in a companion's settings live in that companion's folder, and they come before global skills in the slash menu. So a skill has two scopes, companion and global, plus a catalogue.

**Apps** (`23.09.04`). "2 accounts connected", then a catalogue (Essentials, Productivity, Sales & CRM) and "Add Custom MCP". This is a setup store sitting in the resting sidebar.

**New tab** (`23.08.43`). The companion avatar with "+ Add", a prompt box, chips (Create · Skills · Meetings · Apps · Help), and "Some ideas for you". The New tab works as a launch pad into every place.

**Settings › Memory** (`23.10.16`). Memory belongs to each companion ("each companion's notes and dreams in its Memory tab"). "Dream every night" is a nightly scheduled pass that keeps what is worth remembering, and it is skipped when credits are low. **AI Provider** (`23.10.48`) is about billing. It is out of this lens.

## 3. Map onto Dunton

| Strawberry | Dunton today | Verdict |
| --- | --- | --- |
| Companion (owns instructions, memory, files, skills, routines, apps) | Project (Knowledge + Instructions, Files, Skills, Connections, Runs, Chats) | Same object. Dunton's is better: the owner is the work, not a persona. |
| Tab-group folders, Profiles, Library workspace | Space ⊂ Profile | Dunton is better: one tree. |
| Chats section above Tabs; chat page with an address | Chats inside a Project; reached from the Project page | **Gap:** a chat is not yet a place you stand in. |
| Chat History (all chats, owner filter, Needs input) | none | **Gap.** |
| Routines (calendar, triggers, history) | Scheduled Runs; Runs as a Project part | **Gap:** no view in time, no place for history. |
| Skills page (mine / shared / official; companion vs global) | Skills = a Project part only; kits "name suggested Skills" (charter) | **Gap** (no Profile-wide Skill) and an open question (suggested Skills). |
| Apps | Connections, including signed-in sites (ADR-0036) | Dunton is better on the model. **Gap:** no list. |
| Library: Artifacts / Projects / Companion files / All | Library panel (kept, made, added; no resting icon); Knowledge; Files; Crafts | **Duplicate:** Knowledge, Files and Library overlap with no stated rule. |
| Memory per companion + Dreams | Instructions = Memory records, Adopt required | Dunton is better (Adopt). Dreams fits as a Scheduled Run. |
| (none) | LOG 11-04: "Questions you asked" on the Project page vs "Chats" | **Duplicate label.** Use "Chats" everywhere. |

## 4. Steal list (ranked)

1. **Owned in a Project, listed per Profile.** Each part gets one page: Chats, Runs, Skills, Connections, Files. Each page lists all of that part with a Project filter, defaulting to "This Project" when you are in one. *Changes:* ADR-0035 item 5 (add "…and in one page each"); the charter § "Where Skills, Connections and Runs appear". **M**
2. **Places are pages with an address.** `dunton://chats`, `dunton://runs`, `dunton://skills` and so on open as tabs, with a crumb "Work › Chats". Back, Split and Keep all work on them. The Library panel's Expand opens `dunton://library` as a tab instead of widening in place. *Changes:* the 11-04 Library decision (Expand only). **S**
3. **Places earn their row.** A place appears in the frame only once it holds something; an empty Profile looks exactly like today. It does not depend on use counts. Per layout:
   - *Sidebar only:* a small "Places" block under the space header, one row per non-empty place with a count. Order: Chats, Runs, Skills, Files.
   - *Vertical tabs:* the same block, folded into one line of labelled icons above the tab list. Hover shows the counts.
   - *Tab strip:* no new chrome. Places go in the space-label menu as one section, "In this Project: Chats 4 · Runs 2 · Skills 3 · Files 12", and in ⌘K. Item 20's learned slots may still pin one.
   - *One row:* the same space-label menu section. A Run that "Needs you" uses the existing band slot.

   *Changes:* ADR-0034 item 19 ("no other Dunton item on the frame at rest") for the two vertical layouts only. **M**
4. **An open chat is a tab, shown in a "Chats" group above Tabs.** It lists only the chats open now in this space, like `chat-page`. Closing a chat closes the tab; the chat stays in the Project. *Changes:* the LOG "Chats replaces Thread" entry (adds where a chat lives); retires the Thread side panel. **S**
5. **One stream for Chats and Run receipts.** Filters: Needs you · Unread · Scheduled · Project. A Scheduled Run's result reads like a chat you can answer. *Changes:* ADR-0035 (how Runs relate to Chats); the scheduled-runs charter. **M**
6. **A scope card on every chat and Run.** It shows the Project, the Connections lent to it, the folder it works in ("Work in a folder" maps to a Files folder), its permission (Ask or Full access), and its cost. *Changes:* none. It shows ADR-0033 and ADR-0036 on screen. **S**
7. **Runs page with a week view** (Calendar · All Runs · History). The empty state is one example sentence, with no video and no suggestions from your data. It shows only when Agent Runs is on (charter master). *Changes:* none. **M**
8. **Two scopes for Skills: a Project, or the whole Profile.** Project Skills come first in the Ask box. Kits' suggested Skills become a "From kits" tab. *Changes:* ADR-0035 (Skills only as a Project part); closes charter open question 9. **S**
9. **Library tabs by kind:** Kept · Made · Files · Projects. "Made" is the shelf for Crafts. This settles the overlap: Knowledge and Files are owned in a Project, and Library lists them across the Profile. *Changes:* ADR-0025 amendment; ADR-0013/0014 (where Crafts are listed). **S**
10. **Overnight tidy.** A built-in Scheduled Run proposes Instructions and Knowledge clean-ups, and each one waits for Adopt. *Changes:* none (it sits under Agent Runs, off by default). **M**

## 5. Do not steal

- **A companion with a face as the owner of work.** It duplicates the Project and brings back the Agents object that ADR-0035 removed. The owner should be the work.
- **Six places at rest, even when empty.** A new person sees six nouns before they have any. Earned rows (steal 3) give the same reach with no noise.
- **Profiles listed as files** (`23.09.17`). A Profile is a security boundary; mixing it into a file list blurs the Banking promise.
- **An Apps catalogue in the sidebar.** Setup is not a daily place. Connections live on their page and appear where they are used.
- **Meetings as a place.** It is not in Dunton's scope.
- **Suggested routines from your private projects on first open, plus video empty states.** This breaks "Agent Runs off by default" and the ban on try-this (item 20).
- **A credits upsell in the chat panel.** Cost belongs in the scope card, not as a sales button.
- **Folders across the top that never meet the AI work.** Dunton's space already joins the two.

## 6. Questions for the founder

1. **Can a Chat, Skill or Scheduled Run exist outside any Project, at Profile level?** If yes (like Strawberry's global skills), a plain space can ask and repeat work without becoming a Project. If no, every part needs a Project.
2. **Should places show in the frame at rest?** (a) Earned rows in the two vertical layouts; this changes item 19. (b) Only in the space-label menu and ⌘K; item 19 stays, and places can be reached but are never seen.
3. **Chats and Runs: one stream or two lists?** One stream means a Run's result is a chat you can answer. Two lists means a Run keeps a separate receipt.

Sources (web): [Strawberry docs: Skills](https://docs.strawberrybrowser.com/knowledge/skills.md); [What is Strawberry](https://docs.strawberrybrowser.com/introduction/what-is-strawberry); [Strawberry 1.0 on Product Hunt](https://www.producthunt.com/posts/strawberry-1-0). One web source names nine preset companions in 1.0. "Dreams" was not found on the web; that point comes from the screenshot only.
