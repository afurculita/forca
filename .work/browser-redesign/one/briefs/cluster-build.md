# Cluster build: turn your design notes into working views

You designed one cluster blind, in `one/views/<cluster>/NOTES-<you>.md`. Now build it in the one prototype, on
API 1.1. Build your own design. A build is not a redesign: change the notes only where the contract, a
founder decision or a measured red forces it, and say where in your report.

Repo: `~/Developer/dunton`. Work folder: `.work/browser-redesign/one/`.

## Read (large files by grep or offset; never re-read what is in your context)

1. `core/API.md` (API 1.1). If you read API 1.0 before, read § 0–5, § 7b frame hooks and § 16 again.
2. `briefs/digest/budgets.md` (Heft budgets, rest rule, Reach rules; 109 lines) and
   `briefs/digest/<cluster>-states.md` (every required state of your views). These replace the sitemap pages.
3. `core/REQUESTS.md`: grep `R-notes-<cluster>-<you>` for the integrator's answers to your design requests.
4. Worked examples: `ports/03-home.d.*` (a page view) and `ports/10-switcher.e.*` (a summoned overlay).

## Founder decisions since your notes

- A Persona shows as **Sign-in** (list "Sign-ins", under the Profile; menu "Open as Client A"). Creating one first
  asks "Keep work and personal separate" (makes a Profile) or "Use another account on a website" (makes a
  Sign-in). Sign-in names are job-style (Admin, Client A), never Work or Personal. Fixtures: `signInsByProfile`,
  `createChoice`.
- The reading view is **Reader mode**.
- "AI" appears only as a name: the shape "Projects and AI" and the AI on/off switches. AI turns on only in Settings
  and at the first-run Shape question.
- New View is asked at the first ⌘T (a line on Home, first three new tabs). The frame is asked on its own
  first-run screen. The default-browser offer comes at the first link from another app.

## Rules that bind the build

- Files: `views/<cluster>/<view>.<letter>.{js,css,paths.js}`, or one module `views/<cluster>/<cluster>.<letter>.js`
  for several views. Shared code: `views/_shared/<author>.<cluster>.*` only. Letters: Fable a, Opus d, Astra g.
- Every required state in the digest, plus the quiet state and the difficult state. All four frames; 960 × 700.
  Minimal level and each AI feature off: gone, not greyed.
- The slot follows behaviour: anything that traps focus or is modal is a dialog.
- Content is not yours to tag: web pages, articles, Run output and page pictures are core-issued regions.
- Reserved attributes are the frame's, never yours: `data-site`, `data-scrim`, `data-heft="identity"` and
  `data-heft="transient"` (API § "reserved", around line 393). Using one fails verify after a full measure.
- Lower Heft only by removing or merging. Red is not done; amber needs a one-line reason.
- A `.paths.js` for every settings moment your cluster owns; it works by pointer and by keys.
- Requests: append to `core/REQUESTS.md` as `R-<cluster>-<letter>-<n>` (§ 16) and keep building.

## Checks (each under `timeout 600`, Bash tool `timeout: 600000`)

Run every check from the repo root (`cd ~/Developer/dunton`) with
`NODE_PATH=/Users/afurculita/Developer/workspace/node_modules`; the scripts are `scripts/ux/*.cjs` and
`.work/browser-redesign/one/verify.cjs`. Use `--variants <view>.<letter>,…` (or `--views <view>/<letter>`) for
your files only.

1. While building: `verify.cjs --variants … --no-heft --quick`.
2. `reach.cjs --variants …`, then `gone.cjs --variants …`; fix what they find.
3. Last: `measure.cjs --variants …`, then `verify.cjs --variants …`. Both exit 0, or the only failure is
   "stale, not your files".

No git. Never `pkill -f` or `killall`.

## Report (at most 12 lines)

Per view: Heft at rest in Tab strip, range across the four frames, worst state and its Heft, Reach per moment,
band. Then: where the build departs from your notes and why, and the requests you filed.
