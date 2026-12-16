// Forca fork: asks `fleetVideo.findMoments` (Haiku) where a video answers a question
// (fleet/plans/youtube.md, step 3). Answers are kept for this run by video and question, so asking
// again is instant and free. A failed call gives null.
import { callRuntimeRpc } from '@/runtime/rpc/calls/runtime-rpc-call'
import type { VideoMoments, VideoMomentsReply } from '../../../../shared/fleet/video/video-moments'
import { VIDEO_QUESTION_CHARS } from '../../../../shared/fleet/video/video-moments'
import type { VideoLine } from '../../../../shared/fleet/video/video-summary'
import type { VideoInfo } from './video-transcript'

const TIMEOUT_MS = 120_000
const MAX_KEPT = 200

const kept = new Map<string, VideoMoments>()
const inFlight = new Map<string, Promise<VideoMoments | null>>()

function keyOf(videoId: string, question: string): string {
  return `${videoId}\n${question.replace(/\s+/g, ' ').trim().toLowerCase()}`
}

export function keptMoments(videoId: string, question: string): VideoMoments | null {
  return kept.get(keyOf(videoId, question)) ?? null
}

export function findMoments(
  pageId: string,
  info: VideoInfo,
  lines: readonly VideoLine[],
  question: string
): Promise<VideoMoments | null> {
  const key = keyOf(info.videoId, question)
  const known = kept.get(key)
  if (known) {
    return Promise.resolve(known)
  }
  const running = inFlight.get(key)
  if (running) {
    return running
  }
  const call = callRuntimeRpc<VideoMomentsReply>(
    { kind: 'local' },
    'fleetVideo.findMoments',
    {
      pageId,
      videoId: info.videoId,
      title: info.title,
      lengthSeconds: info.lengthSeconds,
      question: question.trim().slice(0, VIDEO_QUESTION_CHARS),
      lines: lines.slice(0, 20_000)
    },
    { timeoutMs: TIMEOUT_MS }
  )
    .then((reply) => {
      const result = reply?.result ?? null
      if (result) {
        kept.set(key, result)
        if (kept.size > MAX_KEPT) {
          kept.delete(kept.keys().next().value ?? '')
        }
      }
      return result
    })
    .catch(() => null)
    .finally(() => inFlight.delete(key))
  inFlight.set(key, call)
  return call
}
