# Plan: easier splits on a big monitor

Goal: lay out several splits on a big screen and move around them without the mouse, with no new
toolbar. Everything lives on the keyboard, on the divider, and in a chip that shows only while
it is needed.

"Split" here means a tab group: one area of the workspace with its own tab strip. Terminal panes
inside one terminal tab already have zoom, even sizes and focus keys; this plan gives the same
tools to tab groups.

## Phase 1 (this plan)

| #   | What                    | How the user does it                                                                                   |
| --- | ----------------------- | ------------------------------------------------------------------------------------------------------ |
| 1   | Zoom one split          | ⌃⌘↩ shows only the focused split. A small "Show all splits" chip at the bottom brings the others back. |
| 2   | Even out sizes          | Double-click a divider: the splits on both sides get equal room. ⌃⌘= evens out every split at once.    |
| 3   | Move focus by direction | ⌃⌘← → ↑ ↓ focuses the split on that side, and puts the cursor in it.                                   |
| 4   | Move a tab by direction | ⌃⇧⌘← → ↑ ↓ moves the current tab into the split on that side. With no split there, it makes a new one. |

Rules:

- Zoom ends by itself when the user moves focus to another split, or when a split is added or
  closed. It is not saved across restarts.
- While a chat room fills the window, the hidden panes are skipped by the focus keys.
- Double-click on a chat room's own divider keeps its current meaning (reset the room width).
- Even sizes count columns and rows: three columns get a third each, even when one column is
  split in two.
- A tab moves to a new split only when its split holds 2 or more tabs (same rule as the tab menu's
  "Move Tab to Split").
- Keys are macOS defaults. Linux and Windows get no default key (⌃ and ⌘ are the same key there,
  and Ctrl+Alt+arrows belong to the desktop). Everyone can set keys in Settings → Shortcuts.
- ⌃⇧⌘← / → also expand or shrink a selection in the code editor. The split keys win, as the
  other tab shortcuts do. Noted here in case it comes up.

## Later phases

- Phase 2: layout presets (2 columns, 3 columns, one big plus a stack, 2×2) in the pane ⋯ menu
  and the command palette. A minimum width in pixels (about 320px) in place of the 15%–85% limit.
- Phase 3: swap two splits by dragging one header onto another. Fade splits that are not focused
  (reuse the terminal fade setting). Named saved layouts per workspace.

## Code

Fork code lives in `src/renderer/src/fleet/splits/`:

- `split-geometry.ts`: pure helpers. Where each split sits, the split on a side, even ratios.
- `split-zoom-store.ts`: which split is zoomed in each workspace (memory only).
- `use-zoomed-split.ts`, `ZoomedSplitFrame.tsx`: draws the zoomed split alone, plus its chip.
- `use-split-divider.ts`: adds double-click to every divider except a chat room's.
- `split-actions.ts`: the shortcut actions.

## Seams (upstream files touched)

| File                                                                      | Change                                                                                             |
| ------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| `src/renderer/src/components/tab-group/TabGroupSplitNodeTree.tsx`         | `useSplitDivider` in place of `useChatRoomDivider`; `useZoomedSplitLayout` and `ZoomedSplitFrame`. |
| `src/shared/keybindings/types.ts`                                         | 10 `fleet.split.*` ids in `KeybindingActionId`.                                                    |
| `src/shared/keybindings/definitions-core-4.ts`                            | The 10 definitions, last in the list, spread from `fleet/splits/split-keybindings.ts`.             |
| `src/renderer/src/components/settings/shortcuts/keybinding-title-copy.ts` | The 10 titles, spread from the fork file.                                                          |
| `src/renderer/src/fleet/fleet-workspace-shortcuts.ts` (fork file)         | Dispatches the 10 shortcuts.                                                                       |
| `src/renderer/src/i18n/locales/en.json` (generated)                       | `fleet.splits.*` and `keybindings.title.fleetSplit*` keys.                                         |

## Status

- [x] Phase 1 code
- [x] Unit tests for `split-geometry.ts`
- [x] Checked in the app: `tests/e2e/fleet/split-keys.spec.ts` (macOS only)
