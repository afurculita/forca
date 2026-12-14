import { NativeChatTextAttachmentScope } from '../media/text/NativeChatTextAttachments'
import { forwardRef } from 'react'
import { NativeChatComposerPane } from './NativeChatComposerPane'
import { ChatRoomComposerTop } from '@/fleet/chat-rooms/ChatRoomComposerTop'
import { useNativeChatComposerStructuredTransport } from './submit/native-chat-structured-composer-transport'
import type { NativeChatComposerProps } from './native-chat-composer-types'
import type { NativeChatComposerHandle } from '@/store/native-chat/mounted-composers/native-chat-composer-handle'

export const NativeChatComposer = forwardRef<NativeChatComposerHandle, NativeChatComposerProps>(
  function NativeChatComposer(props, ref): React.JSX.Element {
    const structuredTransport = useNativeChatComposerStructuredTransport(
      props.structuredTransport,
      !props.editSession && !props.launchPrompt && !props.workspacePending
    )
    return (
      <NativeChatTextAttachmentScope enabled draftScopeKey={props.draftScopeKey ?? props.paneKey}>
        {/* Forca fork: notes the chat's first message, its default mode, and the room offer. */}
        <ChatRoomComposerTop composer={props} />
        <NativeChatComposerPane {...props} structuredTransport={structuredTransport} ref={ref} />
      </NativeChatTextAttachmentScope>
    )
  }
)
