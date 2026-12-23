// Forca fork (FOR-422): write the URL for a place in Forca. parseForcaUrl reads it back to the
// same place.
import { formatBotDeepLink } from '../../bot-deep-link'
import { fleetTaskUri } from '../trackers/tracker-types'
import { formatFileUrl } from './forca-url-file'
import { FORCA_URL_PREFIX, type ForcaTarget } from './forca-url-types'

const enc = encodeURIComponent

export function formatForcaUrl(target: ForcaTarget): string {
  switch (target.kind) {
    case 'settings':
      return `${FORCA_URL_PREFIX}settings${target.page ? `/${enc(target.page)}` : ''}${
        target.page && target.section ? `#${enc(target.section)}` : ''
      }`
    case 'tasks':
      return `${FORCA_URL_PREFIX}tasks`
    case 'task':
      return `${FORCA_URL_PREFIX}tasks/${enc(target.key)}`
    case 'task-ref':
      // Why: a stored ref has no key until the tracker is asked; its own link still opens it.
      return fleetTaskUri(target.ref)
    case 'memory':
      return target.project
        ? `${FORCA_URL_PREFIX}memory/${enc(target.project)}${
            target.tab === 'memory' ? '' : `/${target.tab}`
          }`
        : `${FORCA_URL_PREFIX}memory`
    case 'focus':
      return `${FORCA_URL_PREFIX}focus${target.tab ? `/${target.tab}` : ''}`
    case 'page':
      return `${FORCA_URL_PREFIX}${target.page}`
    case 'chat':
      return `${FORCA_URL_PREFIX}chat/${enc(target.sessionId)}${
        target.itemId ? `#item-${enc(target.itemId)}` : ''
      }`
    case 'call':
      return `${FORCA_URL_PREFIX}call/${target.callId}${
        target.atMs === null ? '' : `#t-${Math.floor(target.atMs / 1000)}`
      }`
    case 'bot':
      return `${FORCA_URL_PREFIX}${formatBotDeepLink(target.link).slice('orca://'.length)}`
    case 'thread':
      return `${FORCA_URL_PREFIX}thread/${enc(target.workspaceId)}/${enc(target.agent)}/${enc(target.agentSessionId)}`
    case 'project':
      return `${FORCA_URL_PREFIX}project/${enc(target.project)}`
    case 'workspace':
      return `${FORCA_URL_PREFIX}workspace/${enc(target.workspaceId)}`
    case 'terminal':
      return `${FORCA_URL_PREFIX}terminal/${enc(target.terminalId)}`
    case 'newtab':
      return `${FORCA_URL_PREFIX}newtab`
    case 'file':
      return formatFileUrl(target)
    case 'web':
      return target.url
  }
}
