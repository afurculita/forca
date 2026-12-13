import { describe, expect, it } from 'vitest'
import { agentJournalItemKey } from '../../agent-session/journal/agent-session-journal-item-key'
import { parseSeatbeltDenial, seatbeltDenialText, sessionIdOfDenialRow } from './seatbelt-denials'

const event = (eventMessage: string) =>
  JSON.stringify({ messageType: 'Error', processImagePath: '/kernel', eventMessage })

describe('Seatbelt denials', () => {
  it('reads a chat agent’s file denial from a real `log stream` line', () => {
    const denial = parseSeatbeltDenial(
      event('Sandbox: bash(80196) deny(1) file-write-create /Users/ada/.zshrc\nFORCA_SBX_chat-1')
    )
    expect(denial).toEqual({
      sessionId: 'chat-1',
      process: 'bash',
      action: 'write',
      path: '/Users/ada/.zshrc'
    })
    expect(denial && seatbeltDenialText(denial, '/Users/ada')).toBe(
      'Sandbox blocked writing to `~/.zshrc` (bash)'
    )
    expect(
      parseSeatbeltDenial(
        event(
          '1 duplicate report for Sandbox: ls(9) deny(1) file-read-data /Users/ada/.ssh\nFORCA_SBX_c2'
        )
      )?.action
    ).toBe('read')
  })

  it('ignores terminals, other apps, non-file denials and broken lines', () => {
    expect(
      parseSeatbeltDenial(event('Sandbox: sh(1) deny(1) file-write-create /x\nFORCA_SBX_terminal'))
    ).toBeNull()
    expect(
      parseSeatbeltDenial(event('Sandbox: sh(1) deny(1) file-write-create /x\nOTHER'))
    ).toBeNull()
    expect(
      parseSeatbeltDenial(
        event('Sandbox: git(1) deny(1) mach-lookup com.apple.diagnosticd\nFORCA_SBX_c')
      )
    ).toBeNull()
    expect(parseSeatbeltDenial('not json')).toBeNull()
  })

  it('finds the chat from the denial row’s transcript id', () => {
    const rowId = agentJournalItemKey({
      provider: 'orca',
      clientMessageId: 'fleet-sandbox-denial:chat-1:2f1e'
    })
    expect(sessionIdOfDenialRow(rowId)).toBe('chat-1')
    expect(sessionIdOfDenialRow('orca:agent-rule%3Ax')).toBeNull()
  })
})
