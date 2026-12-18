// Forca fork: the tools at the end of the video panel's footer (fleet/plans/youtube.md, steps 1, 4
// and 5): Focus, the language transcript lines are translated into, and copy or export. Small icon
// buttons, so "Ask about this video" stays the one clear action in the footer.
import { Check, Copy, Focus, Languages } from 'lucide-react'
import { toast } from 'sonner'
import { useTranslate } from '@/i18n/use-translate'
import { useVideoTranslations } from './video-translations'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { VIDEO_LANGUAGES, videoLanguage } from './video-languages'
import { useVideoSettings } from './video-settings'

const TOOL =
  'inline-flex h-8 min-w-8 shrink-0 items-center justify-center gap-1 rounded-md px-1.5 text-muted-foreground hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
const TOOL_ON = `${TOOL} bg-secondary text-foreground`

/** Focus: hides Shorts, feed suggestions, the up-next list and end screens; autoplay off. */
export function FocusButton(): React.JSX.Element {
  const t = useTranslate()
  const focus = useVideoSettings((s) => s.focus)
  const hint = t(
    'fleet.video.focusHint',
    'Hide Shorts, suggestions, up next and end screens, and turn autoplay off'
  )
  return (
    <button
      type="button"
      data-video-focus=""
      aria-pressed={focus}
      aria-label={t('fleet.video.focus', 'Focus')}
      title={`${t('fleet.video.focus', 'Focus')}: ${hint}`}
      onClick={() => useVideoSettings.getState().set({ focus: !focus })}
      className={focus ? TOOL_ON : TOOL}
    >
      <Focus className="size-4" aria-hidden />
    </button>
  )
}

/** A translated line under each transcript line, in the language picked here. AI, so it goes with
 * the AI parts. */
export function LanguageButton({ videoId }: { videoId: string }): React.JSX.Element | null {
  const t = useTranslate()
  const ai = useVideoSettings((s) => s.ai)
  const code = useVideoSettings((s) => s.translateTo)
  const language = videoLanguage(code)
  if (!ai) {
    return null
  }
  // Picking a language is the click that translates this video.
  const pick = (next: string | null): void => {
    useVideoSettings.getState().set({ translateTo: next })
    if (next) {
      useVideoTranslations.getState().allow(videoId)
    }
  }
  const label = language
    ? t('fleet.video.translatedTo', 'Translate: {{language}}', { language: language.native })
    : t('fleet.video.translate', 'Translate')
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          data-video-language={language?.code ?? ''}
          aria-label={label}
          title={label}
          className={language ? TOOL_ON : TOOL}
        >
          <Languages className="size-4" aria-hidden />
          {language ? (
            <span className="text-[10.5px] font-semibold uppercase">{language.code}</span>
          ) : null}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="max-h-80 overflow-y-auto">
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

export type CopyChoice = { name: string; label: string; text: () => string }

/** Copy the transcript, the transcript as Markdown, or the notes. */
export function CopyMenu({ choices }: { choices: CopyChoice[] }): React.JSX.Element | null {
  const t = useTranslate()
  if (choices.length === 0) {
    return null
  }
  const label = t('fleet.video.copyMenu', 'Copy or export')
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          data-video-copy-menu=""
          aria-label={label}
          title={label}
          className={TOOL}
        >
          <Copy className="size-4" aria-hidden />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {choices.map((choice) => (
          <DropdownMenuItem
            key={choice.name}
            data-video-copy={choice.name}
            onSelect={() => {
              void window.api.ui
                .writeClipboardText(choice.text())
                .then(() => toast.success(t('fleet.video.copied', 'Copied')))
                .catch(() => undefined)
            }}
          >
            {choice.label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
