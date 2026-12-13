import { defineFixture } from '../../component-fixtures/component-fixture'
import {
  DEFAULT_CHAT_NAMING_CONFIG,
  type ChatNamingApi,
  type ChatNamingConfig
} from '../../../../shared/fleet/chat-naming/chat-naming-style'
import { ChatNamingStyleSettings } from './ForcaChatNamingStyle'

const api = (config: ChatNamingConfig): ChatNamingApi => ({
  get: async () => config,
  set: async (next) => next
})

const repos = [
  { id: 'r1', path: '/work/forca', displayName: 'forca' },
  { id: 'r2', path: '/work/website', displayName: 'website' },
  { id: 'r3', path: '/work/notes', displayName: 'notes' }
]

export const defaults = defineFixture({
  width: 640,
  render: () => <ChatNamingStyleSettings api={api(DEFAULT_CHAT_NAMING_CONFIG)} repos={repos} />
})

export const shortWithProjects = defineFixture({
  width: 640,
  render: () => (
    <ChatNamingStyleSettings
      api={api({
        preset: 'short',
        renameAfterTurns: true,
        projects: { r2: { preset: 'emoji', renameAfterTurns: false } }
      })}
      repos={repos}
      defaultShowProjects
    />
  )
})
