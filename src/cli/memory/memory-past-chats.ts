// Past conversations with every agent for a memory search, as `orca search` shows them. A
// refusal (no search index yet, a stale cursor) prints its reason instead of failing the search.
import type { RuntimeClient } from '../runtime/client'
import { formatSessionSearchResponse } from '../session-search/agent-session-search-format'
import { createCliSessionSearch } from '../session-search/search'

export async function pastChatsText(client: RuntimeClient, query: string): Promise<string> {
  const { search } = createCliSessionSearch(client)
  try {
    const request = { query, limit: 5 }
    const response = await search.searchSessions(request)
    return response.kind === 'malformed-cursor'
      ? 'The conversation search could not read its page.'
      : formatSessionSearchResponse(response, { request })
  } catch (error) {
    return error instanceof Error ? error.message : String(error)
  }
}
