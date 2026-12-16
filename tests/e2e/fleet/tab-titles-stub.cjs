// Forca fork only: a fake `claude -p` for the sidebar's AI tab names. It logs each prompt and names
// every tab "Named <its title>".
const fs = require('node:fs')

const [log] = process.argv.slice(2)
let prompt = ''
process.stdin.setEncoding('utf8')
process.stdin.on('data', (chunk) => {
  prompt += String(chunk)
})
process.stdin.on('end', () => {
  fs.appendFileSync(log, `${JSON.stringify({ tabTitlesPrompt: prompt })}\n`)
  const start = prompt.indexOf('<<<\n')
  const end = prompt.lastIndexOf('\n>>>')
  const tabs = start === -1 || end <= start ? [] : JSON.parse(prompt.slice(start + 4, end))
  const names = Object.fromEntries(tabs.map((tab) => [tab.id, `Named ${tab.title}`]))
  process.stdout.write(`${JSON.stringify(names)}\n`)
  process.exit(0)
})
