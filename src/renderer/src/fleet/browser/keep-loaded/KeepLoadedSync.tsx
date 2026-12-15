import { useEffect } from 'react'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { keptPageIds } from './keep-loaded'
import { useKeepLoaded } from './keep-loaded-store'

/** Tells the main process which pages are kept loaded, so it never pauses them. */
export function KeepLoadedSync(): null {
  const kept = useKeepLoaded((state) => state.kept)
  // A joined string, so a page list that did not change does not resend.
  const ids = useAppStoreKey('browserPagesByWorkspace', (pagesByTab) =>
    keptPageIds(kept, pagesByTab).join('\n')
  )
  useEffect(() => {
    window.api.fleet?.pageFreeze?.setKeptLoaded(ids ? ids.split('\n') : [])
  }, [ids])
  return null
}
