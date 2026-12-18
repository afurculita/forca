// Forca fork: translated transcript lines (fleet/plans/youtube.md, step 5). Lines are translated in
// batches around where the video plays, one batch at a time per video and language, and kept
// between runs, so a line is never translated twice. A failed batch is not asked again (no retry
// loops); its lines stay untranslated.
import { useEffect } from 'react'
import { create } from 'zustand'
import { callRuntimeRpc } from '@/runtime/rpc/calls/runtime-rpc-call'
import type { VideoLine } from '../../../../shared/fleet/video/video-summary'
import type { VideoTranslateReply } from '../../../../shared/fleet/video/video-translate'
import { videoLanguage } from './video-languages'
import { keepResult, savedResult } from './video-saved'
import { useVideoSettings } from './video-settings'
import { nextBatch, type TranslationEntry as Entry } from './video-translate-batch'
import { lineAt } from './video-transcript'

const TIMEOUT_MS = 90_000
const LINE_CHARS = 1000

const EMPTY: Entry = { texts: {}, failed: {}, busy: false }

export const useVideoTranslations = create<{
  byKey: Record<string, Entry>
  /** Videos the person asked to translate in this run: only these make model calls. */
  allowed: Record<string, true>
  patch: (key: string, change: (entry: Entry) => Entry) => void
  allow: (videoId: string) => void
}>((set) => ({
  byKey: {},
  allowed: {},
  patch: (key, change) =>
    set((state) => ({ byKey: { ...state.byKey, [key]: change(state.byKey[key] ?? EMPTY) } })),
  allow: (videoId) => set((state) => ({ allowed: { ...state.allowed, [videoId]: true } }))
}))

/** The lines kept from an earlier run, by index. */
function keptTexts(key: string): Record<number, string> {
  const kept = savedResult('translations', key)
  const texts: Record<number, string> = {}
  if (kept && typeof kept === 'object') {
    for (const [index, text] of Object.entries(kept)) {
      if (typeof text === 'string' && Number.isInteger(Number(index))) {
        texts[Number(index)] = text
      }
    }
  }
  return texts
}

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
  if (texts) {
    keepResult('translations', key, useVideoTranslations.getState().byKey[key]?.texts ?? {})
  }
}

/**
 * Translations of the transcript's lines by index, filling in around where the video plays; null
 * when translation is off (or the model parts are). Lines kept from before show at once. New lines
 * are asked for only once the person asked to translate this video (`allowed`) or translated it
 * before: picking a language is remembered, but it never starts calls on another video by itself.
 * `waiting` is true when there is a language but this video waits for that click.
 */
export function useLineTranslations(
  pageId: string,
  videoId: string,
  lines: readonly VideoLine[],
  now: number
): { texts: Record<number, string> | null; waiting: boolean } {
  const ai = useVideoSettings((s) => s.ai)
  const code = useVideoSettings((s) => s.translateTo)
  const language = ai ? videoLanguage(code) : null
  const key = language ? `${videoId}:${language.code}` : ''
  const entry = useVideoTranslations((s) => (key ? s.byKey[key] : undefined))
  const busy = entry?.busy === true
  const allowed = useVideoTranslations((s) => s.allowed[videoId] === true)
  // Step by tens of lines: a new batch is only worth checking for as the video moves on.
  const anchor = Math.floor(Math.max(0, lineAt(lines, now)) / 10) * 10
  const english = language?.english ?? ''
  useEffect(() => {
    if (!key || busy) {
      return
    }
    const { byKey, patch } = useVideoTranslations.getState()
    if (!byKey[key]) {
      // First look at this video in this language: start from the lines kept last time.
      const texts = keptTexts(key)
      if (Object.keys(texts).length > 0) {
        patch(key, () => ({ ...EMPTY, texts }))
      }
    }
    const kept = useVideoTranslations.getState().byKey[key]
    if (!allowed && Object.keys(kept?.texts ?? {}).length === 0) {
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
  }, [key, busy, allowed, anchor, lines, pageId, videoId, english])
  const texts = entry?.texts ?? {}
  return {
    texts: language ? texts : null,
    waiting: language !== null && !allowed && Object.keys(texts).length === 0
  }
}
