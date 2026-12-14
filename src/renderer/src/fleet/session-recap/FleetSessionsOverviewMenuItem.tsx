// Forca fork: seam in the sidebar's workspace options: opens "All chats at a glance".
import type React from 'react'
import { DropdownMenuItem } from '@/components/ui/dropdown-menu'
import { useTranslate } from '@/i18n/use-translate'
import { useSessionsOverview } from './sessions-overview-store'
import { SessionsOverviewDialog } from './SessionsOverviewDialog'

export function FleetSessionsOverviewMenuItem(): React.JSX.Element {
  const t = useTranslate()
  const setOpen = useSessionsOverview((state) => state.setOpen)
  return (
    <DropdownMenuItem data-forca-sessions-overview onSelect={() => setOpen(true)}>
      {t('fleet.sessionRecap.overviewMenu', 'All chats at a glance…')}
    </DropdownMenuItem>
  )
}

/** Seam in the app root: the dialog outlives the menu that opened it. */
export function ForcaSessionsOverviewHost(): React.JSX.Element | null {
  const open = useSessionsOverview((state) => state.open)
  const setOpen = useSessionsOverview((state) => state.setOpen)
  return open ? <SessionsOverviewDialog open onOpenChange={setOpen} /> : null
}
