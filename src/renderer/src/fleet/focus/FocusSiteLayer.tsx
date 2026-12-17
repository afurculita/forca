// Forca fork: overlay seam for focus site rules and calm pages (fleet/plans/focus-tools.md, steps 2
// and 3): the blocked card over each pane of this workspace whose page a rule blocks (main already
// stopped the page), or the calm search box over a calm site's feed. The toolbar stays usable.
import { useLayoutEffect, useState } from 'react'
import { webviewRegistry } from '@/components/browser-pane/host-guest/webview-registry'
import { tabGroupBodyAnchorName } from '@/components/tab-group/retained-pane/tab-group-body-anchor'
import { useAppStoreFields } from '@/store/use-app-store-keys'
import { focusBlockForUrl, focusLockedAt } from '../../../../shared/fleet/focus/focus-sites'
import { calmSiteOfUrl, isCalmFeedUrl } from '../../../../shared/fleet/focus/calm-rules'
import { readingPageInPane } from '../reading/reading-actions'
import { useFocusBlocks } from './focus-blocks-sync'
import { useFocus } from './focus-store'
import { useFocusNow } from './use-focus-now'
import { FocusBlockedCard } from './FocusBlockedCard'
import { CalmFeedCard } from './CalmFeedCard'
import { useCalm, useCalmOn, useCalmSwitches } from './calm-store'

const PANE_SEP = '\u0001'
const PART_SEP = '\u0002'

/** Space the browser toolbar takes at the top of the pane. The webview is hidden on a failed load, so its box is read. */
function useToolbarOffset(groupId: string, pageId: string): number {
  const [offset, setOffset] = useState(0)
  useLayoutEffect(() => {
    const body = document.querySelector<HTMLElement>(
      `[data-tab-group-body-id="${CSS.escape(groupId)}"]`
    )
    let frame = 0
    const measure = (): void => {
      const outer = body?.getBoundingClientRect()
      const page = webviewRegistry.get(pageId)?.parentElement?.getBoundingClientRect()
      if (outer && page && page.height > 0) {
        setOffset(Math.max(0, Math.round(page.top - outer.top)))
        return
      }
      // A tab whose first page is blocked makes its webview a moment later; look again next frame.
      frame = requestAnimationFrame(measure)
    }
    measure()
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame)
      measure()
    })
    if (body) {
      observer.observe(body)
    }
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
    }
  }, [groupId, pageId])
  return offset
}

function PaneCard({
  groupId,
  pageId,
  url
}: {
  groupId: string
  pageId: string
  url: string
}): React.JSX.Element | null {
  const blocks = useFocusBlocks((state) => state.blocks)
  const session = useFocus((state) => state.session)
  const now = useFocusNow()
  const offset = useToolbarOffset(groupId, pageId)
  const block = focusBlockForUrl(blocks, url)
  const calmSite = calmSiteOfUrl(url)
  const calmOn = useCalmOn(calmSite)
  const shownOnce = useCalm((state) => state.shownOnce[pageId] === url)
  const calmFeed =
    calmSite && calmOn && !shownOnce && isCalmFeedUrl(calmSite, url) ? calmSite : null
  if (!block && !calmFeed) {
    return null
  }
  const anchor = tabGroupBodyAnchorName(groupId)
  return (
    <div
      style={{
        position: 'absolute',
        positionAnchor: anchor,
        top: `calc(anchor(${anchor} top) + ${offset}px)`,
        left: `anchor(${anchor} left)`,
        width: `anchor-size(${anchor} width)`,
        height: `calc(anchor-size(${anchor} height) - ${offset}px)`,
        zIndex: 30
      }}
    >
      {block ? (
        <FocusBlockedCard pageId={pageId} block={block} locked={focusLockedAt(session, now)} />
      ) : calmFeed ? (
        <CalmFeedCard pageId={pageId} url={url} site={calmFeed} />
      ) : null}
    </div>
  )
}

export function FocusSiteLayer({
  worktreeId,
  isVisible
}: {
  worktreeId: string
  isVisible: boolean
}): React.JSX.Element | null {
  const anyBlocks = useFocusBlocks((state) => state.blocks.length > 0)
  const anyCalm = Object.values(useCalmSwitches()).some(Boolean)
  // One string, so the layer re-renders only when a pane's page or its address changes.
  const panes = useAppStoreFields(
    [
      'groupsByWorktree',
      'unifiedTabsByWorktree',
      'browserTabsByWorktree',
      'browserPagesByWorkspace'
    ],
    (state) => {
      const pages = Object.values(state.browserPagesByWorkspace).flat()
      return (state.groupsByWorktree[worktreeId] ?? [])
        .map((group) => {
          const pageId = readingPageInPane(state, worktreeId, group.id)
          const page = pageId ? pages.find((candidate) => candidate.id === pageId) : undefined
          const url = page?.loadError?.validatedUrl || page?.url || ''
          return page && url ? [group.id, page.id, url].join(PART_SEP) : ''
        })
        .filter(Boolean)
        .join(PANE_SEP)
    }
  )
  if (!isVisible || (!anyBlocks && !anyCalm) || !panes) {
    return null
  }
  return (
    <>
      {panes.split(PANE_SEP).map((pane) => {
        const [groupId = '', pageId = '', url = ''] = pane.split(PART_SEP)
        return <PaneCard key={pageId} groupId={groupId} pageId={pageId} url={url} />
      })}
    </>
  )
}
