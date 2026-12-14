import React from 'react'
import { DropdownMenuCheckboxItem, DropdownMenuSeparator } from '@/components/ui/dropdown-menu'
import { useTranslate } from '@/i18n/use-translate'
import { useSpaces } from './spaces-store'

/** Seam in the sidebar's workspace options: turns spaces mode (one project at a time) on or off. */
export function FleetSpacesMenuItem(): React.JSX.Element {
  const t = useTranslate()
  const on = useSpaces((state) => state.on)
  return (
    <>
      <DropdownMenuCheckboxItem
        data-forca-spaces-toggle
        checked={on}
        onCheckedChange={(checked) => useSpaces.getState().setOn(checked === true)}
        onSelect={(event) => event.preventDefault()}
      >
        {t('fleet.spaces.oneAtATime', 'One project at a time')}
      </DropdownMenuCheckboxItem>
      <DropdownMenuSeparator />
    </>
  )
}
