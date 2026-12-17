import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { curlCommand, curlHeaders, shellQuote } from './curl-command'

const TRICKY = [
  'plain',
  '',
  "it's",
  "''",
  '"double"',
  '$HOME and ${PATH}',
  '`whoami`',
  '$(rm -rf /)',
  'back\\slash',
  'line one\nline two',
  'tab\there\r\n',
  'mix \'q\' "d" $x `y`\n\\n',
  'bell\u0007 and del\u007f',
  'ünïcödé ✓ 🐙',
  '*.js ? [a] ~ ! # ; & | < > ( ) { }'
]

const shells = ['bash', 'zsh'].filter((shell) =>
  ['/bin', '/usr/bin', '/usr/local/bin', '/opt/homebrew/bin'].some((dir) =>
    existsSync(`${dir}/${shell}`)
  )
)

/** What `shell` reads back from the quoted word: it must be the text itself, nothing run. */
function readBack(shell: string, word: string): string {
  return execFileSync(shell, ['-c', `printf '%s' ${word}`], { encoding: 'utf8' })
}

describe('shellQuote', () => {
  it('keeps plain text in single quotes, with $ and backticks literal', () => {
    expect(shellQuote('a b')).toBe("'a b'")
    expect(shellQuote("it's")).toBe("'it'\\''s'")
    expect(shellQuote('$HOME `id`')).toBe("'$HOME `id`'")
  })

  it('writes line breaks and control characters as $-quoted escapes on one line', () => {
    expect(shellQuote('a\nb')).toBe("$'a\\nb'")
    expect(shellQuote("it's\n\\")).toBe("$'it\\'s\\n\\\\'")
    expect(shellQuote('\u0007')).toBe("$'\\x07'")
    for (const value of TRICKY) {
      expect(shellQuote(value)).not.toMatch(/[\n\r]/)
    }
  })

  it.each(shells)('reads back exactly in %s', (shell) => {
    for (const value of TRICKY) {
      expect(readBack(shell, shellQuote(value))).toBe(value)
    }
  })
})

describe('curlCommand', () => {
  const request = {
    method: 'POST',
    url: 'http://localhost:3000/api/cart?id=3&x=$y',
    headers: [
      { name: 'Content-Type', value: 'application/json' },
      { name: 'Cookie', value: 'sid=secret' },
      { name: 'Authorization', value: 'Bearer abc' },
      { name: ':authority', value: 'localhost:3000' },
      { name: 'Host', value: 'localhost:3000' },
      { name: 'Accept-Encoding', value: 'gzip' }
    ],
    body: '{"name":"O\'Brien","note":"line\\nbreak $5 `x`"}'
  }

  it('leaves out secrets and headers curl sets, unless secrets are asked for', () => {
    expect(curlHeaders(request.headers, false).map((h) => h.name)).toEqual(['Content-Type'])
    expect(curlHeaders(request.headers, true).map((h) => h.name)).toEqual([
      'Content-Type',
      'Cookie',
      'Authorization'
    ])
  })

  it('builds one line with method, headers and body', () => {
    expect(curlCommand(request, { includeSecrets: false, multiline: false })).toBe(
      `curl 'http://localhost:3000/api/cart?id=3&x=$y' -H 'Content-Type: application/json' --data-raw '{"name":"O'\\''Brien","note":"line\\nbreak $5 \`x\`"}' --compressed`
    )
  })

  it('says the method only when curl would not guess it', () => {
    const get = { method: 'GET', url: 'http://x.test/', headers: [], body: null }
    const options = { includeSecrets: false, multiline: false }
    expect(curlCommand(get, options)).toBe("curl 'http://x.test/'")
    expect(curlCommand({ ...get, method: 'DELETE' }, options)).toBe(
      "curl 'http://x.test/' -X 'DELETE'"
    )
    expect(curlCommand({ ...get, method: 'POST' }, options)).toBe("curl 'http://x.test/' -X 'POST'")
    expect(curlCommand({ ...get, method: 'PUT', body: '' }, options)).toBe(
      "curl 'http://x.test/' -X 'PUT' --data-raw ''"
    )
  })

  it('splits parts over continued lines for the clipboard', () => {
    const command = curlCommand(request, { includeSecrets: true, multiline: true })
    expect(command.split('\n')).toHaveLength(6)
    expect(command).toContain(" \\\n  -H 'Cookie: sid=secret'")
  })

  it.each(shells)('passes every part through %s unchanged', (shell) => {
    const body = 'multi\nline \'single\' "double" $HOME `id` \\'
    const command = curlCommand(
      { method: 'PATCH', url: 'http://x.test/a?b=1', headers: [], body },
      { includeSecrets: false, multiline: true }
    ).replace(/^curl /, '')
    // printf stands in for curl: each argument on its own line, as the shell split them.
    const out = execFileSync(shell, ['-c', `printf '%s\\0' ${command}`], { encoding: 'utf8' })
    expect(out.split('\0').slice(0, -1)).toEqual([
      'http://x.test/a?b=1',
      '-X',
      'PATCH',
      '--data-raw',
      body
    ])
  })
})
