import { useEffect, useMemo, useState } from 'react'
import { Pin } from 'lucide-react'
import {
  Command,
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandList
} from '../../components/ui/command'
import { ShortcutKeyCombo } from '../../components/ui/ShortcutKeyCombo'
import type { FleetLinkWorkspace } from '../../../../shared/fleet/link-window-types'
import { buildWorkspaceTree, type WorkspaceTreeRow } from './workspace-tree'

const INDENT = 20

/** Tree guides like the sidebar: a vertical line per open ancestor level and a rounded elbow. */
function TreeGuides({ row }: { row: WorkspaceTreeRow }): React.JSX.Element | null {
  if (row.depth === 0) {
    return null
  }
  return (
    <span
      aria-hidden
      className="relative shrink-0 self-stretch"
      style={{ width: row.depth * INDENT }}
    >
      {row.guides
        .slice(0, -1)
        .map((continues, level) =>
          continues ? (
            <span
              key={level}
              className="absolute inset-y-0 border-l border-border"
              style={{ left: level * INDENT + INDENT / 2 }}
            />
          ) : null
        )}
      <span
        className="absolute top-0 h-1/2 rounded-bl-md border-b border-l border-border"
        style={{ left: (row.depth - 1) * INDENT + INDENT / 2, width: INDENT / 2 }}
      />
      {row.isLastChild ? null : (
        <span
          className="absolute top-1/2 bottom-0 border-l border-border"
          style={{ left: (row.depth - 1) * INDENT + INDENT / 2 }}
        />
      )}
    </span>
  )
}

export function WorkspaceDot({ color }: { color: string }): React.JSX.Element {
  return (
    <span
      aria-hidden
      className="size-2 shrink-0 rounded-full"
      style={{ backgroundColor: color || 'var(--muted-foreground)' }}
    />
  )
}

export function WorkspacePicker({
  targetId,
  onHighlight,
  onChoose,
  onDismiss
}: {
  targetId: string | null
  onHighlight: (workspace: FleetLinkWorkspace | null) => void
  onChoose: (workspace: FleetLinkWorkspace) => void
  onDismiss: () => void
}): React.JSX.Element {
  const [workspaces, setWorkspaces] = useState<FleetLinkWorkspace[] | null>(null)
  const [query, setQuery] = useState('')
  const [highlighted, setHighlighted] = useState(targetId ?? '')
  const rows = useMemo(() => buildWorkspaceTree(workspaces ?? [], query), [workspaces, query])

  useEffect(() => {
    void window.api.fleet?.link.listWorkspaces().then(setWorkspaces)
  }, [])

  useEffect(() => {
    onHighlight(rows.find((row) => row.workspace.id === highlighted)?.workspace ?? null)
  }, [rows, highlighted, onHighlight])

  return (
    <div className="w-[min(560px,calc(100vw-48px))] overflow-hidden rounded-xl border border-border bg-popover shadow-floating">
      <Command
        shouldFilter={false}
        loop
        value={highlighted}
        onValueChange={setHighlighted}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            event.preventDefault()
            onDismiss()
          }
        }}
        className="h-auto"
      >
        <CommandInput
          autoFocus
          value={query}
          onValueChange={setQuery}
          placeholder="Send to workspace…"
        />
        <CommandList className="max-h-[min(440px,calc(100vh-180px))]">
          {workspaces && rows.length === 0 ? (
            <CommandEmpty>No workspace matches.</CommandEmpty>
          ) : null}
          {rows.map((row) => (
            <CommandItem
              key={row.workspace.id}
              value={row.workspace.id}
              onSelect={() => onChoose(row.workspace)}
            >
              <span className="flex min-w-0 flex-1 items-center gap-2 self-stretch">
                <TreeGuides row={row} />
                <span className="flex min-w-0 flex-1 items-center gap-2">
                  <WorkspaceDot color={row.workspace.color} />
                  <span className="truncate">{row.workspace.name}</span>
                  {row.workspace.isPinned ? (
                    <Pin aria-hidden className="size-3 shrink-0 text-muted-foreground" />
                  ) : null}
                  <span className="ml-auto shrink-0 truncate pl-3 text-xs text-muted-foreground">
                    {row.workspace.projectName}
                  </span>
                </span>
              </span>
            </CommandItem>
          ))}
        </CommandList>
        <div className="flex items-center gap-4 border-t border-border px-3 py-2 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <ShortcutKeyCombo size="compact" keys={['↵']} /> Open
          </span>
          <span className="flex items-center gap-1.5">
            <ShortcutKeyCombo size="compact" keys={['↑', '↓']} /> Move
          </span>
          <span className="flex items-center gap-1.5">
            <ShortcutKeyCombo size="compact" keys={['Esc']} /> Back to page
          </span>
        </div>
      </Command>
    </div>
  )
}
