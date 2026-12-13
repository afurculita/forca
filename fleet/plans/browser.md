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

### Part 1. Profiles

1. **Workspace pick.** Add "Browser profile" to the workspace menu (right-click a workspace card)
   and to the New Tab page header. Options: "Same as project" (default), any existing profile,
   "New profile for this workspace". Saved in a fork store keyed by worktree id. One seam line in
   `planNewBrowserTabProfile` checks it first. Order becomes: workspace pick, project pick, scope,
   default.
2. **Color and emoji per profile.** Saved in the fork store keyed by profile id (no upstream type
   change). Shown as a small colored dot with the emoji at the left of the address bar, and on
   the New Tab page header: "● Client A · switch".
3. **Start from a copy.** When a profile is made (by hand or by the per-project scope), choose
   what it starts with: empty, a copy of another profile's sign-ins (cookies), or an import from
   Chrome/Arc/Firefox. Copying is done in main with Electron's `session.cookies`, no other app.
   A small dialog asks each time. Profiles the per-project scope makes by itself ask the first
   time a tab opens in them.
4. **Apply to open tabs.** When the workspace or project pick changes, offer "Move N open tabs to
   this profile" (uses the existing `switchBrowserTabProfile`).
5. **Per-profile home page and search engine.** Later, if wanted.

### Part 2. New Tab page

```
 ● Forca profile · switch                                   ⚙ customize
 ────────────────────────────────────────────────────────────────────────
 THIS WORKSPACE · feat/browser                                (exists today)
   localhost:5173  Forca dev     ↗        PR #412 · checks passing
   ▸ 5 running in other workspaces

 PINNED · Forca project                                       (new)
   [GitHub repo] [Actions] [Coolify] [Linear board] [ + ]

 PROJECT LINKS                                                (new, from git remote)
   Repo · Pull requests · Issues · Actions · Releases

 OPEN IN OTHER WORKSPACES                                     (new)
   Stripe docs — workspace "billing"         → jump there
 RECENTLY CLOSED                                              (new)
   React docs · 4 min ago                    → reopen

 SUGGESTED · for this project                                 (better ranking)
   [tile] [tile] [tile] [tile] [tile] [tile] [tile] [tile]
```

1. **Pinned sites.** Pin from a tile's menu, or "+" to add a name and URL. Drag to reorder. Each
   pin belongs to this project or to everyone. Stored in the fork store.
2. **Project links.** Built from the repo's git remote (GitHub, GitLab, Bitbucket, Gitea links).
   No network call needed.
3. **Open in other workspaces** and **Recently closed**, from `browserTabsByWorktree` and
   `recentlyClosedBrowserTabsByWorktree`. Click jumps to that workspace's tab, or reopens.
4. **Suggested for this project.** A small fork-side visit log keyed by project. Sites used in
   this project rank first. Falls back to global history.
5. **Profile header.** Shows the profile in use, with its color, and a switch menu (Part 1).
6. **Customize.** A gear opens a small panel: show or hide each section, reorder sections, number
   of tiles. Saved in settings.

## How this fits the fork rules

All new code goes in `src/renderer/src/fleet/browser/` and `src/main/fleet/browser/`. Upstream
seams, each one line or so, listed in `fleet/SEAMS.md`:

- `BrowserNewTabPage.tsx`: render our sections in the layout (one slot before and after
  "Suggested") and the profile header.
- `browser-new-tab-profile.ts`: check the workspace pick first.
- Address bar: one slot for the profile dot.
- Workspace card menu: one menu item.
- Profile creation: one hook so "start from a copy" runs after a profile is made.

## Build order (each step is usable alone)

1. New Tab page: pinned sites, project links, open in other workspaces, recently closed.
2. Profile color and emoji, the dot in the address bar, the profile header on New Tab.
3. Workspace profile pick, plus "Move open tabs".
4. "Start from a copy" for new profiles.
5. Suggested-for-this-project ranking, the Customize panel.
