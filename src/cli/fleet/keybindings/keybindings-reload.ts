// Forca fork: `orca keybindings reload`, the CLI's Settings > Shortcuts > Reload.
import type { FleetKeybindingsReloadResult } from '../../../shared/fleet/keybindings-reload'
import type { CommandHandler } from '../../dispatch/dispatch'
import { printResult } from '../../output/command-result-output'

export function formatKeybindingsReload(result: FleetKeybindingsReloadResult): string {
  const lines = [
    result.exists
      ? `Reloaded shortcuts from ${result.path} (${result.overrideCount} custom).`
      : `No shortcuts file at ${result.path}; the default shortcuts apply.`
  ]
  for (const problem of result.diagnostics) {
    const where = problem.actionId ? ` (${problem.actionId})` : ''
    lines.push(`${problem.severity}${where}: ${problem.message}`)
  }
  return lines.join('\n')
}

export const FLEET_KEYBINDINGS_HANDLERS: Record<string, CommandHandler> = {
  'keybindings reload': async ({ client, json }) => {
    const response = await client.call<FleetKeybindingsReloadResult>('fleetKeybindings.reload')
    printResult(response, json, formatKeybindingsReload)
  }
}
