# Blind full review · routing · fable-fresh

Strips in `review/shots/full-routing-fable-fresh/`. No variant on my list is marked cold, so no Cold find. Format per line: quiet | task.
### 20-routeplan/a · quiet `inherited` · task `rule`
1. For: my Gmail inbox in Studio · General, nothing from the browser asks | Figma opened in another space; a one-line note under the toolbar says so.
2. Press: an email row | Undo.
3. Heaviest: the tab strip | the Figma page (blue buttons); the note is light.
4. Squint: 2 | 3.
5. Rate: 2 | 3. At 960 the sentence crowds ("Personal; your rule for figma.com from 3 Oct") but still fits; rating holds.
6. Delete: none | "from General · Personal", "from 3 Oct", the "Change…" ellipsis label.
Confusion: "Halden onboarding · Studio — from General · Personal" — I had to work out that the word after the dot is a profile. "Change…" — change what? The aria says "Change rule for figma.com"; the screen does not.
### 20-routeplan/d · quiet `inherited` · task `rule`
1. For: same Gmail inbox | Confluence opened in Halden SSO; a bubble under the space button explains.
2. Press: an email row | Undo.
3. Heaviest: the tab strip | the bubble; it sits on top of the page title ("Mob… …es").
4. Squint: 2 | 3.
5. Rate: 2 | 3.
6. Delete: none | the second "Profile" word, the "You were in …" line, the overlap with the heading.
Confusion: "Halden SSO · Halden (client) Profile" then "Halden onboarding · Studio Profile" — four "Halden"s in two lines; I read it twice to see which was the new place.
### 21-route-conflict/a · quiet `closed` · task `cross`
1. For: Gmail at rest | a question: which space should this Figma link open in; page dimmed behind.
2. Press: an email row | the first row, "Open in Halden onboarding · Studio".
3. Heaviest: the tab strip | the dialog.
4. Squint: 2 | 2.
5. Rate: 2 | 3.
6. Delete: none | "Always for figma.com…" as a separate footer button, "the link asked for it".
Confusion: "the link asked for it" — a link cannot ask; I guessed the link carried a space hint. "Always for figma.com…" — always what? It reads like a third destination.
### 21-route-conflict/d · quiet `explicit` · task `cross-profile`
1. For: a question over Figma: which space should this link open in | the same question over Gmail; two saved rules both claim the link.
2. Press: "Halden onboarding · Studio Profile" | "Lisbon move · Personal Profile" (the first row; nothing says which rule wins).
3. Heaviest: the dialog | the dialog.
4. Squint: 2 | 2.
5. Rate: 3 | 3. The "quiet" state is itself a dialog, so this view never rests.
6. Delete: "Profile" twice, "Halden onboarding redesign keeps this page here" | "Profile" twice, "2026" on one date but not the other.
Confusion: "Halden onboarding redesign keeps this page here" — a Project holds a page? I did not know a Project could pin a site. Two rows both say "Your rule"; the dialog never says why it is asking.
### 22-external-link/d · quiet `default` · task `cue`
1. For: a link I clicked in Calendar opened in a small floating Dunton window | the same window, now asking me to choose a space for calendar links.
2. Press: "Open as a tab" | "Keep using General" (to make it go away).
3. Heaviest: the pink-outlined "From Calendar · General · Studio Profile · no rule for calendar.google.com" line; it reads like an error | the same line plus the three-button row.
4. Squint: 3 | 4.
5. Rate: 3 | 4. Three buttons, two with "…", a "▾", "Open as a tab" and "×" in one small card; I scan twice.
6. Delete: the pink outline, "no rule for calendar.google.com" | "Dunton doesn't guess from the page.", "Open once in…", the pink outline.
Confusion: "Keep using General" — does it save a rule or only close the note? "Open once in…" and the "▾" on the route line look like two doors to the same choice. "General" reads as a plain word before I saw it was a space name. The aria calls this a "Glance"; the screen never uses that word.
### 23-route-announce/a · quiet `expired` · task `cross`
1. For: Gmail at rest; the note has already gone | the same one-line note as 20-routeplan/a.
2. Press: an email row | Undo.
3. Heaviest: the tab strip | the Figma page.
4. Squint: 2 | 3.
5. Rate: 2 | 3.
6. Delete: none | "from General · Personal", "from 3 Oct", "Change…".
Confusion: same as 20-routeplan/a. The quiet state is the best moment in the group: the note left on its own.
### 23-route-announce/d · quiet `cross` · task `paused`
1. For: the Confluence bubble from 20-routeplan/d | a small bubble: "Rule paused · Links to halden.atlassian.net now open where you click them."
2. Press: Undo | nothing; Undo only if I paused by mistake.
3. Heaviest: the bubble over the page title | the bubble, still over the page title.
4. Squint: 3 | 3.
5. Rate: 3 | 2.
6. Delete: the second "Profile", "You were in …", the overlap | none.
Confusion: the aria live text for `paused` says "Halden's window came forward" while the screen says "Rule paused"; a screen-reader user hears a different event.
### 24-route-rules/a · quiet `empty` · task `list`
1. For: a settings page about where links open; no rules yet | the same page with rules grouped by space.
2. Press: "Change" | the "figma.com" row.
3. Heaviest: the "Test a link" box top right | the four coloured group headings.
4. Squint: 1 | 3.
5. Rate: 3 | 3. Rated 3 not 2 because I decoded the default sentence twice.
6. Delete: "Same as default", "Every rule is a sentence you can pause or delete." | "opens here" on every row, "never used yet".
Confusion: "Links from other apps open as a glance in General of the Profile I used last" — one sentence, three nouns I had to place. "opens here" — here is a settings page, not a space. "github.com" sits under Halden onboarding and "github.com/tokio-rs" under Async runtime; nothing says which wins. The aria "More for github.com" on the tokio-rs row names the wrong site.
## Verdicts
- **20-routeplan**: ship **d** after named fixes (bubble must not cover the page heading; drop the second "Profile"; shorten the "You were in" line). a is also fine after fixes; its strip never covers content but its sentence is the harder read.
- **21-route-conflict**: ship **d** after named fixes (say why two rules match and which wins; one date format; drop "Profile" twice). Refuse a as is: "Always for figma.com…" and "the link asked for it" each made me stop.
- **22-external-link** (d only): ship after named fixes (no pink outline; two buttons not three; say what "Keep using General" does).
- **23-route-announce**: ship **d** after the same bubble fixes as 20; a ship after fixes. Both are the same screens as 20-routeplan, which is good: one mechanism.
- **24-route-rules** (a only): ship after named fixes (rewrite the default sentence; replace "opens here" with the space name or drop it; show which rule wins when two match).
## Where the views disagree on the same thing
- The "remember my pick" control is three different things: 21/a a footer button "Always for figma.com…", 21/d a checkbox "Always use the space I pick for figma.com", 22/d a button "Always open calendar.google.com links in…". Pick one; the 21/d checkbox is the clearest.
- Profile naming: a-variants write "Halden onboarding · Studio"; d-variants write "Halden onboarding · Studio Profile". The same pair of words should read the same everywhere.
- Where a route note lives: a-variants use a status line under the toolbar; d-variants a bubble under the space button. Ship one, not both.
