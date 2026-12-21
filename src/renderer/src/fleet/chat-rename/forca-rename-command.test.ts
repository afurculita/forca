import { describe, expect, it } from 'vitest'
import { renameCommandName, withForcaRenameRow } from './forca-rename-command'

describe('renameCommandName', () => {
  it('reads the name after /rename', () => {
    expect(renameCommandName('/rename Fix the login bug')).toBe('Fix the login bug')
    expect(renameCommandName('  /RENAME   Release notes  ')).toBe('Release notes')
  })

  it('gives an empty name for a bare /rename', () => {
    expect(renameCommandName('/rename')).toBe('')
    expect(renameCommandName('/rename   ')).toBe('')
  })

  it('ignores other drafts', () => {
    expect(renameCommandName('/renamex foo')).toBeNull()
    expect(renameCommandName('please /rename this')).toBeNull()
    expect(renameCommandName('/recap')).toBeNull()
  })
})

describe('withForcaRenameRow', () => {
  const copy = { description: 'Rename this chat', argumentHint: '<name>' }

  it('replaces the agent row with Forca row', () => {
    const rows = withForcaRenameRow(
      [
        { name: 'rename', description: 'Rename the current thread', opensInTerminal: true },
        { name: 'clear' }
      ],
      copy
    )
    expect(rows).toEqual([
      { name: 'clear' },
      { name: 'rename', description: 'Rename this chat', argumentHint: '<name>', orcaOwned: true }
    ])
  })
})
