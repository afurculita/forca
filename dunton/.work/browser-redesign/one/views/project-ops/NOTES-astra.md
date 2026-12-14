# Project operations · Astra · g
Design only · 28 October 2026 · views 13, 17d, 17e, 25, 26 · API not frozen.

## 1. Mechanism: the next useful sentence
Every surface starts with one sentence saying what is happening to the named work, followed by a precisely named next action. Opening that action replaces the reading column with its facts and decision; Back restores the previous position. Completion replaces the sentence with a receipt. This beats an operations dashboard because the person follows one piece of work instead of interpreting health cards, activity panels and destination counters. The same sentence/action grammar handles arrival, permission, failure, delivery and file review; its slot changes only when the task requires it. Nothing grows onto Home merely because the capability exists.

Shared drawing rules:
- ASCII `|` marks alignment, not a bordered card; `[words]` is an actual labelled control. No enclosing cards, chips, decorative badges, progress rings or nested sheets.
- Page: one reading column, maximum 720 px, 24 px inset; heading is Project name, then operation. Back is a text button. Opening an item replaces the list with its details; Back restores the selected row and any draft.
- Default page heading in specimens: `Halden onboarding redesign`. Each state below inherits that heading and `[Back]`; 13 uses its explicitly named destination instead.
- A live Run has one plain scope paragraph, never a second inspector panel. Other views get only facts relevant to their operation. Required permission facts are not hidden under Details.
- Full facts, long receipts and diffs scroll as document content. Final confirmation is a small dialog replacing any open overlay; the review remains available by Cancel. No approval button above facts still awaiting review.
- Product tokens from DESIGN.md and the shared kit: Cream/Ink/Paper, Bricolage headings, Plex Sans 14 px body, Plex Mono 12 px metadata. Comfortable targets 36 px, compact at least 28 px; 2 px focus ring. One relevant zone accent, text and shape carry meaning in greyscale. No decorative motion during review or failure.
- The frame alone owns space/Profile identity, health words, access hatching, revocation and the one toast. A chrome-band specimen below is a request to that shared surface, never duplicate chrome drawn by this cluster.
- Quiet browsing adds zero cluster UI. Explicitly opening Activity or Files remains useful in Minimal. AI off removes 17d, its entries, hints, shortcuts and feature-specific activity; direct navigation returns to the invoking non-AI Project surface with no disabled-feature explanation.
- Minimal hides persistent Project navigation, not the contents of a deliberately opened task. Any still-live browser access indicator remains until Browser Core confirms revocation, even while feature UI disappears.

Keyboard contract K, inherited by **every** specimen below:
- Focus the operation heading on explicit entry. Tab/Shift-Tab follow displayed order; Enter activates a focused button, Space a checkbox. Enter in search performs the bounded lookup; Enter in a composer inserts a newline. No Enter-to-approve from a text field or heading.
- Lists have one tab stop, Up/Down/Home/End move their active row, Enter opens it. Each row's full name/status is spoken. A visible `[Back]` restores the initiating row and scroll; Escape closes an overlay/dialog without committing and returns focus. Escape on a page cancels nothing; use Back.
- A confirmation initially focuses its heading, then Cancel, then the exact commit action. A running operation never takes focus; announced state changes are polite, critical failure once. No live countdown announcements.
- F6 uses the shell's region cycle to reach task content; its first action group is within eight Tab stops. No global letter keys. Preserve ⌘L, ⌘T, ⌘N, ⌘1–9, ⌘Z and reload; ⌘K opens the shell palette.
- Accepted shell chords: ⌥Tab switcher, ⌥⌘N New Project, ⌃1–6 Project slots, ⌥⌘. revoke browser access, ⌃⌥←/→ pane focus, ⌘⇧T reopen. None is reimplemented here; ⌃\ remains the shell panel toggle.

## 2. Per-view states
These are exact specimen words, not measurements or claims that future capabilities ship today. State labels outside the wireframes are annotations. K applies unless a focus exception is stated. Omitted shared headings are inherited, not extra UI.

### 13 · Activation
The launch control names the space **and** Profile before activation. A known destination needs no interstitial. Opening/focusing always targets that space's own Window, including when another space shares its Profile.
```text
Restore eligible View / quiet · page, then empty task slot; focus restored tab
| [Resume in Halden onboarding - Studio Profile]                 |
| Last open: Onboarding v3 · Flows                               |
Create new View · page, then empty task slot; focus new tab
| No open tab in Halden onboarding - Studio Profile.             |
| [Open a tab in Halden onboarding - Studio Profile]             |
First Project use · page; no Profile preselected
| Choose a Profile for Halden onboarding redesign.               |
| [Use Studio Profile] [Use Personal Profile]                    |
| [Use Halden (client) Profile] [Browse in a General space]       |
| Spaces using one Profile share its sign-ins. [Cancel]          |
Ordinary browsing alternative · page; no Project association created
| Choose where to browse without opening a Project space.        |
| [General - Studio Profile] [General - Personal Profile]         |
Last-active space / multiple usable spaces · page
| [Resume in Halden onboarding - Studio Profile]                 |
| Last used here. [Choose another space]                         |
Explicit default / no usable last-active · page
| [Resume in Halden onboarding - Studio Profile]                 |
| Your default for this Project. [Choose another space]          |
Direct named-space choice · page; activate silently, focus destination
| Open this Project in:                                         |
| [Halden onboarding - Studio Profile]                          |
| [Halden review - Halden (client) Profile]                      |
Unchosen cross-Profile route · chrome-band; focus page, announce once
| Opened in Halden review - Halden (client) Profile. [Undo] [Why?]|
Ambiguous destination · page; focus heading, never guess
| Choose where to open this link.                               |
| [Halden onboarding - Studio Profile]                          |
| [Halden review - Halden (client) Profile] [Cancel]              |
Disposable · page, K | Temporary Run browser. No personal sign-ins. [View Run] |
Restricted · page, K | Run browser. Read access to 2 pages until 15:35. [View Run] |
Unavailable context · page
| Halden (client) Profile could not open. Your Project is safe.   |
| [Repair Profile] [Choose another space] [Cancel]               |
Unavailable Thread continuation · page, only with feature enabled
| KYC vendor comparison could not reopen. Its reference is kept. |
| [Open on Claude in Halden onboarding - Studio Profile]         |
```
Why? replaces the band with the originating rule and `[Open rule]`; Undo returns to the origin Window and retracts only this navigation, never reverses actions already taken on the site. The source page can stay open without changing identity. An unavailable/first-use space is created only after an explicit labelled Profile choice, never by inheriting the current one.
Difficult: 40 tabs restore/focus by identity without listing 40 candidates or duplicating the strip. Long destination names wrap; Profile occupies its own untruncated line. An active access grant stays in the frame; human resume never lands inside the execution browser. No automatic alternative when repair fails.

### 17d · One Run and its review
Slot is **page** throughout unless marked dialog/overlay. No side panel. Before typing show Project objective (the DN objective verbatim), a question labelled `What should this Run do?`, and selected sources, visually separate from durable Project holdings. Opening reads nothing from the current tab.
Shared header R is the exact Run's frozen record, never a global constant. For r-412: `Compare Persona and Onfido pricing · r-412`; `This Run sees: this Project + 4 items you picked. Nothing from other Projects or libraries.`; `Project context: name and objective only.`; `Claude / Sonnet 4.5 · up to €0.50 · expires 15:35`; `May read selected items and propose changes. Sends those items and Project context to Claude. No browser access or external writes.`; `[Run options] [Inspect permission]`. Review shows recorded permission and actual cost, marking expired permission as expired. Pre-start uses the draft's 2-item sentence, context and `[Run options]` before the composer; no permission is implied. Source names/counts derive from the displayed selection.
```text
Scoped composer / quiet, enabled · K; editing never submits
| [Run options] This Run sees this Project + 2 selected items.   |
| What should this Run do? [Compare Persona and Onfido pricing]   |
| 2 selected sources: Pricing · Persona; onfido-pricing-2026.pdf  |
| [Choose sources] [Review permission]                           |
Command-box handoff · K; focus question
| Your question and 2 selected sources are ready. Nothing sent.  |
| [Edit question] [Choose sources] [Review permission]            |
Source Tray · K; checkboxes, not holdings cards
| Select captured sources for this Run.                         |
| [x] Pricing · Persona       [x] onfido-pricing-2026.pdf         |
| [x] Halden KYC requirements v2.pdf [x] Document verification · Onfido |
| [Use these 4 sources] [Inspect what will be sent]               |
Payload guard / permitted · K
| 4 selected items may be sent to Claude.                        |
| [Read exact payload] [Review permission]                       |
Payload guard / denied egress · K; no Start control
| Halden KYC requirements v2.pdf cannot be sent to Claude.        |
| Policy: client documents stay on this Mac. [Remove this source]|
Later shared-domain reference · K; exact version, explicit checkbox
| [ ] Document-check policy v3 - Halden Compliance               |
| Published 20 Oct. Only this version is added. [Add selection]  |
Run Grant · page; initial focus heading, never Start
| Send 4 selected items and Project name/objective to Claude?    |
| Read: selected items. Changes: proposals only.                |
| Execute: Claude / Sonnet 4.5. Credentials: none.                |
| Limit: €0.50; 10 minutes; ends by 15:35. Browser: none.         |
| External writes: none. [Inspect payload] [Cancel] [Start Run]   |
Grant denied · K; no execution
| Permission denied. No Run started. Draft kept. [Edit proposal] |
Queued · R + K | Queued. Permission recorded; execution has not started. [Stop] |
Running · R + K | Reading source 3 of 4. Last confirmed 15:20. [Stop] |
Reconnecting · R + K | Reconnecting to r-412. Last confirmed: source 3 of 4. [Stop] |
Needs attention · R + K | Waiting for your decision. Nothing further sent. [Review need] |
Canceled · R + K | Stopped at your request. 3 source readings kept. [View receipt] |
Revoked · R + K | Permission withdrawn. Confirmed output kept. [Review new Run] |
Expired · R + K | Permission ended at 15:35. Output kept. [Review new Run] |
Failed / malformed output · R + K
| Output could not be validated. No changes saved.               |
| [Inspect failure] [Review new Run]                             |
Validation pending · R + K | Checking the returned result. No changes saved. [View progress] |
Cited result and local review · R + K; citations open returnable source
| Result ready. 3 findings; 1 proposed change.                   |
| Persona: $1.50 above 500/month. [Pricing · Persona, 24 Oct]     |
| Not supported by selected sources: projected annual savings.   |
| [Review proposed change] [View receipt]                        |
Local write confirmation · dialog; Cancel first
| Save this finding to Halden onboarding redesign?              |
| Source: Pricing · Persona, captured 24 Oct.                    |
| Changes revision 42 to 43. [Cancel] [Save finding]              |
Coding Run diff / hardest · page; K, one unified diff
| Code Environment: Halden app. Attachment available.            |
| Run r-418; Root: app; base a91c; branch: run/r-418.             |
| Review path: merge into main. Tests: 12 passed.                |
| src/auth.ts  - acceptPassword()  + requirePasskey()             |
| [Inspect evidence] [Validate] [Review merge] [Discard changes]  |
Knowledge Change Set · R + K; one item at a time, no Accept all
| Proposed: mark Onfido's annual minimum as out of date.         |
| Source: Onfido pricing, captured 27 Oct. Accepted text stays.   |
| [Accept proposal] [Edit proposal] [Reject] [Decide later]       |
Browser action request · R + K; leaves this page for 50/51
| This Run asks to read 2 pages using Studio sign-ins.           |
| Browser access needs its own permission. [Review request]     |
Browser access denied / expired / revoked · R + K
| Browser access denied. Selected-source work is preserved.      |
| [View receipt] [Review new request]                            |
```
Composer scope sentence uses **2**, then **4** only after the additional checkboxes are selected; the Source Tray specimen is the resulting four-source selection, not silently added context. Shared-domain selection uses an existing Knowledge Link, adds its exact name/version to the sentence and recomputes the count. Removing or changing any selection invalidates an already prepared grant. Inspect payload includes Project context as well as source bytes.
The last specimen substitutes `expired at 15:35` or `withdrawn` for `denied`, with separate recorded outcomes; all three leave the human Profile inaccessible. An active browser grant replaces R's `No browser access` fact with its exact scope; frame alone shows Profile, originating space, execution target, duration and Revoke. No form filling in this round.
Coding review substitutes its own R: `Add passkey step-up flow · r-418`; `This Run sees: app at a91c + 0 other sources.`; `Qwen3-Coder on this Mac · 10-minute limit · ended 15:18`; `Read: app. Write: run/r-418 worktree. Execute: tests. Network, credentials and browser: none.` Review merge confirms branch/base/target; a remote merge requires separate external-write approval. Stale base removes Merge: `main changed. Review a new comparison.` Unavailable attachment: `Halden app is unavailable. Changes kept.` `[Repair attachment]` never retargets the Run. Discard and Knowledge acceptance preview the exact disposition; saving waits for a Runtime receipt.
Closing or Back leaves a durable Run running; Stop is always a separate immediate action. A terminal retry opens a new proposal, reselects the same bounded scope, freezes the current base and requires fresh permission. It never resumes r-412. Reading a citation returns to the same claim. Unsupported statements remain labelled; no unsupported finding is silently saved.

### 17e · Activity and recovery
**Page**, K throughout. The frame's quiet health fact is on demand, not a green light plus dashboard. On opening Activity, show the current Project and a chronological list, at most six readable rows in the viewport; scrolling is not a six-item data limit. No permanent filter bar. `[Find in activity]` appears only inside Activity.
```text
Healthy / quiet
| Project ready. Last saved at 15:18. [View last receipt]         |
Degraded
| You can browse and read this Project. Saving is unavailable.   |
| [Repair saving]                                               |
Runtime unavailable
| Project service is unavailable. Browser tabs still work.      |
| Last confirmed save: 15:18. [Reconnect Project service]         |
Incompatible
| Project service needs an update before this Project can open. |
| Browser tabs still work. [Update Project service]              |
Recovering
| Checking saved work after restart. Last confirmed: 15:18.      |
| Reading is available; saving waits. [View confirmed receipt]   |
Execution unavailable / enabled feature only
| Project reading works. Runs cannot start. [Repair execution]   |
Browser permission denied
| Browser blocked this capture. Nothing saved. [Review access]  |
Receipt / completed restore
| 15:18 - You restored 6 tabs. Confirmed by Browser Core.         |
| Halden onboarding - Studio Profile. Receipt br-81. [Inspect]   |
Activity / pending capture
| 15:20 - You requested capture of Pricing · Persona. Pending.   |
| Halden onboarding redesign. Request rq-82. [Inspect]           |
Policy allowed | Capture allowed for this Project. Nothing saved yet. [Continue] |
Policy asks | Saving this captured page needs your permission. [Review] |
Policy denied | Project policy blocks this capture. Nothing saved. [See reason] |
Policy rejected | Capture rejected: source changed. Nothing saved. [Review again] |
Policy revoked | Permission withdrawn. Capture stopped. Nothing saved. [Inspect] |
Policy expired | Capture permission expired at 15:19. Nothing saved. [Review] |
Run attention / enabled | r-412 needs review. Confirmed at 15:20. [Review result] |
Run recovery / live only, when enabled
| r-415 lost contact. Last confirmed at 15:02. [Reconnect Run]    |
Vault recovery
| notes/vendor.md changed twice since revision 42.               |
| Your accepted version is kept. [Review file conflict]          |
Browser access revoked / separate audit
| Browser access withdrawn at 15:20. [Open browser access log]   |
Future observation / healthy, separately gated and absent today
| Herdr reports: waiting. Verified 15:18; confidence: high.       |
| Reason: input requested. [Inspect] [Open in Herdr] [Detach]    |
Future observation / failed closed, separately gated
| Herdr status unverified since 15:18. Reason: connection lost.  |
| [Inspect] [Repair attachment] [Detach]                         |
```
Receipt detail replaces the list with `Actor / Project / Operation / Outcome / Time / Receipt`, plus each validator when both acted; the same layout covers capture, restore, grants, local writes, Knowledge accept/reject, publication/pin/withdrawal, destination plan/delivery/drift/redaction/omission and Vault open/edit/reconciliation. Browser Core supplies any local space/Profile label; it never becomes a portable Project receipt field. Clicking a receipt never repeats its operation. Pending stays pending until confirmed; timestamps never stand in for confirmation.
Run cancel/reconnect/review routes to the exact 17d state; canceled/failed/expired Run retry says `[Review new Run]`. Non-Run failure offers `[Retry this capture]` only for the identical bounded request and names any renewed approval first. Folder moved, editor missing and invalid/protected edits route to their exact 26 state with Project/base revision. No raw paths, browser history or other Projects.
Future-observation failed reasons each occupy the same reason line: `source missing`, `data malformed`, `identity unverified`, `version unsupported`, `verification too old`, `identifier reused`. No remote output or session control. Detach affects only local observation. Gate absent means both specimens and their entries are absent; not a Coming soon panel.
Difficult: many simultaneous failures remain a stable dated list, never flashing/sorting under focus; the failed operation's entry carries its own recovery sentence. One critical announcement, then no toast stream. Browser-access log goes to 52, never a mixed Project/Profile audit.

### 25 · Take Project work elsewhere
**Page**, K throughout; final external-write confirmation is **dialog**, Cancel first. Start with operation, then scope, then account/target if required. No account logos as the first decision. Local Vault is never a fifth operation here.
```text
Quiet / no destinations; choose operation
| Take work from Halden onboarding redesign elsewhere.           |
| [Export once] [Mirror] [Import selected changes]               |
| [Connect sync peer]                                           |
Choose scope
| Mirror what?                                                  |
| ( ) Full portable Project  ( ) Project Knowledge               |
| ( ) Selected records       ( ) Report or Artifact              |
| Linked Team libraries are not included. [Continue]             |
Command handoff
| Mirror 2 selected findings to Notion. Nothing connected yet.   |
| [Review selection] [Choose target]                             |
Portable export
| Export once. Full portable Project, revision 42.               |
| Package: ( ) Thin  (o) Standard  ( ) Archive                    |
| Save as: (o) .duntonproject  ( ) Folder  [Choose location]      |
| [Inspect contents and exclusions] [Review export]             |
Connection needed
| Notion connection expired. No data sent.                       |
| [Reconnect Tessellate Studio in Notion] [Back to scope]        |
Capability and mapping
| Notion: creates and updates pages; no two-way sync.             |
| Mapping: notion.knowledge-v1. [Inspect supported data]          |
| 18 exact; 2 transformed; 1 link; 1 withheld; 1 omitted.         |
Preview / frozen revision
| Mirror revision 42 to Notion / Halden research, once.          |
| Create 18; update 2; unchanged 1; archive 0; delete 0.          |
| 18 exact; 2 transformed; 1 link; 1 withheld; 1 omitted.         |
| [Inspect 23 items and reasons] [Change scope] [Review delivery] |
Approval · dialog; K with Cancel first
| Apply this 23-item plan to Notion / Halden research once?       |
| Create 18; update 2; keep 1; exclude 2. [Cancel] [Send changes] |
Active destination
| Notion / Halden research. Last confirmed: revision 42, 15:18.  |
| 23 records; notion.knowledge-v1; 2 local changes pending.       |
| Next: after review. [View last receipt] [Preview update] [Pause]|
Approved scheduled delivery
| Next: 16:00. Only changes to these 23 records; ends 31 Oct.    |
| Notion / Halden research; notion.knowledge-v1. [Inspect] [Pause]|
Paused
| Delivery paused. Your Project is unchanged.                   |
| [Review before resuming] [Retire destination]                  |
Drift / remote-only edit
| Notion changed 2 items. Your Project is unchanged.             |
| [Review import] [Preview update from this Project]             |
Conflict / both changed
| Both copies changed 2 items since revision 42. Delivery paused.|
| [Compare changes] [Keep paused]                               |
Moved target
| Notion / Halden research moved. Delivery paused. [Locate target]|
Deleted target
| Notion / Halden research was deleted. Your Project is safe.    |
| [Review recreation] [Retire destination]                       |
Revoked target access
| Notion no longer allows access. Delivery paused. [Reconnect]   |
Import / Pull review
| Import 2 Notion edits as proposals. Accepted records stay.     |
| [Compare selected edits] [Create 2 proposals]                  |
Proven sync peer
| Connect Lisbon laptop as a sync peer? [Inspect compatibility]  |
| Revisions, conflicts and deletions supported. [Review scope]   |
Receipt / partial failure
| 19 delivered; 1 failed; 1 unchanged; 2 excluded. Project safe.  |
| [Inspect each item] [Retry the 1 failed item]                  |
```
Thin/Standard/Archive each immediately update a literal inclusion/exclusion list. Manifest inspection includes relative paths, roots, hashes and redactions. Export never requires a cloud account; unsupported peer proof says `This target cannot sync both ways.` and offers export, not a misleading sync switch.
Capability inspection spells out read/create/update/archive, attachments, relationships, conflict detection and change feed individually, including unsupported fallbacks and mapping version. `Withheld: redacted by Project policy` is a whole-record redaction here; `Omitted: unsupported record type` explains the other exclusion. These two send no bytes. A changed mapping, recipient, source revision or broader scope invalidates approval. Remote archive/delete has its own explicit review; no remote event deletes canonical work.
Receipt items show external ID/link, remote revision, disposition/reason, duplicate-prevention result, actor, approval and timestamp. Retry repeats only the verified failed operation; changed data/target returns to preview. Inspecting an item replaces the list and Back restores it. Connection, destination association and time-bounded transfer permission remain separately reviewable even when no model is involved.
Difficult: 400 records are a searchable list with grouped totals, never 400 counters. Redacted/omitted records are linked by visible counts and reasons before sending. Imported edits remain proposals. Remote comparison labels `Project / Last delivered / Notion`; it never uses Vault's local-edit language.

### 26 · Files in the canonical Project folder
**Page**, K throughout; root/file selection never adds Run context. One named location at a time, no machine-wide tree. Listing yields to preview/search/review in the same column; Back preserves folder and selected row. A relative path is always next to the location name.
```text
Unavailable capability
| Project files are unavailable on this device. Project kept.   |
| [Inspect Project] [Export portable Project]                    |
Read-only location
| Reference files are read-only. [Browse files] [Show folder]    |
No managed root
| No folder is watched for this Project.                         |
| [Browse Project files] [Watch a folder in this Project]        |
Browse files / quiet
| Project folder - revision 42. [Choose location] [Find in folder]|
| notes/   sources/   artifacts/   [Open project folder]         |
Literal search
| Find in Project folder: [liveness]  (o) Text  ( ) File pattern  |
| notes/vendor.md - 2 matches. [Open result]                      |
Relative-path glob search
| Find in Project folder: [notes/*.md] ( ) Text (o) File pattern |
| notes/vendor.md  notes/interviews.md                           |
Bounded text preview
| Project folder / notes/vendor.md - UTF-8, 2 KB                 |
| Halden compliance wants a liveness check on every new device.  |
| [Compare revisions] [Open in editor]                          |
Bounded image preview
| Project folder / sources/flow.png - PNG, 340 KB                |
| <bounded image with alt: Document-check flow> [Open in editor] |
Simple compare
| Project folder / notes/vendor.md - revision 41 to 42           |
| - Check new devices.    + Check every new device.              |
Unsupported preview
| Project folder / sources/requirements.pdf - PDF, 2.4 MB       |
| PDF preview is not supported. [Show file] [Open in editor]     |
Watching / clean
| Project folder: watching notes/. No changes to review.        |
| [Open in editor] [Pause watching] [New note]                   |
Known file-owned revision applied
| notes/vendor.md updated from a local file. Revision 42 to 43. |
| Only the note body changed. [View file receipt]                |
New file discovered
| notes/interviews.md is outside Project Knowledge.             |
| [Preview file] [Adopt as note] [Leave external]                |
Semantic/protected change
| Local edit proposes changing an accepted decision.            |
| notes/vendor.md; base 42. Accepted version stays.             |
| [Compare proposal] [Review change] [Reject] [Decide later]      |
Three-way conflict / hardest
| notes/vendor.md changed in Dunton and your editor. Base 42.    |
| Base: Check new devices.                                     |
| Dunton: Check every new device.                               |
| External file: Check only new overseas devices.               |
| [Prepare merged version] [Review restoration] [Decide later]   |
Moved file
| notes/vendor.md may now be notes/vendors.md. Nothing relinked. |
| [Compare identity] [Review relink] [Leave external]             |
Project folder moved
| Project folder moved. Revision 42 kept. [Locate Project folder]|
Missing file / deletion is not assumed
| notes/vendor.md is missing on disk. Accepted version kept.    |
| [Locate file] [Review restoration] [More recovery options]     |
Duplicate identity
| notes/vendor-copy.md duplicates a known note. Neither changed.|
| [Compare files] [Adopt as a new note] [Leave external]          |
Invalid / outside containment
| notes/vendor.md points outside the selected folder. Not read. |
| [Repair file link] [Leave external]                           |
Unsupported reconciliation
| notes/vendor.md has an unsupported encoding. Not applied.     |
| [Open in editor] [Leave external]                             |
Editor unavailable
| The selected editor is unavailable. Your files are unchanged. |
| [Choose installed editor] [Show project folder]                |
Reviewed receipt
| Decision change accepted by you at 15:20. Revision 42 to 43.   |
| Change cs-24; receipt rc-91. [Inspect receipt]                  |
Paused receipt
| Watching notes/ paused on this device. Pending changes kept.  |
| [Reopen watched folder] [Review pending changes]               |
```
Unsupported preview covers PDF, notebook, office, archive, binary, encoding and over-limit text separately by substituting the true type/size/reason; never parses or embeds them. Preview size caps are supplied by Runtime, not invented by the browser. Root choices label `Project folder`, `Halden app - Code Environment`, or `Reference files - read-only`; Code Roots get no native edit affordance without their dedicated contract.
Attach/watch approval names the selected relative root, read/watch scope and declared ownership; no whole-disk permission. New note asks its name in the chosen managed root. Adopting a file registers only a note/Resource. Protected content can be compared and rejected/deferred, but policy/permission changes route to their own flow; prose never grants authority.
Prepare merged version opens an editable **proposal**, then a comparison against the current accepted revision, then exact confirmation; changed base requires a fresh comparison. Restore/relink/archive/delete/detach/copy-as-new each preview their actual scope. More recovery options exposes separate `Detach mapping`, `Archive note`, `Delete note` actions, never a default delete. Direct file receipts include prior/current hash and attribution `External local file`; never invent an editor's human author.
Closing an editor or pausing watching commits nothing. Only explicit reopen/rescan checks the same bounded root. Distinguish the sentences `Updated from a local file`, `Decision change accepted`, and `Watching paused`; no universal Accept button. Long paths wrap, and one column stacks the three conflict versions even on wide screens.

## 3. Moments of need and Reach
Only `ai.acts` names an owner in this cluster (`17d-run-review`). No owned rows for 13, 17e, 25 or 26. Source selection, permission duration, delivery scope and watch attachment are operation decisions, not new saved settings. Do not invent remembered permission.
- Primary moment: before Start, “nothing runs on its own.” R's `[Run options]` opens one **overlay**: `Runs, schedules and outside agents: On · Same as Studio`; `[Turn off Runs for this Project]`; `[Turn off Runs for Studio]`. A second line says `Project only` or `All Projects using Studio`, attached to its respective action. Labels include the required “turn off Runs” need phrase; helper text makes the master's broader effect explicit.
- Pointer: Run options → named Off action (one navigation step to the editable control, two clicks to apply). Keyboard: heading focus → Tab past Back to Run options → Enter → Down to named scope → Enter. Put this entry before the source list, at most two Tab stops after the heading; no traversal of 40 sources. Menu starts with neither scope committed.
- Secondary moment: during work, the identical entry and path remain beside `[Stop]`. Stop affects this Run only. Project Off sets `ai.acts=false` at Project scope; Profile Off sets it at Studio scope. Read back effective value/source in Settings, announce once, and leave no feature teaser in place. Turning off stops affected work before its next request; receipt is Runtime-confirmed.
- Return/undo: no in-place action may turn it back on. Settings › Shape › Acts shows `Off · Set for this Project` or `Off · Set for Studio`, with the original scope and inheritance available there. A direct Settings gesture may restore the former setting; it restarts no stopped Run and grants no permission. Do **not** award the immediate Undo points for this path.
- Turn-on moment is Settings only: ⌘, → search `turn on acts` → the scoped Acts switch; pointer Browser menu → Settings → Shape → Acts. Nothing on 17d advertises turning it on. Project cannot override a Profile Off. The Settings page explains “Starts or continues work on its own”; the contextual menu uses plain task language.
- Backstops must resolve all three needs: `nothing runs on its own`, `turn off Runs`, `turn on acts`. Palette search may navigate to the exact scoped Settings row, never execute On; no suggested turn-on command while typing unrelated text. Current core has `palette: null` and Control-based fallback despite the Mac fixture: these are integrator dependencies, not claimed working paths.
- `ai.feature.runs`, `ai.feature.scheduled`, `ai.feature.outside` have no owner here and remain Settings-only. `ai.project` belongs to 03/17, not 17d. Global frame/text-size choices stay reachable through shell View/menu/palette; do not duplicate them in every operation.
- Forecast only: Off moment 30 Steps + 20 InPlace + 15 Words + 15 Cold + 0 Undo + 10 Backstop = 90 **if** fresh-person Cold and both backstops pass; currently Cold is unknown and palette support missing. Turn-on uses the special Settings-only target 55. No Reach score is measured or proven.

## 4. Four frames and small windows
| Frame | Treatment |
| --- | --- |
| Sidebar only | Shell keeps navigation and identity. Operation occupies remaining page; no second rail. |
| Vertical tabs | Same reading column; 40 tabs scroll in shell, never enter task Tab order. |
| Tab strip | Same content below strip; identities remain shell-owned, never repeated per tab. |
| One row | No extra persistent band. Explicit identity/health details unfold through shell controls. |
At 960 × 700, budget for a 240 px sidebar leaves about 672 px of task width after insets. At larger browser text or 1024 × 640, stack action buttons and wrap text; nothing shrinks below the font floors. No fixed-height card or sticky footer can cover evidence. Page scroll is the only task scroll; no horizontal scrolling except a deliberately opened raw diff with a labelled wrap toggle. Dialog width ≤440 px and viewport-bounded scrolling; focus stays visible. Identity and access facts reserve frame space even if actions must wrap. A frame change preserves draft, active item and return focus; it grants nothing.

## 5. Heft estimates, not measurements
Surface estimates at 960 × 700, comfortable text; all fields include shared heading and actions. No content discount for newly proposed fixture text. Zero small text, nested containers or decorative signals; one zone hue. Whole-window estimates are independent forecasts, never the sum of surface scores.
| View | Rest / budget | Busiest / budget | Window forecast | Biggest cost |
| --- | --- | --- | --- | --- |
| 13 | 0 added UI; frame ≤12 target | 19 page / ≤25 green | 30 / ≤32 | Full names in first-use or ambiguity choice |
| 17d | 0 off; 18 scoped composer / ≤25 | 35 coding review / ≤40 amber | 43 / ≤45 amber | Scope, code provenance and validation text |
| 17e | 6 quiet page / ≤25 | 24 receipt + recovery / ≤25 | 32 / ≤32 | Actor, scope and confirmed outcome |
| 25 | 9 operation choice / ≤25 | 30 full delivery preview / ≤40 amber | 39 / ≤45 amber | Fidelity/disposition counts plus target |
| 26 | 12 file listing / ≤25 | 29 three-way conflict / ≤40 amber | 38 / ≤45 amber | Three readable versions and safe actions |
17d busy calculation example: ink .40 → 11.4; grouped controls 15 → 7.9; weighted words 140 → 13.6; largest choice set 4 → 2.0; other parts 0 = **34.9**. If actual text exceeds that envelope, the estimate must rise. Grant page target ≤25; compact confirmations target ≤18 against dialog green ≤22; Run-options overlay target ≤20. Amber is justified by facts required for informed review, not by feature discovery. First cuts are duplicate explanatory copy and simultaneous comparison controls, never source/target/grant facts.
Before acceptance: measure all states in four frames, both sizes, Cream/Ink, both densities; default Minimal/AI-off and heaviest Standard/Answers+Acts. Check assembled quiet window against each measured replica +5, not a guessed Chrome baseline. Two blind felt reviews and Cold-find trials remain pending; any red/felt refusal defeats these forecasts.

## 6. Refusal risks and first cuts
- Chrome newcomer: “Did opening this Project change my sign-in?” First action must be the fully named space/Profile; their answer must predict a separate target Window. Cut vague Resume labels before shortening identity.
- Arc power user: ⌘K should find the same bounded action and return to the same review. Any command that executes an unreviewed delivery fails. Cut shortcut footers, not the handoff boundary.
- Older laptop user: long target names and three versions can overwhelm. Test at 1024 × 640 with large text and 960 × 700; if their first click guesses, show one changed passage at a time with adjacent Base/Dunton/External labels. Keep the consequence sentence and all final approval facts.
- Keyboard/screen-reader user: roving lists, collapsed details and confirmation returns can lose position. Require full accessible names, labelled regions, visible focus and stable return targets; no hover-only controls. Cut inline secondary actions before adding Tab stops.
- Health may still become a dashboard if every outcome stays open. Opening one item replaces the list; Back returns to dated plain sentences, never panels. Quiet Home receives none of them. That is this cluster's explicit answer to synthesis §3.
- Evidence versus brevity: a 17d header plus code facts may exceed 35. First cut repeated objective after execution starts, then repeated status prose; never hide current read/send/expiry scope, code base/target or active access. Future observation gets no current-product entry.
- 25/26 confusion: ask a fresh person what changed and where. “Notion is my Project now,” “this is an export copy,” or “opening this file gives the model access” is refusal. Keep the explicit operation/location nouns; cut decorative destinations and file thumbnails first.
- Core dependencies before coding: complete typed fixtures for receipts, destination plans, roots, coding review, secondary Halden space and future observation; exact payload/model/budget/source snapshots; frame access/health hooks and region focus. Existing DN lease includes form filling, which conflicts with Stage-1 browser-Run charter: request a read-only fixture, never quietly ship the wider grant. Source Tray's four-item selection and supplemental IDs/revisions above need approved DN records.
- API freeze may change method names, not these scope/focus rules. All prototype paths and measurements remain unverified until implemented. Only this notes file was authorized for writing; TRACKER and core requests are intentionally left to the coordinating author.
