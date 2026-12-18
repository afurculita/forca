// Forca fork (fleet/plans/child-workspaces.md, step 1b): where a new child lives, picked beside
// the "+" on Child workspaces. A new branch of this workspace (what "+" and ⌃Enter make), a new
// branch in another repo, or a folder as it is. A pick opens the Start box set to that place.
import React, { useState } from 'react'
import { ChevronDown, Folder, FolderGit2, FolderOpen, GitBranch, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { useAppStore } from '@/store/index'
import { selectWorktreesByRepo } from '@/store/workspaces/catalog/workspace-record-fields'
import { useTranslate } from '@/i18n/use-translate'
import { translate } from '@/i18n/i18n'
import { readIpcErrorDetail } from '@/runtime/errors/ipc-error'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { childPlaceChoices } from './child-places'
import { openStartBoxInChild } from '../start-box/start-box-store'
import type { ChildPlace } from '../start-box/start-box-child'

const START_BOX_FIELD =
  '[role="menu"] input[role="combobox"], [data-start-box-list] input[role="combobox"]'

/** Puts the cursor in the box's search field once it is on screen and keeps it there while the
 *  box's own menu settles (half a second at most). */
function focusStartBoxField(triesLeft = 30): void {
  const field = document.querySelector<HTMLInputElement>(START_BOX_FIELD)
  if (field && document.activeElement !== field) {
    field.focus()
  }
  if (triesLeft > 0 && (!field || document.activeElement !== field || triesLeft > 20)) {
    window.requestAnimationFrame(() => focusStartBoxField(triesLeft - 1))
  }
}

/** Opens the box after this menu has closed, so its focus hand-back can't close the box again,
 *  then puts the cursor in it: a click on "+" does that by itself, a menu pick does not. */
function openIn(place?: ChildPlace): void {
  window.requestAnimationFrame(() => {
    if (openStartBoxInChild(place)) {
      focusStartBoxField()
    }
  })
}

/** The new folder project's workspace, once the store lists it. */
async function folderWorkspaceOf(repoId: string): Promise<string | null> {
  for (let tries = 0; tries < 40; tries += 1) {
    const id = selectWorktreesByRepo(useAppStore.getState())[repoId]?.[0]?.id
    if (id) {
      return id
    }
    await new Promise((resolve) => window.setTimeout(resolve, 200))
  }
  return null
}

/** "Choose folder…": adds the folder as a project (or finds it) and opens the box set to it. */
async function chooseFolder(): Promise<void> {
  try {
    const path = await window.api.repos.pickFolder()
    if (!path) {
      return
    }
    const repo = await useAppStore.getState().addRepoPath(path, 'folder')
    const worktreeId = repo ? await folderWorkspaceOf(repo.id) : null
    if (!repo || !worktreeId) {
      toast.error(translate('fleet.childWorkspaces.folderFailed', 'Could not open that folder.'))
      return
    }
    openIn({ kind: 'folder', worktreeId, name: repo.displayName })
  } catch (error) {
    toast.error(readIpcErrorDetail(error) ?? String(error))
  }
}

export function ChildPlacesMenu({
  parentName,
  parentRepoId,
  canBranch
}: {
  parentName: string
  parentRepoId: string | null
  /** False: this workspace can't branch, so the menu is the header's "+" itself. */
  canBranch: boolean
}): React.JSX.Element {
  const t = useTranslate()
  // Read when the menu opens, so the sidebar does not re-render on every repo or workspace change.
  const [choices, setChoices] = useState<ReturnType<typeof childPlaceChoices>>({
    repos: [],
    folders: []
  })
  const onOpenChange = (open: boolean): void => {
    if (open) {
      const state = useAppStore.getState()
      setChoices(childPlaceChoices(state.repos, selectWorktreesByRepo(state), parentRepoId))
    }
  }
  const label = canBranch
    ? t('fleet.childWorkspaces.places', 'New child in another repo or folder')
    : t('fleet.childWorkspaces.newChild', 'New child')
  return (
    // Not modal: a modal menu keeps the focus while it fades, and the Start box opens right after.
    <DropdownMenu onOpenChange={onOpenChange} modal={false}>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          data-testid={canBranch ? 'forca-child-places' : 'forca-new-child'}
          aria-label={label}
          title={label}
          className="ms-auto grid size-5 place-items-center rounded text-muted-foreground hover:bg-accent hover:text-foreground"
        >
          {canBranch ? <ChevronDown className="size-3.5" /> : <Plus className="size-3.5" />}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="min-w-60"
        data-forca-child-places
        onCloseAutoFocus={(event) => event.preventDefault()}
      >
        {canBranch ? (
          <DropdownMenuItem onSelect={() => openIn()}>
            <GitBranch className="size-3.5" />
            {t('fleet.childWorkspaces.newBranchOf', 'New branch of {{name}}', { name: parentName })}
          </DropdownMenuItem>
        ) : null}
        {choices.repos.length > 0 ? (
          <>
            {canBranch ? <DropdownMenuSeparator /> : null}
            <DropdownMenuLabel>
              {t('fleet.childWorkspaces.anotherRepo', 'Another repo · new branch')}
            </DropdownMenuLabel>
            {choices.repos.map((choice) => (
              <DropdownMenuItem
                key={choice.repoId}
                data-forca-child-place-repo={choice.repoId}
                onSelect={() => openIn({ kind: 'repo', ...choice })}
              >
                <FolderGit2 className="size-3.5" />
                <span className="truncate">{choice.name}</span>
              </DropdownMenuItem>
            ))}
          </>
        ) : null}
        <DropdownMenuSeparator />
        <DropdownMenuLabel>
          {t('fleet.childWorkspaces.folders', 'Folder · as it is')}
        </DropdownMenuLabel>
        {choices.folders.map((choice) => (
          <DropdownMenuItem
            key={choice.worktreeId}
            data-forca-child-place-folder={choice.worktreeId}
            onSelect={() => openIn({ kind: 'folder', ...choice })}
          >
            <Folder className="size-3.5" />
            <span className="truncate">{choice.name}</span>
          </DropdownMenuItem>
        ))}
        <DropdownMenuItem onSelect={() => void chooseFolder()}>
          <FolderOpen className="size-3.5" />
          {t('fleet.childWorkspaces.chooseFolder', 'Choose folder…')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
