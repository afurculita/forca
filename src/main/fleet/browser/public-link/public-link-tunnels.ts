import type { ChildProcess } from 'node:child_process'
import { constants } from 'node:fs'
import { access } from 'node:fs/promises'
import { createConnection } from 'node:net'
import { delimiter, join } from 'node:path'
import { spawnProcess } from '@orca/process-host'
import {
  cloudflaredArgs,
  lastErrorLine,
  parseTunnelUrl,
  type FleetPublicLink,
  type FleetPublicLinkStart,
  type FleetPublicLinkStartResult
} from '../../../../shared/fleet/public-link'

// Forca fork (LOCAL-282): runs one cloudflared quick tunnel per port. A tunnel stops when the
// user stops it, at its end time, when its local server stops answering, and when Forca quits.

/** cloudflared usually prints the link within a few seconds; give up after this. */
const START_TIMEOUT_MS = 45_000
/** How often the local server is checked; two misses in a row stop the tunnel. */
const PORT_CHECK_MS = 3_000
const PORT_CONNECT_TIMEOUT_MS = 1_500
/** A tunnel still running this long after SIGTERM is killed. */
const KILL_AFTER_MS = 3_000
/** Enough of cloudflared's log to find the link and the last error. */
const LOG_KEEP_CHARS = 16_000

declare global {
  // Why: e2e must never open a real tunnel. Tests point this at a fake cloudflared script.
  var __forcaFakeCloudflared: string | undefined
}

type Tunnel = {
  link: FleetPublicLink
  child: ChildProcess
  ready: Promise<FleetPublicLinkStartResult>
  timers: ReturnType<typeof setTimeout>[]
  portCheck: ReturnType<typeof setTimeout> | null
}

const tunnels = new Map<number, Tunnel>()
let sink: (links: FleetPublicLink[]) => void = () => {}

function isE2E(): boolean {
  return process.env.ORCA_E2E_HEADLESS === '1' || process.env.ORCA_E2E_HEADFUL === '1'
}

export function publicLinks(): FleetPublicLink[] {
  return [...tunnels.values()].map((tunnel) => tunnel.link)
}

export function setPublicLinkSink(next: (links: FleetPublicLink[]) => void): void {
  sink = next
}

function changed(): void {
  sink(publicLinks())
}

async function isExecutable(file: string): Promise<boolean> {
  try {
    await access(file, constants.X_OK)
    return true
  } catch {
    return false
  }
}

/** cloudflared's path: on PATH or in the usual Homebrew folders. Null when not installed. */
export async function findCloudflared(): Promise<string | null> {
  if (isE2E()) {
    return globalThis.__forcaFakeCloudflared ?? null
  }
  const name = process.platform === 'win32' ? 'cloudflared.exe' : 'cloudflared'
  const folders = [
    ...(process.env.PATH ?? '').split(delimiter).filter(Boolean),
    '/opt/homebrew/bin',
    '/usr/local/bin',
    '/usr/bin'
  ]
  for (const folder of new Set(folders)) {
    const file = join(folder, name)
    if (await isExecutable(file)) {
      return file
    }
  }
  return null
}

function answersOn(host: string, port: number): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = createConnection({ host, port })
    const done = (ok: boolean): void => {
      socket.destroy()
      resolve(ok)
    }
    socket.setTimeout(PORT_CONNECT_TIMEOUT_MS, () => done(false))
    socket.once('connect', () => done(true))
    socket.once('error', () => done(false))
  })
}

async function portAnswers(port: number): Promise<boolean> {
  return (await answersOn('127.0.0.1', port)) || answersOn('::1', port)
}

function hasExited(child: ChildProcess): boolean {
  return child.exitCode !== null || child.signalCode !== null
}

export function stopPublicLink(port: number): void {
  const tunnel = tunnels.get(port)
  if (!tunnel) {
    return
  }
  tunnels.delete(port)
  for (const timer of [...tunnel.timers, tunnel.portCheck]) {
    if (timer) {
      clearTimeout(timer)
    }
  }
  if (!hasExited(tunnel.child)) {
    tunnel.child.kill('SIGTERM')
    setTimeout(() => {
      if (!hasExited(tunnel.child)) {
        tunnel.child.kill('SIGKILL')
      }
    }, KILL_AFTER_MS).unref()
  }
  changed()
}

/** On quit: kill every tunnel at once, so none outlives Forca. */
export function killAllPublicLinks(): void {
  for (const tunnel of tunnels.values()) {
    if (!hasExited(tunnel.child)) {
      tunnel.child.kill('SIGKILL')
    }
  }
  tunnels.clear()
}

function watchPort(port: number, tunnel: Tunnel): void {
  let misses = 0
  const check = (): void => {
    void portAnswers(port).then((ok) => {
      if (tunnels.get(port) !== tunnel) {
        return
      }
      misses = ok ? 0 : misses + 1
      if (misses >= 2) {
        stopPublicLink(port)
        return
      }
      tunnel.portCheck = setTimeout(check, PORT_CHECK_MS)
    })
  }
  tunnel.portCheck = setTimeout(check, PORT_CHECK_MS)
}

function launch(program: string, request: FleetPublicLinkStart): Tunnel {
  const { port, protocol, minutes } = request
  const child = spawnProcess({
    program,
    args: cloudflaredArgs(port, protocol),
    stdio: ['ignore', 'pipe', 'pipe']
  })
  const link: FleetPublicLink = {
    port,
    status: 'starting',
    url: null,
    expiresAt: Date.now() + minutes * 60_000
  }
  let log = ''
  let settle: (result: FleetPublicLinkStartResult) => void = () => {}
  const ready = new Promise<FleetPublicLinkStartResult>((resolve) => {
    let settled = false
    settle = (result) => {
      if (!settled) {
        settled = true
        resolve(result)
      }
    }
  })
  const tunnel: Tunnel = { link, child, ready, timers: [], portCheck: null }
  const current = (): boolean => tunnels.get(port) === tunnel

  const onOutput = (chunk: Buffer | string): void => {
    log = (log + chunk.toString()).slice(-LOG_KEEP_CHARS)
    const url = tunnel.link.url ? null : parseTunnelUrl(log)
    if (url && current()) {
      tunnel.link = { ...link, status: 'up', url }
      settle({ ok: true, url })
      changed()
    }
  }
  child.stdout?.on('data', onOutput)
  child.stderr?.on('data', onOutput)
  child.stdout?.on('error', () => {})
  child.stderr?.on('error', () => {})
  child.once('error', (error) => {
    settle({ ok: false, reason: 'failed', detail: error.message })
    stopPublicLink(port)
  })
  child.once('exit', () => {
    settle({ ok: false, reason: 'failed', detail: lastErrorLine(log) ?? undefined })
    if (current()) {
      stopPublicLink(port)
    }
  })
  tunnel.timers.push(
    setTimeout(() => {
      settle({ ok: false, reason: 'failed', detail: lastErrorLine(log) ?? undefined })
      if (current() && tunnel.link.status === 'starting') {
        stopPublicLink(port)
      }
    }, START_TIMEOUT_MS),
    setTimeout(() => stopPublicLink(port), minutes * 60_000)
  )
  watchPort(port, tunnel)
  return tunnel
}

/** Starts a tunnel for the port, or waits for the one already there. */
export async function startPublicLink(
  request: FleetPublicLinkStart
): Promise<FleetPublicLinkStartResult> {
  const existing = tunnels.get(request.port)
  if (existing) {
    return existing.ready
  }
  const program = await findCloudflared()
  if (!program) {
    return { ok: false, reason: 'missing' }
  }
  // Another start may have won while the tool was looked up.
  const raced = tunnels.get(request.port)
  if (raced) {
    return raced.ready
  }
  const tunnel = launch(program, request)
  tunnels.set(request.port, tunnel)
  changed()
  return tunnel.ready
}
