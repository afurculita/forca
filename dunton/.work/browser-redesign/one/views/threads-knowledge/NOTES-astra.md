# Astra · g · Threads & Knowledge · design notes
2026-10-28. Views 06, 16, 18, 19. Design only; API not assumed frozen. No other author's work consulted. Only this file is writable for this assignment; TRACKER and core requests remain untouched.

## Mechanism — open the record
Every item is a plain named row; **Details** opens one readable record, replacing the list within its surface. The record answers “where from, what is kept, what happens next” in ordinary text. A consequential action ends with an exact effect sentence and a named button; after the Runtime confirms it, that sentence becomes the receipt in the same position. **Back** restores the list, query, selection and focus. This beats a permanent inspector and a necklace of provenance/scope/binding chips: people choose from a readable list, then inspect one complete record without juggling simultaneous panels. Required attribution stays on each row; full lineage lives in the record. This mechanism carries through Thread recovery, Knowledge review, shared publication and provider import.

## Shared reading and interaction rules
- Wireframes below are literal on-screen copy; `[label]` is a control, `[ ]`/`[x]` a checkbox, `( )`/`(*)` a radio. `>` marks a row link, not a decorative chevron badge. Lines of text are not bordered cards. State headings and slot/key annotations are specification, not UI.
- Every Library/import page has `Halden onboarding redesign` above its heading. Knowledge also shows the objective once: `Open an account in under ten minutes.` Frame alone supplies `Halden onboarding · Studio Profile`; rows never repeat it. Provider and collaboration owner are separately named where relevant.
- `K` below means native Tab/Shift+Tab through visible controls, Enter on links/buttons, Space on checks, arrow keys within native menus/radios, Escape closes the transient surface and restores its invoker. In a full page, explicit Back returns with focus; Escape does not destroy a draft. No single-letter shortcuts, global text interception, or Enter-to-approve from prose.
- Reading order is heading → facts → evidence → exact effect → action. Initial focus is heading for records, search for a searched list, first input for a requested form; never the committing button. A secondary `Cancel`/`Back` is always reachable. Failed writes retain the draft; success is announced only after a receipt. In-progress buttons say `Saving…` and cannot double-submit.
- Lists are semantic lists, not grids. A row title opens its content; its visible `Details` link opens the record. Selection controls appear only after `Select`, with an announced selected count. No hover-only actions. Maximum five initial results, three with long attribution; `Show more` adds results without selection or focus jumping. Search covers the entire collection, not only the visible rows.
- Body/labels 15 px, metadata 13 px; compact floor 14/12 px. Targets 36 px, compact 32 px; visible 2 px focus, AA contrast in Cream/Ink/Paper and greyscale. IBM Plex Sans/Mono; Bricolage headings. One product accent, no status colours needed. Source quotations are italic, claims roman; source links are underlined. No nested containers, pills, gradients, pulses or striped cards.
- Full Library/import/review uses `page`, explicitly opened/focused as a native view; an existing web document, scroll and draft are retained unchanged. An invoked source/Thread record uses one `panel`, with `Open in Knowledge` when more room is wanted. A panel never pushes a narrow web page into a tiny column. It overlays the trailing edge, is nonmodal, and has Close. No panel inside a panel; a record replaces its contents.
- Panels are at most 360 × 420 px for the first reading; long records scroll vertically, with visible continuation and normal keyboard access. Full tasks use a 640 px reading column, shrinking to available width. No automatic tab creation on selection, capture, import or incoming result.

## 06 — Threads
**Rail / quiet** · `panel` summoned from the Project button; Standard may use the shell's Project rail. K: search, row Enter opens/focuses its tab; Details opens record. Closed Threads consume no native tabs. Rail links are unboxed text, never the Run composer's context chips.

    Halden onboarding redesign                         [Close]
    Threads                     [Find a Thread              ]
    > KYC vendor comparison          Claude          [Details]
    > Consent screen copy            ChatGPT         [Details]
**Command-originated** · `page`, one ordinary native Thread tab after approved Ask; command lookup itself remains local. K: focus document heading, Tab to composer; first response moves with its Thread, not into another transcript.

    KYC vendor comparison · Claude                   [Details]
    Halden onboarding redesign
    Your question: Which vendor supports monthly plans?
    Sources selected: Persona pricing, Onfido pricing
**Open / active** · `page` is the provider document or supported continuation. K: ordinary browser tab keys; composer Enter behavior belongs to its actual host. Example below is the provider's own page; Details is Dunton's sole added entry, with Project/provider visible in its heading.

    KYC vendor comparison · Claude                   [Details]
    Halden onboarding redesign
    You: Which vendor supports monthly plans?
    Claude: Onfido lists monthly plans. Check the current quote.
    [Message Claude…                                    ] [Send]
Typing directly in Claude sends no Dunton context. A supported Dunton composer instead shows `Selected sources: 2 · Review sources` and its actual send/consent controls; it uses the existing Thread/Run review contract, never inferred transcript access. Unsupported continuation uses the separate reference-only state below.
**Already open** · `panel` row; K: Enter focuses the existing tab/window in this same space, immediately. No confirm screen.

    > KYC vendor comparison                         [Details]
    Claude · Open in another Halden onboarding window
**Streaming / attention** · `page`, replace one status sentence; K: document keeps focus, status announced once, no message content announced. Stop exists only where the adapter supports it.

    KYC vendor comparison · Claude                   [Details]
    Claude is replying.                              [Stop]
Attention replaces that sentence with `Claude needs a response. [Open Claude]`; no invented progress, unread counter or duplicate shell signal.
**Reference-only** · `panel` record; K: heading → source link → Open Claude; Close returns to the invoker. No composer.

    KYC vendor comparison
    Saved link · Claude · Added 21 Oct by you
    Dunton cannot continue this conversation here.
    [Open Claude]                          [Close]
**Provider unavailable / sign-in needed** · same `panel`; K: Retry explicitly retries supported access; external sign-in is ordinary navigation, no account probing. These are distinct evidence-backed messages, not a diagnosis from a failed page load.

    KYC vendor comparison · Last checked 28 Oct, 15:02
    Claude could not be reached.             [Retry] [Open Claude]
When explicitly reported by the adapter, the second line is `Claude asks you to sign in. [Open Claude] [Check again]`; an unknown error says `Dunton could not check this link. [Retry]`.
**Externally missing** · `panel`; K: archive is a separate Details action followed by `Archive this Thread?` / `Hide it from active Threads. Its record remains.` / `[Cancel] [Archive Thread]` in a `dialog`; focus Cancel.

    KYC vendor comparison · Claude
    Claude reports this conversation was deleted.
    Your saved link and imported material are still here.
    [View saved material] [Change link] [Archive Thread] [Close]
**Restored** · `page`; K: native focus enters the restored document. A locally retained draft stays unsent in its original space; reopening never submits it or promises the provider session returned.

    KYC vendor comparison · Claude                   [Details]
    Reopened from your saved link.
    Your unsent draft is still here.                 [Review draft]
**Difficult: 40 stored Threads, 14 mixed tabs, long names, split** · `panel` list; shell alone owns tab overflow. K: local search, ordinary tab activation; same-space tab menu offers Pin/Move/Split/Close, no drag-only operation.

    Threads · 40                 [Find: vendor             ]
    > KYC vendor comparison — document checks for applicants
      without a passport · Claude · Open            [Details]
    3 matching Threads                              [Show more]
At 960, wrap the full title; three results before scrolling. A split stays in one space, uses shell `⌃⌥←/→`, and never scales text down. `Open in another space…` names `General · Personal Profile`, then says `Opens a new tab there. Your draft stays here.` Existing live tabs are never moved across spaces. Closing uses ⌘W, reopening ⌘⇧T; the saved Thread remains.
**Active authority** · `page` supported composer; K: Revoke is reachable before Send. Shell owns the sole browser-access indicator and ⌥⌘. revoke; this line is separately required provider-send consent, not a duplicate browser-access indicator.

    Claude may receive these 2 sources until 16:00. [Review] [Revoke]
    [Message                                               ] [Send]

## 16 — Project Knowledge
**No Project** · `page`; K: focus heading, one action. Never select a Project from the current tab/account.

    Project Knowledge
    Choose a Project to see its kept sources and notes.
    [Open Project Home]
**Empty / quiet** · `page`; K: Save note opens a labelled editor; Keep current page exists only for an eligible explicitly selected current source.

    Knowledge
    Keep useful sources, notes, decisions and findings here.
    [Keep current page] [Save note]
**Browse / search** · `page`; K: search locally, Tab reaches filter and results; result count announced on settled query. All/Sources/Remembered/Outputs/Review live in the single Show menu; no permanent filter-bar taxonomy.

    Knowledge          [Search kept work…] [Show: All v] [Select]
    > Use passkeys for step-up authentication         [Details]
      Decision · Accepted 12 Oct · Source: Auth options
    > Halden KYC requirements v2.pdf                  [Details]
      Source · Kept by you 20 Oct · Checked 28 Oct
Full records show exact sources, actor, confidence when supplied, revision, expiry and supersession. The Project header establishes scope once; type/status/source/freshness are never hidden merely to lower Heft.
**Command handoff / change draft** · `page`; K: same search/record order; Back returns to the command with query intact. `Find “monthly”` becomes the literal search field value `monthly`, scope `This Project`, no model call.

    Change a remembered statement
    Source: Onfido pricing, kept 28 Oct        [Open source]
    In Halden onboarding redesign · Statement m-18 · Revision 3
    Replace “Annual plans only” with “Monthly plans available”.
    Creates a proposal for review.            [Cancel] [Save proposal]
**Keep source / selection** · `panel`, invoked beside the source; K: focus heading, source/selection read before named action. Nothing captured until the button is activated and policy allows it.

    Keep in Halden onboarding redesign
    Onfido pricing · onfido.com/pricing
    Keep: Selected passage · “Monthly plans are available.”
    Saves this passage and its source link.   [Cancel] [Keep passage]
Whole-source mode instead reads `Keep: This page` / `Saves a captured copy of this page and its source link.` / `[Keep page]`; unsupported capture offers `[Keep link]` with `Saves only the link.` No silently broader capture.
**Save note / finding** · `panel`; K: multiline field keeps Enter for newline; Tab reaches Save. A finding from generated text uses the proposal path below, not note acceptance.

    Save note in Halden onboarding redesign
    Note [Ask compliance whether applicants need a passport.]
    Saves your note.                           [Cancel] [Save note]
Finding mode reads `Propose finding` / `Applicants may use a national ID card.` / `Source: KYC requirements, page 4 · Suggested by Run r-412` / `Adds a finding to Review. [Cancel] [Save proposal]`.
**Receipt / capture failure** · same `panel`; K: receipt link opens exact record, Undo restores the prior local state. Failure keeps the chosen passage/draft and has Retry.

    Saved in Halden onboarding redesign
    Onfido pricing · Passage kept at 15:20
    [Open in Knowledge] [Receipt] [Undo] [Close]
Failure replaces the result with `Could not save this passage. Nothing was added. [Retry] [Cancel]`; index/duplicate work starts after the receipt, not before confirmation.
**Knowledge Inbox / difficult review** · `page` record; K: heading → source → effect → Accept, with Reject/Later/Edit under labelled Review actions; no bulk default acceptance. Back restores `Show: Review` and the exact pending row.

    Review · 1 of 12
    Monthly plans are available.
    From Onfido pricing, 28 Oct [Open source] · Run r-412
    Confidence reported by Run: medium · Source needs checking
    Accepting replaces “Annual plans only” in remembered work.
    [Accept replacement] [Review actions v] [Back]
The same record handles `Add task: Check the vendor's EU hosting`, `Link two sources as related`, `Save this summary`, `Mark source as stale`, and `Record conflicting evidence`: each heading and effect names the actual operation. Review actions are `Edit proposal`, `Reject proposal`, `Review later`, `Propose a replacement`; Edit reopens a draft, never writes immediately.
**Accepted** · `page` record; K: Open source and History preserve evidence.

    Monthly plans are available. · Accepted by you 28 Oct
    Source: Onfido pricing · Checked 28 Oct [Open source]
    [History] [Propose a replacement] [Back]
**Superseded** · `page`; K: replacement is a link, no mutation on opening.

    Annual plans only. · Replaced 28 Oct
    Replacement: Monthly plans are available. [Open replacement]
    [History] [Back]
**Expired** · `page`; K: evidence before new proposal.

    Quoted price: €2 per check. · Expired 28 Oct
    Reason: This quote was valid for 30 days. [Open quote]
    [Propose a replacement] [Back]
**Rejected** · `page`; K: History shows the rejected proposal without reviving it.

    All applicants need a passport. · Rejected by you 28 Oct
    Reason: National ID cards are also accepted. [Open source]
    [History] [Back]
**Duplicate / related** · `page` record; K: inspect both records before choosing; no automatic merge.

    This page may already be kept.
    Onfido pricing · Kept 21 Oct [Open earlier copy]
    Onfido pricing · Kept 28 Oct [Open new copy]
    [Keep both] [Link as related] [Back]
Related state changes the heading to `These sources may be related.`; link review says `Adds a relationship. Both sources stay unchanged.` and requires `[Add relationship]`.
**Stale / conflicting** · `page` record; K: each citation is reachable; review does not pick a winner.

    Sources disagree about monthly plans.
    “Annual plans only” · Quote, 21 Oct [Open quote]
    “Monthly plans available” · Pricing, 28 Oct [Open page]
    [Propose a replacement] [Leave unresolved] [Back]
Leave unresolved makes no semantic write; both existing records remain. Stale state reads `This source may have changed.` / `Last captured 21 Oct. Last checked 28 Oct.` / `[Compare saved and current] [Keep saved copy] [Back]`; checking/capturing a new page remains explicit.
**Agent / automation result** · `page`; K: Review opens one proposal, Pause affects only this named automation; no policy enablement hidden in reviewing a result.

    Vendor pricing check · Finished 15:02 [Receipt]
    3 proposed changes · Nothing accepted yet
    [Review changes] [Pause Vendor pricing check] [Back]
The automation record exposes Project, trigger, engine, selected sources, budget, egress and recovery before any policy change; failure says `Vendor pricing check stopped after 2 sources. [Receipt] [Review partial result] [Prepare retry]`. Retry opens a new bounded proposal.
**Use in a Run / Ask handoff** · `page`; K: checkboxes are explicit; action goes to 17d, never starts execution.

    2 selected for review · Halden onboarding redesign
    [x] Onfido pricing · Resource r-23 · Revision 2
    [x] Monthly plans are available · Memory m-18 · Revision 4
    Next: choose the model, what leaves this Mac, cost and expiry.
    [Review Run] [Cancel]
**Shared handoff** · `page` → 18 record; K: explicit Open, same query and Project retained. Exact owner/version precede selection.

    > Document checks · Team Compliance · Version 7 [Details]
    Source: Review guide · Internal · Checked 28 Oct · Available
**Export / mirror selection** · `page` → 25; K: review first, never send on selection.

    2 selected for export review
    Your vendor decision · Included
    Team Compliance guide v7 · Omitted: sharing is not permitted
    [Review destination and contents] [Cancel]
**Vault / external edit handoff** · `page` → 26; K: explicit open local folder, then review semantic changes, preserving selected Project.

    Project folder · Halden onboarding redesign [Open folder]
    Vendor decision.md changed in another editor.
    The accepted decision has not changed. [Review file change]
**Indexing / unavailable** · `page`; K: confirmed records still open; Retry rebuilds only the search index, not records.

    Search is being rebuilt. Your 23 saved sources are here.
    > Halden KYC requirements v2.pdf                 [Details]
Failure substitutes `Search could not be rebuilt. [Retry search repair]`; if Runtime itself is unavailable say `Saved list from 15:02. Current records are unavailable. [Reconnect]`, remove write controls and never claim cached data is current.
**Already-kept page / B25** · `panel`, one shared record behind all cues; K: each cue is a labelled button, opening focuses the record heading; Escape returns to that exact cue.

    Onfido pricing · Kept 21 Oct [Open saved copy]
    Cited by 2 statements [Show statements]
    1 proposed change [Review] · Page changed since it was kept
    [Open in Knowledge] [Close]
Shell origin tick and tab-rail tick both have name `Kept in Halden onboarding redesign`; passage anchor says `View kept passage`. The one-time arrival text is `Kept here on 21 Oct. [Details]`, no persistent band. All resolve the same record ID; passage entry additionally focuses that passage. Cues require an existing explicit capture, never passive page-body access.

## 18 — Shared Knowledge
**Project-only / quiet** · `page`, same Library; K: scope menu is the entry, absent from ordinary browsing. No inferred employer or upsell.

    Knowledge · Scope [This Project v]
    No shared sources linked to this Project.
    [Link shared knowledge]
Link opens permitted-domain selection; none available says `No shared sources are available to your membership. [Request access] [Back]`. Request opens a reviewable request, never sends a message automatically.
**Available domains / mixed results** · `page`; K: scope is a native menu: `This Project`, `Team Compliance`, `Organization Halden Bank`, `All available`. Focus remains on results after filtering, announce scope/count.

    Knowledge · Scope [All available v] [Search kept work…]
    > Document checks · Team Compliance · Version 7 [Details]
      Source: Review guide · Internal · Checked 28 Oct · Available
    > Remote onboarding · Organization Halden Bank · Version 3 [Details]
      Source: Policy 41 · Internal · Checked 27 Oct · Available
**Shared result** · `page` record; K: source → publication receipt → Pin. Capture appears only if rights allow it; permission limits are text, not disabled buttons.

    Document checks · Team Compliance · Version 7
    Source: Review guide v4 [Open source] · Published 21 Oct [Receipt]
    Internal · Checked 28 Oct · Available through 31 Dec
    You may pin this version. Copies and onward sharing are not allowed.
    [Pin version 7] [Back]
When copying is allowed, `[Keep a copy in Project]` opens the normal Keep preview, with rights/retention attached; pinning is never relabelled copying.
**Command correction** · `page` record; K: edit local draft, return without shared mutation.

    Suggest a correction · Document checks v7 · Team Compliance
    Source: Review guide v4 [Open source]
    Correction [National ID cards are accepted.]
    Saves a draft in Halden onboarding redesign. [Save draft] [Cancel]
**Pinned / Run selection** · `page`; K: selection is separate from pin; Run action opens 17d with exact versions, executor/egress/budget/expiry review.

    Document checks · Team Compliance · Version 7 · Pinned here
    Pin keeps this reference; it does not give it to a model.
    [Select for a Run] [Remove pin] [Back]
After selection: `1 selected: Document checks · Team Compliance · Version 7` / `[Review Run] [Clear selection]`. No latest-version substitution at launch.
**Release candidate / difficult** · `page` record; K: one reading column, exact included/excluded lists expandable in place; changing scope invalidates the final review. Sending requires deliberate final button.

    Share learning with Team Compliance
    From Halden onboarding redesign · 2 included [Review 2 records]
    Vendor decision; Document-check findings · Sources: r-23, r-24
    Excluded: customer interviews · Redacted: vendor account number
    Audience: Team Compliance · Internal · Expires 31 Dec
    Creates a Team copy after curator approval. Originals stay here.
    [Review redactions] [Send for review] [Cancel]
**Curator review / returned** · `page`; K: reviewer sees exact immutable candidate revision and the same audience/redactions; only an authorized publisher gets Publish, no release-status shortcut.

    Publication review · Candidate 12 · Revision 2
    Included: Vendor decision; Document-check findings · Sources r-23, r-24
    Excluded: customer interviews · Redacted: vendor account number [Review]
    Team Compliance · Internal · Until 31 Dec
    Publishing makes these 2 records available to Team Compliance.
    [Publish to Team Compliance] [Return with comment] [Back]
Returned state: `Returned by Mara · Name the evidence for the new document check.` / `[Edit draft] [Receipt] [Back]`; edits require a new review.
**Published** · `page` record; K: receipt and version are inspectable; no implicit publish-on-release.

    Published to Team Compliance · Version 8 [Receipt]
    Available to Team Compliance until 31 Dec.
    Your Project originals are unchanged. [Open version 8] [Back]
**Superseded / update** · `page`; K: Compare before changing the pin; update is explicit.

    Document checks · Team Compliance · Pinned version 7
    Version 8 is available. Your pin still uses version 7.
    [Compare versions] [Review pin update] [Back]
**Withdrawn** · `page`; K: no inaccessible content in DOM or accessible names; only policy-permitted reference metadata survives.

    Document checks · Version 7 was withdrawn on 28 Oct.
    This reference cannot be used for a new Run. [Withdrawal receipt]
    Earlier Run receipts remain. [Review affected references] [Back]
Separately captured Project work is evaluated under its own retained rights, never silently deleted or used to bypass withdrawal; the review names each allowed/blocked copy.
**Conflict** · `page` record; K: two citations, no default winner and no override of Project evidence.

    Document checks v7 conflicts with your saved findings.
    Team Compliance: Passport required. [Open shared source]
    Your Project: National ID accepted. [Open saved source]
    [Prepare correction] [Leave unresolved] [Back]
Leave unresolved preserves both references and changes no Project statement. **Access lost / service unavailable** · `page`; K: recheck revalidates entitlement, never renders stale restricted content while waiting.

    Shared source unavailable · Last access confirmed 28 Oct, 14:00
    Your access to Team Compliance has ended.
    [Review access] [Back]
Uncertain outage says `Dunton cannot confirm access right now. [Check again]`; no preview/snippet or cached contents. Changes announce the precise lost capability once, without stealing focus.

## 19 — Provider Project connection
**No Binding / quiet** · `page`; K: first field is URL; no automatic lookup from tabs/history. Supported provider choices appear only after explicit selection.

    Connect a provider Project
    Your Dunton Project keeps the work. The provider keeps its original.
    Project link [Paste a provider Project link…]
    [Preview link] [Choose export file] [Use supported connection]
**Source selected / destination undecided** · `page`; K: radio arrows, labelled Project picker; Back preserves source. Source inspection is not import.

    From ChatGPT · Halden research · chatgpt.com/g/g-p-halden
    Keep in Dunton:
    ( ) Create a new Project  ( ) Choose an existing Project
    [Back] [Choose destination]
Destination step names the chosen existing Project or edits the new name; no Project is created until final preview acceptance. Source URL is selectable/readable in full, wrapping safely.
**Preview / consent / hardest** · `page`; K: scope fields and selected references before review; selection starts empty, supports explicit `Select all 18 current references`, never future arrivals. Official read-only adapter fixture, not an integration availability claim.

    From ChatGPT / Halden research → Halden onboarding redesign
    Direction: Into Dunton when you request it · Read references
    Threads: 3 of 18 references selected [Review selection]
    Messages: None [Change]       Project description: Link only [Change]
    Project instructions: Link only [Change]       Files: None [Change]
    Adds 3 saved links. No conversations open. No messages are copied.
    [Review access and add 3 references] [Back]
Each Change replaces this page region with its one scope decision, then returns the full preview. Instructions offer `Keep link`, `Import as source`, `Propose Project guidance change`; the last produces a reviewed DUNTON.md proposal, never an overwrite. Description/files independently list exact items and import outcomes. Unsupported capabilities are explained as facts, not offered as controls. Any outbound or supported two-way direction needs its own exact disclosure, never “live sync”.
**Selected references / difficult mixed result** · `page` record; K: checks by title, unavailable entries lack checks, linked entries open their existing record. All 18 are searchable without opening tabs.

    Select references · 3 of 18 selected [Find conversation…]
    [x] Consent screen copy   [x] KYC vendor comparison   [x] Interview questions
    Risk review · Unavailable [Details]
    Auth options · Already in Async runtime evaluation [Open existing]
    [Review 3 references] [Back]
At 960 each title is its own full-width row. A supported fetch/import opens the shared grant review first: `Read these 3 references from ChatGPT using Studio's connection; no Project contents sent; stop after 2 minutes.` Exact capability, selected IDs, expiry, budget and egress are review facts; connection availability is never consent. Manual URL/export needs no provider Connection.
**Bound / imported receipt** · `page`; K: individual results, one optional Open; nothing bulk-opens. Receipt distinguishes links from imported source copies and review proposals.

    Added to Halden onboarding redesign [Receipt]
    2 references added · 1 could not be added
    > Consent screen copy [Open Thread]   > KYC vendor comparison [Open Thread]
    Interview questions · Provider did not return it. [Retry this item]
Import variant adds `1 source copied · 1 finding waiting for review [Review finding]`; only confirmed copies enter Knowledge. Retry is idempotent for this source/target.
**Existing Binding** · `page`; K: Open existing is primary, second-target choice requires a new preview.

    ChatGPT / Halden research is already connected.
    Dunton Project: Halden onboarding redesign
    [Open existing connection] [Import independently elsewhere] [Back]
Independent import explicitly names its separate target and rights; no silent clone or duplicate resources on a retry. Profile secrets never appear in the portable record.
**Explicit refresh** · `page` record after a granted pull; K: each addition is selected deliberately, previous selection is not remembered consent.

    Changes from ChatGPT · Checked 28 Oct, 15:20
    [ ] Interview synthesis · New reference
    Risk review · Removed at ChatGPT; your saved record stays here.
    [Review selected additions] [Keep current records] [Receipt]
Moves and edited references similarly show old/new facts, with no reassignment/archive/delete bundled into refresh. Paused Project connections expose `[Resume for this Project]` as a local state change; the next refresh still needs its own access review.
**Reference-only / manual** · `page` record; K: provider URL opens through normal routing, not a changed Profile or assumed session.

    ChatGPT / Halden research → Halden onboarding redesign
    Manual links · 3 references · Added by you 21 Oct [Receipt]
    No supported message import or continuation here.
    [Open provider Project] [Add another link] [Back]
**Disconnected / error / pause or unlink** · `page`; K: repair returns through access review; no automated retry or inferred account state. Project connection actions are a small ordinary menu.

    ChatGPT / Halden research · Last confirmed 27 Oct, 14:00
    The connection no longer permits access. Your saved work is here.
    [Repair access] [Use a manual link] [Project connection actions v]
Menu: `Pause for this Project`, `Unlink provider Project`, `View receipt`. Unlink uses `dialog`: `Unlink ChatGPT / Halden research?` / `Keeps Halden onboarding redesign, saved links and imported material.` / `[Cancel] [Unlink]`; focus Cancel. Pause reports `Paused for Halden onboarding redesign. Other Projects and sign-in are unchanged.`
**Externally deleted / inaccessible** · `page`; K: explicit reference repair or archive; preserve all local work.

    ChatGPT reports Halden research was deleted.
    Halden onboarding redesign and its saved records remain here.
    [Change provider link] [Archive this Project connection] [View receipt]
Unknown access says `ChatGPT did not allow access. Dunton cannot tell whether the Project still exists.` Archive hides this connection from active connections, with a named confirmation and Undo; never archives the Dunton Project.

## Moments of need / settings
- Only inventory owner row in this cluster: `ai.answers` → 06. Related feature rows are `ai.feature.threads` and `ai.feature.provider` (06/19). No settings rows name 16 or 18; their scope, pin and publication choices are task state, not new preferences. `ai.acts` and `ai.project` remain owned by 17d and 17/03; handoffs use those views.
- **While an enabled Thread is unwanted:** Thread Details → `Answers settings` opens Settings › Shape at Answers, showing `Answers · On · Studio Profile`, and Project choice `Same as Studio` / `Off`. Pointer: Details → Answers settings → chosen scope → switch. Keys: F6 to document, Tab to Details (≤2), Enter, Tab to Answers settings (≤6), Enter, then native Settings controls. Turning off at Project scope affects only Halden; Profile off limits every Project there. No switch embedded in a record.
- **Only Threads or provider conversations unwanted:** the same Settings entry opens expanded feature rows; 19's enabled connection record has `Provider conversations settings`. Pointer: entry → named feature row → scope → Off. Keys: K to entry, Enter, Tab to named switch, Space. Effective value and source remain visible; Project cannot turn on what Studio disallows.
- **Want a feature back while it is absent:** no in-context entry, button, hint or placeholder. Pointer: Browser menu → Settings → search `turn on answers`, `Threads` or `Provider conversations` → exact Shape row. Keys: ⌘, (Ctrl+, elsewhere), type phrase, Tab to switch, Space. Only a direct Settings gesture enables it. “No chat here” and “turn off Threads” must find the same rows; no palette command turns a feature on.
- Settings flips back in Settings; turning off cancels affected work before another request, preserves durable records/drafts, and removes its UI. Do not offer an outside-Settings Undo that would turn it back on. Announce scope/result in Settings. Existing saved non-AI sources/notes remain usable; no off-state AI features leak through search, menus, receipts previews or keyboard hints.
- **Freeze question, conservative design above:** synthesis §2b inventory says off-in-place, but current `settings.js` marks these rows `inPlaceForbidden:true`. Honor that literal flag until the integrator distinguishes off from on. Reach is pending; declare the Settings-only AI exception rather than claiming an 80-point contextual path. No new enablement route is invented to improve the score.

## Four frames, narrow screen, and feature absence
- **Sidebar only:** frame owns native tabs and fixed Home/Knowledge links. The Thread collection is summoned; never permanently place the 40-resource list beside the native tab list. **Vertical tabs:** same, with shell width 232 px (or its collapsed width); no second navigation column in our page.
- **Tab strip:** Home/Knowledge stay in the shell's Project entry; tab row is ordinary web + Thread tabs. **One row:** use the same Project entry; no second address row, status strip or identity banner. In every frame the record and action order are identical; route/identity chrome is never redrawn here.
- **960 × 700:** with 232 px sidebar, 728 px remains before page padding; a single 640 px column fits. Long labels wrap, controls stack, all exact effect facts precede commit. At large text use vertical scrolling, not smaller text. At 200% zoom the footer participates in flow; it never overlays evidence. Panels retain a visible close and an explicit Open in Knowledge path.
- Forty native tabs are a shell overflow problem; forty stored Threads are searched/paged resources. No shrinking metadata, hidden titles, duplicate counters, or all-tabs preview grid. Active browser access stays once in shell hatching + Revoke in every frame; no task hides it to meet Heft.
- Minimal hides the Project rail behind the existing Project button; an intentionally invoked Library/record retains necessary task facts. Answers/features off removes 06/19, their commands and provider actions entirely; stale routes fall back to the prior ordinary page, with no “off” placeholder. Knowledge/manual shared work remains. Acts off removes Run selection, automation controls and result promotion entry points; stored permitted sources/notes remain, with truthful provenance on deliberate record inspection, never relabelled as human-authored.
- Browser shortcuts retained: ⌘L address, ⌘K command, ⌘T new tab, ⌘N new window, ⌘1–9 tabs, Ctrl+Tab native tab traversal, ⌘⇧T reopen. Shell owns ⌥Tab switcher, ⌥⌘N New Project, ⌃1–6 Project slots, ⌃\ panel, ⌃⌥←/→ split focus, ⌥⌘. revoke. This cluster adds none.

## Heft forecast — estimates, not measurements
Use synthesis v1 ramps; `T/C/W/Q` = territory / grouped controls / weighted words / largest choice set. Extra hues, small-text share, nesting cost and decorative signals all target zero. Own names are discounted only if present in DN; invented fixture words below count fully. At rest means an intentionally opened view; ordinary browsing adds zero cluster chrome except a relevant existing-kept cue.
| View / checkpoint | Raw working estimate T / C / W / Q | Heft estimate | Budget / biggest cost |
| --- | --- | --- | --- |
| 06 rest, summoned Thread list panel | .19 / 7 / 42 / 3 | 15 | Panel green ≤22; panel territory |
| 06 busiest, restored Thread + provider-consent record panel | .225 / 10 / 76 / 4 | 30 | Panel amber ≤35; territory + exact authority words |
| 16 rest, Library browse page | .24 / 10 / 66 / 5 | 12 | Page green ≤25; record choices |
| 16 busiest, contradiction/proposal review page | .30 / 13 / 116 / 5 | 26 | Page amber ≤40; evidence + exact replacement |
| 18 rest, Project-only page | .14 / 4 / 44 / 2 | 1 | Page green ≤25; almost no standing work |
| 18 busiest, publication review with redactions expanded | .32 / 14 / 138 / 5 | 31 | Page amber ≤40; audience/rights/evidence words |
| 19 rest, explicit source entry page | .20 / 5 / 51 / 3 | 2 | Page green ≤25; introductory words |
| 19 busiest, import scope + mixed outcomes | .34 / 15 / 150 / 5 | 35 | Page amber ≤40; exact independent scope choices |
At 1440 the panels occupy less territory; 960 + Vertical tabs + long names + large text is the limiting fixture. Active task window forecast 06 ≈35, 16 ≈36, 18 ≈40, 19 ≈43: amber ≤45, measured from assembled DOM, never by adding surface scores. These are uncertain forecasts, not passes. Source-keep panel target ≤22, compact unlink/archive dialogs ≤22, menus ≤20. Frame must independently be ≤12 and rest window ≤ its shape replica +5; measurement and two blind felt reviews remain required after implementation. No ledger values fabricated.

## Refusal risks and first cuts
- **Record vs tab:** a newcomer must predict that Close removes a tab while its Thread survives. Test close/reopen before import. Cut secondary Thread actions before adding explanatory chrome; never duplicate the two lists.
- **Metadata still feels like chips in prose:** three mandatory shared-result lines may dominate a 13-inch screen. Cut result count from five to three, not owner/version/classification/availability. No provenance hidden only on hover.
- **Provider consent is the heaviest state:** a reviewer may think “3 references” copies messages or signs in. Ask what will be saved before approval. Keep separate scope rows and exact consequence; cut the introduction and decorative step labels first. An amber main task is intentional until reduced without hiding scope.
- **Settings contradiction / off-state provenance:** freeze needs exact off-path and retained-record rendering rules. Never pass the gone check by falsifying historical authorship; never show an off feature as an invitation. Existing sources stay, active feature surfaces vanish.
- **Four-person refusal checks:** Chrome newcomer opens/closes/reopens without losing work; Arc user reaches the same record through ⌘K; 65-year-old at 960 ×700 and large text states source/destination before import; keyboard/screen-reader user traverses title, evidence, effect and commit with no pointer, knows focus after Back, and hears one meaningful state change. Any wrong first action, wrong effect prediction or needed hint refuses that moment; no human pass is claimed here.
- **Slots/fixture dependencies:** request record IDs, immutable versions, rights, precise adapter failures, source lineage and pending states in DN after freeze; missing facts must read unknown, not be invented in code. Confirm native Library page preserves the invoking web tab and panel does not resize it at narrow widths. If core cannot support this, resolve with integrator before building; no local chrome workaround.
- All collaboration/publication, provider adapter and Run scenarios are specified-future design fixtures, not claims of implementation or current provider support. No cloud work, permissions, code, tests or git operations are authorized by these notes.
