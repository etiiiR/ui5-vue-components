/**
 * Adaptive Cards templating (the `adaptivecards-templating` `Template#expand` that sap.ui.integration
 * AdaptiveContent runs when the content has `$data` or a data section):
 * - `${expression}` bindings: a binding that is the whole string keeps the value's type, otherwise it is
 *   interpolated. A binding that cannot be resolved is left as written, like the SDK does.
 * - `$data` on an element changes its data context; an array repeats the element once per entry.
 * - `$when` drops the element when it evaluates to false.
 * - `$root`, `$data` and `$index` in expressions; bare names read the current `$data`.
 *
 * Expressions use a parsed subset of the Adaptive Expression Language (no `eval`): literals, property and
 * index access, `!`, unary `-`, `* / %`, `+ -` (`+` also joins strings), comparisons, `&& ||`, and the
 * common prebuilt functions listed in `functions`.
 */

interface TemplateContext {
  $root: unknown
  $data: unknown
  $index?: number
}

type Node
  = | { kind: 'literal', value: unknown }
    | { kind: 'name', name: string }
    | { kind: 'member', target: Node, key: Node }
    | { kind: 'call', name: string, args: Node[] }
    | { kind: 'unary', operator: string, operand: Node }
    | { kind: 'binary', operator: string, left: Node, right: Node }

const unresolved = Symbol('unresolved')

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

function tokenize(source: string) {
  const tokens: string[] = []
  const pattern = /\s*(\d+(?:\.\d+)?|'(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"|[$A-Z_][\w$]*|&&|\|\||[=!<>]=|[-+*/%!<>()[\].,])/iy
  let index = 0
  while (index < source.length) {
    if (!source.slice(index).trim())
      break
    pattern.lastIndex = index
    const match = pattern.exec(source)
    if (!match)
      throw new SyntaxError(`Unexpected "${source.slice(index)}"`)
    tokens.push(match[1]!)
    index = pattern.lastIndex
  }
  return tokens
}

const precedence: Record<string, number> = { '||': 1, '&&': 2, '==': 3, '!=': 3, '<': 4, '<=': 4, '>': 4, '>=': 4, '+': 5, '-': 5, '*': 6, '/': 6, '%': 6 }

function parse(source: string): Node {
  const tokens = tokenize(source)
  let position = 0
  const peek = () => tokens[position]
  const take = (expected?: string) => {
    const token = tokens[position++]
    if (token === undefined || (expected !== undefined && token !== expected))
      throw new SyntaxError(`Expected ${expected ?? 'a value'}`)
    return token
  }
  function primary(): Node {
    const token = take()
    let node: Node
    if (token === '(') {
      node = expression(0)
      take(')')
    }
    else if (token === '!' || token === '-') {
      return { kind: 'unary', operator: token, operand: primary() }
    }
    else if (/^\d/.test(token)) {
      node = { kind: 'literal', value: Number(token) }
    }
    else if (/^['"]/.test(token)) {
      node = { kind: 'literal', value: token.slice(1, -1).replace(/\\(.)/g, '$1') }
    }
    else if (token === 'true' || token === 'false' || token === 'null') {
      node = { kind: 'literal', value: token === 'null' ? null : token === 'true' }
    }
    else if (/^[$A-Z_]/i.test(token)) {
      if (peek() === '(') {
        take('(')
        const args: Node[] = []
        while (peek() !== ')') {
          args.push(expression(0))
          if (peek() === ',')
            take(',')
          else
            break
        }
        take(')')
        node = { kind: 'call', name: token, args }
      }
      else {
        node = { kind: 'name', name: token }
      }
    }
    else {
      throw new SyntaxError(`Unexpected "${token}"`)
    }
    while (peek() === '.' || peek() === '[') {
      if (take() === '.') {
        node = { kind: 'member', target: node, key: { kind: 'literal', value: take() } }
      }
      else {
        node = { kind: 'member', target: node, key: expression(0) }
        take(']')
      }
    }
    return node
  }
  function expression(minimum: number): Node {
    let left = primary()
    for (let operator = peek(); operator && precedence[operator] !== undefined && precedence[operator]! > minimum; operator = peek()) {
      take()
      left = { kind: 'binary', operator, left, right: expression(precedence[operator]!) }
    }
    return left
  }
  const node = expression(0)
  if (position < tokens.length)
    throw new SyntaxError(`Unexpected "${tokens[position]}"`)
  return node
}

function text(value: unknown) {
  return value == null ? '' : typeof value === 'object' ? JSON.stringify(value) : String(value)
}

function size(value: unknown) {
  return typeof value === 'string' || Array.isArray(value) ? value.length : isRecord(value) ? Object.keys(value).length : 0
}

function empty(value: unknown) {
  return value == null || (size(value) === 0 && (typeof value === 'string' || typeof value === 'object'))
}

function numeric(values: readonly unknown[]) {
  return values.flat().map(Number)
}

/** The prebuilt functions of the expression language that card templates commonly use. */
const functions: Record<string, (...args: unknown[]) => unknown> = {
  if: (condition, yes, no) => condition ? yes : no,
  not: value => !value,
  and: (...values) => values.every(Boolean),
  or: (...values) => values.some(Boolean),
  equals: (a, b) => a === b,
  exists: value => value !== undefined && value !== null,
  empty,
  length: size,
  count: size,
  concat: (...values) => values.every(Array.isArray) ? values.flat() : values.map(text).join(''),
  string: text,
  int: value => Math.trunc(Number(value)),
  float: value => Number(value),
  bool: value => Boolean(value) && value !== 'false',
  toUpper: value => text(value).toUpperCase(),
  toLower: value => text(value).toLowerCase(),
  trim: value => text(value).trim(),
  substring: (value, start, length) => text(value).substr(Number(start), length === undefined ? undefined : Number(length)),
  replace: (value, search, replacement) => text(value).split(text(search)).join(text(replacement)),
  split: (value, separator) => text(value).split(text(separator)),
  join: (values, separator) => Array.isArray(values) ? values.map(text).join(text(separator)) : text(values),
  contains: (collection, value) => typeof collection === 'string' ? collection.includes(text(value)) : Array.isArray(collection) ? collection.includes(value) : isRecord(collection) && Object.hasOwn(collection, text(value)),
  startsWith: (value, prefix) => text(value).startsWith(text(prefix)),
  endsWith: (value, suffix) => text(value).endsWith(text(suffix)),
  first: value => Array.isArray(value) ? value[0] : typeof value === 'string' ? value[0] : undefined,
  last: value => Array.isArray(value) ? value.at(-1) : typeof value === 'string' ? value.at(-1) : undefined,
  add: (a, b) => typeof a === 'string' || typeof b === 'string' ? text(a) + text(b) : Number(a) + Number(b),
  sub: (a, b) => Number(a) - Number(b),
  mul: (a, b) => Number(a) * Number(b),
  div: (a, b) => Number(a) / Number(b),
  mod: (a, b) => Number(a) % Number(b),
  max: (...values) => Math.max(...numeric(values)),
  min: (...values) => Math.min(...numeric(values)),
  sum: values => numeric([values]).reduce((total, value) => total + value, 0),
  average: (values) => {
    const list = numeric([values])
    return list.length ? list.reduce((total, value) => total + value, 0) / list.length : 0
  },
  round: (value, digits) => Number(Number(value).toFixed(Number(digits ?? 0))),
  formatNumber: (value, digits, locale) => new Intl.NumberFormat(typeof locale === 'string' ? locale : undefined, { minimumFractionDigits: Number(digits ?? 0), maximumFractionDigits: Number(digits ?? 0) }).format(Number(value)),
  json: value => typeof value === 'string' ? JSON.parse(value) : value,
}

function evaluate(node: Node, context: TemplateContext): unknown {
  switch (node.kind) {
    case 'literal':
      return node.value
    case 'name':
      if (node.name === '$root' || node.name === '$data' || node.name === '$index')
        return context[node.name]
      return isRecord(context.$data) && Object.hasOwn(context.$data, node.name) ? context.$data[node.name] : unresolved
    case 'member': {
      const target = evaluate(node.target, context)
      const key = evaluate(node.key, context)
      if (target === unresolved || target == null || typeof target !== 'object' || (typeof key !== 'string' && typeof key !== 'number'))
        return unresolved
      return Object.hasOwn(target, key) ? (target as Record<string, unknown>)[key] : unresolved
    }
    case 'call': {
      const fn = Object.hasOwn(functions, node.name) ? functions[node.name] : undefined
      if (!fn)
        return unresolved
      // `if` only evaluates the branch it returns.
      if (node.name === 'if') {
        const [condition, yes, no] = node.args
        return condition && evaluate(condition, context) ? (yes ? evaluate(yes, context) : undefined) : (no ? evaluate(no, context) : undefined)
      }
      const args = node.args.map(arg => evaluate(arg, context))
      return fn(...args.map(arg => arg === unresolved ? undefined : arg))
    }
    case 'unary': {
      const value = evaluate(node.operand, context)
      return node.operator === '!' ? !(value === unresolved ? undefined : value) : value === unresolved ? unresolved : -Number(value)
    }
    case 'binary': {
      if (node.operator === '&&' || node.operator === '||') {
        const left = evaluate(node.left, context)
        const truthy = left !== unresolved && Boolean(left)
        if (node.operator === '&&' ? !truthy : truthy)
          return truthy
        const right = evaluate(node.right, context)
        return right !== unresolved && Boolean(right)
      }
      const left = evaluate(node.left, context)
      const right = evaluate(node.right, context)
      if (node.operator === '==')
        return (left === unresolved ? undefined : left) === (right === unresolved ? undefined : right)
      if (node.operator === '!=')
        return (left === unresolved ? undefined : left) !== (right === unresolved ? undefined : right)
      if (left === unresolved || right === unresolved)
        return unresolved
      switch (node.operator) {
        case '+': return typeof left === 'string' || typeof right === 'string' ? text(left) + text(right) : Number(left) + Number(right)
        case '-': return Number(left) - Number(right)
        case '*': return Number(left) * Number(right)
        case '/': return Number(left) / Number(right)
        case '%': return Number(left) % Number(right)
        case '<': return (left as number) < (right as number)
        case '<=': return (left as number) <= (right as number)
        case '>': return (left as number) > (right as number)
        default: return (left as number) >= (right as number)
      }
    }
  }
}

function evaluateSource(source: string, context: TemplateContext) {
  try {
    const value = evaluate(parse(source), context)
    return value === undefined ? unresolved : value
  }
  catch {
    return unresolved
  }
}

const binding = /\$\{((?:[^{}'"]|'[^']*'|"[^"]*")*)\}/g

function expandString(value: string, context: TemplateContext): unknown {
  const whole = /^\$\{((?:[^{}'"]|'[^']*'|"[^"]*")*)\}$/.exec(value)
  if (whole) {
    const result = evaluateSource(whole[1]!, context)
    return result === unresolved ? value : result
  }
  return value.replace(binding, (match, source: string) => {
    const result = evaluateSource(source, context)
    return result === unresolved ? match : text(result)
  })
}

/** The contexts an element is rendered in: one per `$data` entry, none when `$when` is false. */
function contextsFor(element: Record<string, unknown>, context: TemplateContext): TemplateContext[] {
  let contexts = [context]
  if (Object.hasOwn(element, '$data')) {
    const data = typeof element.$data === 'string' ? expandString(element.$data, context) : expandValue(element.$data, context)
    contexts = Array.isArray(data)
      ? data.map(($data, $index) => ({ $root: context.$root, $data, $index }))
      : [{ ...context, $data: data }]
  }
  if (Object.hasOwn(element, '$when')) {
    contexts = contexts.filter((itemContext) => {
      const condition = typeof element.$when === 'string' ? expandString(element.$when, itemContext) : element.$when
      return condition === true || condition === 'true'
    })
  }
  return contexts
}

function expandObject(element: Record<string, unknown>, context: TemplateContext) {
  return Object.fromEntries(Object.entries(element)
    .filter(([key]) => key !== '$data' && key !== '$when')
    .map(([key, value]) => [key, expandValue(value, context)]))
}

function expandValue(value: unknown, context: TemplateContext): unknown {
  if (typeof value === 'string')
    return expandString(value, context)
  if (Array.isArray(value)) {
    return value.flatMap(entry => isRecord(entry) && (Object.hasOwn(entry, '$data') || Object.hasOwn(entry, '$when'))
      ? contextsFor(entry, context).map(entryContext => expandObject(entry, entryContext))
      : [expandValue(entry, context)])
  }
  if (isRecord(value)) {
    const [entryContext] = Object.hasOwn(value, '$data') || Object.hasOwn(value, '$when') ? contextsFor(value, context) : [context]
    return entryContext ? expandObject(value, entryContext) : undefined
  }
  return value
}

/** Expands an Adaptive Card template against `data` (available as `$root` and as the first `$data`). */
export function expandAdaptiveTemplate(template: unknown, data: unknown): unknown {
  return expandValue(template, { $root: data, $data: data })
}
