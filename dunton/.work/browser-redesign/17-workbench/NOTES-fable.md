# 17 · Project workbench · Fable variants

All three keep the founder's earlier picks: sidebar-only frame (vertical Views, no top tab strip, no address bar; the address is a text readout in the sidebar and ⌘K is the summoned command box), Project ≠ space ≠ Profile shown as three facts, and both verdicts (Browser core, Runtime) side by side. They differ in **where the workbench lives** and how you get back to the page in one key.

Shared content (same in A, B, C; only the layout changes): re-entry brief ("Since you left · 13:20"), Needs you (the Persona/Onfido decision + Run r-412 result), Running, Project Knowledge by kind (All · Decisions · Findings · Notes · Questions · Memory · Proposals), the two Threads, explicit Keep (this page, or exact Views with a picker), "Also here" (export, Vault: typed status, open the route only), and a scoped composer. The composer names its scope, shows "the model gets" as dashed teal chips (never styled like the rail rows), finds locally while you type (no model), and hands off visibly to a Thread (menu) or to the Run workspace. It never starts a Run.

## What the current design gets wrong

1. The sitemap prompt leaves the workbench as "sidebar, panel or View" and leads with a quiet rail → canvas; nothing answers "what changed, what needs me" first. · Jakob's Law / Miller: no fixed reading order. · 17 § Design direction.
2. Counts (sources, decisions, review-needed) are listed as "visible content" without a next action beside each. · One obvious next action. · 17 § State brief, Visible content.
3. Review of a Run result is a separate page (17d) with no path from the brief, so the proposal waits unseen. · Doherty / Peak-end: the finish moment is hidden. · 17 § Required states, Scoped Run entry.
4. "Project Knowledge/review counts" and the Run's proposal live in different lists, so a proposal can be mistaken for accepted knowledge. · B18 constraint (status legible). · 17 § Project Knowledge.
5. Health is a single "Runtime degraded" state; a failed Run and an unavailable provider have no distinct message. · Design context: six failures never share one message. · 17 § Runtime degraded.
6. The composer's "Ask → Thread/Run handoff" is described but the handoff target is not visible before sending. · Nothing silent. · 17 § Knowledge command.

## Variants

### A · Sidecar (`a-sidecar.html`)
- Idea: a resizable pane beside the page (340–600 px, drag the left edge); collapsed it is a 52 px spine with the Project mark and the live counts (decision 1 · review 1), so the page stays the protagonist.
- Borrows from / beats: Dia's sidebar chat and Arc's split sidebar, but it is a Project record, not a chat: a brief, two cards that need you, Knowledge by kind, Threads, Keep, then the composer at the bottom with its scope printed.
- Fixes: 1, 2, 3, 4, 5, 6.
- Trade-off: a 400 px pane makes 960-wide windows tight (page gets ~410 px); the review of r-412 reads in one narrow column.
- Keys: ⌘J open/collapse · Esc back one level, then collapse · ⌘K command box · ⌘⇧S keep this page · R review · D decide · in review ↑↓, K keep, A/E/R on the proposal.
- States: default, review, decide, capture, saved, runtime-down, run-failed, provider-down, no-project.

### B · Desk View (`b-desk-view.html`)
- Idea: the workbench is a View of its own, first in the space's View list ("Desk · Halden onboarding redesign" with counts); ⌘J flips desk ↔ last page; the canvas has room for a three-column desk (brief + needs you · Knowledge · Threads) and the re-entry brief is one readable paragraph with every noun a link.
- Borrows from / beats: Arc's space home and Linear's project page, but it is a real View (not a New Tab Page), the chrome stays visible, and the "Back to Onboarding v3 · Flows · Esc" button names the exact page you return to.
- Fixes: 1, 2, 3, 4, 5, 6; review opens beside the brief, so evidence and the decision stay in view.
- Trade-off: the page disappears while the desk is up, so "keep this page" is one step further from the page; the desk row takes a slot in the View list.
- Keys: ⌘J flip desk/page · Esc back one level, then page · ⌘K · ⌘⇧S · R · D · review keys as in A.
- States: as A.

### C · Summons (`c-summons.html`, bold, glass)
- Idea: ⌘J (or the rail, or the command box) raises a bounded glass-framed sheet over the dimmed page; the header answers in one line in the identity register ("2 need you · 1 Run finished · nothing running"), a five-question nav (What changed · Needs you · What we know · Running · Threads) jumps to sections; Esc closes and returns focus to where you were.
- Borrows from / beats: Raycast and Perplexity Spaces, but nothing is a chat and the sheet opens from the command grammar the founder already picked; the page is never resized or re-routed.
- Fixes: 1, 2, 3, 5, 6; 4 via the same Knowledge list.
- Trade-off: modal; you cannot read the page and the workbench at once, so capturing exact Views needs the picker rather than a glance at the tab list.
- Keys: ⌘J open/close · Esc back one level, then close · ⌘K · ⌘⇧S · R · D · review keys as in A.
- States: as A.

## My pick

**B · Desk View** should win. It is the only one that gives the four questions enough room to be answered at a glance without scrolling, it keeps browser chrome and identity visible, and the return route is a named button plus one key. It should steal C's one-line headline ("2 need you · 1 Run finished · nothing running") for the top of the desk, and A's collapsed spine as the compact form of the desk row so the counts stay visible while you are on a page.
