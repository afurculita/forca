import {
  FileText,
  Globe,
  LayoutGrid,
  MessageSquare,
  Smartphone,
  SquareTerminal
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import {
  PANE_TAB_KIND_LABELS,
  PANE_TAB_KINDS,
  usePaneTabKinds,
  type PaneTabKind
} from './pane-tab-kinds'
import { kindsSentence } from './pane-tab-kinds-hooks'

export const KIND_ICONS: Record<PaneTabKind, LucideIcon> = {
  terminal: SquareTerminal,
  chat: MessageSquare,
  browser: Globe,
  file: FileText,
  simulator: Smartphone
}

function useAllowedKinds(groupId: string): readonly PaneTabKind[] | null {
  return usePaneTabKinds((state) => state.allowedByGroupId[groupId] ?? null)
}

function useIsSplit(worktreeId: string): boolean {
  return useAppStoreKey(
    'groupsByWorktree',
    (groupsByWorktree) => (groupsByWorktree[worktreeId]?.length ?? 0) > 1
  )
}

function PaneAllowedTabsItems({ groupId }: { groupId: string }): React.JSX.Element {
  const allowed = useAllowedKinds(groupId)
  const setAllowed = usePaneTabKinds((state) => state.setAllowed)
  const toggle = (kind: PaneTabKind): void => {
    const current = allowed ?? []
    setAllowed(
      groupId,
      current.includes(kind) ? current.filter((entry) => entry !== kind) : [...current, kind]
    )
  }
  return (
    <>
      <DropdownMenuCheckboxItem
        checked={!allowed}
        // Keep the menu open so several kinds can be ticked in one go.
        onSelect={(event) => {
          event.preventDefault()
          setAllowed(groupId, null)
        }}
      >
        Any tab
      </DropdownMenuCheckboxItem>
      <DropdownMenuSeparator />
      <DropdownMenuLabel>Only allow</DropdownMenuLabel>
      {PANE_TAB_KINDS.map((kind) => {
        const Icon = KIND_ICONS[kind]
        return (
          <DropdownMenuCheckboxItem
            key={kind}
            checked={allowed?.includes(kind) ?? false}
            onSelect={(event) => {
              event.preventDefault()
              toggle(kind)
            }}
          >
            <Icon className="size-4" />
            {PANE_TAB_KIND_LABELS[kind].many}
          </DropdownMenuCheckboxItem>
        )
      })}
    </>
  )
}

/** "Tabs in this pane" row for the pane's ⋯ menu; shown only while the workspace is split. */
export function PaneAllowedTabsSubmenu({
  worktreeId,
  groupId
}: {
  worktreeId: string
  groupId: string
}): React.JSX.Element | null {
  const allowed = useAllowedKinds(groupId)
  const isSplit = useIsSplit(worktreeId)
  if (!isSplit) {
    return null
  }
  return (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger>
        <LayoutGrid className="size-4" />
        Tabs in this pane
        <span className="ml-auto pl-3 text-xs text-muted-foreground">
          {allowed ? allowed.map((kind) => PANE_TAB_KIND_LABELS[kind].many).join(', ') : 'Any'}
        </span>
      </DropdownMenuSubTrigger>
      <DropdownMenuSubContent>
        <PaneAllowedTabsItems groupId={groupId} />
      </DropdownMenuSubContent>
    </DropdownMenuSub>
  )
}

/** A quiet icon in a limited pane's tab strip that shows what it takes; click to change. */
export function PaneAllowedTabsBadge({
  worktreeId,
  groupId
}: {
  worktreeId: string
  groupId: string
}): React.JSX.Element | null {
  const allowed = useAllowedKinds(groupId)
  const isSplit = useIsSplit(worktreeId)
  if (!allowed || !isSplit) {
    return null
  }
  // Why: the old "and nothing else does" read as a contradiction next to tabs already in the pane.
  const sentence = `Only new ${kindsSentence(allowed)} open in this pane. Other new tabs open in another pane`
  return (
    <Tooltip>
      <DropdownMenu modal={false}>
        <TooltipTrigger asChild>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label={sentence}
              data-pane-allowed-tabs=""
              onClick={(event) => event.stopPropagation()}
              className="my-auto flex h-6 shrink-0 items-center gap-0.5 rounded-md px-1 text-muted-foreground hover:bg-accent/50 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              {allowed.map((kind) => {
                const Icon = KIND_ICONS[kind]
                return <Icon key={kind} className="size-3.5" />
              })}
            </button>
          </DropdownMenuTrigger>
        </TooltipTrigger>
        <DropdownMenuContent align="end" side="bottom" sideOffset={4}>
          <PaneAllowedTabsItems groupId={groupId} />
        </DropdownMenuContent>
      </DropdownMenu>
      <TooltipContent side="bottom" sideOffset={6}>
        {sentence}. Click to change.
      </TooltipContent>
    </Tooltip>
  )
}
