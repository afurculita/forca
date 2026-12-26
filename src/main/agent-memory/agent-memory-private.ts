// Forca fork: health, money and family facts. They are kept only when the person turns that on, and
// then only on this machine: in ~/.orca/memory-private, outside the folder git sync pushes and
// Mirror reads, with its own history. Sessions never load these facts; a search finds them.
import { chmod, mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { parseBotMemoryFacts } from '../../shared/bot-memory-lines'
import {
  AGENT_MEMORY_UNSORTED_TOPIC,
  splitAgentMemoryTopic
} from '../../shared/agent-memory/agent-memory-topics'
import { connectorStateFolder } from '../bots/core/profile-state-root'
import type { AgentMemoryFiles } from './agent-memory-files'
import { agentMemoryFile } from './agent-memory-history'
import { youScope } from './agent-memory-scopes'
import { createAgentMemoryService } from './agent-memory-service'

export function agentMemoryPrivateRoot(): string {
  return connectorStateFolder('memory-private')
}

function keepOf(text: string | null): boolean {
  try {
    const value: unknown = JSON.parse(text ?? '{}')
    return typeof value === 'object' && value !== null && 'keep' in value && value.keep === true
  } catch {
    return false
  }
}

export function createAgentMemoryPrivate(deps: {
  files: AgentMemoryFiles
  root: () => string
  now?: () => Date
}) {
  const { files } = deps
  const settingsPath = (): string => join(deps.root(), 'settings.json')
  const scope = () => youScope(deps.root())
  const text = async (): Promise<string> => (await files.read(agentMemoryFile(scope()))) ?? ''

  return {
    service: createAgentMemoryService({ ...deps, private: true }),
    scope,
    text,

    /** Whether the person allows keeping these facts at all. */
    keeps: async (): Promise<boolean> => keepOf(await files.read(settingsPath())),

    /** Turning it off keeps what was saved (still found, still forgettable); nothing new joins. */
    setKeeps: async (keep: boolean): Promise<void> => {
      // Only this user may read the folder: it holds health and money details.
      await mkdir(deps.root(), { recursive: true, mode: 0o700 })
      await chmod(deps.root(), 0o700)
      await files.update(settingsPath(), '{}\n', () => ({
        text: `${JSON.stringify({ keep })}\n`,
        result: undefined
      }))
    },

    /** How many facts each topic holds: sessions learn that they exist, not what they say. */
    held: async (): Promise<Map<string, number>> => {
      const counts = new Map<string, number>()
      for (const fact of parseBotMemoryFacts(await text())) {
        const topic = splitAgentMemoryTopic(fact.text).topic ?? AGENT_MEMORY_UNSORTED_TOPIC
        counts.set(topic, (counts.get(topic) ?? 0) + 1)
      }
      return counts
    }
  }
}

export type AgentMemoryPrivate = ReturnType<typeof createAgentMemoryPrivate>
