import { useTabChat } from './tab-chat-store'
import { TabChatWindow } from './TabChatWindow'

/** Overlay seam: the floating tab chat over a pane of this workspace, while it is on screen. */
export function TabChatLayer({
  worktreeId,
  isVisible
}: {
  worktreeId: string
  isVisible: boolean
}): React.JSX.Element | null {
  const open = useTabChat((s) => (s.open?.worktreeId === worktreeId ? s.open : null))
  return isVisible && open ? <TabChatWindow key={open.groupId} pane={open} /> : null
}
