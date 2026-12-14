# Glance · Astra · g · design notes
2026-10-28. Views 30–35. Design only; API freeze is still pending. No other author's work consulted.

## 1. Mechanism: one return edge
Every temporary page has the same quiet top edge: **Glance · Temporary**, **Open as tab**, **More ways to open**, **Close**. Its location and verbs survive opening, navigation, promotion, closing, recovery and overflow. A consequence appears directly beneath that edge, replacing the previous consequence; a decision requiring consent uses one flat dialog with the same reading order. Recovery opens an ordinary list on demand. This beats a permanent Glance stack because the person manages the page they are reading, not another collection of tabs. No persistent window count, archive count, limit meter, shelf, or carousel. The useful surprise is returning exactly where you were.

### Shared drawing, interaction and ownership rules
- ASCII square brackets mean controls, not outlined cards. Quoted copy and diagram labels are literal screen text; `{name}` means a real host-provided value. Parenthesized stage directions are not UI.
- `E` is this edge: `Glance · Temporary [Glance menu] [Open as tab] [More ways to open] [Close]`. The menu button can use a chevron beside Glance, with that accessible name. Other buttons keep their words; More ways can use a labelled chevron beside Open as tab.
- Host-owned `H`: `Back  Forward  Reload  Site settings  https://withpersona.com/pricing` and `General — Studio Profile`. Full URL is selectable in the existing address field; never truncate the origin to make room for a title.
- Window Glance: E uses `chrome-band`; live site uses `page`. Inline Glance: E and live site use `overlay`; host supplies navigation/security/identity for the focused live View. Never draw another omnibox, Profile plate or lease indicator inside a view module.
- Common keys `K`: F6 cycles host chrome → Glance edge → live page → source (inline only). At the edge: Glance menu, Open as tab, More ways, Close, then any contextual control. Tab/Shift+Tab move normally; menu arrows move, Enter selects, Escape closes the menu first. Contextual controls are at most seven Tab stops from the edge.
- Escape in untouched page closes; Escape in an interactive page opens 33. Escape in a decision **cancels that decision only**, consumes the event, and returns to its opener; it never falls through to close. Native permission/full-screen/editing popups get their own Escape first. No bare-letter page shortcuts.
- Decision keys `D`: focus heading, then Tab to the safe first action; Enter activates only the focused control. Trap focus within the decision, Escape cancels; restore previous page focus. Destructive actions are never initially focused.
- Archive keys `A`: focus heading; Tab to retention, list, Clear, Close. Up/Down/Home/End move list selection; Enter exposes that row's actions; Tab reaches them. Escape first collapses row actions, then closes the archive to its opener. No Delete shortcut for permanent removal.
- Browser shortcuts remain native: Cmd+L address; Cmd+W follows close safeguards; Cmd+K finds named commands; Cmd+Shift+T reopens the most recently closed eligible item with its real semantics. Cmd+Z remains editing Undo. No new global promotion chord.
- Preserve REVIEW's Cmd+N, Cmd+1–6, Cmd+Shift+R and Option+Cmd+Left/Right. Pane focus is Ctrl+Option+Left/Right; revoke Option+Cmd+.; window switcher Option+Tab; panel Ctrl+Backslash. Cmd+Shift+T must not become a Glance-only reopen command.
- IBM Plex Sans 14px body/controls, 13px metadata; larger browser text reflows. Targets 36px minimum, 44px primary Close/Open; strong visible focus. Cream/Ink/Paper tokens, one magenta focus/action accent; no decorative colour-coded statuses, nested boxes, gradients, pulsing or tiny text.
- The Glance itself has no AI feature. Minimal and AI-off remove all Project/agent additions. A genuinely active grant's host safety controls remain until it ends; turning a feature off must not conceal live authority. Never offer an AI turn-on here.
- Opening, moving, closing and archiving never capture a Resource or write Project state. Spaces organize; Profiles supply sign-ins. No UI claims separate cookies for same-Profile spaces.

## 2. Per-view states
All states inherit E/H and K unless their diagram explicitly removes them; D/A below override K. A state with no visible surface is still intentional.

### 30 · Window Glance
**Opened / quiet / main workspace untouched** — `chrome-band + page`; K. Center a 720×560 native auxiliary window on the source application's display, clamp to available work area. It is resizable, not a drawer in the main browser. No tab collection in this temporary window.
```text
(Slack remains behind; main Dunton window stays where it was)
H: General — Studio Profile · https://withpersona.com/pricing
E: Glance · Temporary                     [Open as tab] [v] [Close]
Pricing · Persona
(live pricing page; no Dunton caption or status footer)
```
Focus enters the live document, announced “Window Glance. Pricing, Persona. General, Studio Profile.” Only the separate Glance window changes; no main Working Set additions, reordering or foregrounding.

**Route explained when needed** — same slot; K, then Tab to Undo or Change rule. The exact destination appears before a different Profile is used, through routing's existing decision surface; this edge retains the outcome. Directly labelled destination choices omit these lines.
```text
E
From Slack · General — Studio Profile · No saved rule; using your General space this time.
[Undo opening] [Links from other apps]
```
```text
E
Halden SSO — Halden (client) Profile · Saved rule for halden.atlassian.net.
[Undo opening] [Change rule]
```
Undo returns to the source app without changing a saved rule; intervening activity invokes 33. Change rule delegates to 23/24, prefilled with the exact origin and destination. New remembering is an explicit choice after seeing this result; no “Always” preselection.

**Navigated within** — same slot; K, Cmd+L edits the target URL, normal Back/Forward work. No new route message for ordinary same-context navigation.
```text
H: General — Studio Profile · https://withpersona.com/pricing/calculator
E
Persona · Pricing calculator for monthly volumes
```
All ordinary URL, phishing, download and permission safeguards remain native. A request for a different space opens separately; the current window never changes identity.

**Closed, untouched** — `none`; Escape/Close/Cmd+W return focus to the originating application immediately. If that app closed, return to its OS fallback, never raise the main workspace just for feedback.
```text
(Slack, at its original conversation and focus; no Dunton UI)
```
A Window-only URL record follows the person's archive policy; no toast or capture prompt delays closing.

**Closed, interactive / promoted / overflow** — `dialog` 33 / transition 32 / `chrome-band` or `dialog` 35 respectively; D for decisions, otherwise K.
```text
33: Keep this form open?        32: (live page becomes a normal tab)
35: Closed Pricing · Persona to make room. [Reopen Glance] [Glance limit: 5]
```
These are the shared states below, not additional warnings or another layer.

**Difficult: failure and long identity** — `page` error plus E; K. Do not invent a success route when target context is unavailable; use 33's unavailable state instead.
```text
H: Halden onboarding — compliance review for new EU customers
   — Studio Profile
E
This page could not load. [Try again]
```
This long space name is a proposed DN fixture. Wrap identity before shrinking controls. Title may use two lines; full name available on focus as well as hover. Reload never creates another Glance. Browser-native security errors retain their own wording/actions.

### 31 · Inline Glance
**Glance open / quiet / inherited identity** — `overlay`; K. No identity-change announcement: source exact space and Profile remain in the host plate. Announce “Inline Glance, Pricing, Persona.”
```text
(source article still readable) | E: Glance · Temporary [Open as tab] [v] [Close]
“Compare verification prices”   | Pricing · Persona
(original link still in place) | (live page, same space and Profile)
```
Place the overlay beside the opener only if the actual link and recognizable surrounding source content remain visible, with 16px separation; an exposed website gutter is not enough. Otherwise place it above or below the opener, on the side with more room, leaving the link and at least two source lines uncovered. Never scroll the source to manufacture room. No blur or opaque source scrim. Opening does not mute or erase source input. Motion ≤140ms; reduced motion is immediate. Outside click dismisses without activating the source link.

**Another space requested** — source `page` stays; destination is a native Window Glance with `chrome-band + page`; K in destination. Route conflicts remain owned by 21/22.
```text
(source: Halden onboarding — Studio Profile, unchanged)
(separate window) Halden SSO — Halden (client) Profile
E
```
Explicit “Open in Halden SSO — Halden (client) Profile” needs no announcement of a surprise route. A saved rule does. Never animate the destination as an inline identity replacement.

**Dismissed** — `none`; Escape/Close/click-away restore the precise opener link and source scroll/input/media. If the link was removed, focus nearest surviving source landmark and announce that fallback.
```text
(source article) [Compare verification prices] ← focus
```
**Promoted / split** — transition to normal `page` or split host; K then native pane keys.
```text
(normal tab) Pricing · Persona
(split) Original article | Pricing · Persona
```
**Interactive Glance** — `dialog` 33, D. Outside click, Escape and Close take exactly the same safe path; cancelling does not move the source.
```text
Keep this form open? [Keep open] [Open as tab] [Close options]
```
**Opt-in automatic Glance, future only** — `overlay` reached deliberately from an approved Anchor's link menu; K. Absent from first release and from ordinary Glance chrome.
```text
Links from this Anchor
(o) Open normally  ( ) Open in Glance
Only links leaving this Anchor. [Done]
```
Keyboard: focus selected radio, arrows choose, Done commits, Escape leaves unchanged. Starting value is Open normally; same control reverses it. Never bypass another-space routing. Needs its own later setting contract.

**Difficult: 960×700, 40 source tabs, large text** — same overlay/K; source tabs belong solely to the chosen frame.
```text
(160px visible source) | (at least 480px Glance, scrolls vertically)
                      | Glance · Temporary          [Close]
                      | [Open as tab] [More ways to open]
```
At a 232px sidebar, 728px content permits 552px Glance + 16px gap + 160px source only when that strip contains the opener and readable context. Otherwise use the arrangement below. Wrap E to two rows at larger text; no miniature page scaling. Overlay height ≤ content height minus 32px; page and decision content scroll without hiding Close.
```text
(unaltered source) ... [Compare verification prices] ...
(two readable source lines; overlay never covers this excerpt)
E: Glance · Temporary                  [Open as tab] [v] [Close]
(live destination in the remaining upper or lower viewport; independently scrollable)
```
At a vertically centered opener, the destination can be short: keep its ordinary text size and visible scroll affordance. Its Open as tab remains one action away. Position is fixed while reading; no overlay chasing the pointer or moving when a source advertisement reflows. If source reflow hides the opener, dismissal still returns to the live link.

### 32 · Promotion
**Quiet / promotion declined** — original E stays in its original slot; Escape in the menu or Cancel in a warning returns to the live page without reload.
```text
E: Glance · Temporary                        [Open as tab] [v] [Close]
```
**Clean promotion** — direct Open as tab, no dialog; `page` in the same-space normal window, focus follows page. Browser placement text on button focus/hover: “Open as tab in General — Studio Profile”.
```text
(before) Glance · Temporary → (after) [Pricing · Persona] (normal tab)
```
Move the exact live page, retaining session, redirects/history, scroll, input and media. For a Window Glance, use its same-space normal window or create one; never pick a window in another space. No “Saved” or Resource language. Announce “Opened as a tab in General, Studio Profile.”

**Promotion to split** — `overlay` menu → host split; K. More ways → “Open beside source” for inline; Window Glance says “Choose a page to open beside”, listing only same-space pages with title and origin. Empty list: “No other page in General — Studio Profile.”
```text
More ways to open
[Open beside source] [Open a fresh copy in another space]
→ (source unchanged) | (same live Pricing · Persona page)
```
Window chooser is searchable, shows five rows at once and a total, and opens only on request. At 40 normal tabs it does not become a second tab strip. Ctrl+Option+Left/Right changes pane focus; Escape abandons chooser.

**State-loss warning, hardest state** — one flat `dialog`; D. Host supplies the actual loss set, not this text spec guessing host capability. Losses are never relegated to a tooltip.
```text
Opening as a tab needs a reload.
Your form entries and sign-in progress will be lost.
[Keep Glance open] [Reload as tab]
```
Other host-reported losses replace/extend the second line: “Page history, scroll position and playback will reset.” Each named loss must be visible before the destructive button. No lost-state warning after the move. On failure: “The page could not move. Your Glance is still open.” [Try again] [Keep Glance open].

**Another-space request** — `overlay` destination picker, then one `dialog` explaining fresh-load consequences; K then D. All names include Profile. This explicit decision is not another route announcement.
```text
Open a fresh copy in Lisbon move — Personal Profile?
This Glance stays open. Form entries, page history, scroll and playback stay here.
Uses Personal's existing sign-ins.
[Cancel] [Open fresh copy]
```
Same-Profile destination instead says “Uses Studio's existing sign-ins.” It shares Profile storage, but does not transfer this live renderer or replay its sign-in flow. Original stays until separately closed. Focus enters the new, exact-context window only after successful open; failure leaves original focus intact.

**Promotion after archive restore** — restored `chrome-band + page`; K. A restoration receipt precedes any promotion; promotion then moves the newly loaded page normally.
```text
E
Reopened from Glance archive. Fresh page; previous form and position were not saved.
```
Direct promotion from archive labels its action “Open as tab · fresh page”; no animation pretending to move an archived live session.

### 33 · Close safeguards
**Untouched / quiet** — `none`; K close returns to source without confirmation, delay or farewell. Same rule for user close, expiry and safe overflow.
```text
(source app or source link focused; Glance has disappeared)
```
**Typed input present** — `dialog`; D. Preserve work is the primary path; button destination is the same-space tab described in 32.
```text
Keep this form open?
Closing loses your form entries.
[Keep open] [Open as tab] [Close options]
```
Close options replaces this dialog, not a nested menu: “Form entries will be lost.” [Back] [Discard and close]. Window-only extra action: [Keep link in archive and close], with “Keeps the link only.” Archive never preserves input. Inline has no archive action.

**Download in progress** — `dialog`; D; use actual host outcome, never a blanket promise.
```text
Halden KYC requirements v2.pdf is downloading.
Closing this window keeps the download running.
[Keep open] [Close window]
```
If host cannot continue: “Closing cancels this download.” [Keep open] [Open as tab] [Close options]. Final action says “Cancel download and close”. If download finishes during decision, update the fact without moving focus or auto-closing.

**Permission request open** — `dialog`; D. Pause the close to settle the native request, not a second permission chooser.
```text
withpersona.com is asking to use your camera.
[Return to request] [Dismiss request and close]
```
Dismiss explicitly settles that request; it neither allows permission nor sets a permanent site denial. Return restores the original native prompt and origin.

**Active media** — `dialog`; D. Honest wording, no claim of unsaved work.
```text
Closing stops playback.
[Keep playing] [Open as tab] [Close options]
```
Close options: “Playback will stop.” [Back] [Stop and close]; Window-only [Keep link in archive and close]. Seeking position is not promised recoverable.

**Overflow eviction / archive timeout** — untouched pages use 35; meaningful activity is never auto-closed or silently archived. Interactive expiry shows only on attempted close, not an interrupting timer prompt.
```text
All 5 Glances are in use. Nothing closed.
[Cancel opening] [Review open Glances] [Glance limit: 5]
```
Slot `dialog`; D. Review foregrounds the selected page without discarding it. Close there invokes this same safeguard; the incoming link waits locally until the person frees room or changes the limit.

**Session end / restart** — `dialog`; D before an ordinary quit. A forced crash cannot honestly preserve forms through URL-only archiving.
```text
Quitting loses form entries in Pricing · Persona.
[Keep Dunton open] [Quit options]
```
Quit options: “Keep the link only; form entries will be lost.” [Back] [Archive link and quit] [Discard and quit]. On restart: `chrome-band` “Dunton stopped with a Glance open. Previous form entries were not saved. [Review closed Glances]”. Recovery remains exact-space and fresh-load. Inline interruption goes to source-session recovery, never the Window archive. Host crash-marker support is a pending dependency.

**Profile loss** — temporary: `page` paused under E, K; stop activity, disable live navigation/promotion, do not archive or choose a substitute identity.
```text
Studio Profile is unavailable. This Glance is paused.
[Try again] [Close]
```
Close still gives an explicit discard decision if meaningful state remains; never traps the person indefinitely. Permanent deletion delegates to Profile deletion's one preflight; 34 supplies affected records, and confirmation destroys them.

**Difficult: several risks / active grant** — `dialog`; D, one combined decision, not four successive prompts.
```text
Closing this Glance:
Loses form entries and sign-in progress; stops playback; cancels download;
dismisses the camera request.
[Keep open] [Open as tab] [Close options]
```
Only actual risks appear. Final close choice repeats the actual losses; each action performs every advertised consequence atomically or reports failure while keeping the window open. A leased target additionally remains protected from eviction. Do not invent a lease extension or copy it onto a new page.
```text
An action is using this page. Stop it before closing.
[Keep open] [Go to Revoke]
```
This `dialog` uses D. Go to Revoke cancels the decision and focuses the existing host Revoke control; Tab/Enter or Option+Cmd+. invokes the host's stop flow. There is only one real revoke control. After stop is confirmed, focus Close; a new close attempt rechecks remaining work through 33. No automatic discard, no unreachable control outside a focus trap.

### 34 · Archive
**Empty / quiet** — `page`, opened by Glance menu → Recently closed Glances, or browser History → Recently closed Glances; A. No archive badge anywhere at rest.
```text
Recently closed Glances                                      [Close]
Keep 7 days in General — Studio Profile [Change]
No closed Glances.
Closed Window Glances appear here. Links only, on this device.
```
Seven days is a proposed fixture, not an accepted default. Retention must be registered before implementation. The archive is a flat page in a separate host-owned auxiliary archive window, reusing that window when already open; it never replaces a live Glance or raises the main workspace. Close/Escape returns to its invoking Glance or History control. Its top-edge order stays identity/title, current action, Close.

**Populated / difficult six entries across two Profiles** — `page`; A. Recency headings, no filters/tags/thumbnails, one selected row's actions. Every row shows title, origin, exact space/Profile and close time.
```text
Recently closed Glances                [Clear archive] [Close]
Keep 7 days in General — Studio Profile [Change]
Today
Pricing · Persona | withpersona.com | General — Studio Profile | 2 minutes ago
Document verification · Onfido | onfido.com | Halden onboarding — Studio Profile | 10 minutes ago
Halden KYC requirements v2.pdf | drive.google.com | Halden onboarding — Studio Profile | 12 minutes ago
Yesterday
Idealista listing | idealista.pt | Lisbon move — Personal Profile | Yesterday, 17:40
NIF booking | eportugal.gov.pt | General — Personal Profile | Yesterday, 16:20
Schools shortlist | docs.google.com | Lisbon move — Personal Profile | Yesterday, 15:10
```
These last three are proposed fixtures requiring DN entries. Visually use two-line rows, not these long single lines; columns are semantic separators, not boxes. Long titles wrap; origins and Profile names never disappear. At large text, list scrolls with header fixed; no density reduction.

**Restored / promoted from archive** — selected row `page` actions → Window `chrome-band + page` or normal `page`; A then K.
```text
Pricing · Persona
Opens a fresh page in General — Studio Profile.
[Reopen Glance] [Open as tab · fresh page] [Remove entry]
```
Focus follows a successful open; announce “Fresh page opened in General, Studio Profile.” Existing Profile cookies may still sign the person in; archive did not restore that state. Fresh recovery does not foreground a same-URL dirty Glance instead; an existing match offers “Use open Glance” separately. Load failure preserves the archive entry and offers Try again. Failed opening never consumes the only recovery record.

**Retention configured** — flat `overlay` replacing row actions; K with standard radios. Current value and affected space remain visible before selection.
```text
Keep closed Glances in General — Studio Profile
( ) 1 day  (o) 7 days  ( ) 30 days  ( ) Don't keep
[Choose another space] [Done]
```
Proposed values pending registry decision. Selecting an available space never changes existing entries' identity. Reducing retention first states “Removes 3 older links now. Removed links cannot be recovered.” [Cancel] [Change and remove]. Setting Undo restores duration, never resurrects removed records.

**Expired / cleared / single removal** — `page`, A; permanent removal has no undo cache or ghost rows. Expiry removes eligible rows without stealing focus; announce once only if currently viewing the archive.
```text
Clear 6 closed Glances from this device?
These links cannot be recovered from the archive.
[Cancel] [Clear archive]
→ No closed Glances.
```
Clear is one `dialog`, D, scope includes all visible accessible Profiles and names that scope before commit. Remove entry uses “Remove Pricing · Persona?” with Cancel/Remove entry. Afterwards focus next row or heading. No selectable expired tombstones.

**Space temporarily unavailable** — `page`, A; suspended row can be read/removed, never used as an opening target.
```text
Pricing · Persona | withpersona.com | General — Studio Profile | 2 minutes ago
Studio Profile unavailable. Reopening is paused. [Remove entry]
```
No replacement-space suggestion. Restore becomes available only when the exact original Profile and space return.

**Profile deleted** — contribution to the Profile owner's `dialog`, D; neither duplicate preflight nor standalone deletion permission.
```text
Deleting Studio also removes these closed Glances:
Pricing · Persona; Document verification · Onfido; Halden KYC requirements v2.pdf
[Cancel] [Delete Studio Profile]
→ (archive lists Personal entries only; no Studio tombstones)
```
The owner's complete deletion warning also names other affected data. Large affected lists scroll before the destructive action; do not collapse them to an unexplained number. Locked/hidden Profile records follow host visibility rules, never leak into another Profile's archive.

### 35 · Duplicate and overflow
**Under cap / quiet / cap disabled** — ordinary 30, `chrome-band + page`, K. No limit line, counter or congratulation. No-limit does not authorize eviction or change ordinary close protection.
```text
H: General — Studio Profile
E
```
**Duplicate within one space** — existing window foregrounds without navigation, `chrome-band`, K; source app for subsequent Close is the latest invoking app.
```text
E
Already open in General — Studio Profile. [Open another Glance]
```
Announce reuse once; do not flash or pulse the window. Preserve scroll, form, history and playback. Explicit Open another bypasses deduplication for that open only; ordinary cap checks still apply.

**Same URL, another space** — two independent native windows; same slots/K. Exact URL + exact context is the only duplicate key; matching content or same Profile is insufficient.
```text
Window A: withpersona.com/pricing · General — Studio Profile
Window B: withpersona.com/pricing · Halden onboarding — Studio Profile
(or B: General — Personal Profile)
```
Four windows use bounded 24px native staggering, at most three offsets then reuse; no endless off-screen cascade. Each preserves its own identity bar. OS/window switcher manages them; no Glance stack in Dunton.

**Overflow, safe eviction** — `chrome-band`, K; close oldest untouched Window Glance in this exact space, archive before opening the incoming link, tell the person what happened.
```text
Closed Pricing · Persona to make room. [Reopen Glance] [Glance limit: 5]
```
Reopen is a fresh-load action through 34, not undo of live state. It never immediately evicts the newly opened page in a loop: if still full, offer raise limit or choose a page to close. Archive failure keeps the old window and uses the nothing-safe state. Don't-keep retention also asks before any automatic eviction that cannot offer recovery.

**Overflow, nothing safe / mid-typing** — `dialog`, D; reuse 33's combined overflow decision. Keep incoming URL pending locally; Cancel opening returns source focus, dropping only that pending request.
```text
All 5 Glances are in use. Nothing closed.
[Cancel opening] [Review open Glances] [Glance limit: 5]
```
Review is a temporary flat searchable list, five rows visible, describing actual activity. It can foreground a page to close/promote; it cannot bulk-discard forms. Additional incoming links wait without replacing the pending request or stacking dialogs; host queue semantics must be frozen.

**Cap reached repeatedly** — third hit replaces the usual overflow explanation with its cause, `chrome-band`, K. Selected control is editable immediately, not a link to a preferences tree.
```text
Glance limit: [5 v] · Default in General — Studio Profile
Closed Pricing · Persona. [Reopen Glance]
```
Options: 3 / 5 / 10 / No limit. A saved override says “Glance limit: [10 v] · Set in General — Studio Profile”; a saved 5 also says Set in, not Default. Changing to 10 yields host-owned “Glance limit: 10 in General — Studio Profile. Undo”. Reducing cap never discards already-open active pages; enforcement applies on later opens through the same safety checks.

## 3. Moments of need and settings paths
- **Registry row `glance.limit` (35 only):** “keeps closing my Glances”, “more Glances”, “Glance limit”. First safe eviction and all-active stop expose “Glance limit: 5”; third encounter exposes the select itself. The editable control shows “Default in General — Studio Profile” or “Set in General — Studio Profile” from the host's value/source explanation, including when the saved override equals the default.
- Pointer: first/unsafe hit → click Glance limit → choose 10 (two actions); repeated hit → click select → 10 (native select, one step to editable control). Keys: F6 to edge, ≤6 Tabs to Glance limit, Enter, arrows to 10, Enter. Setting persists only for this space. Undo restores 5, focus returns to the select; safer increase asks nothing. No-limit uses same path and scope.
- Outside an encounter: Glance menu → “Glance limit: 5” → editable choices; browser Settings → Glance remains the backstop. Cmd+K and Settings search must match all three need phrases. No fabricated measured Reach: forecast 77.5/85 machine points at two/one navigation steps, human Cold pending; successful Cold would yield 92.5/100.
- **Required retention, missing registry row (34):** need arises while recovering an older link or deciding not to keep closed links. Current duration is visible in archive header with exact affected space. Pointer Change → radio; keys F6 to archive, Tab retention, Enter, arrows, Done. Backstop Settings → Glance; palette/search phrases “keep closed Glances”, “archive time”, “don't keep closed Glances”. Changes apply only to selected space; reversible duration, irreversible deletions explicitly stated. Reach pending registry and human review.
- **Shared routing handoff, `links.external` owner 22:** at first external arrival, Links from other apps is in the outcome line. Opens routing's real setting with current value and “Browser default”; pointer entry → select Studio; keys F6, ≤7 Tabs, Enter, arrows, Enter. Values remain registry's A Glance in General / Studio / Personal. Routing must explain Studio's General destination, not imply a Project. Its change affects future external links, not the live Glance; Undo restores prior default. Search/palette match all registry phrases.
- **Shared route rule, `routes` owner 23:** unexpected destination → Change rule, exact origin/Profile named; pointer entry → Ask each time / No rule. Keyboard same contextual path, then menu arrows. No rule removes only this origin's saved route. Routing owns confirmation/Undo and the “why did this open here”, “change rule”, “where links open” backstops.
- Text size stays the frame's View/browser-menu setting and “Bigger browser text” palette command; Cmd+Plus continues to zoom the website. Do not add another text-size widget here. No safeguard bypass setting: synthesis's later Always ask/Never for this site cannot override untouched-close or meaningful-work protection.

## 4. Four frames and small-window behavior
| Frame | What changes |
| --- | --- |
| Sidebar only | Inline overlay positions within content to the sidebar's right; source remains visible. Promotion uses the host's normal page entry, without introducing a tab strip. |
| Vertical tabs | Same geometry; 232px rail stays owned by frame. Forty tabs stay there; no duplicated Glance or archive list. |
| Tab strip | Default Minimal/AI-off case. Overlay begins under navigation; promotion adds one ordinary same-space tab. |
| One row | Same E and source margin; no second tab row is introduced by Glance. Promotion joins the frame's existing tab mechanism. |
Auxiliary Window Glance uses the same compact single-page host across all four parent frames; selecting a frame does not turn temporary windows into mini workspaces. This requires a host presentation contract, not an author-drawn miniature frame.
At 960×700, side-inline width is 552px with expanded rail, 720px without; source ≥160px and actually readable. When that cannot expose the opener, use 31's upper/lower arrangement in the same content area. Archive fills its own window, uses 2–3 line rows and vertical scroll. Decision widths 480–520px, pinned actions and vertical content scroll at large text. Never shrink fonts to meet Heft. Also review 1024×640 with largest browser text, both densities/themes and grayscale.

## 5. Heft forecasts, not measurements
Use synthesis v1's eight terms; counts below include authored words, allow DN-only content weighting, zero small text, zero extra hues, zero persistent signals, zero nested-box cost. Whole live-Glance overlay bounds count toward territory conservatively. Web content does not count as authored words. Window scores must be measured from the assembled DOM, never summed.
| View | Quiet/rest estimate | Busiest estimate | Budget and biggest cost |
| --- | --- | --- | --- |
| 30 | Band delta ≈2–4; assembled 10–16 | Route/failure ≈14–18 surface, 27–33 window | Band lacks published standalone budget; compare full window ≤32 green/45 amber. Biggest cost: necessary destination/rationale. |
| 31 | 18–20 overlay; 27–32 window | Narrow large-text open ≈22–26 overlay, 35–40 window | Overlay ≤20/30; window ≤32/45. Territory alone approaches 20; live page must stay readable. |
| 32 | 0 extra promotion UI above 30/31 | Actual multi-loss decision ≈25–29 dialog, 36–41 window | Dialog ≤22/32. Exact losses and destination words dominate; lossless main action stays green. |
| 33 | 0 surface when untouched | Combined four-risk close ≈28–31 dialog, 39–43 window | Dialog ≤22/32; window ≤32/45. Rare explicit-loss decision is amber; never cut the risk facts. |
| 34 | Empty ≈2–5 page, 15–21 window | Long archive ≈18–24 page; deletion preflight ≈25–30 dialog, 33–42 window | Page ≤25/40; dialog ≤22/32. Named records and deletion consequences dominate; owner Profile preflight must be measured assembled. |
| 35 | 0 extra UI above 30 | All-active/repeated-cap ≈24–29 dialog, 35–41 window | Dialog ≤22/32. Decisions and named consequences cost most; no collection UI survives dismissal. |
Example ceiling check for 33 at 960×700: 500×210 dialog ≈15.6% territory →10.1; three same-kind buttons →3.5 controls; 40 weighted words →10.7; three choices →6; other terms 0: ≈30.3. Longer actual loss sets or large text can exceed this: measure those explicitly and revise layout, never hide facts or relabel them as user content.
Rest frame must remain ≤12 and within its calibrated shape reference +5; the cluster adds zero chrome when no Glance is open. Baseline calibration is pending, so no pass claim. Probe default Tab strip/Minimal/AI-off and heaviest Vertical tabs/Standard/AI-on with one active grant; freeze outcome messages into separate checkpoints. Amber states require recorded reasons; new default/main states must be green.

## 6. Refusal risks, cuts and freeze dependencies
- **Chrome newcomer:** “Open as tab” must mean the same live page, and Close must return to Slack. Refuse any inferred Project, mysterious “Keep”, save implication or delayed harmless close. First cut: optional action-menu destinations, never labels or route consequences.
- **Arc power user:** Cmd+K must find Open as tab, Open beside source, Recently closed Glances and Glance limit. Refuse custom navigation chords or a new stack to maintain. First cut: promotion animation, never the one-step direct button.
- **65-year-old / 13-inch laptop:** source recognition must pass both side and upper/lower placements; a short destination viewport is the remaining tradeoff. Refuse if they think the source was replaced. First cut: optional Inline Glance width/height; let the actual destination scroll, never shrink type or replace source with a thumbnail.
- **Keyboard/screen reader:** must distinguish reused, fresh-loaded and moved pages without sight; cancellations restore exact focus. Refuse focus traps outside real decisions or page shortcuts consuming form input. First cut: timed disappearance of outcome text; keep one line until next explicit action or close, announce once.
- **Safety ambiguity:** Keep link in archive could be mistaken for saving a form. It is deliberately behind Close options with explicit loss copy. If misunderstood, cut interactive Archive and leave discard/live promotion; ordinary Window recovery remains. A native-host proof must establish pending download, quit/crash and active-grant outcomes.
- **Top bloat risk answered:** no always-visible stack, overflow collection, archive entry, cap count or settings dashboard. Temporary lists exist only to answer a specific recovery/placement decision, then disappear. Cut long-lived route receipts after explicit dismissal before cutting source visibility.
- **Before code:** core must freeze native auxiliary-window representation, inline live-site/host navigation ownership, F6 region order, safe promotion/failure results, pending-link queue, restart marker and archive identity rules. API §4 currently supplies slots, not these host capabilities. Prototype evidence must not claim real session preservation.
- **Registry/fixtures:** request retention id, defaults/values and deletion semantics; add archive, unavailable-context and multi-risk fixtures to DN; align owner id `35-glance-overflow`. Cross-cluster routing entry points and frame-owned revoke remain shared. Requests are recorded here because this assignment permits writing only this file, not core/REQUESTS.md or TRACKER.md.
- **Review status:** contract-only independent check completed; no prototype, browser test, measured Heft, human Cold result or Git operation. State coverage and line budget checked before handoff. Implementation begins only after the founder announces the API freeze.
