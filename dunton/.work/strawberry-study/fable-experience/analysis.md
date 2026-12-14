# Strawberry study — lens: the person's experience (Fable)

Screenshots cited by time stamp (`inspiration/strawberry/`); `chat-page` is the chat.

## In five lines

1. Strawberry feels like a colleague on day one because it speaks in sentences, in your nouns, before you have done anything: "Every weekday morning, I review the last 24 hours of Deqo prod…" (23.07.47), "Build Avocabo summary evals" (23.08.43).
2. Its empty rooms teach by one example sentence, not by a form (Routines, 23.07.47).
3. Its chat list is an inbox, not a transcript pile: "Unread", "Needs input" (23.05.46).
4. It is honest about money and timing in plain words (Dreams, 23.10.16; AI Provider, 23.10.48).
5. Dunton lacks all four, and has banned the thing that carries them in Strawberry: a face. **Steal first: sentences in the person's nouns, without the face.**

## How they do it

**New tab (23.08.43).** A drawn avatar, Ari, centre screen with a pencil to edit it; a pill "Ari · + Add" (more companions); a prompt box "I want to create a project for"; chips Create · Skills · Meetings · Apps · Help; "Some ideas for you"; a card "Your first month in Strawberry — I've picked these activities for you"; four ideas naming the person's real work (Avocabo, Deqo). Model: every new tab is a conversation; the browser comes second. Day one it works: you are greeted by name with things about your life, so you feel capable in a minute. Week four it fails: the Tabs list shows three "New Tab" rows (23.08.54). The person hit ⌘T to browse and got a face and a prompt, three times.

**Chat (chat-page).** The person typed "hey"; the reply: "Hey Alex! What are we working on tonight?"; the chat named itself "Evening chat with Alex". Right panel: Ari, "Connect apps", "Work in a folder", Credits ("Used this chat 3 · Available now 1,189"), a yellow "View plans — Upgrade for more intelligence and fewer interruptions", and a footer "Strawberry works best as your default browser." The warmth is cheap to make: your name, the time of day, a question back. The chill sits in the same panel: a credit meter and an upsell beside the friend. A colleague who is also the cashier.

**Chat History (23.05.46).** Filters Unread · Needs input · Archived · Routines · Companion; "Today: Evening chat with Alex"; "Last month: Getting you set up · 27 Oct". "Needs input" and "Unread" state the model: chats are work that happens without you and then waits on you. This is the week-four surface; it answers the one morning question, what needs me.

**Routines (23.07.47).** "Suggested for you": four first-person cards in the person's nouns (Deqo, Avocabo, ARKI); one is "Personalized Strawberry tips — Once a week, I suggest one new way Strawberry could save time", an advert with a schedule. A full-height empty week calendar, a 1:53 video with a presenter's face, and: "No routines yet. Ask your companion to do something on a schedule, like 'Every Monday at 9, summarize my inbox,' or when something happens, like 'When a customer emails about an invoice, draft a reply.'" That sentence is the best teaching on the ten screens: both trigger kinds, by example, asking nothing. The calendar is the worst: a demo of a feature you do not have.

**Library (23.08.00, 23.09.17).** One artifact card and a floating "Watch tutorial". In All files, browser profiles ("Temp 2 · Browser profile · 3 items") share a table with a folder "onboarding". A person cannot say what is inside "Temp 2" or why it is a file: the companion's own storage shown as yours.

**Skills (23.08.54).** "Create and manage reusable instructions for your companions." My skills · Shared with me · Official Skills; empty: a cube, "No skills yet", two buttons. Cold: no example sentence, so a person does not know what a skill would say; "Shared with me" is a room for a team the free user is not in.

**Apps (23.09.04).** "2 accounts connected." Connected first (GitHub, Google), then a store by category. Works because the first row is what you already have.

**Memory (23.10.16).** Dreams: "Each night, your companions go through the day's notes and keep what's worth remembering. It runs after 03:00 on the first of your devices that's open, and uses credits. If you're low, the night is skipped." On by default. The sentence says when, where, what it costs and what happens if it cannot run: the bar Dunton's receipts should meet. The default (on, at night, unseen) is the opposite of Dunton's.

**AI Provider (23.10.48).** "Choose what pays for AI requests." "100% of your Strawberry allowance left." Plain money words.

**Sidebar, everywhere.** Nine pinned sites, seven object rows, Chats, Tabs, "FREE PLAN". Day one you see the whole map in a minute. Week four the rows sit there whether used or not; Meetings and Skills stay empty rooms.

**Capable:** sentences in your nouns; one example per empty room; the map seen once; a list of what needs you. **Demo:** the empty calendar, "Shared with me", "Create team", three New Tab rows, "Temp 2" as a file, a tutorial button in an empty library. **Annoying to someone who just wants to browse:** a face on every ⌘T, a credit meter in the chat, the default-browser footer, a weekly tips routine.

## The persona rule, honestly

Dunton bans a named character because it "suggests standing memory and standing power" (ADR-0035). On these screens the warmth comes from words, not the drawing: "Hey Alex", "tonight", "I've picked these for you", "Every Friday afternoon, I summarize…". The face does one real job: it is where you click to see who knows what about you (the pencil on the avatar; "each companion's notes and dreams in its Memory tab", 23.10.16). Dunton already has that place: Knowledge › Instructions.

So bend this far and no further: **a voice, not a character.** Dunton may say "you" and your nouns, in full sentences, at the moments it already speaks (the Home line, an empty part, a receipt). It never says "I", never has a name or a face, never greets on ⌘T. A Run speaks as its receipt: "Checked Deqo logs. Three things need you." ADR-0035's reason stays whole; most of the warmth comes over.

## Steal list

1. **Sentences in your nouns, no face** · A Project's Home (Answers on) offers up to three things in second person from what the space kept: "Summarise what Lighthouse kept this week", "Save the Deqo log check as a Skill" · ADR-0034 item 20 (the open "Home line vs no try-this" question) · M.
2. **Empty rooms teach by one example sentence** · Skills and Runs parts, when empty: one line each, e.g. "A Run can happen on a schedule ('Every Monday at 9, …') or when something happens; turn on Agent Runs in Settings to start one." No video, no form · none · S.
3. **"Waiting on you"** · One filter on a space's Chats and Runs: a Run in Ask mode stopped at a question, or an answer that arrived while you were away · adds a state to ADR-0033 receipts · M.
4. **Dreams-grade sentences for every unattended thing** · Each Scheduled Run and "Summarise what this space kept" says when, on which machine or provider, what it costs, what happens if it cannot run · none; strengthens ADR-0033 · S.
5. **Suggested Runs as full sentences** · Runs part, Agent Runs on: "Every weekday at 9, check Deqo's logs and leave a note here" with "Start this" · none (ADR-0035); fills the open "suggested Skills in kits" line · S.
6. **"What you already have" first** · Connections lists the signed-in sites a Run could borrow before anything to add · none (ADR-0036) · S.
7. **A paced "getting to know Dunton" list you open yourself** · One ⌘K row and a Help page you tick through; never on Home, never a badge · none while opt-in (item 20 floor) · S.
8. **Chats name themselves plainly** · From the first question ("Why Deqo logs spike"), not the hour or the person · none · S.
9. **Run history as a list** · "Last ran · Next run" per Run; no week grid · none · S.

## Do not steal

- The avatar on the New tab: a face on ⌘T makes browsing a conversation you did not ask for (three New Tab rows, 23.08.54).
- Credits and "View plans" in the chat panel: the friend becomes the cashier.
- The default-browser footer and the weekly tips routine: adverts inside the work.
- Browser profiles in the files table: the model's storage shown as yours.
- The empty week calendar and "App triggers: None yet": a demo of a feature you lack.
- "Shared with me" and "Create team" for one person: rooms for a team you are not in.
- Dreams on by default at 03:00: take the sentence, keep off-by-default.
- Seven resting sidebar rows: the week-four price of the day-one map; Dunton's palette lists what is on.

## Questions for the founder

1. **Home line:** does a Project's new tab show up to three grounded sentences (bending ADR-0034 item 20 for Home only), or does Home stay blank with the ideas behind one ⌘K row?
2. **Voice:** may Dunton speak in sentences with your nouns ("Three things from Deqo need you"), or only in labels ("3 waiting")? Both keep the no-character rule; only one is warm.
3. **Waiting on you:** one Profile-level list across all spaces (a new resting item, against quiet-at-rest), or only inside each space's Chats and Runs?
