// Forca fork (FOR-422): read a URL into a place in Forca. Reads `forca://…`, the older
// `orca://bot/…` and `forca-task:///…` links, `file://` paths and http(s) pages. Anything else
// (javascript:, data:, unknown places, bad ids) gives null, so a link can only go somewhere known.
import { parseBotAccessRequestDeepLink, parseBotDeepLink } from '../../bot-deep-link'
import { refFromFleetTaskUri } from '../trackers/fleet-task-status-match'
import { parseTaskKey } from '../trackers/task-keys'
import { parseFileUrl } from './forca-url-file'
import {
  FORCA_FOCUS_TABS,
  FORCA_MEMORY_TABS,
  FORCA_SIMPLE_PAGES,
  FORCA_URL_MAX_LENGTH,
  FORCA_URL_PREFIX,
  type ForcaTarget
} from './forca-url-types'

const SETTINGS_PAGE = /^[a-z0-9][a-z0-9-]{0,63}$/
const SETTINGS_SECTION = /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$/
const SESSION_ID = /^[A-Za-z0-9_-]{1,128}$/
const ITEM_ID = /^[A-Za-z0-9_.:-]{1,256}$/
const OPAQUE_ID_MAX = 1024

function hasControlChars(text: string): boolean {
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i)
    if (code < 0x20 || code === 0x7f) {
      return true
    }
  }
  return false
}

/** Workspace ids are `<repoId>::<path>` and terminal ids are UUIDs or similar; printable only. */
function isOpaqueId(id: string): boolean {
  return id.length > 0 && id.length <= OPAQUE_ID_MAX && !hasControlChars(id)
}

function isOneOf<T extends string>(list: readonly T[], value: string): value is T {
  return list.some((item) => item === value)
}

function decode(segment: string): string | null {
  try {
    return decodeURIComponent(segment)
  } catch {
    return null
  }
}

/** Splits `forca://host/a/b?q#h` into its parts; null when a segment is not valid percent-encoding. */
function splitForcaUrl(
  text: string
): { host: string; segments: string[]; hash: string | null } | null {
  const rest = text.slice(FORCA_URL_PREFIX.length)
  const hashAt = rest.indexOf('#')
  const beforeHash = hashAt === -1 ? rest : rest.slice(0, hashAt)
  const rawHash = hashAt === -1 ? null : rest.slice(hashAt + 1)
  const queryAt = beforeHash.indexOf('?')
  const path = queryAt === -1 ? beforeHash : beforeHash.slice(0, queryAt)
  const parts = path.split('/').filter((part, index) => part !== '' || index === 0)
  const decoded: string[] = []
  for (const part of parts) {
    const value = decode(part)
    if (value === null) {
      return null
    }
    decoded.push(value)
  }
  const hash = rawHash === null || rawHash === '' ? null : decode(rawHash)
  if (rawHash && hash === null) {
    return null
  }
  const [host = '', ...segments] = decoded
  return { host: host.toLowerCase(), segments, hash }
}

function parseSettings(segments: string[], hash: string | null): ForcaTarget | null {
  if (segments.length > 1) {
    return null
  }
  const page = segments[0] ?? null
  if (page !== null && !SETTINGS_PAGE.test(page)) {
    return null
  }
  const section = page && hash && SETTINGS_SECTION.test(hash) ? hash : null
  return { kind: 'settings', page, section }
}

function parseMemory(segments: string[]): ForcaTarget | null {
  const [project, tab, ...extra] = segments
  if (extra.length > 0) {
    return null
  }
  if (project === undefined) {
    return { kind: 'memory', project: null, tab: 'memory' }
  }
  if (!isOpaqueId(project)) {
    return null
  }
  if (tab !== undefined && !isOneOf(FORCA_MEMORY_TABS, tab)) {
    return null
  }
  return { kind: 'memory', project, tab: tab ?? 'memory' }
}

function parseOneId<K extends 'workspace' | 'terminal'>(
  kind: K,
  segments: string[]
): ForcaTarget | null {
  const [id, ...extra] = segments
  if (id === undefined || extra.length > 0 || !isOpaqueId(id)) {
    return null
  }
  return kind === 'workspace'
    ? { kind: 'workspace', workspaceId: id }
    : { kind: 'terminal', terminalId: id }
}

function parseChat(segments: string[], hash: string | null): ForcaTarget | null {
  const [sessionId, ...extra] = segments
  if (sessionId === undefined || extra.length > 0 || !SESSION_ID.test(sessionId)) {
    return null
  }
  const item = hash?.startsWith('item-') ? hash.slice('item-'.length) : null
  return { kind: 'chat', sessionId, itemId: item && ITEM_ID.test(item) ? item : null }
}

const CALL_ID = /^[a-f0-9]{12}$/

function parseCall(segments: string[], hash: string | null): ForcaTarget | null {
  const [callId, ...extra] = segments
  if (callId === undefined || extra.length > 0 || !CALL_ID.test(callId)) {
    return null
  }
  const seconds = hash ? /^t-(\d{1,6})$/.exec(hash)?.[1] : undefined
  return { kind: 'call', callId, atMs: seconds === undefined ? null : Number(seconds) * 1000 }
}

function parseBot(text: string): ForcaTarget | null {
  const asOrca = `orca://${text.slice(FORCA_URL_PREFIX.length)}`
  // Why: an access request is a review action, not a place; it keeps its own orca:// link.
  if (parseBotAccessRequestDeepLink(asOrca)) {
    return null
  }
  const link = parseBotDeepLink(asOrca)
  return link ? { kind: 'bot', link } : null
}

function parseForcaScheme(text: string): ForcaTarget | null {
  const parts = splitForcaUrl(text)
  if (!parts) {
    return null
  }
  const { host, segments, hash } = parts
  const none = segments.length === 0
  switch (host) {
    case 'settings':
      return parseSettings(segments, hash)
    case 'tasks': {
      if (none) {
        return { kind: 'tasks' }
      }
      const key = segments.length === 1 ? parseTaskKey(segments[0]) : null
      return key ? { kind: 'task', key: `${key.prefix}-${key.id}` } : null
    }
    case 'memory':
      return parseMemory(segments)
    case 'focus': {
      if (none) {
        return { kind: 'focus', tab: null }
      }
      const tab = segments.length === 1 ? segments[0] : ''
      return isOneOf(FORCA_FOCUS_TABS, tab) ? { kind: 'focus', tab } : null
    }
    case 'chat':
      return parseChat(segments, hash)
    case 'call':
      return parseCall(segments, hash)
    case 'bot':
      return parseBot(text)
    case 'workspace':
    case 'terminal':
      return parseOneId(host, segments)
    case 'thread': {
      const [workspaceId, agent, agentSessionId, ...extra] = segments
      return workspaceId &&
        agent &&
        agentSessionId &&
        extra.length === 0 &&
        [workspaceId, agent, agentSessionId].every(isOpaqueId)
        ? { kind: 'thread', workspaceId, agent, agentSessionId }
        : null
    }
    case 'project':
      return segments.length === 1 && isOpaqueId(segments[0])
        ? { kind: 'project', project: segments[0] }
        : null
    case 'newtab':
      return none ? { kind: 'newtab' } : null
    default:
      return none && isOneOf(FORCA_SIMPLE_PAGES, host) ? { kind: 'page', page: host } : null
  }
}

function parseWebUrl(text: string): ForcaTarget | null {
  try {
    const url = new URL(text)
    return url.protocol === 'http:' || url.protocol === 'https:'
      ? { kind: 'web', url: url.href }
      : null
  } catch {
    return null
  }
}

/** The place a URL names, or null when it names none Forca knows. */
export function parseForcaUrl(input: string): ForcaTarget | null {
  const text = input.trim()
  if (text.length === 0 || text.length > FORCA_URL_MAX_LENGTH || hasControlChars(text)) {
    return null
  }
  const lower = text.slice(0, 16).toLowerCase()
  if (lower.startsWith(FORCA_URL_PREFIX)) {
    return parseForcaScheme(FORCA_URL_PREFIX + text.slice(FORCA_URL_PREFIX.length))
  }
  if (lower.startsWith('orca://bot/') || lower === 'orca://bot') {
    return parseBot(FORCA_URL_PREFIX + text.slice('orca://'.length))
  }
  if (lower.startsWith('forca-task:///')) {
    const ref = refFromFleetTaskUri(text)
    return ref ? { kind: 'task-ref', ref } : null
  }
  if (lower.startsWith('file:')) {
    return parseFileUrl(text)
  }
  return parseWebUrl(text)
}

/** True for `forca://` links, the ones only Forca can open. */
export function isForcaSchemeUrl(text: string): boolean {
  return text.trim().slice(0, FORCA_URL_PREFIX.length).toLowerCase() === FORCA_URL_PREFIX
}
