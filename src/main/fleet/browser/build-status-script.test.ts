import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  BUILD_REPORT_MARK,
  parseBuildReport,
  type FleetBuildReport
} from '../../../shared/fleet/build-status'
import { buildWatchScript } from './build-status-script'

type Listener = (event: { data?: string }) => void

class FakeSocket {
  static opened: FakeSocket[] = []
  listeners = new Map<string, Listener[]>()
  constructor(
    readonly url: string,
    readonly protocol?: string
  ) {
    FakeSocket.opened.push(this)
  }
  addEventListener(type: string, listener: Listener): void {
    this.listeners.set(type, [...(this.listeners.get(type) ?? []), listener])
  }
  emit(type: string, data?: unknown): void {
    for (const listener of this.listeners.get(type) ?? []) {
      listener({ data: JSON.stringify(data) })
    }
  }
}

/** Vite's own client module, with its placeholders filled the way Vite's server fills them. */
function viteClientSource(): string {
  const vitePackage = createRequire(import.meta.url).resolve('vite/package.json')
  return readFileSync(join(dirname(vitePackage), 'dist/client/client.mjs'), 'utf8')
    .replace('__HMR_PROTOCOL__', 'null')
    .replace('__HMR_HOSTNAME__', 'null')
    .replace('__HMR_PORT__', 'null')
    .replace('__HMR_BASE__', '"/app/"')
    .replace('__WS_TOKEN__', '"tok-123"')
}

/** Runs the script against a fake page whose script tags are `scripts`; returns what it logs. */
async function runOnPage(
  scripts: string[],
  hint: 'webpack' | null,
  pageUrl = 'http://localhost:5173/app/'
): Promise<FleetBuildReport[]> {
  FakeSocket.opened = []
  const reports: FleetBuildReport[] = []
  const location = new URL(pageUrl)
  const document = {
    querySelector: (selector: string) => {
      const part = /\*="([^"]+)"/.exec(selector)?.[1] ?? '\u0000'
      const src = scripts.find((candidate) => candidate.includes(part))
      return selector.startsWith('script') && src ? { src } : null
    }
  }
  const fetchSource = async (): Promise<{ ok: boolean; text: () => Promise<string> }> => ({
    ok: true,
    text: async () => viteClientSource()
  })
  const console = {
    debug: (mark: string, json: string) => {
      const report = parseBuildReport(`${mark} ${json}`)
      if (report) {
        reports.push(report)
      }
    }
  }
  const run = new Function(
    'window',
    'document',
    'location',
    'fetch',
    'WebSocket',
    'console',
    buildWatchScript(hint)
  )
  run({}, document, location, fetchSource, FakeSocket, console)
  await new Promise((resolve) => setTimeout(resolve, 0))
  return reports
}

describe('buildWatchScript', () => {
  it('logs with the mark main reads', () => {
    expect(buildWatchScript(null)).toContain(JSON.stringify(BUILD_REPORT_MARK))
  })

  it('vite: opens the socket Vite would, with its token, and reports errors', async () => {
    const reports = await runOnPage(['http://localhost:5173/app/@vite/client'], null)
    const socket = FakeSocket.opened[0]
    expect(socket?.url).toBe('ws://localhost:5173/app/?token=tok-123')
    expect(socket?.protocol).toBe('vite-hmr')
    socket?.emit('message', { type: 'connected' })
    socket?.emit('message', { type: 'error', err: { message: 'Unexpected token' } })
    socket?.emit('message', { type: 'ping' })
    expect(reports).toEqual([
      { tool: 'vite', event: 'connected', error: null },
      { tool: 'vite', event: 'error', error: 'Unexpected token' }
    ])
  })

  it('next: listens on /_next/webpack-hmr under the base path', async () => {
    const reports = await runOnPage(
      ['http://localhost:3000/docs/_next/static/chunks/main.js'],
      null,
      'http://localhost:3000/docs/'
    )
    const socket = FakeSocket.opened[0]
    expect(socket?.url).toBe('ws://localhost:3000/docs/_next/webpack-hmr')
    socket?.emit('message', { action: 'built', errors: [{ message: 'Module not found' }] })
    expect(reports).toEqual([{ tool: 'next', event: 'built', error: 'Module not found' }])
  })

  it('webpack: opens /ws only with the hint, and never probes a plain page', async () => {
    await runOnPage([], null)
    expect(FakeSocket.opened).toHaveLength(0)
    const reports = await runOnPage([], 'webpack')
    const socket = FakeSocket.opened[0]
    expect(socket?.url).toBe('ws://localhost:5173/ws')
    socket?.emit('message', { type: 'errors', data: ['ERROR in ./src/a.js'] })
    socket?.emit('close')
    expect(reports).toEqual([
      { tool: 'webpack', event: 'errors', error: 'ERROR in ./src/a.js' },
      { tool: 'webpack', event: 'closed', error: null }
    ])
  })
})
