<script setup lang="ts">
import type { Ui5ListEvent, Ui5ListItem } from './ui5List'
import type { Ui5TokenDeleteEvent } from './ui5Token'
import type { Ui5TokenizerEvent, Ui5TokenizerPublicApi, Ui5TokenizerRenderMode, Ui5TokenizerToken } from './ui5Tokenizer'
import { useUi5Messages } from '@ui5-vue/core/ui5Messages'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, toRaw, useAttrs, useId, watch } from 'vue'
import Ui5List from './Ui5List.vue'
import Ui5ResponsivePopover from './Ui5ResponsivePopover.vue'
import { ui5StandaloneMessages } from './ui5StandaloneMessages'
import Ui5Token from './Ui5Token.vue'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<{
  id?: string
  editable?: boolean
  enabled?: boolean
  width?: string | null
  maxWidth?: string
  renderMode?: Ui5TokenizerRenderMode
  hiddenTokensCount?: number
  opener?: string
  name?: string
  displayOnly?: boolean
  semanticFormValue?: string
  multiLine?: boolean
  showClearAll?: boolean
  usePopoverArrow?: boolean
  /** The tokens popover placement (OverflowToolbarTokenizer#_setPopoverMode uses HorizontalPreferredRight in the overflow area). */
  popoverPlacement?: 'VerticalPreferredBottom' | 'HorizontalPreferredRight'
  tokens?: Ui5TokenizerToken[]
  ariaDescribedBy?: string | string[]
  ariaLabelledBy?: string | string[]
  /** @internal Composite sizing of the tokens popup (sap.m.MultiInput sets it to the input width). */
  popupContentWidth?: string | null
  /** @internal */
  popupStyle?: Record<string, string>
}>(), {
  id: undefined,
  editable: true,
  enabled: true,
  width: null,
  maxWidth: '100%',
  renderMode: 'Narrow',
  hiddenTokensCount: 0,
  opener: '',
  name: '',
  displayOnly: false,
  semanticFormValue: '',
  multiLine: false,
  showClearAll: false,
  usePopoverArrow: true,
  popoverPlacement: 'VerticalPreferredBottom',
  tokens: () => [],
  ariaDescribedBy: () => [],
  ariaLabelledBy: () => [],
  popupContentWidth: null,
  popupStyle: () => ({}),
})

const emit = defineEmits<{
  'update:editable': [value: boolean]
  'update:enabled': [value: boolean]
  'update:width': [value: string | null]
  'update:maxWidth': [value: string]
  'update:renderMode': [value: Ui5TokenizerRenderMode]
  'update:opener': [value: string]
  'update:name': [value: string]
  'update:displayOnly': [value: boolean]
  'update:multiLine': [value: boolean]
  'update:showClearAll': [value: boolean]
  'update:tokens': [value: Ui5TokenizerToken[]]
  'update:hiddenTokensCount': [value: number]
  'tokenChange': [event: Ui5TokenizerEvent]
  'tokenUpdate': [event: Ui5TokenizerEvent]
  'tokenDelete': [event: Ui5TokenizerEvent]
  'renderModeChange': [event: { renderMode: Ui5TokenizerRenderMode }]
}>()

const messages = useUi5Messages(ui5StandaloneMessages)

const generatedId = useId()
const attrs = useAttrs()
const rootRef = ref<HTMLElement>()
const scrollRef = ref<HTMLElement>()
const interaction = ref<{ index: number, ctrl: boolean, shift: boolean }>()
const controlId = computed(() => props.id || `ui5-tokenizer-${generatedId}`)
const indicatorRef = ref<HTMLElement>()
// SAP owns renderMode and hiddenTokensCount internally; the props seed and override them.
const renderModeState = ref<Ui5TokenizerRenderMode>(props.renderMode)
const hiddenCount = ref(props.hiddenTokensCount)
/** Index of the first token hidden by the Narrow-mode collapse (`sapMHiddenToken`), or -1. */
const firstHiddenIndex = ref(-1)
const firstTokenTruncated = ref(false)
const truncatedIndexes = ref(new Set<number>())
/** `_oTokensWidthMap`, keyed by token identity like SAP keys it by token id. */
const tokenWidths = new Map<string, number>()
function tokenWidthKey(token: Ui5TokenizerToken | undefined) {
  return token ? token.id ?? `${token.key ?? ''}\u0000${token.text}` : ''
}
const popupOpen = ref(false)
let openedByIndicator = false
watch(() => props.renderMode, value => renderModeState.value = value)
watch(() => props.hiddenTokensCount, value => hiddenCount.value = value)
watch(hiddenCount, value => emit('update:hiddenTokensCount', value))
const tokensInfoId = computed(() => `${controlId.value}-tokensInfo`)
let publicApi: Ui5TokenizerPublicApi
const tokenizerClasses = computed(() => [
  'sapMTokenizer',
  'sapUiScrollDelegate',
  props.multiLine && 'sapMTokenizerMultiLine',
  props.tokens.length > 0 && 'sapMTokenizerHeightMargin',
  (!props.editable || props.displayOnly) && 'sapMTokenizerReadonly',
  !props.enabled && 'sapMTokenizerDisabled',
  !props.tokens.length && 'sapMTokenizerEmpty',
  firstTokenTruncated.value && 'sapMTokenizerOneLongToken',
])
const scrollContainerClasses = computed(() => [
  props.multiLine ? 'sapMTokenizerMultiLineContainer' : 'sapMTokenizerScrollContainer',
  hiddenCount.value === props.tokens.length && props.tokens.length > 0 && 'sapMTokenizerScrollContainerNoVisibleTokens',
])
const controlStyle = computed(() => ({
  maxWidth: props.maxWidth,
  overflow: 'hidden',
  ...(props.width ? { width: props.width } : {}),
  ...(attrs.style as Record<string, string> | undefined || {}),
}))
const labelledBy = computed(() => [
  tokensInfoId.value,
  ...(Array.isArray(props.ariaLabelledBy) ? props.ariaLabelledBy : props.ariaLabelledBy.split(/\s+/)),
].filter(Boolean).join(' '))
const describedBy = computed(() => (Array.isArray(props.ariaDescribedBy) ? props.ariaDescribedBy : props.ariaDescribedBy.split(/\s+/)).filter(Boolean).join(' ') || undefined)
const formValue = computed(() => props.semanticFormValue || props.tokens.map(token => token.text).join(', '))
/** `MULTIINPUT_SHOW_MORE_TOKENS` / `TOKENIZER_SHOW_ALL_ITEM(S)` from `_handleNMoreIndicator`. */
function indicatorTextFor(count: number) {
  if (count && count === props.tokens.length)
    return count === 1 ? `${count} Item` : `${count} Items`
  return `${count} more`
}
const indicatorText = ref('')
const tokensAriaText = computed(() => {
  const count = props.tokens.length
  return count === 0 ? 'No tokens selected' : count === 1 ? 'Contains 1 token' : `Contains ${count} tokens`
})
const showClearAll = computed(() => props.showClearAll && props.multiLine && props.tokens.length > 0 && props.editable && props.enabled)

function updateTokens(tokens: Ui5TokenizerToken[]) {
  emit('update:tokens', tokens)
}
function setSelection(index: number, selected: boolean) {
  const currentInteraction = interaction.value
  const changed = props.tokens.map((token, tokenIndex) => {
    if (tokenIndex === index)
      return { ...token, selected }
    if (currentInteraction?.shift && tokenIndex >= Math.min(index, currentInteraction.index) && tokenIndex <= Math.max(index, currentInteraction.index))
      return { ...token, selected }
    if (!currentInteraction?.ctrl && !currentInteraction?.shift)
      return { ...token, selected: false }
    return token
  })
  updateTokens(changed)
  interaction.value = undefined
}
function onContainerClick(event: MouseEvent) {
  const target = event.target instanceof Element ? event.target.closest<HTMLElement>('.sapMToken') : null
  const index = target ? [...(scrollRef.value?.querySelectorAll<HTMLElement>('.sapMToken') ?? [])].indexOf(target) : -1
  if (index >= 0)
    interaction.value = { index, ctrl: event.ctrlKey || event.metaKey, shift: event.shiftKey }
  if (index >= 0 && popupOpen.value)
    popupOpen.value = false
  // `ontap`: a single truncated token opens the tokens popup instead of selecting a range.
  const deletePress = event.target instanceof Element && event.target.closest('.sapMTokenIcon')
  if (index === 0 && !deletePress && !props.multiLine && props.tokens.length === 1 && firstTokenTruncated.value && !(event.ctrlKey || event.metaKey) && !event.shiftKey)
    handleNMoreIndicatorPress()
}
function onTokenSelected(index: number, selected: boolean) {
  setSelection(index, selected)
}
function onTokenDelete(index: number, event: Ui5TokenDeleteEvent) {
  if (!props.editable || !props.enabled || props.displayOnly)
    return
  const selected = props.tokens.filter(token => token.selected)
  const token = props.tokens[index]
  const compatibilityTokens = selected.length ? selected : [token]
  if (token) {
    emit('tokenChange', {
      type: 'removed',
      token,
      tokens: compatibilityTokens,
      addedTokens: [],
      removedTokens: compatibilityTokens,
    })
    emit('tokenUpdate', { type: 'removed', addedTokens: [], removedTokens: compatibilityTokens })
    emit('tokenDelete', { tokens: [token] })
  }
  void event
}
function emitRenderMode(mode: Ui5TokenizerRenderMode) {
  if (mode !== renderModeState.value) {
    renderModeState.value = mode
    emit('update:renderMode', mode)
    emit('renderModeChange', { renderMode: mode })
  }
}
function tokenElements() {
  return [...(scrollRef.value?.querySelectorAll<HTMLElement>(':scope > .sapMToken') ?? [])]
}
/** `_storeTokensSizes`: outer width (with margins) of every rendered, non-hidden, non-truncated token. */
function storeTokenSizes() {
  tokenElements().forEach((element, index) => {
    if (element.classList.contains('sapMHiddenToken') || element.classList.contains('sapMTokenTruncated'))
      return
    const style = getComputedStyle(element)
    tokenWidths.set(tokenWidthKey(props.tokens[index]), element.offsetWidth + (Number.parseFloat(style.marginLeft) || 0) + (Number.parseFloat(style.marginRight) || 0))
  })
}
/** `_getPixelWidth`. */
function getPixelWidth() {
  const root = rootRef.value
  if (!root)
    return 0
  const paddingLeft = Number.parseInt(getComputedStyle(root).paddingLeft) || 0
  const width = props.maxWidth.includes('px') ? Number.parseInt(props.maxWidth) : root.clientWidth
  return width - paddingLeft
}
function showAllTokens() {
  firstHiddenIndex.value = -1
  hiddenCount.value = 0
}
/** `_handleNMoreIndicator` + jQuery `width()`: content width of the indicator showing `count`. */
async function setIndicatorText(count: number) {
  indicatorText.value = indicatorTextFor(count)
  hiddenCount.value = count
  await nextTick()
  const indicator = indicatorRef.value
  if (!indicator)
    return 0
  const style = getComputedStyle(indicator)
  return indicator.getBoundingClientRect().width - (Number.parseFloat(style.paddingLeft) || 0) - (Number.parseFloat(style.paddingRight) || 0)
}
/** `_adjustTokensVisibility`. */
async function adjustTokensVisibility() {
  if (!rootRef.value)
    return
  let available = getPixelWidth()
  const count = props.tokens.length
  if (props.multiLine) {
    truncatedIndexes.value = new Set(props.tokens.map((_, index) => index).filter(index => available - (tokenWidths.get(tokenWidthKey(props.tokens[index])) ?? 0) <= 0))
    return
  }
  let firstToHide = -1
  let freeSpace = 0
  for (let index = 0; index < count; index++) {
    available -= tokenWidths.get(tokenWidthKey(props.tokens[index])) ?? 0
    if (available < 0) {
      firstToHide = index
      break
    }
    freeSpace = available
  }
  if (count === 1 && firstToHide !== -1) {
    firstTokenTruncated.value = true
    firstHiddenIndex.value = -1
    // SAP keeps a stale count here; a single truncated token never has hidden tokens.
    hiddenCount.value = 0
    return
  }
  if (count === 1 && firstTokenTruncated.value)
    firstTokenTruncated.value = false
  if (firstToHide > -1) {
    firstHiddenIndex.value = firstToHide
    const labelWidth = await setIndicatorText(count - firstToHide)
    if (labelWidth >= freeSpace && firstToHide > 0) {
      firstToHide--
      firstHiddenIndex.value = firstToHide
      await setIndicatorText(count - firstToHide)
    }
    hiddenCount.value = count - firstToHide
  }
  else {
    showAllTokens()
  }
}
/** `_useCollapsedMode`. */
async function useCollapsedMode() {
  if (!props.tokens.length) {
    hiddenCount.value = 0
    return
  }
  if (renderModeState.value === 'Loose') {
    showAllTokens()
    return
  }
  if (renderModeState.value === 'Overflow') {
    // OverflowToolbarTokenizer#setOverflowMode: every token is hidden behind the n-More button.
    hiddenCount.value = props.tokens.length
    return
  }
  await adjustTokensVisibility()
}
async function refreshCollapse() {
  if (props.tokens.length !== 1 && !props.multiLine)
    firstTokenTruncated.value = false
  await nextTick()
  storeTokenSizes()
  await useCollapsedMode()
}
let resizeObserver: ResizeObserver | undefined
onMounted(() => {
  void refreshCollapse()
  if (typeof ResizeObserver !== 'undefined' && rootRef.value) {
    // Re-measure visible tokens (`_storeTokensSizes` runs on every SAP rendering), e.g. after a density change.
    resizeObserver = new ResizeObserver(() => {
      storeTokenSizes()
      void useCollapsedMode()
    })
    resizeObserver.observe(rootRef.value)
  }
})
onBeforeUnmount(() => resizeObserver?.disconnect())
watch(() => [props.tokens, props.multiLine, props.maxWidth, props.width, props.editable, props.displayOnly] as const, () => {
  void refreshCollapse()
}, { flush: 'post' })
watch(renderModeState, (mode) => {
  void useCollapsedMode()
  if (mode === 'Narrow' && rootRef.value) {
    // `_bFocusFirstToken` -> `scrollToStart` when the focus leaves the tokenizer.
    rootRef.value.scrollLeft = 0
    if (scrollRef.value)
      scrollRef.value.scrollLeft = 0
  }
}, { flush: 'post' })
const popupId = computed(() => `${controlId.value}-tokensPopup`)
const popupItems = computed<Ui5ListItem[]>(() => props.tokens.map((token, index) => ({
  id: `${controlId.value}-tokensPopup-item-${index}`,
  title: token.text,
  selected: true,
  wrapping: true,
  wrapCharLimit: 10000,
  type: 'Inactive',
})))
const effectiveOpener = computed(() => props.opener || controlId.value)
/** `_togglePopup`. */
function togglePopup() {
  if (popupOpen.value) {
    popupOpen.value = false
    return
  }
  // SAP computes a contentWidth in beforeOpen, but 1.153 renders the popover at its natural width.
  popupOpen.value = true
}
/** `_handleNMoreIndicatorPress`. */
function handleNMoreIndicatorPress() {
  openedByIndicator = true
  togglePopup()
}
/** `onclick`: composites mark the tokenizer `sapMTokenizerIndicatorDisabled` to handle the indicator themselves. */
function onIndicatorPress() {
  if (!props.enabled || rootRef.value?.classList.contains('sapMTokenizerIndicatorDisabled') || (props.tokens.length === 1 && firstTokenTruncated.value))
    return
  handleNMoreIndicatorPress()
}
function tokenForListItem(event: Ui5ListEvent) {
  const listItem = event.getParameters().listItem as { id?: string, getId?: () => string } | undefined
  const id = listItem?.getId?.() ?? listItem?.id
  const index = popupItems.value.findIndex(item => item.id === id)
  return index >= 0 ? props.tokens[index] : undefined
}
/** `_handleListItemDelete`. */
function onPopupItemDelete(event: Ui5ListEvent) {
  const token = tokenForListItem(event)
  if (!token || token.editable === false)
    return
  emit('tokenUpdate', { type: 'removed', addedTokens: [], removedTokens: [token] })
  emit('tokenDelete', { tokens: [token] })
}
/** `_handleTokenizerAfterOpen`. */
function onPopupAfterOpen() {
  emitRenderMode('Loose')
}
/** `afterPopupClose`. */
function onPopupAfterClose() {
  if (openedByIndicator && props.tokens.length)
    focusToken(0)
  openedByIndicator = false
  if (!rootRef.value?.contains(document.activeElement))
    emitRenderMode('Narrow')
}
/** `_mapTokenToListItem` delegate: Ctrl+I / Escape close the popup from a list item. */
function onPopupKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' || ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'i')) {
    event.preventDefault()
    togglePopup()
  }
}
function onFocusIn(event: FocusEvent) {
  emitRenderMode('Loose')
  if (event.target instanceof HTMLElement)
    event.target.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
}
/** `onsapfocusleave`: collapse back to Narrow once the focus leaves the tokenizer. */
function onFocusOut(event: FocusEvent) {
  if (event.relatedTarget instanceof Node && (rootRef.value?.contains(event.relatedTarget) || document.getElementById(popupId.value)?.contains(event.relatedTarget)))
    return
  if (popupOpen.value)
    return
  emitRenderMode('Narrow')
}
function focusToken(index: number) {
  const token = scrollRef.value?.querySelectorAll<HTMLElement>('.sapMToken')[index]
  token?.focus({ preventScroll: true })
  token?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
}
function onKeydown(event: KeyboardEvent) {
  if (!props.enabled)
    return
  const tokenElements = [...(scrollRef.value?.querySelectorAll<HTMLElement>('.sapMToken') ?? [])]
  const activeIndex = tokenElements.indexOf(document.activeElement as HTMLElement)
  const selected = props.tokens.filter(token => token.selected)
  const modifier = event.ctrlKey || event.metaKey
  const key = event.key.toLowerCase()
  if ((modifier && (key === 'c' || event.key === 'Insert')) && copyTokens(activeIndex)) {
    event.preventDefault()
    return
  }
  if ((modifier && key === 'x') || (event.shiftKey && event.key === 'Delete')) {
    if (props.editable ? cutTokens(activeIndex) : copyTokens(activeIndex))
      event.preventDefault()
    return
  }
  if (modifier && key === 'i') {
    event.preventDefault()
    event.stopPropagation()
    togglePopup()
    return
  }
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'a' && tokenElements.length) {
    event.preventDefault()
    event.stopPropagation()
    const nextSelected = selected.length < props.tokens.length
    updateTokens(props.tokens.map(token => ({ ...token, selected: nextSelected })))
    focus()
    return
  }
  if (event.key === 'Escape' && selected.length) {
    updateTokens(props.tokens.map(token => ({ ...token, selected: false })))
    return
  }
  if (event.key === 'Tab') {
    if (selected.length)
      updateTokens(props.tokens.map(token => ({ ...token, selected: false })))
    return
  }
  if ((event.key === 'Backspace' || event.key === 'Delete') && activeIndex >= 0 && (props.editable && !props.displayOnly)) {
    const deleting = selected.length ? selected : [props.tokens[activeIndex]]
    if (deleting.length) {
      event.preventDefault()
      emit('tokenDelete', { tokens: deleting, keyCode: event.key === 'Backspace' ? 8 : 46 })
    }
    return
  }
  const isNext = event.key === 'ArrowRight' || event.key === 'ArrowDown'
  const isPrevious = event.key === 'ArrowLeft' || event.key === 'ArrowUp'
  if (isNext || isPrevious) {
    // `onsapnextmodifiers` / `onsappreviousmodifiers`: Cmd on macOS and Alt on Windows are left to the browser.
    const mac = /Mac/i.test(navigator.platform || navigator.userAgent)
    if ((mac && event.metaKey) || (!mac && event.altKey))
      return
    event.preventDefault()
    if (!tokenElements.length)
      return
    // `onsapnext` / `onsapprevious`: at either end the focus is forwarded to the parent.
    const nextIndex = activeIndex < 0
      ? isNext ? 0 : tokenElements.length - 1
      : activeIndex + (isNext ? 1 : -1)
    if (nextIndex < 0 || nextIndex >= tokenElements.length)
      return
    if (event.shiftKey && activeIndex >= 0)
      updateTokens(props.tokens.map((token, index) => index === nextIndex || index === activeIndex ? { ...token, selected: true } : token))
    focusToken(nextIndex)
    return
  }
  // `onsaphomemodifiers` / `onsapendmodifiers` / `onsappage(up|down)modifiers` -> `_selectRange` + scroll.
  const modified = event.shiftKey || event.ctrlKey || event.metaKey || event.altKey
  if (modified && (event.key === 'Home' || event.key === 'End' || event.key === 'PageUp' || event.key === 'PageDown')) {
    const forward = event.key === 'End' || event.key === 'PageDown'
    if (activeIndex >= 0) {
      const start = forward ? activeIndex : 0
      const end = forward ? tokenElements.length - 1 : activeIndex
      if (start < end)
        updateTokens(props.tokens.map((token, index) => index >= start && index <= end ? { ...token, selected: true } : token))
    }
    if (forward)
      scrollToEnd()
    else
      scrollToStart()
  }
}
/** `_fillClipboard`: selected tokens, or the focused one, as CRLF-separated texts. */
function clipboardTokens(activeIndex: number) {
  const selected = props.tokens.filter(token => token.selected)
  return selected.length ? selected : activeIndex >= 0 && props.tokens[activeIndex] ? [props.tokens[activeIndex]] : []
}
function fillClipboard(tokens: Ui5TokenizerToken[], shortcut: 'copy' | 'cut') {
  const text = tokens.map(token => token.text).join('\r\n')
  if (navigator.clipboard?.writeText && window.isSecureContext) {
    void navigator.clipboard.writeText(text)
    return
  }
  const onClipboard = (event: ClipboardEvent) => {
    event.clipboardData?.setData('text/plain', text)
    event.preventDefault()
  }
  document.addEventListener(shortcut, onClipboard)

  document.execCommand?.(shortcut)
  document.removeEventListener(shortcut, onClipboard)
}
/** `_copy`. */
function copyTokens(activeIndex: number) {
  const tokens = clipboardTokens(activeIndex)
  if (!tokens.length)
    return false
  fillClipboard(tokens, 'copy')
  return true
}
/** `_cut`. */
function cutTokens(activeIndex: number) {
  const tokens = clipboardTokens(activeIndex)
  if (!tokens.length)
    return false
  fillClipboard(tokens, 'cut')
  // SAP passes the array as `token` on this deprecated event; the typed event carries the first token.
  emit('tokenChange', { type: 'removed', token: tokens[0], tokens, addedTokens: [], removedTokens: tokens })
  emit('tokenUpdate', { type: 'removed', addedTokens: [], removedTokens: tokens })
  emit('tokenDelete', { tokens })
  return true
}
/** `scrollToEnd`: no-op while the first token holds the focus. */
function scrollToEnd() {
  const root = rootRef.value
  const firstToken = tokenElements()[0]
  if (!root || (firstToken && firstToken === document.activeElement))
    return
  const scrollWidth = scrollRef.value?.scrollWidth ?? 0
  root.scrollLeft = document.documentElement.dir.toLowerCase() === 'rtl' ? -scrollWidth : scrollWidth
}
function scrollToStart() {
  if (rootRef.value)
    rootRef.value.scrollLeft = 0
}
function getScrollWidth() {
  return scrollRef.value?.scrollWidth ?? 0
}
function setPixelWidth(value: number) {
  if (typeof value !== 'number') {
    console.warn('Tokenizer.setPixelWidth called with invalid parameter. Expected parameter of type number.')
    return
  }
  setWidth(`${value}px`)
}
function warnDeprecatedValidator() {
  console.warn('[Warning]:', 'You are attempting to use deprecated method \'addValidator()\', please use MultiInput.prototype.addValidator instead.', publicApi)
}
function clearAll() {
  if (showClearAll.value)
    emit('tokenDelete', { tokens: [...props.tokens] })
}
function getSelectedTokens() {
  return props.tokens.filter(token => token.selected)
}
function selectAllTokens(selected = true) {
  updateTokens(props.tokens.map(token => ({ ...token, selected })))
  return publicApi
}
function setTokens(tokens: Ui5TokenizerToken[]) {
  updateTokens(tokens)
  return publicApi
}
function addToken(token: Ui5TokenizerToken) {
  updateTokens([...props.tokens, token])
  return publicApi
}
function insertToken(token: Ui5TokenizerToken, index: number) {
  const safeIndex = Math.min(Math.max(index, 0), props.tokens.length)
  updateTokens([...props.tokens.slice(0, safeIndex), token, ...props.tokens.slice(safeIndex)])
  return publicApi
}
function removeToken(token: Ui5TokenizerToken) {
  updateTokens(props.tokens.filter(item => toRaw(item) !== toRaw(token)))
  return publicApi
}
function removeAllTokens() {
  const removed = [...props.tokens]
  updateTokens([])
  return removed
}
function setEditable(value: boolean) {
  emit('update:editable', value)
  return publicApi
}
function setEnabled(value: boolean) {
  emit('update:enabled', value)
  return publicApi
}
function setWidth(value: string | null) {
  emit('update:width', value)
  return publicApi
}
function setMaxWidth(value: string) {
  emit('update:maxWidth', value)
  return publicApi
}
function setRenderMode(value: Ui5TokenizerRenderMode) {
  emitRenderMode(value)
  return publicApi
}
function setOpener(value: string) {
  emit('update:opener', value)
  return publicApi
}
function setName(value: string) {
  emit('update:name', value)
  return publicApi
}
function setDisplayOnly(value: boolean) {
  emit('update:displayOnly', value)
  return publicApi
}
function setMultiLine(value: boolean) {
  emit('update:multiLine', value)
  return publicApi
}
function setShowClearAll(value: boolean) {
  emit('update:showClearAll', value)
  return publicApi
}
function getFormFormattedValue() {
  return formValue.value || (props.displayOnly ? '–' : '')
}
function focus() {
  scrollRef.value?.focus()
  return publicApi
}
publicApi = {
  getId: () => controlId.value,
  getEditable: () => props.editable,
  setEditable,
  getEnabled: () => props.enabled,
  setEnabled,
  getWidth: () => props.width,
  setWidth,
  getMaxWidth: () => props.maxWidth,
  setMaxWidth,
  getRenderMode: () => renderModeState.value,
  setRenderMode,
  getHiddenTokensCount: () => hiddenCount.value,
  scrollToEnd,
  scrollToStart,
  getScrollWidth,
  setPixelWidth,
  getScrollDelegate: () => undefined,
  addValidator: warnDeprecatedValidator,
  removeValidator: warnDeprecatedValidator,
  removeAllValidators: warnDeprecatedValidator,
  addValidateToken: warnDeprecatedValidator,
  updateFormValueProperty: () => undefined,
  hasOneTruncatedToken: () => props.tokens.length === 1 && firstTokenTruncated.value,
  /** @internal `_handleNMoreIndicatorPress`, used by composites such as sap.m.MultiInput. */
  handleNMoreIndicatorPress,
  /** @internal `setFirstTokenTruncated`. */
  setFirstTokenTruncated: (value: boolean) => {
    firstTokenTruncated.value = value
    return publicApi
  },
  getTokensPopup: () => ({ isOpen: () => popupOpen.value, close: () => { popupOpen.value = false } }),
  getOpener: () => props.opener,
  setOpener,
  getName: () => props.name,
  setName,
  getDisplayOnly: () => props.displayOnly,
  setDisplayOnly,
  getMultiLine: () => props.multiLine,
  setMultiLine,
  getShowClearAll: () => props.showClearAll,
  setShowClearAll,
  getTokens: () => [...props.tokens],
  setTokens,
  addToken,
  insertToken,
  removeToken,
  removeAllTokens,
  getSelectedTokens,
  selectAllTokens,
  focus,
  getFocusDomRef: () => rootRef.value ?? null,
  getFormFormattedValue,
}

defineExpose({
  ...publicApi,
})
</script>

<template>
  <div
    v-bind="$attrs"
    :id="controlId"
    ref="rootRef"
    :class="tokenizerClasses"
    :style="controlStyle"
    :aria-hidden="!tokens.length ? 'true' : undefined"
    @keydown="onKeydown"
    @focusin="onFocusIn"
    @focusout="onFocusOut"
    @click.capture="onContainerClick"
  >
    <span :id="tokensInfoId" class="sapUiInvisibleText" aria-hidden="true">
      {{ tokensAriaText }}
    </span>
    <div v-if="tokens.length" :id="`${controlId}-clip`" class="sapMTokenizerClip" aria-hidden="true">
&nbsp;
    </div>
    <div
      :id="`${controlId}-scrollContainer`"
      ref="scrollRef"
      :class="scrollContainerClasses"
      role="listbox"
      :aria-labelledby="labelledBy"
      :aria-describedby="describedBy"
      :aria-disabled="!enabled || undefined"
      :aria-readonly="!editable || displayOnly || undefined"
    >
      <Ui5Token
        v-for="(token, index) in tokens"
        :id="token.id || `${controlId}-token-${index}`"
        :key="token.id || `${token.key || token.text}-${index}`"
        :token-key="token.key || ''"
        :text="token.text"
        :selected="token.selected || false"
        :editable="token.editable ?? true"
        :class="(renderModeState === 'Overflow' || (firstHiddenIndex > -1 && index >= firstHiddenIndex)) && 'sapMHiddenToken'"
        :truncated="(index === 0 && firstTokenTruncated) || truncatedIndexes.has(index)"
        :editable-parent="editable && !displayOnly"
        :enabled-parent="enabled"
        :posinset="index + 1"
        :setsize="tokens.length"
        :tab-index="index === 0 && enabled ? 0 : -1"
        @update:selected="onTokenSelected(index, $event)"
        @delete="onTokenDelete(index, $event)"
      />
      <span
        v-if="showClearAll"
        :id="`${controlId}-clearAll`"
        class="sapMTokenizerClearAll"
        role="button"
        tabindex="0"
        @click.stop="clearAll"
        @keydown.enter.stop.prevent="clearAll"
        @keydown.space.stop.prevent="clearAll"
      >{{ messages.tokenizerClearAll }}</span>
    </div>
    <!-- OverflowToolbarTokenizer in the overflow area: its n-More Button replaces the indicator after the scroll container. -->
    <slot name="overflowIndicator" />
    <span
      v-if="!$slots.overflowIndicator"
      ref="indicatorRef"
      class="sapMTokenizerIndicator"
      :class="hiddenCount === 0 && 'sapUiHidden'"
      role="button"
      aria-haspopup="dialog"
      :aria-expanded="popupOpen"
      :aria-controls="popupOpen ? popupId : undefined"
      @click="onIndicatorPress"
    >{{ indicatorText }}</span>
    <input v-if="name" type="hidden" :name="name" :value="formValue">
    <Ui5ResponsivePopover
      v-if="tokens.length"
      :id="popupId"
      v-model:open="popupOpen"
      class="sapMTokenizerTokensPopup sapUiNoContentPadding"
      :open-by="effectiveOpener"
      :placement="popoverPlacement"
      :show-arrow="usePopoverArrow"
      :show-header="false"
      :show-close-button="false"
      :offset-x="0"
      :offset-y="3"
      :horizontal-scrolling="false"
      :content-width="popupContentWidth"
      :style="popupStyle"
      @after-open="onPopupAfterOpen"
      @after-close="onPopupAfterClose"
    >
      <Ui5List
        :id="`${popupId}-list`"
        width="auto"
        :items="popupItems"
        :mode="editable && !displayOnly ? 'Delete' : 'None'"
        @delete="onPopupItemDelete"
        @keydown="onPopupKeydown"
      />
    </Ui5ResponsivePopover>
  </div>
</template>
