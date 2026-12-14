// Forca fork: the website filter's session tokens (fleet/plans/agent-rules-sandbox.md, phase 2,
// step 5). A launch makes a secret token and saves who it belongs to (chat, folder, agent) in
// ~/.orca/fleet-agent-network/sessions, which sandboxed agents can't read. Whichever Forca
// process serves the filter reads it from there.
import { randomBytes } from 'node:crypto'
import { mkdir, readdir, readFile, rm, stat, utimes, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join } from 'node:path'
import type { AgentNetworkSession } from './agent-network-proxy-core'

export const agentNetworkDir = (): string => join(homedir(), '.orca', 'fleet-agent-network')
const sessionsDir = (): string => join(agentNetworkDir(), 'sessions')

const SESSION_READ_TRIES = 15
const SESSION_READ_WAIT_MS = 200
const SESSION_CACHE_LIMIT = 500
/** A session file unused this long is removed; the filter touches it at most once a day. */
const SESSION_MAX_AGE_MS = 30 * 24 * 60 * 60_000
const TOUCH_MS = 24 * 60 * 60_000

type StoredSession = AgentNetworkSession & { token: string; createdAt: number }

const sessions = new Map<string, { session: AgentNetworkSession; touchedAt: number }>()

function rememberSession(token: string, session: AgentNetworkSession): void {
  if (sessions.size >= SESSION_CACHE_LIMIT) {
    sessions.delete(sessions.keys().next().value ?? '')
  }
  sessions.set(token, { session, touchedAt: Date.now() })
}

function parseSession(text: string, token: string): AgentNetworkSession | null {
  try {
    const value: unknown = JSON.parse(text)
    if (typeof value !== 'object' || value === null) {
      return null
    }
    const fields = new Map<string, unknown>(Object.entries(value))
    const field = (key: string): string | null => {
      const entry = fields.get(key)
      return typeof entry === 'string' && entry ? entry : null
    }
    return field('token') === token
      ? {
          sessionId: field('sessionId'),
          cwd: field('cwd'),
          agent: field('agent')
        }
      : null
  } catch {
    return null
  }
}

const sessionFile = (token: string): string => join(sessionsDir(), `${token}.json`)

/** The session a token names. A launch writes its file a moment after it starts, so a token not
 *  found yet is looked for again for a few seconds. */
export async function agentNetworkSessionFor(token: string): Promise<AgentNetworkSession | null> {
  if (!/^[a-f0-9]{48}$/.test(token)) {
    return null
  }
  const known = sessions.get(token)
  if (known) {
    if (Date.now() - known.touchedAt > TOUCH_MS) {
      known.touchedAt = Date.now()
      const now = new Date()
      void utimes(sessionFile(token), now, now).catch(() => undefined)
    }
    return known.session
  }
  for (let attempt = 0; attempt < SESSION_READ_TRIES; attempt += 1) {
    const text = await readFile(sessionFile(token), 'utf8').catch(() => null)
    const session = text ? parseSession(text, token) : null
    if (session) {
      rememberSession(token, session)
      return session
    }
    await new Promise((resolve) => setTimeout(resolve, SESSION_READ_WAIT_MS))
  }
  return null
}

/** A new secret token for one sandboxed launch; its file is written in the background. */
export function registerAgentNetworkSession(session: AgentNetworkSession): string {
  const token = randomBytes(24).toString('hex')
  rememberSession(token, session)
  const stored: StoredSession = { ...session, token, createdAt: Date.now() }
  void mkdir(sessionsDir(), { recursive: true, mode: 0o700 })
    .then(() =>
      writeFile(sessionFile(token), `${JSON.stringify(stored)}\n`, {
        mode: 0o600,
        flag: 'wx'
      })
    )
    .catch((error: unknown) => console.warn('[agent-network] could not save a session', error))
  return token
}

/** The folder a chat's sandboxed agent last ran in, from its session files. */
export async function agentNetworkSessionCwd(sessionId: string): Promise<string | null> {
  const names = await readdir(sessionsDir()).catch(() => [])
  let best: { cwd: string; at: number } | null = null
  for (const name of names) {
    const token = name.replace(/\.json$/, '')
    const text = await readFile(join(sessionsDir(), name), 'utf8').catch(() => null)
    const session = text ? parseSession(text, token) : null
    if (session?.sessionId === sessionId && session.cwd) {
      const at = (await stat(join(sessionsDir(), name)).catch(() => null))?.mtimeMs ?? 0
      if (!best || at > best.at) {
        best = { cwd: session.cwd, at }
      }
    }
  }
  return best?.cwd ?? null
}

/** Removes session files nobody used for a month. */
export async function cleanOldAgentNetworkSessions(): Promise<void> {
  const names = await readdir(sessionsDir()).catch(() => [])
  const now = Date.now()
  for (const name of names) {
    const path = join(sessionsDir(), name)
    const info = await stat(path).catch(() => null)
    if (info && now - info.mtimeMs > SESSION_MAX_AGE_MS) {
      await rm(path, { force: true })
    }
  }
}
