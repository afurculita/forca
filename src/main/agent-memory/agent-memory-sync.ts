// Git sync of the shared memory folder between this computer and the person's other machines,
// through a private remote they choose. Each machine keeps its own copy; a sync commits local
// changes, fetches, merges fact by fact (see agent-memory-sync-merge) so it never stops on a
// conflict, and pushes. `sync.json` (this machine only) keeps the remote and the last outcome.
import { mkdir } from 'node:fs/promises'
import { hostname } from 'node:os'
import { join } from 'node:path'
import {
  mergeAppendOnly,
  mergeHistoryRows,
  mergeHistoryText,
  mergeInboxText,
  mergeMemoryText,
  mergeOtherText
} from '../../shared/agent-memory/agent-memory-sync-merge'
import { mergeTopicsText } from '../../shared/agent-memory/agent-memory-sync-topics'
import type { AgentMemoryFiles } from './agent-memory-files'

export type AgentMemoryGit = (args: string[], cwd: string) => Promise<string>

export type AgentMemorySyncState = {
  remote: string | null
  lastSyncAt: string | null
  lastError: string | null
}

const BRANCH = 'main'
const IDENTITY = ['-c', 'user.name=Orca memory', '-c', 'user.email=memory@orca.invalid']
const NO_SIGN = ['-c', 'commit.gpgsign=false']
// This machine's own files: its review bookkeeping and its sync settings.
const IGNORED = [
  'reflect.json',
  'sync.json',
  'layers.json',
  'layers.json.*.tmp',
  'topics.json.good',
  '.*.tmp',
  '.DS_Store'
]
export const REFLECT_HOST_FILE = 'reflect-host'

const scopeKeyOfPath = (path: string): string | null => {
  if (path === 'you/MEMORY.md') {
    return 'you'
  }
  const slug = /^projects\/([^/]+)\/MEMORY\.md$/.exec(path)?.[1]
  return slug ? `project:${slug}` : null
}

export function createAgentMemorySync(deps: {
  root: () => string
  files: AgentMemoryFiles
  git: AgentMemoryGit
  now?: () => Date
}) {
  const now = deps.now ?? (() => new Date())
  const git = (...args: string[]): Promise<string> => deps.git(args, deps.root())
  const tryGit = (...args: string[]): Promise<string | null> => git(...args).catch(() => null)
  const statePath = (): string => join(deps.root(), 'sync.json')

  const readState = async (): Promise<AgentMemorySyncState> => {
    const empty = { remote: null, lastSyncAt: null, lastError: null }
    try {
      const parsed: unknown = JSON.parse((await deps.files.read(statePath())) ?? '{}')
      if (typeof parsed !== 'object' || parsed === null) {
        return empty
      }
      const field = (key: string): string | null => {
        const value: unknown = Reflect.get(parsed, key)
        return typeof value === 'string' ? value : null
      }
      return {
        remote: field('remote'),
        lastSyncAt: field('lastSyncAt'),
        lastError: field('lastError')
      }
    } catch {
      return empty
    }
  }
  const writeState = (state: AgentMemorySyncState): Promise<void> =>
    deps.files.update(statePath(), '{}', () => ({
      text: `${JSON.stringify(state, null, 2)}\n`,
      result: undefined
    }))

  /** A repo with one commit at least, so every later merge has a HEAD. */
  const ensureRepo = async (): Promise<void> => {
    await mkdir(deps.root(), { recursive: true })
    if ((await tryGit('rev-parse', '--git-dir')) === null) {
      await git('init', '-q', '-b', BRANCH)
    }
    await deps.files.update(join(deps.root(), '.gitignore'), '', (text) => {
      const lines = new Set(text.split('\n').filter(Boolean))
      const missing = IGNORED.filter((line) => !lines.has(line))
      return {
        text: missing.length > 0 ? `${[...lines, ...missing].join('\n')}\n` : text,
        result: undefined
      }
    })
    if ((await tryGit('rev-parse', '--verify', '-q', 'HEAD')) === null) {
      await git('add', '-A')
      await git(
        ...IDENTITY,
        ...NO_SIGN,
        'commit',
        '-q',
        '--allow-empty',
        '-m',
        'Start shared memory'
      )
    }
  }

  /** Commits whatever changed here; true when there was something. */
  const commitLocal = async (): Promise<boolean> => {
    await git('add', '-A')
    if ((await git('status', '--porcelain')).trim() === '') {
      return false
    }
    await git(...IDENTITY, ...NO_SIGN, 'commit', '-q', '-m', `Memory changes on ${hostname()}`)
    return true
  }

  const show = (rev: string | null, path: string): Promise<string | null> =>
    rev ? tryGit('show', `${rev}:${path}`) : Promise.resolve(null)

  const changedPaths = async (from: string | null, to: string): Promise<string[]> => {
    const listed = from
      ? await git('diff', '--name-only', from, to)
      : await git('ls-tree', '-r', '--name-only', to)
    return listed.split('\n').filter(Boolean)
  }

  /** Both sides changed since `base`: a merge commit whose files are merged fact by fact. */
  const mergeDiverged = async (base: string | null, theirs: string): Promise<void> => {
    const paths = new Set([
      ...(await changedPaths(base, 'HEAD')),
      ...(await changedPaths(base, theirs))
    ])
    await git(
      'merge',
      '-q',
      '-s',
      'ours',
      '--no-commit',
      '--no-ff',
      ...(base ? [] : ['--allow-unrelated-histories']),
      theirs
    )
    const baseAt = base ? Date.parse((await git('show', '-s', '--format=%cI', base)).trim()) : null
    const history = mergeHistoryRows(
      await show('HEAD', 'history.jsonl'),
      await show(theirs, 'history.jsonl')
    )
    const removedLog = mergeAppendOnly(
      await show('HEAD', 'removed.log'),
      await show(theirs, 'removed.log')
    )
    for (const path of paths) {
      const theirText = await show(theirs, path)
      if (theirText === null) {
        continue
      }
      const full = join(deps.root(), path)
      if ((await deps.files.read(full)) === null) {
        // New on their side only: theirs as it is.
        await deps.files.update(full, '', () => ({ text: theirText, result: undefined }))
        continue
      }
      const baseText = await show(base, path)
      const scopeKey = scopeKeyOfPath(path)
      await deps.files.update(full, '', (ours) => {
        const text =
          path === 'history.jsonl'
            ? mergeHistoryText(ours, theirText)
            : path === 'removed.log'
              ? mergeAppendOnly(ours, removedLog)
              : path === 'inbox.md'
                ? mergeInboxText({ base: baseText, ours, theirs: theirText, removedLog })
                : scopeKey
                  ? mergeMemoryText({
                      base: baseText,
                      ours,
                      theirs: theirText,
                      history,
                      scopeKey,
                      baseAt
                    })
                  : path.endsWith('archive.md')
                    ? mergeAppendOnly(ours, theirText)
                    : path === 'you/topics.json'
                      ? mergeTopicsText(baseText, ours, theirText)
                      : mergeOtherText(baseText, ours, theirText)
        return { text, result: undefined }
      })
    }
    await git('add', '-A')
    await git(
      ...IDENTITY,
      ...NO_SIGN,
      'commit',
      '-q',
      '-m',
      `Merge memory from another machine into ${hostname()}`
    )
  }

  /** One sync: commit, fetch, merge, push. True when the other side brought something. */
  const syncOnce = async (remote: string): Promise<boolean> => {
    await commitLocal()
    const known = (await tryGit('remote', 'get-url', 'origin')) !== null
    await git('remote', known ? 'set-url' : 'add', 'origin', remote)
    await git('fetch', '-q', 'origin')
    const theirs = (await tryGit('rev-parse', '--verify', '-q', `origin/${BRANCH}`))?.trim() ?? null
    if (!theirs) {
      await git('push', '-q', '-u', 'origin', BRANCH)
      return false
    }
    const ours = (await git('rev-parse', 'HEAD')).trim()
    const base = (await tryGit('merge-base', 'HEAD', theirs))?.trim() || null
    if (base === theirs) {
      if (ours !== theirs) {
        await git('push', '-q', 'origin', BRANCH)
      }
      return false
    }
    await (base === ours ? git('merge', '-q', '--ff-only', theirs) : mergeDiverged(base, theirs))
    await git('push', '-q', 'origin', BRANCH)
    return true
  }

  let running: Promise<{ brought: boolean }> | null = null

  return {
    readState,

    /** Sets (or clears) the remote; this machine runs the nightly review unless one is named. */
    configure: async (remote: string | null): Promise<void> => {
      await ensureRepo()
      const state = await readState()
      await writeState({ ...state, remote, lastError: null })
      if (remote === null) {
        await tryGit('remote', 'remove', 'origin')
      }
    },

    /** Names this machine as the one that runs the nightly review. */
    reflectHere: (): Promise<void> =>
      deps.files.update(join(deps.root(), REFLECT_HOST_FILE), '', () => ({
        text: `${hostname()}\n`,
        result: undefined
      })),

    /** Commits here and, with a remote, syncs. One at a time; never throws. */
    sync: (): Promise<{ brought: boolean }> => {
      running ??= (async () => {
        const state = await readState()
        try {
          await ensureRepo()
          if (!state.remote) {
            await commitLocal()
            return { brought: false }
          }
          let brought: boolean
          try {
            brought = await syncOnce(state.remote)
          } catch {
            // Another machine pushed between our fetch and push: fetch and merge once more. A merge
            // that stopped halfway is undone first; its files are still committed on both sides.
            if ((await tryGit('rev-parse', '--verify', '-q', 'MERGE_HEAD')) !== null) {
              await git('merge', '--abort')
            }
            brought = await syncOnce(state.remote)
          }
          await writeState({ ...state, lastSyncAt: now().toISOString(), lastError: null })
          return { brought }
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error)
          await writeState({ ...state, lastError: message.split('\n')[0].slice(0, 300) })
          return { brought: false }
        }
      })().finally(() => {
        running = null
      })
      return running
    }
  }
}

export type AgentMemorySync = ReturnType<typeof createAgentMemorySync>

/** Whether this machine runs the nightly review: yes, unless the synced file names another. */
export async function reflectsOnThisMachine(
  files: AgentMemoryFiles,
  root: string
): Promise<boolean> {
  const named = (await files.read(join(root, REFLECT_HOST_FILE)))?.trim()
  return !named || named === hostname()
}
