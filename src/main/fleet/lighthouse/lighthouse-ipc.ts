import { randomUUID } from 'node:crypto'
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { app, ipcMain } from 'electron'
import { isTrustedBrowserRenderer } from '../../ipc/browser/browser-renderer-trust'
import { isLocalPageUrl } from '../../../shared/fleet/local-pages'
import {
  FLEET_LIGHTHOUSE_CHANNELS,
  addRun,
  historyKey,
  isLighthousePreset,
  parseHistory,
  type LighthouseHistory,
  type LighthouseOutcome,
  type LighthousePreset,
  type LighthouseRun
} from '../../../shared/fleet/lighthouse'
import { cancelLighthouse, isLighthouseRunning, runLighthouse } from './lighthouse-runner'

// Forca fork (LOCAL-280): IPC for the dev badge's Lighthouse dialog, and the run history in
// Forca's user data (the last few runs per local address and preset; no page content).

const FILE_NAME = 'forca-lighthouse.json'

let cached: Promise<LighthouseHistory> | null = null
let writes: Promise<unknown> = Promise.resolve()

function filePath(): string {
  return join(app.getPath('userData'), FILE_NAME)
}

async function load(): Promise<LighthouseHistory> {
  try {
    return parseHistory(JSON.parse(await readFile(filePath(), 'utf8')))
  } catch {
    return {}
  }
}

function readHistory(): Promise<LighthouseHistory> {
  cached ??= load()
  return cached
}

/** Saves `run` and forgets the runs that fall out, with their reports. One save at a time. */
function saveRun(run: LighthouseRun): Promise<void> {
  const next = writes.then(async () => {
    const { history, dropped } = addRun(await readHistory(), run)
    cached = Promise.resolve(history)
    await mkdir(app.getPath('userData'), { recursive: true })
    await writeFile(`${filePath()}.tmp`, JSON.stringify({ pages: history }))
    await rename(`${filePath()}.tmp`, filePath())
    for (const old of dropped) {
      if (old.reportPath) {
        await rm(old.reportPath, { force: true }).catch(() => undefined)
      }
    }
  })
  writes = next.catch(() => undefined)
  return next
}

async function history(url: string, preset: LighthousePreset): Promise<LighthouseRun[]> {
  return (await readHistory())[historyKey(url, preset)] ?? []
}

async function run(url: string, preset: LighthousePreset): Promise<LighthouseOutcome> {
  if (!isLocalPageUrl(url)) {
    return { ok: false, reason: 'not-local' }
  }
  if (isLighthouseRunning()) {
    return { ok: false, reason: 'busy' }
  }
  const result = await runLighthouse(url, preset)
  if (result.kind !== 'done') {
    return result.kind === 'failed'
      ? { ok: false, reason: 'failed', message: result.message }
      : { ok: false, reason: result.kind }
  }
  const previous = (await history(url, preset))[0] ?? null
  const entry: LighthouseRun = {
    ...result.summary,
    id: randomUUID(),
    url,
    preset,
    at: Date.now(),
    reportPath: result.reportPath
  }
  await saveRun(entry).catch(() => undefined)
  return { ok: true, run: entry, previous }
}

export function registerLighthouseIpc(): void {
  ipcMain.handle(FLEET_LIGHTHOUSE_CHANNELS.run, (event, url: unknown, preset: unknown) =>
    isTrustedBrowserRenderer(event.sender) && typeof url === 'string' && isLighthousePreset(preset)
      ? run(url, preset)
      : { ok: false, reason: 'failed' }
  )
  ipcMain.handle(FLEET_LIGHTHOUSE_CHANNELS.cancel, (event) => {
    if (isTrustedBrowserRenderer(event.sender)) {
      cancelLighthouse()
    }
  })
  ipcMain.handle(FLEET_LIGHTHOUSE_CHANNELS.history, (event, url: unknown, preset: unknown) =>
    isTrustedBrowserRenderer(event.sender) && typeof url === 'string' && isLighthousePreset(preset)
      ? history(url, preset)
      : []
  )
  // Never leave a headless Chrome behind when Forca quits.
  app.on('will-quit', cancelLighthouse)
}
