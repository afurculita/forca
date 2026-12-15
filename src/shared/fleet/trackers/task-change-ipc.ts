// Forca fork: main tells the app windows that tasks or goals changed, from any caller: the CLI, an
// agent, or another window (fleet/plans/work-in-forca.md, phase C; LOCAL-225).
export type FleetTrackersApi = {
  onTasksChanged: (listener: () => void) => () => void
}

export const FLEET_TRACKER_CHANNELS = {
  tasksChanged: 'fleet:trackers:tasksChanged'
} as const
