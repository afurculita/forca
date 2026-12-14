// Forca fork: when the connected layers do their work on their own. Mirror runs ten seconds after
// a memory change (one run at a time; a change during a run asks for one more). Learn runs once a
// day, first a few minutes after Orca starts. Both do nothing while the memory is off.
import { onAgentMemoryWrite } from '../../agent-memory/agent-memory-files'
import { learnFromMemoryLayers, mirrorMemoryLayers, readMemoryLayers } from './memory-layers'

const AFTER_WRITE_MS = 10_000
const FIRST_LEARN_MS = 5 * 60_000
const LEARN_EVERY_MS = 24 * 60 * 60_000

let isEnabled: () => boolean = () => false
let mirrorTimer: NodeJS.Timeout | null = null
let mirroring = false
let mirrorAgain = false

async function mirrorNow(): Promise<void> {
  if (mirroring) {
    mirrorAgain = true
    return
  }
  mirroring = true
  try {
    if (isEnabled() && (await readMemoryLayers()).some((layer) => layer.mirror)) {
      const done = await mirrorMemoryLayers()
      if (done.failed.length > 0) {
        console.warn('[memory-layers] mirror failed:', done.failed.join('; '))
      }
    }
  } finally {
    mirroring = false
    if (mirrorAgain) {
      mirrorAgain = false
      kickMemoryLayerMirror()
    }
  }
}

/** Mirrors soon: after a memory change, or when the person turns Mirror on. */
export function kickMemoryLayerMirror(ms = AFTER_WRITE_MS): void {
  if (mirrorTimer) {
    clearTimeout(mirrorTimer)
  }
  mirrorTimer = setTimeout(() => {
    mirrorTimer = null
    void mirrorNow()
  }, ms)
  mirrorTimer.unref()
}

function learnLater(ms: number): void {
  setTimeout(() => {
    void (async () => {
      try {
        if (isEnabled() && (await readMemoryLayers()).some((layer) => layer.learn)) {
          await learnFromMemoryLayers()
        }
      } catch (error) {
        console.warn('[memory-layers] learn failed:', error)
      }
      learnLater(LEARN_EVERY_MS)
    })()
  }, ms).unref()
}

let started = false

export function startMemoryLayers(enabled: () => boolean): void {
  if (started) {
    return
  }
  started = true
  isEnabled = enabled
  onAgentMemoryWrite((path) => {
    // Only the facts themselves; the inbox, history and archive aren't sent anywhere.
    if (path.endsWith('MEMORY.md')) {
      kickMemoryLayerMirror()
    }
  })
  kickMemoryLayerMirror(FIRST_LEARN_MS / 2)
  learnLater(FIRST_LEARN_MS)
}
