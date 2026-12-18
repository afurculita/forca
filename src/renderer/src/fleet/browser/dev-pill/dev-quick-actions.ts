// Forca fork (fleet/plans/dev-pill.md, step 4): every dev tool as a ⌘K command named "Dev: …".
// A command shows only when the browser tab on screen is a page where it works.
import { translate } from '@/i18n/i18n'
import type { CmdJQuickAction } from '@/components/cmd-j/quick-actions'
import { activeDevToolPage, devCommandWorksOnScreen, runDevCommand } from './dev-commands'
import { DEV_TOOL_ICONS, devToolName } from './dev-tool-look'
import { DEV_COMMAND_IDS } from './dev-tools-model'

export function getDevToolQuickActions(): CmdJQuickAction[] {
  return DEV_COMMAND_IDS.map((id): CmdJQuickAction => {
    const name = devToolName(translate, id)
    return {
      id: `fleet-dev-${id}`,
      kind: 'action',
      title: translate('fleet.devTools.command', 'Dev: {{name}}', { name }),
      description: translate(
        'fleet.devTools.commandDescription',
        'A dev tool for the local page on screen.'
      ),
      icon: DEV_TOOL_ICONS[id],
      verbKeywords: [translate('fleet.devTools.verb', 'dev'), name.toLowerCase()],
      isAvailable: () =>
        devCommandWorksOnScreen(id)
          ? { available: true }
          : { available: false, reason: 'no-active-workspace' },
      run: async () => {
        const ctx = activeDevToolPage()
        if (!ctx) {
          return { status: 'unavailable', reason: 'no-active-workspace' }
        }
        // The palette closes first; then a dialog or the panel can take the focus.
        setTimeout(() => runDevCommand(id, ctx), 0)
        return { status: 'ok' }
      }
    }
  })
}
