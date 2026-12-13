import { WorkspaceSwitchDialog } from './WorkspaceSwitchDialog'

/** Dialogs the profile picker opens; they outlive the menu that asked for them. */
export function ForcaBrowserProfilesHost(): React.JSX.Element {
  return <WorkspaceSwitchDialog />
}
