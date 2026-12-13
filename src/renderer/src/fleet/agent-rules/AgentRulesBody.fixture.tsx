import { defineFixture } from '../../component-fixtures/component-fixture'
import { AgentRulesBody } from './AgentRulesBody'

const save = async (): Promise<string | null> => null
const importClaude = async (): Promise<string> => 'Copied 3 rules from Claude.'

export const lists = defineFixture({
  width: 640,
  render: () => (
    <div className="p-4">
      <AgentRulesBody
        rules={{
          allow: ['Bash(pnpm test:*)', 'Edit(src/**)', 'mcp__linear'],
          ask: ['Bash(git push:*)'],
          deny: ['Bash(rm -rf:*)', 'Read(.env)']
        }}
        saving={false}
        onChange={save}
        onImport={importClaude}
      />
    </div>
  )
})

export const empty = defineFixture({
  width: 640,
  render: () => (
    <div className="p-4">
      <AgentRulesBody
        rules={{ allow: [], ask: [], deny: [] }}
        saving={false}
        onChange={save}
        onImport={importClaude}
      />
    </div>
  )
})
