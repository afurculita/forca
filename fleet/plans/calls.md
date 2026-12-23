# Plan: calls, transcripts and what comes out of them

Calls are a big part of the work. Today a transcript sits in `~/Downloads/Krisp Meetings/` and
someone has to read it, write tasks by hand and remember the decisions. This plan makes Forca take
in every call, pull out tasks, task changes, decisions and facts, let you review them, and send
them to the project's task tracker and knowledge base. Each item links back to the moment in the
call it came from.

Upstream status: fork only. Orca has nothing like it.

## Decisions (Alex, 2026-12-21)

1. **Settings are per project (repo).** Trackers are already chosen per project, so call settings
   sit next to them.
2. **Review everything first.** Nothing reaches a tracker or the knowledge base until you approve
   it. A project can turn on auto-apply later (phase 3).
3. **Where notes go is a choice per project**, with one default for all projects.
4. **Four sources from the start:** Krisp, Zoom, Google Meet and Slack huddles.

## Hard limits

- **Transcripts never go in a repo.** Your thoughts, plans and decisions must never be committed
  (shared memory rule, 2026-12-18), and a transcript is full of them. Calls live in
  `~/.orca/calls/`, outside every repo.
- **Nothing is written to outside services without review** (decision 2).
- **Transcripts are not sent to memory layers** (Mem0, Cognee, GBrain), as with chat transcripts
  today (`shared-memory.md`). Only facts you approve go there, as with any other fact.
- **Calls not about a project** (recruiters, interviews) go to the **You** shelf: the `career`
  topic and `/debrief`. They never enter a project.

## The flow

1. **Capture.** A source adapter finds a new call and saves it in the calls store.
2. **Assign.** The call gets a project, or **You**. Phase 1: you pick it with one click. Phase 3:
   Forca guesses from the calendar event, the people and the words used, and you confirm.
3. **Name speakers.** Krisp writes `Speaker 1`, `Speaker 2`. Forca guesses names from the text
   ("Hey, Alex") and the calendar guest list. You fix them once per call, and Forca remembers
   voices it knows by name from earlier calls with the same people.
4. **Extract.** An agent reads the transcript together with the project's open tasks and current
   decisions. It proposes items (below).
5. **Review** on the call's page: Keep, Edit or Drop per item, then Apply.
6. **Route.** Approved items go where the project's settings say.
7. **Link back.** Every task, comment, decision and fact carries a `forca://call/<id>?t=12:34`
   link to the quote. The call page lists what it produced and where it went.

## What the agent pulls out

| Item                          | Example                                  | Goes to                                                                     |
| ----------------------------- | ---------------------------------------- | --------------------------------------------------------------------------- |
| **My action items**           | "I'll send the deck by Friday"           | New task in the project tracker, due date set                               |
| **Others' action items**      | "Katrina checks the contract"            | A "waiting on" task, or a line in the notes (project setting)               |
| **Changes to existing tasks** | "FOR-450 is blocked until the API lands" | Comment, status or blocked reason on that task. Never a duplicate.          |
| **Decisions**                 | "We drop Redis"                          | A decision file in the project knowledge base (`docs/knowledge/decisions/`) |
| **Open questions**            | "Who owns billing?"                      | The call notes, and a task if you keep it as one                            |
| **Follow-ups**                | "Email the summary to the team"          | A task, with a draft attached                                               |
| **People facts**              | "Dan leads the data team"                | A people note (project setting), never a repo file                          |
| **Summary**                   | Short recap of the call                  | The call notes                                                              |

Each item holds: the text, the speaker, the time and the exact quote. The agent gets the list of
open tasks (`orca fleet-tasks list`), so it can match "the login bug" to a task key. When the match
is unsure, the item shows both choices: a new task, or a comment on the best match.

## Project settings

Saved in app data with the project (like the Local tracker folder choice), not in the repo. Shown
in Settings → project → Calls, and by `orca calls config`.

```
Calls
  Tasks go to          the project's tracker (default) | another tracker or project
  Others' items        notes only (default) | "waiting on" tasks
  Decisions go to      project knowledge base (default) | Notion page | none
  Call notes go to     calls store (default) | knowledge base folder | Notion database | GBrain | a folder
  People notes go to   calls store (default) | Notion database | GBrain | a folder
  Match rules          calendar words, guest email domains, Slack channels (phase 3)
  Review               always (default) | auto-apply tasks only | auto-apply all (phase 3)
```

- **The one default** (decision 3): tasks to the project's tracker, decisions to the project
  knowledge base, notes and people notes stay in the calls store. A new project works with no setup.
- **Knowledge base files** are written but never committed, as `shared-memory.md` already says.
  A decision file holds the decision, the reason and a call link, never the transcript.
- **Open question:** call notes in the knowledge base folder would be committed with it. That
  breaks the "never commit" rule. So "knowledge base folder" is offered only where the knowledge
  base folder is ignored by git, or the option warns before you pick it.

## The calls store

```
~/.orca/calls/
  index.sqlite                 list, search (FTS5), speaker names, project links
  <call-id>/
    meta.json                  source, title, start, length, project, people, state
    transcript.json            segments: speaker, start ms, text (one format for every source)
    source/                    the original files as they came in
    extract.json               proposed items with their review state
    notes.md                   summary, open questions, follow-ups (when notes stay here)
```

- Call states: `new` → `assigned` → `extracted` → `reviewed` → `applied`, or `ignored`.
- `orca search` also searches call transcripts, so any agent can answer "what did we say about
  pricing last week?"
- Not synced by the memory git sync. A later switch can turn that on.

## Sources

Each source is an adapter in `src/main/fleet/calls/sources/`. Each one turns its files into the
same `transcript.json`. The same call from two sources (Krisp also records Slack and Teams calls)
is merged into one call. The better transcript wins: one with real speaker names beats
`Speaker 1`.

| Source            | How Forca gets it                                                                                                                         | Sign-in                                        | Check in step 0                                                                    |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- | ---------------------------------------------------------------------------------- |
| **Krisp**         | Watches `~/Downloads/Krisp Meetings/*/transcript.txt` (title, date, length, then `Speaker N` / `m:ss - text` lines). Folder is a setting. | None                                           | Done: 12 real files, format seen 2026-12-21                                        |
| **Zoom**          | Cloud recording transcripts (`.vtt`) through the Zoom API. Local recordings have no transcript, so for those Krisp is the source.         | Zoom OAuth                                     | Which plan and which scopes give the transcript; how soon after the call it exists |
| **Google Meet**   | Meet transcripts are Google Docs in the organizer's Drive; the Meet API lists them per meeting. Also gives the calendar event and guests. | Google OAuth (Drive read, Meet, Calendar read) | Whether the API works on your accounts' plans; calls you join but do not host      |
| **Slack huddles** | Huddle notes and transcript that Slack saves as a canvas in the channel or thread                                                         | Slack OAuth                                    | Which plan has huddle transcripts; whether the API returns the transcript text     |
| **Any file**      | Drag in a `.vtt`, `.srt`, `.txt`, `.md` or `.docx`, or `orca calls import <file>`                                                         | None                                           | Done                                                                               |

These are sign-ins Forca makes itself, kept in the Keychain like the Asana token. The claude.ai
connectors (Drive, Calendar) only work inside Claude chats, so Forca cannot use them.

### Step 0 findings from the docs (2026-12-21)

Not yet tried on real accounts. "Unconfirmed" means forum posts, not vendor docs.

- **Zoom: partly.** Works only for meetings you host, on Pro or higher, with cloud recording
  and "Create audio transcript" both on.
  - The transcript is the `TRANSCRIPT` `.vtt` file in `GET /users/me/recordings`.
    `GET /meetings/{uuid}/transcript` gives the AI Companion transcript, even with no recording.
  - App: a user-managed "General app", installed on your own account without publishing.
  - Scopes: `cloud_recording:read:list_user_recordings`,
    `cloud_recording:read:list_recording_files`, `cloud_recording:read:meeting_transcript`.
  - Webhooks (`recording.transcript_completed`) need a public HTTPS address, so Forca polls.
  - A guest who did not host gets "No permission" (unconfirmed).
  - Whether a desktop app can sign in without a stored secret (PKCE) is unconfirmed.
- **Google Meet: partly.** Paid Workspace only: Business Standard or higher, or Workspace
  Individual. Personal @gmail.com accounts get no transcripts.
  - API: `conferenceRecords.transcripts` and `.entries`, scope `meetings.space.readonly`.
  - **Entries are deleted 30 days after the call**, so Forca must fetch them early.
  - The Doc copy is in the organizer's Drive, in the "Google Meet" folder. Reading it needs
    `drive.meet.readonly`, a restricted scope.
  - Google's "Personal mode" app type needs no verification and has no 7-day sign-in expiry.
    It must be picked when the app is created, and only its creator can sign in.
  - Whether a guest who did not organize the call can read it is unconfirmed.
- **Slack huddles: partly, untested.** Paid plans only. AI notes do not run when guests or
  external people are in the huddle.
  - Notes are a canvas in the huddle thread. There is no huddle API.
  - Find huddles with `conversations.history` (`subtype: huddle_thread`).
  - The file object has `huddle_transcript_file_id` and `huddle_transcription.lines`, so
    `files.info` (`files:read`) may return the text. When those fields are filled in is
    unconfirmed.
- **What this means:** Krisp stays the main source. It records any call on this Mac, hosted or
  not, and today it holds 11 Slack calls and 1 Teams call. The three APIs add real speaker
  names and calls Krisp missed. A later source could record the Mac's audio and transcribe it
  on the Mac, covering calls the APIs refuse.
- **Decided by Alex on 2026-12-23:** no Zoom, Meet or Slack adapters for now. Alex does not use
  Zoom or Meet, and the Slack workspace is on the free plan, which has no huddle notes. Krisp
  (Slack and Teams calls) and file import are the sources. The adapter notes above stay for
  later (FOR-490, Won't do for now).

## Screens

- **Calls list** (sidebar rail button "Calls", with a count of calls waiting for review): date,
  title, length, source icon, project chip, state. Filter by project and state.
- **Call page**: transcript on the left (speakers, times, click a time to jump). Proposed items
  on the right, grouped by kind, each with Keep, Edit, Drop and its target. One Apply button at the
  bottom. After Apply, each item shows a link to the task or file it made.
- **Project chip** on new calls: click to pick the project or **You**.
- **Prep card** (phase 3): before a calendar event with people you have met, a card shows open
  items from earlier calls with them and what you decided last time.

## CLI

```
orca calls list [--project <p>] [--state new|assigned|extracted|reviewed|applied]
orca calls show <id> [--transcript]
orca calls import <file> [--project <p>]
orca calls assign <id> --project <p>|--you
orca calls speakers <id> --set "Speaker 1=Katrina"
orca calls extract <id>
orca calls apply <id> [--items <ids>]
orca calls config [--project <p>] [--tasks <target>] [--notes <target>] ...
orca calls sources [connect|disconnect] <krisp|zoom|meet|slack>
```

Agents use the same commands, so a chat can say "pull the tasks from yesterday's call with Dan".

## Phases

0. **Step 0: check the sources with real data.** Done 2026-12-23: Krisp works with real calls;
   Zoom and Meet are not used and Slack is on the free plan, so Krisp plus file import stay the
   sources.
1. **Capture and store.** Calls store, Krisp and file import, Calls page, project picker (a
   project or You), speaker naming, project settings, `orca calls`. Narrowed by Alex on
   2026-12-21: Zoom, Meet and Slack come after their real-account tests (FOR-490), together with
   merging the same call from two sources and `orca calls sources`.
2. **Extract, review, apply.** The extract agent, the call page, Apply to the Forca trackers
   (Local, Asana, Custom through `orca fleet-tasks`), decision files, notes and people notes to
   each target, links back. Then Orca's own trackers (GitHub, Linear, Jira) through their existing
   create and comment paths.
3. **Smarter.** Project guess from calendar and match rules, auto-apply per project, prep card,
   goal log lines, transcripts in `orca search`.
4. **Later ideas, not approved:** notes during a live call, recording inside Forca.

## Open questions

- Which model runs the extract? Sonnet for quality is the likely pick; a one-hour call is about
  15,000 words.
- Others' action items: notes only, or "waiting on" tasks by default?
- Should a call you mark **You** also run the `/debrief` steps by itself?

## Status

- **Phase 1** landed on main (`c1f80bdfed`, FOR-487, in review). Code: `src/main/fleet/calls/`,
  `src/shared/fleet/calls/`, `src/renderer/src/fleet/calls/`, `src/cli/fleet/calls/`. The Krisp
  watcher looks again when Forca comes back into focus (at most every 5 minutes) instead of on a
  timer. E2E: `tests/e2e/fleet/calls-page.spec.ts`. Checked live: the 12 real Krisp calls came in.
- **Phase 2** landed on main (`99044a8ffb`, FOR-488, in review). "Pull out items" runs Claude Sonnet
  with no tools on the transcript, plus the project's open tasks and current decisions. Every item
  keeps its time and quote and waits for Keep or Drop. Apply sends kept items: tasks to the Local
  tracker (label `call`), task updates as comments, decisions to the knowledge base, the rest to the
  call notes. `forca://call/<id>#t-<s>` opens a call at a moment. CLI: `orca calls extract`,
  `items`, `review`, `apply`, `config --me`. Tasks go to Local only until a project can name its
  tracker. Tried on two real calls: 17 minutes gave 2 items, 77 minutes gave 15, in 5 to 14 s.
- **Phase 3** (FOR-489): a new call gets a project guess from its words, the project's name,
  task keys said in it (FOR-450) and per-project match rules (words, guest email domains), plus
  the calendar event's title and guests when a Google account is connected in Orca. The guess
  shows as "Looks like X" with Confirm. A project's review can be `tasks` (task items go out by
  themselves once the call is assigned) or `all`; `always` stays the default. The Prep tab shows
  what is still open from a project's calls (questions, others' items, follow-ups) and recent
  decisions, and with a calendar the next 12 hours of events. Apply adds a goal log line for each
  goal whose tasks a call touched. Transcripts are searchable: the Calls page box,
  `orca calls search` and a Calls section in `orca search`. Search scans the call files (no
  index yet; fine for hundreds of calls).
