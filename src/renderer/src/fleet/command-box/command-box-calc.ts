// Forca fork (fleet/plans/command-box.md): the `=` sigil's sums. A small parser, never eval, so
// typed text can only ever do arithmetic. Units are in command-box-units.ts.

type Token = { kind: 'number'; value: number } | { kind: 'op'; value: string }

function tokenize(expression: string): Token[] | null {
  const tokens: Token[] = []
  let index = 0
  while (index < expression.length) {
    const char = expression[index]
    if (/\s/.test(char)) {
      index += 1
      continue
    }
    const number = /^(\d+(\.\d*)?|\.\d+)/.exec(expression.slice(index))
    if (number) {
      tokens.push({ kind: 'number', value: Number(number[0]) })
      index += number[0].length
      continue
    }
    if ('+-*/%^()'.includes(char)) {
      tokens.push({ kind: 'op', value: char })
      index += 1
      continue
    }
    return null
  }
  return tokens
}

/**
 * The value of a sum like `12*7` or `(2+3)^2 / 4`, or null when it is not a sum.
 * `^` is a power and binds right; `%` is the remainder.
 */
export function evaluateSum(expression: string): number | null {
  const tokens = tokenize(expression)
  if (!tokens || tokens.length === 0) {
    return null
  }
  let position = 0
  const peek = (): Token | undefined => tokens[position]
  const takeOp = (ops: string): string | null => {
    const token = peek()
    if (token?.kind === 'op' && ops.includes(token.value)) {
      position += 1
      return token.value
    }
    return null
  }

  // Grammar: sum = product (('+'|'-') product)*; product = power (('*'|'/'|'%') power)*;
  // power = unary ('^' power)?; unary = '-' unary | atom; atom = number | '(' sum ')'.
  const sum = (): number | null => {
    let left = product()
    let op = takeOp('+-')
    while (left !== null && op) {
      const right = product()
      if (right === null) {
        return null
      }
      left = op === '+' ? left + right : left - right
      op = takeOp('+-')
    }
    return left
  }
  const product = (): number | null => {
    let left = power()
    let op = takeOp('*/%')
    while (left !== null && op) {
      const right = power()
      if (right === null) {
        return null
      }
      left = op === '*' ? left * right : op === '/' ? left / right : left % right
      op = takeOp('*/%')
    }
    return left
  }
  const power = (): number | null => {
    const base = unary()
    if (base === null || !takeOp('^')) {
      return base
    }
    const exponent = power()
    return exponent === null ? null : base ** exponent
  }
  const unary = (): number | null => {
    if (takeOp('-')) {
      const value = unary()
      return value === null ? null : -value
    }
    if (takeOp('+')) {
      return unary()
    }
    return atom()
  }
  const atom = (): number | null => {
    const token = peek()
    if (token?.kind === 'number') {
      position += 1
      return token.value
    }
    if (takeOp('(')) {
      const value = sum()
      return value !== null && takeOp(')') ? value : null
    }
    return null
  }

  const value = sum()
  if (value === null || position !== tokens.length || !Number.isFinite(value)) {
    return null
  }
  return value
}

/** A result for display: no float noise like 0.30000000000000004. */
export function formatSum(value: number): string {
  return String(Number(value.toPrecision(12)))
}
