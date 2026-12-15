import { describe, expect, it } from 'vitest'
import type { NativeChatMessage } from '../../native-chat/native-chat-types'
import { buildSessionRecapTimeline } from './session-recap-timeline'
import { buildSessionRecapFacts } from './session-recap-facts'
import { buildSessionRecapCatchUpPrompt } from './session-recap-prompt'

function message(id: string, fields: Partial<NativeChatMessage>): NativeChatMessage {
  return { id, role: 'assistant', blocks: [], timestamp: 1000, source: 'transcript', ...fields }
}

const bash = (command: string) => ({
  type: 'tool-call' as const,
  name: 'Bash',
  input: { command }
})

const MESSAGES: NativeChatMessage[] = [
  message('a0', { blocks: [bash('ls')] }),
  message('u1', {
    role: 'user',
    blocks: [{ type: 'text', text: 'Fix the loop' }],
    timestamp: 2000
  }),
  message('a1', {
    blocks: [
      bash('pnpm test'),
      {
        type: 'subagent-group',
        groupId: 'g',
        agents: [{ id: 'sub-1', label: 'Write tests', state: 'working' }]
      }
    ]
  }),
  message('a2', {
    blocks: [
      {
        type: 'subagent-group',
        groupId: 'g',
        agents: [{ id: 'sub-1', label: 'Write tests', state: 'completed' }]
      }
    ]
  }),
  message('s1', { agentId: 'sub-1', parentAgentId: 'sub-0', blocks: [bash('vitest')] }),
  message('a3', { blocks: [{ type: 'text', text: 'Done.' }] }),
  message('u2', { role: 'user', blocks: [{ type: 'text', text: 'Thanks' }] })
]

describe('buildSessionRecapTimeline', () => {
  it('groups steps under each prompt, starts each subagent once and ends with the reply', () => {
    const turns = buildSessionRecapTimeline(MESSAGES)
    expect(turns.map((turn) => turn.prompt)).toEqual(['', 'Fix the loop', 'Thanks'])
    expect(turns[0].steps.map((step) => step.text)).toEqual(['Bash: ls'])
    expect(turns[1].steps.map((step) => [step.kind, step.agent, step.text])).toEqual([
      ['tool', 'main', 'Bash: pnpm test'],
      ['subagent', 'sub-1', 'Write tests'],
      ['tool', 'sub-1', 'Bash: vitest'],
      ['reply', 'main', 'Done.']
    ])
    expect(turns[1].at).toBe(2000)
    expect(turns[2].steps).toEqual([])
  })

  it('keeps a long turn to its newest steps', () => {
    const many = Array.from({ length: 45 }, (_, i) =>
      message(`m${i}`, { blocks: [bash(`step ${i}`)] })
    )
    const [turn] = buildSessionRecapTimeline(many)
    expect(turn.hidden).toBe(5)
    expect(turn.steps[0].text).toBe('Bash: step 5')
  })
})

describe('session recap parents and catch-up', () => {
  it('names the subagent that started each subagent', () => {
    const facts = buildSessionRecapFacts({
      messages: MESSAGES,
      subagents: [{ id: 'sub-1', label: 'Write tests', state: 'working' }],
      now: null,
      working: true,
      partial: false,
      at: 0
    })
    expect(facts.agents[0].parent).toBe('sub-0')
  })

  it('asks only about what happened while away', () => {
    const facts = buildSessionRecapFacts({
      messages: [],
      subagents: [],
      now: null,
      working: false,
      partial: false,
      at: 0
    })
    const prompt = buildSessionRecapCatchUpPrompt({ events: 'TOOL Bash: ls', facts })
    expect(prompt).toContain('<events_while_away>\nTOOL Bash: ls\n</events_while_away>')
    expect(prompt).toContain(
      '{"headline": string, "goal": string | null, "done": string[], "problems": string[]}'
    )
  })
})
