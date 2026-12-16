import type { KeybindingDefinition, PlatformBindings } from '../keybindings/types'

/**
 * Forca fork: the split keys (fleet/plans/split-layouts.md). macOS only by default: on Linux and
 * Windows ⌃ and ⌘ are one key, and Ctrl+Alt+arrows belong to the desktop.
 */
export const FLEET_SPLIT_ACTION_IDS = [
  'fleet.split.zoom',
  'fleet.split.evenOut',
  'fleet.split.focusLeft',
  'fleet.split.focusRight',
  'fleet.split.focusUp',
  'fleet.split.focusDown',
  'fleet.split.moveTabLeft',
  'fleet.split.moveTabRight',
  'fleet.split.moveTabUp',
  'fleet.split.moveTabDown'
] as const

export type FleetSplitActionId = (typeof FLEET_SPLIT_ACTION_IDS)[number]

function macOnly(binding: string): PlatformBindings {
  return { darwin: [binding], linux: [], win32: [] }
}

function splitKey(
  id: FleetSplitActionId,
  title: string,
  binding: string,
  keywords: string[]
): KeybindingDefinition {
  return {
    id,
    title,
    group: 'Tab Navigation',
    scope: 'tabs',
    searchKeywords: ['shortcut', 'split', 'pane', 'group', ...keywords],
    defaultBindings: macOnly(binding),
    allowInTerminal: true
  }
}

export const FLEET_SPLIT_KEYBINDINGS: readonly KeybindingDefinition[] = [
  splitKey('fleet.split.zoom', 'Zoom split / show all splits', 'Mod+Ctrl+Enter', [
    'zoom',
    'maximize',
    'expand',
    'fill'
  ]),
  splitKey('fleet.split.evenOut', 'Even out split sizes', 'Mod+Ctrl+Equal', [
    'equalize',
    'even',
    'balance',
    'size',
    'resize'
  ]),
  splitKey('fleet.split.focusLeft', 'Focus split on the left', 'Mod+Ctrl+ArrowLeft', [
    'focus',
    'left'
  ]),
  splitKey('fleet.split.focusRight', 'Focus split on the right', 'Mod+Ctrl+ArrowRight', [
    'focus',
    'right'
  ]),
  splitKey('fleet.split.focusUp', 'Focus split above', 'Mod+Ctrl+ArrowUp', ['focus', 'up']),
  splitKey('fleet.split.focusDown', 'Focus split below', 'Mod+Ctrl+ArrowDown', ['focus', 'down']),
  splitKey('fleet.split.moveTabLeft', 'Move tab to split on the left', 'Mod+Ctrl+Shift+ArrowLeft', [
    'move',
    'tab',
    'left'
  ]),
  splitKey(
    'fleet.split.moveTabRight',
    'Move tab to split on the right',
    'Mod+Ctrl+Shift+ArrowRight',
    ['move', 'tab', 'right']
  ),
  splitKey('fleet.split.moveTabUp', 'Move tab to split above', 'Mod+Ctrl+Shift+ArrowUp', [
    'move',
    'tab',
    'up'
  ]),
  splitKey('fleet.split.moveTabDown', 'Move tab to split below', 'Mod+Ctrl+Shift+ArrowDown', [
    'move',
    'tab',
    'down'
  ])
]
