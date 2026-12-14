# Runs & leases — Astra · g · design only

## Mechanism
One **access record** follows the person from request to live work to history: a plain document ordered **For → From → On → Can → Until → Happened**, with the same words and alignment everywhere. The grant is this record awaiting a signature; inspection and activity append results; history preserves it. Chrome carries only its current access status, expiry and **Stop access**, linked to the record. This beats eight permission cards and a streaming toolbar: facts remain adjacent, the dangerous action has one stable name, and reading the history never becomes a prerequisite for stopping access. Whitespace and headings group facts; no inner cards, chips, status dots, decorative borders or colour-coded action kinds.

## Shared contract and notation
- Sources: sitemap 50–53 state briefs; synthesis §2a/2b/3; REVIEW keyboard table; API §4; settings inventory; product constitution, design system, browser-agent-runs charter and ADR-0033/0034. API remains unfrozen; these are interaction requirements, not invented API methods.
- Scope: proposal only. The current charter permits read/navigation; fill, submit, download and upload below are **future interaction studies required by sitemap 53**, not delivery authorization. Current-stage attempts use the Refused state. DN's fill-capable sample is not evidence that fill is authorized.
- UI says “Browser access,” never “lease,” “broker,” or “Browser Context.” Profile, Project and Run retain their real names. Raw credentials, cookies, storage, browser internals and Profile identifiers never reach the Run. Profile labels below are Browser-Core-owned local rendering, not Project/Runtime fields.
- `[Words]` = a labelled control; `( )`/`(x)` = radio; `[x]` = selected checkbox. ASCII boundaries are not additional painted containers. Each state inherits its view's record prefix verbatim; only the shown body changes. State names/headings outside fences are reviewer labels, not screen copy.
- Sample record R: `For: Halden onboarding redesign` / `Run: Compare Persona and Onfido pricing` / `Run by: Local worker · Mode: Ask` / `From: Halden onboarding · Profile: Studio`. Each slash means a new visible line. “Local worker” is proposed fixture content; the actual named executor replaces it. No invented field earns DN's quarter-word discount.
- When target space differs, insert `On: <exact target space> · Profile: <local Profile name>` before exact tabs. Otherwise `On: 2 tabs in Halden onboarding`. Origin and destination never follow the active window. “Full access” replaces “Ask” visibly on every Run surface if that Run has that mode; it grants no browser scope.
- Typography: Bricolage Grotesque headings, IBM Plex Sans 14/20 body, Plex Mono 12/18 times; large text 18/26. Cream/Ink tokens, one magenta accent, ≥44 px Stop/decision targets, visible focus, no continuous motion. Greyscale retains wording and frame hatching. No Instrument fonts or marketing palette.
- Global keys: Tab/Shift-Tab follow reading order; Enter activates only the focused control; Space toggles a checkbox; arrows operate a radio group; F6 visits browser regions. No bare-letter shortcuts. ⌘K finds named actions; ⌥⌘. immediately stops the selected record's access, or the sole active access. If several are live without a selected record it stops **all** live browser access; chrome names this `Stop all browser access`. Never guess a target. ⌘⇧R, ⌘N, ⌘1–9, ⌘Z and ⌘+ keep their browser meanings.
- Frame-owned projection, shared by all four views while access is active:
```text
//// Browser access · Halden onboarding · Studio · Until 15:35 [Details] [Stop access]
```
- At 30 seconds remaining only `Until 15:35 · 30 seconds left` changes; announce once, never tick each second to a screen reader. No renewal offer. Status/stop affordance uses the core frame, not a second band painted by a view. With two accesses, core repeats this same compact row, each with its own space, Profile, expiry, Details and Stop access; never replaces identities/deadlines with “2 active.” A separate labelled Stop all browser access command carries ⌥⌘. when no record is selected. These are permission records, never an action feed. Selected restricted-context inspection always names its own scope/expiry.
- A single Browser Core enforcement state drives chrome and every record. Revocation immediately rejects queued/new commands and cancels cancellable work, independent of the Runtime receipt. Already-dispatched effects are reported honestly. No confirmation, reason, undo, waiting animation or “are you sure?” for stopping access.

## 50 — Run browser context
Slot: **page**, opened deliberately from the Run's `Browser activity`; core supplies unmistakable Run-browser chrome during inspection. Prefix R is visible in every non-empty state. Keys: F6 → page → first action; Tab through the small action row. Esc only leaves inspection, never ends work. `End browser session` destroys this context immediately and informs the Run; it does not delete reviewed outputs.

### Quiet / no context
```text
Browser activity
No browser session is open.
[Back to Run]
```
No frame projection or badge; ordinary browsing has no cluster footprint. If Acts/Runs is off, even this empty page disappears (shared off state below).

### Requested → created (two distinct checkpoints)
```text
Run browser · No Profile
Preparing a temporary browser. No access to your tabs.
Can: Open public pages · Until: This Run ends
[End browser session]
--- created replaces the second line with ---
Temporary browser ready. Nothing opened yet.
```
“Preparing” is text, not a pulsing signal. Focus stays where the person left it; ready is announced politely.

### Disposable / active
```text
Run browser · No Profile
Can: Read and open public pages · Until: This Run ends
Opened: Pricing · Persona — withpersona.com/pricing
Browser data is deleted when this session ends.
[Inspect browser] [End browser session]
```
The absence of a Profile is explicit, not a grey identity placeholder. Project association confers no browsing access.

### Restricted / active
```text
Run browser · Limited to approved tabs
On: Halden onboarding · Profile: Studio
Pricing · Persona / Document verification · Onfido
Can: Read pages and open links in these tabs · Until: 15:35
[Inspect browser] [Stop access]
```
Tabs are separate text rows, not slash-delimited UI. Browser Core confines every navigation to the approved target/scope; no raw signed-in identity is handed over. Stop access also destroys the restricted context.

### Inspected (disposable or restricted)
```text
Run browser · Viewing only                    [Back to activity]
No Profile · Read public pages · Until this Run ends
Pricing · Persona — withpersona.com/pricing
<the page being inspected>
```
Restricted replaces line 2 with `Halden onboarding · Studio · Read approved tabs · Until 15:35`. Core-owned identity/expiry/stop remain outside page content. Inspection grants nothing, does not take over, and does not make a human View inside this context. Snapshot/document is keyboard-readable and scrollable; its forms cannot be operated. Esc returns focus to Inspect browser. No screenshot frame inside another card.

### Terminated by the person / destroyed after completion
```text
Browser session ended by you · 15:22
Temporary Run data deleted. Run notified.
Run outputs remain available. [Back to Run]
--- normal completion instead ---
Browser session ended · 15:35
Temporary Run data deleted. [Back to Run]
```
These success words require destruction acknowledgement. A restricted context also says `Your tabs and sign-ins are unchanged.` Never delete the backing Profile's storage. Removal is announced once; focus moves to the ended heading, not a vanished Stop control.

### Denied / never ambient
```text
Browser access refused
This Run cannot open tabs in Async runtime.
Only the approved Halden onboarding tabs are available.
[Back to Run]
```
Changing to another window, or another Studio space, never changes this result. No Retry, wider target, switch-Profile suggestion or paraphrased request. When a legitimate new request needs signed-in access, the Run offers `Review browser access` to open 51; observation itself never escalates.

### Difficult: context outlives its Run / cleanup failure
```text
Run ended. Browser cleanup failed.
Browser actions blocked. Temporary data may remain.
[Try deleting temporary data] [Back to Run]
```
Blocked is an enforcement fact, not inferred from a lost connection. If unknown, replace line 2 with `Cannot confirm browser access has stopped.` and keep core's Stop access. Never print “deleted” early. Retry retries cleanup only. Forty human tabs still add no rows to 50; only explicitly approved targets appear.

## 51 — Browser lease grant
Slot: **dialog**, modal, one scrolling document, initially 600 px wide/max window minus 32 px; height at most window minus 48 px. Prefix R appears after the heading. Initial focus: heading (`tabindex=-1`), never Allow. Tab reaches target narrowing, duration, lifetime choice, Deny, Allow in that order. Esc means Deny, records the boundary, and returns focus to the request entry. No submit-on-Enter anywhere except a focused Allow button. Clicking the scrim does nothing.

### Quiet / no request
```text
<the person's current web page>
```
No dialog, reminder or “try” entry. Requests never auto-grant while hidden; absent review means waiting.

### Requested — full record R plus all the following
```text
Allow browser access?
On: 2 tabs in Halden onboarding                 [Choose fewer tabs]
Pricing · Persona — withpersona.com/pricing
Document verification · Onfido — onfido.com/document-verification
Can: Read these 2 pages
For: [15 minutes]   Ends at 15:35
(x) Read each page once   ( ) Read until this Run ends
Access ends after these reads or at 15:35, whichever comes first.
Stop access at any time. Passwords and sign-in data stay in the browser.
Sending data, changing files and sending forms need separate approval.
[Deny]                                         [Allow these 2 page reads]
```
All eight facts are readable in the same document before approval; no facts behind accordions. Once means the exact named operation on each named target, with no repeat. Selecting Run lifetime changes only repetition/time, never adds capabilities; its button reads `Allow reading until 15:35`. Both choices end at Run end or the displayed deadline, whichever is earlier. Navigation, when requested, is listed explicitly with its origin limits; it is absent from this read-only example. No “always,” remembered setting or preselected broad target. The initial fixture clock is 15:20; later lifecycle checkpoints advance it explicitly.

### Fresh grant required
```text
New browser access needs your approval
The previous access ended at 15:05. Nothing carries over.
<the complete Requested record, with new targets and deadline>
[Deny]                                         [Allow these 2 page reads]
```
The angle-bracket line means the literal Requested fields are repeated, not placeholder UI. No restoration of old approvals or authorizing presets. This view opens only for a new explicit request, never automatically when time runs out.

### Narrowed — editing targets, then reviewed
```text
Choose fewer tabs · 2 requested
[x] Pricing · Persona — withpersona.com/pricing
[ ] Document verification · Onfido — onfido.com/document-verification
[Back without changes]                         [Use 1 tab]
--- returns to the complete Requested record ---
On: 1 tab in Halden onboarding                  [Choose fewer tabs]
Pricing · Persona — withpersona.com/pricing
Can: Read this page once
For: [5 minutes]   Ends at 15:25
[Deny]                                         [Allow this page read]
```
Same dialog slot replaces its body, never a dialog on a dialog. Prefix R and Can remain visible during narrowing. Only the requested set can be reduced; no “all open tabs.” Space toggles, Tab reaches Use 1 tab; return focus to Choose fewer tabs. Zero selected: `Choose at least one tab, or deny access.` Use is unavailable; Deny remains reachable. Duration accepts only a shorter positive value; errors are adjacent and announced. No grant is issued until the final Allow.

### Granted / mid-access / thirty seconds left
```text
Browser access allowed · Until 15:35
Read each page once · Pricing · Persona / Document verification · Onfido
[View activity] [Stop access]
--- at 15:34:30, the shared frame projection says ---
Browser access · Halden onboarding · Studio · 30 seconds left [Details] [Stop access]
```
After browser acknowledgement the modal closes, focus returns to its opener, and the frame projection remains; targets above are separate rows. The first two lines are the record's receipt in 52, not another popup. A timed-out grant attempt stays in the dialog: `Cannot confirm browser access status.` with Stop access and Check status; never blindly resubmit approval or claim execution is blocked without enforcement evidence. The 30-second checkpoint uses the Run-lifetime branch with these same two targets.

### Denied / expired / revoked mid-Run
```text
Access denied by you · 15:20
Run notified. No browser access was granted. [Back to Run]
--- expiry ---
Access ended automatically · 15:35
Browser actions stopped. Run notified. [View activity]
--- revocation ---
Access stopped by you · 15:22
Browser actions stopped. Run notified. [View activity]
```
Terminal records use **page** (52), not a new modal. Expiry/revoke share identical enforcement and no renewal prompt; announce each once without stealing focus. Incomplete Run notification uses 52's multi-fault wording.

### Difficult: long names / 40 open tabs / a 40-tab group
```text
On: 2 selected tabs in Halden onboarding (40 open)
Persona Docs · Inquiry templates and the hosted flow
configuration reference — docs.withpersona.com/docs/inquiry-templates
Onfido · Pricing · Monthly plans for growing companies — onfido.com/pricing
```
No ambient enumeration to the Run; human browser UI may resolve requested tabs locally. Wrap full names and destinations; never ellipsize approval facts. Group requests list the frozen membership, with `40 selected tabs · New tabs are not included`; the document scrolls, approval follows the entire list, and target narrowing works on that snapshot. If a tab moves/closes or a target changes, invalidate approval: `The requested tabs changed. Review again.` Do not silently substitute. This unavoidable large modal is a quantified refusal risk, not a claimed budget pass.

## 52 — Lease audit and revocation
Slot: **page**. Heading `Browser access`; active records first, then newest historical records. Each expanded record uses R, exact target/scope, grant time and expiry. Entry from chrome Details, Run receipt or browser menu `Browser access history`; no export. Keys: F6 → page; first Tab is Stop access on the first active entry, next its View activity/Open Run controls. Record headings support screen-reader heading navigation; no custom grid keys required.

### No leases / quiet
```text
Browser access
No browser access has been granted.
```
No empty table, controls, tutorial or call to grant. Zero ambient chrome. Historical records remain readable only through an explicit applicable history route while the feature is enabled; retained records are never deleted by disabling it.

### Active lease
```text
Active · Until 15:35                            [Stop access]
<R and the exact two targets>
Can: Read pages and open links · Granted by you at 15:05
No forms sent. [View activity] [Open Run]
```
Replace scope for the approved future interaction study, never imply it from Ask/Full access. Frame agrees at the same revision. No risk score, total dashboard or per-row Profile badges; identity belongs once to each record.

### Action log (future mutating actions included as design states)
```text
Actions · Oldest first                [Show: All actions]
15:06 Opened Pricing · Persona — withpersona.com/pricing
15:07 Filled form · Fields: Company, Work email · Values not kept
15:08 Sent form to withpersona.com · Confirmed
15:09 Downloaded pricing.pdf · Studio Downloads · By this Run
15:10 Uploaded requirements.pdf to onfido.com · Chosen by you
15:11 Refused opening Async runtime · Outside approved tabs
```
Native select offers All actions / Forms sent / Files transferred / Refused actions; filtering never changes chronological order or hides Stop. Each action is its own row; “Forms sent” answers the review question directly. Logs contain field names and safe target references, never values, page bodies, raw credential data or sensitive URL parameters. Nothing is transmitted. Incoming rows do not scroll the reader; `2 newer actions [Show]` appears at the end, outside chrome.

### Revoked / expired
```text
Stopped by you · 15:22
Granted 15:05 · Scheduled end 15:35 · Browser access ended 15:22
Run notified. Actions kept below. [Open Run]
--- expired ---
Ended automatically · 15:35
Granted 15:05 · Browser access ended 15:35
Run notified. Actions kept below. [Open Run]
```
R/targets/scope remain above the log. Actual named actor replaces “you” when appropriate. Stop vanishes only after enforcement acknowledgement; focus goes to the terminal heading. No reason, reconsideration or renewal.

### Multi-fault / historical
```text
Browser access stopped · 15:22
Run service unavailable. Notification and saved record pending.
Browser actions are blocked here. Last saved action: 15:21.
[Check saved record] [Open Run]
--- after recovery / historical ---
Stopped by you · 27 Oct, 15:22
Record saved · Run notified at 15:26
[View activity] [Open Run]
```
Core frame says the same `Access stopped · Record pending`; not “active” and not “all healthy.” No fabricated missing actions. If browser enforcement itself is unknown, both say `Cannot confirm access has stopped` and retain Stop. History uses full date and offset when ambiguous, retained per the person's local policy; no invented retention switch or download/export. A second active Profile has its own complete record before any history, never a merged identity.

## 53 — Brokered browser actions
Slot: **page**, same access record R and target/scope/expiry, followed by one current action and chronological receipts. Opened by choice, never summons a panel or steals focus. Core Details marks `Review needed`; it carries no action feed. New consequential requests are announced with action and destination and remain waiting until reviewed. Background browsing continues; not attending means no dispatch. Keys: F6 → page; Tab reaches Stop action before approval; Enter only approves the focused, precisely labelled action. Esc returns to browsing with review still pending.

### Quiet / navigate
```text
Waiting for the next browser action             [Stop access]
--- navigate: requested → validated → executed → receipt ---
Opening Pricing · Persona — withpersona.com/pricing [Stop action]
--- completed ---
Opened Pricing · Persona · 15:06                [View page]
```
The route resolves one leased destination. View page opens inspection (50), not a surprise human tab. Stopping navigation never revokes the entire access. No progress ornament or automatic scrolling.

### Form fill: prepare → review → result
```text
Fill form on withpersona.com?
Company: Halden Bank · Work email: ilinca@tessellate.studio
These values will be entered on the site. Password fields are excluded.
[Stop action] [Fill these 2 fields]             [Stop access]
--- receipt replaces the preview ---
Filled Company and Work email · 15:07 · Values not kept
```
Actual values are visible only in the transient human review, not the durable log. Revalidate the form and separate write/egress authority at dispatch; changed fields require review again. Filling may transmit through site scripts, so never describe it as a local-only edit. Unsupported/credential fields take Refused, not an override.

### Submit: no timer, no invisible commit
```text
Send pricing request to withpersona.com?
Company: Halden Bank · Work email: ilinca@tessellate.studio
This sends the form to Persona. It cannot be recalled here.
[Stop action] [Send this pricing request]       [Stop access]
--- dispatched → receipt ---
Pricing request sent to withpersona.com · 15:08
```
All actual fields/files and destination are shown, not just the example two. Approval is a separate external-write decision, never inherited from the access grant. Until dispatch, Stop cancels. During dispatch show `Sending pricing request` and Stop action only if the host can still cancel; once sent show receipt, never promise recall. Unknown result: `Request sent; confirmation unavailable. Do not send again yet.` Check result is read-only; no automatic retry.

### Download / upload
```text
Download pricing.pdf from withpersona.com?
Save to: Studio Downloads · Requested by this Run
[Stop action] [Download this file]             [Stop access]
--- receipt ---
Downloaded pricing.pdf · Studio Downloads      [Open file]
--- separate upload review ---
Upload requirements.pdf to onfido.com?
Selected by you · Documents/Halden/requirements.pdf · 248 KB
[Stop action] [Upload this file]               [Stop access]
```
Download links to 61; it is not a Project Resource without a separate capture. Upload requires a person-chosen exact file; browser-local disambiguating path is displayed, never logged as Project data. No directories, globs or agent-picked fallback. Changed file content invalidates review. Missing choice: `Choose the file to upload` with native Choose file, no Upload control until resolved. Completion receipt: `Uploaded requirements.pdf to onfido.com · 15:10`.

### Refused / interrupted / difficult partial effect
```text
Action refused · Outside approved tabs
Cannot open Async runtime. Run notified.         [View activity]
--- current-stage mutation refusal ---
Action refused · Form filling is not available.
No fields changed. Run notified.                [View activity]
--- interrupted ---
Form fill stopped by you
Company was filled. Work email was not changed. Browser access remains active.
[View page]                                     [Stop access]
```
Policy/time refusals name their exact boundary (`Access ended at 15:35`); no renegotiation or wider retry. A failed upload states confirmed transferred bytes or `The site may have received part of this file`; no claim of rollback. Forty tabs do not create forty activity entries: only this access's actual actions appear. Consequential rows are never collapsed into “3 actions.”

## Moments of need and off state
- **Owned settings: none.** Inspected every row of `one/core/settings.js`; none names 50–53. Duration, targets and one-use/Run-lifetime choices are per-request controls in 51, not preferences. No “remember,” automatic renewal, retention value or duplicate Acts switch is invented.
- **Read fewer tabs:** at 51's On line, pointer Choose fewer tabs → uncheck → Use 1 tab (entry: one click). Keys from heading: Tab → Enter → Tab to target → Space → Tab to Use 1 tab → Enter. Reduced scope is reviewed before grant; Back without changes restores the ungranted draft only. **Less time:** click the minutes field, or Tab to it, edit, then Tab; deadline and expiry sentence update visibly and are announced. Invalid/longer durations cannot be submitted.
- **Stop now:** pointer Stop access on any live record/frame, one action; keyboard ⌥⌘. Scope is explicit as above. No Undo because restarting requires a fresh grant. **What was sent:** Details → View activity → Show: Forms sent; keyboard F6 to frame, ≤2 Tabs to Details, Enter, Tab to View activity, Enter, then the labelled select. Palette `Browser access history` is a backstop when enabled, not a settings mutation.
- **Browser text is too small (`text.size`, core-owned):** frame Browser menu → Bigger browser text; keys F6 → at most 8 Tabs to Browser menu → Enter → ↓ ↓ Enter. Core shows `Browser text size: Larger · Browser default` and Undo; it applies browser-wide. Settings search and ⌘K find “bigger browser text.” ⌘+ still zooms the web page. No duplicate local text-size setting.
- **Off:** with Acts or Runs disabled, all four views, actions, history entry, hints and frame projection are absent; direct stale links return to the underlying ordinary page without an upsell. Switching off stops active work/access before the next request and retains records. A pending/failed enforcement stop remains a truthful generic browser-safety notice until resolved, never hidden by a display switch. Minimal with Runs enabled keeps every consent fact and safety control; it removes extra Project navigation, not identity. Turn-on lives only in Settings › Shape, owned by core/17d. No contextual activation path here.
```text
<ordinary browser frame and the person's page; no cluster UI>
```
Reach/Cold status: **unreviewed**, never a made-up score. Four checks: Chrome newcomer predicts only the named tabs change; Arc user finds the same stop/history through ⌘K; older reader sees every identity/action at 960×700 and 1024×640 with large text; keyboard/screen-reader user can narrow, deny, inspect and stop without a hint. Any wrong first action or scope expectation refuses that moment.

## Four frames / small window
| Frame | Adaptation |
| --- | --- |
| Sidebar only | Core sidebar remains; record page uses remaining width. No second navigation rail, activity drawer or copied identity plate. |
| Vertical tabs | Forty tabs stay in core's existing list. Our page is a single column; tab count never becomes grant scope. |
| Tab strip | Same page/dialog, same focus order; no Run-specific tabs inserted into the person's tab strip automatically. |
| One row | Same core access projection under its row when active; disappearance at expiry restores the row's normal height. |
At 960×700, grant dialog overlays the available window without moving/collapsing the chosen frame. Pages use max 680 px and 24 px side gutters; at narrow widths fields stack in reading order. Long identifiers wrap; no horizontal scrolling or size reduction. Core may use two lines for its projection (status/expiry, then identity/actions); Stop never moves behind overflow. At large text there is one document scrollbar, no independent scrolling fact cards; Stop remains reachable through core. Frame changes preserve focus, draft, scroll anchor, grant and expiry.

## Heft estimates — forecasts, not measurements
Formula/bands are synthesis v1. No code or DOM exists; raw counts and ranges below are conservative design estimates, to be replaced after freeze. Pages count ink, dialogs count the whole rectangle; no page-slot reclassification to rescue a modal. Counts do not exclude privacy/consent copy. Only existing DN strings get quarter word weight.
| View | Quiet/rest surface | Busiest surface at 960×700 | Biggest cost / budget |
| --- | --- | --- | --- |
| 50 | No session page ≈0–3; unmounted 0 | Restricted inspection/cleanup ≈15–24 | Words and visible scope; page green ≤25, amber ≤40. |
| 51 | No request: unmounted 0 | Two-target grant ≈53; 40-target narrowing ≈65 | Whole modal + controls + disclosure; dialog green ≤22, amber ≤32. **Red, unresolved.** |
| 52 | Empty page ≈0–2 | Active record + six-action log ≈20–30 | Words; page ≤25/40. Longer history scrolls, never replicated in chrome. |
| 53 | Waiting page with R ≈4–10 | Complete submit/upload review ≈20–31 | Exact payload and target; page ≤25/40. Large payload may exceed this and needs measurement. |
51 arithmetic: (600×560)/(960×700) = 50% territory → 20 ht; ≥5 grouped controls → 18; ≥50 weighted words → 15; subtotal **53**. The two lifetime choices cost zero additional choice points; the numeric duration is a separate control. A 40-target choice set adds 12 → **65**. Even stripping decoration cannot make this honestly green. A 1440-wide result does not excuse the small-window failure. Do not shrink text, hide facts, fake grouping or change the budget.
Assembled task windows forecast 50: 25–40, 51: 55–70, 52: 30–44, 53: 30–45 (not sums of surfaces; DOM measurement pending). Task-window green ≤32, amber ≤45. Quiet cluster adds zero to frame; core must still pass ≤12 and its shape-reference +5 rule. Active projection has no separately specified chrome-band budget and is included in the actual window measurement. Default Minimal/AI-off is empty; heaviest Standard/Acts-on/Vertical-tabs includes projection and long-name cases. No claim that either configuration has passed.

## Risks and first cuts
- **51 is the likely refusal:** full disclosure, generous targets and modal geometry conflict with the numerical budget. It is a review candidate, not merge-ready. First cut duplicated explanatory prose and redundant receipt copy; preserve all eight facts, narrowing and expiry. If still red, the integrator/founder must resolve the contract conflict after measured evidence; these notes neither alter budgets nor claim an exception.
- **Once versus lifetime may be misunderstood:** the primary example names the two individual page reads; narrowing updates that count and the button. If a newcomer predicts arbitrary browsing, refuse the moment. No blanket “Allow once” for an unbounded sequence. Multiple active accesses also need a Cold test: per-record Stop must never be mistaken for Stop all.
- **Read permission versus sending page data:** browser access never implies cloud egress. Separate Run review must already name provider/payload authority. Refuse any test where the person thinks browser access silently approves data transfer.
- **Stop versus undo:** a dispatched form cannot be recalled. The interrupted receipt must name partial effects; cut decorative progress before cutting that sentence. Unknown enforcement must never look safely ended.
- **API/fixtures needed after freeze:** Browser-Core local identity projection, authoritative stop/expiry and receipt-pending states, explicit executor/mode, long targets, exact upload/action previews, safe logs and destruction acknowledgement. Existing DN lacks much of this. Ask the integrator through the agreed lane later; no core edits or invented implementation now.
- **Validation debt:** all state transitions, greyscale, large text, four frames, focus return, simultaneous accesses, off during active access and Cold find remain to test. No screenshots, code, tests or tracker edits were made; the single-notes-file instruction governs this assignment. No other author's cluster files were opened.
