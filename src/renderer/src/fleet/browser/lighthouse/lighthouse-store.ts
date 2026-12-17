import { create } from 'zustand'
import { useAppStore } from '@/store'
import { browserFilePathToUrl } from '../../../../../shared/browser/navigation/browser-file-path-url'
import type {
  LighthouseOutcome,
  LighthousePreset,
  LighthouseRun
} from '../../../../../shared/fleet/lighthouse'

// Forca fork (LOCAL-280): which page's Lighthouse dialog is open, the run in progress and the
// last result shown. A run keeps going when the dialog closes; reopening shows its result.

export type LighthouseView =
  | { kind: 'empty' }
  | { kind: 'result'; run: LighthouseRun; previous: LighthouseRun | null }
  | { kind: 'error'; reason: Exclude<LighthouseOutcome, { ok: true }>['reason']; message?: string }

type LighthouseState = {
  prompt: { browserPageId: string; worktreeId: string; url: string } | null
  preset: LighthousePreset
  /** The address being measured now; null when nothing runs. */
  runningUrl: string | null
  view: LighthouseView
}

export const useLighthouse = create<LighthouseState>(() => ({
  prompt: null,
  preset: 'mobile',
  runningUrl: null,
  view: { kind: 'empty' }
}))

function api() {
  return window.api.fleet?.devServer.lighthouse
}

/** Shows the last two saved runs for `url`, unless a run for it is in progress. */
async function showLastRun(url: string, preset: LighthousePreset): Promise<void> {
  const runs =
    (await api()
      ?.history(url, preset)
      .catch(() => [])) ?? []
  const state = useLighthouse.getState()
  if (state.prompt?.url !== url || state.preset !== preset || state.runningUrl) {
    return
  }
  const [run, previous] = runs
  useLighthouse.setState({
    view: run ? { kind: 'result', run, previous: previous ?? null } : { kind: 'empty' }
  })
}

export function openLighthouse(browserPageId: string, worktreeId: string, url: string): void {
  const { runningUrl, preset } = useLighthouse.getState()
  useLighthouse.setState({ prompt: { browserPageId, worktreeId, url } })
  if (runningUrl !== url) {
    useLighthouse.setState({ view: { kind: 'empty' } })
    void showLastRun(url, preset)
  }
}

export function closeLighthouse(): void {
  useLighthouse.setState({ prompt: null })
}

export function setLighthousePreset(preset: LighthousePreset): void {
  const { prompt, runningUrl } = useLighthouse.getState()
  if (runningUrl) {
    return
  }
  useLighthouse.setState({ preset, view: { kind: 'empty' } })
  if (prompt) {
    void showLastRun(prompt.url, preset)
  }
}

export async function startLighthouse(): Promise<void> {
  const { prompt, preset, runningUrl } = useLighthouse.getState()
  const lighthouse = api()
  if (!prompt || runningUrl || !lighthouse) {
    return
  }
  useLighthouse.setState({ runningUrl: prompt.url })
  const outcome = await lighthouse
    .run(prompt.url, preset)
    .catch((): LighthouseOutcome => ({ ok: false, reason: 'failed' }))
  const view: LighthouseView = outcome.ok
    ? { kind: 'result', run: outcome.run, previous: outcome.previous }
    : { kind: 'error', reason: outcome.reason, message: outcome.message }
  // The dialog may show another page by now: then this result waits in that page's history.
  const stillShown = useLighthouse.getState().prompt?.url === prompt.url
  useLighthouse.setState(stillShown ? { runningUrl: null, view } : { runningUrl: null })
}

export function stopLighthouse(): void {
  void api()?.cancel()
}

/** Opens a run's full HTML report in a new tab of the page's workspace. */
export function openLighthouseReport(run: LighthouseRun): void {
  const prompt = useLighthouse.getState().prompt
  const url = run.reportPath ? browserFilePathToUrl(run.reportPath) : null
  if (!prompt || !url) {
    return
  }
  useAppStore.getState().createBrowserTab(prompt.worktreeId, url, {
    browserRuntimeEnvironmentId: null
  })
  closeLighthouse()
}
