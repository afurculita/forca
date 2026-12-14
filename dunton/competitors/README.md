# Competitor tracker

Who Dunton competes with, every feature they ship, what changed since the last check, and
where Dunton stands on each feature. Probes open the real installed apps and use the
features, so the parity table rests on evidence, not just vendor pages.

Start with [PARITY.md](PARITY.md) (gaps to decide, contradictions, coverage). Open
[parity.html](parity.html) for the full feature × competitor matrix. Weekly reports are in
[reports/](reports/).

## Files

| File | What it is | Who writes it |
| --- | --- | --- |
| [competitors.json](competitors.json) | The 21 tracked products: tier, app path, how probes reach it, update sources | People |
| [features.json](features.json) | The feature catalog: each feature, which competitors claim it, Dunton's status | Seed research, release-note extraction, `approve` |
| [proposals.json](proposals.json) | Features Claude found in release notes that the catalog lacks, waiting for review | `check` |
| [snapshot.json](snapshot.json) | Last check: versions, release-note entries seen, every probe result | `check`, `probe` |
| [menus/](menus/) | Each app's full menu-bar item list, diffed every run | `probe` |
| [probes/](probes/) | Real-use probes, one file each | People |
| [reports/](reports/) | One dated report per run | `check`, `probe`, `weekly` |
| `evidence/` | Probe screenshots per run (gitignored) | `probe` |

The engine is in [scripts/competitors/](../scripts/competitors/). Its rules are tested in
[scripts/test/competitors.test.mjs](../scripts/test/competitors.test.mjs) (part of `npm test`).

## Commands

```sh
npm run competitors -- check            # versions, release notes, Claude extraction
npm run competitors -- probe [ids…]     # open the apps, run probes, read menus
npm run competitors -- weekly           # check + probe --costly + parity + report (the launchd job)
npm run competitors -- parity           # rebuild PARITY.md and parity.html
npm run competitors -- validate         # data files and probes agree
npm run competitors -- login <id>       # sign a test account into an app, once
npm run competitors -- approve <proposal> [--as <feature>] [--dunton gap|planned|wont|has]
npm run competitors -- reject <proposal>
npm run competitors -- schedule install # weekly job: Mondays 09:30
```

Use Node 26 (`/opt/homebrew/bin/node`).

## What counts as evidence

Strongest first. The parity table shows the strongest one held for each cell.

1. **● verified**: a probe used the feature and it worked (an ad request was blocked, DRM
   keys were created, the agent finished a task).
2. **◐ in UI**: the app's menu bar has an item matching the feature's `menuPattern`.
3. **○ claimed**: a vendor page or release note says so.
4. **✕ failed**: a probe used the feature and it did not work. When the vendor claims it,
   the table lists it under "Claims a probe contradicts".

A missing menu item is not proof that a feature is missing, and a probe `error` (crash,
network down) says nothing about the feature. Neither one changes a cell.

## How "what changed" works

- **Versions**: the installed version comes from each app's `Info.plist`. The published
  version comes from its update feed. A mismatch shows as "update available". Updating the
  apps is up to you; probes test what is installed.
- **Release notes**: Sparkle appcasts, RSS and Atom feeds (GitHub releases included), and
  changelog pages diffed line by line. The first check of a source only records a baseline.
- **Claude** (`claude-opus-5-5`) reads only the new entries and maps them to catalog
  features, or proposes new ones. Proposals never enter the catalog until you `approve`
  them. Without credentials, extraction is skipped with a warning, and the entries stay
  unseen so the next run picks them up. Credentials: `ANTHROPIC_API_KEY`, or for the launchd
  job, the login keychain:
  `security add-generic-password -s dunton-competitors-anthropic -a "$USER" -w <key>`.
- **Menus**: every probe run saves the menu-bar list and reports added and removed items.
  New menu items are often the first sign of a new feature.
- **Probes**: a result that changed since the last run is listed under "Probe changes".

## Test accounts

Probes run on a throwaway profile, unless the app has a test-account profile made with
`login <id>` (stored in `~/Library/Application Support/Dunton Competitors/<id>`). Sign in
with an account made for testing, never your own. Probes marked `needsLogin` are skipped
until that profile exists. Probes marked `costly` spend model quota and run only with
`--costly` (the weekly job passes it). The `aside` CLI has its own `aside login`.

## One-time setup

- **Accessibility**: menu reads need Accessibility for the app that runs node (Terminal,
  VS Code, or `/opt/homebrew/bin/node` for the launchd job). System Settings → Privacy &
  Security → Accessibility.
- **Safari**: `safaridriver --enable` (asks for your password), then Safari → Settings →
  Advanced → "Show features for web developers", and Develop → "Allow Remote Automation".
- **Not yet installed**: Opera Neon, Fellou, Genspark, Firefox, BrowserOS, openwork. Probes
  report "not installed at <path>". If an app installs elsewhere, fix its `app` path in
  competitors.json.

## Add a probe

A probe is one file in [probes/](probes/) that uses one feature for real:

```js
export default {
  features: ["catalog-feature-id"],   // what a pass proves
  title: "What the probe does, in one line",
  kind: "page",                        // "page": gets a driver-neutral session; "cli": gets exec()
  appliesTo: ["aside"],                // optional: only these competitors
  needsLogin: false, costly: false, timeoutMs: 90000,
  run: async ({ session, exec, competitor }) => ({ result: "pass" | "fail", detail: "why" }),
};
```

`session` offers `goto(url)`, `evaluate(expression)` and `screenshot(file)`. It works the
same in Chromium, Gecko and Safari. Always include a control check, so a network failure
returns `error` instead of a false `fail`. See
[probe-kit.mjs](../scripts/competitors/probe-kit.mjs). `npm test` fails when a probe names
a feature id that is not in the catalog.

## Known limits

- The seed feature lists (2026-10-28) are thin for Chrome's classic features, Comet,
  Genspark, Fellou and Opera Neon. Their first-party pages blocked or rendered nothing.
- Ardia ignores the DevTools port, so it gets menu reads only.
- Claude for Chrome is an extension, so it has no probes yet. The planned way is to
  install it into Chrome's test-account profile.
- `dunton.status` values marked `decidedBy: "proposed"` came from an agent reading
  Dunton's docs. A founder decision changes them to `"founder"`.
