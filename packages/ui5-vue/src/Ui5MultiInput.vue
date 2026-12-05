<script setup lang="ts">
import type { CSSProperties } from 'vue'
import type { Ui5InputPublicApi } from './ui5Input'
import type { Ui5MultiInputProps, Ui5MultiInputPublicApi, Ui5MultiInputTokenUpdateEvent, Ui5MultiInputValidateTokenParameters, Ui5MultiInputValidator } from './ui5MultiInput'
import type { Ui5TokenizerEvent, Ui5TokenizerPublicApi, Ui5TokenizerRenderMode, Ui5TokenizerToken } from './ui5Tokenizer'
import { useUi5Messages } from '@ui5-vue/core/ui5Messages'
import { computed, getCurrentInstance, nextTick, onBeforeUnmount, onMounted, ref, toRaw, useId, watch } from 'vue'
import Ui5Input from './Ui5Input.vue'
import { ui5MultiInputWaitForAsyncValidation } from './ui5MultiInput'
import { ui5MultiInputMessages } from './ui5MultiInputMessages'
import Ui5Tokenizer from './Ui5Tokenizer.vue'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<Ui5MultiInputProps>(), {
  modelValue: undefined,
  value: undefined,
  tokens: undefined,
  suggestionItems: () => [],
  maxTokens: undefined,
  enabled: true,
  editable: true,
  showSuggestion: true,
  showValueHelp: true,
  placeholder: null,
  ariaLabel: undefined,
  enableMultiLineMode: false,
})
const emit = defineEmits<{
  'update:modelValue': [value: string]
  'update:value': [value: string]
  'update:tokens': [tokens: Ui5TokenizerToken[]]
  'update:maxTokens': [value: number | undefined]
  'update:enableMultiLineMode': [value: boolean]
  'input': [value: string, event: Event]
  'change': [value: string, event: Event]
  'focus': [event: FocusEvent]
  'blur': [event: FocusEvent]
  'liveChange': [event: { value: string, escPressed?: boolean, previousValue?: string }]
  'submit': [event: { value: string }]
  'suggestionItemSelected': [event: { selectedItem?: unknown, selectedRow?: unknown }]
  'tokenUpdate': [event: Ui5MultiInputTokenUpdateEvent]
  'tokenChange': [event: Ui5TokenizerEvent]
}>()
const messages = useUi5Messages(ui5MultiInputMessages)
const inputValue = ref('')
// Working copy of the tokens aggregation; v-model parents update `tokens` asynchronously.
const internalTokens = ref<Ui5TokenizerToken[]>(props.tokens ?? [])
watch(() => props.tokens, (value) => {
  if (value)
    internalTokens.value = value
})
const maxTokensState = ref(props.maxTokens)
watch(() => props.maxTokens, value => maxTokensState.value = value)
const inputRef = ref<Ui5InputPublicApi>()
const tokens = computed(() => internalTokens.value)
/** `_hideTokensOverLimit`: tokens beyond maxTokens stay in the aggregation but are not rendered. */
const visibleTokens = computed(() => maxTokensState.value ? tokens.value.slice(0, maxTokensState.value) : tokens.value)
const effectiveValue = computed(() => props.modelValue ?? props.value ?? inputValue.value)
let validators: Ui5MultiInputValidator[] = []
let tokenAddedBySuggestion = false
let suggestionOpenAtEnter = false

function writeValue(value: string) {
  inputValue.value = value
  if (inputRef.value?.getValue() !== value)
    inputRef.value?.setValue(value)
  emit('update:modelValue', value)
  emit('update:value', value)
}

function getItemValue(item: unknown, key: 'key' | 'text') {
  const candidate = item as Record<string, unknown> | null | undefined
  const getter = candidate?.[`get${key[0]!.toUpperCase()}${key.slice(1)}`]
  const value = typeof getter === 'function' ? getter.call(item) : candidate?.[key]
  return value == null ? '' : String(value)
}

function setTokenList(nextTokens: Ui5TokenizerToken[]) {
  internalTokens.value = nextTokens
  emit('update:tokens', nextTokens)
}
function fireTokensAdded(addedTokens: Ui5TokenizerToken[]) {
  emit('tokenUpdate', { type: 'added', addedTokens, removedTokens: [] })
  emit('tokenChange', { type: 'tokensChanged', addedTokens, removedTokens: [] })
}
function isSuggestionPopupOpen() {
  return Boolean(inputRef.value?._getIsSuggestionPopupOpen?.())
}

/** `_tokenExists`: tokens are unique by key only; tokens without a key never collide. */
function tokenExists(token: Ui5TokenizerToken) {
  return Boolean(token.key) && tokens.value.some(existing => existing.key === token.key)
}
/** `_addUniqueToken`. */
function addUniqueToken(token: Ui5TokenizerToken | null | undefined, validationCallback?: (validated: boolean) => void) {
  if (!token)
    return false
  const unique = !tokenExists(token)
  if (unique)
    setTokenList([...tokens.value, token])
  validationCallback?.(unique)
  return unique
}
/** `_getAsyncValidationCallback`. */
function asyncValidationCallback(remaining: Ui5MultiInputValidator[], text: string, suggestionObject: unknown, validationCallback?: (validated: boolean) => void) {
  return (token?: Ui5TokenizerToken | null) => {
    if (token)
      addValidateToken({ text, token, suggestionObject, validationCallback }, remaining)
    else
      validationCallback?.(false)
  }
}
/** `_validateToken`. */
function validateToken(parameters: Ui5MultiInputValidateTokenParameters, list: Ui5MultiInputValidator[] = validators) {
  let token = parameters.token ?? null
  const text = token?.text || parameters.text
  if (!list.length) {
    if (!token)
      parameters.validationCallback?.(false)
    return token
  }
  for (let index = 0; index < list.length; index++) {
    const result = list[index]!({
      text,
      suggestedToken: token,
      suggestionObject: parameters.suggestionObject,
      asyncCallback: asyncValidationCallback(list.slice(index + 1), text, parameters.suggestionObject, parameters.validationCallback),
    })
    if (result === ui5MultiInputWaitForAsyncValidation)
      return null
    if (!result) {
      parameters.validationCallback?.(false)
      return null
    }
    token = result
  }
  return token
}
/** `addValidateToken`. */
function addValidateToken(parameters: Ui5MultiInputValidateTokenParameters, list?: Ui5MultiInputValidator[]) {
  const token = validateToken(parameters, list)
  if (addUniqueToken(token, parameters.validationCallback))
    fireTokensAdded([token!])
}
/** `_validationCallback`: a validated text clears the input. */
function validationCallback(validated: boolean) {
  if (validated)
    writeValue('')
}
/** `_findItem` / `_getSuggestionItem`: exact match, or prefix match unless an exact match is required. */
function findSuggestionItem(text: string, exactMatch: boolean) {
  if (!text)
    return undefined
  const lower = text.toLowerCase()
  for (const item of props.suggestionItems) {
    const compare = getItemValue(item, 'text').toLowerCase()
    if (!compare)
      continue
    if (compare === lower || (!exactMatch && compare.startsWith(lower)))
      return item
  }
  return undefined
}
/** `_configureTokenOptions`. */
function configureTokenOptions(value: string, exactMatch: boolean, pasted = false, popupOpen = isSuggestionPopupOpen()) {
  const text = value && props.editable ? value.trim() : value
  const item = text && (exactMatch || pasted || popupOpen) ? findSuggestionItem(text, exactMatch) : undefined
  const token = item ? { key: getItemValue(item, 'key'), text: getItemValue(item, 'text') } : undefined
  return { text, item, token }
}
/** `_validateCurrentText`. */
function validateCurrentText(exactMatch = false, popupOpen?: boolean) {
  const { text, item, token } = configureTokenOptions(effectiveValue.value, exactMatch, false, popupOpen)
  if (!text)
    return
  if (item)
    tokenAddedBySuggestion = true
  if (!maxTokensState.value || tokens.value.length < maxTokensState.value)
    addValidateToken({ text, token, suggestionObject: item, validationCallback })
}

/** `_onSuggestionItemSelected`. */
function onSuggestionItemSelected(event: { selectedItem?: unknown, selectedRow?: unknown }) {
  emit('suggestionItemSelected', event)
  if (maxTokensState.value && tokens.value.length >= maxTokensState.value)
    return
  const item = event.selectedRow ?? event.selectedItem
  const token = event.selectedItem ? { key: getItemValue(event.selectedItem, 'key'), text: getItemValue(event.selectedItem, 'text') } : null
  if (item && !tokenAddedBySuggestion)
    addValidateToken({ text: effectiveValue.value, token, suggestionObject: item, validationCallback })
  tokenAddedBySuggestion = false
}

/** `_deleteTokens`. */
function deleteTokens(deleting: Ui5TokenizerToken[], keyCode?: number) {
  emit('tokenUpdate', { type: 'removed', addedTokens: [], removedTokens: deleting })
  const removable = new Set(deleting.filter(token => props.editable && props.enabled && token.editable !== false).map(token => toRaw(token)))
  const remaining = tokens.value.filter(token => !removable.has(toRaw(token)))
  setTokenList(remaining)
  void nextTick(() => {
    if (!remaining.length)
      tokenizerRef.value?.getTokensPopup().close()
    // A pointer delete returns the focus to the input; Backspace/Delete keep it on the tokens.
    if (!keyCode)
      innerElement()?.focus()
  })
}
/** `_tokenDelete`. */
function onTokenDelete(event: Ui5TokenizerEvent) {
  if (!props.editable || !props.enabled)
    return
  deleteTokens(event.tokens ?? [], event.keyCode)
}

function onSubmit(event: { value: string }) {
  emit('submit', event)
}
function onChange(value: string, event: Event) {
  emit('change', value, event)
}
function onInput(value: string, event: Event) {
  inputValue.value = value
  emit('input', value, event)
  // `oninput`: typing reveals the value and closes the tokens popup.
  if (!props.editable)
    return
  hiddenTokensCount.value = 0
  syncInputWidth()
  tokenizerRef.value?.getTokensPopup().close()
}
function onTokenizerTokensUpdated(nextTokens: Ui5TokenizerToken[]) {
  setTokenList(maxTokensState.value ? [...nextTokens, ...tokens.value.slice(maxTokensState.value)] : nextTokens)
}

const generatedId = useId()
const controlId = computed(() => props.id || `ui5-multi-input-${generatedId}`)
const tokenizerId = computed(() => `${controlId.value}-tokens`)
const describedBy = computed(() => tokens.value.length ? `${tokenizerId.value}-tokensInfo` : undefined)
const tokenizerRef = ref<Ui5TokenizerPublicApi>()
const tokenizerRenderMode = ref<Ui5TokenizerRenderMode>('Narrow')
const tokenizerMaxWidth = ref('100%')
const hiddenTokensCount = ref(0)
const innerInputStyle = ref<CSSProperties>({})
const tokensPopupWidth = ref<number | null>(null)
/** The tokens popup `onAfterRendering` delegate: as wide as the input, at most 40rem unless the input is wider than `--sPopoverMaxWidth`. */
const tokensPopupStyle = computed((): Record<string, string> => {
  const width = tokensPopupWidth.value
  if (width === null)
    return {}
  const popoverMaxWidth = Number.parseInt(typeof document === 'undefined' ? '' : getComputedStyle(document.documentElement).getPropertyValue('--sPopoverMaxWidth')) || 640
  return { minWidth: `${width}px`, maxWidth: width <= popoverMaxWidth ? '40rem' : `${width}px` }
})

const instance = getCurrentInstance()
/** The MultiInput root is the Input root element. */
function rootElement() {
  const element = instance?.subTree?.el
  return element instanceof HTMLElement ? element : null
}
function innerElement() {
  return rootElement()?.querySelector<HTMLInputElement>('input.sapMInputBaseInner') ?? null
}
/** `InputBase#_calculateIconsSpace`. */
function iconsSpace(root: HTMLElement) {
  return [...root.querySelectorAll<HTMLElement>('.sapMInputBaseIconContainer > .sapMInputBaseIcon')].reduce((sum, icon) => sum + icon.offsetWidth + (Number.parseFloat(getComputedStyle(icon).marginRight) || 0), 0)
}
/** `_calculateSpaceForTokenizer`. */
function calculateSpaceForTokenizer() {
  const root = rootElement()
  const inner = innerElement()
  if (!root || !inner)
    return '100%'
  const innerStyle = getComputedStyle(inner)
  const innerWidth = ['minWidth', 'paddingRight', 'paddingLeft'].reduce((sum, property) => sum + (Number.parseInt(innerStyle[property as 'minWidth']) || 0), 0)
  const descriptionWidth = root.querySelector<HTMLElement>('.sapMInputDescriptionWrapper')?.getBoundingClientRect().width ?? 0
  return `${Math.max(0, root.offsetWidth - (iconsSpace(root) + innerWidth + descriptionWidth))}px`
}
/** `_syncInputWidth` + `_handleInnerVisibility` from the tokenizer's onAfterRendering delegate. */
function syncInputWidth() {
  const root = rootElement()
  const tokenizer = root?.querySelector<HTMLElement>('.sapMTokenizer')
  if (!root || !tokenizer)
    return
  const style: CSSProperties = { width: `calc(100% - ${Math.floor(iconsSpace(root) + tokenizer.scrollWidth)}px)` }
  if (tokens.value.length)
    style.opacity = hiddenTokensCount.value ? '0' : '1'
  innerInputStyle.value = style
}
function onResize() {
  tokenizerMaxWidth.value = calculateSpaceForTokenizer()
  const root = rootElement()
  tokensPopupWidth.value = root ? root.getBoundingClientRect().width : null
}
async function refreshLayout() {
  await nextTick()
  onResize()
  await nextTick()
  syncInputWidth()
}
let resizeObserver: ResizeObserver | undefined
onMounted(() => {
  void refreshLayout()
  const root = rootElement()
  if (root && typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(() => {
      onResize()
      void nextTick(syncInputWidth)
    })
    resizeObserver.observe(root)
  }
})
onBeforeUnmount(() => resizeObserver?.disconnect())
watch(() => [tokens.value, tokenizerRenderMode.value, hiddenTokensCount.value, props.editable, props.enabled] as const, () => void refreshLayout(), { flush: 'post' })

/** `onfocusin`: focusing the inner input expands the tokenizer. */
function onFocusIn(event: FocusEvent) {
  if (props.editable && event.target === innerElement()) {
    if (tokenizerRef.value?.hasOneTruncatedToken() && props.enabled)
      tokenizerRef.value.setFirstTokenTruncated(false)
    tokenizerRenderMode.value = 'Loose'
    void nextTick(() => {
      tokenizerRef.value?.scrollToEnd()
      syncInputWidth()
    })
  }
}
/** `onsapfocusleave`: leaving the control validates the text (exact match) and collapses the tokenizer. */
function onFocusOut(event: FocusEvent) {
  const related = event.relatedTarget instanceof Node ? event.relatedTarget : null
  const intoSuggestions = related instanceof Element && Boolean(related.closest('.sapMSuggestionsPopover'))
  const intoTokensPopup = Boolean(related && document.getElementById(`${tokenizerId.value}-tokensPopup`)?.contains(related))
  const intoSelf = Boolean(related && rootElement()?.contains(related))
  if (!intoSuggestions && !intoSelf && !intoTokensPopup)
    validateCurrentText(true)
  if (intoSelf || intoSuggestions || intoTokensPopup)
    return
  if (tokenizerRef.value?.getTokensPopup().isOpen())
    tokenizerRef.value.getTokensPopup().close()
  tokenizerRenderMode.value = 'Narrow'
}
/** Records the suggestion popup state before Input's own Enter handling closes it. */
function onKeydownCapture(event: KeyboardEvent) {
  if (event.key === 'Enter')
    suggestionOpenAtEnter = isSuggestionPopupOpen()
}
/** `onkeydown`, `onsapenter`, `onsapbackspace`, `onsapprevious`, `onsaphome`, `onsapescape`. */
function onKeydown(event: KeyboardEvent) {
  if (!props.enabled)
    return
  const inner = innerElement()
  const fromInner = event.target === inner
  if (event.key === 'Tab')
    tokenizerRef.value?.selectAllTokens(false)
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'i' && tokens.value.length && fromInner) {
    event.preventDefault()
    tokenizerRef.value?.handleNMoreIndicatorPress()
    return
  }
  if (event.key === 'Enter') {
    // A suggestion picked by Enter is already turned into a token by suggestionItemSelected.
    if (!tokenAddedBySuggestion && !event.isComposing)
      validateCurrentText(false, suggestionOpenAtEnter)
    tokenAddedBySuggestion = false
    if (!props.editable && hiddenTokensCount.value && fromInner)
      tokenizerRef.value?.handleNMoreIndicatorPress()
    return
  }
  if (!fromInner)
    return
  if (event.key === 'Backspace') {
    if (!props.editable) {
      event.preventDefault()
      return
    }
    const lastToken = visibleTokens.value.at(-1)
    if (!inner?.value && lastToken) {
      if (visibleTokens.value.every(token => token.selected)) {
        deleteTokens([...visibleTokens.value], 8)
        return
      }
      focusToken(visibleTokens.value.length - 1)
      event.preventDefault()
    }
    return
  }
  if ((event.key === 'ArrowLeft' || event.key === 'ArrowUp') && !isSuggestionPopupOpen()) {
    if (inner?.selectionStart === 0 && inner.selectionEnd === 0 && visibleTokens.value.length)
      focusToken(visibleTokens.value.length - 1)
    if (event.key === 'ArrowUp')
      event.preventDefault()
    return
  }
  if (event.key === 'Home' && !inner?.selectionStart && visibleTokens.value.length) {
    focusToken(0)
    return
  }
  if (event.key === 'Escape') {
    if (inner && inner.selectionStart !== inner.selectionEnd)
      inner.setSelectionRange(0, 0)
    if (tokenizerRef.value?.getTokensPopup().isOpen())
      tokenizerRef.value.getTokensPopup().close()
  }
}
function focusToken(index: number) {
  const token = rootElement()?.querySelectorAll<HTMLElement>('.sapMTokenizer .sapMToken')[index]
  token?.focus()
}
/** `onsapnext` from the last token returns the focus to the input. */
function onTokenizerKeydown(event: KeyboardEvent) {
  if ((event.key === 'ArrowRight' || event.key === 'ArrowDown') && event.target instanceof HTMLElement && event.target.classList.contains('sapMToken')) {
    const rendered = rootElement()?.querySelectorAll('.sapMTokenizer .sapMToken')
    if (rendered && event.target === rendered[rendered.length - 1]) {
      // Run after the Tokenizer's own sapnext handling, like SAP's parent `onsapnext`.
      queueMicrotask(() => {
        tokenizerRef.value?.scrollToEnd()
        innerElement()?.focus()
      })
    }
  }
}
/** `onpaste`: multi-line clipboard text becomes tokens through the validators. */
function onPaste(event: ClipboardEvent) {
  if (event.target !== innerElement())
    return
  let text = event.clipboardData?.getData('text/plain') ?? ''
  if (text.endsWith('\r\n'))
    text = text.slice(0, text.lastIndexOf('\r\n'))
  let parts = text.split(/\r\n|[\r\n\t]/g)
  if (parts.length <= 1)
    return
  if (maxTokensState.value)
    parts = parts.slice(0, maxTokensState.value)
  setTimeout(() => {
    const added: Ui5TokenizerToken[] = []
    let lastInvalidText = ''
    for (const part of parts.filter(Boolean)) {
      const options = configureTokenOptions(part, false, true)
      const token = options.text ? validateToken({ text: options.text, token: options.token, suggestionObject: options.item, validationCallback }) : null
      if (addUniqueToken(token))
        added.push(token!)
      else
        lastInvalidText = part
    }
    writeValue(lastInvalidText)
    if (added.length)
      fireTokensAdded(added)
  }, 0)
}
/** `ontap`: in editable mode the MultiInput, not the tokenizer, handles the n-more indicator. */
function onClick(event: MouseEvent) {
  if (props.editable && event.target instanceof Element && event.target.classList.contains('sapMTokenizerIndicator'))
    tokenizerRef.value?.handleNMoreIndicatorPress()
}

function setTokens(next: Ui5TokenizerToken[]) {
  if (!Array.isArray(next))
    return undefined
  setTokenList([...next])
  emit('tokenChange', { type: 'tokensChanged', addedTokens: next, removedTokens: [] })
  return exposedApi
}
function removeToken(token: Ui5TokenizerToken | number) {
  const index = typeof token === 'number' ? token : tokens.value.findIndex(item => toRaw(item) === toRaw(token))
  const removed = tokens.value[index]
  if (!removed)
    return null
  setTokenList(tokens.value.filter((_, itemIndex) => itemIndex !== index))
  return removed
}
const publicApi = {
  getId: () => controlId.value,
  getTokens: () => [...tokens.value],
  setTokens,
  addToken: (token: Ui5TokenizerToken) => {
    setTokenList([...tokens.value, token])
    return exposedApi
  },
  insertToken: (token: Ui5TokenizerToken, index: number) => {
    const safeIndex = Math.min(Math.max(index, 0), tokens.value.length)
    setTokenList([...tokens.value.slice(0, safeIndex), token, ...tokens.value.slice(safeIndex)])
    return exposedApi
  },
  removeToken,
  removeAllTokens: () => {
    const removed = [...tokens.value]
    setTokenList([])
    return removed
  },
  destroyTokens: () => {
    setTokenList([])
    return exposedApi
  },
  indexOfToken: (token: Ui5TokenizerToken) => tokens.value.findIndex(item => toRaw(item) === toRaw(token)),
  getMaxTokens: () => maxTokensState.value,
  setMaxTokens: (value: number | undefined) => {
    maxTokensState.value = value
    emit('update:maxTokens', value)
    return exposedApi
  },
  addValidator: (validator: Ui5MultiInputValidator) => {
    if (typeof validator === 'function')
      validators.push(validator)
  },
  removeValidator: (validator: Ui5MultiInputValidator) => {
    const index = validators.indexOf(validator)
    if (index !== -1)
      validators.splice(index, 1)
  },
  removeAllValidators: () => {
    validators = []
  },
  getValidators: () => validators,
  addValidateToken,
  getWaitForAsyncValidation: () => ui5MultiInputWaitForAsyncValidation,
  getFormFormattedValue: () => tokens.value.map(token => token.text).join(', '),
  getDialogTitle: () => null,
  getEnableMultiLineMode: () => props.enableMultiLineMode,
  setEnableMultiLineMode: (value: boolean) => {
    emit('update:enableMultiLineMode', value)
    return exposedApi
  },
  openMultiLine: () => undefined,
  closeMultiLine: () => undefined,
}
/** Inherited sap.m.Input API is forwarded to the inner Input; chainable results return the MultiInput. */
const exposedApi = new Proxy(publicApi as unknown as Ui5MultiInputPublicApi, {
  has(target, property) {
    // Only plain API names are forwarded; Vue internals (`$...`, `__v...`) stay on the MultiInput instance.
    return Reflect.has(target, property) || (typeof property === 'string' && !property.startsWith('$') && !property.startsWith('__') && Boolean(inputRef.value) && Reflect.has(inputRef.value!, property))
  },
  get(target, property, receiver) {
    if (Reflect.has(target, property))
      return Reflect.get(target, property, receiver)
    const member = (inputRef.value as unknown as Record<PropertyKey, unknown> | undefined)?.[property]
    if (typeof member !== 'function')
      return member
    return (...args: unknown[]) => {
      const result = (member as (...memberArgs: unknown[]) => unknown).apply(inputRef.value, args)
      // Input returns its own API object from chainable setters.
      const input = inputRef.value as unknown as { getId?: () => string } | undefined
      const chained = result === inputRef.value || (typeof result === 'object' && result !== null && typeof (result as { getId?: unknown }).getId === 'function' && (result as { getId: () => string }).getId() === input?.getId?.())
      return chained ? exposedApi : result
    }
  },
})
defineExpose(exposedApi)
</script>

<template>
  <Ui5Input
    v-bind="$attrs"
    :id="controlId"
    ref="inputRef"
    :model-value="effectiveValue"
    :placeholder="placeholder"
    :enabled="enabled"
    :editable="editable"
    :show-value-help="showValueHelp"
    :aria-label="ariaLabel"
    :aria-describedby="describedBy"
    :inner-input-style="innerInputStyle"
    :show-suggestion="showSuggestion"
    :suggestion-items="suggestionItems"
    class="sapMMultiInput"
    :class="{ sapMMultiInputHasTokens: tokens.length > 0 }"
    @update:model-value="writeValue"
    @input="onInput"
    @change="onChange"
    @focus="emit('focus', $event)"
    @blur="emit('blur', $event)"
    @live-change="emit('liveChange', $event)"
    @submit="onSubmit"
    @suggestion-item-selected="onSuggestionItemSelected"
    @focusin="onFocusIn"
    @focusout="onFocusOut"
    @click="onClick"
    @keydown.capture="onKeydownCapture"
    @keydown="onKeydown"
    @paste="onPaste"
  >
    <template #beforeInput>
      <Ui5Tokenizer
        :id="tokenizerId"
        ref="tokenizerRef"
        v-model:render-mode="tokenizerRenderMode"
        :class="{ sapMTokenizerIndicatorDisabled: editable }"
        :tokens="visibleTokens"
        :enabled="enabled"
        :editable="editable"
        :max-width="tokenizerMaxWidth"
        :opener="controlId"
        :use-popover-arrow="false"
        :popup-content-width="tokensPopupWidth === null ? null : `${tokensPopupWidth}px`"
        :popup-style="tokensPopupStyle"
        :aria-label="messages.selectedValues"
        @update:hidden-tokens-count="hiddenTokensCount = $event"
        @keydown="onTokenizerKeydown"
        @update:tokens="onTokenizerTokensUpdated"
        @token-delete="onTokenDelete"
      />
    </template>
  </Ui5Input>
</template>
