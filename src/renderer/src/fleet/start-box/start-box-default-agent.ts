// Forca fork (fleet/plans/start-box-results.md, step 4): the agent chip writes the same default
// agent as Settings › Agents, so the box, ⌥⌘T and every other new-chat button agree. A paired
// server keeps its own default; one that can't take the change uses this computer's, as the new
// workspace composer does (use-composer-agent-preferences.ts).
import { toast } from 'sonner'
import { translate } from '@/i18n/i18n'
import { appStoreActions } from '@/store/actions'
import { mutateHostAgentLaunchSettings } from '@/runtime/agent-launch-settings/agent-launch-settings-transport'
import type { NewTabAgentMenuModel } from '@/lib/agent-session/launch/new-tab/new-tab-agent-menu-model'
import { parseExecutionHostId } from '../../../../shared/execution-host/execution-host'
import { buildDefaultAgentSettingsUpdate } from '../../../../shared/agent-launch/choices/default-agent-settings'
import type { TuiAgent } from '../../../../shared/agent-launch/catalog/tui-agent'

export function setStartBoxDefaultAgent(model: NewTabAgentMenuModel, next: TuiAgent): void {
  const context = model.state === 'settled' ? model.pickerContext : undefined
  const host = parseExecutionHostId(context?.executionHostId)
  const saveHere = (): void => {
    void appStoreActions.updateSettings(buildDefaultAgentSettingsUpdate(next))
  }
  if (host?.kind !== 'runtime') {
    saveHere()
    return
  }
  mutateHostAgentLaunchSettings(
    {
      environmentId: host.environmentId,
      pairingRevision: context?.pairingRevision,
      runtimeId: context?.runtimeId ?? undefined
    },
    { type: 'default', agent: next }
  ).catch((error: unknown) => {
    if (error instanceof Error && error.message === 'agent_launch_settings_unsupported') {
      saveHere()
      return
    }
    toast.error(
      translate(
        'settings.agents.saveFailed',
        'Couldn’t save agent settings. Check the host connection and try again.'
      )
    )
  })
}
