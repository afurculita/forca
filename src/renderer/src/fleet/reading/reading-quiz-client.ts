// Forca fork: asks for "Test me" and keeps the reader's answers (fleet/plans/wikipedia.md, step 6).
// Only on the reader's click. The questions live in memory for the page; "New questions" asks again.
import { create } from 'zustand'
import { callRuntimeRpc } from '@/runtime/rpc/calls/runtime-rpc-call'
import {
  fitQuizSections,
  type QuizQuestion,
  type QuizSection,
  type ReadingQuizReply
} from '../../../../shared/fleet/reading/reading-quiz'
import type { ReadingArticle, ReadingBlock } from './reading-article'
import { LEAD_SECTION, readable } from './reading-wiki-sections'

const TIMEOUT_MS = 90_000
/** An article shorter than this has too little to ask about. */
export const QUIZ_MIN_TEXT = 1200

export type QuizState =
  | { kind: 'loading'; url: string }
  | { kind: 'failed'; url: string }
  | {
      kind: 'ready'
      url: string
      questions: QuizQuestion[]
      /** The option the reader picked for each question, or null before they answer. */
      picks: (number | null)[]
    }

export const useReadingQuiz = create<{ quizzes: Record<string, QuizState> }>(() => ({
  quizzes: {}
}))

function put(pageId: string, state: QuizState | null): void {
  useReadingQuiz.setState((now) => {
    const quizzes = { ...now.quizzes }
    if (state === null) {
      delete quizzes[pageId]
    } else {
      quizzes[pageId] = state
    }
    return { quizzes }
  })
}

/** The article in sections for the questions: the lead, then each top-level section. */
export function quizSections(blocks: readonly ReadingBlock[]): QuizSection[] {
  const sections: QuizSection[] = []
  let current: { id: string; heading: string; parts: string[] } = {
    id: LEAD_SECTION,
    heading: '',
    parts: []
  }
  const close = (): void => {
    const text = current.parts.filter(Boolean).join('\n\n').trim()
    if (text) {
      sections.push({ id: current.id, heading: current.heading, text })
    }
  }
  for (const block of blocks) {
    if (block.kind === 'heading' && (block.level ?? 2) <= 2) {
      close()
      current = { id: block.id, heading: block.text, parts: [] }
    } else {
      current.parts.push(readable(block))
    }
  }
  close()
  return sections
}

/** Each ask gets a number; only the newest one's answer is shown. */
const asks = new Map<string, number>()

/** Asks the model for questions about the article. */
export async function askQuiz(
  pageId: string,
  article: Pick<ReadingArticle, 'url' | 'title' | 'lang' | 'blocks'>
): Promise<void> {
  const ask = (asks.get(pageId) ?? 0) + 1
  asks.set(pageId, ask)
  const url = article.url
  put(pageId, { kind: 'loading', url })
  const sections = fitQuizSections(quizSections(article.blocks))
  const reply =
    sections.length > 0
      ? await callRuntimeRpc<ReadingQuizReply>(
          { kind: 'local' },
          'fleetReading.quiz',
          {
            pageId,
            title: article.title.slice(0, 300),
            lang: article.lang.slice(0, 20),
            sections
          },
          { timeoutMs: TIMEOUT_MS }
        ).catch(() => null)
      : null
  // Closed, or asked again, while it ran: leave the newer state alone.
  if (asks.get(pageId) !== ask || useReadingQuiz.getState().quizzes[pageId]?.kind !== 'loading') {
    return
  }
  const questions = reply?.questions ?? null
  put(
    pageId,
    questions
      ? { kind: 'ready', url, questions, picks: questions.map(() => null) }
      : { kind: 'failed', url }
  )
}

/** The reader's answer to one question; the first answer stays. */
export function pickQuizAnswer(pageId: string, question: number, option: number): void {
  const state = useReadingQuiz.getState().quizzes[pageId]
  if (state?.kind !== 'ready' || state.picks[question] !== null) {
    return
  }
  const picks = state.picks.map((pick, index) => (index === question ? option : pick))
  put(pageId, { ...state, picks })
}

export function closeQuiz(pageId: string): void {
  asks.set(pageId, (asks.get(pageId) ?? 0) + 1)
  put(pageId, null)
}
