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

| Upstream file                                                                 | Commit                           | Our change                                                                                                                                                | If it conflicts                                                                                                                                 |
| ----------------------------------------------------------------------------- | -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/main/updater/lifecycle/updater-*.ts` (5 files)                           | updater off                      | `app.isPackaged` checks become `isOfficialUpdaterEnabled()` from `src/main/fleet/fleet-updater.ts`                                                        | Wherever upstream checks `app.isPackaged` to start, schedule or install an update, use `isOfficialUpdaterEnabled()` instead, in new checks too. |
| `src/main/updater/nudges/updater-nudge.ts`                                    | updater off                      | same                                                                                                                                                      | same                                                                                                                                            |
| `src/main/updater/releases/updater-build-selection.ts`                        | updater off                      | same                                                                                                                                                      | same                                                                                                                                            |
| `src/main/index.ts`                                                           | link window                      | `import { installFleet } from './fleet'` and `installFleet()` right after `registerMainProcessIpcHandlers()`                                              | Keep one `installFleet()` call before `app.whenReady`. It must run early: it catches links that arrive during startup.                          |
| `src/main/menu/register-app-menu.ts`                                          | link window                      | `...fleetAppMenuItems(),` after `settingsItem` in the macOS app menu                                                                                      | Put the spread back after the Settings item, wherever upstream moved it.                                                                        |
| `src/preload/index.ts`                                                        | link window                      | `import { fleetApi } from './fleet/fleet-api'` and `fleet: fleetApi` in the exposed API                                                                   | Re-add both lines.                                                                                                                              |
| `src/preload/api-types.ts`                                                    | link window                      | `fleet?: FleetApi` in the API type                                                                                                                        | Re-add the field and its import.                                                                                                                |
| `electron.vite.config.ts`                                                     | link window                      | `fleetLink: resolve('src/renderer/fleet-link.html'),` in the renderer rollup `input`                                                                      | Re-add the entry next to upstream's other HTML inputs.                                                                                          |
| `config/localization-coverage-allowlist.json`                                 | link window, icon, task trackers | whole-file entries at the top: `ForcaIconDesigner.tsx`, `LinkWindowApp.tsx`, `WorkspacePicker.tsx`, the UI files under `src/renderer/src/fleet/trackers/` | Keep upstream's list and put our entries back at the top.                                                                                       |
| `config/electron-builder.config.cjs` `protocols`                              | http/https                       | a second entry `{ name: 'Web', schemes: ['http', 'https'], role: 'Viewer' }`                                                                              | Keep upstream's entries and add ours back.                                                                                                      |
| `config/electron-builder.config.cjs` `productName`                            | Forca name                       | `process.platform === 'darwin' ? 'Forca' : 'Orca'`                                                                                                        | Keep the ternary. Do not touch `appId` or package.json `name`: they hold the Keychain key and data folder.                                      |
| `resources/darwin/bin/orca`                                                   | Forca name                       | after `ELECTRON="$CONTENTS/MacOS/Orca"`: fall back to `MacOS/Forca`                                                                                       | Re-add the fallback line right after wherever upstream sets `ELECTRON`.                                                                         |
| `src/main/orcad/browser-providers/orcad-browser-provider.ts`                  | Forca name                       | `/Applications/Forca.app/Contents/MacOS/Forca` first in the macOS `installedElectronCandidates`                                                           | Re-add the path at the top of the macOS list.                                                                                                   |
| `src/main/startup/profile-startup/dev-instance-identity.ts`                   | Forca name                       | the packaged identity's `name: 'Forca'` (`appName` stays `BASE_APP_NAME`)                                                                                 | Change only `name`. `appName` must stay Orca.                                                                                                   |
| `src/renderer/src/components/settings/appearance/AppearancePane.tsx`          | Forca icon                       | `ForcaAppIconSection` (from `@/fleet/icon/`) renders in place of `AppIconSelector`, with its import                                                       | Keep upstream's pane and swap the one `<AppIconSelector … />` back to `<ForcaAppIconSection … />` (same props). It wraps upstream's picker.     |
| `resources/build/icon.icns`, `resources/build/icon.png`, `resources/icon.png` | Forca icon                       | the default Forca icon (Liquid Glass, Sunset, Fin Orb)                                                                                                    | Take upstream's files, then run `fleet/brand/make-default-icon.sh` to redraw ours.                                                              |
| `src/main/runtime/rpc/methods/rpc-method-registry.ts`                         | task trackers                    | `import { FLEET_TRACKER_METHODS } from './fleet/fleet-trackers'` and `...FLEET_TRACKER_METHODS,` after `...JIRA_METHODS,`                                 | Re-add both lines, then run `pnpm run generate:rpc-params-catalog`.                                                                             |
| `src/main/runtime/rpc/methods/lazy-integration-rpc-method-groups.ts`          | task trackers                    | a `prefixRpcMethodGroup(['fleetTrackers.'], …FLEET_TRACKER_METHODS)` entry before the `computer.` group                                                   | Re-add the entry anywhere in the list. Without it the desktop answers `Unknown method: fleetTrackers.*`.                                        |
| `src/shared/rpc-contract/rpc-params-catalog.generated.ts`                     | task trackers                    | generated `fleetTrackers.*` rows                                                                                                                          | Never merge by hand: take upstream's file, then run `pnpm run generate:rpc-params-catalog`.                                                     |
| `src/renderer/src/components/settings/integrations/IntegrationsPane.tsx`      | task trackers                    | `import { FleetTrackersSettings } …` and `<FleetTrackersSettings hostScope={hostScope} />` after the Task providers group                                 | Re-add both after upstream's last `SettingsGroup`.                                                                                              |
| `src/main/runtime/rpc/callers/teammate-method-classes.json`                   | task trackers                    | the 15 `fleetTrackers.*` names in `refused`, before the `jira.*` names                                                                                    | Keep upstream's file and put the 15 names back in `refused`. A shared bot teammate must never reach them.                                       |
| `src/renderer/src/components/tab-bar/create-entry/TabBarCreateEntry.tsx`      | new tab: Ask agent               | `withAskAgentRows(rows, entries, query, terminalPending, firstEntryKind)` wraps `activeOptions`; input `h-11 text-sm` (was `h-9 text-xs`); results `pt-1` | Wrap upstream's array again (entries are `undefined` in terminal query mode; kind is `options[0]?.classification.kind`). Re-apply the sizes.    |
| `src/renderer/src/components/tab-bar/create-entry/TabBarCreateEntryRow.tsx`   | new tab: Ask agent               | `isAskAgentOption` branch above `botChat` in `getActionPresentation`; rows `h-8 gap-2 px-2 text-xs` (was `h-6 gap-1.5 px-1 text-[11px]`)                  | Re-add the branch above the `botChat` one. Re-apply the sizes and the label's `text-foreground`.                                                |
| `src/renderer/src/components/tab-bar/create-menu/TabBarNewTabMenuContent.tsx` | new tab: Ask agent               | menu width `w-96` (upstream `w-72`)                                                                                                                       | Keep upstream's class list and swap the width back.                                                                                             |

## Task trackers: the `fleet` task source

Phase 2 of `fleet/plans/task-trackers.md` adds `'fleet'` to Orca's task sources and linked items.
Every hook is marked `Forca fork:` or is a `'fleet'` entry next to `'jira'`. **The general fix:
wherever upstream lists `'jira'` (or `'linear' | 'jira'`) in these files, keep `'fleet'` beside it.**
`src/shared/fleet/trackers/fleet-linked-item.test.ts` fails if a linked fleet task stops surviving
a save, so run it after a sync.

| Upstream file                                                                                        | Our change                                                                                                                       |
| ---------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `src/shared/work-items/task-providers.ts`                                                            | `'fleet'` in `TaskProvider` and `TASK_PROVIDERS`; always available (with Jira's branch)                                          |
| `src/shared/work-items/task-provider-identity.ts`                                                    | `FleetTaskProviderIdentity` (`adapter`, `sourceId`, `sourceLabel`) and a `'fleet'` case in its 3 switches and 1 map              |
| `src/shared/work-items/task-source-context.ts`                                                       | `case 'fleet':` in `normalizeTaskProvider`                                                                                       |
| `src/shared/worktree/types.ts`                                                                       | `'fleet'` in both linked-item provider unions; `fleetKey?` on `WorkspaceLinkedItem`                                              |
| `src/shared/workspace-attachments/workspace-linked-item.ts`                                          | `'fleet'` allowed; `fleetKey` kept and compared                                                                                  |
| `src/shared/workspace-attachments/workspace-attachment-normalization.ts`                             | `'fleet'` allowed, issue-only, number 0 with `fleetKey` as identifier, `forca-task:` links, identity and `toWorkspaceLinkedItem` |
| `src/shared/workspace-attachments/workspace-attachments.ts`                                          | `'fleet'` uses its identifier as the label                                                                                       |
| `src/shared/workspace-attachments/workspace-reference-identity.ts`                                   | `case 'fleet':` returns no external URL                                                                                          |
| `src/shared/workspace/naming/workspace-name.ts`                                                      | `'fleet'` in `WorkspaceIntentWorkItem.provider`                                                                                  |
| `src/shared/new-workspace/workspace-source.ts`                                                       | `'fleet'` kept on repo change                                                                                                    |
| `src/renderer/src/components/task-page/Content.tsx`                                                  | `taskSource === 'fleet' ? <TaskPageFleetContent …/>` before the Jira fallback                                                    |
| `src/renderer/src/components/task-page/task-page-localized-options.tsx`                              | a `fleet` entry in `getSourceOptions`                                                                                            |
| `src/renderer/src/components/task-page/task-page-list-chrome-visibility.ts`                          | `case 'fleet': return false`                                                                                                     |
| `src/renderer/src/components/task-page/use-task-page-source-display.ts`                              | `'fleet'` treated as host-backed like Linear and Jira                                                                            |
| `src/renderer/src/components/task-page/source-selection/task-source-context-summary.ts`              | `'fleet'` in the account-backed union and its 2 switches                                                                         |
| `src/renderer/src/components/sidebar/chrome/SidebarTaskNavButton.tsx`                                | `<FleetTaskShortcut />` after the Jira shortcut                                                                                  |
| `src/renderer/src/components/settings/tasks/TasksPane.tsx`                                           | `fleet: FLEET_TASK_PROVIDER_META` and a `<FleetTaskSourceSetup>` branch                                                          |
| `src/renderer/src/components/settings/tasks/use-task-source-provider-readiness.ts`                   | `fleet: { connected: true, … }`                                                                                                  |
| `src/renderer/src/components/automations/details/automation-source-display.ts`                       | `'fleet'` cases in 2 switches                                                                                                    |
| `src/renderer/src/components/sidebar/workspace-card/review/WorktreeReferenceStack.tsx`               | fleet label and icon                                                                                                             |
| `src/renderer/src/components/sidebar/workspace-card/review/workspace-reference-details.ts`           | `'fleet'` is never a review                                                                                                      |
| `src/renderer/src/components/sidebar/workspace-card/metadata/worktree-attachment-editing.ts`         | `fleet: 'Task'` label                                                                                                            |
| `src/renderer/src/components/sidebar/workspace-creation/folder/folder-workspace-source-selection.ts` | copies `fleetKey`; without it the link is dropped on save                                                                        |
| `src/renderer/src/lib/workspace/search/worktrees/worktree-palette-evidence.ts`                       | `'fleet'` is a task, not a review                                                                                                |
| `src/renderer/src/hooks/composer-state/derived-model.ts`                                             | `'fleet'` in `linkedWorkItemProvider`                                                                                            |
| `src/renderer/src/store/slices/ui/ui-slice-contract-core.ts`                                         | `'fleet'` in the composer draft provider union                                                                                   |

## Split panes that take only some tab kinds

Each split pane's ⋯ menu has "Tabs in this pane": Any tab, or only Terminals, Chats, Browsers or
Files. The code is in `src/renderer/src/fleet/pane-tab-kinds/`; the choice is saved in the renderer's
`localStorage` by group id, so no upstream type or schema changes. Every hook is marked `Forca fork:`. Its two UI files
are whole-file entries in `config/localization-coverage-allowlist.json`.
**The general fix: keep upstream's new code and wrap the placement it computes in our call again.**

| Upstream file                                                             | Our change                                                                                                     |
| ------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `src/renderer/src/store/slices/tabs/tabs-create-actions.ts`               | `routeUnifiedTabPlacement(resolveUnifiedTabCreatePlacement(…), …)`; a routed tab makes its group active        |
| `src/renderer/src/store/slices/tabs/tabs-group-actions.ts`                | `ensureWorktreeRootGroup` wraps its placement in `routeUnifiedTabPlacement` (chat launch slots)                |
| `src/renderer/src/store/terminals/tabs/creation/terminal-tab-creation.ts` | `validTargetGroupId = routeTerminalTargetGroup({…})` (the call also checks the group is live)                  |
| `src/renderer/src/store/slices/editor/tabs/editor-open-target-group.ts`   | exported `resolveEditorOpenTargetGroupId` wraps the old body, renamed `…Unrouted`, in `routeEditorTargetGroup` |
| `src/renderer/src/store/slices/tabs/tabs-drop-actions.ts`                 | non-split drop returns early when `paneRefusesTabMove(…)`                                                      |
| `src/renderer/src/store/slices/tabs/tabs-move-actions.ts`                 | returns early when `paneRefusesTabMove(…)`                                                                     |
| `src/renderer/src/components/tab-group/panel/TabGroupPaneActionsMenu.tsx` | `<PaneAllowedTabsSubmenu>` above "Close split pane"                                                            |
| `src/renderer/src/components/tab-group/panel/TabGroupStripActions.tsx`    | `<PaneAllowedTabsBadge>` first in the strip actions                                                            |

## Adding a new seam

A commit that changes an upstream file adds its row here, in the same commit, and its message ends
with a `Conflicts:` section (see `fleet/README.md`). Prefer a new file under a `fleet/` folder plus a
one-line hook over editing upstream code.
