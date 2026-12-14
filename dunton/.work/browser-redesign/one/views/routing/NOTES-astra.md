# Routing · Astra g · design notes · 2026-10-28

Design only; API not assumed frozen. Views 20–24. No other author's work consulted.

## 1. Mechanism — the destination sentence

One plain sentence follows the link: **Open / Opened in [space] · [Profile]**. It is the action before opening, the receipt after an unchosen opening, and the saved instruction in Settings. Ordinary inherited navigation adds nothing. An exceptional receipt offers **Undo**, **Why?**, and **Change rule**; Why? reveals the source, placement and exact reason on one flat sheet. An unresolved link uses the same sentence with a blank destination, filled by a deliberate choice. This beats a permanent routing chip because the browser is silent when nothing needs explaining; it beats unrelated banners, prompts and rule cards because the words and destination never change meaning between surfaces. The top bloat risk is answered directly: no per-navigation chip, no reasoning paragraph in the band, no route dashboard.

## Shared presentation and behavior

- Slots below belong to API §4. The frame owns identity, address, tabs, access markings, health and toast. Wireframes show routing content; `FRAME` and `WEB` are existing surfaces, never redrawn by this cluster.
- Each space is followed by its backing Profile in text, including repeated names. Never substitute a Project label or a bare Profile destination. Existing DN examples: General · Personal Profile; General · Studio Profile; Halden onboarding · Studio Profile; Async runtime · Studio Profile; Halden SSO · Halden (client) Profile.
- Flat typography and whitespace; one outer surface, no internal cards. IBM Plex Sans 16 px body, 14 px metadata, 32 px comfortable targets; 28 px minimum compact. Neutral Cream/Ink tokens, one existing accent for focus. No extra status hues, dots, stripes, gradient, illustration or animation at rest.
- A receipt is normally 56–80 px high. At 960 px, actions wrap beneath the sentence; identity never competes with buttons for the last few pixels. Long names wrap, never depend on hover. Whole URLs are selectable and wrap in the explanation; browser address selection also exposes the full URL.
- Required decisions focus their heading, not a destination. Tab/Shift-Tab visit labelled controls; Enter/Space activates only the focused control. No implicit Enter-to-Always. Dialogs trap focus; Escape cancels the pending navigation and restores its invoker. Changing a destination does not open anything.
- Nonmodal receipts never move focus. F6 reaches the active browser notice region; its first stop is Undo, then Why?, then Change rule. The host must provide that region in all frames; do not fake it with document-level listeners. Escape closes a focused explanation and returns to its entry.
- Only one routing receipt per navigation. If an access indicator is active, the frame keeps its existing marking and Revoke control; routing never repeats or covers it. Revoke stays ⌥⌘. The shared panel keeps ⌃\. No reassignment of ⌘N, ⌘1–6, ⌘⇧R, ⌃Tab or ⌘Z. ⌘K opens the existing palette; ⌘, opens Settings.
- Minimal keeps routing, identity and recovery fully functional. With AI off, suggested routes, Run-target presentations and provider-Thread controls are absent, including their labels and empty space. Deterministic safety, ordinary links, saved rules and user-chosen sign-in controls remain. Turning Acts off stops affected work through its owning contract; a still-live access indicator cannot be cosmetically hidden.
- All decisions are Browser Core local. No capture, Project write, model call, copied session, inferred account or retargeted Window follows from opening a link. A new space destination means its own Window. Existing live content stays in its original space.
- State references below are compositions, not omitted designs: a referenced receipt/dialog uses the exact wireframe and keyboard contract given there.

## 2. View 20 — resolve before opening

**20.1 Quiet / resolved inherited. Slot: no routing surface. Keys: browser defaults.** Source links, child tabs and extension-created surfaces inherit the exact initiating space; a host supplying only a Profile uses that Profile's General space or asks. No progress spinner, announcement or persistent Why? link.
```text
FRAME  Halden onboarding · Studio Profile
WEB    Document verification · Onfido
```
**20.2 Resolved deliberate named space. Slot: invoking overlay, then none. Keys: Tab → Enter opens exactly the labelled target; Escape dismisses.** This exact destination action is silent, including across Profiles. A genuinely conflicting explicit request is 21; ordinary exact selection never triggers a second identity confirmation.
```text
[Open in Halden onboarding · Studio Profile]
```
**20.3 Rule-selected. Slot: chrome-band; keys: notice contract. Uses 23.1 or 23.2.** Why? identifies “Exact link rule” or “Site and path rule”, never a tier number. It exposes the authorizing rule, not model reasoning.
```text
Opened in Halden onboarding · Studio Profile · Saved rule
[Undo]  [Why?]  [Change rule]
```
**20.4 General external fallback. Slot: chrome-band in Window Glance; keys: 22.1.** General belongs to the current/last-active usable Profile. No usable General means 21 before any page loads.
```text
From Slack · Opened in General · Personal Profile · No saved rule
[Undo]  [Why?]  [Links from other apps]
```
**20.5 Hazard refused, gated. Slot: dialog; keys: heading first, Tab to recovery or Cancel; Escape cancels.** Never display the embedded secret. The sanitized URL is validated and resolved afresh. Unsafe scheme variant: `This kind of link cannot open from another app. [Cancel]`; engine refusal uses its exact safety explanation and permitted recovery. Rules never bypass refusal.
```text
This link includes a password. It has not opened.
https://onfido.com/document-verification
[Open without the embedded password]  [Cancel]
```
**20.6 Advisory guest preview, gated. Slot: chrome-band in the guest preview; keys: Tab visits Open and More, no focus theft.** This source-class signal fires only for a configured chat-app class. Other deterministic signals name their own evidence, with a small monochrome family icon. No Profile identity is used by the guest page. The named escape is one stateless fresh load. More opens a flat menu: Keep browsing as guest; Always open this site in General · Personal Profile; Choose another space; Preview links from chat apps: Off; Preview flagged links as guest: Off. Keep browsing as guest lifts preview restrictions without adding a Profile. The two off controls act at the signal-family and master levels; Always uses the exact site-rule preview. Advisory-service failure uses plain General fallback; it is not a hazard refusal. Only the configured source-class cross-origin exception reaches this tail; deliberate choices and saved routes win earlier.
```text
Guest preview · You preview links from chat apps as guest.
[Open in General · Personal Profile — reloads page]  [More]
```
**20.7 Session selection, gated. Slot: overlay after destination resolution; keys: arrows within the sign-in list, Enter chooses, Escape cancels.** Explicit choice wins; continuation redirects, authentication pop-ups and child tabs retain their source sign-in. A newly initiated navigation may use a site preference, then the space default, then Default. This changes no loaded tab or destination. Ineligible pair: `That sign-in is unavailable in Studio Profile. [Choose a sign-in] [Cancel]`; never substitute silently. No email or detected signed-in account is routing evidence.
```text
Open in Halden onboarding · Studio Profile
Use sign-in: [Default v]
[Open once]  [Cancel]
```
**20.8 Suggested, AI-enabled only. Slot: invoked explanation overlay; keys: Tab to exact action, Escape closes.** No automatic move or rule. The suggestion cannot select another Profile. No ambient suggestion band; offer it only in the person's “Open elsewhere” explanation. With the relevant feature off this entire state disappears.
```text
Still in General · Studio Profile
Suggested space: Async runtime · Studio Profile
[Open once in Async runtime · Studio Profile]  [Dismiss]
```
**20.9 Conflict / no usable destination. Slot: dialog; keys: 21.** Use all candidate and unavailable-state details in 21. Project with no space goes to explicit space creation owned by 40, or an explicitly selected named General space; the resolver creates neither.
```text
Choose a space. Nothing opens yet.
[Choose Halden onboarding · Studio Profile]  [Cancel]
```
**20.10 Deferred Glance / Scratch. Slot: dialog before placement, then destination-owned surface. Keys: choose destination, then activate labelled placement.** Shown only after a concrete destination exists. Scratch is temporary placement, not a new Project or identity. If there is no destination, return to 21 instead of showing these actions.
```text
General · Personal Profile
[Open in Glance]  [Open in Scratch]  [Cancel]
```
**20.11 Run target, enabled only. Slot: explanation overlay; frame owns active-access marking. Keys: normal Tab; ⌥⌘. revokes existing access.** The restricted/disposable target is not named as a human space. A human target requires the exact still-valid grant; missing or expired access stops and hands off to 51, without preselecting Grant. The owning Run view shows execution progress, not this band.
```text
Run r-412 · Opens in a separate temporary session
From Halden onboarding · Studio Profile
[View approved access]  [Cancel opening]
```
**20.12 Provider Thread continuation, enabled only. Slot: overlay; keys: Tab → exact open action.** Normal resolution still applies. Unsupported variant: `This conversation cannot continue here. [Open reference in Halden onboarding · Studio Profile] [Close]`. Reference-only means no false continuation or provider-selected identity. With provider conversations off, the provider website remains an ordinary link.
```text
KYC vendor comparison
[Continue in Halden onboarding · Studio Profile]
```
**20.13 Difficult: resolution failure, long destination, 40 tabs. Slot: dialog for failure; no new surface for tab count. Keys: Retry is explicit.** Never use another Profile to recover. A resolved bang's Why? has two lines: `Search shortcut built: https://github.com/search?q=tokio` and `Opened in Async runtime · Studio Profile · Site rule`. Resolution itself writes no history. Forty tabs do not become routing candidates.
```text
Could not check where this link should open. Nothing opened.
[Try again]  [Cancel]
```
## 3. View 21 — one destination, then one consequence

**21.1 Explicit-source conflict / cross-Profile candidates. Slot: dialog. Keys: heading focused; Tab selects a Choose control; Escape cancels everything.** Candidates have equal weight and stable source order, not a confidence ranking. Rule-to-rule variant replaces “Requested space” with “Path rule: /document-verification”. Selecting a candidate changes only this dialog's contents and announces the selected space/Profile.
```text
Choose a space. Nothing opens yet.                  onfido.com
[Choose Halden onboarding · Studio Profile]  Site rule
[Choose General · Personal Profile]         Requested space
[Cancel]
```
**21.2 Same-Profile conflict. Slot: dialog; keys: 21.1.** The shared-state line is mandatory, not a tooltip or coloured badge. These are organizational destinations, not separate accounts.
```text
Choose a space. Nothing opens yet.                  github.com
[Choose Halden onboarding · Studio Profile]  Site rule
[Choose Async runtime · Studio Profile]     Path rule: /tokio-rs
Both share sign-ins, extensions and stored site data.
[Cancel]
```
**21.3 Chosen destination / once-versus-forever. Slot: same dialog; keys: heading first, ordinary Tab; no default Enter.** Four outcomes stay visible; Change space is back-navigation, not a fifth outcome. Once is strongest; Always is plain. This extra step deliberately prevents choosing a destination from silently committing a permanent rule. Change space preserves the URL and returns to 21.1. The measured cost of this step remains a risk below.
```text
General · Personal Profile                         [Change space]
Opens a separate window.
[Open once]  [Always open this site...]  [Open in Glance]  [Cancel]
```
**21.4 Unavailable candidate. Slot: dialog; keys: unavailable row is readable, never actionable; Tab reaches available choices.** A deleted space is omitted. If every candidate is unavailable: `No space is available. [Manage spaces] [Cancel]`; 40 owns restoration or explicit creation. Do not offer a guessed replacement.
```text
Choose a space. Nothing opens yet.                  onfido.com
Halden SSO · Halden (client) Profile — Profile unavailable
[Choose General · Personal Profile]
[Cancel]
```
**21.5 Low confidence. Slot: dialog; keys: choose a destination before Glance receives emphasis.** Next screen is 21.3 with `Open in Glance` strongest and `Opens a temporary window.` No Glance exists before the explicit selection; neither a Project nor a Profile is guessed from the page.
```text
Choose a space for this link.
[Choose General · Personal Profile]  [Cancel]
```
**21.6 Remember scope preview. Slot: dialog; keys: heading, Back, save action, Cancel; Enter never submits from unrelated fields.** Path variant: `Always open https://github.com/tokio-rs and paths beneath it`; `/tokio-rs-extra` is explicitly excluded. Exact-link variant prints the full exact URL. Save is user-created local policy only. Existing contradictory rules are shown for correction in 24; never silently shadow them. Save failure keeps this preview: `Rule not saved. Nothing opened. [Try again] [Back] [Cancel]`.
```text
Always open links from https://onfido.com
in Halden onboarding · Studio Profile · New tab
Includes every path on this site; excludes other subdomains.
[Back]  [Save rule and open]  [Cancel]
```
**21.7 Once chosen. Slot: none after activation; keys: ordinary destination browser focus.** One navigation, zero saved rules, no second prompt. A short assistive announcement says `Opened once in General, Personal Profile. No rule saved.` No visual receipt for this exact, deliberate target.
```text
FRAME  General · Personal Profile
WEB    Document verification · Onfido
```
**21.8 Cancelled / quiet. Slot: none; keys: invoking link receives focus.** No navigation, Glance, rule or Project mutation. The selected-but-uncommitted destination is discarded.
```text
SOURCE  the unchanged page or source application
```
**21.9 Difficult: long names + active access + stale availability. Slot: dialog; keys unchanged, access revocation remains host-owned.** Revalidate immediately before opening/saving. Wrap full labels, keep Profile text on screen, scroll dialog body if necessary; never shrink type. Do not show 40 tabs or duplicate the frame's access facts. The long-name string needs a shared fixture before implementation.
```text
Halden onboarding — document checks and accessibility review
Studio Profile · Site rule · Unavailable
This space became unavailable. Nothing opened.
[Change space]  [Cancel]
```
## 4. View 22 — another app stays the starting place

**22.1 Default / quiet General Glance. Slot: routing chrome-band in the Glance host; source-app backdrop is a page fixture, not recreated chrome. Keys: focus enters Glance; ⌘W closes to source; F6 reaches notice.** After the receipt expires, only the Glance's normal identity/address remain. Why? prints `https://onfido.com/document-verification`, `Window Glance`, and `No rule for this site. General uses Personal Profile's sign-ins and stored site data.` No capture, classification or inferred Project. Default geometry: centered 720 × 520 native window, reduced to available bounds; source app stays visible and main workspace stays behind it.
```text
Slack: #halden-squad                 (still visible around the window)
  From Slack · Opened in General · Personal Profile · No saved rule
  [Undo]  [Why?]  [Links from other apps]
  WEB  onfido.com/document-verification
```
**22.2 First-week cue. Slot: same band, replaces the normal receipt text rather than stacking below it. Keys: Tab through the three actions.** Once opens 21's chooser in once mode; Always opens chooser then exact scope preview. Keep using General dismisses this first-use cue, not a rule. It never means “create a rule for all sites”. Glance address and close remain host-owned. Site scope and browser-wide external preference are different controls.
```text
External links open in General until you choose a space for this site.
General · Personal Profile
[Open once in...]  [Always open links from this origin in...]  [Keep using General]
```
**22.3 Saved compatible rule. Slot: same band; keys: 23.** Honor the rule's placement; any new Window has the named destination. Cross-space fresh-open does not transfer the General Glance's live forms or session. Never foreground an unrelated workspace as an intermediate step.
```text
From Slack · Opened in Halden onboarding · Studio Profile · Saved rule
[Undo]  [Why?]  [Change rule]
```
**22.4 Conflict / no usable General. Slot: 21 dialog in intake surface; keys: 21.** No page is loaded under an arbitrary identity while the person decides. Cancel returns to Slack.
```text
From Slack · Choose a space. Nothing opens yet.
[Choose General · Studio Profile]  [Cancel]
```
**22.5 Not default browser. Slot: one-time band offer after the routing cue is settled; keys: Tab to either explicit action.** Never stack this with first-use routing, a conflict, safety refusal or a close safeguard. If no quiet moment occurs, omit the offer this time. Make default hands off to 01/OS; Not now dismisses. Explicitly sent links work without accepting.
```text
Dunton isn't your default browser.  [Make default]  [Not now]
```
**22.6 Unsafe / unusual scheme. Slot: 20.5 dialog; keys: same recovery contract.** Credentials use the sanitized recovery in 20.5. Legitimate external-app schemes use the browser's ordinary app-launch confirmation; no special preview bypass.
```text
This kind of link cannot open from another app.
[Cancel]
```
**22.7 Flagged guest preview, gated. Slot: 20.6 band with source app behind it; keys: same one-action escapes.** More exposes Keep browsing as guest, the exact signal's switch, the master “Preview flagged links as guest” switch, and scoped rule creation, as in 20.6. Turning the master off restores plain General fallback for future unruled links. Preview is advisory; unavailable advisory checks fail open to General after normal safety validation.
```text
From Slack · Guest preview · You preview links from chat apps as guest.
[Open in General · Personal Profile — reloads page]  [More]
```
**22.8 Site-to-sign-in preference, gated. Slot: explanation overlay after space resolution; keys: Tab to Open as.** Only newly initiated links use this preference. Open as overrides it within this Profile; redirects and pop-ups continue their existing sign-in. An ineligible choice asks as in 20.7; it never reroutes.
```text
General · Studio Profile
Sign-in: Default · This site's saved choice
[Open as...]  [Close]
```
**22.9 Duplicate URL. Slot: existing matching Glance + receipt; keys: close returns to the latest invoking app.** Only canonical URL plus exact destination matches. The same URL in Halden onboarding · Studio Profile stays a different window; even General · Studio Profile and Halden onboarding · Studio Profile are different destinations. Preserve form/scroll state in the reused Glance. A distinct source/destination announcement is never swallowed by aggregation.
```text
From Slack · Already open in General · Personal Profile
[Why?]  [Close]
```
**22.10 Main Window closed / difficult handoff. Slot: 22.1 in a new Glance; keys: unchanged.** Use last-active usable Profile's General. Closing returns to Slack without launching a workspace. Forty open browser tabs elsewhere do not enter this surface. Long URL wraps only in Why?; long space/Profile names wrap in the receipt. Interacted pages use 33's close safeguard before destructive close.
```text
Slack visible behind the only Dunton window
From Slack · Opened in General · Personal Profile
```
## 5. View 23 — a receipt, never a permission question

**23.1 Cross-Profile / Undo available. Slot: chrome-band; keys: F6 notice → Undo/Why?/Change rule.** Say it once through a polite live region, without interrupting typing. Receipt persists for 20 seconds of foreground time, pauses on hover/focus and while its explanation is open, and persists while assistive focus is inside it. No countdown. Undo acts only on this navigation and returns focus to the source Window/app; the rule stays.
```text
From General · Personal Profile
Opened in Halden onboarding · Studio Profile · Saved rule
[Undo]  [Why?]  [Change rule]
```
**23.2 Same Profile. Slot: same band; keys: same.** No identity-change language. Why? shows the full source and destination sentences on separate lines at narrow widths.
```text
From General · Studio Profile → Halden onboarding · Studio Profile
Saved rule · Same sign-ins, extensions and stored site data.
[Undo]  [Why?]  [Change rule]
```
**23.3 General fallback. Slot: 22's same band, never an additional one; keys: same.** Why? says `No space was chosen for this site. General is outside Projects.` First-use teaching remains 22.2, not repeated here.
```text
From Slack · Opened in General · Personal Profile · No saved rule
[Undo]  [Why?]  [Links from other apps]
```
**23.4 Why? / change destination once. Slot: overlay; keys: Tab visits the explicit actions; Escape returns to Why?.** Open once elsewhere enters 21; no live View moves. Bang input adds its separate URL-construction line. No numeric tiers, confidence, session inspection or trace log. “Saved rule” in the band is the minimal required rationale; detailed reasoning lives here.
```text
Opened in Halden onboarding · Studio Profile
From General · Personal Profile · New tab
Site rule: https://onfido.com · Created by you
[Change rule]  [Open once elsewhere]  [Close]
```
**23.5 Undo used / meaningful destination activity. Slot: frame toast after return, or existing Glance close-safeguard surface. Keys: return to source; never bind browser Undo.** An untouched newly created destination View closes; a reused View remains. If the destination has typed input, download, media or permission activity, return focus but keep it open: `Returned to Slack. The page remains open to keep your work. Rule unchanged.` Closing is separately safeguarded; Undo cannot unsend a website action.
```text
Returned to General · Personal Profile. Rule unchanged.
```
**23.6 Pause / delete from here. Slot: 24's site-filtered overlay; keys: Tab → action, then immediate Undo toast.** No rule deletes this exact rule; it is the deletion control here. Pause yields `Rule paused. Future links follow the remaining rules. [Undo]`; Delete yields `Rule deleted. Future links follow the remaining rules. [Undo]`. Navigation is unchanged. A suspended unavailable target asks rather than silently substituting another destination; a paused rule is ignored until resumed.
```text
Links from this site · Always open here · Saved site rule
Halden onboarding · Studio Profile
(o) Where links open: Always open here
( ) Where links open: Ask each time
( ) Where links open: No rule
[Pause rule]  [Edit rule]
```
**23.7 Repeated matching routes. Slot: single band; keys: Undo acts on this exact navigation.** Aggregate only identical source, destination, rule and placement meaning. Why? identifies the current URL. Different destinations retain their own destination-bound receipts; no anonymous “3 routes” bucket or cross-Profile history feed.
```text
From General · Personal Profile → Halden onboarding · Studio Profile
Same saved rule · 3 links opened                  [Undo this link] [Why?]
```
**23.8 Expired / quiet. Slot: no band; keys: site-info → Where this link opened.** The site-info menu can reopen the current navigation's explanation: `Undo is no longer available. [Change rule] [Open once elsewhere]`. No permanent route chip. Keep at most the current navigation's minimal local record; replace it on navigation, discard on View closure or related Profile deletion. No page content or history aggregate.
```text
FRAME  Halden onboarding · Studio Profile
WEB    Document verification · Onfido
```
## 6. View 24 — the same sentence, saved

**24.1 No rules / quiet. Slot: page; keys: ordinary Settings focus order.** The General label reflects the actual effective fallback, not a hard-coded Personal default. Add starts an individual scope/target preview; no bulk creation.
```text
Where links open
No saved rules.
Browser links stay in their source space. Links from other apps use
General · Personal Profile until you choose a destination.
[Links from other apps]  [Add a rule]
```
**24.2 Six rules. Slot: page; keys: Tab to a rule, Enter opens detail; headings available to screen readers.** Group destination appears once, is part of each row's accessible name, and stays visible while its rows scroll. No per-row Profile chips or action toolbars. These rule fixtures require integration into DN; they are design examples, not assertions that rules currently exist.
```text
Where links open                                      [Test a URL]
Halden onboarding · Studio Profile
  [onfido.com → New tab · Active]
  [withpersona.com/pricing → New tab · Paused]
Async runtime · Studio Profile
  [github.com/tokio-rs → New tab · Active]
  [tokio.rs → Glance · Active]
General · Personal Profile
  [idealista.pt → Glance · Active]
Halden SSO · Halden (client) Profile
  [confluence.com → New tab · Unavailable]
```
**24.3 Thirty rules / difficult list. Slot: page; keys: Tab to Find, type, Tab to matching rows; Escape clears search without changing policy.** Search appears when more than six rules exist or is invoked with the Settings search. Plain scroll, six visible rows maximum at 960; no horizontal table, status filters, counts per destination or hidden pagination. Clearing restores original grouping and focus. Full names wrap; the detail uses the same width.
```text
Where links open · 30 rules      [Find a site or space: __________]
Halden onboarding · Studio Profile
  [onfido.com → New tab · Active]
  [withpersona.com/pricing → New tab · Paused]          [Test a URL]
```
**24.4 Rule detail / last fired. Slot: page, or overlay when entered from a receipt; keys: normal Tab, Back returns to exact list row/receipt.** Accepted-correction variant: `Correction you accepted · 21 Oct 2026`. Never-fired variant: `Not used yet`. Last used records one local timestamp, not a visited-page list or Project activity.
```text
Always open https://onfido.com
in Halden onboarding · Studio Profile · New tab
Created by you · 20 Oct 2026 · Active · Last used today, 15:20
[Edit rule]  [Pause rule]  [Delete rule]  [Test a URL]  [Back]
```
**24.5 Edit / exact scope preview. Slot: page (overlay replaces receipt detail); keys: labelled native inputs; preview updates inline; Tab to Save.** Match choices: Exact link / Whole site / Site and path. No regex or wildcard editor. Preview includes scheme, host, port, path boundary and target; rejects credentials and unsafe schemes. Target picker lists only usable persistent spaces. Save affects future openings only. Concurrent change: `This rule changed while you were editing. [Review latest rule] [Keep editing]`; no blind overwrite.
```text
Where links open
Match: [Site and path v]  [https://github.com/tokio-rs________]
Open in: [Async runtime · Studio Profile v]   As: [New tab v]
Includes /tokio-rs and paths beneath it; excludes /tokio-rs-extra.
[Save rule]  [Cancel]
```
**24.6 Paused. Slot: same detail; keys: Resume and Delete are explicit, Undo appears immediately.** The paused rule is retained but ignored; remaining rules, inheritance or General resolve normally. Resume restores its eligibility. Delete removes the record. An explicit Ask each time policy is a different saved choice, not a synonym for Pause.
```text
withpersona.com/pricing → Halden onboarding · Studio Profile · New tab
Paused · This saved destination will not open automatically.
[Resume rule]  [Delete rule]  [Back]
```
**24.7 Temporarily unavailable. Slot: same detail; keys: repair/wait actions.** Wait leaves the exact target intact; its return restores eligibility. Choosing another space is an explicit edit and preview, never an automatic fallback.
```text
confluence.com → Halden SSO · Halden (client) Profile · New tab
Suspended · The Profile is unavailable. Matching links will ask.
[Manage spaces]  [Choose another space]  [Delete rule]
```
**24.8 Retired-space target. Slot: same detail; keys: explicit replacement or deletion.** Existing open pages stay where they are. Retired is not temporarily unavailable and cannot resume itself.
```text
onfido.com → Halden onboarding · Studio Profile · New tab
Space retired. Choose a destination for future links.
[Choose another space]  [Delete rule]  [Back]
```
**24.9 Deleted Profile preflight and result. Slot: deletion owner's dialog; routing supplies a plain list; keys: Cancel initially, explicit delete confirmation.** This is a slice inside 40's complete deletion preflight, not a second confirmation. After confirmation: `Profile and its saved rules deleted.` Its records disappear; no broken-rule orphans. This irreversible action does not receive the ordinary rule-edit Undo promise.
```text
Deleting Halden (client) Profile also deletes these saved rules:
confluence.com → Halden SSO · Halden (client) Profile
[Cancel]  [Delete Profile and its rules]
```
**24.10 Conflicting rules. Slot: page detail; keys: each rule leads to its own editor.** Do not add drag handles or precedence controls to resolve disagreement. No ordering UI in v1; an actual same-result tier tie has no useful user decision here.
```text
Two rules disagree about https://github.com/tokio-rs/tokio/issues/6431
[Whole site → Halden onboarding · Studio Profile]
[Site and path → Async runtime · Studio Profile]
Links will ask until you change or remove a rule.       [Back]
```
**24.11 Test URL / failure. Slot: overlay; keys: input → Test; Escape returns without navigation.** Other results print the full destination sentence, placement and reason, or `This link would not open: unsupported scheme.` Testing writes no rule and opens no page. Store failure: `Could not save. Your rule is unchanged. [Try again] [Cancel]`; deletion failure leaves the rule visibly present.
```text
Test where a link would open
[https://github.com/tokio-rs/tokio/issues/6431________]  [Test]
Would ask: two saved rules name different spaces.       [View rules]
```
## 7. Moments of need — the two owned settings rows

**routes / “Links from this site”.** Primary moment: the unexpected destination receipt in 23. Pointer: Change rule → one of `Where links open: Always open here`, `Where links open: Ask each time`, `Where links open: No rule` (two actions to edit). The final controls include a need phrase in their accessible names. Show `Always open here · Saved site rule`, exact site/path, and `Halden onboarding · Studio Profile` above them. Always here goes through the exact scope preview; Ask makes a deliberate browser-local ask policy; No rule deletes only this exact rule. An ambiguous overlap opens both rule sentences rather than changing an entire site accidentally. Keyboard: F6 notice, Tab twice, Enter, then Tab to the labelled choice and Space; contextual entry ≤3 stops. Undo toast ≤400 ms reverses the change and restores focus; browser text editing keeps ⌘Z. Site-info → Where this link opened is the expired-receipt entry. Backstops: ⌘, search and ⌘K both accept **why did this open here / change rule / where links open**, opening 24 filtered to this site.

**links.external / “Links from other apps open in”.** Primary moment: the General Glance receipt in 22. Pointer: Links from other apps → destination radio (two actions). The overlay reads `Links from other apps open in: A Glance in General · Browser default`, with radio labels `Open links in a Glance in General`, `Open links in General · Studio Profile`, `Open links in General · Personal Profile`. Choosing affects future unruled external links from every app; the current Glance stays put, and site rules still win. Keyboard: F6 notice, Tab twice, Enter; arrows select, Space applies; Undo ≤400 ms. Explain beneath the control: `All apps on this Mac. Saved site rules still apply.` Backstops: ⌘, and ⌘K find **Slack links should open in Studio / links from other apps / open links in**. Keep using General in the first-week cue only dismisses teaching; it does not secretly change this setting.

**Contract issue for freeze.** settings.js's `studio` and `personal` values must bind to existing `studio-general` and `personal-general`, with full destination labels. `glance` means current/last-active usable Profile's General, not a guessed Project. A preference selecting fixed General is an explicit user-authored browser fallback, not an inferred cross-Profile move; if unavailable, ask. The inventory currently has no placement for its bare Profile labels and no full rule lifecycle model. Do not implement a bare-Profile route, invented setter, or a parallel rule store. Resolve this with the integrator before code. The Ask each time choice needs canonical representation separate from paused and unavailable states.

Reach forecasts: two pointer actions give Steps 22.5/30; in-place, plain labels, Undo and both search backstops would yield **pending 77.5/100**, or **92.5** only after a passing Cold find. Additional destination/scope preview steps count honestly. No human Cold find or keyboard replay has yet run.

## 8. Frames, small windows and four people

| Frame | Adaptation |
|---|---|
| Sidebar only | Band starts in the content column; no route chip in the sidebar. Dialog centers in the usable window, clear of the persistent access control. |
| Vertical tabs | Same content-relative band. At 960 px, wrap source/destination before actions; never compress the 232 px tab rail or add a second rail. Forty tabs stay the frame's concern. |
| Tab strip | Band sits below existing chrome; receipt never becomes another tab row. Default Minimal/AI-off uses exactly the same routing verbs. |
| One row | Same band below the single row; no icon-only substitute or permanently expanded toolbar. F6 notice order stays identical. |

At 960×700, sheets are at most 560 px wide and fit within 16 px margins; Settings uses one column, no list/detail split. The long-name dialog may grow to 480×300 with a scrolling body and visible Cancel. At 1024×640 with large browser text, text reflows and the action footer can stack; never use zoom-to-fit. Glance geometry is independent of the parent's frame. Dialogs must not obscure the host's ability to revoke active access; if API layering cannot preserve that, it is an integration blocker.

Chrome newcomer: “Open once” is the primary verb and named Profile is explicit; no routing vocabulary to learn. Arc user: ⌘K finds Where links open and Open once elsewhere without replacing familiar browser shortcuts. Older laptop user: full labels, readable contrast and type, no hover-only control, exact scope before Always. Keyboard/screen-reader user: heading-first modal focus, native controls, one polite receipt, source focus restored, no forced live-region narration for ordinary links. Cold refusal cases: interpreting Choose as navigation, mistaking two Studio spaces for separate logins, thinking Undo deletes a rule, or believing the app-wide preference changes only Slack. These are testable expectations, not claims of validated usability.

## 9. Heft forecast — costs are not measurements

Use synthesis §2a weights and its real surface type. No discount for authored explanations; only exact DN names/URLs get 0.25 word weight. No added hue, small text, nesting or signal cost. Chrome-band has no published threshold: budget it conservatively as an overlay and additionally measure the assembled window; ask the integrator for its canonical calibration. Figures below are incremental surface estimates at 960×700, not sums with frame scores.

| View | At rest | Busiest state forecast | Budget / biggest cost |
|---|---:|---:|---|
| 20 | 0 added | 20.5 refusal: ≈19–24 dialog; unresolved conflict uses 21 | Dialog green ≤22, amber ≤32; safety explanation + territory. |
| 21 | 0 after cancel/open | 21.3 action step: **≈36.5–42.5, red**; long-name chooser ≈31.2 | Dialog red >32; simultaneous once/always/Glance/cancel plus Change space. Do not declare this passed. |
| 22 | ≈0 after receipt expires | First-week cue ≈17–23 overlay-equivalent; guest explanation ≈20–27 | Overlay green ≤20, amber ≤30; words and Glance footprint. Glance host has a separate assembled cost. |
| 23 | 0 after expiry | Same-Profile receipt + Why? ≈14–22 overlay | Identity sentences dominate words; no persistent ambient cost. |
| 24 | No-rules page ≈2–7 | Thirty-rule page ≈20–29; edit overlay ≈18–27 | Page green ≤25, amber ≤40; visible row count and scope explanation. Profile-deletion dialog owned by 40 measured with its complete content. |

Audit example for 21.3: 480×210 / 960×700 = .15 territory → 9.5; grouped controls 4–5 → 12–18; 22 weighted words → 3; four outcomes → 12; total 36.5–42.5. The long-name chooser at 480×300, controls 3, words 36, choices 2 is ≈31.2. Grouping must be measured from honest markup; never change semantics or tag a dialog as a panel to obtain a nicer number.

Window estimates: default frame plus quiet routing should remain its replica +0, within replica +5; ordinary task combinations forecast 26–40, against green ≤32 / amber ≤45. Conflict plus the heaviest Vertical-tabs/active-access frame could exceed 45 and is unapproved pending measurement. Do not add surface scores to obtain window scores. Run both required configs, all frames, Cream/Ink, compact/comfortable, 960 and 1440; large text and greyscale are separate refusal checks.

## 10. Risks, first cuts and API dependencies

- **Highest risk: 21's consequence step is too heavy and adds a click.** Before code, compare a compact action-first ordering against this destination-first design using the same identity/scope facts. Cut repeated headings and placement prose first; keep the four visible outcomes, Change space, Cancel and full Profile names. If that cannot reach amber, this proposed modal needs revision, not a waived score or hidden safety facts. The rest of the destination-sentence mechanism survives that revision.
- **“Why?” versus required rationale.** Keep only “Saved rule” / “No saved rule” in the receipt, with full explanation behind Why?. Same-Profile shared-state copy is the deliberate exception. If it looks like a paragraph at 960, shorten joins and wrap, never replace Profile names with icons.
- **Receipt mistaken for consent.** No questions, checkboxes or approval verbs in 23. New ambiguity returns to 21 before navigation. Undo after website activity must preserve the page and clearly describe its limited effect.
- **Settings authority is unfinished.** Resolve explicit General bindings, the Ask policy representation, site/path scope and placement with the integrator. These notes do not amend core/API.md or the rule-store contract. No new code before freeze.
- **Host support needed:** actual Window Glance/source-app focus, region focus through F6, non-stealing timed receipts, current-navigation undo, site-info re-entry, exact active-access layering and read-only rule tests. API 1's generic shell setters are not proof of these capabilities; no simulated cross-space live move.
- **Fixtures needed:** local route records (six and thirty, lifecycle/provenance/last-used), long destination names, credential-refusal redacted URL, advisory signals and unavailable spaces. Add through the integrator; do not borrow account lists as routing evidence or invent local DN copies.
- First visual cuts elsewhere: default-browser offer if a cue is active; metadata from rule list into detail; duplicate source text when already shown in the receipt. Never cut scope preview, backing Profile, source-return behavior or active access marking.
- Status: design notes complete; source coverage checked with a read-only assistant. No code, git, browser validation, measured Heft or Cold-find claim. Only this notes file was written; TRACKER.md deliberately untouched under the task's exclusive-write instruction.
