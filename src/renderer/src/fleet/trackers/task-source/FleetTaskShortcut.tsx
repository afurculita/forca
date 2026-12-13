import { appStoreActions } from '@/store/actions'
import { FleetTrackersIcon } from './fleet-task-source-meta'

/** Sidebar Tasks row shortcut for the fork's trackers; same look as upstream's provider shortcuts. */
export function FleetTaskShortcut(): React.JSX.Element {
  return (
    <button
      type="button"
      onClick={() => appStoreActions.openTaskPage({ taskSource: 'fleet' })}
      className="rounded p-0.5 text-muted-foreground/70 transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-worktree-sidebar-ring"
      aria-label="Open Asana, Local and Custom tasks"
    >
      <FleetTrackersIcon className="size-3.5" />
    </button>
  )
}
