import { describe, expect, it } from 'vitest'
import type { NativeChatMessage } from '../../native-chat/native-chat-types'
import { buildSessionRecapEvents } from './session-recap-events'
import { buildSessionRecapFacts, sameSessionRecapFacts } from './session-recap-facts'
import { buildSessionRecapPrompt, parseSessionRecapAnswer } from './session-recap-prompt'
import { sessionRecapShownPath } from './session-recap-text'

function message(id: string, fields: Partial<NativeChatMessage>): NativeChatMessage {
  return { id, role: 'assistant', blocks: [], timestamp: 0, source: 'transcript', ...fields }
}

let calls = 0
function edit(path: string): NativeChatMessage['blocks'] {
  const callId = `call-${++calls}`
  return [
    {
      type: 'tool-call',
      name: 'Edit',
      callId,
      input: { file_path: path, old_string: 'a', new_string: 'b\nc' }
    },
    { type: 'tool-result', callId, output: 'ok' }
  ]
}

const MESSAGES: NativeChatMessage[] = [
  message('u1', { role: 'user', blocks: [{ type: 'text', text: 'Fix the login loop' }] }),
  message('a1', {
    blocks: [{ type: 'text', text: 'Looking.' }, ...edit('/repo/src/auth.ts')]
  }),
  message('s1', { agentId: 'agent-test-1', blocks: edit('/repo/src/auth.test.ts') }),
  message('a2', {
    blocks: [
      {
        type: 'subagent-group',
        groupId: 'g1',
        agents: [
          {
            id: 'agent-test-1',
            label: 'Write tests',
            state: 'completed',
            agentType: 'general-purpose',
            lastMessage: 'Added one test.'
          }
        ]
      },
      { type: 'text', text: 'Fixed it.' }
    ]
  })
]

describe('buildSessionRecapFacts', () => {
  it('counts every file in the chat and who changed it', () => {
    const facts = buildSessionRecapFacts({
      messages: MESSAGES,
      subagents: [
        { id: 'agent-test-1', label: 'Write tests', state: 'completed', agentType: 'Explore' }
      ],
      now: '  Running tests  ',
      working: true,
      partial: false,
      at: 1
    })
    expect(facts.files.map((f) => [f.path, f.agents])).toEqual([
      ['/repo/src/auth.ts', ['main']],
      ['/repo/src/auth.test.ts', ['agent-test-1']]
    ])
    expect(facts.added).toBe(facts.files.reduce((sum, f) => sum + f.added, 0))
    expect(facts.added).toBeGreaterThan(0)
    expect(facts.agents).toEqual([
      { id: 'agent-test-1', name: 'Explore', job: 'Write tests', state: 'done' }
    ])
    expect(facts.now).toBe('Running tests')
  })

  it('treats facts that differ only in time as the same', () => {
    const base = { messages: MESSAGES, subagents: [], now: null, working: false, partial: false }
    const left = buildSessionRecapFacts({ ...base, at: 1 })
    expect(sameSessionRecapFacts(left, buildSessionRecapFacts({ ...base, at: 2 }))).toBe(true)
    expect(
      sameSessionRecapFacts(left, buildSessionRecapFacts({ ...base, working: true, at: 2 }))
    ).toBe(false)
  })
})

describe('buildSessionRecapEvents', () => {
  it('lists prompts, tool targets, subagents and replies', () => {
    const events = buildSessionRecapEvents(MESSAGES)
    expect(events.text.split('\n')).toEqual([
      'USER: Fix the login loop',
      'TOOL Edit: /repo/src/auth.ts',
      'AGENT SAID: Looking.',
      '[subagent agent-te] TOOL Edit: /repo/src/auth.test.ts',
      'SUBAGENT general-purpose "Write tests" is completed: Added one test.',
      'AGENT SAID: Fixed it.'
    ])
    expect(events.cursor).toBe('a2')
  })

  it('sends only what came after the cursor, and everything when the cursor is gone', () => {
    expect(buildSessionRecapEvents(MESSAGES, 's1').text.split('\n')).toHaveLength(2)
    expect(buildSessionRecapEvents(MESSAGES, 'a2').text).toBe('')
    expect(buildSessionRecapEvents(MESSAGES, 'gone').text.split('\n')).toHaveLength(6)
  })
})

describe('session recap prompt and answer', () => {
  it('puts the facts, the last recap and the new events in the prompt', () => {
    const facts = buildSessionRecapFacts({
      messages: MESSAGES,
      subagents: [],
      now: null,
      working: false,
      partial: false,
      at: 1
    })
    const prompt = buildSessionRecapPrompt({ events: 'USER: hi', facts })
    expect(prompt).toContain('/repo/src/auth.ts (+')
    expect(prompt).toContain('This is the first recap')
    expect(prompt).toContain('<new_events>\nUSER: hi\n</new_events>')
  })

  it('reads the JSON answer, past fences and chatter', () => {
    const raw =
      'Here:\n```json\n{"headline":" Fixed  it. ","done":["One", 3, ""],"now":null,"needsYou":"Pick A or B?"}\n```'
    expect(parseSessionRecapAnswer(raw)).toEqual({
      headline: 'Fixed it.',
      goal: null,
      done: ['One'],
      problems: [],
      now: null,
      needsYou: 'Pick A or B?'
    })
  })

  it('refuses answers that are not the JSON asked for', () => {
    expect(parseSessionRecapAnswer('All done!')).toBeNull()
    expect(parseSessionRecapAnswer('{"done":[]}')).toBeNull()
    expect(parseSessionRecapAnswer('{broken')).toBeNull()
  })
})

describe('sessionRecapShownPath', () => {
  it('shows paths inside the chat folder from that folder', () => {
    expect(sessionRecapShownPath('/w/repo/src/a.ts', '/w/repo')).toBe('src/a.ts')
  })

  it('shows the home folder as ~ for paths outside the chat folder', () => {
    expect(sessionRecapShownPath('/Users/me/dev/other/src/a.ts', '/w/repo')).toBe(
      '~/dev/other/src/a.ts'
    )
    expect(sessionRecapShownPath('/home/me/x.ts', null)).toBe('~/x.ts')
    expect(sessionRecapShownPath('/tmp/x.ts', null)).toBe('/tmp/x.ts')
  })
})
