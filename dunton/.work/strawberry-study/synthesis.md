# What Dunton steals from Strawberry: synthesis (2026-11-04)

Five analysts, each alone: Opus (the model), Opus (doing and making), Fable (experience), Fable (craft),
Astra (cold read). Files in this folder. Source: ten screenshots in `inspiration/strawberry/` and
Strawberry's public docs (marked [web] in the analyses).

## The finding in one line

**Strawberry's companion is Dunton's Project with a face.** Each companion owns instructions, memory,
files, skills, routines and apps [web], exactly the parts ADR-0035 gives a Project. Dunton already has
the better owner (the work, not a persona) and the stronger rules (per-Run Ask / Full access, Adopt
before memory changes, Connections lent to one Run). What Dunton lacks is **places**: Strawberry lets
you go to Chats, Routines, Skills, Library; Dunton's parts "appear where they are used" and cannot be
visited. That is why Strawberry feels alive and Dunton feels hidden.

## Steal (ranked by agreement)

1. **A scope card beside every chat and every Run** (5 of 5). Answered from (Knowledge, Files) ·
   Could reach (Connections, each with "Take back") · Folder · Ran on (this Mac / a service) · Mode
   (Ask / Full access) · Cost (only with a paid service). No upsell. Changes no decision: it puts
   ADR-0033 and ADR-0036 on screen.
2. **"Waiting for you" as a state, and Run results come back as chats** (5 of 5). A finished Run lands
   as an unread chat in its Project's Chats; a Run in Ask mode stopped at a question is "Waiting for
   you" (a dot on the space label, a filter in Chats and Runs). Separate "needs an answer" from "needs
   your approval" (Astra).
3. **The parts become places** (4 of 5): one page each for **Chats, Runs, Skills, Files** (and
   Connections), listed across the Profile and filtered to "This Project" when you are in one; pages
   with an address (`dunton://chats`); an open chat is a tab. How they show at rest is the founder's
   question (Q1).
4. **A Scheduled Run is one sentence in your words** (4 of 5): "Every weekday at 9, summarise what
   Deqo logged overnight." The sentence is the card and the spec. Typing such a sentence in Ask offers
   "Make this a Scheduled Run" (with Agent Runs off, the card that says how to turn it on). A Runs page
   shows Upcoming, History (each with its receipt), Paused; a week view is optional.
5. **What Dunton makes has its own shelf** (4 of 5): Library gets **Made**; each made file or Craft
   links back to the chat or Run and sources that made it. ("It can also make things.")
6. **Skills you can inspect** (3 of 5): a card with purpose, source, version, the Connections it needs,
   and "Untested"; Project Skills first, Profile Skills next (Q2).
7. **Every part and every switch explains itself in one line** (craft): "Skills are steps Dunton learned
   from you and can repeat." Toggles in Settings say why, when, on which Mac, and the cost, as honestly
   as Strawberry's "Dreams" copy.
8. **Warmth from words, not a face** (Fable): sentences in the person's own nouns, "you", never "I", a
   name or an avatar. On a Project's Home, at most three such lines (Q3).
9. **Overnight tidy, as a proposal** (4 of 5 mention it): a Scheduled Run "Review today's notes
   overnight" that only proposes Memory records (Adopt needed), on this Mac, off by default (Q4).

## Do not steal (unanimous)

- The companion with a face, anywhere. A face cannot say which model, account or grant acted.
- Six or seven places in the sidebar at rest, even when empty.
- Credits and "View plans… fewer interruptions" inside the chat panel. Ask-mode stops are safety.
- Browser Profiles listed as files in Library (a Profile is a security boundary).
- App triggers that listen all the time ("when a customer emails…"): it breaks "lent to one Run".
- "Dreams" on by default, paid silently; suggestions written from your private history.
- Meetings and recording (other people's consent; out of scope).
- Words: "Add Custom MCP", "Sandbox", "AI & Connected Apps", "Dreams", "Official Skills" as a store.

## My recommendation on the open questions

- **Q1. How the places show at rest.** The two vertical layouts get **earned rows**: a place appears
  only once it holds something (an empty Profile looks exactly like today), with a count. Tab strip and
  One row: the places are a section of the space-label menu and ⌘K. And any place can be **pinned by
  choice** into the two slots by the address (Astra), not only learned. Changes ADR-0034 items 19–20 and
  the "no resting Library icon" amendment, for the vertical layouts and for chosen pins only.
- **Q2. Profile-level parts.** Yes for Chats and Skills (a plain space can ask and repeat without
  becoming a Project); Scheduled Runs stay in a Project (they need Knowledge to be useful).
- **Q3. Warmth.** Yes to the three lines, on a Project's Home only, never on a plain space or ⌘T.
- **Q4. Overnight tidy.** Yes, off by default, under Agent Runs, proposing only.
- **Make:** Crafts first (ADR-0013/0014 timing stands); the Made shelf comes with them.

## Decisions this would change (to log when the founder confirms)

ADR-0034 items 19 and 20; ADR-0035 item 5 ("appear where they are used" → "and in one page each");
ADR-0025 amendment (Library: Made shelf; Expand opens `dunton://library`); the scheduled-runs charter
(results as chats); LOG 11-04 "Chats replaces Thread" (Chats also hold Run results).
