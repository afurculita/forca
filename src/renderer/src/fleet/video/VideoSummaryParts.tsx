// Forca fork: small parts shared by the Summary tab's sections (fleet/plans/youtube.md): a section
// heading with an optional AI note, and the full-width row that starts an AI step on request.
import { Sparkles } from 'lucide-react'

/** A section heading in the Summary tab, with an optional quiet AI note on the right. */
export function SummaryHeading({ text, note }: { text: string; note?: string }): React.JSX.Element {
  return (
    <div className="mt-6 mb-2 flex items-baseline gap-2">
      <h3 className="m-0 flex-1 text-[12.5px] font-semibold text-foreground">{text}</h3>
      {note ? (
        <span
          data-video-ai=""
          className="inline-flex items-center gap-1 text-[11.5px] text-muted-foreground"
        >
          <Sparkles className="size-3 self-center" aria-hidden />
          {note}
        </span>
      ) : null}
    </div>
  )
}

/** One clear row that starts an AI step the person asks for, with a quiet note on the right. */
export function RunRow({
  label,
  note,
  onClick,
  ...data
}: {
  label: string
  note?: string
  onClick: () => void
} & Record<`data-${string}`, string>): React.JSX.Element {
  return (
    <button
      type="button"
      onClick={onClick}
      {...data}
      className="flex w-full items-center gap-2 rounded-lg border border-border px-3 py-2 text-left text-[13px] hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <Sparkles className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {note ? <span className="shrink-0 text-[12px] text-muted-foreground">{note}</span> : null}
    </button>
  )
}
