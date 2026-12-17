import { Button } from '@/components/ui/button'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { appStoreActions } from '@/store/actions'
import { TASK_PROVIDERS } from '../../../../../shared/work-items/task-providers'

/** Profiles saved before the fork list no 'fleet' source; offer to show it instead of migrating settings. */
export function ShowInTasksRow(): React.JSX.Element | null {
  const visible = useAppStoreKey('settings', (settings) => settings?.visibleTaskProviders)
  if (!visible || visible.includes('fleet')) {
    return null
  }
  return (
    <div data-settings-row="" className="flex items-center gap-3 py-4">
      <p className="min-w-0 flex-1 text-xs text-muted-foreground">
        These trackers are hidden in Tasks.
      </p>
      <Button
        size="sm"
        onClick={() =>
          void appStoreActions.updateSettings({
            visibleTaskProviders: TASK_PROVIDERS.filter(
              (provider) => provider === 'fleet' || visible.includes(provider)
            )
          })
        }
      >
        Show in Tasks
      </Button>
    </div>
  )
}
