// Forca fork only: a fake `claude -p` (or `codex exec`) for the floating tab chat's quick answers.
// It logs the prompt and arguments and answers with which marker words it saw. No model is called.
const fs = require('node:fs')

const [log, ...args] = process.argv.slice(2)

// Codex lists its models over a long-lived app server; this stub has none, so the list falls back.
if (args.includes('app-server')) {
  process.exit(1)
}

// Codex lists its MCP servers before a read-only run; none here.
if (args.includes('mcp') && args.includes('list')) {
  process.stdout.write('[]\n')
  process.exit(0)
}

if (args.includes('--version') || args.includes('-v')) {
  const codex = require('node:path').basename(log).startsWith('codex')
  process.stdout.write(codex ? 'codex-cli 0.130.0\n' : '2.1.280 (Claude Code)\n')
  process.exit(0)
}

let prompt = ''
process.stdin.setEncoding('utf8')
process.stdin.on('data', (chunk) => {
  prompt += String(chunk)
})
// The picker reads Claude's models the way the CLI lists them; answered here, not logged.
const MODELS = [
  { value: 'haiku', displayName: 'Haiku 4.5', supportsEffort: false, supportsFastMode: false },
  {
    value: 'sonnet',
    displayName: 'Sonnet 4.6',
    supportsEffort: true,
    supportedEffortLevels: ['low', 'medium', 'high'],
    supportsFastMode: false
  },
  {
    value: 'opus',
    displayName: 'Opus 5.5',
    supportsEffort: true,
    supportedEffortLevels: ['low', 'medium', 'high', 'xhigh', 'max'],
    supportsFastMode: true
  }
]

process.stdin.on('end', () => {
  if (prompt.includes('"control_request"')) {
    if (prompt.includes('list_models')) {
      const response = {
        subtype: 'success',
        request_id: 'orca-model-discovery',
        response: { models: MODELS }
      }
      process.stdout.write(`${JSON.stringify({ type: 'control_response', response })}\n`)
    }
    return
  }
  fs.appendFileSync(log, `${JSON.stringify({ args, prompt })}\n`)
  // Only the tab's part: earlier answers in the chat history repeat the marker words.
  const tabPart = prompt.split('Earlier in this chat:')[0]
  const seen = [
    'tabchat-marker-42',
    'Team plan costs 8 dollars',
    'tabchat-file-marker-7',
    'tabchat-diff-marker-9'
  ].filter((word) => tabPart.includes(word))
  process.stdout.write(`Stub answer. I can see: ${seen.join(', ') || 'nothing'}.\n`)
})
