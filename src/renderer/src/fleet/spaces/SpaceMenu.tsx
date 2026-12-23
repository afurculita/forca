import React, { useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Copy,
  FolderOpen,
  FolderPlus,
  MessageSquarePlus,
  Palette,
  Pin,
  PinOff,
  Plus,
  // `Shapes` is lucide-react's own export name; exempted in config/oxlint-anti-slop.json.
  Shapes,
  SlidersHorizontal,
  SquareArrowRight,
  Trash2
} from 'lucide-react'
import { useAppStore } from '@/store/index'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { RepositoryIconColorSection } from '@/components/settings/repository/identity/RepositoryIconColorSection'
import {
  RepoHeaderWindowMenuItems,
  getProjectHeaderWindowEntries,
  type ResolvedProjectWindowEntry
} from '@/components/sidebar/worktree-list/rows/RepoHeaderWindowMenuItems'
import { getLocalFileManagerLabel } from '@/lib/files/os-open/local-file-manager-label'
import { revealInFileManager } from '@/lib/files/os-open/reveal-in-file-manager'
import { formatClipboardFilePath } from '@/lib/clipboard/clipboard-file-path'
import { getRepoExecutionHostId } from '../../../../shared/execution-host/execution-host'
import type { Repo } from '../../../../shared/repository/repo-types'
import { dockedSpaces, type SpaceId } from './spaces-model'
import { useSpaces } from './spaces-store'
import { useSpaceRecords } from './space-records-store'
import type { SpaceInfo } from './space-data'
import { newChatInSpace, switchToSpace } from './space-actions'
import { FindIconsDialog } from './icons'
import { CopyProjectLinkMenuItem } from '../forca-url/copy-link/CopyLinkMenuItem'
import { openWorkspaceCreationComposerWithTourHandoff } from '@/components/contextual-tours/workspace-creation-tour-handoff'

function openProjectSettings(repoId: string): void {
  // The same as the project header's Project Settings in the normal sidebar.
  const state = useAppStore.getState()
  state.openSettingsTarget({ pane: 'repo', repoId })
  state.openSettingsPage()
}

function SpaceMenuItems({
  space,
  spaceIds,
  repo,
  windowEntries
}: {
  space: SpaceInfo
  spaceIds: readonly SpaceId[]
  repo: Repo | undefined
  windowEntries: readonly ResolvedProjectWindowEntry[] | null
}): React.JSX.Element {
  const t = useTranslate()
  const isRecord = useSpaceRecords((state) => Boolean(state.records[space.id]))
  const docked = useSpaces((state) => state.docked)
  const pinned = dockedSpaces(docked, spaceIds).filter((id) => spaceIds.includes(id))
  const at = pinned.indexOf(space.id)
  const move = (direction: 1 | -1): void =>
    useSpaces.getState().moveDocked(spaceIds, space.id, direction)
  const item = (name: string): { 'data-forca-space-menu-item': string } => ({
    'data-forca-space-menu-item': name
  })
  return (
    <>
      <DropdownMenuItem {...item('open')} onSelect={() => switchToSpace(space.id)}>
        <SquareArrowRight />
        {t('fleet.spaces.menu.open', 'Open')}
      </DropdownMenuItem>
      <DropdownMenuItem {...item('new-chat')} onSelect={() => newChatInSpace(space.id)}>
        <MessageSquarePlus />
        {t('fleet.spaces.menu.newChat', 'New Chat in Project')}
      </DropdownMenuItem>
      {repo ? <RepoHeaderWindowMenuItems resolvedEntries={windowEntries} /> : null}
      {/* The sidebar's Workspaces header (New workspace, Add project) is gone in spaces mode. */}
      <DropdownMenuSeparator />
      <DropdownMenuItem
        {...item('new-workspace')}
        onSelect={() => openWorkspaceCreationComposerWithTourHandoff()}
      >
        <Plus />
        {t('fleet.spaces.menu.newWorkspace', 'New Workspace…')}
      </DropdownMenuItem>
      <DropdownMenuItem
        {...item('add-project')}
        onSelect={() => useAppStore.getState().openModal('add-repo')}
      >
        <FolderPlus />
        {t('fleet.spaces.menu.addProject', 'Add Project…')}
      </DropdownMenuItem>
      <DropdownMenuSeparator />
      <DropdownMenuItem
        data-forca-space-pin={space.id}
        onSelect={() => useSpaces.getState().toggleDocked(spaceIds, space.id)}
      >
        {at !== -1 ? <PinOff /> : <Pin />}
        {at !== -1
          ? t('fleet.spaces.menu.unpin', 'Unpin from Dock')
          : t('fleet.spaces.menu.pin', 'Pin to Dock')}
      </DropdownMenuItem>
      {at !== -1 ? (
        <>
          <DropdownMenuItem {...item('move-left')} disabled={at === 0} onSelect={() => move(-1)}>
            <ArrowLeft />
            {t('fleet.spaces.menu.moveLeft', 'Move Left')}
          </DropdownMenuItem>
          <DropdownMenuItem
            {...item('move-right')}
            disabled={at === pinned.length - 1}
            onSelect={() => move(1)}
          >
            <ArrowRight />
            {t('fleet.spaces.menu.moveRight', 'Move Right')}
          </DropdownMenuItem>
        </>
      ) : null}
      {repo ? (
        <>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            {...item('icon')}
            onSelect={() => useSpaces.getState().setIconsFor(repo.id)}
          >
            <Shapes />
            {t('fleet.spaces.menu.changeIcon', 'Change Icon…')}
          </DropdownMenuItem>
          <DropdownMenuSub>
            <DropdownMenuSubTrigger {...item('color')}>
              <Palette />
              {t('fleet.spaces.menu.changeColor', 'Change Colour')}
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent className="p-1.5" data-forca-space-menu-colors>
              <RepositoryIconColorSection
                compact
                badgeColor={repo.badgeColor}
                onBadgeColorChange={(badgeColor) =>
                  void useAppStore.getState().updateRepo(repo.id, { badgeColor })
                }
              />
            </DropdownMenuSubContent>
          </DropdownMenuSub>
          <DropdownMenuItem {...item('settings')} onSelect={() => openProjectSettings(repo.id)}>
            <SlidersHorizontal />
            {t('fleet.spaces.menu.settings', 'Project Settings')}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            {...item('reveal')}
            onSelect={() => void revealInFileManager(repo.path, getRepoExecutionHostId(repo))}
          >
            <FolderOpen />
            {t('fleet.spaces.menu.showIn', 'Show in {{name}}', {
              name: getLocalFileManagerLabel()
            })}
          </DropdownMenuItem>
          <DropdownMenuItem
            {...item('copy-path')}
            onSelect={() =>
              void window.api.ui.writeClipboardText(
                formatClipboardFilePath(repo.path, getRepoExecutionHostId(repo))
              )
            }
          >
            <Copy />
            {t('fleet.spaces.menu.copyPath', 'Copy Path')}
          </DropdownMenuItem>
          <CopyProjectLinkMenuItem repo={repo} />
        </>
      ) : null}
      {isRecord ? (
        <>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            {...item('delete')}
            variant="destructive"
            onSelect={() => {
              const ok = window.confirm(
                t(
                  'fleet.spaces.menu.deleteConfirm',
                  'Delete the space “{{name}}”? Its folders stay in Forca as spaces of their own. Nothing is deleted on disk.',
                  { name: space.name }
                )
              )
              if (ok) {
                useSpaceRecords.getState().deleteRecord(space.id)
              }
            }}
          >
            <Trash2 />
            {t('fleet.spaces.menu.delete', 'Delete Space…')}
          </DropdownMenuItem>
        </>
      ) : null}
    </>
  )
}

/**
 * Forca fork: a project's right-click menu, the same on a dock square, a tree row and a sheet card.
 * It opens where you click, as the normal sidebar's project header menu does, so upstream's
 * window items (Open Project in New Window) fit in it unchanged.
 */
export function SpaceMenu({
  space,
  spaceIds,
  className,
  children
}: {
  space: SpaceInfo
  spaceIds: readonly SpaceId[]
  className?: string
  /** A function gets `openBelow`, for a button that opens the menu under itself. */
  children: React.ReactNode | ((openBelow: (button: HTMLElement) => void) => React.ReactNode)
}): React.JSX.Element {
  const [anchor, setAnchor] = useState<{ x: number; y: number } | null>(null)
  const [windowEntries, setWindowEntries] = useState<readonly ResolvedProjectWindowEntry[] | null>(
    null
  )
  // A new space's colour, icon and settings are its space folder's project's.
  const homeRepoId = useSpaceRecords((state) => state.records[space.id]?.homeRepoId)
  const repo = useAppStoreKey(
    'repos',
    (repos) =>
      repos.find((entry) => entry.id === space.id) ?? repos.find((entry) => entry.id === homeRepoId)
  )
  const onContextMenu = (event: React.MouseEvent<HTMLDivElement>): void => {
    event.preventDefault()
    event.stopPropagation()
    const box = event.currentTarget.getBoundingClientRect()
    // A keyboard menu key reports 0,0: open at the element's corner.
    const keyboard = event.clientX === 0 && event.clientY === 0
    setWindowEntries(repo ? getProjectHeaderWindowEntries(repo) : null)
    setAnchor(
      keyboard
        ? { x: 0, y: box.height }
        : { x: event.clientX - box.left, y: event.clientY - box.top }
    )
  }
  const openBelow = (button: HTMLElement): void => {
    const box = button.closest('[data-forca-space-menu-host]')?.getBoundingClientRect()
    const at = button.getBoundingClientRect()
    setWindowEntries(repo ? getProjectHeaderWindowEntries(repo) : null)
    setAnchor({ x: box ? at.left - box.left : 0, y: box ? at.bottom - box.top + 2 : 0 })
  }
  return (
    <div
      data-forca-space-menu-host
      className={cn('relative', className)}
      onContextMenu={onContextMenu}
    >
      {typeof children === 'function' ? children(openBelow) : children}
      {anchor ? (
        <DropdownMenu modal={false} open onOpenChange={(open) => !open && setAnchor(null)}>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-hidden
              tabIndex={-1}
              className="pointer-events-none absolute size-px opacity-0"
              style={{ left: anchor.x, top: anchor.y }}
            />
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="start"
            sideOffset={0}
            className="min-w-52"
            data-forca-space-menu={space.id}
          >
            <SpaceMenuItems
              space={space}
              spaceIds={spaceIds}
              repo={repo}
              windowEntries={windowEntries}
            />
          </DropdownMenuContent>
        </DropdownMenu>
      ) : null}
    </div>
  )
}

/** The dialogs the menu opens: Find icons for one project. Mounted once, beside the sheet. */
export function SpaceMenuDialogs(): React.JSX.Element {
  const iconsFor = useSpaces((state) => state.iconsFor)
  return (
    <FindIconsDialog
      open={iconsFor !== null}
      projectId={iconsFor ?? undefined}
      onOpenChange={(open) => !open && useSpaces.getState().setIconsFor(null)}
    />
  )
}
