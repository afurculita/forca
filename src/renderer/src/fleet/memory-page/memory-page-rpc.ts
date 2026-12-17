// Forca fork: the Memory page's calls beyond Settings → Memory's: adding into a topic, and the
// person's changes to a topic, the switch for health, money and family facts, and knowledge notes.
import { callRuntimeRpc } from '@/runtime/rpc/calls/runtime-rpc-call'
import type {
  AgentMemoryKnowledgeMatch,
  AgentMemoryKnowledgeNote
} from '../../../../shared/agent-memory/agent-memory-knowledge'
import type {
  AgentMemoryFileCandidate,
  AgentMemoryFileImportOutcome
} from '../../../../shared/agent-memory/agent-memory-file-import'
import type { PasteImportSource } from '../../../../shared/agent-memory/agent-memory-paste-import'
import type { ProjectKnowledgeFile } from '../../../../shared/agent-memory/agent-memory-project-knowledge'
import type {
  AgentMemoryTopic,
  AgentMemoryTopicLoads
} from '../../../../shared/agent-memory/agent-memory-topics'

const LOCAL = { kind: 'local' } as const

export const memoryPageRpc = {
  add: (scopeKey: string, fact: string, into: { topic?: string; kind?: string }) =>
    callRuntimeRpc(LOCAL, 'memory.add', { scopeKey, fact, ...into }),
  setTopic: (
    id: string,
    change: { name?: string; about?: string; loads?: AgentMemoryTopicLoads }
  ) =>
    callRuntimeRpc<{ topics: AgentMemoryTopic[] }>(LOCAL, 'memory.topics', {
      action: 'set',
      id,
      ...change
    }),
  /** Forgets one fact; the history row's id comes back, for Undo. */
  forget: (scopeKey: string, words: string) =>
    callRuntimeRpc<{ status: string; historyId?: string | null }>(LOCAL, 'memory.forget', {
      scopeKey,
      words
    }),
  /** Rewrites a fact, or (with `topic`) moves it to another topic. */
  replace: (scopeKey: string, words: string, next: string, topic?: string) =>
    callRuntimeRpc<{ status: string; result?: { status: string } }>(LOCAL, 'memory.replace', {
      scopeKey,
      words,
      with: next,
      ...(topic ? { topic } : {})
    }),
  undo: (id: string) => callRuntimeRpc(LOCAL, 'memory.undo', { id }),
  /** Keep health, money and family facts, on this machine only. */
  setPrivate: (keep: boolean) =>
    callRuntimeRpc<{ keep: boolean }>(LOCAL, 'memory.private', { keep }),
  knowledge: {
    list: async () =>
      (
        await callRuntimeRpc<{ notes: AgentMemoryKnowledgeNote[] }>(LOCAL, 'memory.knowledge', {
          action: 'list'
        })
      ).notes,
    /** Notes holding every word, anywhere in their text, with the line that matched. */
    search: async (query: string) =>
      (
        await callRuntimeRpc<{ matches: AgentMemoryKnowledgeMatch[] }>(LOCAL, 'memory.knowledge', {
          action: 'search',
          query
        })
      ).matches,
    read: async (name: string) =>
      (await callRuntimeRpc<{ text: string }>(LOCAL, 'memory.knowledge', { action: 'read', name }))
        .text,
    /** Saves over `name`, or as a new note named after `title`; the note's name comes back. */
    write: async (note: { name?: string; title?: string; text: string }) =>
      (
        await callRuntimeRpc<{ name: string }>(LOCAL, 'memory.knowledge', {
          action: 'write',
          ...note
        })
      ).name,
    remove: (name: string) => callRuntimeRpc(LOCAL, 'memory.knowledge', { action: 'delete', name })
  }
}

export type MemoryKnowledgeRpc = (typeof memoryPageRpc)['knowledge']

/** Forca fork: a project's knowledge base in its repo, read only; the person may move its folder. */
export const memoryProjectKnowledgeRpc = {
  list: (scopeKey: string) =>
    callRuntimeRpc<{ folder: string; onThisMachine: boolean; files: ProjectKnowledgeFile[] }>(
      LOCAL,
      'memory.projectKnowledge',
      { scopeKey, action: 'list' }
    ),
  read: async (scopeKey: string, path: string) =>
    (
      await callRuntimeRpc<{ text: string }>(LOCAL, 'memory.projectKnowledge', {
        scopeKey,
        action: 'read',
        path
      })
    ).text,
  /** Writes a new decision file the person approved; the repo path comes back. Never commits. */
  saveDecision: async (scopeKey: string, decision: { title: string; text: string; date: string }) =>
    (
      await callRuntimeRpc<{ path: string }>(LOCAL, 'memory.projectKnowledge', {
        scopeKey,
        action: 'decide',
        ...decision
      })
    ).path,
  setFolder: async (scopeKey: string, folder: string) =>
    (
      await callRuntimeRpc<{ folder: string }>(LOCAL, 'memory.projectKnowledge', {
        scopeKey,
        action: 'folder',
        folder
      })
    ).folder
}

export type MemoryProjectKnowledgeRpc = typeof memoryProjectKnowledgeRpc

/** Forca fork: the Import view. Finding files reads; every import only queues to the inbox. */
export const memoryImportRpc = {
  find: async () =>
    (
      await callRuntimeRpc<{ files: AgentMemoryFileCandidate[] }>(LOCAL, 'memory.importFiles', {
        action: 'find'
      })
    ).files,
  files: (paths: string[]) =>
    callRuntimeRpc<AgentMemoryFileImportOutcome>(LOCAL, 'memory.importFiles', {
      action: 'files',
      paths
    }),
  file: (name: string, text: string) =>
    callRuntimeRpc<AgentMemoryFileImportOutcome>(LOCAL, 'memory.importFiles', {
      action: 'file',
      name,
      text,
      scopeKey: 'you'
    }),
  /** An answer pasted from another AI after it ran Orca's prompt. */
  paste: (text: string, from: PasteImportSource) =>
    callRuntimeRpc<AgentMemoryFileImportOutcome>(LOCAL, 'memory.importFiles', {
      action: 'paste',
      text,
      from
    }),
  /** Claude's export, as base64 so it travels over the runtime's JSON calls. */
  claude: (name: string, data: string) =>
    callRuntimeRpc<AgentMemoryFileImportOutcome>(LOCAL, 'memory.importFiles', {
      action: 'claude',
      name,
      data
    })
}

export type MemoryImportRpc = typeof memoryImportRpc
