// Forca fork: Settings → Memory's one-click GBrain. It does what GBrain's README asks of a person,
// skipping each step this computer already has: Bun (its official installer), GBrain (git clone,
// `bun install`, `bun link`; the README warns `bun install -g` skips its migrations), a brain
// (`gbrain init --pglite`, a local database, no keys), then the MCP server and the memory layer.
// The server is off for every agent: 37 tools would crowd each session, and `orca memory search`
// already brings GBrain's answers to them. The person can turn it on in Settings → MCP Servers.
import { existsSync } from 'node:fs'
import { mkdir, realpath } from 'node:fs/promises'
import { homedir } from 'node:os'
import { delimiter, dirname, join } from 'node:path'
import { runProcess } from '@orca/process-host'
import {
  memoryLayerPreset,
  memoryLayerPresetTools
} from '../../../shared/fleet/memory-layers/memory-layer-presets'
import { MCP_SERVER_AGENTS } from '../../../shared/mcp-servers/mcp-servers'
import { addMcpServers } from '../../mcp-servers/mcp-host-list-add'
import { readHostEntries } from '../../mcp-servers/mcp-host-list'
import { mcpHostListFolder } from '../../mcp-servers/mcp-host-list-folder'
import {
  changeMemoryLayers,
  checkMemoryLayer,
  newMemoryLayer,
  readMemoryLayers
} from './memory-layers'
import { kickMemoryLayerMirror } from './memory-layers-runtime'

const GBRAIN_REPO = 'https://github.com/garrytan/gbrain.git'
const BUN_INSTALLER = 'https://bun.sh/install'
const STEP_TIMEOUT_MS = 10 * 60_000

const bunDir = (): string => join(homedir(), '.bun', 'bin')
/** Where Orca clones GBrain when this computer has none. */
const gbrainHome = (): string => join(homedir(), '.orca', 'tools', 'gbrain')
const brainConfig = (): string => join(homedir(), '.gbrain', 'config.json')

export type GbrainSetupStep =
  | 'bun-installed'
  | 'gbrain-installed'
  | 'brain-created'
  | 'server-added'
  | 'layer-connected'

export type GbrainSetupResult = { done: GbrainSetupStep[]; serverName: string }

const childEnv = (): NodeJS.ProcessEnv => ({
  ...process.env,
  PATH: [bunDir(), process.env.PATH ?? ''].filter(Boolean).join(delimiter)
})

async function run(what: string, program: string, args: string[], cwd?: string): Promise<void> {
  const result = await runProcess(
    { program, args, cwd, env: childEnv(), timeoutMs: STEP_TIMEOUT_MS },
    'tail'
  )
  if (result.code !== 0) {
    const said = `${result.stderr}\n${result.stdout}`.trim().slice(-400)
    throw new Error(
      `${what} failed${result.timedOut ? ' (took too long)' : ''}${said ? `: ${said}` : '.'}`
    )
  }
}

/** The first file called `name` on PATH, after Bun's own folder. */
function onPath(name: string): string | null {
  for (const dir of childEnv().PATH?.split(delimiter) ?? []) {
    const file = join(dir, name)
    if (dir && existsSync(file)) {
      return file
    }
  }
  return null
}

async function ensureBun(done: GbrainSetupStep[]): Promise<string> {
  const found = onPath('bun')
  if (found) {
    return found
  }
  await run('Installing Bun', '/bin/bash', ['-c', `curl -fsSL ${BUN_INSTALLER} | bash`])
  const installed = join(bunDir(), 'bun')
  if (!existsSync(installed)) {
    throw new Error(`Bun's installer finished, but ${installed} isn't there.`)
  }
  done.push('bun-installed')
  return installed
}

/** GBrain's `src/cli.ts`, installing GBrain first when this computer has none. */
async function ensureGbrain(bun: string, done: GbrainSetupStep[]): Promise<string> {
  const linked = onPath('gbrain')
  if (linked) {
    return realpath(linked)
  }
  const home = gbrainHome()
  const cli = join(home, 'src', 'cli.ts')
  if (!existsSync(cli)) {
    await mkdir(dirname(home), { recursive: true })
    await run('Downloading GBrain', 'git', ['clone', '--depth', '1', GBRAIN_REPO, home])
  }
  await run('Installing GBrain', bun, ['install'], home)
  // The `gbrain` command for the person and their agents; Orca itself runs cli.ts through Bun.
  await run('Linking GBrain', bun, ['link'], home).catch((error: unknown) =>
    console.warn('[gbrain-setup] bun link failed:', error)
  )
  done.push('gbrain-installed')
  return cli
}

async function ensureServer(
  bun: string,
  cli: string,
  done: GbrainSetupStep[]
): Promise<{ id: string; name: string }> {
  const { entries } = await readHostEntries(mcpHostListFolder())
  const existing = entries.find(
    ({ server }) =>
      'command' in server &&
      [server.command, ...server.args].some((part) => /gbrain/i.test(part)) &&
      server.args.includes('serve')
  )
  if (existing) {
    return { id: existing.id, name: existing.server.name }
  }
  const [added] = await addMcpServers([{ name: 'GBrain', command: bun, args: [cli, 'serve'] }], {
    nameGiven: false,
    agentsOff: [...MCP_SERVER_AGENTS]
  })
  if (!added?.id) {
    throw new Error("GBrain's server wasn't saved in Settings → MCP Servers.")
  }
  done.push('server-added')
  return { id: added.id, name: added.name }
}

async function setUp(): Promise<GbrainSetupResult> {
  if (process.platform === 'win32') {
    throw new Error('GBrain runs on macOS and Linux.')
  }
  const done: GbrainSetupStep[] = []
  const bun = await ensureBun(done)
  const cli = await ensureGbrain(bun, done)
  if (!existsSync(brainConfig())) {
    await run('Creating the brain', bun, [cli, 'init', '--pglite'])
    done.push('brain-created')
  }
  const server = await ensureServer(bun, cli, done)
  const connected = (await readMemoryLayers()).find(
    (layer) => layer.preset === 'gbrain' && layer.serverId === server.id
  )
  if (!connected) {
    const layer = {
      ...newMemoryLayer({
        serverId: server.id,
        serverName: server.name,
        preset: 'gbrain',
        tag: null,
        custom: undefined
      }),
      // The person asked for GBrain to hold their memory: their own facts, not each project's.
      mirror: true
    }
    const missing = await checkMemoryLayer(
      layer,
      memoryLayerPresetTools(memoryLayerPreset('gbrain'))
    )
    if (missing.length > 0) {
      throw new Error(`This GBrain lacks ${missing.join(', ')}. Update it with \`gbrain upgrade\`.`)
    }
    await changeMemoryLayers((layers) => ({ layers: [...layers, layer], result: undefined }))
    done.push('layer-connected')
    kickMemoryLayerMirror(1_000)
  }
  return { done, serverName: server.name }
}

let running: Promise<GbrainSetupResult> | null = null

/** Sets GBrain up, once at a time: a second click waits for the first. */
export function setUpGbrain(): Promise<GbrainSetupResult> {
  running ??= setUp().finally(() => {
    running = null
  })
  return running
}
