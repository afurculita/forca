import { describe, expect, it } from 'vitest'
import {
  applyMemoryFileEdit,
  memoryFileChanges,
  memoryFileNumbered,
  memoryFileScope,
  parseMemoryFileCommand
} from './agent-memory-file-commands'

const FILE = [
  '# Memory',
  '',
  '<!-- One line per fact. -->',
  '- 2026-12-01 Prefers pnpm · from: Claude',
  '- 2026-12-02 Deploys go through Cloudflare'
].join('\n')

describe('memory file commands', () => {
  it('names the two files and the folder', () => {
    expect(memoryFileScope('/memories/you.md')).toBe('you')
    expect(memoryFileScope('/memories/project.md')).toBe('project')
    expect(memoryFileScope('/memories/')).toBeNull()
    expect(memoryFileScope('/memories/other.md')).toBeUndefined()
  })

  it('reads arguments as one command, or says what is missing', () => {
    expect(parseMemoryFileCommand({ command: 'view', path: '/memories' })).toEqual({
      command: 'view',
      path: '/memories',
      view_range: undefined
    })
    expect(parseMemoryFileCommand({ command: 'insert', path: '/memories/you.md' })).toContain(
      'Missing'
    )
    expect(parseMemoryFileCommand({ command: 'chmod' })).toContain('command must be')
  })

  it('numbers lines from 1 and keeps to the range', () => {
    expect(memoryFileNumbered('a\nb\nc', [2, -1])).toBe('     2\tb\n     3\tc')
  })

  it('applies str_replace only to one match, and insert after a line', () => {
    const replaced = applyMemoryFileEdit(FILE, {
      command: 'str_replace',
      path: '/memories/you.md',
      old_str: 'pnpm',
      new_str: 'bun'
    })
    expect(replaced).toContain('Prefers bun')
    const twice = applyMemoryFileEdit('a x\nb x', {
      command: 'str_replace',
      path: '/memories/you.md',
      old_str: 'x',
      new_str: 'y'
    })
    expect(twice).toBeInstanceOf(Error)
    expect(
      applyMemoryFileEdit('a\nb', {
        command: 'insert',
        path: '/memories/you.md',
        insert_line: 1,
        insert_text: '- c\n'
      })
    ).toBe('a\n- c\nb')
    expect(
      applyMemoryFileEdit(FILE, { command: 'delete', path: '/memories/you.md' })
    ).toBeInstanceOf(Error)
  })

  it('turns an edit into replace, forget and add, fact by fact', () => {
    const after = FILE.replace('Prefers pnpm', 'Prefers bun').replace(
      '- 2026-12-02 Deploys go through Cloudflare',
      '- Uses Neon\n- Uses Fly'
    )
    expect(memoryFileChanges(FILE, after)).toEqual({
      replaced: [
        { from: 'Prefers pnpm', to: 'Prefers bun' },
        { from: 'Deploys go through Cloudflare', to: 'Uses Neon' }
      ],
      forgotten: [],
      added: ['Uses Fly']
    })
    expect(
      memoryFileChanges(FILE, FILE.replace('- 2026-12-02 Deploys go through Cloudflare', ''))
    ).toEqual({ replaced: [], forgotten: ['Deploys go through Cloudflare'], added: [] })
    // The date and source Orca wrote don't count as a change.
    expect(memoryFileChanges(FILE, FILE.replace(' · from: Claude', ''))).toEqual({
      replaced: [],
      forgotten: [],
      added: []
    })
  })
})
