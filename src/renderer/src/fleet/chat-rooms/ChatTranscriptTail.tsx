import { ScreenshotTranscriptOffer } from '../screenshot-suggest/ScreenshotTranscriptOffer'
import { ChatTabChips } from './ChatTabChips'

/** Forca fork: what the fork adds at the end of a chat's transcript. */
export function ChatTranscriptTail(): React.JSX.Element {
  return (
    <>
      <ChatTabChips />
      <ScreenshotTranscriptOffer />
    </>
  )
}
