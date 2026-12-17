// Forca fork: translated transcript lines (fleet/plans/youtube.md, step 5). Lines are translated in
// batches around where the video plays, one batch at a time per video and language, and kept for
// this run. A failed batch is not asked again (no retry loops); its lines stay untranslated.
import { useEffect } from 'react'
import { create } from 'zustand'
import { callRuntimeRpc } from '@/runtime/rpc/calls/runtime-rpc-call'
import type { VideoLine } from '../../../../shared/fleet/video/video-summary'
import type { VideoTranslateReply } from '../../../../shared/fleet/video/video-translate'
import { videoLanguage } from './video-languages'
import { useVideoSettings } from './video-settings'
import { nextBatch, type TranslationEntry as Entry } from './video-translate-batch'
import { lineAt } from './video-transcript'

const TIMEOUT_MS = 90_000
const LINE_CHARS = 1000

const EMPTY: Entry = { texts: {}, failed: {}, busy: false }

export const useVideoTranslations = create<{
  byKey: Record<string, Entry>
  patch: (key: string, change: (entry: Entry) => Entry) => void
}>((set) => ({
  byKey: {},
  patch: (key, change) =>
    set((state) => ({ byKey: { ...state.byKey, [key]: change(state.byKey[key] ?? EMPTY) } }))
}))

async function translateBatch(
  key: string,
  pageId: string,
  videoId: string,
  language: string,
  lines: readonly VideoLine[],
  start: number,
  end: number
): Promise<void> {
  const { patch } = useVideoTranslations.getState()
  patch(key, (entry) => ({ ...entry, busy: true }))
  const reply = await callRuntimeRpc<VideoTranslateReply>(
    { kind: 'local' },
    'fleetVideo.translate',
    {
      pageId,
      videoId,
      language,
      lines: lines.slice(start, end).map((line) => line.text.slice(0, LINE_CHARS))
    },
    { timeoutMs: TIMEOUT_MS }
  ).catch(() => null)
  const texts = reply?.texts ?? null
  patch(key, (entry) => {
    const next: Entry = { texts: { ...entry.texts }, failed: { ...entry.failed }, busy: false }
    for (let index = start; index < end; index += 1) {
      const text = texts?.[index - start]
      if (text) {
        next.texts[index] = text
      } else {
        next.failed[index] = true
      }
    }
    return next
  })
}

/**
 * Translations of the transcript's lines by index, filling in around where the video plays; null
 * when translation is off (or the AI parts are).
 */
export function useLineTranslations(
  pageId: string,
  videoId: string,
  lines: readonly VideoLine[],
  now: number
): Record<number, string> | null {
  const ai = useVideoSettings((s) => s.ai)
  const code = useVideoSettings((s) => s.translateTo)
  const language = ai ? videoLanguage(code) : null
  const key = language ? `${videoId}:${language.code}` : ''
  const entry = useVideoTranslations((s) => (key ? s.byKey[key] : undefined))
  const busy = entry?.busy === true
  // Step by tens of lines: a new batch is only worth checking for as the video moves on.
  const anchor = Math.floor(Math.max(0, lineAt(lines, now)) / 10) * 10
  const english = language?.english ?? ''
  useEffect(() => {
    if (!key || busy) {
      return
    }
    const batch = nextBatch(
      useVideoTranslations.getState().byKey[key] ?? EMPTY,
      lines.length,
      anchor
    )
    if (batch) {
      void translateBatch(key, pageId, videoId, english, lines, batch.start, batch.end)
    }
  }, [key, busy, anchor, lines, pageId, videoId, english])
  return language ? (entry?.texts ?? {}) : null
}
