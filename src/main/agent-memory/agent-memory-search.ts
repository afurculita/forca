// `orca memory search` over scopes' files: MEMORY.md, the archive of ended facts, and topic notes,
// (Forca fork) plus the general knowledge notes, best matches first.
import { join } from 'node:path'
import { searchAgentMemoryText } from '../../shared/agent-memory/agent-memory-facts'
import type { AgentMemoryFiles } from './agent-memory-files'
import { agentMemoryFile } from './agent-memory-history'
import type { AgentMemoryScope } from './agent-memory-scopes'

export type AgentMemorySearchHit = { scope: string; file: string; line: string }

export async function searchScopes(
  files: AgentMemoryFiles,
  scopes: readonly AgentMemoryScope[],
  query: string,
  limit: number,
  /** Forca fork: the general knowledge notes too, named by full path so agents can read them. */
  knowledge: string | null = null
): Promise<AgentMemorySearchHit[]> {
  const hits: (AgentMemorySearchHit & { score: number })[] = []
  for (const scope of scopes) {
    const topics = (await files.markdownIn(join(scope.folder, 'topics'))).map((name) =>
      join('topics', name)
    )
    for (const file of ['MEMORY.md', 'archive.md', ...topics]) {
      // Forca fork: a project's MEMORY.md may live in its repo.
      const path = file === 'MEMORY.md' ? agentMemoryFile(scope) : join(scope.folder, file)
      const text = (await files.read(path)) ?? ''
      for (const hit of searchAgentMemoryText(text, query)) {
        hits.push({ scope: scope.key, file, ...hit })
      }
    }
  }
  for (const name of knowledge ? await files.markdownIn(knowledge) : []) {
    const file = join(knowledge ?? '', name)
    for (const hit of searchAgentMemoryText((await files.read(file)) ?? '', query)) {
      hits.push({ scope: 'knowledge', file, ...hit })
    }
  }
  return hits
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ scope, file, line }) => ({ scope, file, line }))
}
