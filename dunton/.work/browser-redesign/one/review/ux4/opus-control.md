# UX4 · AI and control · blind review (Opus)

Sidebar layout, `config=heaviest`, 1440 and 1024. Driven in headless Playwright through the core frame (`02-frame/core`, states `rest` and `lease`) and the three `51-lease-grant` variants (`requested`). Blind: no notes, briefs or earlier reviews read.

## 1. Verdict

**Almost.** The rules are better than Arc, Dia or Chrome with Gemini: nothing runs before you press Start. Every Run has a scope, a time limit and a log. Turning AI off clears it from the frame. But the Run's own result names sources outside the scope it promised. And "AI off everywhere" reads as "off only in Studio". A careful person stops trusting the browser at exactly those two spots.

## 2. Felt score (1 calm – 5 bloated)

| Surface | Score | Why |
|---|---|---|
| ⌘K / address box with AI | 2 | Three plain rows: Search, Ask about this page, Start a Run. The extra "Search Onboarding redesign · Tab ↵" row is noise. |
| Run access ask | 3 | The Run review before Start is clear. But there are three different ask designs, with different times and words. |
| Run log | 2 | Short and dated, and it shows what was blocked. Some lines contradict each other (see 3.1 and 3.5). |
| Settings | 4 | Four layers of AI control, a scope chip on most rows, and every row repeats its value under its label. |

## 3. The 10 worst problems, ranked

**3.1 The result cites sources the Run was never given.** Where: Run result, after "See the result".
- Words: "Sources: Pricing · Persona, Pricing · Onfido, onfido-pricing-2026.pdf and the Persona quote email."
- Before start it said: "What it gets · 2 items · Pricing · Persona, onfido-pricing-2026.pdf". The result says: "This Run saw: Onboarding redesign and 2 items from it."
- Why it hurts: an email the person never handed over shows up as a source. That breaks the main promise.
- Smallest fix: the Sources line lists only granted items. Any other source gets its own flagged line: "Also read: Persona quote email (not in what you gave it)".

**3.2 There is no "AI off everywhere", and the end state reads wrong.** Where: Settings › Answers and Runs.
- After both switches are off, the rows read "Off · Only in Studio". After setting the scope chip to "All Profiles", they read "Off · From Studio" next to a chip that says "All Profiles".
- Searching "turn off ai" finds only "AI in this Project".
- Why it hurts: the person cannot tell whether AI is still on in Personal or Halden.
- Smallest fix: one top row, "AI · On / Off in every Profile". Its status words are "Off in all Profiles". Settings search matches "AI off" to that row.

**3.3 The page answer never arrives, and it cannot be stopped.** Where: Threads panel after "Ask ↵".
- Words: "Claude is answering from this page's text. The answer appears here and is kept as a Thread in Onboarding redesign." Still the same after 9 s.
- No Stop button and no reply box.
- Why it hurts: the person has sent page text and gets no way to cancel it or see progress.
- Smallest fix: add a Stop button next to the status. Stream the answer. Put a reply box under it.

**3.4 A working Run shows nothing about what it is doing.** Where: the Run page while it works.
- Words: "Working · started just now · it stops by itself after 30 minutes" and "You can leave this page." The rest of the page is empty.
- Why it hurts: the log ("What this Run did") only appears after the Run finishes or is stopped. You cannot watch it.
- Smallest fix: show the "What this Run did" list live while it works.

**3.5 The stop message contradicts the log, and form values are hidden.** Where: the Run page after "Stop Run".
- Words: "Stopped by you just after it started. Nothing was saved to the Project." But the log shows 15:05, 15:06 and 15:08 "Filled a form on Pricing · Persona — Company, Monthly volume".
- Why it hurts: three minutes is not "just after". And the log does not say what it typed into a vendor's form.
- Smallest fix: write "Stopped at 15:08 after 3 steps". Show the values: "Company: Halden · Monthly volume: 800".

**3.6 More permission silently means fewer tabs.** Where: Run review › Before it starts.
- Choosing "Read, fill and send" changes "Your tabs" from "Pricing · Persona, Document verification · Onfido" to "Pricing · Persona". Nothing says why.
- Why it hurts: the scope changes without the person asking for it.
- Smallest fix: add one line under the radio: "Sending is allowed on Pricing · Persona only."

**3.7 Internal IDs and jargon in the trust surfaces.**
- Words: "Run r-412 wants to use 2 tabs of yours for 30 minutes", "Run r-412 has access to 2 tabs…" (the access bar), "Uses: Local worker, on this Mac", and "Claude · 1 answer · up to 20k tokens · ends 15:50 · checked by the Runtime and the browser" (the Ask box).
- Why it hurts: a careful person cannot check "r-412", "tokens", "Runtime" or what "ends 15:50" means.
- Smallest fix: name the Run by its task ("Compare pricing…"). Use "Runs on this Mac". Cut the Ask line to "Sends this page's text to Claude."

**3.8 Three different access asks, and the real flow uses none of them.** Where: `51-lease-grant` a, d and g compared with the core Run.
- Variant a: "Allow" for 30 minutes. Variant d: "Allow 30 minutes" with tabs hidden behind "2 tabs ▾". Variant g: "15 Minutes · Read each page once" plus a second "Review approval" step.
- In Sidebar, d's popover covers the tab list it is asking about. At 1024, its "Allow 30 minutes" button is cut off at the bottom edge.
- Why it hurts: the same permission looks and lasts differently each time.
- Smallest fix: keep one ask. Name the tabs in it. Anchor it beside the sidebar, not over it.

**3.9 The AI layers in Settings are hard to place.** Where: Answers and Runs.
- There are four rows: Answers (scope chip), Agent Runs (scope chip), "AI in this Project · From Profile / Off" and "AI in this space · Allowed here / Off here". After a change, the space row reads "Off here · Only in this space".
- It never names the space. The Project and space rows vanish when the switches are off.
- Smallest fix: label the row "AI in KYC flow". Drop "· Only in this space". Keep the rows visible but disabled, with "AI is off for this Profile".

**3.10 Settings noise and unexplained link words.** Where: all Settings rows, and Links and search.
- Every row repeats its value under its label, for example "New tabs show / Home" beside a selected "Home".
- "Links from this site · No rule". "Links from other apps open as · A Glance": "Glance" is never explained.
- There is no setting for whether page links open in a new tab.
- Smallest fix: show the echo line only when the scope differs from the default. Rename "No rule" to "Like other sites". Add a hint: "Glance: a small window over your page".

Smaller, not ranked:
- The "Agent Runs: Off" toast stays on screen across several views, and wraps onto two lines.
- The "Ask about this page" option does not repeat the typed question.
- The frame for one space is findable, but only through a chip that reads "All Profiles". The menu then offers "Only in this space, KYC flow".

## 4. Three things better than Arc, Dia or Chrome with Gemini

1. **A review before anything runs.** It says "Opens Run review. Nothing runs until you press Start run." The review shows a plain scope, a time limit, "Read and fill only" or "Read, fill and send", and "It can't save to the Project without you." None of the three rivals shows this before an agent acts.
2. **Access you can see and the log shows what was blocked.** Granted tabs are hatched. A top bar shows "15 min left" and "End access". The result says "It didn't send, download or upload anything. Dunton blocked 1 thing outside what you allowed." The log shows the exact blocked inbox.
3. **AI off really is off in the frame.** The Thread marks leave the tabs. ⌘K shows only Search. The Runs menu and Project Home keep nothing AI-shaped. AI can also be kept out of one space, and the frame changed for one space.
