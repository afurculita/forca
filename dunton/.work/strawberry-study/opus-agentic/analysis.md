# Strawberry study — lens: doing and making (Opus)

Sources: the ten screenshots in `inspiration/strawberry/` (cited by time, e.g. `23.07.47`). Facts from Strawberry's public docs are marked **[web]**. My guesses are marked **[guess]**.

## 1. In five lines

1. Strawberry makes work that runs on its own *visible as a place*: a week calendar of Routines, a Run history, and results that come back as chats you can filter by "Needs input".
2. Every chat shows, beside it, who is working, which apps it may use, which folder it works in, and what it cost (3 credits this chat).
3. It starts automation from a sentence ("Every Monday at 9, summarize my inbox") and from suggestions written about *your* work ("Triage Deqo logs").
4. Dunton has the stronger rules (Ask / Full access per Run, receipts, Connections lent to one Run, local model by default) but almost no place where you *see* Runs living. That is why it feels less alive.
5. **Steal first:** Run results come back as chats in the Project's Chats, marked Unread or Needs input. This is the cheapest change that makes Runs feel present, and it breaks no consent rule.

## 2. How they do it

**Routines (`23.07.47`).** Three tabs: Calendar · All routines · Run history. Four "Suggested for you" cards, each one sentence in the first person ("Every weekday morning, I review the last 24 hours of Deqo prod and staging logs…"). Below them is a week calendar (8 AM–10 PM) with a "Show trigger runs" toggle, and a side list called "App triggers: None yet". The empty state is a 1:53 video plus one line: ask your companion "on a schedule… or when something happens". What it implies: a routine is a *chat that the clock starts*. You do not fill in a form; you ask. **[web]** Triggers are a daily time, an interval, cron, or an app event (e.g. a new email); each routine has its own run history; routines can be paused and reviewed (docs.strawberrybrowser.com/knowledge/routines). Why it works: the calendar answers "what will happen while I'm away" at a glance. The suggestions are specific to the person, so they feel like help, not ads. What is weak: suggestions name my own projects (Deqo, Avocabo, ARKI), so Strawberry has already read my history and memory to write them. That is the cost of feeling alive.

**Chat History (`23.05.46`).** Filters: Unread · Needs input · Archived · Routines ▾ · Companion ▾. What it implies: routine results *are* chats. A chat that is waiting on you is a first-class state. Why it works: one inbox for everything the assistant did, whether you asked just now or a schedule asked for you.

**The working chat (`chat-page.png`).** The right panel shows three groups. General: the companion (Ari) with a settings gear, plus Connect apps with app icons. Files: "Work in a folder". Credits: used this chat 3, available 1,189, Manage credits. The send box has a companion picker ("Default"). What it implies: scope is set *per chat*, at the moment of work, not in a distant settings page. Why it works: you can see what this one conversation is allowed to touch and what it costs. What is weak: the panel also sells "View plans… fewer interruptions". That makes interruptions a paid problem, not a safety feature.

**Companion and New tab (`23.08.43`).** A drawn character with an edit pencil, "Ari + Add", a prompt box ("I want to create a project for…"), chips (Create · Skills · Meetings · Apps · Help), and "Your first month in Strawberry" with four personal tasks. **[web]** Each companion has its own instructions, memory, files, routines, skills and app access (docs …/best-practices/memory-and-skills). So the companion is Strawberry's *unit of scope*: the thing that holds permissions and memory. Dunton's unit of scope is the Project.

**Apps (`23.09.04`).** "2 accounts connected" (GitHub, Google), then a catalogue grouped by job (Essentials, Productivity, Sales & CRM), and "Add Custom MCP". **[web]** Each app has per-action rules: Ask every time / Always allow / Disable. Grants can be permanent or last for one chat (docs …/ai/permissions). Consequential actions stop at an approval card that shows the payload (strawberrybrowser.com, marketing).

**Skills (`23.08.54`).** "Reusable instructions for your companions." Tabs: My skills · Shared with me · Official Skills, with Create Skill. The empty state offers "View Official Skills". **[web]** Skills made inside a companion live in its folder and come first in the slash menu.

**Library (`23.08.00`, `23.09.17`).** Artifacts · Projects · Companion files · All files. One made artifact is a `.md` file (18.5 KB, a Markdown tag). "All files" lists browser profiles next to folders, with Shared with / Last modified / Size. What it implies: what the assistant makes is a *file you own*, kept in one place. It is not left buried inside a chat.

**Memory and Dreams (`23.10.16`).** "Dream every night: … go through the day's notes and keep what's worth remembering. It runs after 03:00 on the first of your devices that's open, and uses credits. If you're low, the night is skipped." The switch is **on**. Why it works: the copy is honest about when, where, cost, and failure. What is weak: it is on by default, it spends money, and it saves memory with no review step on screen.

**AI Provider (`23.10.48`).** "Choose what pays for AI requests." You sign in with ChatGPT, see 100% of the allowance left, and add accounts. Settings also shows AI Permissions, Transcriptions, Voice commands and Sandbox.

**Meetings.** The sidebar and the chips name it; no screen shows it. **[guess]** It records and transcribes calls.

## 3. Steal list (ranked)

1. **Run results land as chats.** A Scheduled Run, or a Run you handed off, returns as a chat in the Project's Chats. It is marked *Unread* when done and *Needs input* when an Ask-mode step waits on you (scheduled firings already run in Ask mode). The Attention Inbox shows the same items; it does not hold a copy. **Changes:** the scheduled-runs charter ("results reach the person through the Attention Inbox and Resume") and the 11-04 "Chats replaces Thread" entry (Chats now also hold Run results). **Effort S.**

2. **A Runs view on the Project page:** Upcoming (a week strip), History (every firing with its receipt), Paused. It opens from the Project page (⌘J) and from ⌘K "Runs". There is no resting sidebar row. **Changes:** ADR-0035 and the charter line "Runs appear where they are used… no Agents list". This is a list of Runs, not Agents, so the ban holds. **Effort M.**

3. **The working panel on every Run and every Ask chat.** One small panel shows: Mode (Ask / Full access, with a switch that writes a receipt); *Connections lent to this Run* (each with "Take back"); Folder (the Project's Files, or "Choose a folder…"); Model ("On this Mac" or the provider's name); Cost ("free on this Mac", or tokens and money). **Changes:** none. It is the visible form of ADR-0033 items 6–7 and ADR-0036 item 3. **Effort S–M.**

4. **A schedule from a sentence.** Typing "every Friday at 4, summarise what this space kept" in Ask offers "Make this a Scheduled Run" with the parsed time shown, as a draft. If Agent Runs is off, ADR-0034 item 21 applies: the person took their own route, so a card says "Scheduled Runs are off. Turn on in Settings › Agent Runs" and opens that page. No card ever turns the master on. **Changes:** none (it uses item 21). **Effort S.**

5. **Suggested Scheduled Runs from your own receipts.** When you run the same Run by hand on three separate days, the Runs view, *when you open it*, offers "Run this every weekday at 9?". It is built from receipts only, not from browsing or Knowledge. **Changes:** ADR-0034 item 20, the discovery floor ("No try-this… for any item"). It narrows the floor to allow offers inside a view the person opened. It mirrors ADR-0036 item 13 ("Teach a Skill?"). **Effort M.**

6. **A "Made" shelf in Library.** Tabs: Made (Crafts and files a Run wrote) · Kept · Files. Each made item links back to the chat and receipt that made it. **Changes:** the ADR-0025 11-04 amendment (it adds the split, not a resting icon). **Effort S.**

7. **Per-action rules on a key Connection.** For an MCP or API Connection, each action can be Ask every time / Allowed in this Project / Never. "Never" is a floor that Full access cannot lower. Sign-in Connections stay read-only. Keep "Add your own server…" (a custom MCP) as a key Connection; it grants nothing until it is lent to a Run. **Changes:** ADR-0033 item 4 (a person-set floor) and ADR-0036 item 1. **Effort M.**

8. **Overnight Knowledge review, written as honestly as Dreams.** A Scheduled Run "Review today's notes overnight" that only *proposes* Memory records (Adopt needed, as Instructions already require). It runs on this Mac by default. The copy says when, on which Mac, the cost, and "skipped if the Mac is asleep". It sits under the Agent Runs master and is off by default. **Changes:** ADR-0035 (a new proposer) and the charter (a new row under Agent Runs). **Effort M.**

9. **Official Skills shelf.** Dunton-written Skills that arrive as untested drafts, the same as imports (ADR-0036 items 14–15). They are offered only in the Skills list of a Project. **Changes:** none. **Effort S.**

10. **The Run colour is the "face".** Strawberry's avatar tells you "someone is working". The Run colour already decided on 11-04 (Lavender, Sand, Sage, Slate) does the same job on the Run bar, the tab hover card ("A Run is working here") and the chat mark. Use it everywhere a Run shows. **Changes:** none. **Effort S.**

## 4. Do not steal

- **A named, drawn companion.** Persona and Steward stay off screen. The Run colour and the Project carry identity; a character makes permissions feel personal when they are policy.
- **App triggers** ("when a customer emails, draft a reply"). They need a Connection that listens all the time. That breaks ADR-0036 item 3 (lent to one Run, time-limited), and the scheduled-runs charter puts event wakes out of scope.
- **Dreams on by default, paid silently.** Memory changes need Adopt. Anything overnight sits behind the Agent Runs master.
- **Suggestions written from my history and memory** (the Deqo/Avocabo cards and "first month" tasks). Reading browsing to sell features breaks ADR-0036 item 13 and the reveal rule.
- **Meetings and transcription.** They record other people. That needs its own consent design, not a borrowed chip.
- **A global "Default" permission mode and "Always allow" across chats.** Dunton's per-Run Ask / Full access is clearer. Keep it.
- **"Upgrade for fewer interruptions".** Ask-mode stops are safety; never sell them away.
- **A sidebar row per object** (Routines, Apps, Skills, Meetings). Other analysts own the at-rest question. In my lens, Runs live on the Project page and in ⌘K.

## 5. Questions for the founder

1. **Where do Runs from all Projects meet?** A) Only on each Project page, plus ⌘K "Runs" for the cross-Project list. B) A Profile-level Runs page, like Strawberry's Routines, opened from the space-label menu.
2. **Who may suggest a Scheduled Run?** A) Only repeated receipts (the same Run on 3 days), so no model reads your work to pitch you. B) A model may also draft suggestions from Project Knowledge, with Answers on. That feels more alive but reads more.
3. **Overnight memory: in or out?** A) An off-by-default "Review today's notes overnight" Run that only proposes. B) No overnight memory work; Knowledge changes only when you ask.

---
Web sources: [docs.strawberrybrowser.com](https://docs.strawberrybrowser.com/), [Routines](https://docs.strawberrybrowser.com/knowledge/routines), [Memory and skills](https://docs.strawberrybrowser.com/best-practices/memory-and-skills.md), [Companions](https://docs.strawberrybrowser.com/ai/companions.md), [Permissions](https://docs.strawberrybrowser.com/ai/permissions), [Is it safe to let AI use my browser](https://strawberrybrowser.com/is-it-safe-to-let-ai-use-my-browser).
