// Forca fork only: a fake `claude -p` for the Calls page's "Pull out items". It reads the prompt
// from stdin, logs it, and answers with fixed items. No model is called.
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
  const answer = {
    summary: 'The team agreed to drop Redis and plan the migration.',
    items: [
      {
        kind: 'my-action',
        text: 'Send the migration plan',
        due: '2026-12-25',
        quote: 'I will send the migration plan by Friday.',
        time: '0:04',
        speaker: 'Speaker 2'
      },
      {
        kind: 'decision',
        text: 'Drop Redis for the cache',
        quote: 'We drop Redis for the cache.',
        time: '0:01',
        speaker: 'Katrina'
      },
      { kind: 'question', text: 'Who owns the cache metrics?', quote: '', time: null }
    ]
  }
  process.stdout.write(`Here it is:\n${JSON.stringify(answer)}\n`)
})
