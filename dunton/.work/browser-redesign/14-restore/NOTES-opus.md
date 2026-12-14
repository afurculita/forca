# 14 · Working Set restore · Opus variants

## What the current design gets wrong

1. Every restore asks first. "Selection: restoration is always a deliberate choice" turns each morning's relaunch into a dialog, and all three Fable variants keep a sheet, palette or overview between the person and the page · Jakob (Chrome and Safari "continue where you left off" ask nothing) + Hick · sitemap "Required states → Selection".
2. Session restore and Working Set restore are drawn as one surface. They are not the same thing: one brings back browser-core Views, the other turns Runtime-owned Resource records into new Views. They fail in different ways and need different amounts of asking · Authority rule (two independent owners) · "State brief → Durable owner".
3. Exceptions are reported far from where they happen. A summary line says "Persona: form text not kept", but the person finds out when they open the Persona tab, and nothing is said there · Gestalt common region + Peak–End · "Complete / partial / blocked / failed".
4. A partial failure has no home once the dialog closes. "Retry individually" needs a place where the failed item keeps living · Zeigarnik + recognition over recall · "Recovery / next state: partial → name each failure → retry individually".
5. A 20-Resource Working Set has no shape beyond a flat list in a modal · Miller · sitemap "UX laws → Miller's Law".
6. Restoring three windows at once on a laptop hides two of them behind the first. "Each window returns to its own space" stays invisible unless the person can see which space and Profile each one is on · Identity before consequence · "State brief → Visible content".

My reading of the "deliberate choice" line, for the founder to accept or reject: session restore is chosen **once** (the launch setting "Continue where you left off", like Chrome's), said in a receipt, and undone with one key. A Working Set restore stays an explicit act every time, and D, E and F all keep it explicit.

Shared across D, E and F (one wording, so the founder compares mechanisms, not copy):
- Pages load only when opened.
- The lost Persona form text and the expired Linear sign-in are said plainly on the affected View.
- The locked Personal Profile holds its 3 Views. They never open on another Profile without an explicit, named action.
- When the Runtime is down, both verdicts are shown and session restore still works.
- Halden's Working Set is 8 Resources. Two were captured under Halden (client): one opens in Studio signed out, and MOB-88 is blocked by Halden Bank IT policy (browser core blocks it, the Runtime allows it). Each offers "Open in Halden SSO" as an explicit choice for that one item.
- The partial restore names three different reasons: the Onfido page moved (404), the live Thread did not open (reference kept, 18 messages safe), and MOB-88 was blocked by policy. It also lists the two Views that opened signed out.

## Variants

### D · Already back (`d-already-back.html`)
- Idea: launch asks nothing. All three windows come back on their own spaces and Profiles. The two exceptions ride on their tabs and speak inside the View when opened. One receipt under a toolbar button holds the facts and ⌘Z.
- Borrows from / beats:
  - Builds on Chrome "Continue where you left off", Firefox lazy tabs and Chrome's infobar.
  - Beats Chrome, which loses form text silently and never names each window's Profile.
  - Beats Fable A: no sheet before the page, because the frame is the receipt.
  - Working Set restore puts dashed "ghost tabs" in the tab strip, plus a grouped list in the restore page. It beats Fable C because you see the set where it will live, and failed items stay dashed in place for a retry.
- Fixes: 1, 2, 3, 4, 6.
- Trade-off: the tab strip holds about 12 ghosts before they get cramped, so for 20 Resources the page list carries the load. The zero-prompt launch depends on a launch setting chosen once. It also departs from the sitemap's "Selection" wording.
- Keys:
  - Launch: esc fold receipt · ⌘Z put back all · ⇧⌘T bring back · ⌘` next window · ⌃Tab next tab.
  - Working Set: ←→ pick · space or ⌫ keep/drop · ⌥1–3 placement · ↩ open · esc cancel.
  - Restoring: esc stop (opened Views stay). Partial: ↩ retry 2.
- States: launch (zero prompt) · Persona form text not kept · Personal Profile locked · Runtime unavailable · after undo · Working Set ghost tabs · restoring · partial (3 reasons + blocked + 2 signed out) · no Working Set. Linear's sign-in notice is live: click its tab.

### E · Waiting in its space (`e-waiting-in-its-space.html`)
- Idea: launch reopens only the window you were last in. Every other space keeps its Views waiting and brings them back, as you left them, the first time you enter it (⌃1–6 or the space button, which says "2 waiting"). A locked Profile is met at that space's door, not at launch.
- Borrows from / beats:
  - Builds on Arc spaces, Edge workspaces and Safari compact tabs. Glass on the toolbar and switcher.
  - Beats Chrome, which piles three windows onto a laptop.
  - Beats Fable A and C: you never sort windows you are not about to use.
  - Working Set restore happens when you enter an empty Project space. The page itself is the Working Set: six tiles you recognise (Fable C's recognition, at UI scale), with only the two cross-Profile Resources in words.
- Fixes: 1, 2, 3, 6.
- Trade-off: two windows are not visible at launch. People who expect all three back must learn "waiting". The receipt says it, and ⌥⌘↩ brings all back now. It leans less on Jakob than D.
- Keys:
  - Spaces: ⌃1–⌃6 enter a space · ↑↓ ↩ in the switcher · ⌥⌘↩ all spaces now · ⌘Z put back this space · ⇧⌘T bring back.
  - Working Set: ←→ tiles · space drop · ⌥1–3 placement · ↩ open · esc stop.
  - Door: ↩ unlock.
- States: launch (only this window) · spaces with Views waiting · Linear sign in again · entering a locked Profile's space (door) · Runtime unavailable · after undo · Working Set in an empty space · partial · no Working Set. General coming back on entry is live: press ⌃1.

### F · Ink in place (`f-ink-in-place.html`)
- Idea: the page you were on is back at once. The rest of last night sits as dashed rows in the Views list, exactly where those Views will live. ↩ inks them in place, and ⌘Z turns them back into dashed rows. A Project's Working Set uses the same fold, and the focused record shows as a safe summary in the content area.
- Borrows from / beats:
  - Builds on Edge vertical tabs, Arc's archive and Firefox about:sessionrestore.
  - Beats Fable B: the same checklist power, but never a dialog. The list is the destination, so selection and result happen in one place.
  - Undo is lossless and visible.
- Fixes: 1 (one key, not zero), 2, 3, 4, 5, 6.
- Trade-off: one keystroke, not zero. The fold takes list space until you ink or fold it. A vertical frame leans less on Jakob than D's tab strip.
- Keys:
  - Last night: ↩ bring back the kept rows · ↑↓ move · space drop one · click a row to open just that one · esc later (it stays as "last night · N waiting"; ⇧⌘T reopens it) · ⌘Z put back.
  - Working Set: ⌥1–3 placement. Partial: ↑↓ read why · R retry one · ↩ retry 2.
- States: launch · partial pick (2 dropped) · inking in (restoring) · back (receipt + Persona form text) · Personal Profile locked · Runtime unavailable · Working Set with the blocked item focused · partial · no Working Set.

## My pick

**D** should win, and it is my pick across all six (A–F). It is the only one where the browser simply opens: the common case costs zero keys and zero reading. Everything else uses habits people already have: tab strip, address bar, infobar, ⌘Z and ⇧⌘T. The honesty moves to where it is needed: on the Persona tab, on the Linear tab, and in one receipt that names each window's space and Profile. D should steal four ideas:
- **F's lossless undo:** "put back" turns Views into dashed tabs, not gone. F's vertical fold should also take over for Working Sets above about 12 (Miller).
- **E's door:** bringing the Lisbon window forward while Personal is locked shows E's full-height Profile door, not just a receipt row.
- **Fable A's "not coming back" line** in the receipt.
- **Fable C's recognition tiles** on the Working Set page.
