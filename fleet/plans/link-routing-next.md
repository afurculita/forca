# Plan: link routing, round two (records, Links page, more automation)

Status: approved to build, 2026-12-17. All 7 steps built (LOCAL-371…377). Step 7: Arc's routes are looked for once and offered under "Needs you"; a space named in an unsure link's Slack channel, page title or address is suggested (switch "Space names"); a meeting whose name is short or names two projects asks first; the profile line says "the only one that has used this site"; a new rule files the Unsorted links it fits, with one receipt and Undo. Step 6 adds three sure clues: preview deploys (Vercel, Netlify, Cloudflare Pages; by PR number or branch), task links (Linear, Asana, Jira, Forca tasks linked to a workspace) and sign-in returns (to the one workspace with that site open; the screen's workspace or the newest tab breaks a tie). Try a link also names the meeting project a call link opens. The Links page replaced drag-to-reorder with "Put first" on a rule an earlier rule always beats; Import from Arc sits in its header; "Where the last link went" is gone (saved choices become "Workspace on screen"). A rule accepted with Yes is a learned rule too: it ranks below sure clues and turns off after a move against it. Follows `link-routing.md` (steps 1–7, all built).

Source: a two-round review by Fable and Astra of the built feature, the settings screenshots, our
design system (`dunton/DESIGN.md`) and the Memory page redesign (`src/renderer/src/fleet/memory-page/`).
They agreed on almost all of it; the open points are listed at the end.

## What is wrong today

- The chip is the only record of a landing. After about 6 seconds, Undo, Move and the reason are
  gone. The plan's "Why did this open here?" tab menu was never built.
- An unsure link sent to Unsorted gives no feedback on screen.
- Every unknown link shows "Opened here · No rule or clue matched". It nags.
- Teaching is slow. A drag to another space teaches nothing. A rule is offered only on the second
  same move, in a second toast.
- Move lists only the 5 most recent workspaces.
- Settings › Links is one long form: 11 clue switches, rules, Try a link and the Arc import. It
  never shows what Forca knows about your own projects.
- Moves are saved, but `routeLink` never reads them ("what you did before").
- Not built: the "rules for links inside Forca" switch; sign-in returns, task links, preview deploys.

## Settings and the Links page

Settings keeps only real choices. Rich management moves to a **Links page**, built on the Memory
page's shell: one scrolling list, sticky foldable sections, no tabs.

```
SETTINGS › LINKS
  Rules and recent links                      [Open Links →]
  Unsure links go to   (On screen | Unsorted | Link window)
  Land quietly                                        [off]
  Ask Haiku about unsure links                        [off]
  ▸ Open in their apps     Zoom · Figma · Slack · Meet
  ▸ What Forca uses        sender app · profile · meetings ·
                           short links · learn from moves

LINKS PAGE                    [ Paste a link to check it  ]
  ▾ NEEDS YOU · 3   Unsorted links, Arc's routes, broken rules
  ▾ RECENT    ● acme · main   PR #3 · from Slack   Why  Move  Undo
  ▾ ACME      Forca knows: repo, localhost:5173, 2 PRs
              Rules: linear.app/acme   Learned · used 14×
              + Paste a link to add a rule
  ▸ PAYMENTS   ▸ OUTSIDE FORCA
```

- "Where the last link went" is cut: nobody can predict it. Technical switches fold away; their
  saved values stay.
- Rules are shown by space, with use counts. Explicit order stays (`firstMatchingRule`); a row
  says when one rule hides another.
- Try a link becomes the page's top box, uses the real landing pipeline (profile, meeting), and
  lights up the rule or fact that decided.
- Look: Dunton's rules, not its fonts or colours. A receipt, verbs that name the place ("Show
  acme"), toggle chips, mono counts, no box in box, no edge bars. Each space keeps its own colour
  from the existing theme tokens (`huecode/forca-look.css`).

## Automation line

Forca decides alone:

- Sure clues, as today.
- After two same moves on separate arrivals, for a narrow match only (a team path like
  `linear.app/acme` or a Slack channel, never a bare host), Forca makes the rule itself:
  "Learned: linear.app/acme → Acme · Undo". A learned rule ranks below sure clues and turns off
  after one move against it.
- When a new rule fits a waiting Unsorted link, Forca moves it there, logged, with Undo.
- Arc's routes are found once at start and offered under "Needs you" (Arc ends 22 Dec).

Stays a suggestion: Haiku; a local name match (a Slack channel, page title or address naming a
space); "Last time you moved this to Acme"; bare-host rules; a meeting whose name is unclear
(two matches, or a space name under 4 letters).

Also: late Undo never closes a page you used since it landed; old Unsorted rows are archived, not
dropped (today the list keeps 30); quiet counts clear per page; the profile line says "the only
profile that has used this site".

## Build order (each step works alone)

1. **Landing record (M).** Save each landing (page, sender, place, reason, time, tab, whether the
   tab is new). "Why here?" in the tab menu shows the reason with Move. Undo and Move keep working
   after the chip goes, from the record. Undo never closes a page you used since it landed.
2. **Quieter, clearer chips (S).** Unsorted shows a chip ("Kept in Unsorted · Open here · Move").
   Plain unknown links show no chip. Quiet counts clear per page.
3. **Learning without asking (M).** Narrow learned rules make themselves after two same moves, with
   a receipt and Undo; learned rules run after sure clues and turn off after one move against them.
   Tab drags to another space teach too.
4. **Links page and slim Settings (L).** The page above; Settings shrinks to the rows above.
5. **Full Move picker (M).** Search across all spaces and workspaces, recent first.
6. **More sure clues (L).** Sign-in returns, task links, preview deploys; Try a link on the real
   pipeline.
7. **Small automation (S–M).** Arc row in "Needs you", local name match as a suggestion, meeting
   and profile fixes, Unsorted files itself when a rule fits.

## Decisions (founder, 2026-12-17)

- Learned rules without asking (step 3): yes, for narrow matches only, as above. This replaces
  `link-routing.md`'s "It never makes a rule silently".
- No chip on plain unknown links (step 2): yes. Teaching moves to the tab's "Why did this open
  here?".
