// Forca fork: downloads Orca's pinned Node once and unpacks all of it (node, npm, npx), when an MCP
// server needs one of them and the computer has none. Orca's own copy keeps only the node binary.
import { randomUUID } from 'node:crypto'
import { existsSync } from 'node:fs'
import { mkdir, rename, rm } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { detectNativeHostAbi, nativeSlotName } from '../../orcad/native-runtime/native-host-abi'
import {
  materializeNodeRuntimeArchive,
  verifyFileSha256
} from '../../node-runtime/pinned-runtime-materializer'
import { extractRuntimeArchive } from '../../node-runtime/runtime-archive-download'
import { hostShellEnvironment } from '../../runtime/agent-session/environment/structured-agent-shell-environment'
import {
  SERVER_TARGETS,
  nodeRuntimeExecutablePath,
  pinnedNodeRuntimeAsset,
  type ServerTarget
} from '../../../shared/node-runtime/node-runtime-pin'
import { errorMessage } from '../../../shared/errors/error-message'
import { hasOwnNpxOnPath, isNodeToolchainCommand, setNodeToolchainBin } from './node-toolchain-path'

type Layout = {
  target: ServerTarget
  /** Where the unpacked Node goes: `<root>/node-v…-<target>/`. */
  root: string
  /** The Node archive cache, shared with Orca's own server runtime. */
  cacheRoot: string
  /** The archive's top folder, as published under `root`. */
  topFolder: string
  node: string
  npx: string
}

let layout: Layout | null = null
let installing: Promise<void> | null = null

function isServerTarget(value: string): value is ServerTarget {
  return (SERVER_TARGETS as readonly string[]).includes(value)
}

/** Called once at startup. A computer with no pinned Node build gets no fallback. */
export function configureNodeToolchain(
  userDataPath: string,
  hostTarget: string = nativeSlotName(detectNativeHostAbi())
): void {
  if (!isServerTarget(hostTarget)) {
    layout = null
    setNodeToolchainBin(null)
    return
  }
  const asset = pinnedNodeRuntimeAsset(hostTarget)
  const member = nodeRuntimeExecutablePath(hostTarget, asset.archive).split('/')
  const root = join(userDataPath, 'node-toolchain')
  const node = join(root, ...member)
  const bin = dirname(node)
  layout = {
    target: hostTarget,
    root,
    cacheRoot: join(userDataPath, 'orcad-artifacts'),
    topFolder: member[0],
    node,
    npx: join(bin, hostTarget.startsWith('win32-') ? 'npx.cmd' : 'npx')
  }
  setNodeToolchainBin(bin)
}

const installed = (at: Layout): boolean => existsSync(at.node) && existsSync(at.npx)

/** Installs Forca's Node unless it is there already; throws when it can't. */
export function ensureNodeToolchain(): Promise<void> {
  const at = layout
  if (!at) {
    return Promise.reject(new Error('Forca has no Node build for this computer'))
  }
  if (installed(at)) {
    return Promise.resolve()
  }
  installing ??= install(at).finally(() => {
    installing = null
  })
  return installing
}

async function install(at: Layout): Promise<void> {
  // The archive's hash is checked on download and on every reuse.
  const archive = await materializeNodeRuntimeArchive(at.target, at.cacheRoot, {})
  await mkdir(at.root, { recursive: true })
  const temporary = join(at.root, `.extract-${process.pid}-${randomUUID()}`)
  await mkdir(temporary)
  try {
    const result = await extractRuntimeArchive({ label: 'Node' }, archive, temporary)
    if (result.code !== 0) {
      throw new Error(`the Node archive could not be unpacked: ${result.stderr || result.stdout}`)
    }
    const unpackedNode = join(temporary, at.node.slice(at.root.length + 1))
    await verifyFileSha256(
      unpackedNode,
      pinnedNodeRuntimeAsset(at.target).executableSha256,
      'Node executable'
    )
    const published = join(at.root, at.topFolder)
    // A copy left broken by an older run is replaced; one another run just published is kept.
    if (existsSync(published) && !installed(at)) {
      await rm(published, { recursive: true, force: true })
    }
    try {
      await rename(join(temporary, at.topFolder), published)
    } catch (error) {
      if (!installed(at)) {
        throw error
      }
    }
    console.info(`[forca] installed Node for MCP servers in ${published}`)
  } finally {
    await rm(temporary, { recursive: true, force: true })
  }
}

/**
 * For a launch whose MCP command wasn't found: when it is node, npx or npm, installs Forca's Node
 * and looks again. Null when the command is something else; an install failure says why.
 */
export async function resolveWithNodeToolchain(
  command: string,
  resolve: () => Promise<string | null>
): Promise<string | null> {
  if (!layout || !isNodeToolchainCommand(command)) {
    return null
  }
  try {
    await ensureNodeToolchain()
  } catch (error) {
    throw new Error(
      `${command} wasn’t found on this computer, and Forca couldn’t install its own Node: ${errorMessage(error)}`,
      { cause: error }
    )
  }
  return resolve()
}

/**
 * Before an agent starts its MCP servers itself: installs Forca's Node when one of them runs node,
 * npx or npm and the computer has no npx of its own. Never fails the launch; the server's own
 * start error says what is missing.
 */
export async function prepareNodeToolchainFor(commands: readonly string[]): Promise<void> {
  const at = layout
  if (!at || installed(at) || !commands.some(isNodeToolchainCommand)) {
    return
  }
  try {
    const shell = await hostShellEnvironment()
    const path = Object.entries(shell).find(([key]) =>
      process.platform === 'win32' ? key.toUpperCase() === 'PATH' : key === 'PATH'
    )?.[1]
    if (hasOwnNpxOnPath(path ?? '')) {
      return
    }
    await ensureNodeToolchain()
  } catch (error) {
    console.warn('[forca] could not install Node for MCP servers', errorMessage(error))
  }
}
