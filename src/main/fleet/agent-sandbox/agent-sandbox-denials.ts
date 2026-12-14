// Forca fork: show macOS sandbox denials in the chat whose agent hit them
// (fleet/plans/agent-rules-sandbox.md, phase 2). One `log stream` for the app, running only while
// the sandbox is on; each profile tags its denials with its chat's id.
import { spawn, type ChildProcess } from 'node:child_process'
import { homedir } from 'node:os'
import {
  AGENT_SANDBOX_DENIAL_ID_PREFIX,
  AGENT_SANDBOX_DENIAL_PRESENTATION,
  parseSeatbeltDenial,
  SEATBELT_DENIAL_PREDICATE,
  seatbeltDenialText
} from '../../../shared/fleet/agent-sandbox/seatbelt-denials'
import { writeInChat } from '../../bots/bot-chat-status-line'
import { loadAgentSandboxSettings } from './agent-sandbox-store'
import { installAgentNetworkBlocks } from './agent-network-blocks'

const CHECK_MS = 5_000
// A tool often retries the same path; one line per path and chat per minute is enough.
const REPEAT_MS = 60_000
// A runaway loop shouldn't fill the chat: at most this many lines per chat per minute.
const MAX_PER_MINUTE = 5

let stream: ChildProcess | null = null
const shown = new Map<string, number>()
const perChat = new Map<string, number[]>()

function shouldShow(sessionId: string, key: string, now: number): boolean {
  if ((shown.get(key) ?? 0) > now - REPEAT_MS) {
    return false
  }
  const recent = (perChat.get(sessionId) ?? []).filter((at) => at > now - 60_000)
  if (recent.length >= MAX_PER_MINUTE) {
    return false
  }
  shown.set(key, now)
  perChat.set(sessionId, [...recent, now])
  if (shown.size > 2_000) {
    shown.clear()
  }
  return true
}

function onLine(line: string, home: string): void {
  const denial = parseSeatbeltDenial(line)
  if (!denial) {
    return
  }
  const now = Date.now()
  if (!shouldShow(denial.sessionId, `${denial.sessionId}|${denial.action}|${denial.path}`, now)) {
    return
  }
  writeInChat(
    denial.sessionId,
    {
      kind: 'status',
      text: seatbeltDenialText(denial, home),
      presentation: AGENT_SANDBOX_DENIAL_PRESENTATION
    },
    // The row's id carries its chat, so its "Run outside the sandbox once" knows which agent.
    `${AGENT_SANDBOX_DENIAL_ID_PREFIX}:${denial.sessionId}`
  )
}

function start(): void {
  const home = homedir()
  const child = spawn(
    '/usr/bin/log',
    ['stream', '--style', 'ndjson', '--predicate', SEATBELT_DENIAL_PREDICATE],
    { stdio: ['ignore', 'pipe', 'ignore'] }
  )
  stream = child
  let buffer = ''
  child.stdout?.setEncoding('utf8')
  child.stdout?.on('data', (chunk: string) => {
    buffer += chunk
    const lines = buffer.split('\n')
    buffer = lines.pop() ?? ''
    for (const line of lines) {
      onLine(line, home)
    }
  })
  child.on('error', (error) => console.warn('[agent-sandbox] log stream failed', error))
  child.on('exit', () => {
    if (stream === child) {
      stream = null
    }
  })
}

function stop(): void {
  stream?.kill()
  stream = null
}

/** Follows the switch: the watch runs only while the sandbox is on. macOS only. */
export function installAgentSandboxDenials(): void {
  if (process.platform !== 'darwin') {
    return
  }
  installAgentNetworkBlocks()
  const check = (): void => {
    void loadAgentSandboxSettings()
      .then(({ enabled }) => {
        if (!enabled) {
          stop()
        } else if (!stream) {
          start()
        }
      })
      .catch(() => undefined)
  }
  check()
  setInterval(check, CHECK_MS).unref()
  process.once('exit', stop)
}
