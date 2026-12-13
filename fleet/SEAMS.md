# Where the fork touches upstream files

Every upstream file the Forca stack changes, and how to resolve a rebase conflict in it. Files under
`fleet/`, `src/*/fleet/`, `src/renderer/fleet-link.html` and `tests/e2e/fleet/` are ours alone and
never conflict.

**The general rule:** keep upstream's version of the file, then add our change back on top. Each
change below is small and marked with a `Forca fork:` comment or a `fleet` import, so it is easy to
find in the old version (`git show REBASE_HEAD:<file>`). Never drop upstream's new code to keep ours.

After resolving: `git add <file>`, `git rebase --continue`, then run `fleet/sync.sh` again. It
typechecks and runs the tests. Then run the link-window e2e (`fleet/README.md`).

## Commits that are upstream PRs

These carry a whole upstream PR. When the PR merges, the rebase skips them by itself. If upstream
merged an edited version, the rebase conflicts: drop our commit (`git rebase --skip`) and take
upstream's.

| Commit                                     | Upstream PR         | Upstream files                                                                                                                                         |
| ------------------------------------------ | ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `feat(native-chat): add a copy button…`    | stablyai/orca#63142 | `comment-markdown/CommentMarkdown.tsx`, `comment-markdown-code-renderers.tsx`, `native-chat/markdown/NativeChatMarkdown.tsx`, 11 `i18n/locales/*.json` |
| `fix(native-chat): keep tab columns…`      | stablyai/orca#63142 | same PR, follow-up commit                                                                                                                              |
| `feat(cli): tab create --switch-worktree…` | stablyai/orca#63349 | `src/cli/browser/browser-tab.ts`, `src/cli/specs/browser-basic.ts`, `src/cli/workspaces/worktree-activate.ts`                                          |

While the PR is open and upstream changes the same code: keep upstream's code and re-apply the PR's
diff from the PR branch (`gh pr diff <n> -R stablyai/orca`). In a locale JSON file, keep both
upstream's new keys and ours (`native-chat.copyQuote…`).

## Fork seams

| Upstream file                                                                 | Commit            | Our change                                                                                                   | If it conflicts                                                                                                                                 |
| ----------------------------------------------------------------------------- | ----------------- | ------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/main/updater/lifecycle/updater-*.ts` (5 files)                           | updater off       | `app.isPackaged` checks become `isOfficialUpdaterEnabled()` from `src/main/fleet/fleet-updater.ts`           | Wherever upstream checks `app.isPackaged` to start, schedule or install an update, use `isOfficialUpdaterEnabled()` instead, in new checks too. |
| `src/main/updater/nudges/updater-nudge.ts`                                    | updater off       | same                                                                                                         | same                                                                                                                                            |
| `src/main/updater/releases/updater-build-selection.ts`                        | updater off       | same                                                                                                         | same                                                                                                                                            |
| `src/main/index.ts`                                                           | link window       | `import { installFleet } from './fleet'` and `installFleet()` right after `registerMainProcessIpcHandlers()` | Keep one `installFleet()` call before `app.whenReady`. It must run early: it catches links that arrive during startup.                          |
| `src/main/menu/register-app-menu.ts`                                          | link window       | `...fleetAppMenuItems(),` after `settingsItem` in the macOS app menu                                         | Put the spread back after the Settings item, wherever upstream moved it.                                                                        |
| `src/preload/index.ts`                                                        | link window       | `import { fleetApi } from './fleet/fleet-api'` and `fleet: fleetApi` in the exposed API                      | Re-add both lines.                                                                                                                              |
| `src/preload/api-types.ts`                                                    | link window       | `fleet?: FleetApi` in the API type                                                                           | Re-add the field and its import.                                                                                                                |
| `electron.vite.config.ts`                                                     | link window       | `fleetLink: resolve('src/renderer/fleet-link.html'),` in the renderer rollup `input`                         | Re-add the entry next to upstream's other HTML inputs.                                                                                          |
| `config/localization-coverage-allowlist.json`                                 | link window, icon | whole-file entries at the top: `ForcaIconDesigner.tsx`, `LinkWindowApp.tsx`, `WorkspacePicker.tsx`           | Keep upstream's list and put our entries back at the top.                                                                                       |
| `config/electron-builder.config.cjs` `protocols`                              | http/https        | a second entry `{ name: 'Web', schemes: ['http', 'https'], role: 'Viewer' }`                                 | Keep upstream's entries and add ours back.                                                                                                      |
| `config/electron-builder.config.cjs` `productName`                            | Forca name        | `process.platform === 'darwin' ? 'Forca' : 'Orca'`                                                           | Keep the ternary. Do not touch `appId` or package.json `name`: they hold the Keychain key and data folder.                                      |
| `resources/darwin/bin/orca`                                                   | Forca name        | after `ELECTRON="$CONTENTS/MacOS/Orca"`: fall back to `MacOS/Forca`                                          | Re-add the fallback line right after wherever upstream sets `ELECTRON`.                                                                         |
| `src/main/orcad/browser-providers/orcad-browser-provider.ts`                  | Forca name        | `/Applications/Forca.app/Contents/MacOS/Forca` first in the macOS `installedElectronCandidates`              | Re-add the path at the top of the macOS list.                                                                                                   |
| `src/main/startup/profile-startup/dev-instance-identity.ts`                   | Forca name        | the packaged identity's `name: 'Forca'` (`appName` stays `BASE_APP_NAME`)                                    | Change only `name`. `appName` must stay Orca.                                                                                                   |
| `src/renderer/src/components/settings/appearance/AppearancePane.tsx`          | Forca icon        | `ForcaAppIconSection` (from `@/fleet/icon/`) renders in place of `AppIconSelector`, with its import          | Keep upstream's pane and swap the one `<AppIconSelector … />` back to `<ForcaAppIconSection … />` (same props). It wraps upstream's picker.     |
| `resources/build/icon.icns`, `resources/build/icon.png`, `resources/icon.png` | Forca icon        | the default Forca icon (Liquid Glass, Sunset, Fin Orb)                                                       | Take upstream's files, then run `fleet/brand/make-default-icon.sh` to redraw ours.                                                              |

## Adding a new seam

A commit that changes an upstream file adds its row here, in the same commit, and its message ends
with a `Conflicts:` section (see `fleet/README.md`). Prefer a new file under a `fleet/` folder plus a
one-line hook over editing upstream code.
