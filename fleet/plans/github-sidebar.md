# GitHub in the right sidebar: a repo's live state in one tab

Goal g-1b3abd5f (draft until approved): phases FOR-501, FOR-502, FOR-503, FOR-504. Mockup:
`fleet/plans/github-sidebar-mockups/index.html`.

The founder wants to see everything from GitHub for a repo inside Forca: running actions, open pull requests, open
issues and more, without opening github.com.

Choices made (2026-12-22, by the founder):

- **Where:** a **GitHub** tab in the **right** sidebar, for the workspace on screen. Not the left sidebar, not a new
  page, and not a new tab on the Tasks page. (A first draft put it in the left sidebar; the founder moved it.)
- **What:** Actions runs, open pull requests, open issues, plus branches, releases and tags, deployments, and
  security alerts.
- **Actions can be acted on:** open the logs in Forca, rerun failed jobs, cancel a run, start a fix chat from a
  failed run.

## What Forca has today

- The right sidebar has a row of tab icons (the activity bar): Explorer, Search, Source Control, Checks, Ports and
  more. **Checks** shows the checks and review of the current branch's pull request only. Nothing shows the whole
  repo.
- The fork already adds its own right-sidebar tab, `video` (`fleet/plans/youtube.md`), through five one-line hooks
  listed in `fleet/SEAMS.md`. The GitHub tab copies that pattern.
- The Tasks page lists a repo's open pull requests and issues (`src/main/github/client/list/list-work-items.ts`,
  `src/main/github/issues/issues.ts`). Clicking one opens Forca's own pull request page or issue dialog.
- Rerun (`client/check/rerun-pr-checks.ts`), jobs (`check-workflow-jobs.ts`) and job logs
  (`check-job-log-download.ts`, `check-job-log-tails.ts`) exist, but only for a pull request's checks.
- All GitHub calls go through the `gh` CLI (`gh-exec-file.ts`) with the project's gh account, and name
  `repos/{owner}/{repo}` explicitly. So SSH workspaces already work: gh runs on this Mac, git remotes are read over
  the connection.
- Missing: the list of runs for a whole repo, cancelling a run, branches with ahead/behind, releases, deployments,
  Dependabot and code-scanning alerts. Each is one `gh api` call.
- A plugin cannot do this: plugins have no GitHub access.

## The tab

**The icon.** A GitHub mark in the right sidebar's activity bar, after the built-in tabs (next to the video tab).
It shows only when the workspace on screen has a GitHub remote. Folder workspaces and repos on GitLab or with no
remote have no GitHub icon. The icon carries a small dot:

- amber while a run is running,
- red when the newest run on the default branch failed,
- nothing when all is green.

**The panel.** It follows the workspace on screen. At the top: `owner/repo` (click opens the repo in a Forca browser
tab) and a refresh button that also shows "Updated 20 s ago". Below it, one scrolling list with sticky, foldable
section headers, no inner tab switcher. Each header shows its count. A section with nothing in it is hidden. Each
section shows at most 5 rows and an **All N** link that opens the full list: the Tasks page filtered to this repo for
pull requests and issues, the github.com page in a Forca browser tab for the rest. Fold states are saved per repo.

| Section       | Rows (most useful first)                                                    | Click a row opens                        |
| ------------- | --------------------------------------------------------------------------- | ---------------------------------------- |
| Actions       | running runs, then failed runs from the last 24 h, then the newest success  | the run in a Forca browser tab           |
| Pull requests | review requested from you, then yours, then the rest; check dot on each     | Forca's pull request page                |
| Issues        | assigned to you, then the newest                                            | Forca's issue dialog                     |
| Branches      | the 5 newest branches: `+4 −1` against the default branch, linked PR number | the branch's PR, or its compare page     |
| Releases      | the newest 5, drafts marked "Draft", with their tag                         | the release in a Forca browser tab       |
| Deployments   | one row per environment: last status, how long ago, which commit            | the deployment's run or URL              |
| Security      | counts by kind and severity: `Dependabot 2 high · Code scanning 1 critical` | the repo's security tab in a browser tab |

An Actions row has two lines: `⟳ CI` with the time so far (or how long it took), then the branch, the commit's first
line and who started it, muted. The right sidebar is wider than the left one, so rows have room for this. Hover
shows the row's buttons on the right:

- **Running:** Logs, Cancel.
- **Failed:** Logs, Rerun failed, Fix.
- **Done:** Logs, Rerun.

**Logs** opens the first failed job's log in a Forca browser tab at the job's `html_url` (`runFailureContext` with
`withLogs: false`, so no log download); for other runs it opens the run page, which shows its jobs live. **Fix** starts a
new chat in this workspace with `startQuickChat`, with the workflow, branch, failed job names and the last 80 lines
of each failed job's log (built like `command-runs-model.ts` `fixRequestPrompt` and `pr-checks-fix-prompt.ts`).
Cancel asks nothing: GitHub can rerun a cancelled run.

Security alerts need the right gh scope or repo role. On a 403 the section shows one quiet row: "No access to
alerts", with no retry loop.

## Keeping it fresh, cheaply

- The panel's sections are fetched only while the GitHub tab is open and the window is shown. They refresh when the
  window gets focus and on a timer: Actions every 15 s while a run is running, otherwise every 60 s; everything else
  every 5 min. The user setting `PR_AUTO_REFRESH_CADENCES` (reduced, minimal, off) slows or stops the timer, like
  pull request refresh today.
- The icon's dot needs only the newest runs. It comes from one small call per 60 s for the workspace on screen,
  while the window is shown, even when another tab is open.
- Calls go through `github-operation-slots.ts`, so gh is never flooded.
- The renderer keeps results in a small store slice with the same TTL rules as `cache-policy.ts`, so switching back
  to a workspace or restarting shows the last state at once and then refreshes.

## Where the code goes

- Main: `src/main/fleet/github-repo/`: one file per read (runs, branches, releases, deployments, alerts, run status
  for the dot) and one for run actions (cancel; rerun reuses `rerun-pr-checks.ts`'s POSTs; job log tails reuse
  `check-job-log-tails.ts`). Each resolves the repo with `resolveGitHubRepoExecution`.
- Runtime RPC methods (built in phase 1): `fleetGitHub.runStatus` (the icon's dot), `fleetGitHub.repoSection`
  (`runs`, `branches`, `releases`, `deployments`, `alerts`), `fleetGitHub.cancelRun`, `fleetGitHub.rerunRun`,
  `fleetGitHub.runFailureContext`. The renderer calls them with `callRuntimeRpc`, which also works locally, so there is
  no separate Electron IPC. Teammates are refused. Pull requests and issues reuse the Tasks page's
  `github.listWorkItems`. Branches come from the repo's push activity (GraphQL's commit-date order is wrong on
  repos with many branches), then one GraphQL call for ahead/behind and the open PR.
- Renderer: `src/renderer/src/fleet/github-sidebar/`: `GitHubSidebarPanel.tsx`, one small component per section, a
  refresh hook, `github-sidebar-activity.ts` for the icon and its dot.
- One-line hooks in upstream files, the same five places as the `video` tab: `'github'` in
  `STATIC_RIGHT_SIDEBAR_TABS` (`ui-chrome-types.ts`) and in `right-sidebar-route.ts`, the activity item in
  `use-right-sidebar-activity-items.ts`, a loader in `right-sidebar-panel-loaders.ts`, the panel in
  `right-sidebar-panel-content.tsx`, the label in `RightSidebarPanelLoadingState.tsx`. Rows in `fleet/SEAMS.md`.

## Cross-platform, remote, mobile, folders

- No platform-specific code: everything is gh calls and React.
- Remote (SSH) workspaces: gh runs locally with the repo named, as the rest of Forca's GitHub code does.
- Mobile: the RPC methods are there from phase 1, so a mobile view can be added later without new server work. No
  mobile UI in this plan.
- Folder workspaces: no GitHub icon.

## Phases

1. **Data:** main-side reads and actions, RPC methods and IPC. Proved by calling each method against a real repo
   (this one) from a script.
2. **The tab with Actions, pull requests and issues:** the icon and its dot, the panel header, the three sections,
   clicks, refresh rules.
3. **Run actions:** Logs, Rerun, Rerun failed, Cancel, Fix chat.
4. **The rest:** Branches, Releases, Deployments, Security (with the no-access row).

Each phase is checked in the e2e app with a stub gh that returns fixed GitHub answers, and with a CDP screenshot.

## Not in this plan

- A section in the left sidebar, a full-page GitHub view, and Actions on the Tasks page.
- Notifications when a run finishes.
- Mobile UI.
- GitLab.
