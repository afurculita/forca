import { defineFixture } from '../../../../../component-fixtures/component-fixture'
import { ClaudePermissionRuleList } from './ClaudePermissionRuleList'

const save = async (): Promise<string | null> => null

export const lists = defineFixture({
  width: 640,
  render: () => (
    <div className="space-y-4 p-4">
      <ClaudePermissionRuleList
        list="allow"
        rules={['Bash(npm test:*)', 'Read(./src/**)', 'mcp__github']}
        onChange={save}
      />
      <ClaudePermissionRuleList list="ask" rules={[]} onChange={save} />
      <ClaudePermissionRuleList
        list="deny"
        rules={['Read(./.env)']}
        hiddenEntries={1}
        onChange={save}
      />
    </div>
  )
})

export const managed = defineFixture({
  width: 640,
  render: () => (
    <div className="p-4">
      <ClaudePermissionRuleList list="deny" rules={['WebFetch', 'Bash(curl:*)']} />
    </div>
  )
})
