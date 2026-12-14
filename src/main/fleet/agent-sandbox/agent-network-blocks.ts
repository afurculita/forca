// Forca fork: sites the website filter blocked show in the chat whose agent tried them
// (fleet/plans/agent-rules-sandbox.md, phase 2, step 5). The filter may run in the daemon, so it
// leaves one small file per block; the app reads, shows and deletes them.
import { watch, type FSWatcher } from 'node:fs'
import { mkdir, readdir, readFile, rm } from 'node:fs/promises'
import { join } from 'node:path'
import {
  AGENT_NETWORK_BLOCK_PRESENTATION,
  agentNetworkBlockText,
  parseAgentNetworkBlock
} from '../../../shared/fleet/agent-sandbox/agent-network-blocks'
import { AGENT_SANDBOX_DENIAL_ID_PREFIX } from '../../../shared/fleet/agent-sandbox/seatbelt-denials'
import { writeInChat } from '../../bots/bot-chat-status-line'
import { agentNetworkBlocksDir } from './agent-network-keeper'

const CHECK_MS = 5_000
/** A block older than this (the app was closed) is dropped, not shown late. */
const STALE_MS = 10 * 60_000

let watcher: FSWatcher | null = null
let reading = false

async function readBlocks(): Promise<void> {
  if (reading) {
    return
  }
  reading = true
  try {
    const dir = agentNetworkBlocksDir()
    const names = (await readdir(dir).catch(() => [])).filter((name) => name.endsWith('.json'))
    for (const name of names.sort()) {
      const path = join(dir, name)
      const text = await readFile(path, 'utf8').catch(() => null)
      await rm(path, { force: true })
      const block = text ? parseAgentNetworkBlock(text) : null
      if (!block || Date.now() - block.at > STALE_MS) {
        continue
      }
      writeInChat(
        block.sessionId,
        {
          kind: 'status',
          text: agentNetworkBlockText(block),
          presentation: AGENT_NETWORK_BLOCK_PRESENTATION
        },
        // Same id shape as a file denial, so the row knows its chat.
        `${AGENT_SANDBOX_DENIAL_ID_PREFIX}:${block.sessionId}`
      )
    }
  } finally {
    reading = false
  }
}

function startWatch(): void {
  if (watcher) {
    return
  }
  const dir = agentNetworkBlocksDir()
  void mkdir(dir, { recursive: true, mode: 0o700 })
    .then(() => {
      if (watcher) {
        return
      }
      watcher = watch(dir, { persistent: false }, () => void readBlocks().catch(() => undefined))
      watcher.on('error', () => {
        watcher?.close()
        watcher = null
      })
    })
    .catch(() => undefined)
}

/** Shows blocked sites in chats. macOS only; the recheck covers a missed watch event. */
export function installAgentNetworkBlocks(): void {
  if (process.platform !== 'darwin') {
    return
  }
  const check = (): void => {
    startWatch()
    void readBlocks().catch(() => undefined)
  }
  check()
  setInterval(check, CHECK_MS).unref()
}
