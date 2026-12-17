import { readlink } from 'node:fs/promises'
import { networkInterfaces } from 'node:os'
import { runProcess } from '@orca/process-host'
import { BrowserWindow, ipcMain } from 'electron'
import { listRegisteredPtys } from '../../memory/pty-registry'
import {
  FLEET_DEV_SERVER_CHANNELS,
  type FleetDevServerInfo
} from '../../../shared/fleet/dev-server'
import {
  findOwningShell,
  isForegroundJob,
  parseLsofCwd,
  parseProcessRows
} from './dev-server-process'
import { hostIsThisMac } from './host-is-this-mac'
import { readProxyRoute } from './reverse-proxy/proxy-route'
import { setFleetPortClashSink } from './port-clash'
import { readDevServerGuess } from './dev-server-guess'
import { readAppRoutes } from './app-routes'
import { registerAppStateIpc } from './app-states/app-state-ipc'
import { registerTabNetworkIpc } from './tab-network/tab-network-ipc'
import { registerOtherBrowsersIpc } from './other-browsers'
import { registerPublicLinkIpc } from './public-link/public-link-ipc'
import { registerLighthouseIpc } from '../lighthouse/lighthouse-ipc'
import { pickLanAddress } from '../../../shared/fleet/phone-qr'
import { FLEET_APP_ROUTES_CHANNEL } from '../../../shared/fleet/app-routes'

const PS_TIMEOUT_MS = 3_000

async function run(program: string, args: string[]): Promise<string | null> {
  try {
    const result = await runProcess({
      program,
      args,
      timeoutMs: PS_TIMEOUT_MS,
      maxOutputBytes: 16 * 1024 * 1024
    })
    return result.timedOut || result.code !== 0 ? null : result.stdout
  } catch {
    return null
  }
}

function readProcessTable(): Promise<string | null> {
  return run('ps', ['-A', '-o', 'pid=,ppid=,pgid=,tpgid=,etime=,command='])
}

async function readCwd(pid: number): Promise<string | null> {
  if (process.platform === 'linux') {
    return readlink(`/proc/${pid}/cwd`).catch(() => null)
  }
  const output = await run('lsof', ['-a', '-p', String(pid), '-d', 'cwd', '-Fn'])
  return output === null ? null : parseLsofCwd(output)
}

export async function readDevServerInfo(pid: number): Promise<FleetDevServerInfo | null> {
  if (process.platform === 'win32' || !Number.isInteger(pid) || pid <= 1) {
    return null
  }
  const output = await readProcessTable()
  if (output === null) {
    return null
  }
  const rows = parseProcessRows(output)
  const row = rows.find((entry) => entry.pid === pid)
  if (!row) {
    return null
  }
  const ptys = listRegisteredPtys()
  const ptyIdByShellPid = new Map<number, string>()
  for (const pty of ptys) {
    if (pty.pid != null) {
      ptyIdByShellPid.set(pty.pid, pty.ptyId)
    }
  }
  const shell = findOwningShell(rows, pid, ptyIdByShellPid)
  const launch = shell ? rows.find((entry) => entry.pid === shell.launchPid) : undefined
  return {
    startedAt: row.elapsedSeconds === null ? null : Date.now() - row.elapsedSeconds * 1000,
    commandLine: row.command || null,
    ptyId: shell?.ptyId ?? null,
    ptyWorktreeId: ptys.find((pty) => pty.ptyId === shell?.ptyId)?.worktreeId ?? null,
    foreground: isForegroundJob(row),
    launchCommand: launch?.command || null,
    launchCwd: launch ? await readCwd(launch.pid) : null
  }
}

/** A shell at its prompt is the job in front of its own terminal. */
export async function readShellIdle(ptyId: string): Promise<boolean | null> {
  const shellPid = listRegisteredPtys().find((pty) => pty.ptyId === ptyId)?.pid
  if (process.platform === 'win32' || shellPid == null) {
    return null
  }
  const output = await run('ps', [
    '-o',
    'pid=,ppid=,pgid=,tpgid=,etime=,command=',
    '-p',
    String(shellPid)
  ])
  const row = output === null ? undefined : parseProcessRows(output)[0]
  return row ? isForegroundJob(row) : null
}

export function registerDevServerInfoIpc(): void {
  ipcMain.handle(FLEET_DEV_SERVER_CHANNELS.info, (_event, pid: unknown) =>
    typeof pid === 'number' ? readDevServerInfo(pid) : null
  )
  ipcMain.handle(FLEET_DEV_SERVER_CHANNELS.shellIdle, (_event, ptyId: unknown) =>
    typeof ptyId === 'string' ? readShellIdle(ptyId) : null
  )
  ipcMain.handle(FLEET_DEV_SERVER_CHANNELS.hostIsThisMac, (_event, host: unknown) =>
    typeof host === 'string' ? hostIsThisMac(host) : false
  )
  // A page that a local nginx or Caddy serves: the app server behind it, from their configs.
  ipcMain.handle(FLEET_DEV_SERVER_CHANNELS.proxyRoute, (_event, host: unknown, port: unknown) =>
    typeof host === 'string' && typeof port === 'number' ? readProxyRoute(host, port) : null
  )
  ipcMain.handle(FLEET_DEV_SERVER_CHANNELS.guess, (_event, folder: unknown) =>
    typeof folder === 'string' ? readDevServerGuess(folder) : null
  )
  // The dev badge's "Go to route" menu (LOCAL-269).
  ipcMain.handle(FLEET_APP_ROUTES_CHANNEL, (_event, folder: unknown, browserPageId: unknown) =>
    readAppRoutes(
      typeof folder === 'string' ? folder : null,
      typeof browserPageId === 'string' ? browserPageId : null
    )
  )
  // The dev badge's "Saved app states" (LOCAL-270).
  registerAppStateIpc()
  // Per-tab network speed (LOCAL-273).
  registerTabNetworkIpc()
  // The dev badge's phone QR code: this Mac's address on the Wi-Fi (LOCAL-281).
  ipcMain.handle(FLEET_DEV_SERVER_CHANNELS.lanAddress, () =>
    pickLanAddress(
      Object.entries(networkInterfaces()).flatMap(([name, entries]) =>
        (entries ?? []).map((entry) => ({ ...entry, name }))
      )
    )
  )
  // Open the page in another installed browser (LOCAL-283).
  registerOtherBrowsersIpc()
  // Public link through a Cloudflare quick tunnel (LOCAL-282).
  registerPublicLinkIpc()
  // Lighthouse in a separate headless Chrome (LOCAL-280).
  registerLighthouseIpc()
  // A server that failed on a taken port: every window may hold its terminal (LOCAL-260).
  setFleetPortClashSink((event) => {
    for (const window of BrowserWindow.getAllWindows()) {
      if (!window.isDestroyed()) {
        window.webContents.send(FLEET_DEV_SERVER_CHANNELS.portClash, event)
      }
    }
  })
}
