// Forca fork: reads a project's knowledge base in its repo (see the shared module). Orca never
// writes there. The folder each project uses is kept in its memory folder (`knowledge-folder`, one
// line), so every machine and worktree of the repo reads the same one. The one exception: when the
// person clicks Save as decision file, a new file goes into decisions/. It is never committed and
// never replaces a file already there. The project's own MEMORY.md also sits in this folder; it is
// written through the memory service (agent-memory-repo-memory), never listed here as a note.
import { mkdir, readdir, stat, writeFile } from 'node:fs/promises'
import { join, relative, resolve, sep } from 'node:path'
import { searchAgentMemoryText } from '../../shared/agent-memory/agent-memory-facts'
import { freeKnowledgeNoteName } from '../../shared/agent-memory/agent-memory-knowledge'
import {
  decisionFileName,
  DEFAULT_PROJECT_KNOWLEDGE_FOLDER,
  isSafeKnowledgeFolder,
  normalKnowledgeFolder,
  PROJECT_KNOWLEDGE_INDEX_CAP,
  type ProjectKnowledgeFile,
  type ProjectKnowledgeIndex,
  projectKnowledgeFile,
  sortProjectKnowledge
} from '../../shared/agent-memory/agent-memory-project-knowledge'
import type { AgentMemoryFiles } from './agent-memory-files'
import { moveRepoMemoryFile, PROJECT_MEMORY_FILE, repoMemoryFile } from './agent-memory-repo-memory'
import type { AgentMemoryScope } from './agent-memory-scopes'
import type { AgentMemorySearchHit } from './agent-memory-search'

// A knowledge base is a few hundred notes at most; past that, the rest are not read.
const FILE_CAP = 300
const SKIPPED = /(^|[\\/])(node_modules|\.git|\.[^\\/]+)([\\/]|$)/

const settingPath = (scope: AgentMemoryScope): string => join(scope.folder, 'knowledge-folder')

export function createAgentMemoryProjectKnowledge(deps: { files: AgentMemoryFiles }) {
  const { files } = deps

  const folderOf = async (scope: AgentMemoryScope): Promise<string> => {
    const saved = ((await files.read(settingPath(scope))) ?? '')
      .split(/\r?\n/)
      .map((line) => line.trim())
      .find(Boolean)
    return saved && isSafeKnowledgeFolder(saved)
      ? normalKnowledgeFolder(saved)
      : DEFAULT_PROJECT_KNOWLEDGE_FOLDER
  }

  /** The repo and the folder's full path; null for a scope with no repo on this machine. */
  const where = async (scope: AgentMemoryScope) => {
    if (scope.kind !== 'project' || !scope.repoPath) {
      return null
    }
    const folder = await folderOf(scope)
    return { repo: scope.repoPath, folder, full: resolve(scope.repoPath, folder) }
  }

  const markdown = async (full: string): Promise<string[]> => {
    try {
      const names = await readdir(full, { recursive: true })
      return (
        names
          // Forca fork: the project's memory file sits here too; it loads whole, not as a note.
          .filter(
            (name) =>
              name.toLowerCase().endsWith('.md') &&
              !SKIPPED.test(name) &&
              name !== PROJECT_MEMORY_FILE
          )
          .sort()
          .slice(0, FILE_CAP)
      )
    } catch {
      return []
    }
  }

  const list = async (scope: AgentMemoryScope): Promise<ProjectKnowledgeFile[]> => {
    const place = await where(scope)
    if (!place) {
      return []
    }
    const found = await Promise.all(
      (await markdown(place.full)).map(async (name) => {
        const path = join(place.full, name)
        const [text, info] = await Promise.all([files.read(path), stat(path).catch(() => null)])
        const fromRepo = relative(place.repo, path).split(sep).join('/')
        return projectKnowledgeFile(fromRepo, text ?? '', info?.mtime.toISOString() ?? '')
      })
    )
    return sortProjectKnowledge(found)
  }

  return {
    folderOf,
    list,

    /** Where the project's knowledge base is, from the repo's top. Only the person changes it. */
    setFolder: async (scope: AgentMemoryScope, folder: string): Promise<string> => {
      if (!isSafeKnowledgeFolder(folder)) {
        throw new Error('Name a folder inside the repo, like docs/knowledge.')
      }
      const clean = normalKnowledgeFolder(folder)
      const before = repoMemoryFile(scope)
      await files.update(settingPath(scope), '', () => ({ text: `${clean}\n`, result: undefined }))
      // The project's memory moves with its knowledge base.
      const after = repoMemoryFile(scope)
      if (before && after) {
        await moveRepoMemoryFile(before, after)
      }
      return clean
    },

    /**
     * Writes a new decision file the person approved, in <folder>/decisions/, named by its day and
     * title (a free name when one is taken). Never overwrites, never commits; the repo path comes back.
     */
    saveDecision: async (
      scope: AgentMemoryScope,
      input: { title: string; text: string; date: string }
    ): Promise<string> => {
      const place = await where(scope)
      if (!place) {
        throw new Error('This repo is not on this machine.')
      }
      const name = decisionFileName(input.date, input.title)
      if (!name) {
        throw new Error('Give the decision a title and a date.')
      }
      const folder = join(place.full, 'decisions')
      await mkdir(folder, { recursive: true })
      const taken = new Set(await readdir(folder).catch(() => []))
      const path = join(folder, freeKnowledgeNoteName(name, taken))
      const text = input.text.endsWith('\n') ? input.text : `${input.text}\n`
      // `wx`: if a file appeared under this name meanwhile, fail rather than replace it.
      await writeFile(path, text, { encoding: 'utf8', flag: 'wx' })
      return relative(place.repo, path).split(sep).join('/')
    },

    /** One file's text; only a Markdown file inside the knowledge folder. */
    read: async (scope: AgentMemoryScope, path: string): Promise<string> => {
      const place = await where(scope)
      const full = place ? resolve(place.repo, path) : ''
      if (!place || !full.startsWith(`${place.full}${sep}`) || !full.endsWith('.md')) {
        throw new Error(`"${path}" is not in this project's knowledge base.`)
      }
      return (await files.read(full)) ?? ''
    },

    /** The current files a session names, decisions first. */
    index: async (scope: AgentMemoryScope): Promise<ProjectKnowledgeIndex | null> => {
      const place = await where(scope)
      if (!place) {
        return null
      }
      const current = (await list(scope)).filter((file) => file.current)
      return {
        folder: place.folder,
        files: current
          .slice(0, PROJECT_KNOWLEDGE_INDEX_CAP)
          .map(({ path, title, kind, date }) => ({ path, title, kind, date })),
        more: Math.max(0, current.length - PROJECT_KNOWLEDGE_INDEX_CAP)
      }
    },

    /** Lines in the knowledge files that hold the words, each named by its full path. */
    search: async (scope: AgentMemoryScope, query: string): Promise<AgentMemorySearchHit[]> => {
      const place = await where(scope)
      if (!place) {
        return []
      }
      const hits: (AgentMemorySearchHit & { score: number })[] = []
      for (const name of await markdown(place.full)) {
        const file = join(place.full, name)
        for (const hit of searchAgentMemoryText((await files.read(file)) ?? '', query)) {
          hits.push({ scope: scope.key, file, ...hit })
        }
      }
      return hits
        .sort((a, b) => b.score - a.score)
        .map(({ scope: key, file, line }) => ({ scope: key, file, line }))
    }
  }
}

export type AgentMemoryProjectKnowledge = ReturnType<typeof createAgentMemoryProjectKnowledge>
