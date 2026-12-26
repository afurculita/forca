import React from 'react'
import {
  Columns2,
  Copy,
  CopyPlus,
  FolderOpen,
  FolderTree,
  Globe,
  ListX,
  Pencil,
  Pin,
  PinOff,
  RotateCw,
  Signpost,
  X
} from 'lucide-react'
import { DropdownMenuItem, DropdownMenuSeparator } from '@/components/ui/dropdown-menu'
import { ShareRowMenuItem } from '../../chat-rooms/ShareRowMenuItem'
import { ShowTooRowMenuItem } from '../../chat-rooms/ShowTooRowMenuItem'
import { BesideRowMenuItem } from '../../chat-rooms/BesideRowMenuItem'
import { useAppStore } from '@/store/index'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { openAppHttpLink } from '@/lib/browser/navigation/app-http-link-open'
import {
  canMoveTabToNewPaneColumn,
  moveTabToNewPaneColumn
} from '@/components/tab-bar/pane-actions/tab-move-to-pane-column'
import { TabWindowMenuItems } from '@/components/tab-bar/pane-actions/TabWindowMenuItems'
import { useTabWindowMenuModel } from '@/components/tab-bar/pane-actions/tab-window-menu-model'
import {
  getOpenFileRevealOwner,
  getRevealInFileManagerLabel,
  getWorkspaceFileRevealOwner,
  revealInFileManager
} from '@/lib/files/os-open/reveal-in-file-manager'
import { formatClipboardFilePath } from '@/lib/clipboard/clipboard-file-path'
import { webviewRegistry } from '@/lib/browser/guest/webview-registry'
import { reloadBrowserPageWebview } from '@/components/browser-pane/navigate/browser-reload-action'
import type { BrowserWorkspace } from '../../../../../shared/browser/workspaces/browser-workspace-types'
import { RoomMoveMenuItems } from '../../chat-rooms/RoomMoveMenuItems'
import { closeChipTab } from '../../chat-rooms/chat-chips-actions'
import { isTasksTabAddress } from '../../forca-url/page-tab/forca-page-tab'
import { useChatRename } from '../../sidebar-menus/chat-rename-store'
import { KeepLoadedMenuItem } from '../keep-loaded/KeepLoadedMenuItem'
import { localPagePath } from './PageIcon'
import { copyCleanLink } from '../../adblock/copy-clean-link'
import { useLinkLog } from '../../link-routing/link-log'
import { showWhyHere } from '../../link-routing/land-in'
import { CopyLinkMenuItem } from '../../forca-url/copy-link/CopyLinkMenuItem'
import { linkForTab } from '../../forca-url/copy-link/tab-link'
import {
  filePageInExplorer,
  showFilePageInExplorer
} from '../file-page-explorer/file-page-explorer'

const ICON = 'size-3.5 shrink-0'

function copy(text: string): void {
  void window.api.ui.writeClipboardText(text)
}

/**
 * Reloads a page from the sidebar, even out of sight. A page with no live view (asleep, or its
 * view was lost) is shown instead, which loads it again.
 */
function reloadPage(page: BrowserWorkspace, show: () => void): void {
  const webview = webviewRegistry.get(page.activePageId ?? page.id)
  const result = webview ? reloadBrowserPageWebview(webview, { ignoreCache: false }) : null
  if (result === null || result === 'guest-missing' || result === 'nothing-to-reload') {
    show()
  }
}

/** Copy Path, Copy Relative Path and Reveal in Finder for a file. */
function PathItems({
  path,
  relativePath,
  owner
}: {
  path: string
  relativePath: string | null
  /** Read when an item is picked, so it is never a stale answer from an earlier render. */
  owner: () => ReturnType<typeof getOpenFileRevealOwner>
}): React.JSX.Element {
  return (
    <>
      <DropdownMenuItem onSelect={() => copy(formatClipboardFilePath(path, owner()))}>
        <Copy className={ICON} />
        Copy Path
      </DropdownMenuItem>
      {relativePath ? (
        <DropdownMenuItem onSelect={() => copy(relativePath)}>
          <Copy className={ICON} />
          Copy Relative Path
        </DropdownMenuItem>
      ) : null}
      <DropdownMenuItem onSelect={() => void revealInFileManager(path, owner())}>
        <FolderOpen className={ICON} />
        {getRevealInFileManagerLabel()}
      </DropdownMenuItem>
    </>
  )
}

/**
 * Everything a sidebar tab row offers, by the tab's kind: open it beside, move it to another
 * window, pin it; copy a page's link or a file's path, reveal it, open a page elsewhere or twice,
 * rename a terminal; move it into or out of a room, keep a page loaded; close it or the others.
 */
export function TabRowMenuItems({
  worktreeId,
  tabId,
  onDone,
  onRename
}: {
  worktreeId: string
  tabId: string
  onDone: () => void
  /** Rename in place (the pane head, no-tab-strip.md); terminals and chats only. */
  onRename?: () => void
}): React.JSX.Element | null {
  const tab = useAppStoreKey(
    'unifiedTabsByWorktree',
    (all) => all[worktreeId]?.find((entry) => entry.id === tabId) ?? null
  )
  const page = useAppStoreKey('browserTabsByWorktree', (all) =>
    tab?.contentType === 'browser'
      ? (all[worktreeId]?.find((entry) => entry.id === tab.entityId) ?? null)
      : null
  )
  const file = useAppStoreKey('openFiles', (files) =>
    tab && (tab.contentType === 'editor' || tab.contentType === 'diff')
      ? (files.find((entry) => entry.id === tab.entityId) ?? null)
      : null
  )
  // A link from another app opened this page: the menu can say why it landed here.
  const cameByLink = useLinkLog((log) =>
    page ? log.landings.some((entry) => entry.tabId === page.id) : false
  )
  const windowModel = useTabWindowMenuModel({
    worktreeId,
    tabId,
    groupId: tab?.groupId ?? '',
    scope: 'tab'
  })
  if (!tab) {
    return null
  }
  const localPath = localPagePath(page?.url ?? null)
  // Why a plain read: the menu mounts fresh each time it opens.
  const explorerPath = filePageInExplorer(useAppStore.getState(), worktreeId, page?.url)
  const canSplit = canMoveTabToNewPaneColumn(tabId, tab.groupId)
  const show = (): void => useAppStore.getState().activateTab(tabId, { worktreeId })
  return (
    <>
      <ShareRowMenuItem worktreeId={worktreeId} tabId={tabId} onDone={onDone} />
      <ShowTooRowMenuItem worktreeId={worktreeId} tabId={tabId} onDone={onDone} />
      <BesideRowMenuItem worktreeId={worktreeId} tabId={tabId} onDone={onDone} />
      {canSplit ? (
        <DropdownMenuItem
          onSelect={() => {
            moveTabToNewPaneColumn({
              worktreeId,
              unifiedTabId: tabId,
              groupId: tab.groupId,
              direction: 'right'
            })
            show()
          }}
        >
          <Columns2 className={ICON} />
          Open to the Side
        </DropdownMenuItem>
      ) : null}
      {windowModel ? <TabWindowMenuItems model={windowModel} menuKind="dropdown" /> : null}
      <DropdownMenuItem
        onSelect={() => {
          const state = useAppStore.getState()
          if (tab.isPinned) {
            state.unpinTab(tabId)
          } else {
            state.pinTab(tabId)
          }
        }}
      >
        {tab.isPinned ? <PinOff className={ICON} /> : <Pin className={ICON} />}
        {tab.isPinned ? 'Unpin Tab' : 'Pin Tab'}
      </DropdownMenuItem>
      {onRename && (tab.contentType === 'terminal' || tab.contentType === 'agent-session') ? (
        <DropdownMenuItem data-forca-tab-rename onSelect={onRename}>
          <Pencil className={ICON} />
          Rename…
        </DropdownMenuItem>
      ) : tab.contentType === 'terminal' ? (
        <DropdownMenuItem
          onSelect={() =>
            useChatRename
              .getState()
              .open({ tabId: tab.entityId, title: tab.customLabel ?? tab.label })
          }
        >
          <Pencil className={ICON} />
          Rename…
        </DropdownMenuItem>
      ) : null}
      {/* A page copies its own address below; chats, terminals and files copy their forca:// or
          file:// link (FOR-425). */}
      {page ? null : <CopyLinkMenuItem url={linkForTab(tab, file?.filePath ?? null)} />}
      {page ? (
        <>
          <DropdownMenuSeparator />
          {cameByLink ? (
            <DropdownMenuItem data-forca-tab-why-here onSelect={() => showWhyHere(page.id)}>
              <Signpost className={ICON} />
              Why did this open here?
            </DropdownMenuItem>
          ) : null}
          <DropdownMenuItem onSelect={() => reloadPage(page, show)}>
            <RotateCw className={ICON} />
            Reload
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => void copyCleanLink(page.url)}>
            <Copy className={ICON} />
            Copy Link
          </DropdownMenuItem>
          {explorerPath ? (
            <DropdownMenuItem onSelect={() => showFilePageInExplorer(worktreeId, explorerPath)}>
              <FolderTree className={ICON} />
              Show in Explorer
            </DropdownMenuItem>
          ) : null}
          {localPath ? (
            <PathItems
              path={localPath}
              relativePath={null}
              owner={() => getWorkspaceFileRevealOwner(useAppStore.getState(), worktreeId, {})}
            />
          ) : null}
          <DropdownMenuItem
            onSelect={() => openAppHttpLink(page.url, { worktreeId, destination: 'system' })}
          >
            <Globe className={ICON} />
            Open in Default Browser
          </DropdownMenuItem>
          <DropdownMenuItem
            onSelect={() =>
              useAppStore.getState().createBrowserTab(worktreeId, page.url, {
                title: page.title,
                afterTabId: tabId,
                sessionProfileId: page.sessionProfileId ?? null,
                browserRuntimeEnvironmentId: null
              })
            }
          >
            <CopyPlus className={ICON} />
            Duplicate
          </DropdownMenuItem>
        </>
      ) : null}
      {file ? (
        <>
          <DropdownMenuSeparator />
          <PathItems
            path={file.filePath}
            relativePath={file.relativePath}
            owner={() => getOpenFileRevealOwner(useAppStore.getState(), file)}
          />
        </>
      ) : null}
      <DropdownMenuSeparator />
      {/* Forca fork (FOR-450): "Move to chat…" and "Move out of room" change its room. */}
      <RoomMoveMenuItems worktreeId={worktreeId} tabId={tabId} onDone={onDone} />
      {page ? <KeepLoadedMenuItem browserTabId={page.id} menuKind="dropdown" /> : null}
      <DropdownMenuSeparator />
      {page && isTasksTabAddress(page.url) ? null : (
        <DropdownMenuItem
          onSelect={() => {
            closeChipTab(worktreeId, tabId)
            onDone()
          }}
        >
          <X className={ICON} />
          Close Tab
        </DropdownMenuItem>
      )}
      <DropdownMenuItem
        disabled={tab.isPinned}
        onSelect={() => useAppStore.getState().closeOtherTabs(tabId)}
      >
        <ListX className={ICON} />
        Close Other Tabs
      </DropdownMenuItem>
    </>
  )
}
