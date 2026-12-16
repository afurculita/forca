// Forca fork: text with its links, drawn by React from plain runs (fleet/plans/reading-mode.md). A
// link leaves the reading view and opens in the same tab; no page HTML is put into Forca's DOM.
import { useContext } from 'react'
import { splitLinkedText, type ReadingLink } from './reading-article'
import { ReadingWikiContext } from './reading-wiki-context'
import { wikiLinkKind } from './reading-wiki-data'
import { WikiRun } from './ReadingWiki'

export type OnLink = (href: string) => void

const LINK_CLASS =
  'text-[color:var(--rd-link)] underline decoration-[color:var(--rd-rule)] decoration-1 underline-offset-[3px] hover:decoration-current'

export function LinkedText({
  text,
  links,
  onLink
}: {
  text: string
  links?: ReadingLink[]
  onLink: OnLink
}): React.JSX.Element {
  // In a wiki article, article links get a peek and footnote marks draw small (wikipedia.md).
  const wiki = useContext(ReadingWikiContext)
  return (
    <>
      {splitLinkedText(text, links).map((run, index) => {
        const special = wiki && run.href ? wikiLinkKind(run.href, run.text, wiki.pageUrl) : null
        if (special && special.kind !== 'other') {
          return (
            // oxlint-disable-next-line react-doctor/no-array-index-as-key -- runs are positional and never reorder.
            <WikiRun key={index} run={run} kind={special} className={LINK_CLASS} onLink={onLink} />
          )
        }
        return run.href ? (
          <a
            // oxlint-disable-next-line react-doctor/no-array-index-as-key -- runs are positional and never reorder.
            key={index}
            href={run.href}
            className={LINK_CLASS}
            onClick={(event) => {
              event.preventDefault()
              if (run.href) {
                onLink(run.href)
              }
            }}
          >
            {run.text}
          </a>
        ) : (
          <span key={index}>{run.text}</span>
        )
      })}
    </>
  )
}
