import { translate } from '@/i18n/i18n'
import type { FleetSplitActionId } from '../../../../shared/fleet/split-keybindings'

/** Forca fork: Settings → Shortcuts titles for the split keys (fleet/plans/split-layouts.md). */
export const FLEET_SPLIT_KEYBINDING_TITLES = {
  'fleet.split.zoom': () =>
    translate('keybindings.title.fleetSplitZoom', 'Zoom split / show all splits'),
  'fleet.split.evenOut': () =>
    translate('keybindings.title.fleetSplitEvenOut', 'Even out split sizes'),
  'fleet.split.focusLeft': () =>
    translate('keybindings.title.fleetSplitFocusLeft', 'Focus split on the left'),
  'fleet.split.focusRight': () =>
    translate('keybindings.title.fleetSplitFocusRight', 'Focus split on the right'),
  'fleet.split.focusUp': () =>
    translate('keybindings.title.fleetSplitFocusUp', 'Focus split above'),
  'fleet.split.focusDown': () =>
    translate('keybindings.title.fleetSplitFocusDown', 'Focus split below'),
  'fleet.split.moveTabLeft': () =>
    translate('keybindings.title.fleetSplitMoveTabLeft', 'Move tab to split on the left'),
  'fleet.split.moveTabRight': () =>
    translate('keybindings.title.fleetSplitMoveTabRight', 'Move tab to split on the right'),
  'fleet.split.moveTabUp': () =>
    translate('keybindings.title.fleetSplitMoveTabUp', 'Move tab to split above'),
  'fleet.split.moveTabDown': () =>
    translate('keybindings.title.fleetSplitMoveTabDown', 'Move tab to split below')
} satisfies Record<FleetSplitActionId, () => string>
