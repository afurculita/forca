# Plan: open outside links in a Forca workspace

Brings Orca Link (`~/Developer/workspace/tooling/orca-link`, a separate Swift app) into Forca
itself. When it works, the Swift app is retired.

Upstream status: proposal stablyai/orca#63351 (open), CLI flag PR stablyai/orca#63349 (open).

## How this stays easy to rebase

Same rules as `fleet/README.md`, made concrete:

1. **Seams are the only touch of upstream files.** One fork entry point per place Orca keeps a
   list: main startup, app menu, preload API, renderer build inputs, plus one localization
   allowlist entry per fork UI file. Each is one import plus one spread or call. Every fork
   feature plugs into those seams and only adds files, so a rebase conflict lands on one
   known line.
2. **No new RPC methods.** The link window lives in the main process, so it calls the runtime
   directly (`runtime.browserTabCreate`, `runtime.activateManagedWorktree`,
   `runtime.listManagedWorktrees`). This skips `rpc-params-catalog.generated.ts`, a generated
   file that would conflict on most syncs.
3. **Fork code lives under `fleet/` folders**: `src/main/fleet/`, `src/preload/fleet/`,
   `src/renderer/src/fleet/`, `src/renderer/fleet-link.html`.
4. **Upstream PR commits drop out by themselves** when they merge: the rebase skips a patch
   upstream already has. If upstream squashes a PR with edits, the patch no longer matches:
   drop our copy by hand. Each such commit names its upstream PR in its message.
5. **One commit per feature.** Fixes to a feature use `git commit --fixup <sha>` plus
   `git rebase -i --autosquash`, so the stack stays short.

## The stack after this plan (bottom to top)

| #   | Commit                                                          | Upstream        | Touches upstream files                                            | Status |
| --- | --------------------------------------------------------------- | --------------- | ----------------------------------------------------------------- | ------ |
| –   | (existing) native chat quote copy ×2, updater off, scripts      | #63142 / –      | as before                                                         | done   |
| 1   | `tab create --switch-worktree` (PR commits squashed)            | PR #63349       | 3 CLI files, the PR diff                                          | done   |
| 2   | Link window: seams, window, picker, ask-once + menu, `open-url` | phases 1 + 3    | 7 seam lines (see below)                                          | done   |
| 3   | Register `http`/`https` in the packaged app                     | phase 2         | `config/electron-builder.config.cjs` `protocols`: one array entry | done   |
| 4   | `orca://browser?url=…` link                                     | issue 4 (later) | `orca-deep-link-url.ts`: one line                                 | later  |

## Decisions (founder, 2026-12-13)

- The link window uses Orca's **Default browser profile**: pages open signed in, like a normal
  browser. Agents cannot reach the link window, and sending reloads the page in the
  workspace's own profile.
- "Make Forca my default browser": Forca **asks once** on the first launch of a fork build,
  and the **app menu** has an item for later. No Settings pane.

## Feature details

### Seams (in commit 2)

| Place                                         | Seam                                                          |
| --------------------------------------------- | ------------------------------------------------------------- |
| `src/main/index.ts` (before `app.whenReady`)  | `installFleet()` from `src/main/fleet/index.ts`               |
| `src/main/menu/register-app-menu.ts`          | `...fleetAppMenuItems()` in the macOS app menu                |
| `src/preload/index.ts` + `api-types.ts`       | `fleet: fleetApi` namespace (`fleet?` in the type)            |
| `electron.vite.config.ts` rollup `input`      | `fleetLink: src/renderer/fleet-link.html`                     |
| `config/localization-coverage-allowlist.json` | one whole-file entry per fork UI file, at the top of the list |

No CLI seams: nothing in the fork needs a CLI command yet.

### Link window

Modelled on `src/main/window/dashboard-popout-window.ts` (its own `BrowserWindow`, its own
HTML entry and React root).

- One window per link, opened slightly offset from the last. Closing it drops the link.
- The page loads in a `WebContentsView` under a small top bar: site name (click to copy the
  URL), **Open in ‹workspace›** (⌘O), a chevron for the picker, **Open in system browser**
  (⌘⌥O; ⌘⇧O is Orca's "Open markdown tab").
- Sending: create the tab in the chosen workspace with `activate`, switch the window there,
  close the link window. Remember the workspace as "last sent" in a small JSON file in
  `userData`.
- A link that is a file: Orca's Default-session download handler saves it to Downloads, and the
  empty link window closes. Non-web links (`mailto:`, `zoommtg:`) ask, then open in their app.
- Styling: Orca's tokens and shadcn parts (`docs/STYLEGUIDE.md`), tinted by the target
  workspace's colour like Orca Link.
- Remote workspaces work, because the runtime handles SSH worktrees.

### Workspace picker (in commit 2)

- All workspaces as the sidebar's parent/child tree (`parentWorktreeId`), pinned first, then
  manual order. Type to search names; a match keeps its parents visible.
- The data comes from main (`listManagedWorktrees`), because the link window has no renderer
  store. It is drawn with the shadcn `Command` part in our own files, not by reusing the
  palette (the palette is a flat smart-sorted list tied to the main window store).

### Default browser (macOS): commit 2 + commit 3

- Commit 3: the builder config registers `http`/`https`, so macOS lists Forca as a browser.
- `open-url` for `http(s)` opens a link window. A link that arrives during cold start waits
  until the app is ready (same idea as `PendingDeepLinkState`).
- **Making Forca the default is always a click**, never automatic: a dev build must never take
  over the browser setting. `setAsDefaultProtocolClient('http'|'https')` runs only in a
  packaged `-fleet.` build, after the click. macOS then asks to confirm.
- Before Forca becomes the default, it remembers the previous browser's app path.
  "Open in system browser" opens that app (`open -a`). Otherwise it would loop back into Forca.
- Links Orca itself sends out (`shell.openExternal`, e.g. a link in a chat) also land in the
  link window. That is one flow with no upstream edits.

### Commit 4: `orca://browser?url=…&selector=…`

- Only opens a link window, with `selector` pre-selecting the target. It never sends by itself.
- `http`/`https` URLs only, length-capped. Lets Finicky-style routers and scripts use it.

## Not carried in the fork

- Plugin API `browser.open` and `parentId` on `workspace.list` (#57124): they add a plugin
  host API minor (`plugin-host-api-1-11.ts`, version tables, docs), which upstream will also
  add. That is a conflict every release. Upstream PRs only.
- An `orca link open` CLI command: the deep link (commit 4) covers routers and scripts without an RPC
  method.

## Checks per commit

- `pnpm check:changed` once per commit (format, lint, typecheck, affected tests).
- `tests/e2e/fleet/link-window.spec.ts` runs the whole flow hidden (`ORCA_BACKGROUND_LAUNCH=1`):
  a link arrives, the picker sends it, the next link offers the last workspace, a file link
  downloads and closes. Run it after every upstream sync; it fails when a seam breaks.
- After the stack: `fleet/sync.sh` (rebase check) and `fleet/build.sh`. Installing stays a
  manual step.
- Last step: turn off Orca Link (set Forca as default browser), keep its code as reference.
