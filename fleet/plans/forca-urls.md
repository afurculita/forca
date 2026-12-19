# Plan: everything in Forca has a URL

Decided 2026-12-18: one `forca://` scheme for every place in Forca, and Forca's own pages
(Settings, Tasks, Memory, …) can open as tabs, like Chrome's `chrome://settings`.

## Why

Today nothing in Forca has a link except web pages, bot chats (`orca://bot/…`) and tasks
(`forca-task:///…`, which nothing makes clickable). Every page and tab opens through its own
store call. So you can't copy a link to a chat, paste a link to a Settings section, or let an
agent point you at a task with one click. Back/forward stores tab ids and page names, so it
can't cross from a page to a chat.

## What exists today (2026-12-18)

- Full pages are views, not tabs: `activeView` (`src/shared/ui-chrome/ui-chrome-types.ts:133`)
  picks Settings, Tasks, Memory, Links, Skills, Automations, Activity, Plugins, Artifacts,
  Mobile, Space. `ActivePage` renders them (`src/renderer/src/app-shell/AppWorkspaceShell.tsx`).
  Focus is a separate overlay (`src/renderer/src/fleet/focus/focus-actions.ts`).
- Settings has two id lists: `SettingsNavigationTarget.pane`
  (`components/settings/navigation/settings-navigation-types.ts`) and the sidebar page ids
  (`settings-pages.ts`), plus the fork's `FLEET_SETTINGS_PAGES`.
- A chat's stable id is its Orca session id (UUID, `orca-session-address.ts`). The tab id is
  `structured-agent-session-<sessionId>`, but a restart can drop the tab.
- Closest thing to a route: `OpenInMainWindowRequest` (`src/shared/window-ownership/
  main-window-view-request.ts`), an object sent over IPC.
- The `orca://` scheme is registered (`orca-protocol-registration.ts`, `deep-link-state.ts`,
  `orca-deep-link-url.ts`).
- The browser address bar only accepts `http`, `https` and `file:`
  (`src/shared/browser/navigation/browser-url.ts`). The new tab page is `data:text/html,`
  with a "New Browser Tab" overlay (`browser-page-pane.tsx`).
- History: `workspace-navigation-history.ts` (tab ids and page names) and
  `fleet/chat-rooms/room-history-model.ts` (tab ids per room).

## The URLs

| Thing                   | URL                                                                                             |
| ----------------------- | ----------------------------------------------------------------------------------------------- |
| Settings page / section | `forca://settings/appearance#font-size`                                                         |
| Tasks, one task         | `forca://tasks`, `forca://tasks/FOR-123`                                                        |
| Memory                  | `forca://memory/<project>/knowledge`                                                            |
| Focus                   | `forca://focus`, `forca://focus/rules`                                                          |
| Other pages             | `forca://links`, `forca://skills`, `forca://automations`, `forca://activity`, `forca://plugins` |
| A chat, one message     | `forca://chat/<session-id>#item-42`                                                             |
| Bot home                | `forca://bot/<id>`                                                                              |
| A workspace             | `forca://workspace/<id>`                                                                        |
| A terminal              | `forca://terminal/<id>` (works while it is open)                                                |
| New tab page            | `forca://newtab`                                                                                |
| Local file, line        | `file:///Users/…/App.tsx#L42` (Forca finds the workspace from the path)                         |
| Web page                | its own URL                                                                                     |

Rules:

1. **One name per thing.** Settings URLs use the sidebar page ids (readable). Tasks use keys
   (`FOR-123`), not the storage link.
2. **Old links still work.** The router also reads `orca://bot/…` and `forca-task:///…`.
   `forca-task:///` stays the storage id; `forca://tasks/<KEY>` is the link people see.
3. **A URL only goes somewhere.** It never runs, sends, deletes or changes a setting. That is
   what makes it safe to click from any source.
4. **Web pages can't open `forca://`** (like Chrome blocks `chrome://` from web pages). Chats,
   Markdown, memory, tasks, the Start box, the CLI and other apps can.
5. **A link to something gone says so.** A closed chat reopens from its session id. A closed
   terminal or deleted task shows a short "This … is gone" page, not an error.
6. **Upstream code changes only at seams.** The URL model, router, and page hosting live in
   `src/shared/fleet/forca-url/` and `src/renderer/src/fleet/forca-url/`. Each hook into
   upstream is one import and one call, listed in `fleet/SEAMS.md`.

## Pages as tabs

- A Forca page can open in a pane like any tab: it gets a sidebar row, a pane head, a place in
  a room and in back/forward.
- **One tab per page.** Opening Settings again goes to the open Settings tab (like Chrome).
- **Rail buttons open pages as tabs** by default. A setting, "Open Forca pages full screen",
  keeps today's behavior.
- The address bar (or pane head) shows the page's URL and follows it: picking a Settings
  section changes it to `forca://settings/<page>#<section>`.
- **How it's hosted (decided in FOR-428): a browser tab at `forca://…`.** The tab's webview
  loads the blank page and the Forca page covers it, like the New Browser Tab page
  (`ForcaPageInTab` in `browser-page-viewport-overlays.tsx`). The address is stored, saved and
  restored as is; the title comes from the page (`normalizeBrowserTitle`), and the blank
  webview's own address never replaces the tab's (`keepsForcaPageAddress`). A new `forca-page`
  tab kind was dropped: by the `room` and `simulator` kinds it would touch 30 to 50 files.
  Work left for later steps:
  - Back/forward is the webview's own history, so it can't hold a `forca://` entry. Going
    back from a web page to Settings needs step 11 (or the tab's `convertedFrom` link).
  - Settings' back button and Escape still close full-window Settings; in a tab they should
    close the tab or do nothing (step 8).
  - Settings keeps its open section in the shared store, so two Settings views share it; one
    Settings tab (step 8) avoids that.
  - Browser tools (find, element picking, agent browser commands) see a blank page; turn them
    off for these tabs as for the New Browser Tab page.
  - The sidebar icon is the globe; give Forca pages their own icon (`PageIcon`).
- Page components today assume they fill the window and read global store state. Each one
  needs a check that it works at pane size and next to other panes.

## Phases and tasks (Forca Tasks goal "Everything has a URL", FOR-422 to FOR-433)

### Phase 1: URL core

1. **URL model.** `parse(url) → target` and `format(target) → url`, one small file per kind,
   reading the old `orca://bot` and `forca-task:///` forms too. Unit tests round-trip every kind.
2. **Router.** `navigate(url)` in the renderer calls the existing openers (`openSettingsTarget`,
   `openTaskPage`, `openFocusPage`, memory, chats, files, workspaces). Handles gone things (rule 5).
3. **Links from outside.** Register `forca://` with macOS and Windows; route it through the
   `open-url` seam. Add `orca go <url>` to the CLI (upstream already uses `orca open <target>`, so the fork's command is `go`). Enforce rules 3 and 4.

### Phase 2: use the links

4. **Copy link everywhere.** Row, tab and pane menus get "Copy link" next to "Copy Tab ID".
   Settings sections get a link button on hover. ⌘J gets "Copy link to this".
5. **Clickable links.** `forca://` and `file://…#L42` links are clickable in chats, Markdown,
   memory notes and task text. Agent rules tell agents the URL forms so they write links.
6. **Start box and address bar.** Typing or pasting a `forca://` URL goes there; the Start box
   shows it as the first result.

### Phase 3: pages as tabs

7. **Hosting check.** Done: a browser tab at `forca://…` shows the page (see "How it's
   hosted" above). Settings works in a split pane next to a terminal.
8. **Settings as a tab.** Done: opening Settings goes to the workspace's one Settings tab
   (full window when no workspace is on screen); the address follows the section; back and close
   close the tab.
9. **The other pages as tabs.** Tasks, Memory, Links, Skills, Automations, Activity, Plugins,
   Focus.
10. **New tab page and rail.** The new tab page becomes `forca://newtab`; rail buttons open
    pages as tabs; the full-screen setting.

### Phase 4: history and checks

11. **History stores URLs.** `workspace-navigation-history.ts` and room history keep URLs, so
    back/forward crosses pages, chats, files and web pages.
12. **End-to-end check.** For each kind: copy link → paste in the Start box → same place, also
    after a restart. Web pages can't open `forca://`.

## Not in this plan

- Links that work on another computer or the phone (needs the Relay to carry them; later).
- Files in SSH workspaces (`file://` only covers local files; later).
