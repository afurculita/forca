# Routing · Opus (d) · design notes

Views 20, 21, 22, 23, 24. Design only; the build follows `core/API.md` once it freezes. Names come from `kit/data.js`.
Marks in the wireframes: ■ Studio (square + lines) · ● Personal (circle + dots) · ⬟ Halden (client) (shield + hatching)
· ◌ guest. Every mark is `data-heft="identity"` and reads in greyscale by shape and texture, never by tint.

## 1. Mechanism: the site button speaks one sentence

Every routing fact is one sentence in one grammar: **"Links to figma.com open in ■ Halden onboarding · Studio
Profile."** The sentence always hangs from the **site button** (ⓘ at the left of the address; in a Glance, from the
Glance's own header). It grows only as far as the moment needs. **Silent** when you named the space or the link
followed its window (most navigations). **A note** hanging from the site button when Dunton chose for you: a rule, the
General fallback, a refused link (20, 23). It never takes focus. **A sheet** from the same button, the only thing that
takes focus, when nothing can decide (21). **A route line**, the second header line of a Glance that came from
another app (22). **A menu row** in the site button's own menu, any time you ask "why here?". And **a list**: Settings ›
Where links open (24) is the same sentences, grouped by space. The obvious alternative is a route chip on the tab, or
a band under the toolbar. To be learnable, a chip must sit on every navigation. A band has two bad outcomes. If it
stays, the reasoning lives in the band, which is this cluster's top bloat risk. If it leaves, the page jumps. The site
button already exists in all four frames. Chrome users already open it for "about this site" (permissions live
there). It sits beside the URL that the sentence is about. It is anchored to the address, not the tab, so with 40 tabs
the note still shows. Routing adds **zero controls at rest** and one sentence to learn.

**Words, cluster-wide.** "Opened in …", "Your rule for <site>", "No rule for <site>", "Change rule", "Undo", "Where
should this link open?", "Always open <site> links in <space>". A space is always written as `{mark} {space} ·
{Profile} Profile`. Both names, every time. The Profile name is never cut short. A space name longer than 28 characters
ends in "…" and keeps its full name in the accessible name. No email, sign-in or session fact is ever shown. On screen
the cluster never says "tier", "rule-selected" or "resolve". The bloat answer (synthesis § 3) is explicit. The band is
never used. Ordinary navigation draws nothing. The reason is at most 6 words ("Your rule for figma.com"). The full
"why" is one click away: the site menu, or See all rules.

## 2. Per view

### Shared surfaces (one module, `routing.d.js`)

**W1 · note** (slot `overlay`). It hangs 8 px under the site button, with its arrow at the button's centre.
Width 380 (1440) / 340 (960). It stays 16 px clear of the window edges.
```
 ‹ › ⟳  [ⓘ figma.com/file/8kQ2/Halden-onboarding                         ]  ⋯
          ╭▲─────────────────────────────────────────────╮
          │ ■  Opened in Halden onboarding · Studio Profile │   14/20, medium
          │    Your rule for figma.com · You were in        │   13/18
          │    ● General · Personal Profile                 │
          │    [ Undo ]  [ Change rule ▾ ]              ×   │   32 px targets, neither filled
          ╰─────────────────────────────────────────────────╯
```
- **Look.** Surface token, a hairline and shadow-2, no fills inside, no stripes. The 20 px mark leads. That mark, the
  arrow and the float are the Von Restorff break, with no colour. × is named "Hide this note".
- **Life.** It appears with the page's first paint (a 120 ms fade). It stays at least 10 s. Then it leaves at the first
  click or key in the page, or at 60 s. The clock stops while the note is hovered or focused, or while the window is
  in the background. Leaving is a 200 ms shrink into the site button, so the person sees where it went (with reduced
  motion it fades). There is one note per window. A second, different meaning adds a second block (at most 2), and
  the oldest folds. The note never covers the frame's lease Revoke control: it shifts right if the two rects meet.
- **Accessibility.** It is announced once, politely: "Opened in Halden onboarding, Studio Profile, by your rule for
  figma.com. Press F6 to undo or change it." F6 reaches it (request R-2). Tab moves through its buttons. Esc hides it
  and puts focus back where it was.
- **Change rule ▾** opens a frame menu, not nested in the note. The header reads "Links to figma.com open in Halden
  onboarding · made 12 Oct". The items are "Open in another space this time…" (→ W2), "Ask each time for figma.com",
  "Pause this rule", "Delete this rule" and "See all rules" (→ 24, filtered to the site).

**W2 · sheet** (slot `overlay`, see risk 3). It is anchored to the address like the address dropdown, with no scrim.
It traps focus. Width 440 / 400. For an external link (no window) it floats free at the top centre of the screen, over
the other app.
```
          ╭▲──────────────────────────────────────────────╮
          │ Where should this link open?                    │   16/22 semibold, takes focus
          │ drive.google.com/file/d/1aR…/arroios-floorplan  │   data-heft=content
          │ ○  ● Lisbon move · Personal Profile             │   radio group, data-choice-set,
          │       Saved in the Moving to Lisbon Project     │   none checked, ≤ 4 rows
          │ ○  ■ General · Studio Profile                   │
          │       Your rule for drive.google.com            │
          │ Different Profiles: different sign-ins.         │   only when Profiles differ
          │ ☐ Always open drive.google.com links in the     │   never ticked by Dunton
          │   space I pick                                  │
          │          [ Cancel ]  [ Open as a Glance ]  [ Open ] │
          ╰─────────────────────────────────────────────────╯
```
- **Order.** Candidates that share the window's Profile come first. Dunton never ranks them by guessing. A fifth
  candidate becomes "Another space…", which expands the full list in place.
- **Buttons.** Open and Open as a Glance stay disabled until a pick; a screen reader hears "Pick a space first".
- **Always.** After a pick, the checkbox label becomes the exact rule: "Always open drive.google.com links in ● Lisbon
  move · Personal Profile". If that pick contradicts an existing rule, it reads "Change my drive.google.com rule to …"
  (provenance `accepted-correction`).
- **Keys.** Focus lands on the title. Tab goes to the group; ↑↓ pick; Space ticks Always. Enter presses the default
  button (Open, or Open as a Glance at low confidence). Esc is Cancel and returns focus to the link, or to the other app.

**W3 · Glance route line.** The Glance window and its bar belong to cluster 30 (B7). I take its geometry as given and
add one line under its bar. The line is one button: 32 px tall, full width, 13 px, a hairline above, no fill.
```
┌ Slack ───────────────────────────────────────────────────────────────────┐
│ # halden-squad   Mihai Pop: HAL-212 is ready → linear.app/tessellate/…     │
│        ┌─────────────────────────────────────────────────────────────┐    │
│        │ ⓘ linear.app/tessellate/issue/HAL-212   [Open as a tab]  [×] │    │ ← 30's bar
│        │ From Slack · ■ General · Studio Profile · no rule for linear.app ▾ │ ← route line
│        │──────────────────────────────────────────────────────────────│    │
│        │ (page)                                                       │    │
```
- **Name.** "Opened in General · Studio Profile from Slack. Change where links open".
- **Menu.** It is flat, with no hover submenus (for the 65-year-old):
  - "Open in another space…" (→ W2, Always unticked) and "Always open linear.app links in…" (→ W2, Always ticked by
    the person);
  - group "Links from other apps open in": ◉ "A Glance in General of the Profile I used last · Default", ○ "A Glance
    in General · Studio Profile", ○ "A Glance in General · Personal Profile";
  - "Where links open…" (→ 24).
- **With a rule.** The first two items become "Open in another space this time…", "Ask each time for linear.app",
  "Pause this rule" and "Delete this rule".

**W4 · site menu row.** The frame owns the site menu (request R-1). This row goes under the frame's blocking and
permission rows.
```
  Links to figma.com
   ○ Open where I click them
   ◉ Always open in ■ Halden onboarding · Studio Profile · your rule since 12 Oct
   ○ Ask each time
  This page opened here by your rule.  [Undo]          ← only until this tab navigates
  Where links open…
```

### 20 · RoutePlan resolution (`20-routeplan`)

```
 W0 silent window                         W6 link menu (overlay)
 ● ● ● [■ Studio · Halden onboarding] tabs │  Open link in new tab
 ‹ › ⟳ [ⓘ figma.com/file/8kQ2/…      ] ⋯   │  Open link in new window
 ┌ page ─────────────────────────────┐     │  Open link in          ▸ ┌ Studio Profile ─────────────┐
 │ (no note, no chip, no band)        │     │  ─────────               │ ■ General                     │
 └────────────────────────────────────┘     │  Copy link address       │ ■ Halden onboarding · this window │
                                            │                          │ ■ Async runtime               │
                                            │                          │ Personal Profile              │
                                            │                          │ ● General   ● Lisbon move      │
                                            │                          │ Halden (client) Profile        │
                                            │                          │ ⬟ Halden SSO                    │
```
| State | Slot · render | Exact words | Keys |
| --- | --- | --- | --- |
| Resolved, deliberate named space | overlay W6, then W0 in the target window | Items above. Each accessible name is "Halden onboarding · Studio Profile". Afterwards there is **no note**. A screen reader hears "New window: Halden onboarding · Studio Profile". | ⇧F10 or the context key; ↓ to "Open link in"; → opens it (a click also opens it and keeps it open); ↑↓, Enter |
| Resolved, inherited | page W0 | Nothing added. The site menu W4 shows ◉ "Open where I click them". | none |
| Resolved, rule-selected | overlay W1 | = 23 "Announced, cross-Profile". There is no note if the rule's space is the window's own space. | as W1 |
| Resolved, General external fallback | W3 | = 22 "Default". | as W3 |
| Hazard refused (later, gated) | overlay W1, no Undo (nothing happened) | "Didn't open drive.example.com" / "It has a password written into it, a common trick." / [Open without the password] ×. From another app: 22 "Unsafe". | F6, Tab |
| Advisory guest preview (later, gated) | W3 | = 22 "Flagged link". | as W3 |
| Session selection (later, gated) | overlay W6 + 1 row | "Open link signed in as ▸ Tessellate · Halden test". These are the person's own names for sign-ins, and the row shows only when a Profile has 2 or more. Inheriting a sign-in stays silent. | as W6 |
| Suggested | overlay W1, offer form. Needs Answers (`data-ai-feature="sweep"`, R-7). Standard level only, General spaces only, once per site. | "■ This page may belong in Halden onboarding · Studio Profile" / "It matches pages kept there." / [Open it there] [Not for this site] ×. "Open it there" is named "Open in Halden onboarding · Studio Profile", opens a tab there and keeps this one. Nothing moves on its own. | F6, Tab |
| Conflict | W2 | = 21. | as W2 |
| Deferred to Glance/Scratch | inline Glance (31) with W3 | "Glance in ■ General · Studio Profile", with no reason clause: the person picked it in 21. | as 31 |
| Run target | no surface from me. Needs Acts (`runs`). | Run navigations never raise W1. Cluster 50 labels the View "Separate browser for Run r-412 · from ■ Halden onboarding · Studio Profile". | — |
| Provider Thread continuation | in 06. Needs Answers (`provider`). | The button names its space: "Continue on claude.ai in Halden onboarding", so it stays silent. Unsupported: "This Thread can only be read here." [Open on claude.ai in Halden onboarding] | Tab |

### 21 · Route conflict prompt (`21-route-conflict`)

Every state is W2. Anchored states hang from the window's site button. External states float over the other app.
| State | Render · fixture | Exact words that differ from W2 | Focus |
| --- | --- | --- | --- |
| Conflict between explicit sources | Anchored. Window: Lisbon move · Personal. | As drawn in W2. | title |
| Same-Profile, different-space conflict | Anchored. Two rules for figma.com. | "○ ■ Halden onboarding · Studio Profile / Your rule for figma.com, made 12 Oct", "○ ■ Async runtime · Studio Profile / Your rule for figma.com, made 20 Oct". The line: "Both use the Studio Profile: same sign-ins, extensions and saved data. This only picks the window." | title |
| Cross-Profile candidate | Floats over Slack. Two Drive rules (two accounts). | Title: "Where should this link from Slack open?" Rows: "● General · Personal Profile / Your rule for drive.google.com, made 3 Oct", "■ General · Studio Profile / Your rule for drive.google.com, made 12 Oct". Line: "Different Profiles: different sign-ins." Nothing is focused or checked by default. | title |
| Unavailable candidate | Anchored. Window: Halden onboarding. | Under the URL: "Your rule's space isn't available right now." Rows: "⬟ Halden SSO · Halden (client) Profile / Not available: this Profile is locked" (`aria-disabled`, still focusable so it can be read), "■ Halden onboarding · Studio Profile / This window's space". A deleted space is never listed. | title |
| Low confidence | Floats; from quick lookup. The last Profile, Halden (client), has no General space. | Under the URL: "The Halden (client) Profile has no General space, so pick one." Rows: "⬟ Halden SSO · Halden (client) Profile / The Profile you used last", "■ General · Studio Profile", "● General · Personal Profile", "Another space…". After a pick, **Open as a Glance** becomes the filled default button and Open is plain. | title |
| Remember scope preview | The first state, with Lisbon move picked and Always ticked. | "☑ Change my drive.google.com rule to ● Lisbon move · Personal Profile" / "You can change it later from the site button ⓘ." | — |
| Once chosen | The sheet leaves. A tab opens in the picked space's window (a new window if it has none). **No note**, because the person chose. | A screen reader hears "Opened in Lisbon move · Personal Profile". | the new page |
| Cancelled | The sheet leaves. Nothing changes. | A screen reader hears "Not opened". | back to the link, or to Slack |

### 22 · External link handoff (`22-external-link`)

Rendered in situ: the page slot shows the other app (`data-site="slack"`) with the Glance over it, and the main window
stays hidden (R-3).
| State | Render | Exact words | Keys |
| --- | --- | --- | --- |
| Default: Window Glance in General | W3 | "From Slack · ■ General · Studio Profile · no rule for linear.app ▾". When focus enters the Glance, a screen reader hears "From Slack. Opened in General, Studio Profile, because linear.app has no rule." | Focus enters the page; ⇧Tab to the route line; Enter |
| First-week onboarding cue | W3 plus one header block under the route line: a hairline, **no box**, and it never returns once answered | "Links from other apps open in General until you pick a space for a site. Dunton doesn't guess from the page." [Open once in…] [Always open linear.app links in…] [Keep using General]. At 960 the buttons wrap to two rows. | Tab |
| Saved compatible rule | W3, Glance in the rule's space | "From Slack · ■ Halden onboarding · Studio Profile · your rule for linear.app ▾". × is named "Close and go back to Slack": for a link from another app, that is the Undo. | as W3 |
| Conflict or ambiguity | W2 floating over Slack, before any Glance exists | Title: "Where should this link from Slack open?" Otherwise as 21. | as W2 |
| Dunton is not the default browser | W3 plus a cue block, shown instead of the General cue for this link (the General cue waits for the next link) | "Dunton isn't your default browser." [Make it the default] [Not now]. This is a one-time offer, not a setting. | Tab |
| Unsafe or unusual scheme | W2-shaped card floating over Slack; no Glance | "Dunton didn't open this link from Slack" / "It would run code instead of opening a page." [Close]. For an embedded password: "It has a password written into it, a common trick." [Open without the password] [Close]. A known app scheme (zoommtg:) gets the ordinary "Open zoom.us?" ask. | Enter, Esc |
| Flagged link → guest preview (later, gated) | W3, with the route line as a two-row block | "From Slack · ◌ Opened as a guest, signed in nowhere" / "This address is new and looks like halden-bank.eu." [Open in ■ General · Studio Profile] [Keep browsing as guest] | Tab |
| Site-to-persona preference (later, gated) | W3 | "From Slack · ■ General · Studio Profile · signed in as Halden test ▾". The menu adds "Open signed in as ▸ Tessellate · Halden test". | as W3 |
| Duplicate URL | The existing Glance in the same space comes forward | A transient tail on the route line: "· already open, brought forward" (`data-heft="transient"`, 6 s). A screen reader hears "Already open. Brought it forward." The same URL in another space opens a new Glance. | — |
| Main Window closed | = Default; the Dock shows Dunton and no main window appears | "Open as a tab" opens a new General · Studio Profile window. | as W3 |

### 23 · Resolved-route announcement and undo (`23-route-announce`)

| State | Render | Exact words | Keys |
| --- | --- | --- | --- |
| Announced, cross-Profile | W1 in the destination window, which comes forward | As drawn in W1. | F6, Tab |
| Announced, same Profile | W1 | Line 2: "Your rule for figma.com · From ■ General, same Profile and sign-ins". | F6, Tab |
| Announced, General fallback | W3 route line (a link from another app) | = 22 Default. The first-use cue belongs to 22. | as W3 |
| Undo available | W1, focus on Undo after F6 | Undo closes the routed tab (or the window if it held only that tab) and returns focus to the source window. | F6 → Undo is the first stop |
| Undo used | W1 re-anchored in the source window | "Closed it and brought you back to ● General · Personal Profile" / "Your rule for figma.com hasn't changed." [Open here instead] [Change rule ▾] ×. "Open here instead" is named "Open in General · Personal Profile this time". | F6, Tab |
| Rule paused or deleted from here | W1 updates in place; the frame toast stays quiet (R-5) | "Rule paused" (or "Rule deleted") / "Links to figma.com now open where you click them." [Undo] [See all rules] × | F6, Tab |
| Repeated matching routes | W1, counted | "3 links to figma.com opened in ■ Halden onboarding · Studio Profile" / "Your rule for figma.com" [Undo last] [Change rule ▾]. A different destination adds its own block under a hairline: "Opened in ⬟ Halden SSO · Halden (client) Profile · Your rule for halden.atlassian.net" [Undo] [Change rule ▾]. It is never merged into a count. | F6, Tab |
| Expired | No note; W4 keeps the fact | "This page opened here by your rule." [Undo] stays in the site menu until the tab navigates. The route record lives only in Browser Core and is deleted with its Profile. | site button |

### 24 · Saved route rules (`24-route-rules`): Settings › Where links open

This is one global list (the B13 answer). Other doors open it filtered: the site menu, See all rules, a space's ⋯
"Links that open here" (asked of cluster 11), and the palette "Where links open". The detail is a settings subpage,
as in Chrome's site details.
```
 Where links open
 Links you click open in the same space as their page. Links from other apps open as a
 Glance in General. A rule changes that for one site.
 Links from other apps open in   [ A Glance in General of the Profile I used last ▾ ]
 [ Find a site or paste a link                                              ]
 Needs a decision                                   ← only when something does
   Two rules cover figma.com. Until you pick one, Dunton asks each time.
   ■ Halden onboarding · Studio Profile, made 12 Oct   ■ Async runtime · Studio Profile, made 20 Oct
   [ Keep Halden onboarding ]  [ Keep Async runtime ]
 ■ Halden onboarding · Studio Profile                                       (h3)
   Links to figma.com                                      used 2 h ago    ›
   Links to pages under linear.app/tessellate/              used yesterday  ›
 ■ General · Studio Profile
   Links to app.slack.com                                  used today      ›
   Links to drive.google.com                               used 26 Oct     ›
 ● General · Personal Profile
   Links to idealista.pt                        ‖ Paused   used 9 Oct      ›
 ⬟ Halden SSO · Halden (client) Profile
   Links to halden.atlassian.net      Waiting for its Profile  used 20 Oct ›
```
Each row is one button, with the full sentence as its name: "Links to figma.com open in Halden onboarding · Studio
Profile. Last used 2 hours ago." Rows have no fills, so the nesting depth is 1.
| State | Exact words · render | Keys |
| --- | --- | --- |
| No rules | "No rules yet. Most people never need one." / "A link you click opens in the same space as its page." / "A link from another app opens as a Glance in General." / "To add a rule, tick “Always…” when Dunton asks where a link should open, or use the site button ⓘ beside the address." The external select and the find field stay. | Tab |
| Rule list | As drawn (6 rules). Above 12 rules, groups fold to "■ Halden onboarding · Studio Profile · 9 rules ▸". The find field filters every group and opens the ones that match. | Tab; Enter folds or opens a group or row |
| Rule detail | Subpage: "‹ Where links open" / "Links to figma.com" / Open in [■ Halden onboarding · Studio Profile ▾] / Covers [figma.com and all its pages ▾] / Opens as [A new tab in that space ▾] / "You made it on 12 Oct. Last used today at 13:12, for a link from Slack." / [Pause rule] [Delete rule]. Covers offers "figma.com and all its pages", "Only pages that start with…" (a text field) and "Only this page". Opens as offers a tab or a Glance; links from other apps always arrive as a Glance. | Esc or ‹ goes back, focus on the row |
| Editing / scope preview | A changed field shows, before Save: "After you save: links to figma.com open in ■ Async runtime · Studio Profile. Windows already open stay as they are." [Save] [Cancel]. The target picker lists usable spaces grouped by Profile; it has no Profile-only option and no retired or unavailable space. | Tab, Enter |
| Paused | Row: "‖ Paused" (glyph and word, not colour). Detail: "Paused on 9 Oct. Links to idealista.pt open where you click them until you resume it." [Resume rule] [Delete rule]. A deleted rule leaves the list with an inline "Rule deleted · Undo". | Tab |
| Temporarily unavailable | Row: "Waiting for its Profile". Detail: "The Halden (client) Profile is locked right now. Until it's back, these links ask where to open. Dunton won't send them anywhere else." | Tab |
| Retired-space target | Shown in Needs a decision: "Links to brr.engineering went to Reading list, which you archived. Pick a space for future links, or delete the rule. Windows already open stay as they are." [Pick a space ▾] [Delete rule]. Until repaired, these links ask (21). | Tab |
| Deleted Profile | A block inside cluster 40's deletion dialog: "These 2 link rules are deleted with it: Links to halden.atlassian.net · Links to halden-bank.eu. Afterwards those links open where you click them." 40's button reads "Delete Profile and 2 rules". | dialog |
| Conflicting rules | The Needs a decision block, as drawn. "Keep X" deletes the other rule, with an inline Undo. | Tab |
| Last fired | The row's "used 2 h ago" and the detail's "Last used … for a link from Slack" (the source app or space only; never a URL list). The find field also tests: "This link would open in ■ Halden onboarding · Studio Profile, by your rule for figma.com." When nothing matches: "No rule covers this link. Clicked in Dunton, it opens in the same space. From another app, it opens as a Glance in General." | type, then read the result line |

## 3. Moments of need

**`routes` · Links from this site** (target site; owner 23)
| Moment | When | In place | Pointer | Keys |
| --- | --- | --- | --- | --- |
| **why-here** (primary) | 23 · Announced, cross-Profile: "Why did this open in Halden onboarding?" | W1. It shows the value and its source: "Your rule for figma.com", made 12 Oct in the menu header. | Change rule → "Ask each time for figma.com" (2 steps). Undo: W1 shows "figma.com links will ask each time" [Undo]. | F6 · tabTo "Change rule" · Enter · ↓ · Enter |
| later | Any page, after the note has gone | W4 in the site menu | site button → ○ "Ask each time" (2 steps) | F6 · tabTo site button · Enter · ↓↓ · Space |
| make | 21 · Remember | W2 checkbox, with the exact sentence | pick → ☑ Always → Open (3 steps) | ↓ · Tab · Space · Enter |
| fallback | — | Settings › Where links open, filtered to the site. Palette: "Where links open". | — | ⌃, then type "where links open" |

**`links.external` · Links from other apps open in** (browser; owner 22)
| Moment | When | In place | Pointer | Keys |
| --- | --- | --- | --- | --- |
| **slack-link** (primary) | 22 · Default or the first-week cue: "Slack links should open in Studio" | W3 route line. The menu radio shows the value and its source ("· Default"). | route line → ○ "A Glance in General · Studio Profile" (2 steps). Undo: the line reads "Links from other apps open in General · Studio Profile" [Undo]. | ⇧Tab to the route line · Enter · ↓×3 · Enter |
| settings | 24 · any state | The select at the top of the list. | select → option (2 steps) | Tab · Space · ↓ · Enter |
| fallback | — | Settings › Where links open › Links from other apps. Palette: "Links from other apps". | — | — |
Both rows change only through `ctx.settings.set`. Changes made from W1 or W3 confirm inside the surface itself, with
their own Undo, so two "Undo" buttons never compete (R-5). The forecast Reach for both primary moments is 85: Steps
.75, InPlace 1, Words .5 (needs R-6 for 1, which would make it 92), Cold pending, Undo 1, Backstop 1.

## 4. Per frame

| Frame | Where the site button is | W1 · W2 | W3 (22) | 24 |
| --- | --- | --- | --- | --- |
| Tab strip | toolbar, left of the address | hang below, arrow up | the same in every frame: a Glance is its own window over the other app | full page |
| One row | inside the single row's address | hang below. At 960 the address is short, so the box aligns to the 16 px gutter and only the arrow follows the button. | same | full page |
| Vertical tabs | wherever `ctx.shell.address.rect` is | below if the address is above the page; to its right, arrow left, if it is in the side column | same | page minus the column; at 960 metadata drops to the row's second line |
| Sidebar only | address in the sidebar | to the right of the sidebar, arrow left, top-aligned with the address, over the page's left edge | same | as Vertical tabs |
- **Minimal level.** Routing is unchanged. The Project-made reason in 21 ("Saved in the Moving to Lisbon Project")
  cannot happen, because Project actions are hidden.
- **AI off.** The 20 Suggested, Run target and Thread continuation states are not rendered (they carry
  `data-ai-feature`). Nothing else in the cluster depends on AI.
- **Long names and 40 tabs.** Space names cut at 28 characters; Profile names never cut. The routed tab may land
  off-screen in a full strip, but W1 is anchored to the address and still shows.

## 5. Heft estimate (my surfaces; the frame is separate; 1440 / 960; default config)

| View | At rest | Busiest | Budget | Biggest cost |
| --- | --- | --- | --- | --- |
| 20 | Inherited: **0 added** (window = frame at rest) | W6 with 7 spaces: **overlay ≈ 13 / 20** | overlay ≤ 20 | choices (7 in one submenu), then territory at 960 |
| 21 | First state: **overlay ≈ 6 / 12** | Low confidence, 4 rows: **≈ 10 / 18** | overlay ≤ 20 (dialog budget: ≈ 32 / 36, red edge; risk 3) | controls (6: radios, Always, 3 buttons), then territory at 960 |
| 22 | Default Glance: **page ≈ 3** | First-week cue: **≈ 6** | page ≤ 25 | words (the cue, about 30) |
| 23 | Cross-Profile note: **overlay ≈ 1** | Two blocks plus the Change rule menu open: **≈ 12 / 18** | overlay ≤ 20 | words, then menu choices (5) |
| 24 | 6 rules: **page ≈ 12** | 30 rules with one 9-row group open: **≈ 34 amber** | page ≤ 25 / ≤ 40 | words + choices (9 sibling rows). The reason to record: a list the person opened. Folded rest with 30 rules is ≈ 10. |
- **Assembled window.** The frame plus W2 comes to about 16–20 (≤ 32). W1 and W3 add no hue: identity is free and
  there are no accents.
- **Nesting.** Never more than 1. The cue in 22 is a header block, not a card inside the Glance. Menus render in the
  frame's menu layer, never inside W1.

## 6. Risks

1. **W1 is missed** (Peak–End: a wrong route found later is a betrayal). The 65-year-old may not notice a note that
   never takes focus. Mitigations: at least 10 s, the clock frozen in the background, the shrink into the site button,
   and W4 keeping Undo until the tab navigates. If refused, the next step is to keep W1 until the next navigation in
   that tab (no timer at all).
2. **The site button as the later home for "why here?".** Chrome users know it for permissions, not routing, so the
   Cold find after expiry may fail. The fold animation teaches it, and the palette and Settings search are the
   backstop.
3. **The W2 slot.** It is address-anchored with no scrim, like the address dropdown, so I put it in `overlay`. It does
   trap focus, though, and a reviewer may rule that `dialog` applies. Under the dialog budget, the 4 required actions
   plus 2 rows max out Controls (2 → 5), so it lands at the red edge. Cut first: move the cross-Profile line into the
   candidate's second line, then move Always out of the sheet into the follow-up W1 ("Always open drive.google.com
   links here").
4. **Pick, then Open** is 2 steps where candidate buttons would be 1. I chose it because a Glance needs a picked space
   first, and the Chrome "Always allow… / Open" pattern makes the checkbox familiar. ↓ then Enter is fast by keys.
5. **A route line on every external Glance** could be read as a chip on every navigation. It is the Glance's identity
   line, which B2 needs in any case. Cut first: drop "· no rule for linear.app" after the first week.
6. **Persona checks.**
   - Chrome newcomer: clicks just open; the "Always…" checkbox and the site button are Chrome habits.
   - Arc user: the Glance route line ≈ Little Arc's "Open in space"; 24 ≈ Air Traffic Control; ⌘K reaches "Where
     links open".
   - 65-year-old: 32 px targets, no hover-only submenus, plain words, notes that wait.
   - Keyboard and screen-reader user: one polite announcement that names F6; the sheet focuses its title; Esc
     everywhere; no colour-only state.
7. **What I would cut first overall:** (a) the 20 Suggested note, keeping tier 6 in W4 only; (b) "You were in …" on
   same-Profile notes; (c) the "Opens as" field in 24 (a tab by default; a Glance only for links from other apps).

## 7. Build notes (for the code step)

- **Files.**
  - `views/routing/routing.d.js` registers 20–24 and holds the shared parts: `spaceLabel(id)` → mark + "space ·
    Profile Profile", the route store, W1, W2, W3 and the 24 list.
  - `routing.d.css` is scoped per view.
  - `routing.d.paths.js` holds the four moments in § 3.
  - `main` states: 20 rule-selected, 21 first state, 22 cue, 23 cross-Profile, 24 rule list.
- **Requests** (`core/REQUESTS.md`):
  - R-1: the site menu renders the `routes` row (W4) and the "opened here by your rule · Undo" line, read from the
    route store.
  - R-2: W1, while visible, becomes an F6 stop after the toolbar.
  - R-3: a frame flag for the in-situ desktop (main window hidden, the other app as `data-site`), shared with
    cluster 30.
  - R-4: DN fixtures:
    - the route rules (6 and 30, with provenance `user-created` / `accepted-correction`, last used and states);
    - route records;
    - source apps (Slack, quick lookup);
    - an archived space "Reading list · Studio";
    - Halden (client) "locked";
    - sign-in names "Tessellate", "Halden test" (gated);
    - the link URLs used above.
  - R-5: `ctx.settings.set` without a frame toast, plus `ctx.settings.undo()` for W1 and W3.
  - R-6: `routes` needs "ask each time", "stop opening here" and "delete this rule". Its values must carry the
    target space (for example `space:studio-halden`), because "Always open here" cannot express a rule to another
    space.
  - R-7: confirm which AI feature owns the tier-6 suggestion (I assumed `sweep`). Also confirm that `links.external`
    `studio` / `personal` mean "a Glance in that Profile's General", not a bare Profile.
- **Never.** No band; no document key listeners; no `Date.now()`; no session or email text; and the gated states are
  marked "(later)" in the state list.

## 8. Build departures (2026-10-29, API 1.1)

- W2 is in the `dialog` slot (the core measures a focus trap as a dialog), centred, 380 px. To land amber, the cut list ran:
  the ⌥ hint line went (Glance stays on ⌥-click / ⌥Enter, with a tooltip and `aria-keyshortcuts`), the cross-Profile line
  went (the Profile names say it), the same-Profile line shrank to "Same sign-ins either way.", and the reasons lost their dates.
  Always stays a checkbox (the Chrome "Always allow…" habit). Low confidence asks "how" in a second step with Glance first.
- 20 Deliberate and Session states are the silent result: drawing the link menu cost 27.8 / 26.4 on the frame-at-rest budget.
  The explicit "Open as Client A" shows on the Glance route line (22 · sign-in).
- 23 routes the client's Jira link into ⬟ Halden SSO · Halden (client) Profile instead of figma → Halden onboarding: a rule
  into a space with no Project keeps Expired (the frame alone) green.
- `links.external` became two rows: `links.external` (a Glance or a tab) and `links.externalSpace` (which General). Both sit in
  the route-line menu and at the top of 24.
- Premises in code until R-20d-1 lands; site-menu hook borrows the mounted view's ctx until R-23d-1.
