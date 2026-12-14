// Forca fork: keeps the website filter running for every sandboxed agent on this Mac
// (fleet/plans/agent-rules-sandbox.md, phase 2, step 5).
//
// Where it lives: agents outlive the process that started them. Chat agents may run under the
// provider relay host or the terminal daemon, terminals live in the daemon, and the daemon can
// hand its terminals to a newer daemon. So no single process owns the filter. Every Forca process
// that starts agents runs this keeper; they share one port, saved in
// ~/.orca/fleet-agent-network/proxy.json. One of them listens. Each of the others holds one idle
// connection to it; when that connection closes (the listener's process exited), they try to take
// the port at once. Every copy reads the same files (switch, site lists, rules, session tokens),
// so any of them answers for any session the same way.
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { request as httpRequest } from 'node:http'
import { join } from 'node:path'
import { connect, type Server, type Socket } from 'node:net'
import { decideAgentNetworkSession, recordAgentNetworkBlock } from './agent-network-answers'
import { createAgentNetworkProxy } from './agent-network-proxy'
import {
  AGENT_NETWORK_PROXY_HEALTH_HEADER,
  AGENT_NETWORK_PROXY_HEALTH_PATH
} from './agent-network-proxy-core'
import {
  agentNetworkDir,
  agentNetworkSessionFor,
  cleanOldAgentNetworkSessions
} from './agent-network-sessions'
import {
  agentSandboxSettingsNow,
  loadAgentSandboxSettings,
  onAgentSandboxSettingsChange
} from './agent-sandbox-store'

const portFile = (): string => join(agentNetworkDir(), 'proxy.json')

const LOOPBACK = '127.0.0.1'
/** First wait after a failed check; it doubles each time the check fails again. */
const RETRY_MS = 2_000
const RETRY_MAX_MS = 60_000
/** A port held by something that isn't Forca's filter this many checks in a row gets replaced. */
const FOREIGN_STRIKES = 3
/** How long a process that found the port held by another program waits before checking again. */
const PROBE_MS = 20_000

let server: Server | null = null
const serverSockets = new Set<Socket>()
/** This process's idle connection to the process that listens, while another one does. */
let ownerWatch: Socket | null = null
let quickCloses = 0
let cachedPort: number | null = null
let running: Promise<void> | null = null
let runAgain = false
let retryTimer: ReturnType<typeof setTimeout> | null = null
let retryMs = RETRY_MS
let followsSettings = false
let foreignStrikes = 0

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

/** The filter's port for a launch that can't wait: the keeper's last read. Null when none was
 *  chosen yet; the launch module starts the keeper as it loads, so the first launch finds it. */
export function agentNetworkProxyPortNow(): number | null {
  return cachedPort
}

function listen(port: number): Promise<Server | null> {
  return new Promise((resolve) => {
    const candidate = createAgentNetworkProxy({
      session: agentNetworkSessionFor,
      decide: decideAgentNetworkSession,
      onBlocked: recordAgentNetworkBlock
    })
    candidate.once('error', () => resolve(null))
    candidate.on('connection', (socket) => {
      serverSockets.add(socket)
      socket.once('close', () => serverSockets.delete(socket))
    })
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

function retryLater(delayMs: number): void {
  if (retryTimer) {
    return
  }
  retryTimer = setTimeout(() => {
    retryTimer = null
    void runTick()
  }, delayMs)
  retryTimer.unref()
}

/** Checks again later, waiting twice as long each time it keeps failing. */
function retryBackingOff(): void {
  retryLater(retryMs)
  retryMs = Math.min(retryMs * 2, RETRY_MAX_MS)
}

function becameOwner(bound: Server): void {
  server = bound
  foreignStrikes = 0
  quickCloses = 0
  retryMs = RETRY_MS
}

/** Holds one idle connection to the process that listens. The filter never answers a connection
 *  that sends nothing, so it closes only when that process exits (or stops listening), and then
 *  this one takes the port at once. */
function watchOwner(port: number): void {
  const socket = connect({ port, host: LOOPBACK })
  const openedAt = Date.now()
  ownerWatch = socket
  // Waiting for another process never keeps this one alive.
  socket.unref()
  socket.on('error', () => undefined)
  socket.once('close', () => {
    if (ownerWatch !== socket) {
      return
    }
    ownerWatch = null
    // A connection dropped at once again and again waits longer each time instead of spinning.
    quickCloses = Date.now() - openedAt < RETRY_MS ? quickCloses + 1 : 0
    if (quickCloses === 0) {
      retryMs = RETRY_MS
    }
    if (quickCloses <= 1) {
      void runTick()
    } else {
      retryBackingOff()
    }
  })
}

async function tick(): Promise<void> {
  // Once started it keeps serving: agents started with the filter still need it after a change.
  if (server || ownerWatch || (!wanted() && cachedPort === null)) {
    return
  }
  if (!wanted() && !(await readPort())) {
    return
  }
  const port = await readPort()
  if (port === null) {
    await claimNewPort(false)
    if (!server) {
      retryBackingOff()
    }
    return
  }
  const bound = await listen(port)
  if (bound) {
    becameOwner(bound)
    void cleanOldAgentNetworkSessions().catch(() => undefined)
    return
  }
  if (await servedByForca(port)) {
    foreignStrikes = 0
    watchOwner(port)
    return
  }
  foreignStrikes += 1
  if (foreignStrikes < FOREIGN_STRIKES) {
    retryLater(PROBE_MS)
    return
  }
  // Another program took the port: new launches get a new one. Agents already running on the
  // old port lose the internet (fail closed) until they restart.
  console.warn(`[agent-network] port ${port} is taken by another program; choosing a new one`)
  foreignStrikes = 0
  await claimNewPort(true)
  if (!server) {
    retryBackingOff()
  }
}

/** Starts (or confirms) the filter now. After that it follows the switch and the process that
 *  listens, with no timer while all is well. */
export async function ensureAgentNetworkProxy(): Promise<number | null> {
  if (process.platform !== 'darwin') {
    return null
  }
  if (!followsSettings) {
    followsSettings = true
    onAgentSandboxSettingsChange(() => void runTick())
  }
  await loadAgentSandboxSettings().catch(() => undefined)
  await runTick()
  return cachedPort
}

/** One check at a time; a check asked for meanwhile runs right after it. */
function runTick(): Promise<void> {
  if (running) {
    runAgain = true
    return running
  }
  const run = (async () => {
    try {
      do {
        runAgain = false
        await tick()
      } while (runAgain)
    } catch (error) {
      console.warn('[agent-network] keeper failed', error)
      retryBackingOff()
    } finally {
      running = null
    }
  })()
  running = run
  return run
}

/** For tests: the server this process runs, if any. */
export function agentNetworkServerForTests(): Server | null {
  return server
}

/** For tests: stops listening and drops every connection, as when this process exits. */
export function stopAgentNetworkProxyForTests(): void {
  server?.close()
  server = null
  for (const socket of serverSockets) {
    socket.destroy()
  }
  const watch = ownerWatch
  ownerWatch = null
  watch?.destroy()
  if (retryTimer) {
    clearTimeout(retryTimer)
    retryTimer = null
  }
}
