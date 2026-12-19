import {
  CircleCheck,
  FileDiff,
  FileText,
  GitGraph,
  GitMerge,
  GitPullRequest,
  Globe,
  MessageSquare,
  Smartphone,
  SquareTerminal,
  type LucideIcon
} from 'lucide-react'
import type { TabContentType } from '../../../../shared/workspace-layout/tab-groups/tab-types'

/** The icon for each kind of tab, in sidebar rows, the room map and pane heads. */
export const KIND_ICONS: Record<TabContentType, LucideIcon> = {
  terminal: SquareTerminal,
  editor: FileText,
  diff: FileDiff,
  'conflict-review': GitMerge,
  'check-details': CircleCheck,
  'git-graph': GitGraph,
  'pull-request': GitPullRequest,
  'agent-session': MessageSquare,
  browser: Globe,
  simulator: Smartphone,
  room: MessageSquare
}
