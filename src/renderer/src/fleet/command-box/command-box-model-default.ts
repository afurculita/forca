// Forca fork (fleet/plans/command-box.md, FOR-469): "Make default" in the agent chip's model menu.
// It saves the model the way Settings → Agents does ('launch-choices'), so new chats and new
// terminals both start on it, then drops the one-task pick, which now matches the default.
import { toast } from 'sonner'
import { useAppStore } from '@/store'
import { callRuntimeRpc } from '@/runtime/rpc/calls/runtime-rpc-call'
import { translate } from '@/i18n/i18n'
import type { TuiAgent } from '../../../../shared/agent-launch/catalog/tui-agent'
import { pickCommandBoxModel } from './command-box-model-pick'

export async function makeCommandBoxModelDefault(agent: TuiAgent, model: string): Promise<void> {
  try {
    await callRuntimeRpc({ kind: 'local' }, 'settings.mutateAgentLaunch', {
      type: 'launch-choices',
      agent,
      patch: { model }
    })
    await useAppStore.getState().fetchSettings({ deferOwnerWorktreeVisibilityDefaults: true })
    pickCommandBoxModel(null)
  } catch {
    toast.error(
      translate('fleet.commandBox.makeDefaultFailed', 'Could not save the default model.')
    )
  }
}
