// Forca fork (fleet/plans/command-box.md): Enter in the command box always does something. Starting
// a chat fast is the box's first job, so Enter on typed text never waits on the list: when no row can
// take it (agents still loading, a launch still pending, nothing selected yet) it starts a new chat
// with the default agent and the text as its first message.
import { useAppStore } from '@/store'
import { startQuickChat } from '../chat-rooms/quick-chat/quick-chat-launch'
import { dismissStartBox, useStartBox } from '../start-box/start-box-store'
import { clearCommandBoxText, sendCommandBoxMessage } from './command-box-composer-store'
import { listField } from './command-box-composer-dom'
import { useCommandBoxModel } from './command-box-model-pick'

/** The mark on an "Ask ‹agent›" row's icon. "Send to ‹chat›" and "Ask in this room" have none:
 *  Enter never picks them by itself. */
const ASK_MARK = '[data-command-box-ask="agent"]'
/** How long Enter waits for the list to pick a row (about half a second) before starting a chat. */
const LIST_FRAMES = 30
/** How soon a second Enter on the same text counts as a repeat, not a new chat. */
const REPEAT_MS = 1500
let lastStart: { text: string; at: number } | null = null

/** A row a click or Enter can run: not greyed out while a launch is still pending. */
function usable(option: Element | null | undefined): option is HTMLElement {
  if (!(option instanceof HTMLElement)) {
    return false
  }
  if (option instanceof HTMLButtonElement && option.disabled) {
    return false
  }
  return option.getAttribute('aria-disabled') !== 'true'
}

function firstAskRow(): HTMLElement | null {
  const option = useStartBox
    .getState()
    .listSlot?.querySelector(ASK_MARK)
    ?.closest<HTMLElement>('[role="option"]')
  return usable(option) ? option : null
}

function selectedRow(): HTMLElement | null {
  const option = useStartBox
    .getState()
    .listSlot?.querySelector<HTMLElement>('[role="option"][aria-selected="true"]')
  return usable(option) ? option : null
}

function launchChat(worktreeId: string, text: string): void {
  const pick = useCommandBoxModel.getState().pick
  startQuickChat({
    worktreeId,
    text,
    background: false,
    // The chip's model for this task, when one was picked.
    ...(pick
      ? {
          agent: pick.agent,
          launchInputs: {
            sessionOptions: { model: pick.model },
            chatSessionOptions: { model: pick.model }
          }
        }
      : {})
  })
}

/**
 * A new chat with the default agent and the box's message as its first prompt. The message goes
 * through the chat input first (pills, pasted files, terminal output), then the box closes.
 */
export function startCommandBoxChat(text: string): boolean {
  const worktreeId = useAppStore.getState().activeWorktreeId
  if (!worktreeId || !text.trim()) {
    return false
  }
  // A second Enter on the same text while the first is still starting makes no second chat.
  const now = Date.now()
  if (lastStart && lastStart.text === text && now - lastStart.at < REPEAT_MS) {
    return true
  }
  lastStart = { text, at: now }
  const done = (): void => {
    clearCommandBoxText()
    dismissStartBox()
  }
  const sent = sendCommandBoxMessage((prompt) => {
    launchChat(worktreeId, prompt)
    done()
    return true
  })
  if (!sent) {
    launchChat(worktreeId, text)
    done()
  }
  return true
}

/**
 * Plain Enter. A message the user did not arrow away from goes to the first "Ask" row (a new chat),
 * or straight to a new chat when that row is missing or busy. Anything else runs the selected row
 * once the list has one; when it has none in time, typed text still starts a chat.
 */
export function commandBoxEnter(state: { text: string; message: boolean; arrowed: boolean }): void {
  const hasText = state.text.trim() !== ''
  if (state.message && !state.arrowed && hasText) {
    const ask = firstAskRow()
    if (ask) {
      ask.click()
    } else if (!startCommandBoxChat(state.text)) {
      listField()?.form?.requestSubmit()
    }
    return
  }
  const wait = (framesLeft: number): void => {
    if (selectedRow()) {
      listField()?.form?.requestSubmit()
      return
    }
    if (framesLeft > 0) {
      requestAnimationFrame(() => wait(framesLeft - 1))
      return
    }
    if (!hasText || !startCommandBoxChat(state.text)) {
      listField()?.form?.requestSubmit()
    }
  }
  wait(LIST_FRAMES)
}

/** ⌘Enter: the first "Ask" row, or a new chat when it is missing or busy. */
export function commandBoxSend(text: string): void {
  const ask = firstAskRow()
  if (ask) {
    ask.click()
  } else if (!startCommandBoxChat(text)) {
    listField()?.form?.requestSubmit()
  }
}

/**
 * Whether one of the chat input's own menus (/ commands, @ mentions) is open and on screen, so it
 * takes Enter and the arrows. A trigger still marked open after its menu went away does not count:
 * it would leave Enter doing nothing.
 */
export function composerMenuOpen(wrapper: HTMLElement | null): boolean {
  const trigger = wrapper?.querySelector('[aria-expanded="true"][aria-controls]')
  const id = trigger?.getAttribute('aria-controls')
  const menu = id ? document.getElementById(id) : null
  return menu !== null && menu.getClientRects().length > 0
}
