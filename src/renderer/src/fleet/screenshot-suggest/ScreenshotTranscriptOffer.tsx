import { useEffect, useState } from 'react'
import { ScreenshotOfferCard } from './ScreenshotOfferCard'
import { chatRootOf, claimScreenshotChat, useChatScreenshots } from './screenshot-suggest-store'

/** Forca fork: the screenshot offer as a card at the end of the chat's transcript. */
export function ScreenshotTranscriptOffer(): React.JSX.Element {
  const [probe, setProbe] = useState<HTMLSpanElement | null>(null)
  const chatRoot = chatRootOf(probe)
  useEffect(() => (chatRoot ? claimScreenshotChat(chatRoot) : undefined), [chatRoot])
  const shots = useChatScreenshots(chatRoot)
  return (
    <>
      <span ref={setProbe} hidden />
      {shots.length > 0 ? <ScreenshotOfferCard shots={shots} className="my-3" /> : null}
    </>
  )
}
