import { describe, expect, it } from 'vitest'
import { normalizeCommandPositionals, parseArgs, validateCommandAndFlags } from '../arguments/args'
import { COMMAND_SPECS } from '../specs'
import { specPaths } from '../discovery/command-spec'
import { argvAfterSeparator, fleetArgvForParsing } from './fleet-argv'
import { mcpAddInput } from './mcp/mcp-add-input'
import { parseSettingValue, settingUpdate } from './settings/settings-values'

const PATHS = COMMAND_SPECS.flatMap((spec) => specPaths(spec))

function parse(argv: string[]) {
  const parsed = normalizeCommandPositionals(
    COMMAND_SPECS,
    parseArgs(fleetArgvForParsing(argv), PATHS, COMMAND_SPECS)
  )
  validateCommandAndFlags(COMMAND_SPECS, parsed)
  return parsed
}

describe('orca mcp add arguments', () => {
  it('keeps the command after -- away from the parser, flags and all', () => {
    const argv = [
      'mcp',
      'add',
      'files',
      '--env',
      'A=1',
      '--env',
      'B=x=y',
      '--',
      'npx',
      '-y',
      'srv',
      '--port',
      '3'
    ]
    const parsed = parse(argv)
    expect(parsed.commandPath).toEqual(['mcp', 'add'])
    expect(parsed.flags.get('name')).toBe('files')
    expect(argvAfterSeparator(argv)).toEqual(['npx', '-y', 'srv', '--port', '3'])
    expect(
      mcpAddInput(
        { name: 'files', env: ['A=1', 'B=x=y'], headers: [], command: argvAfterSeparator(argv) },
        'darwin'
      )
    ).toEqual({
      name: 'files',
      command: 'npx',
      args: ['-y', 'srv', '--port', '3'],
      env: [
        { key: 'A', value: '1' },
        { key: 'B', value: 'x=y' }
      ]
    })
  })

  it('leaves -- alone for every other command', () => {
    expect(fleetArgvForParsing(['terminal', 'send', '--text', 'a', '--', 'b'])).toHaveLength(6)
  })

  it('builds a URL server with headers', () => {
    expect(
      mcpAddInput(
        {
          name: 'docs',
          url: 'https://mcp.example.com/mcp',
          env: [],
          headers: ['Authorization: Bearer x:y'],
          command: null
        },
        'linux'
      )
    ).toEqual({
      name: 'docs',
      url: 'https://mcp.example.com/mcp',
      transport: 'http',
      headers: [{ key: 'Authorization', value: 'Bearer x:y' }]
    })
  })

  it.each([
    [{ name: 'bad name', env: [], headers: [], command: ['x'] }, /server name/],
    [{ name: 'a', env: [], headers: [], command: null }, /after `--`/],
    [{ name: 'a', url: 'https://x.dev', env: [], headers: [], command: ['x'] }, /not both/],
    [{ name: 'a', url: 'https://x.dev', env: ['A=1'], headers: [], command: null }, /--env/],
    [{ name: 'a', env: [], headers: ['X: 1'], command: ['x'] }, /--header/],
    [{ name: 'a', env: ['NOEQUALS'], headers: [], command: ['x'] }, /KEY=VALUE/],
    [{ name: 'a', url: 'https://u:p@x.dev', env: [], headers: [], command: null }, /valid/]
  ])('refuses %o', (args, message) => {
    expect(() => mcpAddInput(args, 'darwin')).toThrow(message)
  })
})

describe('orca settings set values', () => {
  it('reads JSON when it parses, else text', () => {
    expect(parseSettingValue('true')).toBe(true)
    expect(parseSettingValue('42')).toBe(42)
    expect(parseSettingValue('null')).toBeNull()
    expect(parseSettingValue('{"terminalBell":false}')).toEqual({ terminalBell: false })
    expect(parseSettingValue('default')).toBe('default')
    expect(parseSettingValue('"42"')).toBe('42')
  })

  it('parses positionals into key and value', () => {
    const parsed = parse(['settings', 'set', 'compactWorktreeCards', 'true'])
    expect(parsed.flags.get('key')).toBe('compactWorktreeCards')
    expect(parsed.flags.get('value')).toBe('true')
  })

  it('sends a valid value as one key', () => {
    expect(settingUpdate('compactWorktreeCards', 'true')).toEqual({ compactWorktreeCards: true })
    expect(settingUpdate('minimaxEndpoint', 'cn')).toEqual({ minimaxEndpoint: 'cn' })
  })

  it('refuses an unknown key with close matches', () => {
    expect(() => settingUpdate('compactWorktreeCard', 'true')).toThrow(
      /Unknown setting: compactWorktreeCard\. Close matches: compactWorktreeCards/
    )
  })

  it('refuses a value the key cannot take', () => {
    expect(() => settingUpdate('compactWorktreeCards', 'yes')).toThrow(/Invalid value/)
    expect(() => settingUpdate('minimaxEndpoint', 'moon')).toThrow(/Invalid value/)
  })
})
