import { toast } from 'sonner'
import { useTranslate } from '@/i18n/use-translate'
import { devToolFactsOf, runDevTool, type DevToolContext } from './dev-tool-actions'
import { DEV_TOOL_ICONS, devToolName } from './dev-tool-look'
import { toggleDevToolPin, useDevToolPins } from './dev-tool-pins-store'
import { shownPins } from './dev-tools-model'

/**
 * Forca fork (fleet/plans/dev-pill.md, step 3): the four pinned tools, shown while the pointer is
 * on the pill (or a key is in it). The row opens at the pill's left edge, so the server part and
 * everything after it stay where they are, and so does the address text. Right-click unpins. It
 * comes after the server part in the page, so Tab reaches the server part first.
 */
export function PillHoverRow({ ctx }: { ctx: DevToolContext }): React.JSX.Element | null {
  const t = useTranslate()
  const pins = useDevToolPins((state) => state.pins)
  const shown = shownPins(pins, devToolFactsOf(ctx))
  if (shown.length === 0) {
    return null
  }
  return (
    <span
      data-forca-pill-hover-row=""
      className={[
        '-order-1 flex h-full max-w-0 shrink-0 items-center gap-px overflow-hidden border-background bg-foreground/[0.04] opacity-0',
        'transition-[max-width,opacity,padding] duration-150 ease-out motion-reduce:transition-none',
        'group-hover/pill:max-w-28 group-hover/pill:border-r group-hover/pill:px-[3px] group-hover/pill:opacity-100',
        'group-focus-within/pill:max-w-28 group-focus-within/pill:border-r group-focus-within/pill:px-[3px] group-focus-within/pill:opacity-100'
      ].join(' ')}
    >
      {shown.map((id) => {
        const Icon = DEV_TOOL_ICONS[id]
        const name = devToolName(t, id)
        return (
          <button
            key={id}
            type="button"
            data-forca-pill-pin={id}
            aria-label={name}
            title={name}
            className="grid size-5 shrink-0 place-items-center rounded-[5px] text-muted-foreground hover:bg-foreground/[0.08] hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
            onClick={() => runDevTool(id, ctx)}
            onContextMenu={(event) => {
              event.preventDefault()
              toggleDevToolPin(id)
              toast(t('fleet.devPill.unpinned', 'Unpinned {{name}}', { name }))
            }}
          >
            <Icon className="size-3.5" />
          </button>
        )
      })}
    </span>
  )
}
