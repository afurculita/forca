// Forca fork (fleet/plans/launcher-sidebar.md, step 4): the dashed row in a sidebar tree that shows
// where the open Start box would put a new view.
import React from 'react'
import { Plus } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'

export function StartBoxLandingRow({
  indent,
  newRoom
}: {
  /** Where the row's text starts, as the tree indents its rows. */
  indent: number
  newRoom: boolean
}): React.JSX.Element {
  const t = useTranslate()
  return (
    <div
      aria-hidden
      data-start-box-landing={newRoom ? 'new-room' : 'under'}
      className="my-px flex h-6 min-w-0 items-center gap-1.5 rounded-md border border-dashed border-primary/50 bg-primary/5 pe-1.5 text-xs text-foreground"
      style={{ paddingInlineStart: indent }}
    >
      <Plus className="size-3.5 shrink-0 text-primary" />
      <span className="min-w-0 flex-1 truncate">
        {newRoom
          ? t('fleet.startBox.landsNewRoom', 'New room')
          : t('fleet.startBox.landsHere', 'Lands here')}
      </span>
    </div>
  )
}
