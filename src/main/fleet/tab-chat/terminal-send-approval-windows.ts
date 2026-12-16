import { BrowserWindow, ipcMain } from 'electron'
import {
  TERMINAL_SEND_APPROVAL_CHANNELS,
  isTerminalSendDecision,
  type TerminalSendDecision
} from '../../../shared/fleet/tab-chat/terminal-send-approval'
import { setTerminalSendAsker } from './terminal-send-gate'

const channels = TERMINAL_SEND_APPROVAL_CHANNELS

function broadcast(channel: string, payload: unknown): void {
  for (const window of BrowserWindow.getAllWindows()) {
    if (!window.isDestroyed() && !window.webContents.isDestroyed()) {
      window.webContents.send(channel, payload)
    }
  }
}

/** Asks every app window; the first answer from one of them wins and the others drop the bar. */
export function installTerminalSendApprovalWindows(): void {
  const waiting = new Map<string, (decision: TerminalSendDecision) => void>()
  ipcMain.on(channels.answer, (event, answer: unknown) => {
    if (!BrowserWindow.fromWebContents(event.sender) || !answer || typeof answer !== 'object') {
      return
    }
    const { requestId, decision } = answer as Record<string, unknown>
    const resolve = typeof requestId === 'string' ? waiting.get(requestId) : undefined
    if (resolve && isTerminalSendDecision(decision)) {
      resolve(decision)
    }
  })
  setTerminalSendAsker(
    (request, signal) =>
      new Promise<TerminalSendDecision>((resolve) => {
        const finish = (decision: TerminalSendDecision): void => {
          waiting.delete(request.requestId)
          signal.removeEventListener('abort', onAbort)
          broadcast(channels.settled, request.requestId)
          resolve(decision)
        }
        const onAbort = (): void => finish('skip')
        waiting.set(request.requestId, finish)
        signal.addEventListener('abort', onAbort)
        broadcast(channels.ask, request)
      })
  )
}
