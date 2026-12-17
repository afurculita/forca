import { randomUUID } from 'node:crypto'
import { mkdir, rm, stat } from 'node:fs/promises'
import { homedir, tmpdir } from 'node:os'
import { join } from 'node:path'
import { utilityProcess, type UtilityProcess } from 'electron'
import { runProcess } from '@orca/process-host'
import {
  currentWorkerEntryLayout,
  resolveWorkerThreadEntryPath
} from '../../worker-threads/worker-thread-entry-path'
import {
  parseWorkerMessage,
  type LighthouseJob,
  type LighthousePreset,
  type LighthouseSummary
} from '../../../shared/fleet/lighthouse'

// Forca fork (LOCAL-280): starts the Lighthouse utility process for one run at a time and makes
// sure its headless Chrome ends with it: on success, on error, on Stop, on timeout and on quit.

const RUN_TIMEOUT_MS = 180_000
export const LIGHTHOUSE_TEMP_DIR = join(tmpdir(), 'forca-lighthouse')

export type RunnerResult =
  | { kind: 'done'; summary: LighthouseSummary; reportPath: string }
  | { kind: 'no-chrome' }
  | { kind: 'cancelled' }
  | { kind: 'failed'; message: string }

type ActiveRun = {
  child: UtilityProcess
  chromePid: number | null
  finish: (result: RunnerResult) => void
}

let active: ActiveRun | null = null

const MAC_CHROMES = [
  'Google Chrome.app/Contents/MacOS/Google Chrome',
  'Google Chrome Canary.app/Contents/MacOS/Google Chrome Canary',
  'Chromium.app/Contents/MacOS/Chromium'
]

async function isFile(file: string): Promise<boolean> {
  try {
    return (await stat(file)).isFile()
  } catch {
    return false
  }
}

/** Chrome on this Mac, or null to let chrome-launcher look (Linux, Windows, odd installs). */
async function findChromePath(): Promise<string | null> {
  const fromEnv = process.env.CHROME_PATH
  if (fromEnv && (await isFile(fromEnv))) {
    return fromEnv
  }
  if (process.platform !== 'darwin') {
    return null
  }
  for (const folder of ['/Applications', join(homedir(), 'Applications')]) {
    for (const app of MAC_CHROMES) {
      if (await isFile(join(folder, app))) {
        return join(folder, app)
      }
    }
  }
  return null
}

/** Kills Chrome and every helper it started. It runs as the leader of its own process group. */
function killChrome(pid: number | null): void {
  if (!pid) {
    return
  }
  try {
    process.kill(process.platform === 'win32' ? pid : -pid, 'SIGKILL')
  } catch {
    // Already gone.
  }
}

/**
 * Kills any Chrome still using this run's profile folder. Catches a Chrome whose pid never reached
 * main (the worker was stopped, or chrome-launcher failed after starting it).
 */
async function sweepChromes(userDataDir: string): Promise<void> {
  if (process.platform === 'win32') {
    return
  }
  await runProcess({
    program: 'pkill',
    args: ['-KILL', '-f', userDataDir],
    timeoutMs: 5_000
  }).catch(() => undefined)
}

export function isLighthouseRunning(): boolean {
  return active !== null
}

/** Stops the run in progress; its caller gets `cancelled`. */
export function cancelLighthouse(): void {
  active?.finish({ kind: 'cancelled' })
}

export async function runLighthouse(url: string, preset: LighthousePreset): Promise<RunnerResult> {
  const id = randomUUID()
  await mkdir(LIGHTHOUSE_TEMP_DIR, { recursive: true })
  const userDataDir = join(LIGHTHOUSE_TEMP_DIR, `chrome-${id}`)
  // chrome-launcher does not create a given profile folder, and fails after starting Chrome.
  await mkdir(userDataDir, { recursive: true })
  const job: LighthouseJob = {
    url,
    preset,
    chromePath: await findChromePath(),
    userDataDir,
    reportPath: join(LIGHTHOUSE_TEMP_DIR, `report-${id}.html`)
  }
  const child = utilityProcess.fork(
    resolveWorkerThreadEntryPath(currentWorkerEntryLayout(__dirname), 'fleet-lighthouse-entry.js'),
    [],
    { serviceName: 'Forca Lighthouse', stdio: 'ignore' }
  )
  const result = await new Promise<RunnerResult>((resolve) => {
    const run: ActiveRun = {
      child,
      chromePid: null,
      finish: (outcome) => {
        if (active !== run) {
          return
        }
        active = null
        clearTimeout(timer)
        killChrome(run.chromePid)
        child.kill()
        resolve(outcome)
      }
    }
    active = run
    const timer = setTimeout(
      () => run.finish({ kind: 'failed', message: 'Lighthouse took too long.' }),
      RUN_TIMEOUT_MS
    )
    child.on('message', (raw: unknown) => {
      const message = parseWorkerMessage(raw)
      if (message?.type === 'chrome') {
        run.chromePid = message.pid
      } else if (message?.type === 'done') {
        run.finish({ kind: 'done', summary: message.summary, reportPath: job.reportPath })
      } else if (message?.type === 'no-chrome') {
        run.finish({ kind: 'no-chrome' })
      } else if (message?.type === 'failed') {
        run.finish({ kind: 'failed', message: message.message })
      }
    })
    // A crash is always followed by exit, which reports it; unheard, it would throw in main.
    child.on('error', () => undefined)
    child.on('exit', () =>
      run.finish({ kind: 'failed', message: 'Lighthouse stopped unexpectedly.' })
    )
    child.once('spawn', () => child.postMessage(job))
  })
  await sweepChromes(userDataDir)
  await rm(userDataDir, { recursive: true, force: true }).catch(() => undefined)
  if (result.kind !== 'done') {
    await rm(job.reportPath, { force: true }).catch(() => undefined)
  }
  return result
}
