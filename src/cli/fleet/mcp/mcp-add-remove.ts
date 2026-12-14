// Forca fork: `orca mcp add` and `orca mcp remove` over mcpServers.add/remove.
import type { McpHostList, McpServer } from '../../../shared/mcp-servers/mcp-servers'
import {
  getOptionalStringFlag,
  getRepeatedStringFlag,
  getRequiredStringFlag
} from '../../arguments/flags'
import type { CommandHandler } from '../../dispatch/dispatch'
import { printResult } from '../../output/command-result-output'
import { RuntimeClientError } from '../../runtime/connection/types'
import { argvAfterSeparator } from '../fleet-argv'
import { closeMatches } from '../close-matches'
import { mcpAddInput } from './mcp-add-input'

/** The server named `target` (by name, else by id), or an error naming close matches. */
export function findMcpServer(servers: readonly McpServer[], target: string): McpServer {
  const found =
    servers.find((server) => server.name === target) ??
    servers.find((server) => server.id === target)
  if (found) {
    return found
  }
  const close = closeMatches(
    target,
    servers.map((server) => server.name)
  )
  const hint = close.length ? ` Close matches: ${close.join(', ')}.` : ''
  throw new RuntimeClientError('invalid_argument', `No MCP server named ${target}.${hint}`, {
    suggestions: close,
    nextSteps: ['Run `orca mcp list` to see the servers.']
  })
}

export const FLEET_MCP_HANDLERS: Record<string, CommandHandler> = {
  'mcp add': async ({ client, flags, json, rawArgs }) => {
    const config = mcpAddInput(
      {
        name: getRequiredStringFlag(flags, 'name'),
        url: getOptionalStringFlag(flags, 'url'),
        env: getRepeatedStringFlag(flags, 'env'),
        headers: getRepeatedStringFlag(flags, 'header'),
        command: argvAfterSeparator(rawArgs)
      },
      process.platform
    )
    const response = await client.call<{ server: McpServer }>(
      'mcpServers.add',
      { config },
      { timeoutMs: 30_000 }
    )
    const { server } = response.result
    printResult(
      { ...response, result: { id: server.id, name: server.name, transport: server.transport } },
      json,
      (added) => `Added MCP server ${added.name} (${added.transport}, id ${added.id}).`
    )
  },
  'mcp remove': async ({ client, flags, json }) => {
    const target = getRequiredStringFlag(flags, 'name')
    const list = await client.call<McpHostList>('mcpServers.list', {})
    const server = findMcpServer(list.result.servers, target)
    const response = await client.call<{ removed: string }>('mcpServers.remove', { id: server.id })
    printResult(
      { ...response, result: { removed: response.result.removed, name: server.name } },
      json,
      (removed) => `Removed MCP server ${removed.name} (id ${removed.removed}).`
    )
  }
}
