import { useEffect, useState } from 'react'
import { create } from 'zustand'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { BrowserFavicon } from '@/components/browser-pane/describe-page/browser-favicon'
import { webviewRegistry } from '@/components/browser-pane/host-guest/webview-registry'
import { activateAndRevealWorkspace } from '@/lib/workspace/activation/worktree-activation'
import { useTranslate } from '@/i18n/use-translate'
import { installWindowVisibilityInterval } from '@/lib/window-activity/window-visibility-interval'
import { useAppStore } from '@/store/index'
import type { AppState } from '@/store/types'
import { useAppStoreFields } from '@/store/use-app-store-keys'
import { selectChatRoomTab } from '../chat-rooms/chat-room-actions'
import { findBrowserPageTab } from '../chat-rooms/tab-owner-resolve'
import { useShallow } from '@/store/shallow'
import {
  findChatTab,
  useFleetAgentDrive,
  useAgentDrivePages,
  type AgentDrive
} from './use-agent-drive'
import { AgentFace, useAgentDriveLine } from './AgentDriveTab'
import type { PageDrive } from './agent-drive-model'
import { useAgentDrive } from './agent-drive-store'
import './agent-drive.css'

// Forca fork: design 7, after Aside's live view of every tab its agents use. One shortcut shows
// every page an agent drives or just drove, in every room, with a live picture of each.

const THUMB_REFRESH_MS = 2_000

type PageInfoField = 'browserTabsByWorktree' | 'browserPagesByWorkspace' | 'unifiedTabsByWorktree'
const THUMB_WIDTH = 360

const useOverviewOpen = create<{
  open: boolean
  setOpen: (open: boolean) => void
}>((set) => ({
  open: false,
  setOpen: (open) => set({ open })
}))

/** The shortcut's action. True when it did something. */
export function toggleAgentDriveOverview(): boolean {
  const { open, setOpen } = useOverviewOpen.getState()
  setOpen(!open)
  return true
}

/** A picture of the page, taken again every couple of seconds while the overview is open. */
function useLiveThumbnail(pageId: string): string | null {
  const [src, setSrc] = useState<string | null>(null)
  useEffect(() => {
    let cancelled = false
    const capture = async (): Promise<void> => {
      const webview = webviewRegistry.get(pageId)
      if (!webview) {
        return
      }
      try {
        const image = await webview.capturePage()
        if (!cancelled && !image.isEmpty()) {
          setSrc(image.resize({ width: THUMB_WIDTH }).toDataURL())
        }
      } catch {
        // A page asleep or mid-reload has no picture; the card keeps the last one.
      }
    }
    void capture()
    // Only while the overview is open, and paused while the window is hidden.
    const stop = installWindowVisibilityInterval({
      run: () => void capture(),
      intervalMs: THUMB_REFRESH_MS
    })
    return () => {
      cancelled = true
      stop()
    }
  }, [pageId])
  return src
}

function openPage(pageId: string, close: () => void): void {
  const state = useAppStore.getState()
  const found = findBrowserPageTab(state, pageId)
  if (!found) {
    return
  }
  close()
  const page = overviewPages.get(pageId)
  const chatTab = page ? findChatTab(state, found.worktreeId, page.agentSessionId) : null
  if (chatTab && chatTab.worktreeId === found.worktreeId) {
    selectChatRoomTab(found.worktreeId, chatTab.id, found.tab.id)
    return
  }
  if (state.activeWorktreeId !== found.worktreeId) {
    activateAndRevealWorkspace(found.worktreeId)
  }
  state.activateTab(found.tab.id, { worktreeId: found.worktreeId })
}

/** The pages the overview shows, for its click handler. */
const overviewPages = new Map<string, PageDrive>()

function ago(ms: number, t: ReturnType<typeof useTranslate>): string {
  const minutes = Math.round(ms / 60_000)
  return minutes < 1
    ? t('fleet.agentDrive.overview.justNow', 'just now')
    : t('fleet.agentDrive.overview.minutesAgo', '{{count}} min ago', {
        count: minutes
      })
}

function LiveLine({ drive }: { drive: AgentDrive }): React.JSX.Element {
  return <span>{useAgentDriveLine(drive, '')}</span>
}

function PageCard({
  page,
  close
}: {
  page: PageDrive
  close: () => void
}): React.JSX.Element | null {
  const t = useTranslate()
  const thumb = useLiveThumbnail(page.pageId)
  const now = useAgentDrive((store) => store.now)
  const drive = useFleetAgentDrive([page.pageId])
  const info = useAppStoreFields(
    ['browserTabsByWorktree', 'browserPagesByWorkspace', 'unifiedTabsByWorktree'],
    useShallow((state: Pick<AppState, PageInfoField>) => {
      const found = findBrowserPageTab(state, page.pageId)
      if (!found) {
        return null
      }
      const browserTab = state.browserTabsByWorktree[found.worktreeId]?.find(
        (entry) => entry.id === found.tab.entityId
      )
      const chat = findChatTab(state, found.worktreeId, page.agentSessionId)
      return {
        title: found.tab.label,
        faviconUrl: browserTab?.faviconUrl ?? null,
        chatLabel: chat?.label ?? null
      }
    })
  )
  if (!info) {
    return null
  }
  overviewPages.set(page.pageId, page)
  return (
    <button
      type="button"
      data-fleet-agent-drive={drive?.state}
      onClick={() => openPage(page.pageId, close)}
      className={`group flex flex-col gap-1.5 rounded-lg border bg-card p-1.5 text-left text-xs transition-colors hover:bg-accent hover:text-accent-foreground ${
        drive ? 'orca-agent-drive-card' : 'opacity-70'
      }`}
    >
      <div className="relative aspect-[16/10] overflow-hidden rounded-md bg-muted">
        {thumb ? (
          <img src={thumb} alt="" className="size-full object-cover object-top" />
        ) : (
          <div className="grid size-full place-items-center">
            <BrowserFavicon faviconUrl={info.faviconUrl} className="size-6 opacity-60" />
          </div>
        )}
      </div>
      <div className="flex min-w-0 items-center gap-1.5 px-0.5">
        <BrowserFavicon faviconUrl={info.faviconUrl} className="size-3 shrink-0" />
        <span className="truncate font-medium">{info.title}</span>
      </div>
      <div className="flex min-w-0 items-center gap-1.5 px-0.5 text-[11px]">
        <span className="orca-agent-drive-avatar" aria-hidden="true">
          <AgentFace agent={drive?.agent ?? null} />
        </span>
        <span className="truncate">
          {drive ? (
            <LiveLine drive={drive} />
          ) : (
            <span className="text-muted-foreground">
              {t('fleet.agentDrive.overview.finished', 'finished {{when}}', {
                when: ago(now - page.lastActedAt, t)
              })}
            </span>
          )}
        </span>
      </div>
      {info.chatLabel ? (
        <div className="truncate px-0.5 text-[11px] text-muted-foreground">
          {t('fleet.agentDrive.overview.inRoom', 'in {{room}}', {
            room: info.chatLabel
          })}
        </div>
      ) : null}
    </button>
  )
}

/** Forca fork: every page agents drive, one shortcut away. Mounted once with the app's dialogs. */
export function AgentDriveOverview(): React.JSX.Element {
  const t = useTranslate()
  const open = useOverviewOpen((state) => state.open)
  const setOpen = useOverviewOpen((state) => state.setOpen)
  const pages = useAgentDrivePages()
  const close = (): void => setOpen(false)
  const live = pages.filter((page) => page.active || page.held).length
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>
            {live === 0
              ? t('fleet.agentDrive.overview.titleNone', 'No agent is driving a page right now')
              : t('fleet.agentDrive.overview.title', '{{count}} pages agents are driving', {
                  count: live
                })}
          </DialogTitle>
          <DialogDescription>
            {t(
              'fleet.agentDrive.overview.description',
              'Click a page to open it next to its chat.'
            )}
          </DialogDescription>
        </DialogHeader>
        {open && pages.length > 0 ? (
          <div className="grid scrollbar-sleek max-h-[60vh] grid-cols-2 gap-3 overflow-y-auto sm:grid-cols-3">
            {pages.map((page) => (
              <PageCard key={page.pageId} page={page} close={close} />
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">
            {t(
              'fleet.agentDrive.overview.empty',
              'When an agent uses the browser, its pages show up here.'
            )}
          </p>
        )}
      </DialogContent>
    </Dialog>
  )
}
