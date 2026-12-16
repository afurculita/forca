// Forca fork: overlay seam for reading mode (fleet/plans/reading-mode.md, step 1): the reading
// view over each pane of this workspace whose page has it open. It also starts the watch that keeps
// the site of a tab closed while in the view, and ✦ Ask on a selection (step 3).
import { Fragment, useEffect } from 'react'
import { useAppStoreFields } from '@/store/use-app-store-keys'
import { readingPageInPane } from './reading-actions'
import { useReadingPrefs } from './reading-prefs'
import { useReading } from './reading-store'
import { watchClosedReadingPages } from './reading-site-memory'
import { ReadingAskSelection } from './ReadingAskSelection'
import { ReadingView } from './ReadingView'

const PANE_SEP = '\u0001'
const PART_SEP = '\u0002'

export function ReadingLayer({
  worktreeId,
  isVisible
}: {
  worktreeId: string
  isVisible: boolean
}): React.JSX.Element | null {
  // One string, so the hook re-renders only when a pane starts or stops showing a page.
  const panes = useAppStoreFields(
    ['groupsByWorktree', 'unifiedTabsByWorktree', 'browserTabsByWorktree'],
    (state) =>
      (state.groupsByWorktree[worktreeId] ?? [])
        .map((group) => {
          const pageId = readingPageInPane(state, worktreeId, group.id)
          return pageId ? `${group.id}${PART_SEP}${pageId}` : ''
        })
        .filter(Boolean)
        .join(PANE_SEP)
  )
  const open = useReading((s) => s.open)
  const enabled = useReadingPrefs((s) => s.enabled)
  useEffect(() => watchClosedReadingPages(), [])
  if (!isVisible || !enabled || !panes) {
    return null
  }
  return (
    <>
      {panes.split(PANE_SEP).map((pane) => {
        const [groupId = '', pageId = ''] = pane.split(PART_SEP)
        const article = open[pageId]
        return article ? (
          <Fragment key={pageId}>
            <ReadingView groupId={groupId} pageId={pageId} article={article} />
            <ReadingAskSelection worktreeId={worktreeId} groupId={groupId} pageId={pageId} />
          </Fragment>
        ) : null
      })}
    </>
  )
}
