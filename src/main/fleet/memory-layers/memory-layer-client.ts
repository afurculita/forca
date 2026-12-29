// Forca fork: Orca as a client of one MCP server from Settings → MCP Servers, for the shared
// memory's connected layers. It reaches the server the way an agent does (a command Orca starts,
// or the URL through Orca's relay, which adds the saved sign-in), with the bare protocol peer
// because the SDK's Client builds a validator the packaged app doesn't ship.
import type { ChildProcessWithoutNullStreams } from 'node:child_process'
import { spawnProcess } from '@orca/process-host'
import {
  forceTerminateProcessTree,
  signalProcessTree
} from '@orca/process-host/process-tree-termination'
import type { Transport } from '@modelcontextprotocol/sdk/shared/transport.js'
import { CallToolResultSchema, ListToolsResultSchema } from '@modelcontextprotocol/sdk/types.js'
import type { MemoryLayerToolResult } from '../../../shared/fleet/memory-layers/memory-layer-results'
import { createHttpTransport } from '../../mcp-servers/agent-files/mcp-http-bridge-protocol'
import { mcpServerConnection } from '../../mcp-servers/mcp-server-connection'
import {
  ChildStdioMcpTransport,
  logChildStderr
} from '../../mcp-servers/shared-process/child-stdio-mcp-transport'
import { prepareMcpCommandLaunch } from '../../mcp-servers/shared-process/shared-mcp-processes'
import { initializeChild, McpPeer } from '../../mcp-servers/shared-process/shared-mcp-peer'

const START_TIMEOUT_MS = 60_000
const STOP_GRACE_MS = 2_000

export type MemoryLayerClient = {
  call: (
    tool: string,
    args: Record<string, unknown>,
    timeoutMs: number
  ) => Promise<MemoryLayerToolResult>
  tools: () => Promise<string[]>
  close: () => void
}

// The host's own servers, asked for by Orca itself: no bot, no read-only session, every workspace.
const HOST_CALLER_RUNTIME = {
  parts: {
    bots: {
      records: { enabled: () => false, list: () => [] },
      lookAround: { botOfLook: () => null, botOfTidyUp: () => null }
    },
    catalog: { listRepos: () => [] }
  }
}

/** Opens the server with `serverId`; throws when it is off, gone, or doesn't start. */
export async function openMemoryLayerClient(
  serverId: string,
  serverName: string
): Promise<MemoryLayerClient> {
  const connection = await mcpServerConnection(HOST_CALLER_RUNTIME, {
    id: serverId,
    agent: 'orca',
    workspaceId: null
  })
  if (!connection.on) {
    throw new Error(`${serverName} is off or no longer in Settings → MCP Servers`)
  }
  let child: ChildProcessWithoutNullStreams | null = null
  let transport: Transport
  if ('url' in connection) {
    transport = createHttpTransport(connection)
  } else {
    const launch = await prepareMcpCommandLaunch(connection)
    child = spawnProcess({
      program: launch.program,
      args: launch.args,
      cwd: launch.cwd,
      env: launch.env,
      stdio: 'pipe',
      // Its own process group on POSIX, so closing it takes `npx`'s and `uvx`'s children too.
      detached: process.platform !== 'win32',
      timeoutMs: null
    })
    logChildStderr(serverName, child)
    transport = new ChildStdioMcpTransport(child)
  }
  const peer = new McpPeer()
  const close = (): void => {
    void peer.close()
    if (child) {
      const running = child
      void signalProcessTree(running, 'SIGTERM')
      setTimeout(() => void forceTerminateProcessTree(running), STOP_GRACE_MS).unref()
    }
  }
  try {
    await initializeChild(peer, transport, START_TIMEOUT_MS)
  } catch (error) {
    close()
    throw error
  }
  return {
    call: (tool, args, timeoutMs) =>
      peer.request(
        { method: 'tools/call', params: { name: tool, arguments: args } },
        CallToolResultSchema,
        { timeout: timeoutMs }
      ),
    tools: async () =>
      (
        await peer.request({ method: 'tools/list', params: {} }, ListToolsResultSchema, {
          timeout: 15_000
        })
      ).tools.map(({ name }) => name),
    close
  }
}
