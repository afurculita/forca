import { BrowserDataImportDialog } from '@/components/browser-pane/import/BrowserDataImportDialog'
import { HostedNewProfileDialog } from './NewProfileDialog'
import { WorkspaceSwitchDialog } from './WorkspaceSwitchDialog'
import { useNewProfileRequests } from './new-profile-request'
import { ForcaContainersSync } from '../containers/ForcaContainersSync'
import { KeepLoadedSync } from '../keep-loaded/KeepLoadedSync'
import { AgentDriveOverview } from '../../agent-drive/AgentDriveOverview'
import { SpacesSheet } from '../../spaces/SpacesSheet'
import { QuickChatPrompt } from '../../chat-rooms/quick-chat/QuickChatPrompt'

/** Dialogs the profile picker and banner open, the agent pages overview and the All spaces sheet; they outlive the menu that asked for them. */
export function ForcaBrowserProfilesHost(): React.JSX.Element {
  const importProfileId = useNewProfileRequests((state) => state.importProfileId)
  const setImportProfileId = useNewProfileRequests((state) => state.setImportProfileId)
  return (
    <>
      <ForcaContainersSync />
      <KeepLoadedSync />
      <WorkspaceSwitchDialog />
      <HostedNewProfileDialog />
      {/* Every page agents drive (⌥⇧⌘B). */}
      <AgentDriveOverview />
      {/* "All spaces": every project as a card (the dock's All, ⇧⌘P without the sidebar). */}
      <SpacesSheet />
      {/* The quick prompt for a new chat (⌥⌘N, the sidebar's "+"). */}
      <QuickChatPrompt />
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
