# Brief 5 — Fable review: making the four parts powerful (2026-11-04)

Read: brief 5, `debate-synthesis.md`, `agents-fable.md`. Paths below are under `docs/`.

## 1. Ranked recommendations

1. **The receipt is the raw material.** A Run's receipt already lists each page, step, grant and result (ADR-0033:54). "Save as a Skill" turns a receipt into a Skill; "Schedule" turns a Skill into the agent people want. No separate recorder. 80%.
2. **Two kinds of Connection: Site and Key.** A Site Connection is a sign-in the browser already holds; no key, works through a Browser Lease (`GLOSSARY.md:356`). A Key Connection is a token in the OS credential broker (`DUNTON.md:334`). Site first, Key second. 75%.
3. **A Run is a tab group.** Watch it where it works, click in to take over, close it to stop (`browser-agent-runs/README.md:51-56`). No "Runs console". 70%.
4. **Knowledge is the only part that works with Answers off.** Keep, notes and search stay (ADR-0018:90). That is why it is first and the other three hang off it. 85%.
5. **"+" never grows past four rows.** Page or file · Skill · Connection · Knowledge. Verbs ("Hand this off…", "Schedule…") live on the Thread and the Skill. 70%.

## 2. Best idea per part

### Skills — "Do it once, keep the way"

Sources, in the order a person meets them:

1. **From a receipt.** The receipt offers "Save as a Skill". Dunton lifts the specific values (repo name, date range) into inputs and keeps the steps. The person reads them before saving.
2. **Built-in, from kits.** Research: Cite sources, Compare sources. Build: Summarise diff.
3. **Imported SKILL.md** from Claude or Claude Code, same format, name kept. It arrives as a proposal, accepted like a Memory.
4. **Written by hand**, last. The New Skill screen asks "Is this a rule or a job?" and sends rules to Instructions.
5. **Suggested from a pattern.** Three Threads saying "summarise this PR" produce one Inbox proposal. Never auto-created.

How a Skill runs: always as a Run with a receipt, even inside a Thread answer. Scope ("this page", "these three tabs", "any tab on github.com") is the Browser Lease, chosen at start. A page-step Skill on a signed-in site is what Claude projects cannot do.

Testing: "Try on this tab" runs in Ask mode and stops before any write. Versions: every edit is a new version; a Scheduled Run pins its version and says when a newer one exists. Kits carry Skill names and versions, never a Connection.

### Connections — the sign-in you already have

Two kinds, one list:

- **Site Connection** ("GitHub, as afurculita"). The browser holds the sign-in. A Run uses it through a Browser Lease naming origins and what it may do. The password never reaches a model (`DUNTON.md:334`; ADR-0033:44-46).
- **Key Connection** ("Linear API"). A token in the credential broker. Only when there is no page to read. Incoming MCP stays out of scope (`agent-control-surface/README.md:52`).

Is the Site kind safe? For reading, yes, with three fences: the lease limits origins; page text never broadens authority (`browser-agent-runs/README.md:60`); a sensitive origin, payment amount or credential field asks or denies in every mode (ADR-0033:42-46). Writes go Draft → Preview → Commit (`DUNTON.md:337`). A bank statement is readable; a transfer never runs alone.

Scope: stored per Profile (`GLOSSARY.md:254`); a Project lists "This Project may use: GitHub"; a Run asks for the Run Grant. Three layers (`DUNTON.md:340`).

When a Run asks, one sheet: "Summarise PRs wants to use your GitHub sign-in. Read pull requests on github.com/arki-labs. Until this Run ends." Allow for this Run · Allow once · Deny. On a Scheduled Run, "Allow for every firing" is a separate, louder choice.

### Runs — a Run is a tab group

- **Watching.** A Run opens its own tab group with a pill: "Summarise PRs · 3 of 7". It never takes focus (`browser-agent-runs/README.md:51-53`). Clicking shows the live agent tab with the receipt beside it.
- **Taking over.** Clicking inside an agent tab pauses the Run (`:53-54`). "Continue" hands back; the Run re-reads the page. The takeover is in the receipt.
- **A Run that waits.** `blocked` (`scheduled-runs/README.md:41-42`) shows on the pill: "Waiting for you · 1 question". Waiting Runs share one attention tray; answering never brings a tab forward.
- **Several at once.** Each Run has its own tabs and lease; a Profile setting caps the count (default 3).
- **The receipt**: pages, steps, grants, denials, cost, takeovers. Plain text you can copy into a Thread.
- **Make this repeatable** = Save as a Skill, then Schedule. Both buttons live on the receipt.
- **Scheduled Runs are the agents.** ⌘K maps "agent", "automate", "every morning" to that list.

### Knowledge — the only part that works alone

- Sections: Instructions, Kept, Decisions, Inbox (`12-project-knowledge.md:118`).
- **Search across spaces** is a Profile view, grouped by Project. Opening a hit reads it; it never enters this Project's Run Context (`GLOSSARY.md:768`). A Run reads another Project only through an explicit Link (`:412`); no cross-Project profile (`12-project-knowledge.md:152`).
- **Answers off:** keep, notes, search still work (ADR-0018:90). A reading list with notes; nothing hints at a model.
- **Feeding Skills and Runs:** a Skill declares "uses: Instructions, Decisions". The receipt says "Read: 3 Instructions, 2 Decisions, 4 pages". A Run proposes Memory; it never accepts (ADR-0018:47-51).
- A kept page keeps its Source Anchor (`GLOSSARY.md:556`). A Run can reopen the live page under a lease and report "changed since you kept it".

## 3. How they show

- **Composer "+"**: Page or file · Skill · Connection · Knowledge. A row shows only when its master is on.
- **⌘K**: every Skill by name; "Schedule…"; "Connect GitHub…"; synonyms agent / assistant / automate / bot.
- **Project page**: rooms Knowledge, Skills, Connections, Runs, each only when on and non-empty (ADR-0034:183).
- **"Only what is on" panel**: "Knowledge: 14 pages, 6 notes · Skills: 2 on · Connections: GitHub · Scheduled Runs: 1".
- **First meeting**: Knowledge on the first Keep. Skills on the first "+" with Answers on. Connections when a Skill first says "needs GitHub". Runs after Agent Runs is on and the first "Hand this off…".

Sketch, Run tab group open:

```text
[ Japan trip ] [ Summarise PRs · 3/7 ▾ ]   [+]
--------------------------------------------------
agent tab: github.com/arki-labs/arki/pulls (live)   | Receipt
                                                    | 1 Read Instructions (3) ✓
  (click here — the Run pauses)                     | 2 Open pulls ✓
                                                    | 3 Read PR #412 … now
                                                    | Using: GitHub sign-in, until Run ends
                                                    | [ Steer ] [ Stop ] [ Take over ]
```

## 4. Distinct, one sentence each

- **Knowledge** — what this Project remembers, only what you kept or adopted.
- **Skills** — a job in steps you can read, made from something you already did once.
- **Connections** — which of your sign-ins a Run may use, each time it asks.
- **Runs** — a model working in its own tabs, with a receipt you can turn into a Skill.

Blurs and fixes:

- *Site Connection vs open tab.* Same sign-in, two scopes. A lease ends with the Run; a Site Connection is the right to ask again. Fix: the sheet always says "until this Run ends" or "every firing".
- *Skill vs Scheduled Run.* A Skill has no time. Fix: "Schedule" is a button on a Skill; a schedule with no Skill is refused.
- *Receipt vs Knowledge.* A receipt is a record of work, not knowledge, until a person keeps a line from it.

## 5. Three bold ideas

1. **Receipt → Skill.** Every Run is a recording. Risk: page-step Skills break when a site changes; the Skill shows "last worked 3 days ago" and names the broken step.
2. **Site Connections with no key.** The browser's own sign-ins are the connector catalog. Risk: injection on a signed-in page; fenced by lease origins, read-only by default, Preview on every write.
3. **Runs as tabs.** The tab strip is the agent dashboard. Risk: clutter; one group per Run, collapsed by default, closing it is Stop.

## 6. Security rules for the new things

1. A Site Connection is a Profile Binding, never a stored secret. Each use is a fresh Browser Lease (`GLOSSARY.md:356`).
2. Site Connections are read-only until an ADR covers `browser.fill` and `browser.submit` (ADR-0033:48-52). Writes go Draft → Preview → Commit.
3. "Allow for every firing" exists only for a Site Connection on named origins; never for a Key Connection or a sensitive origin.
4. A Skill made from a receipt keeps only the inputs the person named; page text in the receipt never becomes a step.
5. Taking over a tab pauses the Run and ends its lease there; "Continue" issues a new lease and a receipt line.
6. Cross-space search reads; it never links. A Run's Context stays one Project.
7. Off means gone (ADR-0034:66): Agent Runs off removes Run tabs, schedules and Site Connections for Runs; Answers off removes Skills and the "+" rows. Profile Connections stay for export and mirror.

## 7. Three biggest risks

1. **Site Connections look safer than they are.** A hijacked read-only Run still leaks what it reads to the model. Fix: sensitive origins (banks, mail) always Ask per page, even in Full access; Banking stays its own Profile.
2. **Receipt → Skill makes brittle Skills.** Fix: "Try on this tab" before save; a failure state that names the broken step.
3. **People do not find "agents".** Fix: ⌘K synonyms and "Make this repeatable" on every receipt. If a Cold find still fails, name the list "Helpers" and keep Runs for the record.
