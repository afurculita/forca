// Forca fork (FOR-422): every place in Forca has a URL (fleet/plans/forca-urls.md). This file names
// the places; forca-url-parse.ts reads a URL into one, forca-url-format.ts writes one back.
import type { BotDeepLink } from '../../bot-deep-link'
import type { FleetTaskRef } from '../trackers/tracker-types'

export const FORCA_URL_PREFIX = 'forca://'

/** Longest text read as a URL; anything longer is not a link to a place. */
export const FORCA_URL_MAX_LENGTH = 4096

/** Full pages with no place inside them that a URL names. */
export const FORCA_SIMPLE_PAGES = [
  'links',
  'skills',
  'automations',
  'activity',
  'plugins',
  'artifacts',
  'mobile',
  // Forca fork: the Calls page (fleet/plans/calls.md).
  'calls'
] as const
export type ForcaSimplePage = (typeof FORCA_SIMPLE_PAGES)[number]

export const FORCA_FOCUS_TABS = ['now', 'rules', 'time'] as const
export type ForcaFocusTab = (typeof FORCA_FOCUS_TABS)[number]

export const FORCA_MEMORY_TABS = ['memory', 'knowledge'] as const
export type ForcaMemoryTab = (typeof FORCA_MEMORY_TABS)[number]

/** A place in Forca. A URL only goes to one: it never runs, sends or changes anything. */
export type ForcaTarget =
  /** `forca://settings/<page>#<section>`; page ids are the Settings sidebar's. */
  | { kind: 'settings'; page: string | null; section: string | null }
  /** `forca://tasks` */
  | { kind: 'tasks' }
  /** `forca://tasks/FOR-12` */
  | { kind: 'task'; key: string }
  /** The stored `forca-task:///adapter/source/id` link; the router finds its task. */
  | { kind: 'task-ref'; ref: FleetTaskRef }
  /** `forca://memory/<project>/<tab>` */
  | { kind: 'memory'; project: string | null; tab: ForcaMemoryTab }
  /** `forca://focus/<tab>` */
  | { kind: 'focus'; tab: ForcaFocusTab | null }
  /** `forca://links`, `forca://skills`, … */
  | { kind: 'page'; page: ForcaSimplePage }
  /** `forca://chat/<orca session id>#item-<id>` */
  | { kind: 'chat'; sessionId: string; itemId: string | null }
  /** `forca://call/<call id>#t-<seconds>`: a call on the Calls page, at a moment (fleet/plans/calls.md). */
  | { kind: 'call'; callId: string; atMs: number | null }
  /** `forca://bot/<id>?…`, the same query as the old `orca://bot/…` links. */
  | { kind: 'bot'; link: BotDeepLink }
  /** `forca://project/<slug>`: the project's space and its workspace used last (FOR-522). */
  | { kind: 'project'; project: string }
  /** `forca://thread/<workspace id>/<agent>/<agent session id>`: a terminal agent's thread (FOR-523). */
  | { kind: 'thread'; workspaceId: string; agent: string; agentSessionId: string }
  /** `forca://workspace/<workspace id>` */
  | { kind: 'workspace'; workspaceId: string }
  /** `forca://terminal/<id>`; works while the terminal is open. */
  | { kind: 'terminal'; terminalId: string }
  /** `forca://newtab` */
  | { kind: 'newtab' }
  /** `file:///abs/path#L42C5`; Forca finds the workspace from the path. */
  | { kind: 'file'; path: string; line: number | null; column: number | null }
  /** An http or https page. */
  | { kind: 'web'; url: string }

export type ForcaTargetKind = ForcaTarget['kind']
