import type { NativeChatMessage } from '../../../../shared/native-chat/native-chat-types'
import { NextStepsChips } from '../next-steps/NextStepsChips'
import { PageCheckCard } from '../browser/page-check/PageCheckCard'
import { ScreenshotTranscriptOffer } from '../screenshot-suggest/ScreenshotTranscriptOffer'

/** Forca fork: what the fork adds at the end of a chat's transcript. */
export function ChatTranscriptTail({
  sessionId,
  messages,
  working
}: {
  sessionId: string | null
  messages: readonly NativeChatMessage[]
  working: boolean
}): React.JSX.Element {
  return (
    <>
      <NextStepsChips sessionId={sessionId} messages={messages} working={working} />
      <PageCheckCard sessionId={sessionId} />
      <ScreenshotTranscriptOffer />
    </>
  )
}
