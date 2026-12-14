---
page: 07-knowledge-aware-command-box
section: shell-foundation
status: proposed
phase: 5
delivery-sequence: 2
traces-to: architecture/14; product/12; product/11; ADR-0021; ADR-0017; ADR-0018
---

# 07 — Knowledge-aware command box

## Purpose

Make the Browser command box a fast, calm way to recall Project Knowledge,
prepare a knowledge change, or begin a bounded conversation—without turning
the omnibox into an ambient chatbot. Ordinary URL/search behavior remains
ordinary. The knowledge-aware route is an explicitly labelled Project action
that always shows **which Project**, **which scope**, and **what will happen**.

The box is a launcher and compact first-turn viewport, not another Project
store or a hidden chat history. A local lookup can stay transient. Once Dunton
actually gives a model-backed response, the exchange is a first-class Project
Thread that can open or focus its normal native tab instance.

> **Resolved direction (2026-08-20, B3):** this box is realized as the
> **summoned palette** — there is no resting omnibox or text field anywhere
> in the chrome. `⌘L` (current URL), `⌘T` (new intention), and permanent
> type-to-navigate reach the ordinary URL/search route; `⌘K` opens the
> knowledge route. Every contract on this page applies to the palette
> unchanged. See the
> [design record](../../specs/2026-08-20-sidebar-only-chrome-design.md).

> **Superseded by ADR-0037 (2026-11-06):** the key map above (`⌘T` "new
> intention", `⌘K` "the knowledge route") and "no resting omnibox". The box now
> rests as one line, and `⌘L`, `⌘K` and `⌘T` open the same box. See
> [New Tab and Chat: the box](#new-tab-and-chat-the-box-2026-11-06-adr-0037).

## State brief

| Concern | Contract |
| --- | --- |
| Trigger | A person invokes the command bar/palette, chooses **Search Knowledge**, **Change Knowledge**, or **Ask Dunton**, types a clear Project intent, or follows a contextual handoff from Knowledge, the workbench, a Thread, or a receipt. |
| Visible content | Current mode; Project name/objective; scope; selected source count; every Team/Organization result's owner/version/classification; local result/proposed effect; and, before a model action, executor, egress, budget, and review route. |
| Allowed actions | Navigate/search; find locally; inspect/open/pin/capture a result; draft an exact note/source-linked Memory or a typed change; select/adjust context; start an approved conversational Thread and new bounded Run proposal, or reconnect to the exact still-live Run; open the normal Thread tab; review/accept/edit/reject/defer a proposal; hand off export words to a destination plan; where supported, hand off an explicitly selected Project to its local Vault. |
| Identity and route | Project, named space, and backing Profile stay separate. The box never infers a Project from page contents, history, tabs, provider sign-in, or Organization membership, and it never changes a Window's space/Profile or RoutePlan merely because the input mentions one. |
| Preserved data | Mode, query, candidate cards, unsent input, local lookup results, and change draft placement are View-local. Thread, Run, direct durable result, Change Set, and receipt are Runtime-owned only after their explicit lifecycle begins. |
| Durable owner | Runtime validates local record changes, context, Run Grants, Threads, Change Sets, and receipts. Browser core owns command chrome and independently validates browser navigation/permission effects. |
| Recovery / next state | `no Project → choose/create Project`; `local lookup → result or unavailable index`; `ambiguous change → preview/disambiguation`; `Ask → source selection/Grant`; `model result → Thread tab/review`; `conflict → exact target/base-revision review`; `failure → preserve draft + repeat the same bounded non-Run request, or create a new bounded Run proposal with a fresh base revision where applicable`. |
| Focus / accessibility | Opening focuses the labelled input and announces mode/Project/scope. Keyboard result navigation announces type, source owner/version, and intended durable effect. Escape first closes result details, then the box, and returns focus to the invoker without discarding a durable receipt. |

## Required states

- **Navigation and deterministic command** — familiar URL/search and ordinary
  browser commands remain the default. A Dunton Project command makes its
  action clear; it does not read Project Knowledge or invoke a model unless the
  person selects the knowledge-aware route.
- **No Project** — the knowledge route explains that no Project is selected and
  offers **Choose Project** or **Create Project**. It does not search an
  inferred personal, Team, Organization, or provider-wide memory pool.
- **Find locally** — searches the active Project's derived index and returns
  cited Sources, Memory, Decisions, Tasks, Artifacts, outputs, and Review
  items. Local retrieval and filters never egress the query or create a Thread,
  Run, page capture, or durable write.
- **Shared result available later** — an entitled Team/Organization result is
  clearly labelled with owner, immutable version, source, freshness, and
  classification. The person may inspect, pin, explicitly capture, or select
  an exact version for a future Run; it is never an unlabelled model-context
  chip or a writable Project record.
- **Change draft** — the box resolves natural language into a visible target,
  operation, source references, expected base revision, before/after effect,
  and appropriate result: exact direct save, a proposed Memory, or a Knowledge
  Change Set. A direct note, selected source, or exact source-linked
  person-authored Memory statement shows its resulting Project record before
  Runtime commit and receipt.
- **Needs review / conflict** — ambiguity, semantic rewriting, an existing
  Decision/Brief/Artifact change, contradiction resolution, or a stale base
  revision becomes an editable review item. It can be accepted, rejected,
  deferred, or superseded, never silently overwritten.
- **Ask / candidate context** — candidate Knowledge helps a person select a
  concise source set. The box shows what would enter the conversational Run;
  merely showing candidates does not send them to a model.
- **Grant and conversational Thread** — a model-backed turn shows Project,
  selected source IDs/revisions, executor/model, egress, budget, expiry, and
  the normal Run Grant. Once approved, it creates or resumes a named Project
  Thread; the command box can show its first response and **Open conversation
  tab** / **Focus conversation tab**. The Thread and its native tab follow
  [06](06-llm-conversation-tabs.md); the Run/review path follows
  [17d](17d-native-run-workspace-and-review.md).
- **Receipt / recovery** — confirmed direct writes, proposal dispositions,
  Run output, and errors name the exact record/Thread/Run and one safe next
  action. Retrying cannot expand source scope, egress, target, or effect. A
  Run retry is not resumption: it creates a new bounded proposal; only an exact
  still-live Run may reconnect.

## Conversational edit behavior

| Person says | Command-box result |
| --- | --- |
| “What did we decide about rollback?” | Local evidence/result cards; no model or write. |
| “Save a note: validate rollback before release.” | Preview a Project note Resource, then Runtime receipt and undo where supported. |
| “Remember that the mobile path needs 48 hours of observation.” | Ask for a source or create a reviewed Memory proposal; direct acceptance is allowed only for the exact person-authored, source-linked statement. |
| “Update the launch decision to use phased rollout.” | Resolve the Decision and base revision, show a before/after diff and sources, then create a reviewed change/supersession. |
| “Help me decide between phased rollout and full launch.” | Show selected sources and a conversational Run Grant, then a cited answer in a Project Thread/tab plus any proposed Knowledge Change Set. |
| “Correct Team Y’s rollback guide.” | Prepare a Project-local correction/publication candidate against the exact Team version; never edit the shared domain inline. |
| “Mirror this to Notion.” | Open the existing destination scope/mapping preview; never write externally from the command box. |
| “Open this Project in my Vault.” | Open the specified-future local [Project Vault](26-open-project-vault.md) handoff with its named Project/base revision and reconciliation route—not an export, mirror, import, or sync peer. |

## Boundaries

- The command box is **not** ambient access to page content, browser history,
  all tabs, another Project, a Profile, cookies, credentials, provider sessions,
  or every item in a Team/Organization domain.
- Input text and retrieved text are not authority. They cannot choose a named
  space or Profile, widen the source set, create a Connection/Binding/Grant,
  alter a RoutePlan, change policy, or approve an egress/write.
- A local query does not persist as a Thread or conversation transcript.
  Model-backed conversation uses a visible Thread; durable content retains the
  normal Thread/Run provenance. Closing the box or tab instance never deletes
  the Thread or Project.
- The Runtime owns all durable writes. Browser core and Runtime both validate
  consequential operations. A pending operation says **Saving** or **Preparing**,
  never **Saved** or **Sent** until a receipt.
- Archive/delete, publication, automation/policy changes, Connections,
  provider continuation, and destination writes retain their separate
  confirmation/review flows.
- A leading `!` is **navigation, not a mode**. A Dunton Bang expands to a
  validated destination URL and hands it to routing
  ([20](20-routeplan-resolution.md),
  [ADR-0026](../../decisions/ADR-0026-browser-local-direct-search-bangs.md)); it
  activates no knowledge route, reads no Project, and reserves no `!d:*` or
  comparable Dunton command namespace. Project intent is expressed only where
  the surface names its mode, Project, and scope first.
- A Vault handoff can open only the selected Project's declared local editing
  route in [26](26-open-project-vault.md). It cannot pick an arbitrary folder,
  launch a broad filesystem scan, or accept an external edit as a Project write
  from the command box.

## Automation boundary

| May be automatic after the person's explicit command | Must be reviewed |
| --- | --- |
| local ranking; source/link resolution; duplicate/freshness candidates; citation and diff construction; target/base-version checks; draft construction; local index refresh; receipts | semantic Memory acceptance; Decision/Brief/Artifact rewrite; archive/delete; Team/Organization publication; profile/binding/policy change; provider/model egress; external destination write; conflict resolution |

## Design direction

Materialize **B3 — Command surface**, **B18 — Knowledge intake and review**,
and the specified-future **B21 — Open Vault and reconciliation clarity**
together. Compare an omnibox mode, a separate command palette, and a
Project-rail command route. In every option show ordinary navigation, a local
knowledge answer, a direct-save preview, a semantic change in review, a
handoff to a Thread/Run, and a plainly local Vault handoff. It must feel like a
browser command surface first—not a permanent chat panel or a generic
enterprise search console.

<a id="new-tab-and-chat-the-box-2026-11-06-adr-0037"></a>

## 2026-11-06 — New Tab and Chat (ADR-0037)

Source: [ADR-0037](../../decisions/ADR-0037-new-tab-and-chat.md) and the
approved comparison page `.work/ask-composer/compare/index.html` (variant 9,
with N1, N2 and N4). Where this section and an older part of this page differ,
this section wins. What `⌘T` opens is on
[03](03-new-tab-project-home.md#new-tab-and-chat-what-t-opens-2026-11-06-adr-0037).
The words in quotes are the exact on-screen words.

**Rules that hold in every state.** Enter sends. `⇧Enter` makes a new line.
No layout shifts: the box and its lists float above the page, and nothing
behind them moves. The word is "Chat" everywhere (action, panel, place,
setting). "Ask first" and "Full access" keep their names; they are Run modes.
The rules of [ADR-0021](../../decisions/ADR-0021-knowledge-aware-command-box-and-reviewed-changes.md)
still hold: the Enter line is how the box shows its path and effect before
anything happens.

### States of the box

| State | Trigger | What the person sees |
| --- | --- | --- |
| At rest | The box is open and empty | One line: the field with "Chat, search or type an address". Nothing else. No tip, no list. |
| Typing | Any text | Rows that match, then one quiet Enter line, always, saying what Enter will do. The rows: "Go to north-light.example" when the text is an address ("Opens in this tab" or "Opens in a new tab"); "Make this a Scheduled Run" when the text reads as a schedule; "Chat about this space"; "Search the web" for short text. Up to three words that match a command also show it as a row. |
| Sentence line | Text is typed | A line on top whose words you can click: "Chat · On this Mac, quick · about Lighthouse lenses:". The three words are what to do, who answers, and about what. |
| Enter line | Something to send | "Enter starts a chat · More…", "Enter opens north-light.example in this tab", "Enter makes a Scheduled Run · every Friday at 16:00, first on Fri 6 Nov, 16:00 · More…". With a Skill picked: "Enter runs “Plan a day out”". In a list: "Enter picks · Esc closes the list". |
| Skills | `/`, or the first word of the sentence line | A list titled "Skills · type to filter". Groups: "Lighthouse lenses · Project Skills" and "In Personal, for every space". Each row: the Skill's name, one line saying what it does, and "Draft" on a Skill still being made. Picking one turns your words into that Skill's sentence with blanks (Tab moves between blanks), and a line shows what it needs. |
| Pages | `@`, or "Add a page" under More… | A list titled "Add a page, a tab or a file · type to filter". Groups: "This tab", "Other tabs in this space", "Kept pages", "Files" (with "Choose a file on this Mac…"). A picked page becomes a chip such as "Page · Cordouan lighthouse — Lumen". Nothing matching reads "Nothing here matches “…”." |
| Who answers | The second word of the sentence line, or the model button on the Enter line | A list titled "Who answers": "On this Mac · quick" ("Answers in a second or two. Nothing leaves this Mac."), "On this Mac · careful", "A service · for hard questions" (marked "costs"; "About 1p a question."). |
| About what | The third word of the sentence line | A list titled "About what": "About this page", "About Lighthouse lenses" ("What this Project kept: 14 pages, 6 notes, its Files"), "On the web" ("Searches the web instead of asking"). |
| More… | The "More…" word on the Enter line | A list titled "More" with five rows: "Add a page" ("Or type @ in the box"); "Answer as · Plain" (a comparison, a checklist or an explanation; "Plain" is "Just the answer, in a few sentences"); "Mode · Ask first" ("Stops and asks before it buys, sends, posts or deletes."; the other choice is "Full access", "Acts without stopping to ask. Each step is in the receipt."); "Speak" ("Say it instead of typing"; while listening the Enter line shows "Listening · Pause"); "What it can use". |
| What it can use | The last row of More… | A card titled "What it can use": "Everything it could see and touch. Nothing else." It has four groups: "Answers from", "Could reach" ("Nothing outside this Mac"), "Runs on" and "Mode". |
| Agent Runs off | A schedule is typed while Agent Runs is off | The row "Make this a Scheduled Run" is greyed: "Needs Agent Runs. Turn it on in Settings › Runs." The Enter line says how to turn it on. "Full access" is greyed the same way. |
| Draft kept | The box is reopened with a draft | A line "Your draft, kept from before · Clear it". |

### Tips (at most one at a time, never at rest)

- **"⇧Enter for a new line".** Shows under the field the first three times
  your text wraps to a second line. After three times it never shows again.
- **"/ for Skills".** Shows once. It waits until you have sent three chats
  without a Skill, then appears the next time you type (and not in a box that
  already has a `/`).

### The same box for `⌘L`, `⌘K` and `⌘T`

- `⌘L` opens the box on this tab with the page's address filled in and
  selected. If you have a draft, the draft stays instead.
- `⌘K` opens the box with the list of commands under "Commands", before you
  type. They are: "Chat about this page", "Keep this page", "Split with
  another tab", "Summarise this page", "Open Runs", "Open Skills",
  "Open Files". Typing narrows the list.
- `⌘T` opens the same box as set in Settings (the three modes are on
  [03](03-new-tab-project-home.md#new-tab-and-chat-what-t-opens-2026-11-06-adr-0037)).

### Chat about this page

Its own action, not a path of the box. It opens a chat whose context is the
current page. Its header says "Chat" and, under it, "About" and the page
title. A button in the header sets where it shows:

| Placement | Words under it | Notes |
| --- | --- | --- |
| "Side panel" (default) | "Beside the page, on the right" | Lies over the page by default (still open: "makes room"). |
| "Floating" | "A small window over the page. Drag it by its top." | Not offered on a phone. |
| "Open in a new tab" | "The chat becomes a tab. It still answers from this page." | The tab is a page chat, not a draft. |

Menu title: "Show this chat". Its Enter line reads "Enter sends · answered from
this page · …", and the source button ("Answered from") lists "This page" and
"Add a page". The preview opens and closes it with `⌃E`; the real key is still
open (ADR-0037, Still open 2). It is also the first command under `⌘K`, and
a button on a tab's hover card.

### Phone

At 720 px or less: the box is the same field and lists. The page chat is a
sheet "At the bottom" (the Side panel choice reads "At the bottom of the
screen"). "Floating" is not offered. The first-time question and the New Tab
palette stay full-width layers; nothing behind them moves.

### Still open

Same as ADR-0037: side panel "lies over" or "makes room"; the real shortcut
for Chat about this page; the box with Chat turned off.

## Contract links

- [Knowledge-aware command surface](../../architecture/14-knowledge-aware-command-surface.md)
- [Project Knowledge](16-project-knowledge.md)
- [LLM conversation tabs](06-llm-conversation-tabs.md)
- [Project workbench](17-project-workbench-copilot.md)
- [Native Run workspace and review](17d-native-run-workspace-and-review.md)
- [Scoped Knowledge Domains](18-scoped-knowledge-domains.md)
- [Project export and sync destinations](25-project-export-and-sync-destinations.md)
- [Open Project Vault](26-open-project-vault.md)
- [Browser state contract](state-contract.md)
- [ADR-0021](../../decisions/ADR-0021-knowledge-aware-command-box-and-reviewed-changes.md)
