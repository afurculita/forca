// Forca fork (FOR-430): a Tasks tab opens on Forca's own tasks, at the task its address names.
import { useAppStore } from '@/store'
import { requestFleetTaskOpen } from '@/fleet/trackers/task-page/fleet-task-open-request'
import { refOfTaskKey } from '../forca-url-tasks'

export function openTasksAddress(key: string | null): void {
  // Why not openTaskPage: it also makes Tasks the window's full-screen view.
  useAppStore.setState({ taskPageData: { taskSource: 'fleet' } })
  if (!key) {
    return
  }
  void refOfTaskKey(key)
    .then((ref) => {
      if (ref) {
        requestFleetTaskOpen(ref)
      }
    })
    .catch(() => undefined)
}
