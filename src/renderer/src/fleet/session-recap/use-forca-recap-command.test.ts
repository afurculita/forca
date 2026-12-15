// @vitest-environment happy-dom
import { cleanup, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { NativeChatResumeCommand } from '@/components/native-chat/composer/pickers/use-native-chat-resume-command'
import { useForcaRecapCommand, withForcaRecapRow } from './use-forca-recap-command'
import { registerSessionRecapNow } from './session-recap-now-registry'

afterEach(cleanup)

describe('withForcaRecapRow', () => {
  it("adds Forca's /recap when the agent has none", () => {
    const rows = withForcaRecapRow([{ name: 'compact' }])
    expect(rows.map((row) => row.name)).toEqual(['recap', 'compact'])
    expect(rows[0]?.orcaOwned).toBe(true)
  })

  it("leaves the agent's own /recap alone", () => {
    const own = [{ name: 'recap', description: 'Claude recap' }]
    expect(withForcaRecapRow(own)).toBe(own)
  })
})

function setup(sessionCommands?: { name: string; kind: 'command' }[]) {
  const base: NativeChatResumeCommand = {
    matchesDraft: vi.fn(() => false),
    consume: vi.fn(() => false),
    interceptPick: (pick) => pick
  }
  const editor = {
    textareaRef: { current: null },
    setDraft: vi.fn(),
    setCaret: vi.fn(),
    setActiveSuggestion: vi.fn()
  }
  const setNotice = vi.fn()
  const { result } = renderHook(() =>
    useForcaRecapCommand(base, {
      structuredTransport: { sessionId: 'chat-1', sessionCommands },
      editor,
      setNotice
    })
  )
  return { command: result.current, base, editor, setNotice }
}

describe('useForcaRecapCommand', () => {
  it('runs Recap now for a bare /recap and clears the draft', () => {
    const run = vi.fn(() => null)
    const stop = registerSessionRecapNow('chat-1', run)
    const { command, base, editor, setNotice } = setup([{ name: 'compact', kind: 'command' }])
    expect(command.matchesDraft('/recap ')).toBe(true)
    expect(command.consume('/recap')).toBe(true)
    expect(run).toHaveBeenCalledTimes(1)
    expect(editor.setDraft).toHaveBeenCalledWith('')
    expect(setNotice).toHaveBeenCalledWith(null)
    expect(base.consume).not.toHaveBeenCalled()
    stop()
  })

  it('keeps the draft and says why when there is nothing new', () => {
    const stop = registerSessionRecapNow('chat-1', () => 'Nothing new since the last recap.')
    const { command, editor, setNotice } = setup()
    expect(command.consume('/recap')).toBe(true)
    expect(setNotice).toHaveBeenCalledWith('Nothing new since the last recap.')
    expect(editor.setDraft).not.toHaveBeenCalled()
    stop()
  })

  it("hands /recap to an agent that has its own, and other drafts to Orca's commands", () => {
    const run = vi.fn(() => null)
    const stop = registerSessionRecapNow('chat-1', run)
    const { command, base } = setup([{ name: 'recap', kind: 'command' }])
    expect(command.consume('/recap')).toBe(false)
    expect(base.consume).toHaveBeenCalledWith('/recap')
    expect(run).not.toHaveBeenCalled()
    expect(setup().command.consume('/recap the auth work')).toBe(false)
    stop()
  })
})
