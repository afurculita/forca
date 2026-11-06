---
page: 03-new-tab-project-home
section: shell-foundation
status: proposed
phase: 5
---

# 03 — New Tab Project Home

## Purpose

The native Project Home: create or select a Project, see its objective,
Resources, and Working Sets, and re-enter it. This is the browser's counterpart
to the extension's New Tab surface, with one structural difference — activating
a Project here resolves or creates a named Browser Context/space whose backing
Profile is visible, which the extension can only approximate.

> **New View is the person's choice (founder, 2026-10-27; replaces the
> 2026-08-20 "no New Tab Page" rule).** What New View does (`⌘T`, the
> sidebar's New View row) is asked at the moment it matters: a quiet line on
> Home during the first three new tabs of the first session (founder,
> 2026-10-28; not an onboarding screen, see [00](00-first-run-and-import.md)).
> It can be changed in Settings:
>
> - **Open a new tab.** The tab shows Project Home for the window's space
>   (the General Home in a General space). This is the behaviour until the
>   person answers, and if they ignore the question, because it is what every
>   other browser does.
> - **Open the palette over the current page.** No tab exists until the
>   person picks a destination.
>
> In both modes Project Home is also a deliberate destination (masthead,
> `/home`, the pinned rail row per B22/B24) and appears on its own when a
> window has no Views to fill the viewport. B22's "first-omnibox-result
> standing" reads as first-palette-result. See the
> [design record](../../specs/2026-08-20-sidebar-only-chrome-design.md).

> **Superseded by ADR-0037 (2026-11-06):** the whole "New View is the person's
> choice" block above (two modes, asked by a quiet line on Home during the
> first three new tabs). The command is "New Tab" again, with three modes and a
> question asked once. See
> [New Tab and Chat](#new-tab-and-chat-what-t-opens-2026-11-06-adr-0037).

## State brief

| Concern | Contract |
| --- | --- |
| Trigger | New View opens a new tab (when the person chose that behaviour; see above), or the person navigates to Project Home from the sidebar or command bar. Per **B22**, Home is also reachable as the Project's own pinned, uncloseable rail row (**B24** treats this row as chrome — no heading, no count, nothing to close, fixed position), a stable address with a dedicated shortcut and first-omnibox-result standing, and — when every View in a Project's space closes — as that space's own fallback rather than a blank page. |
| Visible content | Project list with title, objective, safe Resource/Working Set counts, and recent Thread summary where present; each Project's last-active or default named space and backing Profile when one exists; explicit provider Project Binding health where present; recent and favourite Projects first; Runtime health when degraded; and, only when separately chartered, the compact derived Project-attention roll-up with a route to source, freshness, evidence, and one safe next action. |
| Allowed actions | Create a Project; select one; activate it; open its Working Set or a recent Thread; open a Project-bound knowledge command; where the specified-future capability is available, browse its Project files or open its local Project Vault; connect/inspect an explicit provider Project Binding; recover a Runtime connection. |
| Identity and route | Listing a Project reveals its last-active/default named space when one exists. **Selecting is not activating** — no Window, Browser Context, or navigation changes until the person activates. Activation either names its destination space visibly or asks/creates one; it never inherits an ambient Profile. |
| Preserved data | Project records are Runtime-owned and portable. Recency, favourites, and list layout are browser-local. |
| Durable owner | Runtime owns Project creation and listing. Browser core owns the tab this renders in and any context resolved on activation. |
| Recovery / next state | `no Projects → create → selected`; `selected → activate → 13`; `missing/archived → explain → choose another`; `Runtime unavailable → browsing still works → repair`. |
| Focus / accessibility | Focus lands on the Project heading or first action, never in a search field that swallows browser shortcuts. Creation and activation are keyboard-operable and announced. |

## Required states

- **Loading / Runtime unavailable** — never render an empty list as a confirmed
  empty result. Ordinary browsing remains fully available.
- **No Projects** — explain that a Project stores work locally and portably;
  offer one primary **Create Project** action.
- **Project list** — recency and favourites lead; each available space is shown
  with its backing Profile so activation holds no surprise. A Project with no
  space says so rather than implying a default identity. Within a Project's own
  Home, **B23** orders its objective, resume point, next action, last receipt,
  working-set size, and review count as an objective-first brief rather than an
  equal-weight card board or a chronological log — the common case is returning
  to remembered work, not scanning.
- **Selected** — visible selection with no side effect on identity or
  navigation.
- **Create pending / created** — validate title and objective locally, show
  **Creating**, then the returned identity. A failure creates no partial
  Project.
- **Later derived Project attention** — only after its separately chartered
  deterministic projection exists, a row may show one of the five canonical
  roll-ups and expand only to the named source, concrete reason, last-verified
  time, evidence, and safe next action. It is not a count badge, a second task
  list, or an agent-session inventory. A stale or unverified source is
  decision required with its unverified-since time, never confident monitoring,
  working, or result ready.
- **Later cross-Project context lines** — within a Project's own Home, at most
  two plain sentences beside the brief, shown only when they exist: **Uses**
  (*"Uses Arki brand guide, v3 — 1 update to review"*) and **Waiting for**
  (*"Waiting for: payment testing, from Billing — not yet published"*). Each
  leads to the exact item or Outcome. A "Waiting for" line turns ready only
  when the source Project publishes that named Outcome with evidence; a source
  update alone never does. There is no third relationship kind, no
  relationship map, no "Used by" list, and no health score. Absent
  relationships render nothing, not an empty section. (Decisions:
  [project-composition 2026-09-11](../../features/project-composition/decisions.md);
  [GLOSSARY § Outcome](../../GLOSSARY.md).)
- **Specified-future Project files / Vault entry** — a selected Project may
  offer **Browse Project files** when the local Runtime/Desktop capability is
  available, and separately offer **Open Project Vault** for a local-editor
  handoff. [26](26-open-project-vault.md) provides a typed named-Root read
  model plus the Project's canonical local folder and explicitly attached
  managed root when watching is wanted. A clean known file-owned note or
  declared low-risk Markdown Artifact body can receive a Runtime receipt, while
  semantic/protected/concurrent/move/delete/invalid changes take their review,
  conflict, or recovery route. Neither entry exports, mirrors, imports,
  connects a peer, nor changes the current Window's space or backing Profile.
- **Missing or archived** — the entry explains itself and requires an explicit
  new choice rather than substituting a replacement.

## Boundaries

No Project inference from history, open tabs, visited sites, people, or
provider accounts. A provider Project appears only after an explicit
connect/import flow; its presence never implies continuous sync. Before the
shared Run gate, Project Home has no composer or Run entry point. Once that
gate is met, it may offer the scoped **Ask Dunton** entry defined in
[17d](17d-native-run-workspace-and-review.md): it names the Project and
selected sources, then routes to Source Tray and Run Grant rather than starting
a Run. The same Project may open the knowledge-aware command route
([07](07-knowledge-aware-command-box.md)) for local recall or a typed change
draft; it still cannot infer context or invoke a model just because a Project
row is focused. Project Home does not switch Profile on its own — activation
opens or focuses a named-space Window through
([13](13-project-activation-and-browser-context.md)) and, where the resolver
chooses an identity-relevant destination, through the announcement contract
([23](23-cross-profile-announcement-and-undo.md)).

RFC-0002 authorizes no observed-session card or connection here today. A later
charter may let Project attention describe a user-selected local Herdr
observation, but it remains device-local, read-only, and outside the Project
Home action set except for its local Inspect or user-requested Open in Herdr
route. It cannot add a terminal, raw output, control, discovery, remote source,
portable Binding, or Run-promotion path.

The specified-future **Browse Project files** entry opens a typed local read
model for one named location, while **Open Project Vault** separately opens the
canonical local Project folder and a narrowly attached managed root when needed
([26](26-open-project-vault.md)). The Runtime's watcher state is device-local;
a clean known file-owned revision may receive a direct receipt, while other
protected or uncertain changes take their explicit review, conflict, or
recovery route. Browsing a file does not select it for a Run, model context, or
egress. Neither entry is a portable export, destination binding, foreign
import, or sync-peer operation.

<a id="new-tab-and-chat-what-t-opens-2026-11-06-adr-0037"></a>

## 2026-11-06 — New Tab and Chat (ADR-0037)

Source: [ADR-0037](../../decisions/ADR-0037-new-tab-and-chat.md) and the
approved comparison page `.work/ask-composer/compare/index.html`. The box
itself, with every state and its words, is on
[07](07-knowledge-aware-command-box.md#new-tab-and-chat-the-box-2026-11-06-adr-0037).
Where this section and the older New View block differ, this section wins.
Words in quotes are the exact on-screen words.

### The name

`⌘T` keeps the name "New Tab" in menus, the shortcuts list and help, in every
mode. "New View" is not used.

### The setting

Settings has a row "When I open a new tab:" with three choices, written as what
you see:

| Mode | Words | What `⌘T` does |
| --- | --- | --- |
| N1 (default) | "Open a full page with a box to chat, search or go somewhere" | Opens a new tab whose page is one big box (at rest, one line: "Chat, search or type an address"). The Project's own next steps sit below it. After a few days away it can also show "Back after 3 days" with "You were last here on …". |
| N2 | "Show the box over the page I’m on, then open a tab when I pick somewhere" | No tab opens yet. The box floats over the page you are on, and the page behind is dimmed. Picking an address, a search or a command opens the tab then. An answer opens in a new tab. |
| N4 | "Keep a draft I can leave and come back to" | Opens a draft tab titled "New chat" and tagged "Draft". The tab says "Your draft stays in this tab." Later, a new tab offers "Continue your chat" with the draft's first words and its number of sources. Select text on a page to add it to the draft. |

### The first-time question

The first `⌘T` asks once. A card titled "When I open a new tab:" shows the three
choices above, each with a small picture. One click chooses and opens it. The
answer is kept in Settings, where it can be changed at any time. `Esc` closes
the card without choosing, so the next `⌘T` asks again (to be confirmed:
ADR-0037, Still open 3).

### `⌘L` and `⌘K`

In every mode they open the same box as `⌘T` (N3, "one centre for everything",
is not a mode; this rule is what it left behind). `⌘L` opens it on this tab with
the page's address selected. `⌘K` opens it with the commands under "Commands".

### Chat about this page

The action lives on 07: panel "Chat", placements "Side panel", "Floating" and
"Open in a new tab"; on a phone a sheet "At the bottom". It is no longer
"Ask this space" or "Ask about this page". The place for saved chats is "Chats"
(`dunton://chats`).

### Phone

The N1 page is one big box that fits the width. N2's box and the first-time
question are full-width layers. N4's draft is a tab as on desktop. Nothing
behind a layer moves.

### Project Home

Project Home is unchanged by this: it stays a deliberate destination (masthead,
`/home`, the pinned rail row) and the empty-space fallback.

## UX laws

- **Serial Position Effect** — first and last items in the Project list are
  remembered best. Recency and favourites belong at the top; do not bury the
  primary create action at the bottom of a long list.
- **Hick's Law** — a new tab is opened constantly and thoughtlessly. Every
  additional choice here is paid many times a day.
- **Aesthetic–Usability Effect** — this is the most-seen surface in the
  product. It is the right place to spend design capital, and the wrong place
  to spend the person's attention.

## Open challenges

- **B4 — switcher form factor** (shared with page 10): sidebar list vs overlay
  grid vs command palette vs peek rail.
- **B1 — shell geometry**: whether Project Home is a page, a rail state, or an
  overlay depends on the winning shell.
- **B22 — Home access**: five candidate doors into this page; boards recommend
  shipping the pinned rail row, the stable address, and the empty-space
  fallback together.
- **B23 — Home reading order**: objective brief vs card board vs traverse log;
  boards recommend the objective brief as default.
- **B24 — Project nav as chrome** (settled, not open): Home and Knowledge are
  chrome in the rail — no heading, no count, nothing to close, fixed position.

See [_challenges.md](_challenges.md).

## Claude Design prompt

> **Goal.** Make re-entering ongoing work the natural thing to do when a new tab
> opens, without turning a new tab into a dashboard.
>
> **Layout.** Render inside the winning shell from Round 1. Show the Project
> list with objective and safe counts, recency and favourites leading, and the
> named space plus backing Profile shown where a Project has one.
>
> **Content.** 0 Projects, 3 Projects, and 20 Projects. Include one archived
> and one missing Project. Show the five attention icon states — `○ quiet`,
> `◔ monitoring`, `● working`, `! decision required`, `✓ result ready` — as an
> aggregated signal, not a count badge per row.
> A blocked Run, policy, recovery, or stale/unverified source renders its
> concrete reason under `! decision required` with its last verified time; it
> is not a sixth Project attention state.
> In the single-Project Home state, include one Project that uses an Area's
> brand guide with one update to review, and one that is waiting for an
> Outcome from another Project that is not yet published. Each is one
> sentence beside the brief, not a section, a map, or a "used by" list.
>
> **Audience.** Someone with several long-running Projects who opens 60 tabs a
> day and does not want to be greeted by a productivity system.
>
> **Variations.** One variation per **B4** option. For each, show the empty
> state and the 20-Project state — the two cases that break list designs.
>
> **Must hold.** Selecting is not activating: no Window, Context, or navigation
> changes on selection. Activation never inherits a hidden Profile. A missing
> Project never auto-substitutes a replacement. Ordinary browsing is one
> keystroke away.

## Contract links

- [state contract](state-contract.md)
- [Central Project workbench](17-project-workbench-copilot.md)
- [Knowledge-aware command box](07-knowledge-aware-command-box.md)
- [Open Project Vault](26-open-project-vault.md)
- [13 — Project activation and Browser Context](13-project-activation-and-browser-context.md)
- [10 — Project switcher](10-project-switcher.md)
- [Project switcher](../../product/01-workspace-switcher.md)
