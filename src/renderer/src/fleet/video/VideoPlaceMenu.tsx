// Forca fork: "Move to" in the video panel's header (fleet/plans/youtube.md, "Where the tools
// show"). Picks where the tools show; the choice is remembered, like in Settings › Video.
import { Check, PanelRight } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { moveVideoTools } from './video-place'
import { useVideoSettings, type VideoPlace } from './video-settings'

export function VideoPlaceMenu(): React.JSX.Element {
  const t = useTranslate()
  const place = useVideoSettings((s) => s.place)
  const label = t('fleet.video.moveTo', 'Move to')
  const places: [VideoPlace, string][] = [
    ['page', t('fleet.video.placePage', 'In the page')],
    ['youtube', t('fleet.video.placeYoutube', "YouTube's sidebar")],
    ['sidebar', t('fleet.video.placeSidebar', 'Forca sidebar')],
    ['below', t('fleet.video.placeBelow', 'Below the video')],
    ['floating', t('fleet.video.placeFloating', 'Floating')]
  ]
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          data-video-place-menu={place}
          aria-label={label}
          title={label}
          className="rounded p-0.5 text-muted-foreground hover:bg-accent hover:text-accent-foreground"
        >
          <PanelRight className="size-3.5" aria-hidden />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel className="text-[11.5px] font-normal text-muted-foreground">
          {label}
        </DropdownMenuLabel>
        {places.map(([id, name]) => (
          <DropdownMenuItem
            key={id}
            data-video-move={id}
            onSelect={() => moveVideoTools(id)}
            className="gap-2"
          >
            <Check className={id === place ? 'size-3.5' : 'size-3.5 invisible'} aria-hidden />
            {name}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
