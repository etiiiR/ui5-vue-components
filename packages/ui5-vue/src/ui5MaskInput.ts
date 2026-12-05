import type { Ui5InputBaseProps, Ui5InputBasePublicApi, Ui5ManagedObjectEvent } from './ui5InputBase'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'

export interface Ui5MaskInputRule {
  maskFormatSymbol: string
  regex: string
  getMaskFormatSymbol?: () => string
  getRegex?: () => string
  destroy?: () => unknown
}
export interface Ui5MaskInputProps extends Ui5InputBaseProps {
  mask?: string | null
  placeholderSymbol?: string
  showClearIcon?: boolean
  rules?: Ui5MaskInputRule[]
}
export interface Ui5MaskInputLiveChangeEvent extends Ui5ManagedObjectEvent {
  readonly type: 'liveChange'
  getParameter: (name: 'value' | 'previousValue') => string | undefined
}
export interface Ui5MaskInputSubmitEvent extends Ui5ManagedObjectEvent {
  readonly type: 'submit'
  getParameter: (name: 'value') => string | undefined
}
export interface Ui5MaskInputPublicApi extends Ui5InputBasePublicApi {
  getMetadata: () => Ui5ManagedObjectMetadata
  getMask: () => string | null
  getDOMValue: () => string
  setMask: (mask: string | null) => Ui5MaskInputPublicApi
  getPlaceholderSymbol: () => string
  setPlaceholderSymbol: (symbol: string) => Ui5MaskInputPublicApi
  getRules: () => Ui5MaskInputRule[]
  addRule: (rule: Ui5MaskInputRule) => Ui5MaskInputPublicApi
  insertRule: (rule: Ui5MaskInputRule, index: number) => Ui5MaskInputPublicApi
  removeRule: (rule: Ui5MaskInputRule | number) => Ui5MaskInputRule | null
  removeAllRules: () => Ui5MaskInputRule[]
}

export interface Ui5MaskToken {
  kind: 'literal' | 'rule'
  value: string
  regex?: RegExp
}

function ruleValue(rule: Ui5MaskInputRule) {
  return {
    maskFormatSymbol: rule.getMaskFormatSymbol?.() ?? rule.maskFormatSymbol,
    regex: rule.getRegex?.() ?? rule.regex,
  }
}

export function tokenizeUi5Mask(mask: string | null | undefined, rules: Ui5MaskInputRule[]): Ui5MaskToken[] {
  const effectiveRules = rules.length ? rules : [{ maskFormatSymbol: 'a', regex: '[A-Za-z]' }, { maskFormatSymbol: '9', regex: '[0-9]' }]
  const ruleBySymbol = new Map(effectiveRules.map((rule) => {
    const value = ruleValue(rule)
    return [value.maskFormatSymbol, value.regex] as const
  }))
  const tokens: Ui5MaskToken[] = []
  for (let index = 0; index < (mask ?? '').length; index++) {
    const char = mask![index]!
    if (char === '^') {
      const escaped = mask![index + 1]
      if (escaped) {
        tokens.push({ kind: 'literal', value: escaped })
        index++
      }
      else {
        tokens.push({ kind: 'literal', value: '^' })
      }
      continue
    }
    const expression = ruleBySymbol.get(char)
    if (expression === undefined) {
      tokens.push({ kind: 'literal', value: char })
      continue
    }
    let regex: RegExp | undefined
    try {
      regex = new RegExp(`^(?:${expression})$`, 'u')
    }
    catch {
      regex = undefined
    }
    tokens.push({ kind: 'rule', value: char, regex })
  }
  return tokens
}

/** Format a value with immutable mask literals and optional empty-position markers. */
export function formatUi5MaskValue(value: string, mask: string | null | undefined, rules: Ui5MaskInputRule[], placeholder = '_', showPlaceholders = false) {
  if (!mask)
    return value
  const tokens = tokenizeUi5Mask(mask, rules)
  const source = [...value]
  let sourceIndex = 0
  const entered: Array<string | undefined> = []
  for (const [tokenIndex, token] of tokens.entries()) {
    if (token.kind === 'literal') {
      if (source[sourceIndex] === token.value)
        sourceIndex++
      continue
    }
    let match: string | undefined
    const nextRule = tokens.slice(tokenIndex + 1).find(current => current.kind === 'rule')
    while (sourceIndex < source.length) {
      const candidate = source[sourceIndex]!
      if (candidate !== placeholder && !token.regex?.test(candidate) && nextRule?.regex?.test(candidate))
        break
      sourceIndex++
      if (candidate !== placeholder && token.regex?.test(candidate)) {
        match = candidate
        break
      }
    }
    entered.push(match)
  }
  let ruleIndex = 0
  const hasEnteredRule = entered.some(Boolean)
  return tokens.map((token) => {
    if (token.kind === 'rule') {
      const current = entered[ruleIndex++]
      return current ?? (showPlaceholders ? placeholder : '')
    }
    return showPlaceholders || hasEnteredRule ? token.value : ''
  }).join('')
}

export function normalizeUi5MaskValue(value: string, mask: string | null | undefined, rules: Ui5MaskInputRule[], placeholder = '_') {
  return formatUi5MaskValue(value, mask, rules, placeholder, false)
}
