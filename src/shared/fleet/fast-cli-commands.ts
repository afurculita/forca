// Forca fork: the first words of the browser commands the precompiled `orca-fast` client handles.
// The dev launcher sends only these to it; the client hands anything it can't run to the full CLI.

export const FAST_CLI_FIRST_WORDS: readonly string[] = [
  'back',
  'batch',
  'browser',
  'check',
  'clear',
  'click',
  'dblclick',
  'download',
  'drag',
  'eval',
  'exec',
  'fill',
  'find',
  'focus',
  'forward',
  'full-screenshot',
  'get',
  'goto',
  'highlight',
  'hover',
  'inserttext',
  'is',
  'keypress',
  'open-url',
  'pdf',
  'reload',
  'screenshot',
  'scroll',
  'scrollintoview',
  'select',
  'select-all',
  'snapshot',
  'tab',
  'type',
  'uncheck',
  'upload',
  'wait'
]

/**
 * Shell lines that run `orca-fast` (next to the CLI entry) for a fast command. Only a client built
 * after the CLI entry runs: an older one would run older code, so the full CLI answers instead.
 */
export function fastCliLauncherLines(): string {
  return `FAST="\${CLI%/*}/orca-fast"
case "\${1:-}" in
  ${FAST_CLI_FIRST_WORDS.join('|')})
    if [ -x "$FAST" ] && [ "$FAST" -nt "$CLI" ]; then
      ORCA_FULL_CLI_RUNTIME="$ELECTRON" ORCA_FULL_CLI_ENTRY="$CLI" exec "$FAST" "$@"
    fi
    ;;
esac
`
}
