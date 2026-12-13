import { Sparkles } from 'lucide-react'
import { toast } from 'sonner'
import { DropdownMenuItem } from '@/components/ui/dropdown-menu'
import { regenerateStructuredAgentSessionName } from '@/runtime/native-chat/naming/structured-agent-session-name-regeneration'
import { structuredAgentSessionTargetForHost } from '@/runtime/native-chat/session-ownership/structured-agent-session-owner'
import { LOCAL_EXECUTION_HOST_ID } from '../../../../shared/execution-host/execution-host'

/** Forca fork: asks AI for a new chat title, written from the whole conversation. Local chats only. */
export function RetitleWithAiMenuItem({ sessionId }: { sessionId: string }): React.JSX.Element {
  const retitle = async (): Promise<void> => {
    const target = structuredAgentSessionTargetForHost(LOCAL_EXECUTION_HOST_ID)
    const accepted = target ? await regenerateStructuredAgentSessionName(target, sessionId) : false
    if (accepted) {
      toast('Writing a new title…')
    } else {
      toast.error('Could not re-title this chat.')
    }
  }
  return (
    <DropdownMenuItem onSelect={() => void retitle()}>
      <Sparkles className="size-3.5" />
      Re-title with AI
    </DropdownMenuItem>
  )
}
