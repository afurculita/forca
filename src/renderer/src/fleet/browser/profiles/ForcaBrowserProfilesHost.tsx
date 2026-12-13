import { BrowserDataImportDialog } from '@/components/browser-pane/import/BrowserDataImportDialog'
import { HostedNewProfileDialog } from './NewProfileDialog'
import { WorkspaceSwitchDialog } from './WorkspaceSwitchDialog'
import { useNewProfileRequests } from './new-profile-request'

/** Dialogs the profile picker and banner open; they outlive the menu that asked for them. */
export function ForcaBrowserProfilesHost(): React.JSX.Element {
  const importProfileId = useNewProfileRequests((state) => state.importProfileId)
  const setImportProfileId = useNewProfileRequests((state) => state.setImportProfileId)
  return (
    <>
      <WorkspaceSwitchDialog />
      <HostedNewProfileDialog />
      {importProfileId ? (
        // Upstream's import flow, pointed at the profile just made.
        <BrowserDataImportDialog
          open
          profileId={importProfileId}
          onOpenChange={(open) => (open ? null : setImportProfileId(null))}
        />
      ) : null}
    </>
  )
}
