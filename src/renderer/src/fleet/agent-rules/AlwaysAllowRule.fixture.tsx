import { defineFixture } from '../../component-fixtures/component-fixture'
import type { ChatApproval } from '../../../../shared/native-chat/input/native-chat-interactive-prompt'
import { NativeChatApprovalCard } from '@/components/native-chat/prompts/NativeChatApprovalCard'
import { AlwaysAllowRule } from './AlwaysAllowRule'

const codexCommand: ChatApproval = {
  title: 'Run a command?',
  detail: "/bin/zsh -lc 'pnpm test --watch'",
  options: [
    { label: 'Allow', send: 'accept', intent: 'allow_once' },
    { label: 'Allow for this session', send: 'acceptForSession', intent: 'allow_always' },
    { label: 'Deny', send: 'decline', intent: 'reject_once', declines: true }
  ]
}

function card(): React.JSX.Element {
  const choose = (): void => {}
  return (
    <NativeChatApprovalCard
      approval={codexCommand}
      onChoose={choose}
      ruleAction={
        <AlwaysAllowRule
          approval={codexCommand}
          worktreeId="repo-1::/work/app"
          disabled={false}
          onChoose={choose}
        />
      }
    />
  )
}

export const closed = defineFixture({ width: 640, render: card })

export const open = defineFixture({
  width: 640,
  render: card,
  interact: (frame) => {
    const button = [...frame.querySelectorAll('button')].find((entry) =>
      entry.textContent?.includes('Always allow')
    )
    button?.click()
  }
})
