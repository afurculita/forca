// "Make something new": one tile per design kind. A click makes the design and opens its brief composer.
import { toast } from 'sonner'
import { MonitorSmartphone, Presentation, Smartphone } from 'lucide-react'
import { useAppStore } from '@/store'
import type { DesignKind } from '../../../../../shared/fleet/design/design-artifact'
import { newDesignInActiveWorkspace } from '../entry/design-entry-actions'

type Tile = {
  kind: DesignKind
  label: string
  hint: string
  icon: typeof Smartphone
  /** Fixed hues, like file-type colours: they mean the same in light and dark themes. */
  tone: string
}

export const NEW_DESIGN_TILES: readonly Tile[] = [
  {
    kind: 'prototype',
    label: 'Web page',
    hint: 'A responsive page or site, checked at phone, tablet and desktop widths.',
    icon: MonitorSmartphone,
    tone: 'bg-[#2457c5]'
  },
  {
    kind: 'mobile',
    label: 'Mobile app',
    hint: 'App screens at phone size, side by side.',
    icon: Smartphone,
    tone: 'bg-[#1f7a52]'
  },
  {
    kind: 'deck',
    label: 'Slide deck',
    hint: '16:9 slides with speaker notes; arrow keys to present.',
    icon: Presentation,
    tone: 'bg-[#b4532a]'
  }
]

/** Makes a design of this kind in the active workspace and opens it there. */
export function startNewDesign(kind: DesignKind): void {
  const state = useAppStore.getState()
  if (!state.activeWorktreeId) {
    toast.error('Open a workspace first: the design is saved in its design/ folder.')
    return
  }
  state.setActiveView('terminal')
  void newDesignInActiveWorkspace(kind)
}

export function NewDesignTiles(): React.JSX.Element {
  return (
    <section aria-labelledby="fleet-new-design-heading" className="flex flex-col gap-3">
      <h2 id="fleet-new-design-heading" className="text-xs text-muted-foreground">
        Make something new
      </h2>
      <div className="flex flex-wrap gap-3">
        {NEW_DESIGN_TILES.map(({ kind, label, hint, icon: Icon, tone }) => (
          <button
            key={kind}
            type="button"
            title={hint}
            data-new-design-tile={kind}
            onClick={() => startNewDesign(kind)}
            className="group flex w-32 flex-col gap-1.5 rounded-xl text-left focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            <span
              className={`flex h-20 items-center justify-center rounded-xl text-white transition-[filter,transform] group-hover:brightness-110 group-active:scale-[0.98] ${tone}`}
            >
              <Icon className="size-8" strokeWidth={1.6} />
            </span>
            <span className="px-0.5 text-xs text-foreground">{label}</span>
          </button>
        ))}
      </div>
    </section>
  )
}
