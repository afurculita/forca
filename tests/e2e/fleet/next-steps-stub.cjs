// Forca fork only: a fake `claude` for the next-step buttons. A chat run (stream-json) goes to
// claude-prompts-stub.cjs; a `claude -p` run is the Haiku call, answered with two buttons.
const fs = require('node:fs')
const path = require('node:path')

const [log, ...args] = process.argv.slice(2)

if (args.includes('stream-json') || args.includes('--version') || args.includes('-v')) {
  require(path.join(__dirname, 'claude-prompts-stub.cjs'))
} else {
  let prompt = ''
  process.stdin.setEncoding('utf8')
  process.stdin.on('data', (chunk) => {
    prompt += String(chunk)
  })
  process.stdin.on('end', () => {
    fs.appendFileSync(log, `${JSON.stringify({ nextStepsPrompt: prompt })}\n`)
    // The model answers a plain list of texts: each is the button and what it sends.
    const actions = prompt.includes('step 5') ? ['Do step 5', 'Rebuild the app'] : []
    process.stdout.write(`${JSON.stringify(actions)}\n`)
    process.exit(0)
  })
}
