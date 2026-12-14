// Forca fork: what each "What powers it" row on the first-bot screen shows, and why Create waits.
// Pure, so every case has a test; the rows only read install state and render this.

/** An agent download Forca runs, as a row reads it. */
export type FirstBotInstall = {
  /** Forca can download this agent here. */
  offered: boolean
  installed: boolean
  working: boolean
  failed: boolean
  /** Why the last download failed, as the host said it. */
  error: string | null
  progress: number | null
  sizeLabel: string | null
}

export type FirstBotRowView = {
  visible: boolean
  /** Create may go: the agent is ready, or Forca is downloading it and the bot's page waits for it. */
  creatable: boolean
  note: string
  tone: 'muted' | 'error'
  /** Why Create waits, in one plain line; absent when it doesn't. */
  blockedReason?: string
}

/** The host's error, cut to one short line. */
export function shortInstallError(error: string | null): string | null {
  const line = error
    ?.split('\n')
    .find((part) => part.trim())
    ?.trim()
  if (!line) {
    return null
  }
  return line.length > 90 ? `${line.slice(0, 89)}…` : line
}

function downloadNote(
  install: FirstBotInstall,
  label: string
): Pick<FirstBotRowView, 'note' | 'tone'> {
  if (install.failed) {
    const why = shortInstallError(install.error)
    return {
      note: why
        ? `${label} didn’t download: ${why}. Pick it again to try again.`
        : `${label} didn’t download. Pick it again to try again.`,
      tone: 'error'
    }
  }
  if (install.working) {
    return {
      note:
        install.progress === null
          ? `Forca is getting ${label} ready…`
          : `Downloading ${label}… ${install.progress}%`,
      tone: 'muted'
    }
  }
  return {
    note: install.sizeLabel
      ? `Forca downloads it for you · ${install.sizeLabel}`
      : 'Forca downloads it for you',
    tone: 'muted'
  }
}

/** An agent the user has, or one Forca can download. Hidden when it is neither. */
export function agentRowView(
  ready: boolean,
  install: FirstBotInstall,
  label: string
): FirstBotRowView {
  const creatable = ready || install.installed || install.working
  const view = ready
    ? { note: 'Installed on this computer', tone: 'muted' as const }
    : downloadNote(install, label)
  return {
    visible: ready || install.offered || install.installed,
    creatable,
    ...view,
    ...(creatable
      ? {}
      : {
          blockedReason: install.failed
            ? `${label} didn’t download. Pick it again to try again.`
            : `Pick ${label} to start its download.`
        })
  }
}

/** What the free row's model search found. */
export type FirstBotFreeModel =
  | { state: 'waiting' }
  | { state: 'reading' }
  | { state: 'found'; model: string }
  | { state: 'none' }

/** OpenCode on a free model. Hidden when OpenCode can't be had here or has no free model. */
export function freeRowView(
  openCodeReady: boolean,
  install: FirstBotInstall,
  free: FirstBotFreeModel
): FirstBotRowView & { model?: string } {
  const installed = openCodeReady || install.installed
  const model = free.state === 'found' ? free.model : undefined
  const view = !installed
    ? downloadNote(install, 'OpenCode')
    : model
      ? {
          note: `Runs on ${model.replace(/^opencode\//, '')} through OpenCode`,
          tone: 'muted' as const
        }
      : { note: 'Finding a free model…', tone: 'muted' as const }
  const blockedReason = model
    ? undefined
    : installed
      ? 'Finding a free model…'
      : install.failed
        ? 'OpenCode didn’t download. Pick the free option again to try again.'
        : install.working
          ? 'OpenCode is still downloading.'
          : 'Pick the free option to start its download.'
  return {
    visible: free.state !== 'none' && (installed || install.offered),
    creatable: model !== undefined,
    ...view,
    ...(model ? { model } : {}),
    ...(blockedReason ? { blockedReason } : {})
  }
}
