import { defineFixture } from '../../component-fixtures/component-fixture'
import { NativeChatUserBubble } from '@/components/native-chat/messages/rows/NativeChatUserBubble'
import type { NativeChatRewindSurface } from '@/components/native-chat/messages/actions/use-native-chat-rewind-host'
import { ForcaEditResendAction, ForcaEditResendEditorFor } from './ForcaEditResend'
import { setEditingMessage } from './edit-resend-store'

const rewind = (disabledReason: string | null = null): NativeChatRewindSurface => ({
  disabledReason,
  request: async () => {},
  resendEdited: async () => false
})

const TEXT =
  'Rename the `fetchUser` helper to `loadUser` everywhere,\nand update the tests that mock it.'

function Row({ id, surface }: { id: string; surface: NativeChatRewindSurface }) {
  return (
    <div className="flex w-[560px] flex-col items-end gap-1 bg-chat-surface p-4">
      <NativeChatUserBubble>Earlier message that stays as it is.</NativeChatUserBubble>
      <ForcaEditResendEditorFor messageId={id} markdown={TEXT} rewind={surface} sending={false} />
      <div className="flex items-center gap-1">
        <ForcaEditResendAction messageId={`${id}-other`} rewind={surface} />
      </div>
    </div>
  )
}

export const editing = defineFixture({
  width: 600,
  render: () => {
    setEditingMessage('fixture-editing', true)
    return <Row id="fixture-editing" surface={rewind()} />
  }
})

export const busy = defineFixture({
  width: 600,
  render: () => {
    setEditingMessage('fixture-busy', true)
    return <Row id="fixture-busy" surface={rewind('Wait until the reply finishes')} />
  }
})
