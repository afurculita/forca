// The servers "Add an MCP server" lists on desktop and phone: the vendors' MCP apps bots use, plus
// the two that bots reach through Orca's own connectors instead (GitHub, Linear).
import { BOT_MCP_APPS, type BotMcpApp } from '../bots/connectors/bot-mcp-apps'

export type McpServerCatalogCategory = 'coding' | 'chat' | 'monitoring' | 'docs' | 'memory' | 'more'

export const MCP_SERVER_CATALOG_CATEGORIES: readonly McpServerCatalogCategory[] = [
  'coding',
  'chat',
  'monitoring',
  'docs',
  // Forca fork: memory layers the shared memory can connect to (Settings → Memory).
  'memory',
  'more'
]

/** With `headers`, the server takes a token: Add opens Custom server prefilled instead of adding it. */
export type McpServerCatalogEntry = Omit<BotMcpApp, 'category' | 'composio'> & {
  category: McpServerCatalogCategory
  headers?: readonly { key: string; value: string }[]
}

const GITHUB: McpServerCatalogEntry = {
  id: 'github',
  name: 'GitHub',
  line: 'Issues, pull requests and code search',
  url: 'https://api.githubcopilot.com/mcp/',
  signIn: 'none',
  headers: [{ key: 'Authorization', value: 'Bearer ' }],
  category: 'coding'
}

const LINEAR: McpServerCatalogEntry = {
  id: 'linear',
  name: 'Linear',
  line: 'Read and update issues and projects',
  url: 'https://mcp.linear.app/mcp',
  signIn: 'browser',
  category: 'docs'
}

// Forca fork: Mem0 takes an API key (app.mem0.ai → API keys); Supermemory signs in in the browser.
const MEMORY_LAYERS: readonly McpServerCatalogEntry[] = [
  {
    id: 'mem0',
    name: 'Mem0',
    line: 'Long-term memory for your agents',
    url: 'https://mcp.mem0.ai/mcp',
    signIn: 'none',
    headers: [{ key: 'Authorization', value: 'Bearer ' }],
    category: 'memory'
  },
  {
    id: 'supermemory',
    name: 'Supermemory',
    line: 'Memory shared with claude.ai and other apps',
    url: 'https://mcp.supermemory.ai/mcp',
    signIn: 'browser',
    category: 'memory'
  }
]

// The bots' finer categories past the four named here (mail, sales, design) read as More.
const categoryOf = (category: BotMcpApp['category']): McpServerCatalogCategory =>
  MCP_SERVER_CATALOG_CATEGORIES.find((named) => named === category) ?? 'more'

function catalogEntry({ category, composio: _composio, ...app }: BotMcpApp): McpServerCatalogEntry {
  return { ...app, category: categoryOf(category) }
}

export const MCP_SERVER_CATALOG: readonly McpServerCatalogEntry[] = [
  GITHUB,
  ...BOT_MCP_APPS.map(catalogEntry).flatMap((entry) =>
    entry.id === 'atlassian' ? [LINEAR, entry] : [entry]
  ),
  ...MEMORY_LAYERS
]
