# UX review round 2: the whole place prototype (2026-11-04)

Founder: "Ask a few agents to review the prototype and suggest improvements for the UX."
Artifact: https://claude.ai/artifact/WLoU8vbh2sU8U25ufipNBc (the same files are local, below).
You are one of four reviewers, each with a lens; you write alone; one person merges. You propose; you
do not edit.

## The prototype

Folder: `/Users/afurculita/Developer/dunton/.work/shape-presets/place-prototype/`. Open `index.html`
from disk (it works as `file://`). The left column is a **guide** of numbered steps grouped by topic;
each step sets up a moment and says what to click; everything inside the browser window works.
`index.html` starts with a section map; new surfaces live in `more/*.js`. It opens with the onboarding
(a watercolour harbour, five steps); close it with "Open Dunton".

What is in it: Profiles (Personal, Work, Banking) and spaces; Make this a Project…; New space;
sub-spaces; ⌘K palette; New tab; Keep (⌘D); Settings (Answers, Agent Runs, Pages, Appearance, Shape);
Set up this space (kits, "+ Add"); Library and Downloads; the Project page (Knowledge with
Instructions, Files, Skills, Connections, Runs, Chats); Runs (start card, Run bar, Take over, Banking
guards); Reading view and its layouts; Glance (hold a link); page actions ("This page" list, Reading
view chip, tab hover card); the founder's walk; four layouts (Browser menu ··· › Layout).

Screenshots already taken, as montages: `review/ux2/shots/*.png` (01 onboarding … 10 phone).

## What is decided (do not argue against it; you may name a cost)

`/Users/afurculita/Developer/dunton/docs/decisions/LOG.md`, the 2026-11-04 Decisions section, is the
current design. Key rules: progressive discovery (nothing heavy at rest; things offer themselves where
they help); the founder's bar "slight confusion = refused"; plain words; never on screen AI, Steward,
Agents (allowed: "Agent Runs", "Outside agents"), Thread, Sweep, Connectors, magic, workspace, Reader
mode; no default AI-UI tropes; warm, editorial cream look.

## Output

Return your review as your **final message** (do not write files). At most 1,200 words:
1. **Verdict** in three lines.
2. **Improvements**, ranked, at most 12. Each: where (guide step number or surface, and layout) ·
   what the person sees now and why it fails (quote the words) · the fix, concretely (words, placement,
   behaviour) · S/M/L.
3. **Words**: current → better, only where it matters.
4. **Keep**: what works and must not be lost (up to 5 lines).
