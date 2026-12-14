# Signature identity experiments

Opened 2026-10-23. The founder saw [ardia.dev](https://ardia.dev/) and wanted Dunton to feel just as original, without copying it. Six agents brainstormed in parallel: governing metaphors, browser UI, Steward and trust, material and motion, delight moments, and a contrarian review. This note keeps their ideas. Five identities were then built as clickable prototypes so the founder can choose at the end.

- Prototypes: [`19-identity-prototypes/`](19-identity-prototypes/) (open `index.html`).
- The Ardia study itself: [`docs/designs-i-like/ardia/`](../../../../docs/designs-i-like/ardia/README.md) in the monorepo.
- Nothing here is decided. The founder will pick a site identity at the end.

**Scope: the marketing site only** (founder, 2026-10-23). Dunton Browser has its own design, different from the site, and it does not change. The product UI keeps following [`DESIGN.md`](../../DESIGN.md). When the site shows the product, it shows it in the product's own design. Browser ideas below are kept as a parked list and are not applied.

## What made Ardia work (the lessons, not the look)

1. One governing metaphor the whole page acts out (scroll = one day).
2. One physical material on every surface (oil paint).
3. A hero toy that *is* the metaphor (drag the sun).
4. The real product embedded, not a screenshot.
5. Small rewards for curiosity, and honest numbers.

**Do not copy:** time-of-day skies, oil paint, torn paint edges, a draggable sun, find-the-animal games, sheep and meadows, condensed all-caps posters. The contrarian review added a sharper rule: copying Ardia's *structure* also counts. "Scroll moves through a stretch of time + a toy in the hero + one material everywhere" is Ardia's skeleton, even with a different skin.

**The test that survived every round:** does the idea *show* the product, or only *illustrate* it? Keep what shows it.

## The finding most agents reached on their own: a grammar of marks

Five of six agents, working separately, arrived at the same idea. It comes from real survey and print practice, and it maps exactly onto Dunton's trust rules.

| Mark | Means | Trust rule it shows |
| --- | --- | --- |
| **Pencil** (graphite, dashed, "Suggested") | Steward proposed it; it waits for you | Observation informs, never authorizes (F-02) |
| **Ink** (solid) | You committed it | The human's job becomes review (W-07) |
| **Magenta overprint** | New since you last looked | Continuity beats navigation (W-06) |
| **Stamp + receipt** | It was written; here is the proof | Every write produces a receipt |

On real survey sheets, magenta overprint is the ink for *what was added since the last survey*. That is why it fits so well. Every prototype uses this grammar in some form, so the founder compares *identities*, not trust models.

## The five identities being prototyped

All five use the same House Project data and the same demo interactions (accept or reject a suggestion, return after 23 days, close the session). Each also has a **colour-meaning switch** (see below). Note: the first build of each prototype also restyled the browser in its identity. That part is out of scope now (see Scope above).

| Identity | One line | Default colour meaning | Biggest risk |
| --- | --- | --- | --- |
| [**Field Sheet**](19-identity-prototypes/field-sheet.html) | A survey sheet you annotate over weeks. Hero: name a Project and its contour terrain draws itself | State | The survey look is left over from the capture-to-Notion wedge; maps stand for navigation, which the thesis says the browser stops being |
| [**Front Desk**](19-identity-prototypes/front-desk.html) | Each Project has a slot with its key and "while you were out" notes. Agents check keys out | Where | Hotel = short stays; a concierge can read as servile |
| [**Many Hands**](19-identity-prototypes/many-hands.html) | The quiet one. Almost no material; colour means who wrote it | Who | Screenshots look like a docs site |
| [**Overprint Press**](19-identity-prototypes/overprint-press.html) | Your work is the base plate; each Dunton zone prints on top as its own plate. Hero: switch plates off | Where (plate = zone) | Risograph look reads as a 2018 indie cliché unless the plates always mean something |
| [**Paper Theatre**](19-identity-prototypes/paper-theatre.html) | Each Project is a stage that stays set; tabs are actors. Review is "Standby cue 14 → Go / Hold" | State | Feels like a toy or make-believe for serious work |

Not prototyped, kept for later: **Core Sample** (Project history as layers you drill down through; proposals are loose sediment that hardens when approved), **Fold**, **Loom**, **Shadow Board**, and the contrarian's **Long Receipt** and **Press Run**.

## The colour-meaning experiment

The contrarian review asked: **what does colour mean?** In the product the answer is already fixed: [`DESIGN.md`](../../DESIGN.md) spends the five brights on zones (chrome magenta, tray teal, review sunflower, receipt coral, status violet), and that does not change. On the **site**, colour is free to mean something else. This experiment tests which meaning tells the site's story best.

| Meaning | Colour says | The other two meanings must use |
| --- | --- | --- |
| **State** | new / proposed / committed / written / running | labels and position for zones; a glyph per actor |
| **Where** | which zone of the UI you are in (today's rule) | line style and glyphs for state; labels for actors |
| **Who** | you, Steward, a source, another Profile | labels for zones; line style for state |

Every prototype has a switch (`data-colour="state|where|who"`) so all three can be tried in every identity. Every meaning is also carried by a text label or glyph, so no meaning depends on colour alone.

## Idea bank

Grouped by surface. Only the site ideas apply now. The browser, trust and in-product material groups are **parked**: they may inform how the product behaves later, but this experiment never changes the product's look.

### On the site
- **Name a Project → terrain.** A contour map generated from the Project's name. The same map appears when the visitor creates that Project in the browser. Three agents proposed this independently.
- **Hide Steward's layer.** A switch that removes everything Steward added, so the visitor sees exactly what it contributed.
- **"Away 23 days".** The House Project redraws; changes print on top in magenta.
- **Injection demo.** Visitors plant a trick instruction in a sandboxed page and watch Steward treat page text as data, not orders. It must name its limit honestly (ADR-0033: a hijacked Full-access Run can still read).
- **Open the vault.** The page turns into the plain files it would be saved as. The contrarian called it the best idea on the table.
- **The site remembers you.** Return visits mark what changed; a readable log shows the one thing stored, with Forget. Stored in the visitor's own browser only. No fake time slider, which would be Ardia's sun again.
- **Download receipt.** Version, size, notarized, sha256, and how to verify.

### Parked: in the browser (not applied; the browser keeps its design)
1. **Close the sheet.** Ending a session prints a receipt: what was kept, what Steward filed, what is still in pencil, and an editable **"Next:"** line. Idle close produces the same receipt without ceremony.
2. While you are away, Steward may write only in **pencil**.
3. **Overprint on return.** What changed prints in magenta with a `+` glyph, then turns to ink once seen. No counts, no badges; it retires after two entries.
4. You ink or erase the pencil rows (Enter / Delete), then work, then close again.

Around the loop:
- **Contour fingerprint.** Each Project's mark is a small terrain from its ID; ridges grow with resources between sessions, never during.
- **"Already in this Project."** The palette (`⌘T`) shows what the Project already knows before web results.
- **Overprint on the page.** Passages you captured get a faint dotted magenta underline; a "left off here" tick in the scrollbar.
- **Old tabs settle as level lines.** Idle Now-tabs compress into thin lines above the footer; hover fans them back out.
- **Saved splits.** "Quote A vs Quote B" becomes a named View in Kept.
- **Station switch.** Hold a key to step through Projects on a rail.
- **Back-sight.** A tab's history as a branching trail, not a line.

### Parked: Steward, review and trust in the product (the site may show them as demos)
- **Steward has no body.** No face, orb or mascot. Its work carries a small signature mark (a surveyor's benchmark arrow).
- **Two inks for source vs generated.** Sources in black; Steward's words in graphite with a dotted rule until accepted, then they "ink in". Citation pins jump to the captured source.
- **The Permit.** A Run's Grant shown as a filled-in card: what it reads, where it sends, which tab it may drive, when it ends. The safety floor is printed on the card. Full access needs press-and-hold.
- **Lease tag.** A tab an agent is driving wears a dashed frame and "Run 14 · until 15:30", with Revoke.
- **Ledger first.** A live Run is a list of requests (verb, target, allowed/asked/denied, receipt). A small traverse map is optional, never the only view.
- **Hold point.** When the safety floor triggers, the Run stops with the exact act and specific verbs ("Submit this once" / "Stop the Run"). Page text that led there is shown as data.
- **Honest undo on receipts.** "Can void until you close this Project" / "Can't void: sent to provider. See what was sent." Denied requests get receipts too.
- **Field notebook.** The observation log is the real file, shown with its path, plus "Left this device today: 0 bytes".
- **"Not surveyed".** Missing facts show as hatched blanks with "Capture a source" / "Ask Steward to look". Never a hedged guess.

### Material and motion (site; the in-chrome items are parked)
- **One spring for everything.** One spring constant drives needles in JS and is compiled into a CSS `linear()` easing, so site and browser move alike.
- **Texture shrinks with size.** Panels may carry paper and contours. The toolbar gets a faint tile. Anything under 20 px (tabs, favicons) gets none.
- **Each theme is a different paper.** Cream = offset survey sheet; Ink = lacquered instrument face; Paper = archival laid paper whose chain lines double as meridians.
- **Seeded, not random.** Terrain, stamp ink voids, rotations and confetti spin come from the Project or receipt ID, so the same work always makes the same marks.
- **Carbon copy.** Each receipt shows its duplicate with the plain-file path, e.g. `~/Dunton/kitchen-flooring/receipts/0142.md`.
- **Chad confetti.** The celebration is the receipt's punched-out holes, once per save peak.
- **Optional sound.** Four synthesized sounds (needle click, stamp thunk, printer tick, tear), off by default, only on writes the user caused.

### Moments
- **Set your datum** (first launch): one question, "Where does the work start?", creates a real folder and a true receipt. No tour.
- **Level** (empty inbox): "Level. Nothing needs you in Interviews / Acme prep · checked 09:41".
- **Field mode** (offline): lists the Projects that still work, with counts. No game.
- **Not on the map** (404): suggests the nearest real pages.
- **Restored** (after a crash): "Restored 14 tabs in 3 Projects · 0 writes lost."
- **Index contour** (100 sources): the one milestone that gets confetti; the Project icon gains a bold line for good.
- **Traverse closed** (archive): the outline draws shut and Dunton writes `as-built.md` (goal, decisions, sources, open questions).
- **Datum** (hidden): Option-click the version number to see the first thing you ever saved. Once a year, a recap card.

## Rules most agents agreed on

1. **Celebrate the human's choice, never the agent's output.** No confetti when a Run ends; confetti when you accept and save.
2. **Steward has no body.** Its presence is its marks.
3. **Every meaning has a non-colour twin**: a label, a line style or a glyph.
4. **Paper moves, ink stays.** Sheets and needles may spring; text and numbers never bounce or blur once they land.
5. **The page is the protagonist.** Signature motion lives in the sidebar, the receipt area and Project Home, never on the page during work.

## Rejected

| Idea | Why |
| --- | --- |
| A needle showing Steward's confidence | False precision; people approve "because it said 92" instead of reading the evidence |
| A Steward mascot or character | Agent mystique; breaks the "no body" rule |
| Streaks, points, scores | Punishes time away, the opposite of re-entry |
| Confetti when a Run finishes | Celebrates agent output before review |
| Tabs as a weather storm | A physics toy people play with once; shames the user about tabs; cannot exist in a calm browser |
| Map-grid navigation in the margins | Meaningless outside cartography |
| "Jump 3 weeks ahead" time slider | Ardia's sun slider again |
| A coloured pencil per Profile | Colour would carry two meanings at once |
| Find-the-hidden-contour games | Ardia's hidden-animal game again |

## Conflicts to settle (decide, do not blend)

1. **What colour means on the site**: state, where or who (the experiment above). In the product it stays zones.

No longer open, because they were about the browser's design, which stays as it is:

2. **Motion.** The sidebar-only chrome spec allows three verbs (Summon, Sink, Slide). DESIGN.md asks for springy overshoot, pop and confetti. Proposal: the sidebar stays three-verb; springs live only in the receipt area and the needle.
3. **Vellum vs opaque.** Proposals on a translucent vellum sheet vs DESIGN.md's "drafts sit on opaque surfaces". The material recipe stays opaque, but the owner should confirm.
4. **Halftone ageing vs "no gradients".** A dot screen is a gradient used as a technique; it needs a written exception or a no.
5. **Ink theme glow.** Any glow must stay on the needle and the stamp, or it becomes the "AI glow" DESIGN.md bans.

## How to choose

Look at each prototype and ask, in order:

1. **Does it show the product or only illustrate it?** (Hide Steward's layer, the vault and overprint *show*; scenery *illustrates*.)
2. **Does it frame the real product well**, showing the browser in its own design without clashing with it?
3. **Is it unmistakably Dunton** in one screenshot, and nothing like Ardia?
4. **Which colour meaning reads fastest** for a first-time user on the browser mock?
5. **Does it pass the BRAND.md check?** Colour, curiosity or possibility added; surprising but not chaotic; calm and in control; understandable without colour or motion.
