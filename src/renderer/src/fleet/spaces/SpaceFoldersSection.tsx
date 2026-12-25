import React, { useState } from 'react'
import { Folder, FolderGit2, FolderPlus, GitBranchPlus, HardDrive, Plus } from 'lucide-react'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { cn } from '@/lib/class-names'
import { activateAndRevealWorkspace } from '@/lib/workspace/activation/worktree-activation'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { DashboardAgentRow } from '@/lib/agent-status/presentation/dashboard-agent-row'
import { isGitRepoKind } from '../../../../shared/repository/repo-kind'
import { useFoundWorktree, type SpaceInfo } from './space-data'
import { workspaceOrder, type SpaceWorkspace } from './space-workspaces'
import { useSpaceRecords } from './space-records-store'
import { spaceRepoIds } from './space-records'
import { SpaceSquare } from './SpaceIcon'
import { WorkspaceRow } from './SpaceTreeRows'
import { FolderRowMenu } from './FolderRowMenu'
import {
  addFolderFromMac,
  cloneIntoSpace,
  leaveSpace,
  newFolderInSpace,
  turnHomeIntoGit
} from './space-folder-actions'

const ROW =
  'flex h-7 w-full min-w-0 items-center gap-2 rounded-md px-1.5 text-left text-[12.5px] outline-none hover:bg-accent/60 focus-visible:ring-1 focus-visible:ring-ring'

type Ask = { kind: 'clone' | 'folder' } | null

/** One line of text for "Clone a git repo" and "New empty folder". */
function AskDialog({
  ask,
  onClose,
  onDone
}: {
  ask: Ask
  onClose: () => void
  onDone: (value: string) => void
}): React.JSX.Element {
  const [value, setValue] = useState('')
  const clone = ask?.kind === 'clone'
  const submit = (): void => {
    const text = value.trim()
    if (text) {
      onDone(text)
      setValue('')
    }
  }
  return (
    <Dialog open={ask !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{clone ? 'Clone a git repo' : 'New empty folder'}</DialogTitle>
          <DialogDescription>
            {clone
              ? 'It is cloned into the space folder, then listed under Folders.'
              : 'It is made inside the space folder and listed under Folders.'}
          </DialogDescription>
        </DialogHeader>
        <Input
          autoFocus
          value={value}
          placeholder={clone ? 'https://github.com/owner/repo.git' : 'Notes'}
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault()
              submit()
            }
          }}
        />
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={!value.trim()}>
            {clone ? 'Clone' : 'Make folder'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function AddMenu({ space, onAsk }: { space: SpaceInfo; onAsk: (ask: Ask) => void }) {
  const homeIsGit = useAppStoreKey('repos', (repos) => {
    const home = useSpaceRecords.getState().records[space.id]?.homeRepoId
    const repo = home ? repos.find((entry) => entry.id === home) : undefined
    return repo ? isGitRepoKind(repo) : false
  })
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="Add a folder"
          title="Add a folder"
          className="ms-auto grid size-5 place-items-center rounded text-muted-foreground hover:bg-accent hover:text-foreground"
        >
          <Plus className="size-3.5" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-60" data-forca-space-folders-add>
        <DropdownMenuItem onSelect={() => void addFolderFromMac(space.id)}>
          <HardDrive />A folder on this Mac…
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => onAsk({ kind: 'clone' })}>
          <FolderGit2 />
          Clone a git repo from a URL…
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => onAsk({ kind: 'folder' })}>
          <FolderPlus />
          New empty folder…
        </DropdownMenuItem>
        {homeIsGit ? null : (
          <DropdownMenuItem onSelect={() => void turnHomeIntoGit(space.id)}>
            <GitBranchPlus />
            Turn the space folder into a git repo
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/**
 * Folders: the space folder first, then each project in the space. A plain folder is one row; a
 * git repo lists its workspaces under it.
 */
export function SpaceFoldersSection({
  space,
  workspaces,
  chats,
  label
}: {
  space: SpaceInfo
  workspaces: readonly SpaceWorkspace[]
  chats: readonly DashboardAgentRow[]
  label: (children: React.ReactNode) => React.ReactNode
}): React.JSX.Element {
  const [ask, setAsk] = useState<Ask>(null)
  const records = useSpaceRecords((state) => state.records)
  const record = records[space.id]
  const repos = useAppStoreKey('repos')
  const activeWorktreeId = useAppStoreKey('activeWorktreeId')
  // Same as homeWorktreeId(state, space.id, records): the space folder's only workspace.
  const homeRepoId = record?.homeRepoId
  const homeId = useAppStoreKey('worktreesByRepo', (worktreesByRepo) =>
    homeRepoId ? (worktreesByRepo[homeRepoId]?.[0]?.id ?? null) : null
  )
  const homePath = useFoundWorktree(homeId)?.path ?? null
  const memberIds = spaceRepoIds(records, space.id).filter((id) => id !== record?.homeRepoId)
  const ordered = workspaceOrder(workspaces)
  const loose = ordered.filter((workspace) => workspace.repoId === null)
  return (
    <div data-forca-space-folders={space.id}>
      {label(
        <>
          <span>Folders</span>
          <AddMenu space={space} onAsk={setAsk} />
        </>
      )}
      <div className="flex flex-col gap-px px-1">
        {homeId ? (
          <FolderRowMenu path={homePath} onOpen={() => activateAndRevealWorkspace(homeId)}>
            <button
              type="button"
              data-forca-space-home={homeId}
              onClick={() => activateAndRevealWorkspace(homeId)}
              className={cn(ROW, activeWorktreeId === homeId && 'bg-accent text-foreground')}
            >
              <SpaceSquare space={space} size="xs" />
              <span className="min-w-0 flex-1 truncate font-medium">{space.name}</span>
              <span className="text-[11px] text-muted-foreground">space folder</span>
            </button>
          </FolderRowMenu>
        ) : null}
        {memberIds.map((repoId) => {
          const repo = repos.find((entry) => entry.id === repoId)
          if (!repo) {
            return null
          }
          const mine = ordered.filter((workspace) => workspace.repoId === repoId)
          const git = isGitRepoKind(repo)
          const only = !git && mine.length === 1 ? mine[0] : undefined
          return (
            <div key={repoId} data-forca-space-member={repoId} className="group/member">
              <FolderRowMenu
                path={repo.path}
                connectionId={repo.connectionId}
                onOpen={only ? () => activateAndRevealWorkspace(only.id) : undefined}
                onRemove={
                  record
                    ? () => {
                        if (window.confirm(`Remove ${repo.displayName} from ${space.name}?`)) {
                          leaveSpace(repoId)
                        }
                      }
                    : undefined
                }
              >
                <button
                  type="button"
                  onClick={() => only && activateAndRevealWorkspace(only.id)}
                  className={cn(
                    ROW,
                    only && activeWorktreeId === only.id && 'bg-accent text-foreground'
                  )}
                >
                  {git ? (
                    <FolderGit2 aria-hidden className="size-4 shrink-0 text-muted-foreground" />
                  ) : (
                    <Folder aria-hidden className="size-4 shrink-0 text-muted-foreground" />
                  )}
                  <span className="min-w-0 flex-1 truncate font-medium">{repo.displayName}</span>
                  <span className="text-[11px] text-muted-foreground">
                    {git ? 'git' : 'folder'}
                  </span>
                </button>
              </FolderRowMenu>
              {only
                ? null
                : mine.map((workspace) => (
                    <WorkspaceRow
                      key={workspace.id}
                      worktree={workspace}
                      chats={chats}
                      active={workspace.id === activeWorktreeId}
                      cursor={false}
                    />
                  ))}
            </div>
          )
        })}
        {loose.map((workspace) => (
          <WorkspaceRow
            key={workspace.id}
            worktree={workspace}
            chats={chats}
            active={workspace.id === activeWorktreeId}
            cursor={false}
          />
        ))}
        {memberIds.length === 0 && loose.length === 0 ? (
          <div className="px-1.5 py-1 text-[12px] text-muted-foreground">
            Add a folder of notes, documents or code. Git repos bring their branches.
          </div>
        ) : null}
      </div>
      <AskDialog
        ask={ask}
        onClose={() => setAsk(null)}
        onDone={(value) => {
          const kind = ask?.kind
          setAsk(null)
          if (kind === 'clone') {
            void cloneIntoSpace(space.id, value)
          } else if (kind === 'folder') {
            void newFolderInSpace(space.id, value)
          }
        }}
      />
    </div>
  )
}
