// Forca fork: "Test me" at the end of a wiki article (fleet/plans/wikipedia.md, step 6), like the
// wiki-learn project. A quiet card; only a click asks for questions. Each answer shows right or not,
// one line on why, and a link back to the section to read again. The score shows at the end.
import { useMemo } from 'react'
import { ListChecks } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import type { QuizQuestion } from '../../../../shared/fleet/reading/reading-quiz'
import type { ReadingArticle } from './reading-article'
import {
  askQuiz,
  closeQuiz,
  pickQuizAnswer,
  QUIZ_MIN_TEXT,
  quizSections,
  useReadingQuiz
} from './reading-quiz-client'
import { LEAD_SECTION } from './reading-wiki-sections'

type OnJump = (blockId: string) => void

function Question({
  pageId,
  index,
  item,
  pick,
  heading,
  onReread
}: {
  pageId: string
  index: number
  item: QuizQuestion
  pick: number | null
  heading: string | null
  onReread: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const answered = pick !== null
  return (
    <li data-reading-quiz-question={index} data-answered={answered ? '' : undefined}>
      <p data-reading-quiz-q="">{item.question}</p>
      <div role="group" aria-label={item.question} data-reading-quiz-options="">
        {item.options.map((option, at) => {
          const mark = !answered
            ? undefined
            : at === item.answer
              ? 'right'
              : at === pick
                ? 'wrong'
                : 'other'
          return (
            <button
              key={option}
              type="button"
              disabled={answered}
              aria-pressed={pick === at}
              data-reading-quiz-option={at}
              data-mark={mark}
              onClick={() => pickQuizAnswer(pageId, index, at)}
            >
              <span aria-hidden data-reading-quiz-letter="">
                {mark === 'right' ? '✓' : mark === 'wrong' ? '✕' : String.fromCharCode(65 + at)}
              </span>
              <span>{option}</span>
            </button>
          )
        })}
      </div>
      {answered ? (
        <div data-reading-quiz-result={pick === item.answer ? 'right' : 'wrong'} aria-live="polite">
          <strong>
            {pick === item.answer
              ? t('fleet.reading.quiz.right', 'Right.')
              : t('fleet.reading.quiz.wrong', 'Not quite.')}
          </strong>{' '}
          {item.why}
          {heading !== null ? (
            <button type="button" data-reading-quiz-reread="" onClick={onReread}>
              {heading
                ? `${t('fleet.reading.quiz.reread', 'Read again')}: ${heading}`
                : t('fleet.reading.quiz.rereadIntro', 'Read the introduction again')}
              <span aria-hidden> ↗</span>
            </button>
          ) : null}
        </div>
      ) : null}
    </li>
  )
}

export function ReadingWikiQuiz({
  pageId,
  article,
  onJump
}: {
  pageId: string
  article: ReadingArticle
  onJump: OnJump
}): React.JSX.Element | null {
  const t = useTranslate()
  const stored = useReadingQuiz((s) => s.quizzes[pageId])
  const state = stored?.url === article.url ? stored : undefined
  const sections = useMemo(() => quizSections(article.blocks), [article])
  const long = sections.reduce((sum, section) => sum + section.text.length, 0) >= QUIZ_MIN_TEXT
  if (!long) {
    return null
  }
  const headings = new Map(sections.map((section) => [section.id, section.heading]))
  const reread = (sectionId: string): void => {
    onJump(sectionId === LEAD_SECTION ? (article.blocks[0]?.id ?? '') : sectionId)
  }
  const ask = (): void => {
    void askQuiz(pageId, article)
  }
  const label = t('fleet.reading.quiz.title', 'Test yourself')
  const right =
    state?.kind === 'ready'
      ? state.picks.filter((pick, index) => pick === state.questions[index].answer).length
      : 0
  const done = state?.kind === 'ready' && state.picks.every((pick) => pick !== null)
  return (
    <section data-reading-quiz={state?.kind ?? 'idle'} aria-label={label}>
      <div data-reading-quiz-head="">
        <div data-reading-part-label="">{label}</div>
        {state ? (
          <button type="button" data-reading-quiz-close="" onClick={() => closeQuiz(pageId)}>
            {t('fleet.reading.quiz.close', 'Close')}
          </button>
        ) : null}
      </div>
      {state === undefined ? (
        <div data-reading-quiz-start="">
          <p>
            {t(
              'fleet.reading.quiz.intro',
              'A few questions about this article, to see what stayed with you.'
            )}
          </p>
          <button type="button" data-reading-quiz-ask="" onClick={ask}>
            <ListChecks aria-hidden className="size-4" />
            {t('fleet.reading.quiz.start', 'Test me')}
          </button>
        </div>
      ) : state.kind === 'loading' ? (
        <p data-reading-quiz-status="" aria-live="polite">
          {t('fleet.reading.quiz.loading', 'Writing questions…')}
        </p>
      ) : state.kind === 'failed' ? (
        <p data-reading-quiz-status="" aria-live="polite">
          {t('fleet.reading.quiz.failed', 'The questions could not be written.')}{' '}
          <button type="button" data-reading-quiz-ask="" onClick={ask}>
            {t('fleet.reading.quiz.retry', 'Try again')}
          </button>
        </p>
      ) : (
        <>
          <ol data-reading-quiz-questions="">
            {state.questions.map((item, index) => (
              <Question
                key={item.question}
                pageId={pageId}
                index={index}
                item={item}
                pick={state.picks[index]}
                heading={item.sectionId ? (headings.get(item.sectionId) ?? null) : null}
                onReread={() => reread(item.sectionId)}
              />
            ))}
          </ol>
          {done ? (
            <div data-reading-quiz-score="" aria-live="polite">
              <strong>
                {t('fleet.reading.quiz.score', '{{right}} of {{count}} right', {
                  right,
                  count: state.questions.length
                })}
              </strong>
              <button type="button" data-reading-quiz-ask="" onClick={ask}>
                {t('fleet.reading.quiz.again', 'New questions')}
              </button>
            </div>
          ) : null}
        </>
      )}
    </section>
  )
}
