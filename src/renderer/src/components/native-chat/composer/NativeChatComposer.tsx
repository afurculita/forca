import { NativeChatTextAttachmentScope } from '../media/text/NativeChatTextAttachments'
import { forwardRef } from 'react'
import { NativeChatComposerPane } from './NativeChatComposerPane'
import { ChatRoomComposerTop } from '@/fleet/chat-rooms/ChatRoomComposerTop'
import { ScreenshotComposerTarget } from '@/fleet/screenshot-suggest/ScreenshotComposerTarget'
import type {
  NativeChatComposerHandle,
  NativeChatComposerProps
} from './native-chat-composer-types'

export const NativeChatComposer = forwardRef<NativeChatComposerHandle, NativeChatComposerProps>(
  function NativeChatComposer(props, ref): React.JSX.Element {
    return (
      <NativeChatTextAttachmentScope enabled draftScopeKey={props.draftScopeKey ?? props.paneKey}>
        {/* Forca fork: notes the chat's first message, its default mode, and the room offer. */}
        <ChatRoomComposerTop composer={props} />
        <ScreenshotComposerTarget
          scopeKey={props.draftScopeKey ?? props.paneKey}
          hidden={Boolean(props.editSession)}
        />
        <NativeChatComposerPane {...props} ref={ref} />
      </NativeChatTextAttachmentScope>
    )
  }
)
