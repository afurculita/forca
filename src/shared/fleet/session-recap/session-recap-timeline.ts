// Forca fork: the recap panel's timeline. One group per prompt of yours, with the steps the agents
// took for it (tool calls, subagents started and finished) and the agent's last reply. No model.
import type { NativeChatMessage } from '../../native-chat/native-chat-types'
import { sessionRecapToolLine } from './session-recap-events'
import { SESSION_RECAP_MAIN_AGENT } from './session-recap-types'

const PROMPT_MAX = 160
const REPLY_MAX = 200
/** A turn keeps its newest steps; older ones collapse into a count. */
const STEPS_MAX = 40

export type SessionRecapStepKind = 'tool' | 'subagent' | 'reply'

export type SessionRecapStep = {
  /** Stable within the chat: the message id plus the block. */
  id: string
  at: number | null
  /** `main`, or the subagent's id. */
  agent: string
  kind: SessionRecapStepKind
  text: string
}

export type SessionRecapTurn = {
  /** The prompt's message id; `start` for steps before the first loaded prompt. */
  id: string
  /** The prompt that started it; empty for steps before the first loaded prompt. */
  prompt: string
  at: number | null
  steps: SessionRecapStep[]
  /** Older steps left out to keep the list short. */
  hidden: number
}

function clip(text: string, max: number): string {
  const flat = text.replace(/\s+/g, ' ').trim()
  return flat.length > max ? `${flat.slice(0, max - 1)}…` : flat
}

function textOf(message: NativeChatMessage): string {
  return message.blocks
    .flatMap((block) => (block.type === 'text' ? [block.text] : []))
    .join(' ')
    .trim()
}

type Draft = SessionRecapTurn & { reply: SessionRecapStep | null; started: Set<string> }

function newTurn(id: string, prompt: string, at: number | null): Draft {
  return { id, prompt, at, steps: [], hidden: 0, reply: null, started: new Set() }
}

function addSteps(turn: Draft, message: NativeChatMessage): void {
  const agent = message.agentId ?? SESSION_RECAP_MAIN_AGENT
  const at = message.timestamp
  for (const [index, block] of message.blocks.entries()) {
    const id = `${message.id}:${index}`
    if (block.type === 'tool-call') {
      turn.steps.push({
        id,
        at,
        agent,
        kind: 'tool',
        text: sessionRecapToolLine(block.name, block.input)
      })
    } else if (block.type === 'subagent-group') {
      for (const child of block.agents) {
        if (!turn.started.has(child.id)) {
          turn.started.add(child.id)
          turn.steps.push({
            id: `${id}:${child.id}`,
            at,
            agent: child.id,
            kind: 'subagent',
            text: child.label
          })
        }
      }
    }
  }
  const said = message.role === 'assistant' && !message.agentId ? textOf(message) : ''
  if (said) {
    turn.reply = {
      id: `${message.id}:reply`,
      at,
      agent,
      kind: 'reply',
      text: clip(said, REPLY_MAX)
    }
  }
}

function finish(turn: Draft): SessionRecapTurn {
  const steps = turn.reply ? [...turn.steps, turn.reply] : turn.steps
  const hidden = Math.max(0, steps.length - STEPS_MAX)
  return { id: turn.id, prompt: turn.prompt, at: turn.at, steps: steps.slice(hidden), hidden }
}

export function buildSessionRecapTimeline(
  messages: readonly NativeChatMessage[]
): SessionRecapTurn[] {
  const turns: Draft[] = []
  let current: Draft | null = null
  for (const message of messages) {
    if (message.role === 'user' && !message.agentId) {
      const said = textOf(message)
      if (said) {
        current = newTurn(message.id, clip(said, PROMPT_MAX), message.timestamp)
        turns.push(current)
      }
      continue
    }
    if (!current) {
      current = newTurn('start', '', message.timestamp)
      turns.push(current)
    }
    addSteps(current, message)
  }
  return turns.map(finish)
}
