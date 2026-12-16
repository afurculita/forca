// Forca fork only: a fake `claude -p` for the English line in terminals. It logs the prompt and
// answers with fixed JSON for the requests the test types. No model is called.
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
  const request = (prompt.split('Request: ')[1] || '').trim()
  const commandOnly = prompt.includes('Always use kind "command"')
  let answer
  if (request.startsWith('find the 5 biggest files')) {
    answer = {
      kind: 'command',
      command: 'echo english-not-run-$((6*7))',
      explain: 'Prints a marker.'
    }
  } else if (request.startsWith('delete the scratch folder')) {
    answer = {
      kind: 'command',
      command: 'rm -rf /tmp/forca-english-line-missing && echo english-risky-$((6*7))',
      explain: 'Deletes the folder.'
    }
  } else if (commandOnly) {
    answer = { kind: 'command', command: 'echo english-setup-$((6*7))', explain: 'One step.' }
  } else {
    answer = { kind: 'task', summary: 'Install it, start it, then run the migrations.' }
  }
  process.stdout.write(`Here you go:\n${JSON.stringify(answer)}\n`)
})
