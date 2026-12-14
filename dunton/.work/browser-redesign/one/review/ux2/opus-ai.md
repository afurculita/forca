# UX review 2 · opus-ai · AI on (Answers + Agent Runs) and link routing, Sidebar layout

Area: 06/d, 16/d, 18/a, 19/a, 17d/d, 17e/a, 50/a, 51/d, 52/a, 53/d, 20/d, 21/d, 22/d, 23/d, 24/g.
Shots: `SCR=/private/tmp/claude-501/-Users-afurculita-Developer-workspace/3bcfa9b4-c940-4297-8725-86c4e9754c17/scratchpad/ux2/opus-ai`
(1440 at the root, 1024 in `w1024/`, first-afternoon walk in `walk/`). AI turned on with `ai=answers,acts`, Recommended picks.

## 1. Top problems, ranked by harm

**1. AI has no front door.** (frame, ⌘K; `walk/11-cmdk-ask.png`, `walk/walk4.cjs` output)
- Sees: ⌘K "ask" gives "Ask for Touch ID again…: Off". "summarize this page", "compare persona and onfido" and "knowledge" give only "Search Google". "run" gives "Agent Runs: On" and "Runs: On" (two names, one list). "threads" gives "Threads: On" and "Answers: On". The Browser menu has no AI item. The Project menu buries "Knowledge" and "Threads" under "Turn off AI in this Project" / "Turn off AI in Halden onboarding only".
- Hurts: AI is switched on, yet the first thing a person tries finds only switches to turn it off. In Dia, Arc Max and Chrome with Gemini, you type a question in the address bar and it gets answered (Jakob's law).
- Fix: when AI is on, ⌘K ends with two fixed rows, built like today's "Search Halden onboarding redesign · Tab": "Ask about this page" (Answers) and "Start a Run: “<typed text>”" (Runs, which opens 17d with step 1 filled in). "Threads", "Knowledge" and "Access you gave Runs" open by name. Settings rows say "Runs" only.
- Owner: `core/frame.js` (command bar). The views 06, 16, 17d and 52 register the commands.

**2. Dunton's own pages wear Claude's orange "C" icon.** (18/a, 19/a, 17d/d, 17e/a, 52/a, 24/g; e.g. `18-domains.a.available…png`, `52-lease-audit.a.none…png`)
- Sees: the tabs "Halden onboarding redesi…", "Connect a ChatGPT or Cla…", "Ask Dunton", "Record: Halden onboardi…", "Access you gave Runs" and "Where links open" all show the same orange C as the claude.ai Thread "KYC vendor comparison".
- Hurts: a person cannot tell a Dunton page from a Claude chat. Worse, the icon says Claude owns your Knowledge, your Run log and your access record. That is false, and on a trust page it is harmful. Safari and Chrome give internal pages their own glyph.
- Fix: one neutral Dunton glyph per page kind: book = Knowledge, shield = Access, branch = Where links open, play = Run, list = Record. Use plain ink, no letter tile.
- Owner: `core/frame.js`, the tab icon for Dunton pages. I did not find the exact line.

**3. The Project row is an unlabeled compass.** (frame, sidebar; `walk/01-open.png`, `17e-health.a.quiet…png`, `24-route-rules.g.list…png`)
- Sees: at default level, the row under "Studio · Halden onboarding" shows only a compass and "···". At Standard it reads "Halden onboarding red…". When it does read, three near-identical names stack up: space "Halden onboarding", Project "Halden onboarding red…" and tab "Halden onboarding redesi…".
- Hurts: an empty row looks broken, and nothing says that this is where AI lives. Also, the screen-reader label says "Halden onboarding · Studio" while the screen says "Studio · Halden onboarding". § 4 wants Profile first.
- Fix: always show the Project name and cut it in the middle ("Halden on…redesign"). Use the § 4 order in the label.
- Owner: `core/frame.js` (sidebar layout).

**4. One idea, three drawings: the Run log and Knowledge.** (52/a active, 53/d, 17e/a; 16/d, 18/a, 19/a)
- Sees, Run log: 52 shows time on the left, "Sent a form on…", "Not allowed". The 53 panel is titled "What Runs can use" but lists "What it did", with time on the right, icons, "Sent the form on…" and "Refused opening…". 17e shows ruled rows like "Saving decision Use passkeys… · waiting for Dunton to confirm".
- Sees, Knowledge: a right panel (16), a page with scope chips "This Project · Design team · Tessellate (company) · All" (18), and a page with "Sources · Conversations" (19). 18 and 19 share the H1 "Halden onboarding redesign · Knowledge".
- Hurts: same thing, different look means relearning each time (Jakob's law, internal). It makes the product feel stitched together, not designed.
- Fix: one log row (time · verb · object · outcome), used by 52, 53 and 17e. Retitle the 53 panel "What this Run did". One Knowledge page with sections Waiting · Kept · Sources · From teams: 18's chips and 19's Sources become sections of it. The 16 panel is the short form of the same list.
- Owner: `runs-leases.a.js`/`.d.js`, `project-ops.a.js`, `threads-knowledge.a.js`/`.d.js`.

**5. Run signals pile up and fight the sidebar.** (50/a restricted, 52/a, 53/d; `50-run-context.a.restricted…png`, `w1024/50-…png`)
- Sees, for one fact ("a Run can act in this tab"):
  - a hatched lavender address field;
  - a hatched tab row whose badge cuts the title to "Pricing · P… Run has access" (at 1024: "Pricing… Run has acc…");
  - a hatched banner that floats above the card and stops at 1040 px (52 and 50; in 53 it runs full width over the panel);
  - a dashed hatched border around the whole page.
  The Run window (50 disposable) says "Run" three times: a dashed "Run" chip, "▷ Run: S…" and the banner "Run Summarize…".
- Hurts: four signals is noise, so the signal stops meaning anything. Stripes behind text make it harder to read. Dia's agent mode uses one edge and one bar.
- Fix: keep the dashed page edge. Put one plain-tint banner inside the top of the card, full card width. In the tab row, show the hatch glyph only, so the title keeps its width. Drop the hatched address field and the "Run" chip.
- Owner: `core/frame.css` and `runs-leases.a.js`/`.d.js`.

**6. The grant choice hides which option is chosen.** (51/d requested, 17d/d grant; `51-lease-grant.d.requested…png`, `17d-run-review.d.grant…png`)
- Sees: "[Read and fill][Also send]". "Also send" is checked (per the accessibility tree), but it looks like a white raised button beside a tinted "Read and fill". Most people read the tinted one as selected. 51 has no primary: "Don't allow" and "Allow 30 minutes" carry equal weight. The labels "on [1 tab ▾]" and "for [30 minutes ▾]" are sentence fragments. The prompt sits in the middle of the page, far from the "Run asks" badge in the sidebar.
- Hurts: this is the one choice that lets software send forms in your name, and the default is the riskier option (founder's call, 2026-10-30), so it must be impossible to misread. Chrome anchors permission prompts to their source.
- Fix: two radio rows with a check mark: "Read and fill only" / "Read, fill and send". Make "Allow 30 minutes" the primary button. In the sidebar layout, anchor the prompt to the top-left of the card next to the requesting tab, with its tail on the tab row. Use the same control in 17d.
- Owner: `runs-leases.d.js`, `project-ops.d.js`.

**7. The Glance from another app is drawn for a tab strip.** (22/d cue; `22-external-link.d.cue…png`, `w1024/22-…png`)
- Sees: a white "Google Calendar" sheet slides over the sidebar at x = 96 and cuts tab names ("Onboardi", "Pricing · F"). "Google Calendar" appears twice. Then three rows of chrome come before any content:
  - the URL with "Open as tab";
  - "From Calendar · Studio · General · no rule for calendar.google.com · Change ▾";
  - "Links from other apps open in General until you pick a space…", then "Open in another space…", a checkbox and "Hide this tip".
  "Change ▾" and "Open in another space…" do the same thing.
- Hurts: it looks broken. It is heavy, and the person sees two controls for one choice (Hick's law).
- Fix: drop the fake source sheet, or draw it as a separate offset macOS window. Use two rows: the URL plus "Open as tab", then the space button "Studio · General ▾" (that is the change control) and the checkbox. Put the tip in that button's menu.
- Owner: `routing.d.js`/`.css`.

**8. The route bubble covers the page title and points at nothing.** (20/d rule, 23/d cross; `20-routeplan.d.rule…png`)
- Sees: "Opened in Halden · Halden SSO / Your rule for halden.atlassian.net [Undo] [Change rule ▾]" sits on top of the H1 "…compliance notes". Its tail points between the space row and the blank Project row.
- Hurts: it breaks the § 4 rule "Bubble under the space button; never over the page title", and it hides what you came to read.
- Fix: in the sidebar layout, show it as an inline row inside the sidebar, right under the space row. It pushes the tabs down for about 6 s. Arc shows its notices the same way. The 23 "Rule paused" bubble does the same.
- Owner: `routing.d.js`, plus an anchor slot in `core/frame.js`.

**9. 21/d asks without saying why.** (`21-route-conflict.d.cross-profile…png`)
- Sees: "Where should this link open? … Neither wins on its own." The two choices are buttons that look like plain text. The dialog does not say where the click came from.
- Hurts: "Neither wins" is jargon. Choices that do not look clickable make people hesitate.
- Fix: "From Gmail. Two of your rules match docs.google.com/spreadsheets. Pick one:". Draw the choices as rows with a hover fill and "Open here ›". Keep the checkbox and "Don't open".
- Owner: `routing.d.js`.

**10. Rulers and underlined magenta links all over the AI pages.** (17d/d, 17e/a, 19/a consent, 52/a)
- Sees: lines between 17d's steps, a rule under every 17e row, two full-width rules in 19 consent, and rules between 52's "Before" items. These are underlined magenta: "Halden onboarding redesign", "Change", "Open", "More…", "Change in Settings" and "Pricing · Persona".
- Hurts: it breaks the divider ban. The underlines compete with the one magenta primary button. The 06 and 16 panels look calm because they use space instead.
- Fix: remove the rules and use an 8/16/24 spacing rhythm. Links become ink with an underline on hover. Magenta goes only on the primary button.
- Owner: `core/pages.css`, `project-ops.*.css`, `threads-knowledge.a.css`.

**11. Rows explain their buttons in prose.** (18/a result, 19/a bound)
- Sees: "Pin follows Design team: it tells you when a new version is out. Keep a copy makes it this Project's own; it stops following.", then four equal buttons: Open · Pin version 4 · Keep a copy in this Project · Suggest a correction. "Now: version 4 is available (you pinned v3)".
- Hurts: a manual is needed to choose. That is a sign the buttons are wrong.
- Fix: one primary, "Use version 4". "Keep my own copy" and "Suggest a correction" go in "···", each with a one-line subtitle in the menu. "Open" is the row click.
- Owner: `threads-knowledge.a.js`.

**12. Wording drifts on the Run pages.** (17d/d, 52/a, 17e/a, Project menu)
- 17d says "Ask Dunton" (tab and H1), "Agent Runs ▾", "This run sees", "Start this run?" and "Start run". The placeholder says "Nothing runs until you press Start".
- 52 "Before" titles rows by code: "Run r-409". § 4 says codes only in the log.
- 17e: "1 waits for Dunton to confirm". Who is Dunton, if not me?
- The Project menu shows "AI in this Project · From Profile" (§ 4: "From Studio") and a bare "Just a browser" label.
- Fix: H1 "New Run", then the task once typed. Use "Run" capitalised and "Runs" everywhere. The placeholder says "press Start run". Title rows by task ("Compare Persona and Onfido pricing"), with the code in the details. Change 17e to "waiting for you to confirm" or say what blocks it.
- Owner: `project-ops.d.js`, `project-ops.a.js`, `runs-leases.a.js`, `core/frame.js` (menu).

**13. Threads: tab or nav row, and repeated sign-in rows.** (06/d; `06-threads.d.thread-in-the-project-rail…png`, `06-threads.d.open-active…png`)
- Sees: a Thread tab has two icons (the C favicon and a chat glyph), which costs title room in a 248 px column. "Threads" opens as a tab (06) or sits as a nav row under the Project (18/19). "Waiting for you · 3" lists three rows of "Claude asks you to sign in" / "ChatGPT asks you to sign in". The provider tiles are grey "C" and "G", and "G" reads as Google.
- Fix: one home for the list (the panel, opened by name from ⌘K). One row per provider: "Sign in to Claude · 2 Threads waiting". Real provider glyphs. One icon per tab.
- Owner: `threads-knowledge.d.js`, `core/frame.js`.

## 2. Three big moves

1. **One front door and one Project block.** The address field does three things: it searches, it asks (Answers) and it starts a Run. The sidebar gets a fixed Project block under the space row: the name; Threads, Knowledge and Runs with live counts; and a waiting badge. It is the same in every view, so a person always knows where AI lives and how to stop it. (Problems 1, 3, 13.)
2. **One page grammar for every Dunton page.** All internal pages share one template:
   - a Dunton icon in the tab;
   - an H1 that names the thing;
   - one status sentence;
   - sections separated by space, never rules;
   - one log-row component and one decision-row component, each with one primary and the rest in "···".
   Knowledge, Record, Access and Where links open then feel made by one hand. (Problems 2, 4, 10, 11.)
3. **Sidebar-first transients and one signal per surface.** Every notice about a tab or space sits next to that row in the sidebar: the route bubble, the grant prompt, the sign-in wait and the "about to send" countdown. A page card shows at most one Run signal (its edge). Banners live inside the card at full width. Nothing slides over the sidebar. (Problems 5, 6, 7, 8.)

## 3. Keep

- **16/d keep sheet**: "From · What's kept · Saves on this Mac, in this Project only. Nothing is sent." with one magenta "Keep page". It is honest, short and decisive. (Match § 4 "Stays on this Mac until you send it".)
- **The plain trust sentences in 50/52/53**: "You are watching. Your clicks do nothing here."; "No Run has access to your tabs right now. Runs ask you each time; nothing is remembered."; the cross-tab banner "…will send the form in 10 seconds · Don't send", which you can see from any tab. That last one is the best safety moment in the product.
- **24/g "Where links open"**: rules grouped by "Profile · space", with quiet status on the right ("Paused", "Ask each time"). Also 23/d's "Rule paused · Links to halden.atlassian.net now open where you click them · Undo". Calm and Safari-grade. Only add site icons, and make "Add a rule" and "Test a link" look like buttons.
