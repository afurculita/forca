# Plan: a stronger browser (profiles per project and workspace, a useful New Tab page)

Status: approved 2026-12-13, being built.

Decisions (user, 2026-12-13): build all 5 steps; a new profile asks each time what it starts
with (empty, copy of a profile's sign-ins, or import from another browser); a new pin belongs to
this project by default and can be marked "everywhere".

## What already exists (upstream Orca)

**Profiles.** A profile is a separate cookie and storage jar (`BrowserSessionProfile`,
`src/shared/browser/workspaces/browser-workspace-types.ts:160`). Each one has its own passwords,
site permissions, imported cookies and enabled extensions. A new tab picks its profile in this
order (`planNewBrowserTabProfile`, `store/slices/browser/profiles/browser-new-tab-profile.ts`):

1. The project's pick: `Repo.browserProfileId`, set in Project settings › Browser profile.
2. The global "profile scope" setting (`browserProfileScope`: shared, per project, per workspace).
   Per project or per workspace makes a new empty profile ("Repo: X", "Workspace: X") on first use.
   It is deleted when the project or workspace is removed.
3. The default profile for the host.

**New Tab page** (`components/browser-pane/new-tab/BrowserNewTabPage.tsx`). A React layer over a
blank page. It shows dev servers running in this workspace, the workspace's PR and issues, dev
servers in other workspaces, 8 "Suggested" tiles from history, and an "Import browser data" button.

## What is missing

Profiles:

- You cannot pick a specific profile for **one workspace**. Only "every workspace gets its own
  new empty profile", or one pick for the whole project.
- Profiles have **no color or icon**. Nothing on screen tells you which profile a tab uses.
- A new project or workspace profile starts **signed out of everything**. You must sign in to
  GitHub, Vercel and so on again each time.
- Changing a project's profile does not move the tabs that are already open.

New Tab page:

- No **pinned sites**. The tiles are only "most visited", the same in every project.
- History is global. The tiles do not know which project you visited a site from.
- No **open tabs from other workspaces** and no **recently closed tabs**, though the store has both.
- No **project links**: the GitHub repo, its PR list, Actions, deploy dashboards.
- Nothing can be turned on, off or reordered.

## Design

The approved mockups are `fleet/plans/browser-mockups/forca-newtab-proto-b1.html` and
`forca-profiles-proto-b1.html` (revised after a design review on 2026-12-13). Open them in a
browser. When this text and the mockups disagree, the mockups win on looks, this text on behaviour.

Decisions after the review (user, 2026-12-13): yes to "Links from agents"; moving tabs skips tabs
an agent is using by default; in a narrow pane the profile chip shows only the dot.

### Part 1. Profiles

1. **One profile chip** at the left of the address bar: a colored dot with the emoji, then the
   name. Narrow pane: dot only, name in the tooltip. No profile header on the New Tab page.
2. **One picker**, opened from the chip and from the workspace card menu ("Browser profile").
   First option: "Project default · <profile>". Then every profile. "This tab only" is a
   secondary choice at the bottom. A filter box shows when there are more than 7 profiles.
3. **Dots only where they differ.** Tabs and workspace cards show a profile dot only when their
   profile is not the one they inherit.
4. **Workspace pick** is saved in a fork store keyed by worktree id. Order for a new tab:
   workspace pick, project pick, scope, default.
5. **Switching asks to confirm.** "Also move the N open tabs" is ticked by default, and the text
   says the tabs reload. Tabs an agent is using are skipped by default, with a note saying so.
6. **Color and emoji** are saved in a fork store keyed by profile id. One editor is shared by the
   new-profile dialog and Settings.
7. **New profile dialog** (asked each time a profile is made by hand): name, color, emoji, and
   what it starts with: empty, copy sign-ins from a profile (pick which sites), or import from
   another browser. It preselects the last choice. It warns that signing out of a copied site in
   one profile does not sign out the other. Copying is done in main with Electron's
   `session.cookies`, no other app.
8. **Profiles Forca makes by itself** (per-project or per-workspace scope) ask with a banner on
   the first tab, not a dialog, because an agent may have opened that tab.
9. **Settings › Browser › Profiles:** quiet rows with Edit and Delete. Delete lists what changes
   (which projects and workspaces fall back).
10. **Deleted profile:** anything that pointed at it falls back to the project default, and a
    short note says so.

### Part 2. New Tab page

1. **This workspace** (exists): dev servers in the real row style, with "open in split" and "copy
   address" on hover or keyboard focus. The PR row shows failing checks with a link, or "Create
   pull request" when there is none.
2. **Pinned:** compact shortcuts. A new pin belongs to this project; "everywhere" pins show a
   small globe. "+" adds one. Drag to reorder. Project links (repo, pull requests, issues,
   Actions, releases, built from the git remote, no counts and no network call) are one line of
   text under the pins.
3. **Links from agents:** URLs the agents in this workspace printed or opened, newest first.
4. **Open in other workspaces** and **Recently closed** (a line of chips).
5. **Suggested**, ranked by a fork-side visit log per project, then global history.
6. **Customize** (gear): show, hide and reorder sections, tile count.
7. **Edge states:** first run with no history, no dev server, folder with no git remote, SSH or
   remote host, narrow pane. Everything works by keyboard with a visible focus ring.

## How this fits the fork rules

All new code goes in `src/renderer/src/fleet/browser/` and `src/main/fleet/browser/`. Upstream
seams, each one line or so, listed in `fleet/SEAMS.md`:

- `BrowserNewTabPage.tsx`: render our sections in the layout (slots around "Suggested").
- `browser-new-tab-profile.ts`: check the workspace pick first.
- Address bar: one slot for the profile dot.
- Workspace card menu: one menu item.
- Profile creation: one hook so "start from a copy" runs after a profile is made.

## Build order (each step is usable alone)

1. New Tab page: pinned sites with project links, open in other workspaces, recently closed,
   edge states.
2. Links from agents, suggested-for-this-project ranking, the Customize panel.
3. Profile color and emoji (shared editor), the address-bar chip, the picker, Settings rows.
4. Workspace pick, the switch confirm with "move open tabs", deleted-profile fallback.
5. New profile dialog ("start from"), and the banner for profiles Forca makes by itself.
