// Forca fork: upstream's compact sidebar agent row, with the session recap peek on hover.
// Sidebars import this in place of the upstream row, so the seam is one import line.
import type React from 'react'
import { CompactAgentRow as UpstreamCompactAgentRow } from '@/components/sidebar/workspace-card/activity/worktree-card-compact-agent-row'
import { ForcaSessionRecapPeek } from './ForcaSessionRecapPeek'

export function CompactAgentRow(
  props: React.ComponentProps<typeof UpstreamCompactAgentRow>
): React.JSX.Element {
  return (
    <ForcaSessionRecapPeek agent={props.agent}>
      <UpstreamCompactAgentRow {...props} />
    </ForcaSessionRecapPeek>
  )
}
