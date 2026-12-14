# Opus review, brief 5: making the four parts powerful (2026-11-04)

Dunton holds the tabs, the sign-ins and the Profile wall. Claude and ChatGPT projects hold none of these. Arc, Dia and Comet hold tabs but have no Project, receipts or Lease. Every idea below starts there.

**One change from my brief-4 answer.** I kept signed-in sites out of the parts. I now put them in Connections, as a second kind of row, because a Skill must be able to say "Needs: bank.ro (signed in)".

## Ranked recommendations

1. **Saved Run = a Skill with its blanks filled. Scheduled Run = a saved Run with a clock.** This is the whole "agents" story. No new noun. 75% sure.
2. **A Run that waits for you.** It pauses and opens the exact tab where you sign in or confirm, then carries on. It never sees what you typed. 75% sure.
3. **Skills come mainly from "Save these steps" on a Run receipt.** Then import a SKILL.md, then write by hand. Pattern suggestions last, only inside a receipt. 70% sure.
4. **Connections is one list with two kinds of row:** "via your sign-in" (no key, read only) and "via a key" (API or MCP). 60% sure.
5. **Sensitive sites prefer a local model.** The Banking kit allows Runs only on a local model. 55% sure. This needs an ADR.
6. **Knowledge shows where it was used and what changed.** Each answer and receipt names the Knowledge it used. A kept page you revisit shows "Changed since you kept it". 60% sure.
7. **Run a Skill on selected tabs.** One Skill, five open tabs, one table back. 50% sure.

## Best idea per part

- **Knowledge:** "Changed since you kept it". Revisit a kept page and Dunton compares it with the kept copy, locally. No chat tool sees the visit.
- **Skills:** "Save these steps" from a receipt. Receipts are already typed actions on named origins (`browser-agent-runs/README.md:53-57`). Dunton turns the values on the page (amounts, names) into blanks. You test it on the current page before you save it.
- **Connections:** the signed-in site as a read-only connection. A Run reads your statement page through a Browser Lease. It never gets the cookie store or the credential (`GLOSSARY.md:356-367`, `browser-agent-runs/README.md:21-22`).
- **Runs:** "Waiting for you". An ask with nobody present already moves the Run to `blocked` (`scheduled-runs/README.md:38-42`). Make that useful: the Inbox item opens the right tab, you act, and the Run resumes.

## The seven questions, briefly

**1. Skills.** An imported SKILL.md keeps only its steps; Skills are declarative (`GLOSSARY.md:778-783`), so scripts are dropped and the import says so. A Skill runs three ways: in a Thread answer (reads the current page, no actions), as a Run (acts in background tabs), or across selected tabs (one table back). Every edit is a new version, and the receipt names it. "Test" re-runs it read-only on the current page against the last good result. Kits share the Skill file, never its receipts.

**2. Connections.** A sign-in row is safe for the password. It is **not** automatically safe for the page text, which is the very data a bank page holds. So: read only until a later ADR (`browser-agent-runs/README.md:34-38`), a local model by default on sensitive origins, and an ask card that names who receives the text. Stored per Profile (`GLOSSARY.md:254-258`), allowed per Project, narrowed per space.

**3. Runs.** A Run works in its own tab group under a thin band: step, Steer, Take over, Stop. Take over pauses it (`browser-agent-runs/README.md:53-54`), and the receipt marks those steps as "you". The receipt's top line says what it read, what it sent to whom, what it made, and what it cost. Two Runs at a time by default.

**4. Knowledge.** Instructions, Kept, Decisions, then "3 to review". With Answers off it stays a local library: Keep, notes, search, Instructions. ⌘K searches every Project in this Profile, never another Profile. A Run reads one Project's Knowledge, shown in the New Run step.

**5. How they show.** The composer "+" has at most four rows, only for masters that are on. First meetings: Knowledge at the first Keep; Skills at the first "Save these steps" in a receipt; Connections at the first just-in-time ask; Runs at the first "Hand this off…" after Agent Runs is on.

**6. Distinct.**
- Knowledge: *what this Project knows.*
- Skills: *how one job gets done, with blanks, and no access of its own.*
- Connections: *what it may reach: sites you're signed in to, and apps you gave a key.*
- Runs: *work done for you, inside limits, ending in a receipt.*

Blurs and fixes: a Skill has blanks, a saved Run has them filled. Instructions apply always, a Skill to one job. A sign-in and a key share one list, each row tagged.

## Three bold ideas each

### Knowledge

- "Changed since you kept it". *Risk:* noise from small page edits. Show it only when the text change passes a threshold.
- "Used here" line on every answer, with "Don't use this here". *Risk:* clutter. Collapse it to one line.
- Profile-wide ⌘K across Projects. *Risk:* people expect Runs to cross too. They must not.

### Skills

- Save a Skill from a receipt. *Risk:* the steps are generalised wrongly. Test on a page before saving.
- Site-anchored chip: your own Skill offers itself only on the sites where it works. *Risk:* address-bar clutter. One chip at most, and only after your second visit.
- Fan-out across selected tabs into one table. *Risk:* many Leases at once, and sensitive tabs pulled in. Exclude locked and Banking tabs.

### Connections

- Signed-in site as a keyless connection. *Risk:* sensitive page text goes to a cloud model.
- "Stays on this device" Runs. Banking runs on a local model only. *Risk:* weak local results push people to switch Banking off.
- A masking step before any send. Dunton masks IBANs, card numbers and emails with fixed patterns, and the receipt lists what it masked. *Risk:* a false sense of safety, because the patterns miss things.

### Runs

- "Waiting for you" handoff. *Risk:* a page tricks the Run into sending you to a fake sign-in. The tab it opens comes only from the Lease, never from page text.
- "Plan first": the Run shows its plan and its reach before it starts. Full access requires a plan. *Risk:* the plan and the actions drift apart. The receipt flags every step that left the plan.
- A Runs board with colored tab groups side by side. *Risk:* screen weight. Keep it on the Project page only.

## Screen sketch

```text
Space label ▸ Research project                         [Set up…]
┌ On in this space ───────────────────────────────────────────┐
│ Knowledge    Instructions: 3 · Kept: 14 pages, 6 notes      │
│ Skills       Cite sources · Compare quotes (v3)             │
│ Connections  github.com (your sign-in) · GitHub (key)       │
│ Runs         1 waiting for you · Mon 08:00 "Weekly digest"  │
│ + Add        "You compared 3 tabs twice → save as a skill?" │
└─────────────────────────────────────────────────────────────┘

Run tab band:
 Run · Compare quotes v3 · step 4 of 9 · Ask · local model
 [Steer] [Take over] [Stop]

Ask card:
 This Run wants to read bank.ro in a background tab.
 It can read the page. It cannot type, pay, or see your password.
 Page text goes to: this device only.
 [Allow for this Run]  [Not now]
```

## Security rules for the new things

1. A sign-in connection is only a Browser Lease. It is read and navigate only until a later ADR. It has no `credential.use`.
2. Origins come from the Lease, never from page text. A Run cannot add an origin mid-run (`GLOSSARY.md:341-342`).
3. On a sensitive origin, sending to a cloud model asks every time and names the provider, even in Full access. This follows the floor in `ADR-0033:42-46`. The Banking kit denies cloud sends outright. This needs an ADR.
4. A Skill saved from a receipt stores steps and blanks, never page text or values.
5. Take-over steps are never replayed as model actions without an ask.
6. Fan-out gives each tab its own Lease and skips Protected Profiles (`GLOSSARY.md:448-455`), other Profiles and Banking spaces.
7. Pattern detection stays on the device and is gone when Answers is off.
8. "Changed since you kept it" compares only during your own visit. No background fetching.
9. Scheduled Runs stay in Ask; an ask with nobody present blocks the Run (`scheduled-runs/README.md:38-42`).

## The 3 biggest risks

1. **Sensitive page text reaches a cloud model.** The password is safe; the statement is not. Falsifier: a Banking tester cannot say where the page text went.
2. **Skills saved from receipts misfire next time.** The page changed or a blank is misplaced. Fix: test before saving, versions, receipts that name the version.
3. **Screen weight.** Parts, Run tabs, chips and an Inbox turn into soup. Fix: each part appears only at its trigger. Falsifier: first-afternoon testers open "+" and cannot say what a row does.

**Overall confidence:** 70% on the shape. 55% on sign-ins as Connections and local-only Banking; both need an ADR and a test with real people.
