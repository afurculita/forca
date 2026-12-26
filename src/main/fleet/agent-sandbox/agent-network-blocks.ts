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
import { writeInChat } from '../../bots/chats/bot-chat-status-line'
import { agentNetworkBlocksDir } from './agent-network-answers'

/** A watch that fails is tried again after this, doubling each time it fails again. */
const RETRY_MS = 5_000
const RETRY_MAX_MS = 5 * 60_000
/** A block older than this (the app was closed) is dropped, not shown late. */
const STALE_MS = 10 * 60_000

let watcher: FSWatcher | null = null
let reading = false
let readAgain = false
let retryTimer: ReturnType<typeof setTimeout> | null = null
let retryMs = RETRY_MS

async function readBlocks(): Promise<void> {
  if (reading) {
    // A block written while this pass reads is picked up by one more pass.
    readAgain = true
    return
  }
  reading = true
  try {
    do {
      readAgain = false
      await readBlockFiles()
    } while (readAgain)
  } finally {
    reading = false
  }
}

async function readBlockFiles(): Promise<void> {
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
}

function retryWatch(): void {
  if (retryTimer) {
    return
  }
  retryTimer = setTimeout(() => {
    retryTimer = null
    startWatch()
  }, retryMs)
  retryTimer.unref()
  retryMs = Math.min(retryMs * 2, RETRY_MAX_MS)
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
        retryWatch()
      })
      retryMs = RETRY_MS
      // Blocks left while no watch ran.
      void readBlocks().catch(() => undefined)
    })
    .catch(() => retryWatch())
}

/** Shows blocked sites in chats. macOS only. The folder's watch tells when a block arrives. */
export function installAgentNetworkBlocks(): void {
  if (process.platform !== 'darwin') {
    return
  }
  startWatch()
}
