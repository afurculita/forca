// Forca fork: commands a chat agent wants to run in a terminal handed to it, waiting for the
// person's answer (fleet/plans/tab-chat.md, step 5). Main holds each send until it gets one.
import { create } from 'zustand'
import type {
  TerminalSendApprovalRequest,
  TerminalSendDecision
} from '../../../../shared/fleet/tab-chat/terminal-send-approval'

type ApprovalState = {
  pending: TerminalSendApprovalRequest[]
  add: (request: TerminalSendApprovalRequest) => void
  drop: (requestId: string) => void
}

export const useTerminalSendApprovals = create<ApprovalState>()((set) => ({
  pending: [],
  add: (request) =>
    set((state) =>
      state.pending.some((item) => item.requestId === request.requestId)
        ? state
        : { pending: [...state.pending, request] }
    ),
  drop: (requestId) =>
    set((state) => ({ pending: state.pending.filter((item) => item.requestId !== requestId) }))
}))

let watching = false

/** Listens for main's questions once per window. */
export function watchTerminalSendApprovals(): void {
  const api = window.api.fleet?.tabChat
  if (watching || !api) {
    return
  }
  watching = true
  const { add, drop } = useTerminalSendApprovals.getState()
  api.onSendAsk(add)
  api.onSendSettled(drop)
}

export function answerTerminalSend(requestId: string, decision: TerminalSendDecision): void {
  useTerminalSendApprovals.getState().drop(requestId)
  window.api.fleet?.tabChat.answerSend({ requestId, decision })
}
