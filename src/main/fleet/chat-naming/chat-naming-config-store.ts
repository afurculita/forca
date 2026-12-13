import { readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { writeFileAtomic } from '../trackers/atomic-write'
import {
  normalizeChatNamingConfig,
  type ChatNamingConfig
} from '../../../shared/fleet/chat-naming/chat-naming-style'

// Under ~/.orca, not Electron's userData, so a headless host can read it too.
const configPath = () => join(homedir(), '.orca', 'fleet-chat-naming.json')

let cached: ChatNamingConfig | null = null

/** Read once, then served from memory: naming asks on every chat status change. */
export function getChatNamingConfig(): ChatNamingConfig {
  if (!cached) {
    try {
      cached = normalizeChatNamingConfig(JSON.parse(readFileSync(configPath(), 'utf8')))
    } catch {
      cached = normalizeChatNamingConfig(null)
    }
  }
  return cached
}

export async function saveChatNamingConfig(raw: unknown): Promise<ChatNamingConfig> {
  const config = normalizeChatNamingConfig(raw)
  await writeFileAtomic(configPath(), `${JSON.stringify(config, null, 2)}\n`)
  cached = config
  return config
}
