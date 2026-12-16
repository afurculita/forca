// Forca fork: reads a project's knowledge base in its repo (see the shared module). Orca never
// writes there. The folder each project uses is kept in its memory folder (`knowledge-folder`, one
// line), so every machine and worktree of the repo reads the same one.
import { readdir, stat } from 'node:fs/promises'
import { join, relative, resolve, sep } from 'node:path'
import { searchAgentMemoryText } from '../../shared/agent-memory/agent-memory-facts'
import {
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
      return names
        .filter((name) => name.toLowerCase().endsWith('.md') && !SKIPPED.test(name))
        .sort()
        .slice(0, FILE_CAP)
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
      await files.update(settingPath(scope), '', () => ({ text: `${clean}\n`, result: undefined }))
      return clean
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
