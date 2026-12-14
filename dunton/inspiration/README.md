# Inspiration

Competitor repos we read to learn how they solve problems Dunton also has.
The clones are gitignored. Only this file and [`repos.txt`](repos.txt) are tracked.

```sh
npm run inspiration   # clone missing repos, update the rest, print new commits
```

To add a repo, add its URL to `repos.txt` and run the command.

## Rules

- **Read, then write our own.** Study the approach, then build Dunton's version
  against Dunton's docs and ADRs.
- **Check the licence before copying any code.** Note every copy (file, source,
  licence) in the PR or commit message.
- **Write findings down.** Anything worth keeping goes into a dated note in
  `docs/research/` and a line in [`TRACKER.md`](../TRACKER.md).

## What each repo is

| Repo | What it is | Look here for | Licence |
| --- | --- | --- | --- |
| `openwork` | Desktop app (macOS, Windows, Linux) where agents work on your local files, built on OpenCode. Shares skills and MCP servers across agents and teams. | Runs, approvals, provider bindings, MCP and skill sharing, local-first agent UX | MIT, except `ee/` (Enterprise licence: do not copy from it) |
| `Crest` | Native macOS browser built around Spaces: each Space has its own cookies and data. Chromium (ungoogled-chromium) by default, WebKit per site, and it switches to WebKit for FairPlay video. | Browsing spaces, per-site data controls, the DRM fallback (see RFC-0017), engine switching | MPL-2.0 (copied files stay MPL, changes to them must be shared) |
| `ardia` | Chromium fork: Arc's sidebar and Dia's polish. Address bar in the sidebar, notarized DMG, release gates. | Chromium patch workflow, packaging, signing, notarization, updater, release gates (compare with the Helium foundation) | Apache-2.0 for its own files, GPL-3.0 for its Chromium patches |
