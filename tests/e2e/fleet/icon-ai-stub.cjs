// Forca fork only: a fake `claude -p` for "Find icons". It reads the prompt from stdin and answers
// with the JSON the icon finder asks for, picked from words in the README. No model is called.
const fs = require('node:fs')

const [log, ...args] = process.argv.slice(2)

if (args.includes('--version') || args.includes('-v')) {
  process.stdout.write('2.1.280 (Claude Code)\n')
  process.exit(0)
}

const ANSWERS = [
  ['podcast', 'Sparkles', 'Records and edits shows', '🎙️', 'A podcast studio'],
  ['bedtime', 'Shapes', 'Stories built from parts', '🌙', 'Bedtime stories'],
  ['health', 'Gauge', 'Tracks health numbers', '🩺', 'Health app'],
  ['tender', 'Briefcase', 'Public tenders for companies', '📑', 'Tender documents']
]

let prompt = ''
process.stdin.setEncoding('utf8')
process.stdin.on('data', (chunk) => {
  prompt += String(chunk)
})
process.stdin.on('end', () => {
  fs.appendFileSync(log, `${JSON.stringify({ args, prompt })}\n`)
  const lower = prompt.toLowerCase()
  const [, icon, iconReason, emoji, emojiReason] = ANSWERS.find(([word]) =>
    lower.includes(word)
  ) ?? [null, 'Rocket', 'A project that ships things', '🚀', 'Launches stuff']
  process.stdout.write(`${JSON.stringify({ icon, iconReason, emoji, emojiReason })}\n`)
  process.exit(0)
})
