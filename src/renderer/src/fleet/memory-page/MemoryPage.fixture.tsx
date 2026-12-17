import { defineFixture } from '../../component-fixtures/component-fixture'
import type { AgentMemoryOverview } from '../../../../shared/agent-memory/agent-memory-overview-types'
import { mergeAgentMemoryTopics } from '../../../../shared/agent-memory/agent-memory-topics'
import {
  projectKnowledgeFile,
  sortProjectKnowledge
} from '../../../../shared/agent-memory/agent-memory-project-knowledge'
import {
  knowledgeNoteMatch,
  knowledgeNoteTitle
} from '../../../../shared/agent-memory/agent-memory-knowledge'
import { MemoryPageBody } from './MemoryPage'
import { MemorySaveDecisionDialog } from './MemorySaveDecisionDialog'
import type { MemoryKnowledgeRpc, MemoryProjectKnowledgeRpc } from './memory-page-rpc'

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
    { key: 'project:forca', label: 'forca', text: project, repoFile: 'docs/knowledge/MEMORY.md' },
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
  private: { keep: true },
  current: 'project:forca',
  knowledge: [
    {
      name: 'release-checklist.md',
      title: 'Release checklist',
      updated: '2026-12-16T09:00:00Z',
      snippet: 'Run the full test suite'
    },
    {
      name: 'naming.md',
      title: 'Naming',
      updated: '2026-12-10T09:00:00Z',
      snippet: 'The app is called Forca. Use the short name in every new string.'
    }
  ]
}

const refresh = async (): Promise<void> => {}
const onYou = { kind: 'shelf', key: 'you' } as const

// You: the waiting fact, the add box, and the topics as cards.
export const youHome = defineFixture({
  width: 1200,
  render: () => <MemoryPageBody overview={overview} refresh={refresh} initialView={onYou} />
})

// A topic open in the column beside the cards: facts with their kind, and when agents read it.
export const topicOpen = defineFixture({
  width: 1200,
  render: () => (
    <MemoryPageBody
      overview={overview}
      refresh={refresh}
      initialView={{ ...onYou, topic: 'tools-setup' }}
    />
  )
})

// A narrow window: the open topic takes the place of the cards, with a way back to all topics.
export const topicOpenNarrow = defineFixture({
  width: 860,
  render: () => (
    <MemoryPageBody
      overview={overview}
      refresh={refresh}
      initialView={{ ...onYou, topic: 'tools-setup' }}
    />
  )
})

// A private topic: kept on this Mac only, so it has no loading choice.
export const privateTopicOpen = defineFixture({
  width: 1200,
  render: () => (
    <MemoryPageBody
      overview={overview}
      refresh={refresh}
      initialView={{ ...onYou, topic: 'health' }}
    />
  )
})

// The project in use, as the page opens from its workspace: every kind, facts in full.
export const projectInUse = defineFixture({
  width: 1200,
  render: () => <MemoryPageBody overview={overview} refresh={refresh} />
})

// A project with nothing yet still shows where each kind of fact goes.
export const emptyProject = defineFixture({
  width: 1200,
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

const notes: Record<string, string> = {
  'release-checklist.md':
    '# Release checklist\n\nBefore any release, in this order.\n\n## Build\n\n- Run the full test suite\n- Build for Mac and Linux\n\n## Ship\n\n- Write the release notes in plain English\n',
  'naming.md': '# Naming\n\nThe app is called Forca. Use the short name in every new string.\n'
}
const knowledgeRpc: MemoryKnowledgeRpc = {
  list: async () => overview.knowledge ?? [],
  search: async (query) =>
    Object.entries(notes).flatMap(([name, text]) => {
      const found = knowledgeNoteMatch(text, query.split(/\s+/))
      return found === null ? [] : [{ name, title: knowledgeNoteTitle(name, text), line: found }]
    }),
  read: async (name) => notes[name] ?? '',
  write: async (note) => note.name ?? 'new.md',
  remove: async () => undefined
}

const repoFiles: Record<string, string> = {
  'docs/knowledge/decisions/2026-12-15-gbrain-for-memory.md':
    '---\nstatus: current\ndate: 2026-12-15\n---\n# GBrain is the local memory layer\n\nWe use GBrain for local recall. Mem0 and Cognee stay optional.\n',
  'docs/knowledge/decisions/2026-11-02-sqlite-for-memory.md':
    '---\nstatus: replaced\ndate: 2026-11-02\nreplaced_by: 2026-12-15-gbrain-for-memory.md\n---\n# SQLite for memory\n',
  'docs/knowledge/specs/shared-memory.md':
    '# One memory shared by every agent\n\n## The goal\n\nEvery agent the person runs reads the same notes.\n'
}
const projectKnowledgeRpc: MemoryProjectKnowledgeRpc = {
  list: async () => ({
    folder: 'docs/knowledge',
    onThisMachine: true,
    files: sortProjectKnowledge(
      Object.entries(repoFiles).map(([path, text]) =>
        projectKnowledgeFile(path, text, '2026-12-16T09:00:00.000Z')
      )
    )
  }),
  read: async (_scopeKey, path) => repoFiles[path] ?? '',
  saveDecision: async (_scopeKey, decision) => `docs/knowledge/decisions/${decision.date}-saved.md`,
  setFolder: async (_scopeKey, folder) => folder
}

// Save as decision file, open on a project decision: the path it will get, and its text.
export const saveDecision = defineFixture({
  width: 900,
  render: () => (
    <MemorySaveDecisionDialog
      scopeKey="project:forca"
      fact={{
        text: 'Decided: GBrain is the local memory layer; Mem0 and Cognee stay optional',
        words: 'GBrain is the local memory layer',
        date: '2026-12-13',
        source: 'Claude chat "memory layers"'
      }}
      onClose={() => undefined}
      onSaved={() => undefined}
      refresh={refresh}
      rpc={projectKnowledgeRpc}
    />
  )
})

// The project in use with its knowledge base: decisions first, a replaced one faded.
export const projectKnowledge = defineFixture({
  width: 1200,
  render: () => (
    <MemoryPageBody
      overview={overview}
      refresh={refresh}
      projectKnowledgeRpc={projectKnowledgeRpc}
    />
  )
})

// General notes, one open: read as a document, with Edit.
export const generalNotes = defineFixture({
  width: 1200,
  render: () => (
    <MemoryPageBody
      overview={overview}
      refresh={refresh}
      initialView={{ kind: 'notes', note: 'release-checklist.md' }}
      knowledgeRpc={knowledgeRpc}
    />
  )
})

// Search: facts from every shelf and notes by their full text, the words marked.
export const search = defineFixture({
  width: 1200,
  render: () => (
    <MemoryPageBody
      overview={overview}
      refresh={refresh}
      initialQuery="release"
      knowledgeRpc={knowledgeRpc}
    />
  )
})

const line = (text: string) => ({ line: text, after: null })
const at = new Date(2026, 11, 16, 9, 12).getTime()

// History: a timeline by day, with Undo.
export const history = defineFixture({
  width: 1200,
  render: () => (
    <MemoryPageBody
      overview={overview}
      refresh={refresh}
      initialView={{ kind: 'history' }}
      historyLoad={async () => [
        {
          id: 'a',
          at,
          scope: 'project:forca',
          by: { kind: 'tidy-up' },
          author: 'nightly review',
          chat: null,
          undoable: true,
          change: {
            added: [line('- 2026-12-16 Lesson: cp is aliased to cp -i; use \\cp -f')],
            removed: []
          }
        },
        {
          id: 'c',
          at: at - 3_600_000,
          scope: 'you',
          by: { kind: 'tidy-up' },
          author: 'Codex chat "garden"',
          chat: null,
          undoable: true,
          newTopic: { id: 'garden', name: 'Garden' },
          change: {
            added: [line('- 2026-12-16 Fact: Grows tomatoes on the balcony · topic: garden')],
            removed: []
          }
        },
        {
          id: 'b',
          at: at - 86_400_000,
          scope: 'you',
          by: { kind: 'tidy-up' },
          author: 'Claude chat "LinkedIn"',
          chat: null,
          undoable: true,
          change: {
            added: [
              line('- 2026-12-15 Rule: Ask recruiters for the full job description · topic: career')
            ],
            removed: [line('- 2026-12-10 Rule: Ask recruiters for the JD')]
          }
        }
      ]}
    />
  )
})

const importRpc = {
  find: async () => [
    {
      path: '/Users/sam/.claude/CLAUDE.md',
      shown: '~/.claude/CLAUDE.md',
      scopeKey: 'you',
      scopeLabel: 'You',
      lines: 18
    },
    {
      path: '/Users/sam/code/garden-app/AGENTS.md',
      shown: '~/code/garden-app/AGENTS.md',
      scopeKey: 'project:garden-app',
      scopeLabel: 'garden-app',
      lines: 7
    }
  ],
  files: async () => ({ files: 2, queued: 21, skipped: 4 }),
  file: async () => ({ files: 1, queued: 3, skipped: 0 }),
  paste: async () => ({ files: 1, queued: 12, skipped: 1 }),
  claude: async () => ({ files: 6, queued: 24, skipped: 2 })
}

// Import: Claude's export and the instruction files found on this computer.
export const importFiles = defineFixture({
  width: 1200,
  render: () => (
    <MemoryPageBody
      overview={overview}
      refresh={refresh}
      initialView={{ kind: 'import' }}
      importRpc={importRpc}
    />
  )
})
