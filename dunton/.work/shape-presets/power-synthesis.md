# Round 5 synthesis: making Knowledge, Skills, Connections, Runs powerful (2026-11-04)

Sources: `power-opus.md`, `power-fable.md`, `power-astra.md`. Astra's frame: one loop, "keep evidence,
do a job, take over, inspect the result, repeat it". Compete on the loop, not on single pieces.

## Say-back sentences (Astra, unopposed)

- Knowledge: "What this Project remembers, with evidence."
- Skills: "Ways of doing jobs that I can reuse."
- Connections: "Where a job can reach, if I allow it."
- Runs: "Jobs happening now, or recorded after they finish."

## Agreed by all three

- **Runs get a working tab** (Fable: a tab group). Watch there; clicking in or "Take over" pauses it;
  "Continue" checks what changed. A Run that needs you waits and opens the exact tab (sign in, confirm);
  it never sees what you typed. **"Make this repeatable" lives on the receipt.** A saved Run is a task +
  Skill + filled inputs + limits; a Scheduled Run is a saved Run with a clock. That is the whole
  "agents" story.
- **Skills come from doing.** Specific values become inputs; you test before saving; the result starts
  as an untested draft. Hand-written and imported `SKILL.md` too; import grants no authority; Runs pin
  a Skill version.
- **Connections have two kinds:** via your sign-in (no key, through the browser, read-only, granted per
  Run, only after you pick the site) and via a key (API or MCP, token in the broker). Account
  authorisations belong to the Profile; Projects keep only the bindings they use.
- **Top risk, all three:** the password is safe, but the page content (a bank statement) can still reach
  a model. Fixes offered: Banking allows only a model on this Mac (Opus); ask per page on sensitive sites
  even in Full access (Fable); a local preview of the exact rows before any model sees them (Astra).
  Banking stays its own Profile.
- **Knowledge works with Answers off** (search, notes, Instructions, decisions, reopening sources).
  Cross-space search is a Profile view that reads but never feeds a Run on its own.

## Where they differ

| Topic | Opus | Fable | Astra |
|---|---|---|---|
| Where a Skill is recorded from | "Save these steps" on a Run receipt | Same: "Save as a Skill", "Try on this tab" | "Teach a Skill": you demonstrate it on purpose; ordinary browsing is never recorded |
| Knowledge's best idea | "Changed since you kept it" on revisit; "Used here" line on answers | Only part that works with Answers off | "Reopen what I knew then" (the captured version); "Challenge this decision" |
| Sensitive-site guard | Local model only in Banking | Per-page Ask even in Full access | Local extract preview of exact rows |

## Bold ideas worth keeping

- Checkpoint branches: try two approaches from one checkpoint and compare (Astra; cost risk).
- Challenge this decision: re-check a decision's sources and propose reconsideration (Astra).
- A Connection that supplies only a local extract, never the whole account page (Astra).

## For the founder

1. Signed-in sites as Connections: the biggest edge and the biggest risk. Needs an ADR.
2. Skill sources: both the receipt and "Teach a Skill" (they fit together), or one?
3. Which sensitive-site guard (or all three).

## Founder decision (2026-11-04)

1. Signed-in sites as Connections: **yes**, write an ADR.
2. Sensitive-site guards: **all three** (exact-rows preview on this Mac; local model only in Banking;
   ask page by page even in Full access).
3. Skills: **both** "Save as a Skill" from a receipt and "Teach a Skill". Ordinary browsing never recorded.
