// Forca fork: `orca mcp add <name> -- <command> [args...]`. The upstream parser has no `--`, so it
// parses only what comes before it; the handler reads the command from the raw arguments.

const COMMANDS_WITH_SEPARATOR: readonly (readonly string[])[] = [['mcp', 'add']]

function containsPath(tokens: readonly string[], path: readonly string[]): boolean {
  for (let index = 0; index + path.length <= tokens.length; index += 1) {
    if (path.every((part, offset) => tokens[index + offset] === part)) {
      return true
    }
  }
  return false
}

/** The arguments the parser should see: everything before `--` for a command that takes one. */
export function fleetArgvForParsing(argv: string[]): string[] {
  const separator = argv.indexOf('--')
  if (separator === -1) {
    return argv
  }
  const before = argv.slice(0, separator)
  return COMMANDS_WITH_SEPARATOR.some((path) => containsPath(before, path)) ? before : argv
}

/** The arguments after the first `--`, or null when there is none. */
export function argvAfterSeparator(argv: readonly string[] | undefined): string[] | null {
  const separator = argv?.indexOf('--') ?? -1
  return argv && separator !== -1 ? argv.slice(separator + 1) : null
}
