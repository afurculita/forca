// Forca fork only: a fake `claude -p` for the video panel's summary (fleet/plans/youtube.md,
// steps 2, 3, 5 and 6). It logs the prompt and answers with a fixed summary, fixed moments for "Find a
// moment", a fixed ✦ Ask answer with [m:ss] times, translated lines, what viewers say or a playlist summary, after a short wait, so the test can see the panel before and after. A video titled
// "Broken" makes every call fail; a question with "nothing" finds no moment. No model is called.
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
  const title = (prompt.split('\n').find((line) => line.startsWith('Title: ')) ?? '').slice(7)
  if (title.includes('Broken')) {
    process.stderr.write('stub: the model is down\n')
    process.exit(1)
  }
  if (prompt.startsWith('You answer questions inside')) {
    // ✦ Ask about the video: an answer that points at moments as [m:ss].
    process.stdout.write(
      'ASKED The bias comes in at [2:41], right after the weighted sum at [2:20].\n'
    )
    return
  }
  if (prompt.startsWith('You sum up a YouTube playlist')) {
    // Step 6: one line for each video listed as "N. [id] title - summary".
    const videos = prompt
      .split('\n')
      .map((line) => /^\d+\. \[([\w-]+)\]/.exec(line))
      .filter(Boolean)
      .map((match) => ({ videoId: match[1], line: `LINE for ${match[1]}` }))
    const playlist = { overview: 'PLAYLIST A fixture course in three videos.', videos }
    setTimeout(() => process.stdout.write(`${JSON.stringify(playlist)}\n`), 500)
    return
  }
  if (prompt.startsWith('You translate lines')) {
    // Step 5: "RO " before each numbered line, one back for each sent.
    const lines = prompt
      .split('\n')
      .map((line) => /^\d+\. (.*)$/.exec(line))
      .filter(Boolean)
      .map((match) => `RO ${match[1]}`)
    setTimeout(() => process.stdout.write(`${JSON.stringify({ lines })}\n`), 500)
    return
  }
  if (prompt.startsWith('You sum up what viewers say')) {
    const viewers = {
      overview: 'VIEWERS Most viewers liked the drawings.',
      points: ['POINT Many want a part two', 'POINT Several say [1:18] made it click']
    }
    setTimeout(() => process.stdout.write(`${JSON.stringify(viewers)}\n`), 500)
    return
  }
  if (prompt.startsWith('You find the moments')) {
    const question = (prompt.split('\n').find((line) => line.startsWith('Question: ')) ?? '').slice(
      10
    )
    const found = question.includes('nothing')
      ? { answer: '', moments: [] }
      : {
          answer: 'ANSWER A bias sets how high the weighted sum must be.',
          moments: [
            { t: 140, why: 'MOMENT The weighted sum', score: 2 },
            { t: 161, why: 'MOMENT The bias itself', score: 3 }
          ]
        }
    setTimeout(() => process.stdout.write(`${JSON.stringify(found)}\n`), 800)
    return
  }
  const summary = {
    title: 'HONEST How a network of numbers reads digits',
    short: 'SHORTTEXT A network turns pixels into a digit through layers of numbers.',
    points: [
      { t: 78, text: 'POINT Each neuron holds a number.' },
      { t: 141, text: 'POINT Weights pick the patterns a neuron cares about.' },
      { t: 9999, text: 'POINT past the end is dropped' }
    ],
    sections: [
      { t: 0, heading: 'SECTION The puzzle', text: 'Reading digits is easy for people.' },
      { t: 120, heading: 'SECTION Weights', text: 'Weights and biases do the work.' }
    ],
    chapters: []
  }
  setTimeout(() => process.stdout.write(`${JSON.stringify(summary)}\n`), 1500)
})
