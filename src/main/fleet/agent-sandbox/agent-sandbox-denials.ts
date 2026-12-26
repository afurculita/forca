// Forca fork: show macOS sandbox denials in the chat whose agent hit them
// (fleet/plans/agent-rules-sandbox.md, phase 2). One `log stream` for the app, running only while
// the sandbox is on; each profile tags its denials with its chat's id.
import { homedir } from 'node:os'
import { spawnProcess } from '@orca/process-host'
import {
  AGENT_SANDBOX_DENIAL_ID_PREFIX,
  AGENT_SANDBOX_DENIAL_PRESENTATION,
  parseSeatbeltDenial,
  SEATBELT_DENIAL_PREDICATE,
  seatbeltDenialText
} from '../../../shared/fleet/agent-sandbox/seatbelt-denials'
import { writeInChat } from '../../bots/chats/bot-chat-status-line'
import { loadAgentSandboxSettings, onAgentSandboxSettingsChange } from './agent-sandbox-store'
import { installAgentNetworkBlocks } from './agent-network-blocks'

/** A `log stream` that ends on its own is restarted after this, doubling each quick failure. */
const RESTART_MS = 5_000
const RESTART_MAX_MS = 5 * 60_000
// A tool often retries the same path; one line per path and chat per minute is enough.
const REPEAT_MS = 60_000
// A runaway loop shouldn't fill the chat: at most this many lines per chat per minute.
const MAX_PER_MINUTE = 5

let stream: ReturnType<typeof spawnProcess> | null = null
let wantStream = false
let restartTimer: ReturnType<typeof setTimeout> | null = null
let restartMs = RESTART_MS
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
  const startedAt = Date.now()
  const child = spawnProcess({
    program: '/usr/bin/log',
    args: ['stream', '--style', 'ndjson', '--predicate', SEATBELT_DENIAL_PREDICATE],
    stdio: ['ignore', 'pipe', 'ignore']
  })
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
  child.stdout?.on('error', () => undefined)
  child.on('error', (error) => console.warn('[agent-sandbox] log stream failed', error))
  child.on('close', () => {
    if (stream !== child) {
      return
    }
    stream = null
    // Ended on its own while the sandbox is on: start it again, waiting longer each quick failure.
    restartMs = Date.now() - startedAt > RESTART_MAX_MS ? RESTART_MS : restartMs
    scheduleRestart()
  })
}

function scheduleRestart(): void {
  if (!wantStream || restartTimer) {
    return
  }
  restartTimer = setTimeout(() => {
    restartTimer = null
    follow(wantStream)
  }, restartMs)
  restartTimer.unref()
  restartMs = Math.min(restartMs * 2, RESTART_MAX_MS)
}

function stop(): void {
  const child = stream
  stream = null
  child?.kill()
}

function follow(enabled: boolean): void {
  wantStream = enabled
  if (!enabled) {
    if (restartTimer) {
      clearTimeout(restartTimer)
      restartTimer = null
    }
    restartMs = RESTART_MS
    stop()
  } else if (!stream) {
    start()
  }
}

/** Follows the switch: the watch runs only while the sandbox is on. macOS only. */
export function installAgentSandboxDenials(): void {
  if (process.platform !== 'darwin') {
    return
  }
  installAgentNetworkBlocks()
  onAgentSandboxSettingsChange(({ enabled }) => follow(enabled))
  void loadAgentSandboxSettings()
    .then(({ enabled }) => follow(enabled))
    .catch(() => undefined)
  process.once('exit', stop)
}
