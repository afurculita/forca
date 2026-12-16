// Forca fork: the card for "Check on Wikipedia" and "Does the source say this?"
// (fleet/plans/wikipedia.md, step 4). It opens below where the check started and shows the claim,
// then the verdict marked AI, the quote from the source and a link to it. Escape, a click outside
// or × closes it.
import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import type { ClaimCheckReply } from '../../../../shared/fleet/reading/reading-claim'
import { ReadingAiLabel } from './ReadingAiLabel'
import {
  closeClaimCheck,
  retryClaimCheck,
  useClaimCheck,
  type ClaimCheck,
  type ClaimHost
} from './reading-claim-client'
import { useReadingLook } from './reading-look'
import { READING_SANS, readingThemeVars } from './reading-theme'
import './reading-claim.css'

const CARD_WIDTH = 360

export function ReadingClaimCard({
  host,
  pageId
}: {
  host: ClaimHost
  pageId: string
}): React.JSX.Element | null {
  const check = useClaimCheck((s) => s.check)
  const mine = check && check.host === host && check.pageId === pageId ? check : null
  return mine ? <ClaimCard check={mine} /> : null
}

function ClaimCard({ check }: { check: ClaimCheck }): React.JSX.Element {
  const t = useTranslate()
  const theme = useReadingLook((s) => s.look.theme)
  const card = useRef<HTMLDivElement | null>(null)
  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        // Escape closes the card only; it must not leave the reading view too.
        event.preventDefault()
        event.stopPropagation()
        closeClaimCheck()
      }
    }
    const onDown = (event: PointerEvent): void => {
      if (event.target instanceof Node && !card.current?.contains(event.target)) {
        closeClaimCheck()
      }
    }
    window.addEventListener('keydown', onKey, true)
    window.addEventListener('pointerdown', onDown, true)
    return () => {
      window.removeEventListener('keydown', onKey, true)
      window.removeEventListener('pointerdown', onDown, true)
    }
  }, [])
  const source = (check.sourceUrls?.length ?? 0) > 0
  const left = Math.max(8, Math.min(check.at.x - 24, window.innerWidth - CARD_WIDTH - 8))
  const below = check.at.y + 320 < window.innerHeight
  const style: React.CSSProperties = {
    position: 'fixed',
    left,
    width: CARD_WIDTH,
    zIndex: 70,
    fontFamily: READING_SANS,
    ...(below ? { top: check.at.y + 10 } : { bottom: window.innerHeight - check.at.y + 10 }),
    ...readingThemeVars(theme)
  }
  return createPortal(
    <div
      ref={card}
      role="dialog"
      aria-label={
        source
          ? t('fleet.reading.claim.sourceTitle', 'Does the source say this?')
          : t('fleet.reading.claim.title', 'Check on Wikipedia')
      }
      data-reading-claim={check.state}
      style={style}
    >
      <div data-reading-claim-head="">
        <span>
          {source
            ? t('fleet.reading.claim.sourceTitle', 'Does the source say this?')
            : t('fleet.reading.claim.title', 'Check on Wikipedia')}
        </span>
        <button
          type="button"
          aria-label={t('fleet.reading.claim.close', 'Close')}
          onClick={closeClaimCheck}
        >
          <X aria-hidden className="size-3.5" />
        </button>
      </div>
      <blockquote data-reading-claim-text="">{check.claim}</blockquote>
      <ClaimBody check={check} source={source} />
    </div>,
    document.body
  )
}

function ClaimBody({ check, source }: { check: ClaimCheck; source: boolean }): React.JSX.Element {
  const t = useTranslate()
  if (check.state === 'busy') {
    return (
      <p data-reading-claim-wait="">
        {source
          ? t('fleet.reading.claim.readingSource', 'Reading the source…')
          : t('fleet.reading.claim.searching', 'Searching Wikipedia…')}
      </p>
    )
  }
  if (check.state === 'failed' || !check.reply) {
    return (
      <p data-reading-claim-wait="">
        {t('fleet.reading.claim.failed', 'Could not check this.')}{' '}
        <button type="button" data-reading-claim-link="" onClick={retryClaimCheck}>
          {t('fleet.reading.claim.retry', 'Try again')}
        </button>
      </p>
    )
  }
  return <ClaimVerdictView check={check} reply={check.reply} source={source} />
}

function ClaimVerdictView({
  check,
  reply,
  source
}: {
  check: ClaimCheck
  reply: ClaimCheckReply
  source: boolean
}): React.JSX.Element {
  const t = useTranslate()
  const open = (url: string): void => {
    closeClaimCheck()
    check.open(url)
  }
  if (reply.kind === 'nothing') {
    const cited = check.sourceUrls?.[0]
    return (
      <p data-reading-claim-wait="">
        {reply.reason === 'unreadable'
          ? t(
              'fleet.reading.claim.unreadable',
              'The source could not be read here. It may be a PDF, a book or behind a sign-in.'
            )
          : t('fleet.reading.claim.noArticles', 'Wikipedia has no article that matches.')}
        {cited ? (
          <>
            {' '}
            <button type="button" data-reading-claim-link="" onClick={() => open(cited)}>
              {t('fleet.reading.claim.openSource', 'Open the source')}
            </button>
          </>
        ) : null}
      </p>
    )
  }
  const verdictText = {
    supported: source
      ? t('fleet.reading.claim.sourceSupported', 'The source supports this')
      : t('fleet.reading.claim.supported', 'Wikipedia supports this'),
    contradicted: source
      ? t('fleet.reading.claim.sourceContradicted', 'The source says otherwise')
      : t('fleet.reading.claim.contradicted', 'Wikipedia says otherwise'),
    'not-found': source
      ? t('fleet.reading.claim.sourceNotFound', 'Not found in the source')
      : t('fleet.reading.claim.notFound', 'Not found on Wikipedia')
  }[reply.verdict]
  return (
    <>
      <ReadingAiLabel>{t('fleet.reading.claim.aiLabel', 'Checked by AI')}</ReadingAiLabel>
      <p data-reading-claim-verdict={reply.verdict}>{verdictText}</p>
      {reply.why ? <p data-reading-claim-why="">{reply.why}</p> : null}
      {reply.quote && reply.source ? (
        <figure data-reading-claim-quote="">
          <blockquote>{reply.quote}</blockquote>
          <figcaption>
            <button
              type="button"
              data-reading-claim-link=""
              onClick={() => reply.source && open(reply.source.url)}
            >
              {t('fleet.reading.claim.from', 'From {{title}} ↗', { title: reply.source.title })}
            </button>
          </figcaption>
        </figure>
      ) : null}
      {reply.verdict === 'not-found' && reply.read.length > 0 ? (
        <p data-reading-claim-read="">
          {t('fleet.reading.claim.read', 'Read:')}{' '}
          {reply.read.map((item, index) => (
            <span key={item.url}>
              {index > 0 ? ' · ' : null}
              <button type="button" data-reading-claim-link="" onClick={() => open(item.url)}>
                {item.title}
              </button>
            </span>
          ))}
        </p>
      ) : null}
    </>
  )
}
