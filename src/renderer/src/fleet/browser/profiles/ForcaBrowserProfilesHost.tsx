import { BrowserDataImportDialog } from '@/components/browser-pane/import/BrowserDataImportDialog'
import { HostedNewProfileDialog } from './NewProfileDialog'
import { WorkspaceSwitchDialog } from './WorkspaceSwitchDialog'
import { useNewProfileRequests } from './new-profile-request'
import { AgentDriveOverview } from '../../agent-drive/AgentDriveOverview'

/** Dialogs the profile picker and banner open, and the agent pages overview; they outlive the menu that asked for them. */
export function ForcaBrowserProfilesHost(): React.JSX.Element {
  const importProfileId = useNewProfileRequests((state) => state.importProfileId)
  const setImportProfileId = useNewProfileRequests((state) => state.setImportProfileId)
  return (
    <>
      <WorkspaceSwitchDialog />
      <HostedNewProfileDialog />
      {/* Every page agents drive (⌥⇧⌘B). */}
      <AgentDriveOverview />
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
