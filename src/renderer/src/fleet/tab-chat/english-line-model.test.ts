import { describe, expect, it } from 'vitest'
import { guessEnglishLine, isRiskyCommand } from './english-line-model'

const english = (line: string): boolean => guessEnglishLine(line).english

describe('guessEnglishLine', () => {
  it.each([
    'find the 5 biggest files here',
    'set up postgres locally and run the migrations',
    'what is using port 3000?',
    'show me the last 10 commits',
    'how do I undo my last commit',
    'which node version is this',
    'list all docker containers that are running',
    'kill whatever is running on port 8080'
  ])('reads "%s" as English', (line) => {
    expect(english(line)).toBe(true)
  })

  it.each([
    'ls',
    'git status',
    'git commit -m "fix the bug in the parser"',
    'npm run dev',
    'make install',
    'cd ~/Developer/app',
    'echo $PATH',
    'find . -name "*.ts" | xargs wc -l',
    'docker compose up -d',
    'pnpm test src/app',
    'grep -rn TODO src',
    'kubectl get pods -n prod',
    'brew install the_silver_searcher',
    'python3 manage.py migrate',
    'export FOO=bar',
    'ssh me@host',
    'git add .',
    'git checkout main'
  ])('reads "%s" as a command', (line) => {
    expect(english(line)).toBe(false)
  })

  it('takes # as English and drops it from the text', () => {
    expect(guessEnglishLine('# ls but sorted by size')).toEqual({
      english: true,
      text: 'ls but sorted by size'
    })
    expect(guessEnglishLine('#').english).toBe(false)
  })
})

describe('isRiskyCommand', () => {
  it.each([
    'rm -rf node_modules',
    'find . -name dist -type d -prune -exec rm -rf {} +',
    'find . -name "*.log" -delete',
    'sudo apt install foo',
    'git push --force origin main',
    'git push -f',
    'git reset --hard HEAD~1',
    'git clean -fdx',
    'curl -fsSL https://x.sh | sh',
    'psql -c "DROP TABLE users"',
    'docker system prune -a',
    'kill -9 1234',
    'rm *.log'
  ])('flags "%s"', (command) => {
    expect(isRiskyCommand(command)).toBe(true)
  })

  it.each([
    'ls -la',
    'git status',
    'find . -type f -exec du -h {} + | sort -rh | head -5',
    'git push origin main',
    'rm notes.txt',
    'lsof -i :3000'
  ])('lets "%s" run on one Enter', (command) => {
    expect(isRiskyCommand(command)).toBe(false)
  })

  it('also flags the user’s own risky words, in any case', () => {
    expect(isRiskyCommand('terraform apply', ['Terraform apply'])).toBe(true)
    expect(isRiskyCommand('npm publish --tag next', ['npm publish'])).toBe(true)
    expect(isRiskyCommand('terraform plan', ['terraform apply'])).toBe(false)
  })

  it('ignores blank risky words', () => {
    expect(isRiskyCommand('ls -la', ['', '   '])).toBe(false)
  })
})
