// Forca fork only: a fake `claude` in stream-json mode that asks for the two prompts the chat must
// show. A prompt with "approve-me" gets a Bash permission request with a localSettings suggestion; one
// with "elicit-me" gets an MCP form; one with "offer-next" ends its reply with next steps; one with
// "edit-file <base64 JSON {file, text}>" writes that file mid-turn. "run-calls <base64 JSON>" replays [{command, output}] as Bash calls
// and their results. Every answer Forca sends back is logged for the spec to read.
// Like Claude Code, it keeps each user prompt and assistant reply in a JSONL transcript at
// `<CLAUDE_CONFIG_DIR or ~/.claude>/projects/<cwd, every non-alphanumeric char a '-'>/<session>.jsonl`,
// so a chat fork can copy the conversation; `--resume` keeps appending to the same file.
const { randomUUID } = require('node:crypto')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')

const [log, ...args] = process.argv.slice(2)
const record = (entry) => fs.appendFileSync(log, `${JSON.stringify(entry)}\n`)
record({ pid: process.pid, args })

if (args.includes('--version') || args.includes('-v')) {
  process.stdout.write('2.1.280 (Claude Code)\n')
  process.exit(0)
}

// The app passes `--session-id=<id>` (or `--resume=<id>`); a reply under any other id is dropped.
function argValue(name) {
  const joined = args.find((arg) => arg.startsWith(`${name}=`))
  if (joined) {
    return joined.slice(name.length + 1)
  }
  const index = args.indexOf(name)
  return index === -1 ? undefined : args[index + 1]
}
const sessionId = argValue('--session-id') ?? argValue('--resume') ?? randomUUID()

const claudeHome = process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude')
const transcriptPath = path.join(
  claudeHome,
  'projects',
  process.cwd().replace(/[^a-zA-Z0-9]/g, '-'),
  `${sessionId}.jsonl`
)
// The newest row's uuid, so each new row chains to it through `parentUuid`.
let lastUuid
function readLastUuid() {
  try {
    const lines = fs.readFileSync(transcriptPath, 'utf8').split('\n')
    for (const line of lines.toReversed()) {
      try {
        const row = JSON.parse(line)
        if (typeof row?.uuid === 'string') {
          return row.uuid
        }
      } catch {
        // A blank or torn line.
      }
    }
  } catch {
    // No transcript yet.
  }
  return null
}
function appendTranscript(frame) {
  if ((frame.type !== 'user' && frame.type !== 'assistant') || !frame.uuid || !frame.message) {
    return
  }
  if (lastUuid === undefined) {
    lastUuid = readLastUuid()
  }
  const content = Array.isArray(frame.message.content) ? frame.message.content : []
  const message =
    frame.type === 'assistant'
      ? {
          type: 'message',
          ...frame.message,
          stop_reason: content.some((part) => part?.type === 'tool_use') ? 'tool_use' : 'end_turn',
          stop_sequence: null,
          usage: { input_tokens: 1, output_tokens: 1 }
        }
      : frame.message
  const row = {
    parentUuid: lastUuid,
    isSidechain: false,
    userType: 'external',
    cwd: process.cwd(),
    sessionId,
    version: '2.1.280',
    type: frame.type,
    message,
    uuid: frame.uuid,
    timestamp: new Date().toISOString()
  }
  fs.mkdirSync(path.dirname(transcriptPath), { recursive: true })
  fs.appendFileSync(transcriptPath, `${JSON.stringify(row)}\n`)
  lastUuid = frame.uuid
}

const write = (frame) => {
  appendTranscript(frame)
  process.stdout.write(`${JSON.stringify(frame)}\n`)
}
const base = () => ({ uuid: randomUUID(), session_id: sessionId, parent_tool_use_id: null })
const say = (text) => {
  write({
    type: 'assistant',
    ...base(),
    message: {
      id: randomUUID(),
      role: 'assistant',
      model: 'claude-fake',
      content: [{ type: 'text', text }]
    }
  })
  write({
    type: 'result',
    subtype: 'success',
    ...base(),
    is_error: false,
    terminal_reason: 'completed',
    result: text
  })
}

// Request id -> what to do once Forca answers it.
const waiting = new Map()

function askApproval() {
  const toolUseId = `toolu_${randomUUID().slice(0, 8)}`
  write({
    type: 'assistant',
    ...base(),
    message: {
      id: randomUUID(),
      role: 'assistant',
      model: 'claude-fake',
      content: [
        {
          type: 'tool_use',
          id: toolUseId,
          name: 'Bash',
          input: { command: 'npm test', description: 'Run the tests' }
        }
      ]
    }
  })
  const requestId = randomUUID()
  waiting.set(requestId, () => {
    write({
      type: 'user',
      ...base(),
      message: {
        role: 'user',
        content: [{ type: 'tool_result', tool_use_id: toolUseId, content: 'ok', is_error: false }]
      }
    })
    say('Approval answered.')
  })
  write({
    type: 'control_request',
    request_id: requestId,
    request: {
      subtype: 'can_use_tool',
      tool_name: 'Bash',
      display_name: 'Bash',
      input: { command: 'npm test', description: 'Run the tests' },
      description: 'Run the tests',
      permission_suggestions: [
        {
          type: 'addRules',
          rules: [{ toolName: 'Bash', ruleContent: 'npm test:*' }],
          behavior: 'allow',
          destination: 'localSettings'
        },
        { type: 'setMode', mode: 'acceptEdits', destination: 'session' }
      ],
      tool_use_id: toolUseId
    }
  })
}

function askForm() {
  const requestId = randomUUID()
  waiting.set(requestId, () => say('Form answered.'))
  write({
    type: 'control_request',
    request_id: requestId,
    request: {
      subtype: 'elicitation',
      mcp_server_name: 'fleet-deploy',
      message: 'Which region should the deploy use?',
      mode: 'form',
      requested_schema: {
        type: 'object',
        properties: { region: { type: 'string', title: 'Region', enum: ['eu-west', 'us-east'] } },
        required: ['region']
      }
    }
  })
}

function replayCalls(calls) {
  for (const { command, output } of calls) {
    const toolUseId = `toolu_${randomUUID().slice(0, 8)}`
    write({
      type: 'assistant',
      ...base(),
      message: {
        id: randomUUID(),
        role: 'assistant',
        model: 'claude-fake',
        content: [{ type: 'tool_use', id: toolUseId, name: 'Bash', input: { command } }]
      }
    })
    write({
      type: 'user',
      ...base(),
      message: {
        role: 'user',
        content: [{ type: 'tool_result', tool_use_id: toolUseId, content: output, is_error: false }]
      }
    })
  }
  say('Stub reply.')
}

function onUser(frame) {
  write({ ...frame, isReplay: true })
  const prompt = JSON.stringify(frame.message ?? '')
  if (prompt.includes('approve-me')) {
    askApproval()
  } else if (prompt.includes('elicit-me')) {
    askForm()
  } else if (/run-calls ([A-Za-z0-9+/=]+)/.test(prompt)) {
    const encoded = /run-calls ([A-Za-z0-9+/=]+)/.exec(prompt)[1]
    replayCalls(JSON.parse(Buffer.from(encoded, 'base64').toString('utf8')))
  } else if (/edit-file ([A-Za-z0-9+/=]+)/.test(prompt)) {
    // Writes a file under its working folder mid-turn, like an agent's edit (page-check.spec.ts).
    const encoded = /edit-file ([A-Za-z0-9+/=]+)/.exec(prompt)[1]
    const edit = JSON.parse(Buffer.from(encoded, 'base64').toString('utf8'))
    setTimeout(() => {
      fs.writeFileSync(path.join(process.cwd(), edit.file), edit.text)
      setTimeout(() => say('Stub reply.'), 300)
    }, 1500)
  } else if (prompt.includes('offer-next')) {
    setTimeout(
      () =>
        say('Done. Next up is step 5, splitting the right side of a room. Want me to start it?'),
      200
    )
  } else {
    setTimeout(() => say('Stub reply.'), 200)
  }
}

function onControlRequest(frame) {
  const subtype = frame.request?.subtype
  write({
    type: 'control_response',
    response: {
      subtype: 'success',
      request_id: frame.request_id,
      response:
        subtype === 'initialize'
          ? {
              commands: [],
              models: [{ value: 'default', displayName: 'Default', description: '' }],
              account: {},
              output_style: 'default',
              available_output_styles: ['default']
            }
          : {}
    }
  })
  if (subtype === 'initialize') {
    write({
      type: 'system',
      subtype: 'init',
      ...base(),
      model: 'claude-fake',
      cwd: process.cwd(),
      tools: [],
      mcp_servers: [],
      permissionMode: 'default',
      slash_commands: [],
      apiKeySource: 'none',
      output_style: 'default'
    })
  }
}

function onControlResponse(frame) {
  const requestId = frame.response?.request_id
  record({ answer: frame.response })
  const next = waiting.get(requestId)
  waiting.delete(requestId)
  next?.()
}

let buffer = ''
process.stdin.setEncoding('utf8')
process.stdin.on('data', (chunk) => {
  buffer += String(chunk)
  let end
  while ((end = buffer.indexOf('\n')) !== -1) {
    const line = buffer.slice(0, end).trim()
    buffer = buffer.slice(end + 1)
    let frame = null
    try {
      frame = line ? JSON.parse(line) : null
    } catch {
      frame = null
    }
    if (frame?.type === 'user') {
      onUser(frame)
    } else if (frame?.type === 'control_request') {
      onControlRequest(frame)
    } else if (frame?.type === 'control_response') {
      onControlResponse(frame)
    }
  }
})
process.stdin.on('end', () => process.exit(0))
