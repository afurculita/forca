import { writeFile } from 'node:fs/promises'
import {
  LIGHTHOUSE_CATEGORIES,
  parseLighthouseJob,
  summaryFromLhr,
  type LighthouseJob,
  type LighthouseWorkerMessage
} from '../../../shared/fleet/lighthouse'

// Forca fork (LOCAL-280): runs in its own Electron utility process, so Lighthouse's work never
// blocks Forca's main process. It starts a headless Chrome with a throwaway profile, runs
// Lighthouse against the page, writes the HTML report and closes Chrome. Main also kills Chrome's
// process group if this process is stopped first, so no Chrome is left behind.

type ParentPort = {
  on(event: 'message', listener: (event: { data: unknown }) => void): unknown
  postMessage(message: unknown): void
}

// Electron types it as always set, but only a utility process has one.
const parentPort: ParentPort | undefined = process.parentPort

function post(message: LighthouseWorkerMessage): void {
  parentPort?.postMessage(message)
}

async function findChrome(job: LighthouseJob): Promise<string | null> {
  if (job.chromePath) {
    return job.chromePath
  }
  const { getChromePath } = await import('chrome-launcher')
  try {
    return getChromePath()
  } catch {
    return null
  }
}

async function run(job: LighthouseJob): Promise<void> {
  const chromePath = await findChrome(job)
  if (!chromePath) {
    post({ type: 'no-chrome' })
    return
  }
  const { launch } = await import('chrome-launcher')
  const chrome = await launch({
    chromePath,
    userDataDir: job.userDataDir,
    // chrome-launcher's default flags already turn off background networking and updates.
    chromeFlags: ['--headless=new', '--disable-gpu', '--no-first-run', '--disable-sync'],
    logLevel: 'silent',
    // Main owns stopping: it kills Chrome's process group when this process ends.
    handleSIGINT: false
  })
  post({ type: 'chrome', pid: chrome.pid })
  try {
    const { default: lighthouse, desktopConfig } = await import('lighthouse')
    const result = await lighthouse(
      job.url,
      {
        port: chrome.port,
        output: 'html',
        logLevel: 'silent',
        onlyCategories: [...LIGHTHOUSE_CATEGORIES]
      },
      job.preset === 'desktop' ? desktopConfig : undefined
    )
    if (!result) {
      post({ type: 'failed', message: 'Lighthouse returned no result.' })
      return
    }
    const report = Array.isArray(result.report) ? result.report.join('') : result.report
    await writeFile(job.reportPath, report, 'utf8')
    const runtimeError = result.lhr.runtimeError?.message
    if (runtimeError) {
      post({ type: 'failed', message: runtimeError })
      return
    }
    post({ type: 'done', summary: summaryFromLhr(result.lhr) })
  } finally {
    chrome.kill()
  }
}

parentPort?.on('message', (event) => {
  const job = parseLighthouseJob(event.data)
  if (!job) {
    post({ type: 'failed', message: 'Bad Lighthouse job.' })
    return
  }
  // Main ends this process once it has the answer; exiting here could drop the message.
  run(job).catch((error: unknown) =>
    post({ type: 'failed', message: error instanceof Error ? error.message : String(error) })
  )
})
