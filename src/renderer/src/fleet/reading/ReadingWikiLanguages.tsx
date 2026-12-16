// Forca fork: "Other languages" for a wiki article (fleet/plans/wikipedia.md, step 5). A small
// button in the article's tools row opens a list of the article in other languages, the reader's
// own languages first. A pick opens that article in the tab. All of it is the page's own links.
import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslate } from '@/i18n/use-translate'
import { sortWikiLangs, type WikiLang } from './reading-wiki-data'
import type { OnLink } from './ReadingLinkedText'

export function ReadingWikiLanguages({
  langs,
  onLink
}: {
  langs: WikiLang[]
  onLink: OnLink
}): React.JSX.Element | null {
  const t = useTranslate()
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement | null>(null)
  const sorted = useMemo(() => sortWikiLangs(langs, navigator.languages), [langs])
  useEffect(() => {
    if (!open) {
      return
    }
    const onDown = (event: PointerEvent): void => {
      if (event.target instanceof Node && !box.current?.contains(event.target)) {
        setOpen(false)
      }
    }
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        // Escape closes the list only; it must not leave the reading view too.
        event.preventDefault()
        setOpen(false)
      }
    }
    window.addEventListener('pointerdown', onDown, true)
    window.addEventListener('keydown', onKey, true)
    return () => {
      window.removeEventListener('pointerdown', onDown, true)
      window.removeEventListener('keydown', onKey, true)
    }
  }, [open])
  if (langs.length === 0) {
    return null
  }
  return (
    <div ref={box} data-reading-wiki-langs="">
      <button
        type="button"
        aria-expanded={open}
        data-reading-wiki-langs-button=""
        onClick={() => setOpen((now) => !now)}
      >
        {t('fleet.reading.wiki.otherLanguages', 'Other languages ({{count}})', {
          count: langs.length
        })}
      </button>
      {open ? (
        <ul data-reading-wiki-langs-list="">
          {sorted.map((lang) => (
            <li key={lang.code}>
              <a
                href={lang.url}
                lang={lang.code}
                title={lang.label || undefined}
                onClick={(event) => {
                  event.preventDefault()
                  setOpen(false)
                  onLink(lang.url)
                }}
              >
                {lang.name}
              </a>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}
