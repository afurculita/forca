// Forca fork: "Simpler" in a wiki article (fleet/plans/wikipedia.md, step 3). A quiet button on each
// long section's heading (and above the intro) asks the model for the section in plain words. The
// answer shows in a box marked AI, above the section's own text, which stays as it is.
import { useContext } from 'react'
import { Sparkles } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import { ReadingWikiContext } from './reading-wiki-context'
import { askSimpler, closeSimpler, simplerKey, useSimpler } from './reading-simpler-client'
import { ReadingAiLabel } from './ReadingAiLabel'

/** The button for one section; nothing off a wiki page or on a short section. */
export function WikiSimplerButton({ sectionId }: { sectionId: string }): React.JSX.Element | null {
  const t = useTranslate()
  const wiki = useContext(ReadingWikiContext)
  const section = wiki?.sections.get(sectionId)
  const open = useSimpler((s) => (wiki ? s.shown[simplerKey(wiki.pageId, sectionId)] : undefined))
  if (!wiki || !section) {
    return null
  }
  return (
    <button
      type="button"
      data-reading-simpler-button={sectionId}
      aria-pressed={open !== undefined}
      aria-label={
        section.heading
          ? t('fleet.reading.wiki.simplerOf', 'Simpler version of {{section}}', {
              section: section.heading
            })
          : t('fleet.reading.wiki.simplerIntro', 'Simpler version of the introduction')
      }
      onClick={() => {
        if (open === undefined || open === 'failed') {
          void askSimpler(wiki.pageId, wiki.article, section)
        } else {
          closeSimpler(wiki.pageId, sectionId)
        }
      }}
    >
      <Sparkles aria-hidden className="size-3" />
      {t('fleet.reading.wiki.simpler', 'Simpler')}
    </button>
  )
}

/** The section in plain words, when asked; marked AI, with a way to hide it. */
export function WikiSimplerBox({ sectionId }: { sectionId: string }): React.JSX.Element | null {
  const t = useTranslate()
  const wiki = useContext(ReadingWikiContext)
  const state = useSimpler((s) => (wiki ? s.shown[simplerKey(wiki.pageId, sectionId)] : undefined))
  const section = wiki?.sections.get(sectionId)
  if (!wiki || !section || state === undefined) {
    return null
  }
  return (
    <aside data-reading-simpler={sectionId} aria-live="polite">
      <div data-reading-simpler-head="">
        <ReadingAiLabel>
          {t('fleet.reading.wiki.simplerLabel', 'In simpler words · AI')}
        </ReadingAiLabel>
        <button
          type="button"
          data-reading-simpler-close=""
          onClick={() => closeSimpler(wiki.pageId, sectionId)}
        >
          {t('fleet.reading.wiki.simplerHide', 'Hide')}
        </button>
      </div>
      {state === 'loading' ? (
        <p data-reading-simpler-wait="">
          {t('fleet.reading.wiki.simplerWait', 'Writing a simpler version…')}
        </p>
      ) : state === 'failed' ? (
        <p data-reading-simpler-wait="">
          {t('fleet.reading.wiki.simplerFailed', 'Could not write a simpler version.')}{' '}
          <button
            type="button"
            data-reading-simpler-retry=""
            onClick={() => void askSimpler(wiki.pageId, wiki.article, section)}
          >
            {t('fleet.reading.wiki.simplerRetry', 'Try again')}
          </button>
        </p>
      ) : (
        state.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)
      )}
      <p data-reading-simpler-note="">
        {t(
          'fleet.reading.wiki.simplerNote',
          'Written by AI from the text below, which is unchanged.'
        )}
      </p>
    </aside>
  )
}
