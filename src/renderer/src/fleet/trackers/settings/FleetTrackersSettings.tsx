// Forca fork: Settings > Integrations section for Asana, Local and Custom trackers.
import { useCallback, useEffect, useMemo, useState } from 'react'
import { SettingsGroup } from '@/components/settings/section-layout/SettingsGroup'
import type { SettingsHostScope } from '@/components/settings/host-scope/settings-host-scope'
import type { TrackerStatus } from '../../../../../shared/fleet/trackers/tracker-types'
import {
  errorText,
  fleetTrackersClient,
  type FleetTrackersHostConfig
} from '../fleet-trackers-client'
import { AsanaTrackerRow } from './AsanaTrackerRow'
import { LocalTrackerRow } from './LocalTrackerRow'
import { CustomTrackersRow } from './CustomTrackersRow'
import { ShowInTasksRow } from './ShowInTasksRow'
import { AutoStatusRow } from './AutoStatusRow'

export type FleetTrackersState = {
  statuses: TrackerStatus[]
  config: FleetTrackersHostConfig | null
  error: string | null
  loading: boolean
}

export function FleetTrackersSettings({
  hostScope
}: {
  hostScope: SettingsHostScope
}): React.JSX.Element {
  const client = useMemo(() => fleetTrackersClient(hostScope.target), [hostScope.target])
  const [state, setState] = useState<FleetTrackersState>({
    statuses: [],
    config: null,
    error: null,
    loading: true
  })

  const refresh = useCallback(async () => {
    if (!hostScope.available) {
      setState({ statuses: [], config: null, error: null, loading: false })
      return
    }
    setState((previous) => ({ ...previous, loading: true }))
    try {
      const [statuses, config] = await Promise.all([client.status(), client.config()])
      setState({ statuses, config, error: null, loading: false })
    } catch (error) {
      // An official Orca host has no fleetTrackers methods; say so instead of a raw RPC error.
      setState({ statuses: [], config: null, error: errorText(error), loading: false })
    }
  }, [client, hostScope.available])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const asana = state.statuses.find((status) => status.id === 'asana') ?? null

  return (
    <SettingsGroup
      title="More task trackers"
      description="Forca adds Asana, Local tasks and your own scripts. Find them in Tasks under More trackers."
    >
      {state.error ? (
        <div data-settings-row="" className="py-4 text-xs text-destructive">
          Could not read this host&apos;s trackers: {state.error}. A host running official Orca does
          not have them.
        </div>
      ) : null}
      <ShowInTasksRow />
      <AsanaTrackerRow
        client={client}
        status={asana}
        disabled={!hostScope.available || state.loading}
        onChanged={refresh}
      />
      <LocalTrackerRow
        client={client}
        config={state.config}
        disabled={!hostScope.available}
        canBrowse={hostScope.target.kind === 'local'}
        onChanged={refresh}
      />
      <CustomTrackersRow
        client={client}
        config={state.config}
        statuses={state.statuses}
        disabled={!hostScope.available}
        onChanged={refresh}
      />
      <AutoStatusRow />
    </SettingsGroup>
  )
}
