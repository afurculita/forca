# UX3 · AI and control · blind review (Opus)

Sidebar frame, `config=heaviest`, 1440×900 and 1024×640, cream. Driven by visible labels in headless Playwright.
Where the click path dead-ended, I opened the next Run state by its link (`17d-run-review/d`, `51-lease-grant/d`, `52-lease-audit/g`) and say so below.

## 1. Verdict

**No.** The words promise more care than Arc, Dia or Chrome with Gemini ("Nothing runs until you press Start run"). But the Run path breaks that promise. Problems: you can't start a Run from ⌘K. Start run opens a different Run. The riskiest access is ticked for you. Time and tab counts disagree. The result never says the Run sent a form and uploaded a file. Turning AI off works in one Profile only and leaves AI controls behind.

## 2. Felt score (1 calm – 5 bloated)

| Surface | Score | Why |
|---|---|---|
| ⌘K with AI | 2 | Rows are quiet. But "Start a Run" shows up for every query, even "what". And "Show my history" is the selected row for a question. |
| Run access ask | 2 | Calm and on the tab itself. It is light on the page but heavy on trust: risky default, numbers that disagree. |
| Run log | 2 | The Run page log is one line ("15:02 Run r-415 read 3 of 5 sources"). Too thin. The full log is a different page with no link to it. |
| Settings | 3 | One long page. Each value shows twice (as the title's subline and as the selected option). Four AI controls overlap. |

## 3. The 10 worst problems, ranked

1. **The Run from ⌘K can't be started.**
   - Where: ⌘K → "Start a Run: “compare pricing…”" → the Run tab.
   - On screen: "Nothing runs until you press Start run." · "From the command box. Nothing has run yet."
   - The page shows steps 1–2 only. There is no Start run, no Not now and no step 3. Enter, ⌘Enter and Tab do nothing.
   - Why it hurts: the main AI task dead-ends. You learn that the text can't be trusted.
   - Smallest fix: show step 3 "Before it starts" with Not now / Start run on this page.
2. **Start run opens a different Run in another space.**
   - Where: Run page "Compare persona and onfido pricing" → Start run.
   - What happens: the page becomes "Summarize Tokio issue #6431". The sidebar jumps to "Async runtime evaluation · Studio · Sync engine". The selected tab is "Task starvation under hea…" and the address bar says github.com, while the Run page is showing.
   - Why it hurts: you can't tell what you just let loose.
   - Smallest fix: stay in the same space, on the same Run, titled with your own words. Select the Run tab.
3. **The riskiest access is ticked for you.**
   - Where: step 3 "It may" and the tab popover "A Run asks for this tab".
   - On screen: "Read and fill only / ✓ Read, fill and send" · "Allow 30 minutes".
   - Why it hurts: sending is the one thing a careful person never wants switched on by default.
   - Smallest fix: tick "Read and fill only" by default. When sending is picked, the button says "Allow sending for 30 minutes".
4. **The ask contradicts itself.**
   - Where: three places. Step 3 says "Time: up to 10 minutes, then it stops and its access ends" and "Your tabs: Pricing · Persona". The request says "This Run asks to use 2 of your tabs in Studio · Halden for 30 minutes: Pricing · Persona and Document verification · Onfido." The popover says "Which tabs: Pricing · Persona".
   - Why it hurts: 10 vs 30 minutes and 1 vs 2 tabs. You can't tell what you are granting.
   - Smallest fix: use one time and one tab list everywhere. A request for more than the grant says so, e.g. "More than you allowed: +1 tab, +20 minutes".
5. **The result hides what the Run did.**
   - Where: Run result.
   - On screen: "Finished · 3 findings and 1 proposal to review", then "Save to Project…". Nothing about actions, and no link to the log.
   - The log has these lines: "15:09 Sent form on Pricing · Persona" and "15:11 Uploaded Statement of work · Halden onboarding phase 2.pdf".
   - Why it hurts: a contract file went to a vendor during a "compare pricing" task, and the summary says nothing.
   - Smallest fix: add one line to the result, "It sent 1 form and uploaded 1 file · See what it did", that links to the log.
6. **The log contradicts itself.**
   - Where: Browser access page.
   - On screen: "No forms sent in this access." sits above "15:09 Sent form on Pricing · Persona". Also "On: Pricing · Persona", yet "15:06 Opened Document verification · Onfido".
   - Other mismatches: "Run r-412" here vs "r-415" on the Run page. "From Halden · Profile: Studio" vs "Studio · Halden" everywhere else.
   - Why it hurts: an audit log that disagrees with itself is worse than none.
   - Smallest fix: build the summary line from the rows. Mark any action outside the grant: "Outside what you allowed".
7. **The scope line says you picked items you never picked.**
   - Where: Run review and result.
   - On screen: "This Run sees: this Project + 2 items you picked" (I picked nothing). "What it gets · 2 items" (Pricing · Persona, onfido-pricing-2026.pdf). Yet the result's Sources include "Pricing · Onfido … and the Persona quote email".
   - Why it hurts: you can't tell what the model read.
   - Smallest fix: say "2 items Dunton suggested · Change". List sources per finding, as links, not pooled at the end.
8. **AI off is per Profile only, and it leaves traces.**
   - Where: Settings → Answers and Runs. The scope menu offers only "Only in Studio" / "Only in this Project, Onboarding redesign". There is no "Everywhere".
   - Left after turning both switches off:
     - "AI in this Project · From Profile" and "AI in this space · Allowed here" still show.
     - The Project menu still offers "Turn off AI in this Project" / "Turn off AI in Halden only".
     - The Thread mark is still on the "KYC vendor comparison" tab (seen with `ai=off`).
   - Why it hurts: "off" should mean off, in every Profile.
   - Smallest fix: add an "Everywhere" scope and use it as the default when turning off. Hide the Project and space AI rows when AI is off.
9. **Four AI layers, and the screen never says which one wins.**
   - Where: Settings → Answers and Runs. After "AI in this space: Off here", Answers still reads "On · Only in Studio" and Agent Runs reads "On".
   - "AI in this space" doesn't name the space. The frame scope menu does: "Only in this space, Halden".
   - "Halden" is both a space ("Studio · Halden") and a Profile ("Halden · General", "Halden · Compliance" in the links menu).
   - Why it hurts: you can't check your own setting.
   - Smallest fix: show the result on the switch: "On in Studio · Off in Halden". Name the space in the row: "AI in Halden". Use one name per thing.
10. **Ask about this page: jargon, no progress, no Stop.**
    - Where: ⌘K → "Ask about this page".
    - The confirm card says: "Claude · 1 answer · up to 20k tokens · ends 15:50 · checked by the Runtime and the browser".
    - The panel then says: "Claude is answering from this page's text." There is no spinner and no Stop. After 3.5 s there is still no answer, and the new Thread is not in "Recent".
    - Why it hurts: you can't stop what you started, and the tokens/Runtime words mean nothing to you.
    - Smallest fix: write "Sends this page's text to Claude. Nothing else." Add a Stop button while it answers.

Also seen, smaller:
- Typing a question puts "Show my history" first and selected ("what" + Enter opens History).
- Typing fast into the address box (10 ms per key) kept only the first word. At 60 ms per key every word was kept.
- Three buttons share the name "Where this applies: Only in Studio", so a screen reader can't tell them apart.
- The words "Local worker · Ask" and "r-415" mean nothing to a user.
- The "Browser frame: One row" toast doesn't say "only in Halden".

## 4. Three things better than Arc, Dia and Chrome with Gemini

1. **Nothing starts silently, and the limits are written down.** The ⌘K row says "Opens Run review. Nothing runs until you press Start run." The grant lists "Uses Local worker, on this Mac", "up to 10 minutes, then it stops and its access ends" and "It can't save to the Project without you." None of those three browsers states a time limit or a save boundary before an agent acts.
2. **Stop is one click, and the stopped state says what was kept.** It reads "Stopped by you at 6 minutes. Nothing was saved to the Project. It had read 3 of 5 sources." The access log records each action with "Values not kept", including "Refused Inbox (12)". The tab the Run uses wears a hatch mark in the sidebar.
3. **Settings show where each change applies, with Undo.** Every scoped row names its reach ("Everywhere / Only in Studio / Only in this space, Halden"). Setting the frame for one space took two clicks, changed live, and showed an Undo toast. With AI off, ⌘K shows only "Search Google for …", with no AI rows left behind.
