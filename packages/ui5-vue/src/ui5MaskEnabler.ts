/**
 * SAPUI5 1.153 sap.m.MaskEnabler (as mixed into sap.m.MaskInput), without the UI5 runtime.
 * The host owns the DOM input and the committed value; this class owns the mask state machine.
 */

const ESCAPE_CHARACTER = '^'
const MIN_BROWSER_DELAY = 4

export interface Ui5MaskEnablerRule { maskFormatSymbol: string, regex: string }

export interface Ui5MaskEnablerHost {
  getInput: () => HTMLInputElement | null
  getEditable: () => boolean
  getMask: () => string | null
  getPlaceholderSymbol: () => string
  getRules: () => Ui5MaskEnablerRule[]
  /** The committed `value` property. */
  getValue: () => string
  /** InputBase#updateDomValue */
  updateDomValue: (value: string) => void
  /** InputBase#setValue followed by fireChangeEvent */
  commitValue: (value: string) => void
  fireLiveChange: (value: string, previousValue: string) => void
  isRtl: () => boolean
}

interface Ui5MaskKey {
  sChar: string
  bCtrlKey: boolean
  bAltKey: boolean
  bMetaKey: boolean
  bShift: boolean
  bInsert: boolean
  bBackspace: boolean
  bDelete: boolean
  bEscape: boolean
  bEnter: boolean
  bArrowRight: boolean
  bArrowLeft: boolean
  bHome: boolean
  bEnd: boolean
  bShiftLeftOrRightArrow: boolean
  bBeforeSpace: boolean
}

interface Ui5MaskSelection { iFrom: number, iTo: number, bHasSelection: boolean }

class CharArray {
  readonly aInitial: string[]
  aContent: string[]
  constructor(content: string[]) {
    this.aInitial = content.slice(0)
    this.aContent = content
  }

  setCharAt(char: string, position: number) {
    this.aContent[position] = char
  }

  charAt(position: number) {
    return this.aContent[position]
  }

  toString() {
    return this.aContent.join('')
  }

  differsFromOriginal() {
    return this.differsFrom(this.aInitial)
  }

  differsFrom(value: string | string[]) {
    if (value.length !== this.aContent.length)
      return true
    for (let index = 0; index < value.length; index++) {
      if (value[index] !== this.aContent[index])
        return true
    }
    return false
  }

  getSize() {
    return this.aContent.length
  }
}

class TestRules {
  constructor(private readonly rules: (RegExp | null)[]) {}

  nextTo(position = -1) {
    do
      position++
    while (position < this.rules.length && !this.rules[position])
    return position
  }

  previousTo(position: number) {
    do
      position--
    while (!this.rules[position] && position > 0)
    return position
  }

  hasRuleAt(index: number) {
    return Boolean(this.rules[index])
  }

  applyCharAt(char: string, index: number) {
    return Boolean(this.rules[index]?.test(char))
  }
}

// MaskEnabler#_isRtlChar character ranges, as code points.
const range = (from: number, to: number) => `${String.fromCharCode(from)}-${String.fromCharCode(to)}`
const LTR_CHARS = `A-Za-z${[[0xC0, 0xD6], [0xD8, 0xF6], [0xF8, 0x2B8], [0x300, 0x590], [0x800, 0x1FFF], [0x2C00, 0xFB1C], [0xFDFE, 0xFE6F], [0xFEFD, 0xFFFF]].map(([from, to]) => range(from!, to!)).join('')}`
const RTL_CHARS = [[0x591, 0x7FF], [0xFB1D, 0xFDFD], [0xFE70, 0xFEFC]].map(([from, to]) => range(from!, to!)).join('')

const RTL_DIR_CHECK = new RegExp(`^[^${LTR_CHARS}]*[${RTL_CHARS}]`)

export class Ui5MaskEnabler {
  private tempValue = new CharArray([])
  private rules = new TestRules([])
  private maskLength = 0
  private userInputStartPosition = 0
  private oldInputValue: string | null = null
  private previousValue: string | undefined
  private checkForLiveChange = false
  private cutInProgress = false
  private caretTimeout: ReturnType<typeof setTimeout> | undefined

  constructor(private readonly host: Ui5MaskEnablerHost) {
    this.setupMaskVariables()
  }

  /** MaskEnabler#_setupMaskVariables */
  setupMaskVariables() {
    const mask = this.host.getMask()
    const skipIndexes = getSkipIndexes(mask)
    const maskArray = getMaskArray(mask, skipIndexes)
    const rules = this.host.getRules()
    const placeholder = this.host.getPlaceholderSymbol()
    const findRule = (char: string) => rules.find(rule => rule.maskFormatSymbol === char)
    const initial = maskArray.map((char, index) => !skipIndexes.includes(index) && findRule(char) ? placeholder : char)
    const testRules = maskArray.map((char, index) => {
      const rule = skipIndexes.includes(index) ? undefined : findRule(char)
      return rule ? new RegExp(rule.regex) : null
    })
    this.tempValue = new CharArray(initial)
    this.maskLength = testRules.length
    this.rules = new TestRules(testRules)
    this.userInputStartPosition = this.rules.nextTo()
  }

  /** The value shown when the field is empty and focused (MaskEnabler#_getPlaceholder). */
  getEmptyMaskValue() {
    return this.tempValue.aInitial.join('')
  }

  /** MaskEnabler#setValue (after InputBase#setValue). */
  setValue(value: string) {
    this.oldInputValue = value
    if (this.tempValue.aInitial.join('') !== value)
      this.applyRules(value)
  }

  /** MaskEnabler#_isValueEmpty */
  isValueEmpty() {
    return this.domValue() === this.tempValue.aInitial.join('')
  }

  /** MaskEnabler#onfocusin */
  onFocusIn() {
    this.oldInputValue = this.domValue()
    if (!this.tempValue.differsFromOriginal() || !this.isValidInput(this.oldInputValue))
      this.applyMask()
    this.positionCaret(true)
  }

  /** MaskInput#onfocusout / MaskEnabler#_inputCompletedHandler */
  onFocusOut() {
    this.inputCompletedHandler()
  }

  /** MaskEnabler#oninput */
  onInput() {
    this.applyMask()
    this.positionCaret(false)
  }

  /** MaskEnabler#onpaste */
  onPaste() {
    this.checkForLiveChange = true
  }

  /** MaskEnabler#onkeypress */
  onKeyPress(event: KeyboardEvent) {
    if (!this.host.getEditable())
      return
    const key = parseKeyboardEvent(event, true)
    if (key.bCtrlKey || key.bAltKey || key.bMetaKey || key.bBeforeSpace)
      return
    const selection = this.getTextSelection()
    if (!key.bEnter && !key.bShiftLeftOrRightArrow && !key.bHome && !key.bEnd
      && !(key.bShift && key.bDelete) && !(key.bCtrlKey && key.bInsert) && !(key.bShift && key.bInsert)) {
      if (selection.bHasSelection) {
        this.resetTempValue(selection.iFrom, selection.iTo - 1)
        this.updateDomValue(this.tempValue.toString())
        this.setCursorPosition(Math.max(this.userInputStartPosition, selection.iFrom))
      }
      const position = this.rules.nextTo(selection.iFrom - 1)
      if (position < this.maskLength)
        this.feedNextString(key.sChar, position)
      event.preventDefault()
    }
  }

  /**
   * MaskEnabler#_keyDownHandler. Returns true for Enter so the host can complete the input
   * (MaskEnabler#onkeydown leaves Enter to the InputBase handlers after completing).
   */
  onKeyDown(event: KeyboardEvent) {
    if (!this.host.getEditable())
      return
    const key = parseKeyboardEvent(event, false)
    if (!key.bShift && (key.bArrowRight || key.bArrowLeft)) {
      const cursor = this.getCursorPosition()
      const selection = this.getTextSelection()
      const direction = this.determineArrowKeyDirection(key, selection)
      let next = this.isRtlMode() && selection.bHasSelection
        ? this.determineRtlCaretPositionFromSelection(direction)
        : this.rules[direction](cursor)
      if (this.isWebkitProblematicCase())
        next = this.fixWebkitBorderPositions(next, direction)
      this.setCursorPosition(next)
      event.preventDefault()
    }
    else if (key.bEscape) {
      const edited = this.tempValue.aContent.join('') !== this.tempValue.aInitial.join('')
      this.applyAndUpdate(this.oldInputValue ?? '')
      this.positionCaret(true)
      event.preventDefault()
      // MaskEnabler#onsapescape: an edited field also gets InputBase#onsapescape, which restores the last value.
      if (edited && this.domValue() !== this.host.getValue())
        this.updateDomValue(this.host.getValue())
      this.checkForLiveChange = true
    }
    else if (key.bEnter) {
      this.inputCompletedHandler()
    }
    else if ((!key.bShift && key.bDelete) || key.bBackspace) {
      this.revertKey(key)
      event.preventDefault()
    }
  }

  /** MaskEnabler#oncut */
  onCut() {
    const selection = this.getTextSelection()
    if (!selection.bHasSelection)
      return
    this.resetTempValue(selection.iFrom, selection.iTo - 1)
    this.cutInProgress = true
    const value = this.tempValue.toString()
    const position = Math.max(this.userInputStartPosition, selection.iFrom)
    const content = this.tempValue.aContent.slice(0)
    setTimeout(() => {
      this.tempValue.aContent = content
      this.checkForLiveChange = true
      this.cutInProgress = false
      this.updateDomValue(value)
      setTimeout(() => this.setCursorPosition(position), MIN_BROWSER_DELAY)
    }, MIN_BROWSER_DELAY)
  }

  dispose() {
    clearTimeout(this.caretTimeout)
  }

  private domValue() {
    return this.host.getInput()?.value ?? ''
  }

  private updateDomValue(value: string) {
    this.host.updateDomValue(value)
    if (this.checkForLiveChange && value !== this.previousValue) {
      this.host.fireLiveChange(value, this.previousValue ?? '')
      this.previousValue = value
    }
    this.checkForLiveChange = false
  }

  private applyMask() {
    if (!this.host.getEditable())
      return
    this.applyAndUpdate(this.domValue())
  }

  private applyAndUpdate(value: string) {
    if (this.previousValue === undefined || this.previousValue === '') {
      this.previousValue = this.tempValue.toString()
      this.checkForLiveChange = false
    }
    else if (!this.cutInProgress) {
      this.checkForLiveChange = true
    }
    this.applyRules(value)
    this.updateDomValue(this.tempValue.toString())
  }

  private resetTempValue(from?: number, to?: number) {
    const placeholder = this.host.getPlaceholderSymbol()
    if (from === undefined) {
      from = 0
      to = this.tempValue.getSize() - 1
    }
    for (let index = from; index <= (to ?? -1); index++) {
      if (this.rules.hasRuleAt(index))
        this.tempValue.setCharAt(placeholder, index)
    }
  }

  private applyRules(input: string) {
    if (this.tempValue.toString() === input)
      return
    const placeholder = this.host.getPlaceholderSymbol()
    let inputIndex = 0
    for (let maskIndex = 0; maskIndex < this.maskLength; maskIndex++) {
      if (this.rules.hasRuleAt(maskIndex)) {
        this.tempValue.setCharAt(placeholder, maskIndex)
        let matched = false
        if (input.length) {
          do {
            const char = input.charAt(inputIndex)
            inputIndex++
            if (this.rules.applyCharAt(char, maskIndex)) {
              this.tempValue.setCharAt(char, maskIndex)
              matched = true
            }
          } while (!matched && inputIndex < input.length)
        }
        if (!matched) {
          this.resetTempValue(maskIndex + 1, this.maskLength - 1)
          break
        }
      }
      else if (this.tempValue.charAt(maskIndex) === input.charAt(inputIndex)) {
        inputIndex++
      }
    }
  }

  /** MaskInput#_revertKey */
  private revertKey(key: Ui5MaskKey) {
    const selection = this.getTextSelection()
    let begin = selection.iFrom
    let end = selection.iTo
    let start = begin
    if (!selection.bHasSelection) {
      if (key.bBackspace) {
        start = begin = this.rules.previousTo(begin)
      }
      else if (key.bDelete) {
        const placeholder = this.host.getPlaceholderSymbol()
        const length = this.tempValue.aContent.length
        while ((this.tempValue.aContent[begin] === placeholder || this.tempValue.aInitial[begin] !== placeholder) && begin < length)
          begin++
        end = begin
      }
    }
    if (key.bBackspace || (key.bDelete && selection.bHasSelection))
      end = end - 1
    this.resetTempValue(begin, end)
    this.checkForLiveChange = true
    this.updateDomValue(this.tempValue.toString())
    this.setCursorPosition(Math.max(this.userInputStartPosition, start))
  }

  private feedNextString(next: string, position: number) {
    let placed = false
    for (const char of next.split('')) {
      if (this.rules.applyCharAt(char, position)) {
        placed = true
        this.tempValue.setCharAt(char, position)
        position = this.rules.nextTo(position)
      }
    }
    if (placed) {
      this.checkForLiveChange = true
      this.updateDomValue(this.tempValue.toString())
      this.setCursorPosition(position)
    }
  }

  private inputCompletedHandler() {
    const newValue = this.domValue()
    if (this.tempValue.differsFrom(newValue))
      this.applyAndUpdate(newValue)
    const differs = this.tempValue.differsFromOriginal()
    const value = differs ? this.tempValue.toString() : ''
    const emptyPreviousDomValue = !this.oldInputValue || !this.host.getValue()
    if (emptyPreviousDomValue && (!newValue || !differs)) {
      this.updateDomValue('')
      return
    }
    if (this.oldInputValue !== this.tempValue.toString()) {
      this.host.commitValue(value)
      this.oldInputValue = value
    }
  }

  private positionCaret(selectAllIfCompleted: boolean) {
    const maskLength = (this.host.getMask() ?? '').length
    clearTimeout(this.caretTimeout)
    let end = this.tempValue.toString().indexOf(this.host.getPlaceholderSymbol())
    if (end < 0)
      end = maskLength
    this.caretTimeout = setTimeout(() => {
      const input = this.host.getInput()
      if (!input || input !== document.activeElement)
        return
      if (selectAllIfCompleted && end === maskLength)
        input.setSelectionRange(0, end)
      else
        this.setCursorPosition(end)
    }, MIN_BROWSER_DELAY)
  }

  private isValidInput(input: string) {
    const placeholder = this.host.getPlaceholderSymbol()
    for (let index = 0; index < input.length; index++) {
      const char = input[index]!
      if (this.rules.hasRuleAt(index) && !this.rules.applyCharAt(char, index) && char !== placeholder)
        return false
      if (!this.rules.hasRuleAt(index) && char !== this.tempValue.charAt(index))
        return false
    }
    return true
  }

  private getTextSelection(): Ui5MaskSelection {
    const input = this.host.getInput()
    const from = input?.selectionStart ?? 0
    const to = input?.selectionEnd ?? 0
    return { iFrom: from, iTo: to, bHasSelection: to - from !== 0 }
  }

  private getCursorPosition() {
    return this.host.getInput()?.selectionStart ?? 0
  }

  private setCursorPosition(position: number) {
    const target = Math.max(0, position)
    this.host.getInput()?.setSelectionRange(target, target)
  }

  private isRtlMode() {
    return this.host.isRtl()
  }

  private containsRtlChars() {
    const value = this.tempValue.toString()
    let contains = false
    for (const char of value)
      contains = RTL_DIR_CHECK.test(char)
    return contains
  }

  /** Device.browser.webkit is true for every Chromium/WebKit browser. */
  private isWebkitProblematicCase() {
    const webkit = typeof navigator !== 'undefined' && /AppleWebKit/.test(navigator.userAgent)
    return webkit && this.isRtlMode() && !this.containsRtlChars()
  }

  private determineArrowKeyDirection(key: Ui5MaskKey, selection: Ui5MaskSelection): 'nextTo' | 'previousTo' {
    if (!this.isRtlMode() || !this.containsRtlChars() || selection.bHasSelection)
      return key.bArrowRight ? 'nextTo' : 'previousTo'
    return key.bArrowRight ? 'previousTo' : 'nextTo'
  }

  private determineRtlCaretPositionFromSelection(direction: 'nextTo' | 'previousTo') {
    const selection = this.getTextSelection()
    if (direction === 'nextTo')
      return this.containsRtlChars() ? selection.iFrom : selection.iTo
    return this.containsRtlChars() ? selection.iTo : selection.iFrom
  }

  private fixWebkitBorderPositions(position: number, direction: 'nextTo' | 'previousTo') {
    const length = this.tempValue.toString().length
    if (direction === 'nextTo') {
      if (position === 0 || position === length || position === 1)
        return 0
      if (position === length + 1)
        return 1
      return position
    }
    if (position === 0 || position === length - 1)
      return length
    if (position === -1 || position === length)
      return length - 1
    return position
  }
}

function getSkipIndexes(mask: string | null) {
  const skip: number[] = []
  let correction = 0
  let lastWasEscape = false
  for (let index = 0; index < (mask ?? '').length; index++) {
    if (mask![index] === ESCAPE_CHARACTER && !lastWasEscape) {
      skip.push(index - correction)
      lastWasEscape = true
      correction++
    }
    else {
      lastWasEscape = false
    }
  }
  return skip
}

function getMaskArray(mask: string | null, skipIndexes: number[]) {
  const chars = mask ? mask.split('') : []
  for (const index of skipIndexes)
    chars.splice(index, 1)
  return chars
}

/** MaskEnabler#_parseKeyBoardEvent; keypress carries the typed character. */
function parseKeyboardEvent(event: KeyboardEvent, keypress: boolean): Ui5MaskKey {
  const key = event.key
  const arrowRight = key === 'ArrowRight'
  const arrowLeft = key === 'ArrowLeft'
  const char = keypress && key.length === 1 ? key : ''
  return {
    sChar: char,
    bCtrlKey: event.ctrlKey,
    bAltKey: event.altKey,
    bMetaKey: event.metaKey,
    bShift: event.shiftKey,
    bInsert: key === 'Insert',
    bBackspace: key === 'Backspace',
    bDelete: key === 'Delete',
    bEscape: key === 'Escape',
    bEnter: key === 'Enter',
    bArrowRight: arrowRight,
    bArrowLeft: arrowLeft,
    bHome: key === 'Home',
    bEnd: key === 'End',
    bShiftLeftOrRightArrow: event.shiftKey && (arrowLeft || arrowRight),
    bBeforeSpace: keypress ? !char : false,
  }
}
