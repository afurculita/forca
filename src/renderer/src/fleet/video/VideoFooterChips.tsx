// Forca fork: switches in the video panel's footer (fleet/plans/youtube.md, steps 4 and 5): Focus,
// and the language transcript lines are translated into.
import { Check, Languages } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { VIDEO_LANGUAGES, videoLanguage } from './video-languages'
import { useVideoSettings } from './video-settings'

const CHIP =
  'rounded-full border border-border bg-card px-2 py-0.5 text-[12px] text-card-foreground hover:bg-accent hover:text-accent-foreground'
const CHIP_ON =
  'rounded-full border border-foreground bg-foreground px-2 py-0.5 text-[12px] text-background'

/** Focus: hides Shorts, feed suggestions, the up-next list and end screens; autoplay off. */
export function FocusChip(): React.JSX.Element {
  const t = useTranslate()
  const focus = useVideoSettings((s) => s.focus)
  return (
    <button
      type="button"
      data-video-focus=""
      aria-pressed={focus}
      title={t(
        'fleet.video.focusHint',
        'Hide Shorts, suggestions, up next and end screens, and turn autoplay off'
      )}
      onClick={() => useVideoSettings.getState().set({ focus: !focus })}
      className={focus ? CHIP_ON : CHIP}
    >
      {t('fleet.video.focus', 'Focus')}
    </button>
  )
}

/** A translated line under each transcript line, in the language picked here. AI, so it goes with
 * the AI parts. */
export function LanguageChip(): React.JSX.Element | null {
  const t = useTranslate()
  const ai = useVideoSettings((s) => s.ai)
  const code = useVideoSettings((s) => s.translateTo)
  const language = videoLanguage(code)
  if (!ai) {
    return null
  }
  const pick = (next: string | null) => useVideoSettings.getState().set({ translateTo: next })
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          data-video-language={language?.code ?? ''}
          className={`inline-flex items-center gap-1 ${language ? CHIP_ON : CHIP}`}
        >
          <Languages className="size-3.5" aria-hidden />
          {language ? language.native : t('fleet.video.translate', 'Translate')}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="max-h-80 overflow-y-auto">
        {language ? (
          <>
            <DropdownMenuItem data-video-language-off="" onSelect={() => pick(null)}>
              {t('fleet.video.translateOff', 'No translation')}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
          </>
        ) : null}
        {VIDEO_LANGUAGES.map((option) => (
          <DropdownMenuItem
            key={option.code}
            data-video-language-option={option.code}
            onSelect={() => pick(option.code)}
          >
            <span className="flex-1">{option.native}</span>
            {option.code === code ? <Check className="size-3.5" aria-hidden /> : null}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
