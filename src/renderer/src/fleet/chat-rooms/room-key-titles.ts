import { translate } from '@/i18n/i18n'
import type { FleetRoomKeyActionId } from '../../../../shared/fleet/chat-rooms/room-keys-keybindings'

/** Forca fork: Settings → Shortcuts titles for a room's keys (fleet/plans/room-tree.md, step 5). */
export const FLEET_ROOM_KEY_TITLES = {
  'fleet.room.back': () =>
    translate('keybindings.title.fleetRoomBack', 'Back to the room’s previous view'),
  'fleet.room.forward': () =>
    translate('keybindings.title.fleetRoomForward', 'Forward to the room’s next view'),
  'fleet.room.toggleView': () =>
    translate('keybindings.title.fleetRoomToggleView', 'Hide or show the room’s view'),
  'fleet.room.map': () => translate('keybindings.title.fleetRoomMap', 'Show or hide the room’s map')
} satisfies Record<FleetRoomKeyActionId, () => string>
