// Forca fork: "Copy" on code blocks in the docs shape (fleet/plans/reading-mode.md, step 2).
import { useEffect, useState } from 'react'
import { useTranslate } from '@/i18n/use-translate'
import { READING_SANS } from './reading-theme'

const COPIED_MS = 1500

export function ReadingCopyButton({ text }: { text: string }): React.JSX.Element {
  const t = useTranslate()
  const [copied, setCopied] = useState(false)
  useEffect(() => {
    if (!copied) {
      return
    }
    const timer = setTimeout(() => setCopied(false), COPIED_MS)
    return () => clearTimeout(timer)
  }, [copied])
  return (
    <button
      type="button"
      data-reading-copy=""
      onClick={() => {
        void window.api.ui
          .writeClipboardText(text)
          .then(() => setCopied(true))
          .catch(() => undefined)
      }}
      className="absolute top-1.5 right-1.5 rounded px-1.5 py-0.5 text-[11px] text-[color:var(--rd-muted)] hover:bg-[color:var(--rd-rule)] hover:text-[color:var(--rd-fg)]"
      style={{ fontFamily: READING_SANS }}
    >
      {copied ? t('fleet.reading.copied', 'Copied') : t('fleet.reading.copy', 'Copy')}
    </button>
  )
}
