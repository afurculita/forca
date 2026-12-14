// Forca fork: turning `orca mcp add` arguments into the server config `mcpServers.add` takes.
import {
  BOT_TOOL_NAME_PATTERN,
  botToolInputError,
  type BotToolInput
} from '../../../shared/bot-tools'
import { RuntimeClientError } from '../../runtime/connection/types'

export type McpAddArguments = {
  name: string
  url?: string
  env: string[]
  headers: string[]
  /** The words after `--`, or null when there was no `--`. */
  command: string[] | null
}

const invalid = (message: string) => new RuntimeClientError('invalid_argument', message)

function splitPair(entry: string, separator: string, flag: string, form: string) {
  const at = entry.indexOf(separator)
  const key = at === -1 ? '' : entry.slice(0, at).trim()
  if (!key) {
    throw invalid(`--${flag} takes ${form}; got "${entry}".`)
  }
  const value = entry.slice(at + 1)
  return { key, value: separator === ':' ? value.trim() : value }
}

/** The config for one server, checked the way Orca's editor checks it. */
export function mcpAddInput(args: McpAddArguments, platform: NodeJS.Platform): BotToolInput {
  if (!BOT_TOOL_NAME_PATTERN.test(args.name)) {
    throw invalid(
      'A server name is letters, digits, - and _ (up to 64), starting with a letter or digit.'
    )
  }
  const command = args.command ?? []
  if (args.url !== undefined && command.length > 0) {
    throw invalid('Give either --url or `-- <command>`, not both.')
  }
  let input: BotToolInput
  if (args.url !== undefined) {
    if (args.env.length > 0) {
      throw invalid('--env is for command servers. Use --header for a URL server.')
    }
    const headers = args.headers.map((entry) => splitPair(entry, ':', 'header', '"Name: value"'))
    input = { name: args.name, url: args.url, transport: 'http', headers }
  } else {
    if (command.length === 0) {
      throw invalid(
        'Give the command after `--` (orca mcp add <name> -- <command> [args...]), or --url.'
      )
    }
    if (args.headers.length > 0) {
      throw invalid('--header is for URL servers. Use --env for a command server.')
    }
    const env = args.env.map((entry) => splitPair(entry, '=', 'env', 'KEY=VALUE'))
    input = { name: args.name, command: command[0], args: command.slice(1), env }
  }
  const problem = botToolInputError(input, platform)
  if (problem) {
    throw invalid(problem)
  }
  return input
}
