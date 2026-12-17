import { create } from 'zustand'
import { toast } from 'sonner'
import { translate } from '@/i18n/i18n'
import { writePtyOrHoldDuringRelease } from '@/runtime/window-ownership/pty-ownership-release-hold'
import { useAppStore } from '@/store/index'
import { curlCommand, hasSecretHeaders } from '../../../../../shared/fleet/curl-command'
import type { TabRequestDetail } from '../../../../../shared/fleet/tab-requests'
import { pageWorktreeId } from './fake-responses-store'

// Forca fork (LOCAL-275): a recorded request as curl: copied, or typed into a new terminal in the
// tab's workspace (run only when the person says so).

export type CurlChoice = { includeSecrets: boolean }

async function readDetail(
  browserPageId: string,
  requestId: string
): Promise<TabRequestDetail | null> {
  const detail = await window.api.fleet?.devServer.tabNetwork.requests
    .detail(browserPageId, requestId)
    .catch(() => null)
  if (!detail) {
    toast.error(translate('fleet.tabRequests.gone', 'This request is no longer kept.'))
    return null
  }
  if (detail.bodyTruncated) {
    toast.warning(
      translate(
        'fleet.tabRequests.bodyCut',
        'The request body was long, so the command has only its start.'
      )
    )
  }
  return detail
}

export async function copyAsCurl(
  browserPageId: string,
  requestId: string,
  choice: CurlChoice
): Promise<void> {
  const detail = await readDetail(browserPageId, requestId)
  if (!detail) {
    return
  }
  await window.api.ui.writeClipboardText(
    curlCommand(detail, { includeSecrets: choice.includeSecrets, multiline: true })
  )
  toast.success(
    !choice.includeSecrets && hasSecretHeaders(detail.headers)
      ? translate(
          'fleet.tabRequests.copiedNoSecrets',
          'Copied as curl, without cookies or sign-in headers.'
        )
      : translate('fleet.tabRequests.copied', 'Copied as curl.')
  )
}

type ReplayPrompt = { browserPageId: string; command: string }

const useReplayPrompt = create<{ prompt: ReplayPrompt | null }>(() => ({ prompt: null }))

export function useReplayPromptFor(browserPageId: string): ReplayPrompt | null {
  return useReplayPrompt((state) =>
    state.prompt?.browserPageId === browserPageId ? state.prompt : null
  )
}

export function closeReplay(): void {
  useReplayPrompt.setState({ prompt: null })
}

/** Asks how to replay: type the command, or run it. */
export async function askReplay(
  browserPageId: string,
  requestId: string,
  choice: CurlChoice
): Promise<boolean> {
  const detail = await readDetail(browserPageId, requestId)
  if (!detail) {
    return false
  }
  // One line: a line break typed into a shell would send it.
  const command = curlCommand(detail, { includeSecrets: choice.includeSecrets, multiline: false })
  useReplayPrompt.setState({ prompt: { browserPageId, command } })
  return true
}

const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms))

/**
 * The new terminal's pty once its shell sits at the prompt, checked with a backing-off wait
 * (the shell may still be starting); null when it never got a pty.
 */
async function waitForShell(tabId: string): Promise<string | null> {
  const shellIdle = window.api.fleet?.devServer.shellIdle
  let ptyId: string | null = null
  // About 15 s in all.
  for (let wait = 150; wait <= 9_600; wait *= 2) {
    await sleep(wait)
    ptyId = useAppStore.getState().ptyIdsByTabId[tabId]?.[0] ?? null
    if (ptyId && (await shellIdle?.(ptyId).catch(() => null)) === true) {
      return ptyId
    }
  }
  return ptyId
}

/**
 * Opens a terminal in the page's workspace with `command`: run at once, or typed at the prompt
 * for the person to read, change and send with Enter.
 */
export async function replayInTerminal(
  browserPageId: string,
  command: string,
  run: boolean
): Promise<void> {
  const worktreeId = pageWorktreeId(browserPageId)
  if (!worktreeId) {
    toast.error(
      translate('fleet.tabRequests.noWorkspace', 'This tab has no workspace to open a terminal in.')
    )
    return
  }
  const state = useAppStore.getState()
  if (run) {
    state.createTab(worktreeId, undefined, undefined, { pendingStartup: { command } })
    return
  }
  const tab = state.createTab(worktreeId)
  const ptyId = await waitForShell(tab.id)
  if (!ptyId) {
    toast.error(translate('fleet.tabRequests.noTerminal', 'The terminal did not start.'))
    return
  }
  writePtyOrHoldDuringRelease(ptyId, command, 'driving')
}
