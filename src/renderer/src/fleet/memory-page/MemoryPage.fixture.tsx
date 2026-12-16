import { defineFixture } from '../../component-fixtures/component-fixture'
import type { AgentMemoryOverview } from '../../../../shared/agent-memory/agent-memory-overview-types'
import { mergeAgentMemoryTopics } from '../../../../shared/agent-memory/agent-memory-topics'
import { MemoryPageBody } from './MemoryPage'
import { MemoryKnowledge } from './MemoryKnowledge'
import type { MemoryKnowledgeRpc } from './memory-page-rpc'

const you = [
  '# Memory',
  '',
  '- 2026-12-15 Rule: Commit or push only when asked · topic: rules · from: Claude chat "release"',
  '- 2026-12-15 Prefers: Simple English, short sentences · topic: working-style',
  '- 2026-12-14 Fact: Agent shells get plain gh; the op alias needs a TTY · topic: tools-setup · from: Codex chat "git"',
  '- 2026-12-14 Fact: In zsh, pass several paths as an array · topic: tools-setup · from: nightly review',
  '- 2026-12-13 Fact: Solo developer building a desktop app for agents · topic: profile',
  '- 2026-12-10 Rule: Ask recruiters for the full job description before a call · topic: career',
  '- 2026-08-19 Fact: Trains for trail marathons · topic: life',
  '- 2026-07-11 Fact: Reads mostly history and science · topic: reading',
  '- 2026-06-02 Fact: Allergic to penicillin · topic: health'
].join('\n')

const project = [
  '- 2026-12-15 Lesson: Run pnpm install --offline in a temp worktree; do not symlink node_modules',
  '- 2026-12-15 Fact: Plans live in the Tasks page, project "forca"',
  '- 2026-12-14 Rule: Format with oxfmt and lint with oxlint',
  '- 2026-12-13 Decided: GBrain is the local memory layer'
].join('\n')

const overview: AgentMemoryOverview = {
  scopes: [
    { key: 'you', label: 'You', text: you },
    { key: 'project:forca', label: 'forca', text: project },
    {
      key: 'project:site',
      label: 'site',
      text: '- 2026-11-02 Lesson: Measure with Lighthouse first'
    }
  ],
  inbox: [
    {
      number: 1,
      scopeKey: 'you',
      date: '2026-12-15',
      text: 'Prefers: dark mode',
      source: 'Claude chat'
    }
  ],
  reflect: null,
  sync: {
    remote: null,
    lastSyncAt: null,
    lastError: null,
    reflectHost: null,
    reflectsHere: true,
    thisMachine: 'mac'
  },
  topics: mergeAgentMemoryTopics([{ id: 'reading', name: 'Reading', about: 'Reading habits' }]),
  private: { keep: true }
}

const refresh = async (): Promise<void> => {}

// You: the starter topics, one row each, plus a topic an agent added (Reading).
export const topics = defineFixture({
  width: 1100,
  render: () => <MemoryPageBody overview={overview} refresh={refresh} />
})

// A private topic open: kept on this Mac only, so it has no loading choice.
export const privateTopicOpen = defineFixture({
  width: 1100,
  render: () => <MemoryPageBody overview={overview} refresh={refresh} initialTopic="health" />
})

// One topic open: its facts, the add box and when agents read it.
export const topicOpen = defineFixture({
  width: 1100,
  render: () => <MemoryPageBody overview={overview} refresh={refresh} initialTopic="tools-setup" />
})

const notes: Record<string, string> = {
  'release-checklist.md':
    '# Release checklist\n\n- Run the full test suite\n- Build for Mac and Linux\n- Write the release notes in plain English\n',
  'naming.md': '# Naming\n\nThe app is called Forca. Use the short name in every new string.\n'
}
const knowledgeRpc: MemoryKnowledgeRpc = {
  list: async () => [
    { name: 'release-checklist.md', title: 'Release checklist', updated: '2026-12-16T09:00:00Z' },
    { name: 'naming.md', title: 'Naming', updated: '2026-12-10T09:00:00Z' }
  ],
  read: async (name) => notes[name] ?? '',
  write: async (note) => note.name ?? 'new.md',
  remove: async () => undefined
}

// The Knowledge tab: general notes on the left; pick one to read it.
export const knowledgeTab = defineFixture({
  width: 1100,
  render: () => (
    <MemoryPageBody
      overview={overview}
      refresh={refresh}
      initialTab="knowledge"
      knowledge={<MemoryKnowledge rpc={knowledgeRpc} />}
    />
  )
})

// Opened from a project's workspace: that project's shelf, empty, shows where facts go.
export const emptyProject = defineFixture({
  width: 1100,
  render: () => (
    <MemoryPageBody
      overview={{
        ...overview,
        scopes: [...overview.scopes, { key: 'project:new', label: 'new-app', text: '' }],
        current: 'project:new'
      }}
      refresh={refresh}
    />
  )
})
