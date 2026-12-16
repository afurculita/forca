import { useEffect, useState } from 'react'
import { DropdownMenuSeparator } from '@/components/ui/dropdown-menu'
import { useTranslate } from '@/i18n/use-translate'
import {
  explainRequestErrors,
  type RequestErrorNote
} from '../../../../../shared/fleet/request-errors'
import { requestErrorText } from './request-error-text'

/**
 * Forca fork (LOCAL-266): at the top of the red error count's menu, what the page's blocked
 * requests (CORS, mixed content, cookies, CSP) mean in plain words and what usually fixes them.
 * Read when the menu opens, from the console errors main keeps (page-errors.ts).
 */
export function RequestErrorNotes({
  browserPageId
}: {
  browserPageId: string | null
}): React.JSX.Element | null {
  const t = useTranslate()
  const [read, setRead] = useState<{ pageId: string; notes: RequestErrorNote[] } | null>(null)
  useEffect(() => {
    const api = window.api.fleet?.pageErrors
    if (!api || !browserPageId) {
      return
    }
    let cancelled = false
    void api
      .consoleErrors(browserPageId)
      .then((errors) => {
        if (!cancelled) {
          setRead({ pageId: browserPageId, notes: explainRequestErrors(errors) })
        }
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [browserPageId])
  const notes = read && read.pageId === browserPageId ? read.notes : []
  if (notes.length === 0) {
    return null
  }
  return (
    <>
      {notes.map((note) => {
        const { problem, fix } = requestErrorText(t, note)
        return (
          <div
            key={`${note.reason} ${problem}`}
            data-forca-request-error={note.kind}
            className="px-2 py-1.5 text-xs"
          >
            <div className="text-foreground">{problem}</div>
            <div className="mt-0.5 text-muted-foreground">{fix}</div>
          </div>
        )
      })}
      <DropdownMenuSeparator />
    </>
  )
}
