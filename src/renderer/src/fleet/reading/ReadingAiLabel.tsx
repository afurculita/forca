// Forca fork: the small "✦ AI ..." label over model text in the reading view (reading-mode.md,
// steps 2 and 3; wikipedia.md). Its own file so any part can use it without an import cycle.
import { Sparkles } from 'lucide-react'
import { READING_SANS } from './reading-theme'

/** The small "✦ AI ..." label over model text. */
export function ReadingAiLabel({ children }: { children: React.ReactNode }): React.JSX.Element {
  return (
    <div
      data-reading-ai=""
      className="mb-1.5 flex items-center gap-1.5 text-[0.68em] tracking-[0.06em] text-[color:var(--rd-muted)] uppercase"
      style={{ fontFamily: READING_SANS }}
    >
      <Sparkles aria-hidden className="size-3" />
      {children}
    </div>
  )
}
