// Forca fork only: a fake `claude -p` for the floating tab chat's quick answers. It logs the prompt
// and answers with which marker words it saw. No model is called.
const fs = require('node:fs')

const [log, ...args] = process.argv.slice(2)

if (args.includes('--version') || args.includes('-v')) {
  process.stdout.write('2.1.280 (Claude Code)\n')
  process.exit(0)
}

let prompt = ''
process.stdin.setEncoding('utf8')
process.stdin.on('data', (chunk) => {
  prompt += String(chunk)
})
process.stdin.on('end', () => {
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
