# Dunton Browser: everyday views redesign brief

Founder, 2026-10-27: "Review the designs of Dunton Browser. Take each view and design better UIs with better UX.
I need the best UX in the industry." Scope is the eight everyday views below. Every earlier pick is **open again**
(sidebar-only frame, provenance stack, summoned palette with no address bar, no New Tab Page). The founder chooses
from real alternatives, so each view gets **six genuinely different variants** from two agents:

| Wave | Model | Files | Territory |
| --- | --- | --- | --- |
| 1 | Fable | `a-*.html`, `b-*.html`, `c-*.html` + `NOTES-fable.md` | **Evolve.** Take the founder's earlier picks (sidebar-only frame, provenance stack, summoned palette) and make them the best they can be. At least one of the three may be bold. |
| 2 | Opus | `d-*.html`, `e-*.html`, `f-*.html` + `NOTES-opus.md` | **Challenge.** Read `NOTES-fable.md` first. Draw three concepts that differ from all of Fable's: other frames (top tab strip + address bar, hybrid, Safari-style compact, …) or other mechanisms. Beat Fable where you can. |

## The views

| Folder | Sitemap page | Open challenges (in `_challenges.md`) | Industry bar to beat (study, then do better) |
| --- | --- | --- | --- |
| `02-frame/` | 02 Browser chrome anatomy | B1 shell, B2 identity, B3 command, B10 lease, B16 Thread tabs, B17 workbench presence | Arc sidebar, Safari compact tabs, Chrome, Edge vertical tabs, Zen, Vivaldi, Dia |
| `03-home/` | 03 New Tab Project Home | B4 switcher, B21 vault (light touch) | Safari Start Page, Arc space home, Chrome NTP, Things "Today", Linear Inbox |
| `07-command/` | 07 Knowledge-aware command box | B3 command, B18 intake, B21 (light) | Raycast, Arc command bar, Linear ⌘K, Chrome omnibox, Spotlight, Superhuman |
| `10-switcher/` | 10 Project switcher | B2, B3, B4 | Arc space switching, macOS ⌘Tab, Slack workspaces, VS Code recent projects |
| `11-spaces/` | 11 Browsing spaces and Profile management | B2 identity | Arc spaces + profiles, Chrome profile picker, Firefox containers, Edge workspaces, 1Password vaults |
| `14-restore/` | 14 Working Set restore | (none listed: you define the mechanism) | Chrome/Firefox session restore, Safari reopen, Arc archive, Edge collections, Tab Stash |
| `15-splits/` | 15 Splits and layout | B11 split controls | Arc split view, Chrome split view, Edge split screen, Vivaldi tiling, macOS tiling, VS Code editor groups |
| `17-workbench/` | 17 Project workbench copilot | B17, B18, B19, B20, B21 | Dia sidebar chat, Perplexity Spaces, Linear project page, Notion, Cursor, Things project |

Sitemap pages live in `apps/dunton/docs/sitemap/browser/`. Your page's `## Claude Design prompt` section is input,
not law: it may carry old picks you are allowed to overturn. What you may **not** change: authority, identity,
storage tier and recovery behaviour the page states (see "Hard rules").

## Read first (and only this)

All paths from `apps/dunton/`:

1. This brief, then `.work/browser-redesign/kit/data.js` (the one sample world; use it verbatim).
2. Your sitemap page (whole; 115–205 lines).
3. `docs/sitemap/browser/_design-context.md` lines 70–168 (object language, authority, recovery, accessibility floor).
4. `docs/sitemap/browser/_challenges.md`: only your challenges' sections (`grep -n "^## B" …` then offset+limit).
5. `DESIGN.md` lines 287–610 (overview, colours, type, layout, depth, shapes, components, do's/don'ts, voice,
   interaction grammar). The frontmatter above line 287 repeats the tokens; skip it.
6. `docs/sitemap/browser/state-contract.md` only if your page points you at a specific section.

Load the `frontend-design` skill before you write markup.

## What "best UX in the industry" means here

- **Jakob's Law first.** This is a browser. Tabs, back/forward, reload, the address, downloads, permission prompts
  and settings behave the way people already expect. Dunton's additions sit beside those conventions.
- **Ordinary browsing needs zero pickers.** A picker appears only when identity is at stake.
- **Identity before consequence.** The active space and its backing Profile are readable, by name and mark (never
  colour alone), before any sign-in, permission, credential use or Run lease. Run the greyscale check.
- **One obvious next action** per state. Fewest steps for the common path; keyboard path for every action
  (show the keys). Hick: few choices at once. Fitts: big, near targets for frequent actions. Miller: chunk lists.
  Doherty: show feedback under 400 ms. Peak-end: make the finishing moment feel good.
- **Every state with real content.** Use `kit/data.js`. Design empty, loading, error, overflow (long titles, many
  Views) and the page's required states. Errors follow: what changed or failed → what is still safe → one or two
  safe next actions. Runtime unavailable, missing Project, denied permission, rejected policy, route conflict and
  expired lease each get their own message.
- **Calm.** Dunton should feel quieter than Arc and clearer than Chrome. No novelty for its own sake.

## Design rules

- Tokens only: `var(--background)`, `--card`, `--foreground`, `--muted-foreground`, `--border`, `--primary`,
  `--dn-accent`, zone tokens `--dn-zone-*`, `--dn-r-*` radii, `--shadow-*`, `--ease-needle`, `--dn-glass-*`.
  Fonts: `var(--dn-font-display)` Bricolage Grotesque, `var(--dn-font-ui)` IBM Plex Sans, `var(--dn-font-mono)`
  IBM Plex Mono with tabular numbers. Profile colour: `var(--<tint>)` from `data.js`.
- **Three themes, all first-class:** Cream (default), Ink, Paper. Check all three in your screenshots.
- **Glass:** at least one of your three variants uses glass on chrome surfaces (`--dn-glass-panel`,
  `--dn-glass-edge`, `--dn-glass-blur`). Content surfaces stay opaque. Watch contrast.
- **Founder's bans:** no pill badges with pulsing dots; no gradient text; no orange/pink/purple sunset palettes or
  default blue/indigo; no blurred colour blobs; no uppercase coloured kicker labels above headlines; **no accent
  stripes or coloured bars on card edges (top or left)**; no box-in-box over-carding; no lorem ipsum; no
  Instrument Sans/Serif. Orientation comes from colour family, type, shape and space, not edge bars.
- One shape language, real depth (one light source above, warm shadows), one signature motion
  (`--ease-needle`), reduced motion honoured.
- **Copy in plain English.** Short sentences, everyday words. Use the object names exactly (Profile, Project,
  space, View, Thread, Run, Glance). Never call a Profile a workspace, a space an identity, a Glance a tab, or a
  Thread just a tab. No "AI", "magic", "seamless", "unlock".

## Hard rules (from the sitemap; not up for redesign)

- A Project is never a Profile. A Profile serves many Projects. A space sits on one Profile and shares all its
  browser state. A Window never mixes spaces.
- Browser core and the Runtime check independently. Where both checked, show both verdicts.
- Capture is explicit, one gesture. Typing in a command box never calls a model or reads pages on its own.
  Ask hands off to a Thread or Run visibly; it is never an always-on chat.
- A resolver-picked route across Profiles is announced and can be undone. A deliberate choice is silent.

## Build each variant

- One standalone file per variant: `<letter>-<slug>.html` in your view folder, e.g. `02-frame/a-quiet-spine.html`.
  The viewport is the whole Dunton window (1440×900 target; must still work at 960×700). The page never scrolls;
  regions scroll inside it. Load the kit exactly as `kit/dunton.css` says. Use `Sites.render(kind)` for web pages
  and `Proto.fav(site)` for favicons.
- **Make it work, not just look right.** The core flow of the view runs with mouse and keyboard (for example ⌘K
  opens the palette, ↑↓ moves, Enter acts, Esc closes; clicking a Project switches the content). Register every
  required state with `Proto.states([...], render)` so the founder can flip states from the toolbar.
- Closed drawers and popovers use `hidden` / `display:none` or stay inside the window: anything parked off-screen
  with a transform counts as sideways overflow.
- A small, quiet label in a corner of your own UI is not needed; the toolbar and file name identify the variant.
- Code your three variants share (frame, sample rendering, helpers) goes once in `<folder>/_shared-<fable|opus>.css`
  and `.js`, loaded after the kit. Each variant file then holds only what makes it different.

## Notes file (`NOTES-fable.md` or `NOTES-opus.md`)

```markdown
# <View> · <Fable|Opus> variants

## What the current design gets wrong
Up to 6 problems. Each: the problem in one sentence · the UX law it breaks · where (sitemap line or section).

## Variants
### A · <name> (`a-<slug>.html`)
- Idea in one sentence.
- Borrows from / beats: <product + what you did better>.
- Fixes: <which problems above>.
- Trade-off: <the honest cost>.
- Keys: <keyboard map>.
- States: <list>.
(… B, C)

## My pick
One paragraph: which variant should win and why, and which idea from the others it should steal.
```

## Check your work

From the repo root, after each build (foreground, under `timeout 600`):

```bash
NODE_PATH=$PWD/node_modules timeout 600 node apps/dunton/.work/browser-redesign/verify.cjs \
  /private/tmp/claude-501/-Users-afurculita-Developer-workspace/3bcfa9b4-c940-4297-8725-86c4e9754c17/scratchpad/shots/<folder> \
  apps/dunton/.work/browser-redesign/<folder>/*.html
```

It prints errors and overflow per file and writes screenshots (Cream, Ink, Paper, narrow 960, one per state), plus
`<name>-sheet.png`: every shot of that file in one image. Look at the sheet first; open a single shot only to check
a detail.
Required: `errors=0` and `overflowMax<=0` for every file. **Look at your screenshots** (Cream and narrow at
least, every state once) and fix what looks wrong: clipped text, crowding, weak hierarchy, unreadable themes. Do
at most three build → verify → look rounds. Never re-open a screenshot you already viewed.

## Boundaries

- Write only inside your view folder. Do not edit `kit/`, `verify.cjs`, this brief, the sitemap or other folders.
  If the kit lacks something, build it inside your file and name the gap in your report.
- No git commands at all (no add, commit, stash, checkout). Use `\rm`, `\cp -f`, `\mv -f` in shell.
- Run every long command in the foreground under `timeout 600`; never in the background.
