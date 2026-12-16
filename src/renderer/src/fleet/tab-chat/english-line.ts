// Forca fork: plain English at a shell prompt (fleet/plans/tab-chat.md, step 4). Enter on a line
// that reads as English asks Haiku for one command and types it in for the user to check; it never
// runs on its own. A risky command needs Enter twice. Esc clears. Option+Enter sends the line as
// typed. Everything here is owned by the xterm instance, so nothing needs disposing by hand.
import type { Terminal } from '@xterm/xterm'
import type { ManagedPane } from '@/lib/pane-manager/pane-manager-types'
import { useAppStore } from '@/store/index'
import { callRuntimeRpc } from '@/runtime/rpc/calls/runtime-rpc-call'
import { runtimeRpcTargetForAuthorityKey } from '@/runtime/rpc/targets/runtime-client-target'
import { getExecutionHostIdForWorktree } from '@/lib/workspace/ownership/worktree-runtime-owner'
import { readTerminalContextText } from '@/lib/agent-session/context/terminal-context-text'
import type { EnglishLineAnswer } from '../../../../shared/fleet/tab-chat/english-line-prompt'
import { trackShellPrompt, type PromptTracker } from './english-line-buffer'
import { createEnglishLineCard, type EnglishLineView } from './english-line-card'
import { guessEnglishLine, isRiskyCommand } from './english-line-model'

const ASK_TIMEOUT_MS = 60_000
const RECENT_LINES = 60
const BADGE_DELAY_MS = 80
// Ctrl+E then Ctrl+U: go to the end of the line and delete all of it (emacs keys, the default).
const CLEAR_LINE = '\x05\x15'
const MODIFIER_KEYS = new Set(['Shift', 'Control', 'Alt', 'Meta', 'CapsLock'])

export type EnglishLineOptions = {
  pane: ManagedPane
  tabId: string
  worktreeId: string
  getCwd: () => string
}

function platformName(): string {
  const agent = navigator.userAgent
  return agent.includes('Mac') ? 'macOS' : agent.includes('Windows') ? 'Windows' : 'Linux'
}

function recentLines(terminal: Terminal): string {
  return readTerminalContextText(terminal).split('\n').slice(-RECENT_LINES).join('\n')
}

async function askForCommand(
  options: EnglishLineOptions,
  request: string,
  commandOnly: boolean
): Promise<EnglishLineAnswer> {
  const state = useAppStore.getState()
  const target = runtimeRpcTargetForAuthorityKey(
    getExecutionHostIdForWorktree(state, options.worktreeId)
  ) ?? { kind: 'local' as const }
  return callRuntimeRpc<EnglishLineAnswer>(
    target,
    'fleetTabChat.command',
    {
      laneId: `${options.tabId}:${options.pane.leafId}`,
      request,
      cwd: options.getCwd(),
      platform: platformName(),
      recent: recentLines(options.pane.terminal),
      ...(commandOnly ? { commandOnly: true } : {})
    },
    { timeoutMs: ASK_TIMEOUT_MS }
  )
}

export function installEnglishLine(options: EnglishLineOptions): void {
  const { terminal, container } = options.pane
  const tracker: PromptTracker = trackShellPrompt(terminal)
  const card = createEnglishLineCard(terminal)
  let view: EnglishLineView = { kind: 'idle' }
  let lastRequest = ''
  let asked = 0
  let badgeTimer: ReturnType<typeof setTimeout> | null = null

  const render = (next: EnglishLineView): void => {
    view = next
    card.show(view, () => void ask(lastRequest, true))
    if (view.kind !== 'idle') {
      card.showBadge(false)
    }
  }

  const ask = async (request: string, commandOnly: boolean): Promise<void> => {
    lastRequest = request
    const ticket = ++asked
    terminal.input(CLEAR_LINE, true)
    render({ kind: 'thinking' })
    let answer: EnglishLineAnswer
    try {
      answer = await askForCommand(options, request, commandOnly)
    } catch (error) {
      if (ticket === asked && container.isConnected) {
        terminal.paste(request)
        render({ kind: 'failed', message: error instanceof Error ? error.message : String(error) })
      }
      return
    }
    if (ticket !== asked || !container.isConnected || view.kind !== 'thinking') {
      return
    }
    if (answer.kind === 'command') {
      terminal.paste(answer.command)
      const risky = isRiskyCommand(answer.command)
      render({ kind: 'command', explain: answer.explain, risky, armed: false })
    } else {
      render({ kind: 'task', summary: answer.summary })
    }
    terminal.focus()
  }

  const dismiss = (): void => {
    asked++
    render({ kind: 'idle' })
  }

  const updateBadge = (): void => {
    badgeTimer = null
    const text = view.kind === 'idle' && tracker.atPrompt() ? tracker.typedText() : null
    card.showBadge(text !== null && guessEnglishLine(text).english)
  }

  terminal.onRender(() => {
    if (badgeTimer === null && container.isConnected) {
      badgeTimer = setTimeout(updateBadge, BADGE_DELAY_MS)
    }
  })

  const stop = (event: KeyboardEvent): void => {
    event.preventDefault()
    event.stopPropagation()
  }

  const onEnter = (event: KeyboardEvent): void => {
    if (event.altKey) {
      // Option+Enter: run the line exactly as typed, English or not.
      if (tracker.atPrompt()) {
        stop(event)
        dismiss()
        terminal.input('\r', true)
      }
      return
    }
    if (view.kind === 'thinking') {
      stop(event)
      return
    }
    const text = tracker.typedText()
    if (text === null) {
      dismiss()
      return
    }
    if (view.kind === 'command') {
      // The user may have edited the command: judge what is on the line now.
      if (isRiskyCommand(text) && !view.armed) {
        stop(event)
        render({ ...view, risky: true, armed: true })
        return
      }
      dismiss()
      return
    }
    const guess = guessEnglishLine(text)
    if (!guess.english) {
      dismiss()
      return
    }
    stop(event)
    void ask(guess.text, false)
  }

  container.addEventListener(
    'keydown',
    (event) => {
      if (event.isComposing || event.key === 'Process' || MODIFIER_KEYS.has(event.key)) {
        return
      }
      if (event.key === 'Enter' && !event.shiftKey && !event.ctrlKey && !event.metaKey) {
        onEnter(event)
        return
      }
      if (event.key === 'Escape' && view.kind !== 'idle') {
        stop(event)
        if (view.kind !== 'task' && view.kind !== 'failed') {
          terminal.input(CLEAR_LINE, true)
        }
        dismiss()
        return
      }
      if (event.ctrlKey && event.key === 'c') {
        dismiss()
      }
      tracker.noteKey()
    },
    true
  )
}
