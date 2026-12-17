import * as z from 'zod'
import { lazyZodSchema } from '../schema/lazy-zod-schema'
import { OptionalBoolean, OptionalString, requiredString } from './rpc-param-primitives'

/** Where the caller works: its chat (honored only from this machine), terminal workspace or folder. */
const MemoryWhere = lazyZodSchema(() =>
  z.object({
    callerSessionId: OptionalString,
    workspaceId: OptionalString,
    cwd: OptionalString,
    scope: z.enum(['you', 'project', 'all']).optional(),
    /** One scope by its key (`you`, `project:<slug>`), as Settings names them. */
    scopeKey: OptionalString,
    /** Came through `orca memory mcp` (another app): names the source only, never trust. */
    via: z.enum(['mcp']).optional()
  })
)

// Forca fork: topic shows one topic in full ("career"), whether sessions load it or not.
export const MemoryShow = lazyZodSchema(() => MemoryWhere.extend({ topic: OptionalString }))

export const MemoryAdd = lazyZodSchema(() =>
  // Forca fork: topic names the You topic the fact joins ("career"); a new name adds a topic.
  MemoryWhere.extend({
    fact: requiredString('Missing fact'),
    kind: OptionalString,
    topic: OptionalString
  })
)

export const MemoryForget = lazyZodSchema(() =>
  MemoryWhere.extend({ words: requiredString('Missing the words of the line to forget') })
)

export const MemoryReplace = lazyZodSchema(() =>
  MemoryWhere.extend({
    words: requiredString('Missing the words of the line to replace'),
    with: requiredString('Missing --with'),
    kind: OptionalString,
    topic: OptionalString
  })
)

export const MemorySearch = lazyZodSchema(() =>
  MemoryWhere.extend({ query: requiredString('Missing search words') })
)

export const MemoryInboxResolve = lazyZodSchema(() =>
  z.object({
    action: z.enum(['keep', 'drop']),
    numbers: z.array(z.number().int().positive()).max(500).optional(),
    all: OptionalBoolean
  })
)

export const MemoryImport = lazyZodSchema(() =>
  z.object({
    source: z.enum(['claude', 'codex', 'gemini', 'remember', 'bots', 'all']),
    /** A Claude config folder to read instead of the default and Orca's own Claude accounts. */
    from: OptionalString
  })
)

export const MemoryHistory = lazyZodSchema(() =>
  z.object({ limit: z.number().int().positive().max(1000).optional() })
)

export const MemoryUndo = lazyZodSchema(() =>
  z.object({ id: requiredString('Missing the history row id') })
)

export const MemorySync = lazyZodSchema(() =>
  z.object({
    /** A private git remote to sync with; only the person may set it. */
    remote: OptionalString,
    /** Stop syncing (the folder and its history stay). */
    off: OptionalBoolean,
    /** Name this machine as the one that runs the nightly review. */
    reflectHere: OptionalBoolean
  })
)

/** Forca fork: the You topics; set renames one or changes when sessions read it (person only). */
export const MemoryTopics = lazyZodSchema(() =>
  z.object({
    action: z.enum(['list', 'set']).optional(),
    id: OptionalString,
    name: z.string().trim().min(1).max(60).optional(),
    about: z.string().trim().max(200).optional(),
    loads: z.enum(['always', 'asked']).optional()
  })
)

/** Forca fork: the Memory page's data, with the project of `workspaceId` even before it has facts. */
export const MemoryOverview = lazyZodSchema(() => z.object({ workspaceId: OptionalString }))

/** Forca fork: the general knowledge base's notes (only the person writes or deletes them). */
export const MemoryKnowledge = lazyZodSchema(() =>
  z.object({
    action: z.enum(['list', 'read', 'search', 'write', 'delete']),
    name: OptionalString,
    query: z.string().max(500).optional(),
    title: z.string().trim().min(1).max(120).optional(),
    text: z.string().max(200_000).optional()
  })
)

/** Forca fork: a project's knowledge base in its repo: list it, read a file, or move its folder. */
export const MemoryProjectKnowledge = lazyZodSchema(() =>
  z.object({
    scopeKey: z.string().trim().min(1).max(200),
    action: z.enum(['list', 'read', 'folder', 'decide']),
    path: z.string().max(500).optional(),
    folder: z.string().trim().min(1).max(200).optional(),
    title: z.string().trim().min(1).max(200).optional(),
    text: z.string().max(200_000).optional(),
    date: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .optional()
  })
)

/** Forca fork: whether health, money and family facts are kept, on this machine only. */
export const MemoryPrivate = lazyZodSchema(() => z.object({ keep: OptionalBoolean }))

/** Forca fork: the outside memory layers this machine connects (Settings → Memory, `orca memory layers`). */
export const MemoryLayers = lazyZodSchema(() =>
  z.object({
    action: z
      .enum(['list', 'connect', 'update', 'remove', 'check', 'learn', 'mirror', 'setup-gbrain'])
      .optional(),
    /** The connection, for every action but list and connect. */
    id: OptionalString,
    /** The MCP server to connect, by its id in Settings → MCP Servers. */
    serverId: OptionalString,
    preset: z
      .enum(['mem0', 'supermemory', 'graphiti', 'gbrain', 'cognee', 'basic-memory', 'custom'])
      .optional(),
    tag: z.string().trim().max(200).nullable().optional(),
    searchTool: OptionalString,
    queryArg: OptionalString,
    recall: OptionalBoolean,
    mirror: OptionalBoolean,
    learn: OptionalBoolean,
    scopes: z.enum(['you', 'all']).optional()
  })
)

/** Forca fork: import from files: list the instruction files found here, queue some of them, a
 *  Markdown file the person picked, Claude's memory export (base64 .zip, .json or .md), or an
 *  answer pasted from another AI. */
export const MemoryImportFiles = lazyZodSchema(() =>
  z.object({
    action: z.enum(['find', 'files', 'file', 'claude', 'paste']),
    /** For `paste`: the AI the answer came from. */
    from: z.enum(['chatgpt', 'gemini', 'other']).optional(),
    paths: z.array(z.string().min(1).max(1000)).max(100).optional(),
    name: z.string().trim().min(1).max(300).optional(),
    text: z
      .string()
      .max(512 * 1024)
      .optional(),
    data: z
      .string()
      .max(16 * 1024 * 1024)
      .optional(),
    scopeKey: z.string().trim().min(1).max(200).optional()
  })
)
