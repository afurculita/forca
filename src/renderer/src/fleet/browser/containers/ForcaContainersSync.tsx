import { useEffect } from 'react'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { LOCAL_EXECUTION_HOST_ID } from '../../../../../shared/execution-host/execution-host'
import { refreshContainers } from './container-store'

/** Keeps the container list current: on start, when main says so, and when profiles change. */
export function ForcaContainersSync(): null {
  const localProfiles = useAppStoreKey(
    'browserSessionProfilesByHostId',
    (byId) => byId[LOCAL_EXECUTION_HOST_ID]
  )
  useEffect(() => window.api.fleet?.browserContainers.onChanged(() => void refreshContainers()), [])
  useEffect(() => {
    // A deleted profile's containers are pruned by main when listed.
    void refreshContainers()
  }, [localProfiles])
  return null
}
