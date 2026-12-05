type Value = string | number | boolean | null | undefined

const tokens = /\s*(?:(?<binding>[$%]\{[^{}]+\})|(?<literal>"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|\d+(?:\.\d+)?|true\b|false\b|null\b|undefined\b)|(?<operator>===|!==|>=|<=|&&|\|\||[()+\-*/%<>!?:]))/y
const levels = [['||'], ['&&'], ['===', '!=='], ['>', '<', '>=', '<='], ['+', '-'], ['*', '/', '%']]

function operand(value: unknown): Value {
  return value == null || typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean' ? value : undefined
}

function compute(operator: string, left: Value, right: Value): Value {
  switch (operator) {
    case '||': return left || right
    case '&&': return left && right
    case '===': return left === right
    case '!==': return left !== right
    case '>': return Number(left) > Number(right)
    case '<': return Number(left) < Number(right)
    case '>=': return Number(left) >= Number(right)
    case '<=': return Number(left) <= Number(right)
    case '+': return typeof left === 'string' || typeof right === 'string' ? String(left) + String(right) : Number(left) + Number(right)
    case '-': return Number(left) - Number(right)
    case '*': return Number(left) * Number(right)
    case '/': return Number(left) / Number(right)
    case '%': return Number(left) % Number(right)
  }
}

/** Parse the card's declarative expression subset. Tokens are interpreted as data only. */
export function evaluateUi5CardExpression(expression: string, lookup: (path: string) => unknown): Value {
  // Limit nesting and work independently of the length of any value returned by a binding.
  if (expression.length > 4096)
    return undefined
  const source = expression.trim()
  const input: Array<{ binding?: string, literal?: string, operator?: string }> = []
  for (let index = 0; index < source.length;) {
    tokens.lastIndex = index
    const match = tokens.exec(source)
    if (!match || input.length >= 256)
      return undefined
    input.push(match.groups ?? {})
    index = tokens.lastIndex
  }
  let cursor = 0
  function accept(operator: string) {
    if (input[cursor]?.operator !== operator)
      return false
    cursor++
    return true
  }
  function required(operator: string) {
    if (!accept(operator))
      throw new SyntaxError('Invalid card expression')
  }
  function primary(): Value {
    if (accept('!'))
      return !primary()
    if (accept('-'))
      return -Number(primary())
    if (accept('(')) {
      const value = conditional()
      required(')')
      return value
    }
    const token = input[cursor++]
    if (token?.binding)
      return operand(lookup(token.binding.slice(2, -1)))
    const literal = token?.literal
    if (literal === undefined)
      throw new SyntaxError('Invalid card expression')
    if (literal === 'undefined')
      return undefined
    if (literal.startsWith('\''))
      return literal.slice(1, -1).replace(/\\(['\\])/g, '$1')
    return JSON.parse(literal) as Value
  }
  function binary(level: number): Value {
    const allowed = levels[level]
    if (!allowed)
      return primary()
    let value = binary(level + 1)
    let operator = input[cursor]?.operator
    while (operator && allowed.includes(operator)) {
      cursor++
      value = compute(operator, value, binary(level + 1))
      operator = input[cursor]?.operator
    }
    return value
  }
  function conditional(): Value {
    const condition = binary(0)
    if (!accept('?'))
      return condition
    const truthy = conditional()
    required(':')
    const falsy = conditional()
    return condition ? truthy : falsy
  }
  try {
    const value = conditional()
    return cursor === input.length ? value : undefined
  }
  catch {
    return undefined
  }
}
