import { useEffect, useState } from 'react'
import { ScreenshotOfferCard } from './ScreenshotOfferCard'
import {
  composerRootFor,
  registerScreenshotComposer,
  useComposerScreenshots
} from './screenshot-suggest-store'

type Props = {
  /** The composer's draft scope; its root carries it as `data-native-chat-composer-scope`. */
  scopeKey: string
  hidden?: boolean
}

/**
 * Forca fork: lets this composer receive screenshot offers. The chat's transcript shows the offer;
 * above the composer it shows only when the chat has no transcript to show it in.
 */
export function ScreenshotComposerTarget({ scopeKey, hidden }: Props): React.JSX.Element | null {
  const [element, setElement] = useState<HTMLElement | null>(null)
  useEffect(() => {
    const root = hidden ? null : composerRootFor(scopeKey)
    setElement(root)
    return root ? registerScreenshotComposer(root) : undefined
  }, [scopeKey, hidden])
  const shots = useComposerScreenshots(element)
  if (shots.length === 0) {
    return null
  }
  return (
    <ScreenshotOfferCard
      shots={shots}
      className="pointer-events-auto mx-auto mb-2 w-full max-w-(--chat-content-max-width)"
    />
  )
}
