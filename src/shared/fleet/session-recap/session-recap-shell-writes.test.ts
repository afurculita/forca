import { describe, expect, it } from 'vitest'
import type { NativeChatMessage } from '../../native-chat/native-chat-types'
import { buildSessionRecapFacts } from './session-recap-facts'
import {
  pythonWrittenPaths,
  shellCommandText,
  shellWrittenPaths
} from './session-recap-shell-writes'

describe('shellWrittenPaths', () => {
  it('finds a heredoc written with cat, resolved against a cd', () => {
    const command = [
      "cd /repo && cat > src/new-file.ts <<'EOF'",
      '// a > b inside the body is not a redirect',
      'export const x = 1 > 0',
      'EOF'
    ].join('\n')
    expect(shellWrittenPaths(command)).toEqual(['/repo/src/new-file.ts'])
  })

  it('finds files a Python heredoc opens for writing through a variable', () => {
    const command = [
      "python3 -I - <<'EOF'",
      'p="src/main/rename.ts"',
      's=open(p).read()',
      "s=s.replace('a','b',1)",
      "open(p,'w').write(s)",
      'EOF'
    ].join('\n')
    expect(shellWrittenPaths(command)).toEqual(['src/main/rename.ts'])
  })

  it('reads Python -c code, Path.write_text and append mode', () => {
    expect(
      pythonWrittenPaths(
        "from pathlib import Path\nPath('a.txt').write_text('x')\nq = Path('b.md')\nq.write_text('y')\nopen('c.log', mode='a')"
      )
    ).toEqual(['c.log', 'a.txt', 'b.md'])
    expect(shellWrittenPaths(`python3 -c "open('out.json','w').write('{}')"`)).toEqual(['out.json'])
  })

  it('finds tee, sed -i and perl -i targets', () => {
    expect(shellWrittenPaths('echo hi | tee -a notes.md')).toEqual(['notes.md'])
    expect(shellWrittenPaths("sed -i '' 's/a/b/' one.ts two.ts")).toEqual(['one.ts', 'two.ts'])
    expect(shellWrittenPaths("sed -i 's/a/b/' gnu.ts")).toEqual(['gnu.ts'])
    expect(shellWrittenPaths("perl -pi -e 's/a/b/g' p.ts")).toEqual(['p.ts'])
  })

  it('finds appends and stderr files but not stream copies', () => {
    expect(shellWrittenPaths('echo x >> log.txt 2>&1')).toEqual(['log.txt'])
    expect(shellWrittenPaths('make 2> err.txt')).toEqual(['err.txt'])
  })

  it('skips reads, scratch files, quoted arrows and paths built at run time', () => {
    expect(shellWrittenPaths('grep -rn "a > b" src | head > /dev/null')).toEqual([])
    expect(shellWrittenPaths('git diff > /tmp/patch.diff')).toEqual([])
    expect(shellWrittenPaths('cat > "$OUT"')).toEqual([])
    expect(shellWrittenPaths("sed -n '1,20p' file.ts")).toEqual([])
    expect(shellWrittenPaths('cat <<< "x" > b.txt')).toEqual(['b.txt'])
  })

  it('drops relative paths after a cd it cannot follow', () => {
    expect(shellWrittenPaths('cd "$DIR" && echo x > a.txt')).toEqual([])
  })
})

describe('shellCommandText', () => {
  it('reads Claude, Codex and argv command shapes', () => {
    expect(shellCommandText({ command: 'ls' })).toBe('ls')
    expect(shellCommandText({ cmd: 'pwd' })).toBe('pwd')
    expect(shellCommandText({ command: ['bash', '-lc', 'echo x > y'] })).toBe('echo x > y')
    expect(shellCommandText({ file_path: 'x' })).toBeNull()
  })
})

describe('buildSessionRecapFacts with shell writes', () => {
  function message(id: string, blocks: NativeChatMessage['blocks']): NativeChatMessage {
    return { id, role: 'assistant', blocks, timestamp: 0, source: 'transcript' }
  }

  it('lists shell-written files once, merged with Edit calls on the same file', () => {
    const facts = buildSessionRecapFacts({
      messages: [
        message('a1', [
          {
            type: 'tool-call',
            name: 'Edit',
            callId: 'c1',
            input: { file_path: '/repo/src/a.ts', old_string: 'a', new_string: 'b' }
          },
          { type: 'tool-result', callId: 'c1', output: 'ok' }
        ]),
        message('a2', [
          {
            type: 'tool-call',
            name: 'Bash',
            callId: 'c2',
            input: { command: "sed -i '' 's/b/c/' src/a.ts && echo x > src/b.ts" }
          }
        ])
      ],
      subagents: [],
      now: null,
      working: false,
      partial: false,
      at: 0
    })
    expect(facts.files.map((file) => file.path)).toEqual(['/repo/src/a.ts', 'src/b.ts'])
    expect(facts.files[1]).toMatchObject({ added: 0, removed: 0, agents: ['main'] })
  })
})
