import { useEffect, useState } from 'react'
import { ImageIcon, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useTranslate } from '@/i18n/use-translate'
import {
  attachScreenshot,
  dismissScreenshotSuggestion,
  registerScreenshotComposer,
  useScreenshotSuggestion
} from './screenshot-suggest-store'

type Props = {
  /** The composer's draft scope; its root carries it as `data-native-chat-composer-scope`. */
  scopeKey: string
  hidden?: boolean
}

/** Forca fork: offers a screenshot just taken on macOS as an attachment, above the composer you last used. */
export function ScreenshotSuggestion({ scopeKey, hidden }: Props): React.JSX.Element | null {
  const t = useTranslate()
  const [element, setElement] = useState<HTMLElement | null>(null)
  useEffect(() => {
    if (hidden) {
      return
    }
    const root = document.querySelector<HTMLElement>(
      `[data-native-chat-composer-scope="${CSS.escape(scopeKey)}"]`
    )
    if (!root) {
      return
    }
    setElement(root)
    return registerScreenshotComposer(root)
  }, [scopeKey, hidden])
  const suggestion = useScreenshotSuggestion(hidden ? null : element)
  if (!suggestion) {
    return null
  }
  const name = suggestion.path.split('/').pop() ?? suggestion.path
  return (
    <div
      data-fleet-screenshot-suggestion=""
      className="pointer-events-auto mx-auto mb-1.5 flex w-full max-w-(--chat-content-max-width) items-center gap-2 rounded-lg border border-border bg-chat-canvas p-1.5 text-xs"
    >
      {suggestion.thumbnail ? (
        <img src={suggestion.thumbnail} alt="" className="h-9 max-w-16 rounded object-cover" />
      ) : (
        <ImageIcon className="size-4 text-muted-foreground" />
      )}
      <div className="min-w-0 flex-1">
        <div className="font-medium text-foreground">
          {t('fleet.screenshotSuggest.title', 'New screenshot')}
        </div>
        <div className="truncate text-muted-foreground" title={suggestion.path}>
          {name}
        </div>
      </div>
      <Button
        size="xs"
        variant="secondary"
        onClick={() => {
          if (attachScreenshot(scopeKey, suggestion.path)) {
            dismissScreenshotSuggestion()
          }
        }}
      >
        {t('fleet.screenshotSuggest.attach', 'Attach')}
      </Button>
      <Button
        size="icon-xs"
        variant="ghost"
        aria-label={t('fleet.screenshotSuggest.dismiss', 'Dismiss screenshot suggestion')}
        onClick={dismissScreenshotSuggestion}
      >
        <X />
      </Button>
    </div>
  )
}
