import type { KeybindingDefinition, PlatformBindings } from '../../keybindings/types'

/**
 * Forca fork: a room's keys (fleet/plans/room-tree.md, step 5). ⌃⌘[ and ⌃⌘] go back and forward
 * through the views looked at in the room on screen; ⌘[ and ⌘] stay page back/forward and terminal
 * pane focus. ⌘\ hides or shows the room's view. ⌃⌘M opens or closes the room's Map (step 7). macOS only by default: on Linux and Windows ⌃ and
 * ⌘ are one key, and Ctrl+\ is a terminal's quit signal.
 */
export const FLEET_ROOM_KEY_ACTION_IDS = [
  'fleet.room.back',
  'fleet.room.forward',
  'fleet.room.toggleView',
  'fleet.room.map'
] as const

export type FleetRoomKeyActionId = (typeof FLEET_ROOM_KEY_ACTION_IDS)[number]

function macOnly(binding: string): PlatformBindings {
  return { darwin: [binding], linux: [], win32: [] }
}

function roomKey(
  id: FleetRoomKeyActionId,
  title: string,
  binding: string,
  keywords: string[]
): KeybindingDefinition {
  return {
    id,
    title,
    group: 'Tab Navigation',
    scope: 'tabs',
    searchKeywords: ['shortcut', 'room', 'chat', 'view', ...keywords],
    defaultBindings: macOnly(binding),
    allowInTerminal: true
  }
}

export const FLEET_ROOM_KEYBINDINGS: readonly KeybindingDefinition[] = [
  roomKey('fleet.room.back', 'Back to the room’s previous view', 'Mod+Ctrl+BracketLeft', [
    'back',
    'history',
    'previous'
  ]),
  roomKey('fleet.room.forward', 'Forward to the room’s next view', 'Mod+Ctrl+BracketRight', [
    'forward',
    'history',
    'next'
  ]),
  roomKey('fleet.room.toggleView', 'Hide or show the room’s tabs', 'Mod+Backslash', [
    'hide',
    'show',
    'toggle',
    'pane'
  ]),
  roomKey('fleet.room.map', 'Show or hide the room’s map', 'Mod+Ctrl+M', [
    'map',
    'graph',
    'overview',
    'tree'
  ])
]
