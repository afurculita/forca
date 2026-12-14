# Build round: UX fixes + Places (2026-11-05)

Two builders work **at the same time** in `/Users/afurculita/Developer/dunton/.work/shape-presets/place-prototype/`.
The founder wants to see the fixes and the Places decisions working in the prototype.

## Read first (only these)

- `review/ux2/merged.md`: the ranked fixes, the settled conflicts K1–K6, owners U and P. Do not reopen K1–K6.
- `/Users/afurculita/Developer/dunton/docs/decisions/LOG.md`: the `### 2026-11-05` section (Places) and
  the banned words in the 2026-11-04 section. Grep, don't read whole.
- `/Users/afurculita/Developer/dunton/.work/strawberry-study/synthesis.md` (P only): the steals, in detail.
- `index.html` starts with a section map. Read by offset, never whole. Extension points: `hook(name, fn)`
  with view, side, menu, sheet, overlay, siteMenu, sugg, project, key, after, toolbar, browserMenu, space;
  `ACT`, `TOASTS`, `STEPS.push({id,g,t,s,go})`. Classic scripts share one global scope: never reassign
  core functions; extend through hooks.

## File ownership (hard rule)

- **Builder U** owns `index.html` (except the `openProjectPage` function), `onboarding.js`, `harbour-art.js`,
  `more/{spaces,settings,setup,palette,pageactions,helpers,pages,walk}.*`.
- **Builder P** owns `more/{library,runs,parts}.*`, the `openProjectPage` function in `index.html`, and new
  files `more/places.js` + `more/places.css`. P adds its `<script>`/`<link>` tags in one edit at the end of
  the existing `more/` tags, re-reading those lines just before.
- If you need a change in the other builder's file, use a hook. If no hook fits, do the smallest possible
  edit, re-read just before it, and name it in your report.
- `onboarding.js` changed on disk after the last review. Take the file as it is now.

## Builder U: merged items

2, 3, 4, 5, 6, 7, 8, 9 (menus, sheets, lock switches), 10 (toast system, kits), 11, 15 (suggestions,
Settings Run-colour preview), 16, 17, 18 (shell, menus), the U parts of 1 (⌘K finds Projects; the
Make-a-plain-space sheet, K5), K1, K3, K4, K5, K6, and the Words list.
Also from the Places decisions: in Settings › Agent Runs add a switch **"Review today's notes overnight"**, off
by default, line: "On this Mac, at night. It only proposes Instructions; nothing changes until you Adopt."
It sets `S.overnight` (per Profile, as item 6 says). P shows it on the Runs page.
Keep the `menu` and `side` hooks working: P adds the Places rows through them.

## Builder P: merged items + Places

Merged: 1 (Library › Projects chip, "Open its page", "Put it in a space…"), 9 (Run start, Run progress),
10 (Instructions "Show dismissed", Connection removal Undo), 12, 13, 14, 15 (Run bar), 18 (Project rows),
"Made by Runs".

Places (founder decisions, 2026-11-05):
1. **Place pages with an address:** `dunton://chats`, `dunton://runs`, `dunton://skills`, `dunton://files`,
   each opening as a tab. Listed across the Profile; filter "This Project" when you are in one.
   Each starts with one line that explains it ("Skills are steps Dunton learned from you and can repeat.").
2. **Earned rows:** in Vertical tabs and Sidebar only, a place shows as a row (with a count) only once it
   holds something. An empty Profile looks exactly like today. Tab strip and One row: the places are a
   section of the space-label menu and appear in ⌘K. Use the `side` and `menu` hooks.
3. **Pins by choice:** any place can be pinned into the two slots by its address ("Pin to the sidebar" on the
   place page). Reuse the existing pins mechanism; read it first.
4. **Chats and Skills at Profile level:** a plain space can ask and save Skills; they show with the Profile
   name as their scope. Scheduled Runs stay in a Project.
5. **Project page, three lines:** at most three lines in the person's own words (from that Project's own
   things), with "Not these". Project page only, never a plain space or ⌘T. Never "I", never a name.
6. **Scope card** beside every chat and every Run: Answered from (Knowledge, Files) · Could reach
   (Connections, each with "Take back") · Folder · Ran on (this Mac / a service) · Mode (Ask / Full access) ·
   Cost (only with a paid service). No upsell.
7. **Waiting for you:** a Run in Ask mode stopped at a question shows a dot on the space label and a
   "Waiting for you" filter in Chats and Runs. "Needs an answer" and "Needs your approval" are separate.
8. **Run results come back as chats:** a finished Run lands as an unread chat in its Project's Chats.
9. **A Scheduled Run is one sentence:** "Every weekday at 9, summarise what Deqo logged overnight." The
   sentence is the card. Runs page: Upcoming, History (each with its receipt), Paused. Typing such a sentence
   in Ask offers "Make this a Scheduled Run" (with Agent Runs off, the card that says how to turn it on).
   When `S.overnight` is on, "Review today's notes overnight" appears in Upcoming.
10. **Made shelf:** Library chip "Made by Runs"; each made file links back to the chat or Run and its sources.
Add guide steps (`STEPS.push`) so the founder can reach each Places moment in one click.

## Rules for both

- Plain English, short sentences. Banned on screen: AI, Steward, Persona, Agents (allowed: "Agent Runs",
  "Outside agents"), Thread/threads, Sweep, Connectors, magic, workspace, Reader mode, "tools" for setup items.
- Fictional names on `.example` domains only. No real organisation names.
- Warm editorial cream look; one magenta accent; lavender for Runs; no AI-UI tropes.
- Do not touch `.work/browser-redesign/*`, `scripts/ux`, TRACKER.md, competitors/. Do not commit. Do not
  edit `docs/decisions/LOG.md` (the main session logs).
- Scratch only in your own folder: U → `/private/tmp/claude-501/-Users-afurculita-Developer-workspace/669f078a-2f9a-4369-9078-9bef71cddd77/scratchpad/build-u/`,
  P → `.../scratchpad/build-p/`. Copy `scratchpad/drive-proto.cjs` there if useful. Run Playwright from
  `/Users/afurculita/Developer/dunton` so it resolves.

## Done means

- Every item you own is in, or named in your report as not done with the reason.
- Headless Playwright: all four layouts, light and dark, and 390×844 phone. No page errors, no sideways
  overflow, no banned words in rendered text. Look at the screenshots as 2×2 montages at 1960px and fix what
  looks off, once.
- The other builder's work still runs: reload after your last edit and click through the guide.
- Your final message is your report (you cannot write report files): what changed per item ID, what you did
  not do, any edit in the other builder's file, choices the founder should confirm. At most 600 words.

## CONTEXT ECONOMICS

Read big files by grep and offset, never whole. Batch independent tool calls. Don't re-read what is in your
context. Keep screenshots to montages. Stop when "done means" holds; don't polish past it.
