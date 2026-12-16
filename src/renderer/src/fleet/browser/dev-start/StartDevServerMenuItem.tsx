import { Play } from 'lucide-react'
import { toast } from 'sonner'
import { DropdownMenuItem } from '@/components/ui/dropdown-menu'
import { translate } from '@/i18n/i18n'
import { useTranslate } from '@/i18n/use-translate'
import { activateAndRevealWorktree } from '@/lib/workspace/activation/worktree-activation'
import { browserUrlForPort } from '@/lib/workspace-ports/workspace-port-urls'
import { useAppStore } from '@/store/index'
import { startDevServer } from './dev-start-actions'
import {
  useDevServerPlan,
  useWorkspaceServerRunning,
  type DevServerPlan
} from './use-dev-server-plan'

async function startFromMenu(plan: DevServerPlan): Promise<void> {
  const { worktreeId, worktreeName, command } = plan.entry
  const started = await startDevServer(plan)
  if (started.result === 'failed') {
    toast.error(translate('fleet.devStart.failed', 'It could not start here.'))
    return
  }
  toast(
    translate('fleet.devStart.started', 'Starting {{command}} in {{workspace}}', {
      command,
      workspace: worktreeName
    })
  )
  const port = await started.ready
  if (!port) {
    return
  }
  const url = browserUrlForPort(port)
  toast.success(
    translate('fleet.devStart.ready', 'The server in {{workspace}} answers on :{{port}}', {
      workspace: worktreeName,
      port: port.port
    }),
    {
      action: {
        label: translate('fleet.devStart.open', 'Open'),
        onClick: () => {
          activateAndRevealWorktree(worktreeId)
          useAppStore.getState().createBrowserTab(worktreeId, url, { activate: true })
        }
      }
    }
  )
}

/**
 * Forca fork (LOCAL-261): "Start dev server" on a workspace's right-click menu when nothing it
 * started listens now. It runs in a background terminal; a toast offers the page once it answers.
 */
export function StartDevServerMenuItem({
  worktree,
  disabled
}: {
  worktree: { id: string; path: string; displayName: string }
  disabled?: boolean
}): React.JSX.Element | null {
  const t = useTranslate()
  const running = useWorkspaceServerRunning(worktree.id)
  const plan = useDevServerPlan({
    id: worktree.id,
    path: worktree.path,
    name: worktree.displayName
  })
  if (running || !plan) {
    return null
  }
  return (
    <DropdownMenuItem disabled={disabled} onSelect={() => void startFromMenu(plan)}>
      <Play className="size-3.5" />
      {t('fleet.devStart.menu', 'Start dev server')}
      <span className="ml-auto truncate pl-3 font-mono text-[11px] text-muted-foreground">
        {plan.entry.command}
      </span>
    </DropdownMenuItem>
  )
}
