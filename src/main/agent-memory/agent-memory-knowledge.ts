// Forca fork: the general knowledge base: specs and decisions not tied to one project, as Markdown
// notes in ~/.orca/memory/knowledge. The memory's git sync carries them between machines, agents
// find them with `orca memory search`, and the person writes them on the Memory page.
import { rm, stat } from 'node:fs/promises'
import { join } from 'node:path'
import {
  type AgentMemoryKnowledgeMatch,
  type AgentMemoryKnowledgeNote,
  freeKnowledgeNoteName,
  isKnowledgeNoteName,
  knowledgeNoteMatch,
  knowledgeNoteName,
  knowledgeNoteSnippet,
  knowledgeNoteTitle
} from '../../shared/agent-memory/agent-memory-knowledge'
import { type AgentMemoryFiles, announceAgentMemoryWrite } from './agent-memory-files'

export const knowledgeFolder = (root: string): string => join(root, 'knowledge')

export function createAgentMemoryKnowledge(deps: { files: AgentMemoryFiles; root: () => string }) {
  const { files } = deps
  const folder = (): string => knowledgeFolder(deps.root())
  const pathOf = (name: string): string => {
    if (!isKnowledgeNoteName(name)) {
      throw new Error(`"${name}" is not a knowledge note.`)
    }
    return join(folder(), name)
  }

  const list = async (): Promise<AgentMemoryKnowledgeNote[]> => {
    const notes = await Promise.all(
      (await files.markdownIn(folder())).map(async (name) => {
        const path = join(folder(), name)
        const [text, info] = await Promise.all([files.read(path), stat(path).catch(() => null)])
        return {
          name,
          title: knowledgeNoteTitle(name, text ?? ''),
          snippet: knowledgeNoteSnippet(text ?? ''),
          updated: info?.mtime.toISOString() ?? ''
        }
      })
    )
    return notes.sort((a, b) => b.updated.localeCompare(a.updated))
  }

  return {
    list,
    read: async (name: string): Promise<string | null> => files.read(pathOf(name)),

    /** Notes holding every word of `query` anywhere in their text, newest first. */
    search: async (query: string): Promise<AgentMemoryKnowledgeMatch[]> => {
      const words = query.split(/\s+/).filter(Boolean)
      const found = await Promise.all(
        (await list()).map(async (note) => {
          const line = knowledgeNoteMatch((await files.read(pathOf(note.name))) ?? '', words)
          return line === null ? null : { name: note.name, title: note.title, line }
        })
      )
      return found.filter((match) => match !== null)
    },

    /** Saves a note: over `name` when given, else as a new file named after `title`. */
    write: async (input: { name?: string; title?: string; text: string }): Promise<string> => {
      const fresh = input.title ? knowledgeNoteName(input.title) : null
      const taken = new Set(await files.markdownIn(folder()))
      const name = input.name ?? (fresh ? freeKnowledgeNoteName(fresh, taken) : null)
      if (!name) {
        throw new Error('Give the note a title.')
      }
      const text = input.text.endsWith('\n') ? input.text : `${input.text}\n`
      await files.update(pathOf(name), '', () => ({ text, result: undefined }))
      return name
    },

    remove: async (name: string): Promise<void> => {
      const path = pathOf(name)
      await rm(path, { force: true })
      announceAgentMemoryWrite(path)
    }
  }
}

export type AgentMemoryKnowledge = ReturnType<typeof createAgentMemoryKnowledge>
