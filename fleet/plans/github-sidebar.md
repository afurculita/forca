# GitHub in the sidebar: a repo's live state under its workspace

Goal g-1b3abd5f (draft until approved): phases FOR-501, FOR-502, FOR-503, FOR-504. Mockup: `fleet/plans/github-sidebar-mockups/index.html`.

The founder wants to see everything from GitHub for a repo inside Forca: running actions, open pull requests, open
issues and more, without opening github.com.

Choices made (2026-12-22, by the founder):

- **Where:** a foldable **GitHub** section in the sidebar, under each workspace, with counts and short lists.
  Not a new page and not a new tab on the Tasks page.
- **What:** Actions runs, open pull requests, open issues, plus branches, releases and tags, deployments, and
  security alerts.
- **Actions can be acted on:** open the logs in Forca, rerun failed jobs, cancel a run, start a fix chat from a
  failed run.

## What Forca has today

- The Tasks page lists a repo's open pull requests and issues (`src/main/github/client/list/list-work-items.ts`,
  `src/main/github/issues/issues.ts`). Clicking one opens Forca's own pull request page or issue dialog.
- Checks are shown per pull request only. Rerun (`client/check/rerun-pr-checks.ts`), jobs
  (`check-workflow-jobs.ts`) and job logs (`check-job-log-download.ts`, `check-job-log-tails.ts`) exist.
- All GitHub calls go through the `gh` CLI (`gh-exec-file.ts`) with the project's gh account, and name
  `repos/{owner}/{repo}` explicitly. So SSH workspaces already work: gh runs on this Mac, git remotes are read over
  the connection.
- Missing: the list of runs for a whole repo, cancelling a run, branches with ahead/behind, releases, deployments,
  Dependabot and code-scanning alerts. Each is one `gh api` call.
- A plugin cannot do this: plugins have no GitHub access and their panels cannot sit inside a workspace's
  sidebar list.

## The section

It sits in `SpaceOverview.tsx`, after **Chats** and before **Child workspaces**. It shows only when the workspace's
repo has a GitHub remote. Folder workspaces and repos on GitLab or with no remote show nothing.

**Folded** (one row): `GitHub  ● 2 running · 5 PRs · 12 issues · ⚠ 3`

- The dot is amber while a run is running, red when the newest run on the default branch failed, and hidden when
  all is green.
- `⚠ 3` shows only when there are open high or critical security alerts.
- The fold state is saved per workspace in localStorage, like `FleetWorkSection.tsx`. Folded by default.

**Open:** small groups, in this order. A group with nothing in it is hidden. Each group shows at most 3 rows and an
**All N** link that opens the matching github.com list in a Forca browser tab (pull requests and issues open the
Tasks page instead, filtered to this repo).

| Group         | Rows (most useful first)                                                    | Click a row opens                        |
| ------------- | --------------------------------------------------------------------------- | ---------------------------------------- |
| Actions       | running runs, then failed runs from the last 24 h, then the newest success  | the run in a Forca browser tab           |
| Pull requests | review requested from you, then yours, then the rest; check dot on each     | Forca's pull request page                |
| Issues        | assigned to you, then the newest                                            | Forca's issue dialog                     |
| Branches      | the 3 newest branches: `+4 −1` against the default branch, linked PR number | the branch's PR, or its compare page     |
| Releases      | the newest 3, drafts marked "Draft", with their tag                         | the release in a Forca browser tab       |
| Deployments   | one row per environment: last status, how long ago, which commit            | the deployment's run or URL              |
| Security      | counts by kind and severity: `Dependabot 2 high · Code scanning 1 critical` | the repo's security tab in a browser tab |

An Actions row reads: `⟳ CI · fix-login · 3m 12s` (workflow name, branch, time so far or how long it took). Hover
shows the row's buttons on the right:

- **Running:** Logs, Cancel.
- **Failed:** Logs, Rerun failed, Fix.
- **Done:** Logs, Rerun.

**Logs** opens the failed (or current) job's log in a Forca browser tab at the job's `html_url`. **Fix** starts a
new chat in this workspace with `startQuickChat`, with the workflow, branch, failed job names and the last 80 lines
of each failed job's log (built like `command-runs-model.ts` `fixRequestPrompt` and `pr-checks-fix-prompt.ts`).
Cancel asks nothing: GitHub can rerun a cancelled run.

Security alerts need the right gh scope or repo role. On a 403 the group shows one quiet row: "No access to
alerts", with no retry loop.

## Keeping it fresh, cheaply

- Nothing is fetched while the section is folded, except the counts in its header (one small call, see below).
- Open sections refresh when the window gets focus and on a timer: Actions every 15 s while a run is running,
  otherwise every 60 s; everything else every 5 min. The user setting `PR_AUTO_REFRESH_CADENCES` (reduced,
  minimal, off) slows or stops the timer, like pull request refresh today.
- Only workspaces shown in the sidebar refresh. A hidden window refreshes nothing.
- Counts come from one GraphQL call (open PRs, open issues, and the newest runs on the default branch), so a folded
  header costs one call per 60 s.
- Calls go through `github-operation-slots.ts`, so many workspaces cannot flood gh.
- The renderer keeps results in a small store slice with the same TTL rules as `cache-policy.ts`, so a restart
  shows the last state at once and then refreshes.

## Where the code goes

- Main: `src/main/fleet/github-repo/`: one file per read (runs, branches, releases, deployments, alerts, counts) and
  one for run actions (cancel; rerun reuses `rerun-pr-checks.ts`'s POSTs; job log tails reuse
  `check-job-log-tails.ts`). Each resolves the repo with `resolveGitHubRepoExecution`.
- Runtime RPC methods `fleetGitHub.repoOverview`, `fleetGitHub.repoGroup`, `fleetGitHub.cancelRun`,
  `fleetGitHub.rerunRun`, `fleetGitHub.runFailureContext`, so the same calls work on a paired server and later on
  mobile. Plus the matching Electron IPC in a fork preload file.
- Renderer: `src/renderer/src/fleet/github-sidebar/`: `SpaceGitHubSection.tsx`, one small component per group, a
  refresh hook. One-line hook in `SpaceOverview.tsx`, a row in `fleet/SEAMS.md`.

## Cross-platform, remote, mobile, folders

- No platform-specific code: everything is gh calls and React.
- Remote (SSH) workspaces: gh runs locally with the repo named, as the rest of Forca's GitHub code does.
- Mobile: the RPC methods are there from phase 1, so a mobile view can be added later without new server work. No
  mobile UI in this plan.
- Folder workspaces: the section does not show.

## Phases

1. **Data:** main-side reads and actions, RPC methods and IPC. Proved by calling each method against a real repo
   (this one) from a script.
2. **Section with Actions, pull requests and issues:** folded header with counts, open groups, clicks, refresh
   rules.
3. **Run actions:** Logs, Rerun, Rerun failed, Cancel, Fix chat.
4. **The rest:** Branches, Releases, Deployments, Security (with the no-access row).

Each phase is checked in the e2e app with a stub gh that returns fixed GitHub answers, and with a CDP screenshot.

## Not in this plan

- A full-page GitHub view, and Actions on the Tasks page.
- Notifications when a run finishes.
- Mobile UI.
- GitLab.
