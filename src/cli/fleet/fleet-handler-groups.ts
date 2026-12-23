// Forca fork: handlers for the commands in fleet-command-specs.ts, loaded only when one runs.
import type { HandlerGroup } from '../dispatch/handler-group-manifest'

export const FLEET_HANDLER_GROUPS: readonly HandlerGroup[] = [
  {
    name: 'fleet-calls',
    keys: [
      'calls list',
      'calls show',
      'calls import',
      'calls assign',
      'calls speakers',
      'calls ignore',
      'calls scan',
      'calls extract',
      'calls items',
      'calls review',
      'calls apply',
      'calls config',
      'calls search',
      'calls prep'
    ],
    load: async () => ({
      ...(await import('./calls/calls-commands.js')).FLEET_CALLS_HANDLERS,
      ...(await import('./calls/calls-item-commands.js')).FLEET_CALLS_ITEM_HANDLERS,
      ...(await import('./calls/calls-find-commands.js')).FLEET_CALLS_FIND_HANDLERS
    })
  },
  {
    name: 'fleet-settings',
    keys: ['settings get', 'settings set'],
    load: async () => (await import('./settings/settings-commands.js')).FLEET_SETTINGS_HANDLERS
  },
  {
    name: 'fleet-mcp',
    keys: ['mcp add', 'mcp remove'],
    load: async () => (await import('./mcp/mcp-add-remove.js')).FLEET_MCP_HANDLERS
  },
  {
    name: 'fleet-forca-url',
    keys: ['go'],
    load: async () => (await import('./forca-url/forca-url-go.js')).FLEET_FORCA_URL_HANDLERS
  },
  {
    name: 'fleet-browse',
    keys: ['browse'],
    load: async () => (await import('./browse/browse-command.js')).FLEET_BROWSE_HANDLERS
  },
  {
    name: 'fleet-keybindings',
    keys: ['keybindings reload'],
    load: async () =>
      (await import('./keybindings/keybindings-reload.js')).FLEET_KEYBINDINGS_HANDLERS
  }
]
