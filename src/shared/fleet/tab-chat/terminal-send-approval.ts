// Forca fork: "Hand to agent" (fleet/plans/tab-chat.md, step 5). Once a terminal task is handed to
// a chat agent, each command the agent sends to that terminal with `orca terminal send` waits in
// main until the person answers in the app: Run, Skip, or Allow the rest of this task.
// The server bundle must stay ASCII.

export const TERMINAL_SEND_APPROVAL_CHANNELS = {
  ask: 'fleet:tabChat:sendAsk',
  answer: 'fleet:tabChat:sendAnswer',
  settled: 'fleet:tabChat:sendSettled'
} as const

/** How long the CLI waits for `terminal.send`: above main's 5-minute wait for an answer. */
export const TERMINAL_SEND_CLIENT_TIMEOUT_MS = 6 * 60_000

export type TerminalSendDecision = 'run' | 'skip' | 'allow-rest'

export type TerminalSendApprovalRequest = {
  requestId: string
  worktreeId: string
  tabId: string
  text: string
  enter: boolean
}

export type TerminalSendApprovalAnswer = { requestId: string; decision: TerminalSendDecision }

export type FleetTabChatApi = {
  onSendAsk(listener: (request: TerminalSendApprovalRequest) => void): () => void
  /** The request is over without an answer from this window (timed out, or another window answered). */
  onSendSettled(listener: (requestId: string) => void): () => void
  answerSend(answer: TerminalSendApprovalAnswer): void
}

export function isTerminalSendDecision(value: unknown): value is TerminalSendDecision {
  return value === 'run' || value === 'skip' || value === 'allow-rest'
}

/** The first message a chat agent gets when a terminal task is handed to it. */
export function handToAgentPrompt(task: {
  request: string
  handle: string
  cwd: string
  recent: string
}): string {
  return [
    `Do this in my terminal: ${task.request.trim()}`,
    '',
    `The terminal is ${task.handle}${task.cwd ? `, in ${task.cwd}` : ''}.`,
    `Run each command there with \`orca terminal send --terminal ${task.handle} --text '<command>' --enter\`, then read what it printed with \`orca terminal read --terminal ${task.handle}\`.`,
    'I approve each command before it runs, so a send can wait several minutes: give that shell call a timeout of 400000 ms.',
    'If a send says I skipped the command, do not send it again; tell me what you wanted to do and why.',
    'Keep me posted here in short plain sentences, and say when the task is done.',
    '',
    'What the terminal showed last:',
    '<<<',
    task.recent.trim() || '(empty)',
    '>>>'
  ].join('\n')
}
