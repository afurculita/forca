// Forca fork: keeps the website filter running for every sandboxed agent on this Mac
// (fleet/plans/agent-rules-sandbox.md, phase 2, step 5).
//
// Where it lives: agents outlive the process that started them. Chat agents may run under the
// provider relay host or the terminal daemon, terminals live in the daemon, and the daemon can
// hand its terminals to a newer daemon. So no single process owns the filter. Every Forca process
// that starts agents runs this keeper; they share one port, saved in
// ~/.orca/fleet-agent-network/proxy.json. One of them listens, and when it exits another takes the
// port within a few seconds. Every copy reads the same files (switch, site lists, rules, session
// tokens), so any of them answers for any session the same way.
import { randomBytes } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { request as httpRequest } from 'node:http'
import { join } from 'node:path'
import type { Server } from 'node:net'
import { isPathInsideOrEqual } from '../../../shared/file-access/cross-platform-path'
import {
  AGENT_NETWORK_DEFAULT_SITES,
  agentNetworkAgentSites,
  decideAgentNetworkHost,
  webFetchRuleSites,
  type AgentNetworkDecision
} from '../../../shared/fleet/agent-sandbox/agent-network-sites'
import { agentRuleSetForCwd, mainCheckoutFolder } from '../agent-rules/agent-rules-for-cwd'
import { loadAgentRulesConfig } from '../agent-rules/agent-rules-store'
import { createAgentNetworkProxy } from './agent-network-proxy'
import {
  AGENT_NETWORK_PROXY_HEALTH_HEADER,
  AGENT_NETWORK_PROXY_HEALTH_PATH,
  type AgentNetworkSession,
  type BlockReason
} from './agent-network-proxy-core'
import {
  agentNetworkDir,
  agentNetworkSessionFor,
  cleanOldAgentNetworkSessions
} from './agent-network-sessions'
import {
  agentSandboxSettingsNow,
  loadAgentSandboxSettings,
  type AgentSandboxSettings
} from './agent-sandbox-store'

const portFile = (): string => join(agentNetworkDir(), 'proxy.json')
export const agentNetworkBlocksDir = (): string => join(agentNetworkDir(), 'blocks')

const LOOPBACK = '127.0.0.1'
const TICK_MS = 2_000
/** A port held by something that isn't Forca's filter this many checks in a row gets replaced. */
const FOREIGN_STRIKES = 3
/** How often a process that can't take the port checks who holds it. */
const PROBE_MS = 20_000
const BLOCK_REPEAT_MS = 60_000

let server: Server | null = null
let cachedPort: number | null = null
let ticking = false
let timer: ReturnType<typeof setInterval> | null = null
let foreignStrikes = 0
let probedAt = 0
const blocksShown = new Map<string, number>()

function parsePort(text: string): number | null {
  try {
    const value: unknown = JSON.parse(text)
    const port =
      typeof value === 'object' && value !== null && 'port' in value ? value.port : undefined
    return typeof port === 'number' && Number.isInteger(port) && port > 1024 && port < 65536
      ? port
      : null
  } catch {
    return null
  }
}

async function readPort(): Promise<number | null> {
  const port = parsePort(await readFile(portFile(), 'utf8').catch(() => ''))
  cachedPort = port ?? cachedPort
  return port
}

/** The filter's port for a launch that can't wait; null when none was ever chosen. */
export function agentNetworkProxyPortNow(): number | null {
  if (cachedPort === null) {
    try {
      // Read once, tiny, only before the keeper's first tick has filled the cache.
      cachedPort = parsePort(readFileSync(portFile(), 'utf8'))
    } catch {
      cachedPort = null
    }
  }
  return cachedPort
}

async function decide(session: AgentNetworkSession, host: string): Promise<AgentNetworkDecision> {
  const [settings, rules] = await Promise.all([loadAgentSandboxSettings(), loadAgentRulesConfig()])
  const main = session.cwd ? await mainCheckoutFolder(session.cwd).catch(() => null) : null
  const ruleSet = agentRuleSetForCwd(session.cwd, rules, main)
  return decideAgentNetworkHost(agentNetworkListsFor(settings, session, main, ruleSet), host)
}

/** Everything a session may and may not reach: defaults, its agent's hosts, the user's lists and
 *  phase 1's `WebFetch(domain:…)` rules. */
export function agentNetworkListsFor(
  settings: AgentSandboxSettings,
  session: AgentNetworkSession,
  main: string | null,
  ruleSet: ReturnType<typeof agentRuleSetForCwd>
): { allow: string[]; deny: string[] } {
  const cwd = session.cwd
  const projectSites = Object.values(settings.projectSites)
    .filter(
      (project) =>
        (cwd !== null && isPathInsideOrEqual(project.path, cwd)) ||
        (main !== null && isPathInsideOrEqual(project.path, main))
    )
    .flatMap((project) => project.sites)
  return {
    allow: [
      ...AGENT_NETWORK_DEFAULT_SITES,
      ...agentNetworkAgentSites(session.agent),
      ...settings.sites,
      ...projectSites,
      ...webFetchRuleSites([...ruleSet.all.allow, ...(ruleSet.project?.allow ?? [])])
    ],
    deny: webFetchRuleSites([...ruleSet.all.deny, ...(ruleSet.project?.deny ?? [])])
  }
}

function onBlocked(session: AgentNetworkSession, host: string, reason: BlockReason): void {
  if (!session.sessionId) {
    return
  }
  const key = `${session.sessionId}|${host}`
  const now = Date.now()
  if ((blocksShown.get(key) ?? 0) > now - BLOCK_REPEAT_MS) {
    return
  }
  blocksShown.set(key, now)
  if (blocksShown.size > 2_000) {
    blocksShown.clear()
  }
  // The app shows it in the chat; this process may be the daemon, so it leaves a small file.
  const event = { sessionId: session.sessionId, host, reason, at: now }
  const name = `${now}-${randomBytes(4).toString('hex')}.json`
  void mkdir(agentNetworkBlocksDir(), { recursive: true, mode: 0o700 })
    .then(() =>
      writeFile(join(agentNetworkBlocksDir(), name), JSON.stringify(event), {
        mode: 0o600
      })
    )
    .catch(() => undefined)
}

function listen(port: number): Promise<Server | null> {
  return new Promise((resolve) => {
    const candidate = createAgentNetworkProxy({
      session: agentNetworkSessionFor,
      decide,
      onBlocked
    })
    candidate.once('error', () => resolve(null))
    candidate.listen({ port, host: LOOPBACK, exclusive: true }, () => {
      // The filter never keeps a process alive on its own.
      candidate.unref()
      resolve(candidate)
    })
  })
}

/** True when a Forca filter already answers on the port. */
function servedByForca(port: number): Promise<boolean> {
  return new Promise((resolve) => {
    const probe = httpRequest(
      {
        host: LOOPBACK,
        port,
        path: AGENT_NETWORK_PROXY_HEALTH_PATH,
        timeout: 1_000
      },
      (response) => {
        response.resume()
        resolve(response.headers[AGENT_NETWORK_PROXY_HEALTH_HEADER] === '1')
      }
    )
    probe.on('timeout', () => probe.destroy())
    probe.on('error', () => resolve(false))
    probe.end()
  })
}

/** A new port: listen anywhere, then save it unless another process saved one first. */
async function claimNewPort(replace: boolean): Promise<void> {
  const fresh = await listen(0)
  const address = fresh?.address()
  if (!fresh || typeof address !== 'object' || address === null) {
    return
  }
  await mkdir(agentNetworkDir(), { recursive: true, mode: 0o700 })
  try {
    await writeFile(portFile(), `${JSON.stringify({ port: address.port })}\n`, {
      flag: replace ? 'w' : 'wx',
      mode: 0o600
    })
    server = fresh
    cachedPort = address.port
  } catch {
    fresh.close()
    await readPort()
  }
}

function wanted(): boolean {
  const settings = agentSandboxSettingsNow()
  return process.platform === 'darwin' && settings.enabled && settings.limitNetwork
}

async function tick(): Promise<void> {
  // Once started it keeps serving: agents started with the filter still need it after a change.
  if (server || (!wanted() && cachedPort === null)) {
    return
  }
  if (!wanted() && !(await readPort())) {
    return
  }
  const port = await readPort()
  if (port === null) {
    await claimNewPort(false)
    return
  }
  const bound = await listen(port)
  if (bound) {
    server = bound
    foreignStrikes = 0
    void cleanOldAgentNetworkSessions().catch(() => undefined)
    return
  }
  if (Date.now() - probedAt < PROBE_MS) {
    return
  }
  probedAt = Date.now()
  if (await servedByForca(port)) {
    foreignStrikes = 0
    return
  }
  foreignStrikes += 1
  if (foreignStrikes >= FOREIGN_STRIKES) {
    // Another program took the port: new launches get a new one. Agents already running on the
    // old port lose the internet (fail closed) until they restart.
    console.warn(`[agent-network] port ${port} is taken by another program; choosing a new one`)
    foreignStrikes = 0
    await claimNewPort(true)
  }
}

/** Starts (or confirms) the filter now; the keeper then checks every few seconds. */
export async function ensureAgentNetworkProxy(): Promise<number | null> {
  if (process.platform !== 'darwin') {
    return null
  }
  if (!timer) {
    timer = setInterval(() => void runTick(), TICK_MS)
    timer.unref()
  }
  await loadAgentSandboxSettings().catch(() => undefined)
  await runTick()
  return cachedPort
}

async function runTick(): Promise<void> {
  if (ticking) {
    return
  }
  ticking = true
  try {
    await tick()
  } catch (error) {
    console.warn('[agent-network] keeper failed', error)
  } finally {
    ticking = false
  }
}

/** For tests: the server this process runs, if any. */
export function agentNetworkServerForTests(): Server | null {
  return server
}
