// Forca fork: `orca fleet-tasks store`, where a project keeps its Local tasks: the app data
// folder, or Markdown files in a folder git can track (fleet/plans/task-trackers.md).
import { isAbsolute, resolve } from 'node:path'
import type { CommandHandler, HandlerContext } from '../dispatch/dispatch'
import { getOptionalStringFlagAllowingEmpty, getRequiredStringFlag } from '../arguments/flags'
import { printResult } from '../output/command-result-output'
import {
  DEFAULT_LOCAL_TASK_FOLDER,
  type FleetTrackersConfig,
  type LocalStoreMove
} from '../../shared/fleet/trackers/tracker-types'

/** A folder typed here is relative to where the command runs, like any CLI path. */
function folderArg(context: HandlerContext, value: string): string {
  const text = value.trim()
  if (context.client.isRemote || text.startsWith('~') || isAbsolute(text)) {
    return text
  }
  return resolve(context.cwd, text)
}

const tasks = (n: number) => (n === 1 ? '1 task' : `${n} tasks`)

function formatMove(move: LocalStoreMove): string {
  const place = move.folder ?? 'the app data folder'
  if (move.moved) {
    return `Tasks now live in ${place}. Moved ${tasks(move.moved)} there.`
  }
  if (move.leftBehind) {
    return `Tasks now live in ${place}, which already had ${tasks(move.found)}. The ${tasks(move.leftBehind)} from before stayed where they were; switch back to see them.`
  }
  return `Tasks now live in ${place}.`
}

export const FLEET_TASK_STORE_HANDLERS: Record<string, CommandHandler> = {
  'fleet-tasks store': async (context) => {
    const repoId = getRequiredStringFlag(context.flags, 'source')
    const folder = getOptionalStringFlagAllowingEmpty(context.flags, 'folder')
    if (folder === undefined) {
      const response = await context.client.call<FleetTrackersConfig>('fleetTrackers.config')
      printResult(response, context.json, (config) =>
        config.localStores[repoId] === 'repo'
          ? `Folder: ${config.localFolders?.[repoId] ?? DEFAULT_LOCAL_TASK_FOLDER}`
          : 'App data folder'
      )
      return
    }
    const none = !folder.trim() || folder.trim().toLowerCase() === 'none'
    const response = await context.client.call<LocalStoreMove>('fleetTrackers.setLocalStore', {
      repoId,
      kind: none ? 'app' : 'repo',
      folder: none ? null : folderArg(context, folder)
    })
    printResult(response, context.json, formatMove)
  }
}
