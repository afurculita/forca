// Forca fork only: a fake `claude -p` for the reading view's layout plan
// (fleet/plans/reading-mode.md, step 2). It logs the prompt and answers with a fixed plan built from
// the real block ids in the prompt. No model is called.
//   /shaped pages: a plan after a short wait (so the test can watch the view before and after).
//   /broken pages: the call fails.
//   /hn/ pages (a thread): a thread plan with a summary from comments, a lifted answer, "Top
//   threads" and a fold, after a short wait.
//   anything else: a reply with no plan in it.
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
  const lines = prompt.split('\n')
  const address = (lines.find((line) => line.startsWith('Address: ')) ?? '').slice(9)
  if (address.includes('/broken')) {
    process.stderr.write('stub: the model is down\n')
    process.exit(1)
  }
  if (address.includes('/hn/')) {
    const comments = lines
      .map((line) => /^(b\d+) \| comment \| (\d+) \| ([^|]*) \| (\d+) \| (.*)$/.exec(line))
      .filter(Boolean)
      .map((match) => ({ id: match[1], depth: Number(match[2]), author: match[3], head: match[5] }))
    const find = (word) => comments.filter((c) => c.head.includes(word)).map((c) => c.id)
    const plan = {
      shape: 'thread',
      summary: [
        { text: 'Many say short lines and a calm serif help most.', from: find('VIEWA') },
        { text: 'Some say walks matter more than type.', from: find('VIEWB') },
        { text: 'This bullet points nowhere and is dropped.', from: ['b9999'] }
      ],
      outline: comments
        .filter((c) => c.depth === 0)
        .slice(0, 4)
        .map((c) => ({ id: c.id, label: `Thread by ${c.author.trim()}` })),
      lift: find('ANSWER').slice(0, 1),
      fold: [{ ids: find('FOLDME'), label: '2 +1 replies' }],
      hide: []
    }
    setTimeout(() => process.stdout.write(`${JSON.stringify(plan)}\n`), 2500)
    return
  }
  if (!address.includes('/shaped')) {
    process.stdout.write('I could not decide.\n')
    return
  }
  const blocks = lines
    .map((line) => /^(b\d+) \| (\w+) \| (\d+) \| (.*)$/.exec(line))
    .filter(Boolean)
    .map((match) => ({ id: match[1], kind: match[2], head: match[4] }))
  const find = (word) => blocks.filter((block) => block.head.includes(word)).map((b) => b.id)
  const plan = {
    shape: 'article',
    summary: [
      { text: 'Calm pages let the words carry the meaning.', from: find('P3.') },
      { text: 'Short lines and a calm serif help.', from: find('P12.') },
      { text: 'This bullet points nowhere and is dropped.', from: ['b9999'] }
    ],
    outline: blocks
      .filter((block) => block.kind === 'heading')
      .map((block) => ({ id: block.id, label: block.head })),
    lift: [],
    fold: [{ ids: find('FOLDME'), label: '3 +1 replies' }],
    hide: [...find('HIDEME'), 'b9998']
  }
  setTimeout(() => {
    process.stdout.write(`\`\`\`json\n${JSON.stringify(plan)}\n\`\`\`\n`)
  }, 3000)
})
