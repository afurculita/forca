import { create } from 'zustand'
import { translate } from '@/i18n/i18n'
import { useSpaces } from '../spaces-store'
import type { SidebarStyle } from '../settings/SidebarStyleCards'

/** Forca fork: the onboarding Workspaces step's card, applied on Continue. */
export const useWorkspacesStepPick = create<{
  pick: SidebarStyle
  setPick: (pick: SidebarStyle) => void
}>((set) => ({
  // The plan's default for new people; the card shows it, so Continue is a visible choice.
  pick: 'spaces',
  setPick: (pick) => set({ pick })
}))

/** Continue on the Workspaces step: turn spaces mode on or off. It saves no step progress. */
export function commitFleetWorkspacesStep(): { ok: true } {
  useSpaces.getState().setOn(useWorkspacesStepPick.getState().pick === 'spaces')
  return { ok: true }
}

export const fleetWorkspacesStepCopy = {
  get title() {
    return translate('fleet.spaces.onboarding.title', 'How should the sidebar show your projects?')
  },
  get subtitle() {
    return translate(
      'fleet.spaces.onboarding.subtitle',
      'One project at a time, or all of them in one list.'
    )
  }
}

export const fleetWorkspacesStepTooltip = {
  get value() {
    return translate('fleet.spaces.onboarding.tooltip', 'Workspaces')
  }
}
