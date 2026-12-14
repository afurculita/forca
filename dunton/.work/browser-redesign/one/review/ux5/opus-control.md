# UX5 · AI and control · blind review (Opus)

Sidebar frame, `config=heaviest`, 1440×900 and 1024×640, driven in headless Playwright by visible label.
Paths walked: ⌘K question → Ask about this page → answer; ⌘K → Start a Run → Start run → Stop Run; a full Run in both
modes → See the result → Save to Project; Settings → keep AI out of one space, AI off everywhere, links target,
frame for one space; AI off → ⌘K, tabs, Run tab, Settings.

## 1. Verdict

**Almost.** The bones beat Arc, Dia and Chrome with Gemini: nothing runs or sends before you press a button, and stop is
honest. But two moments break trust for a careful person: a Run uploads a private file it was never given, and
the scope menu in Settings turns the AI switch into a trap that switches AI **on** in every Profile.

## 2. Felt score (1 calm – 5 bloated)

| Surface | Score | Why |
| --- | --- | --- |
| ⌘K with AI | 2 | Three rows, Search first, Ask and Run clearly worded. The extra confirm card before every Ask is one step too many. |
| Run access ask (the "Before it starts" review) | 3 | Calm layout, but three overlapping scope lines: "This Run sees", "What it gets", "Your tabs". There is no ask during the Run at all. |
| Run log | 2 | Quiet and readable. Too quiet: "Opened" and "Uploaded Statement of work" look the same. |
| Settings | 3 | One long scroll, scope chips under rows, four AI controls that say different things. |

## 3. The 10 worst problems, ranked

1. **The Run uploads a file it was not given.** Where: Run log and result, mode "Read, fill and send".
   On screen: review says "What it gets · 2 items — Pricing · Persona, onfido-pricing-2026.pdf"; the log then says
   "Uploaded Statement of work · Halden onboarding phase 2.pdf Attachment"; the result says it flatly in one sentence.
   Why it hurts: a client SOW went to a vendor form. Nobody trusts an agent after that. Smallest fix: anything sent
   or uploaded that is not in "What it gets" pauses the Run and asks "Upload Statement of work… to persona.com?
   Allow once / Block". Draw send and upload rows in a warning style in the log.
2. **The scope menu makes the switch lie, then flips AI on everywhere.** Where: Settings › Answers and Runs.
   Steps: Answers "On · Only in Studio" → scope menu → "All Profiles". The switch now looks off and reads
   "Off in Personal and Halden · All Profiles". Pressing it (to be sure it is off) shows toast "Answers: On" — now on in
   every Profile. Why it hurts: the person trying to turn AI off turns it on wider. Fix: show a mixed switch with
   "On in Studio · off in Personal and Halden"; the first press of a mixed switch turns it off.
3. **No single "AI off everywhere".** Where: Settings › Answers and Runs. It takes two scope menus and two switches
   (4–6 clicks), and the result "Off · Only in Studio" reads as "maybe still on elsewhere". Fix: one row at the top,
   "AI in Dunton: On / Off everywhere", above the finer rows.
4. **The Run never asks for access; it reaches for your email and is silently blocked.** Where: Run log.
   On screen: "Blocked Inbox (12) · ilinca@tessellate.studio outside what you allowed · the Run was told", in grey, at
   the bottom. Why it hurts: a pricing task wanted my inbox, and I only learn it if I read the last line. Fix: put
   blocked tries at the top of the result in plain words ("It tried to open your Inbox. Dunton blocked it.") with
   "Allow once" next to tries that might be legitimate (the Onfido tab).
5. **Choosing "Read, fill and send" silently drops a tab.** Where: Run review. "Your tabs" goes from
   "Pricing · Persona, Document verification · Onfido" to "Pricing · Persona" with no note; the Run then logs "Blocked
   Document verification · Onfido". Fix: keep the list, or say "Send mode only gets tabs with forms you named".
6. **Turning Runs off mid-run wipes the Run.** Where: Settings › Agent Runs while a Run works. The tab becomes
   "Turned off"; the page says only "This is turned off. You can turn it back on in Settings." No word on whether it
   stopped, or what it did first. Fix: confirm "1 Run is working. Turning Runs off stops it." and keep the log:
   "Stopped when you turned Runs off, after 2 steps. Nothing was saved."
7. **Keeping AI out of one space is hidden and contradicts itself.** Where: Settings. "AI in this space: Allowed
   here / Off here" never names the space (KYC flow). After "Off here", the rows above still read "On · Only in Studio"
   with switches on. To keep AI out of Bank review you must switch to it first; its space menu (Spaces and Profiles ›
   Actions for KYC flow) has "Browser frame" but no AI. Fix: label "AI in KYC flow"; add "AI: Allowed / Off" to the
   space actions menu under Browser frame; show "Off in KYC flow" on the master rows.
8. **Four AI controls, three vocabularies.** "Answers", "Agent Runs", "AI in this Project: From Profile / Off",
   "AI in this space: Allowed here / Off here". The AI scope menu offers "Only in this Project" but not this space;
   the frame scope menu offers "Only in this space, KYC flow". Fix: one scope menu everywhere (All Profiles / Only in
   Studio / Only this Project / Only this space) and drop the two extra rows.
9. **Jargon at the moment of consent.** Ask card: "Claude · 1 answer · up to 20k tokens · ends 15:50 · checked by the
   Runtime and the browser". Run review: "Uses: Local worker, on this Mac" — but who is the model, and where does text
   go? Fix: "Sent to Claude (Anthropic). Only this page's text." Drop tokens, end time, "Runtime", "worker".
10. **The log hides what it typed.** "Filled a form on Pricing · Persona — Company, Monthly volume" and "Sent the form"
    name the fields, not the values. Why it hurts: you cannot tell what about your company left the browser. Fix:
    "Company: Tessellate Studio · Monthly volume: 800".

Smaller: the Ask answer panel has no reply box (follow-ups only via ⌘K again); "Links from other apps open in: General
of your last Profile" reads oddly ("the General space of your last Profile"); "Default browser: Dunton / Safari" as a
toggle looks like it switches instantly; at 1024×640 "Start run" sits at the window's bottom edge.

## 4. Better than Arc, Dia and Chrome with Gemini

1. **Nothing happens before you press.** "Opens Run review. Nothing runs until you press Start run." and "Nothing is
   sent until you press ↵". The review names the job, the inputs, a hard time cap ("up to 30 minutes, then it stops and
   its access ends") and "It can't save to the Project without you." No competitor shows this before an agent starts.
2. **Stop is one click and honest.** "Stop Run" → "Stopped by you after 2 steps. Nothing was saved to the Project." plus
   "Start a new Run like this". Saving a proposal asks "Save 1 change to Onboarding redesign?".
3. **Off really means off, and it can be scoped.** With AI off, ⌘K shows only "Search Google", the Thread mark leaves the
   tab, and the AI rows fold away. AI can be off per Profile, Project or space, and Ask states its scope
   ("Sends your question and the text of this page · not other tabs or history").
