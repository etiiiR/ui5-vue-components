<script setup lang="ts">
import type { Ui5ModelBindingContext, Ui5ModelInstance } from '@ui5-vue/core/ui5ModelContext'
import type { CSSProperties } from 'vue'
import type { Ui5BindingHandle, Ui5BindingInfo, Ui5BindingInput, Ui5EventDelegate, Ui5FieldGroupControlHandle, Ui5FocusFailEvent, Ui5InputBaseIconHandle, Ui5InputBaseIconPressEvent, Ui5InputBaseIconPressHandler, Ui5InputBaseIconSettings, Ui5InputBaseProperty, Ui5InputBaseProps, Ui5InputBasePublicApi, Ui5ManagedObjectEvent, Ui5ManagedObjectEventHandler, Ui5TextAlign, Ui5TextDirection, Ui5ValueState } from './ui5InputBase'
import { useUi5LocaleDirection } from '@ui5-vue/core/ui5Locale'
import { useUi5ModelContext } from '@ui5-vue/core/ui5ModelContext'
import { computed, getCurrentInstance, h, inject, nextTick, onBeforeUnmount, onBeforeUpdate, onMounted, onUpdated, reactive, ref, shallowReactive, shallowRef, useAttrs, useId, useSlots, watch } from 'vue'
import { withUi5ControlBase } from './ui5ControlBase'
import { isUi5CssSize } from './ui5CssSize'
import { isUi5Macintosh, isUi5PhoneDevice, isUi5SafariBrowser } from './ui5Device'
import { sapIconRegistry } from './ui5IconRegistry'
import { ui5InputBaseManagedParentKey, ui5InputBaseShouldOpenValueStateMessageKey, ui5InputBaseShouldShowFocusKey, ui5InputBaseValueStateLinksKey } from './ui5InputBase'
import { getUi5InputBaseMessage } from './ui5InputBaseMessages'
import { ui5InputBaseMetadata } from './ui5InputBaseMetadata'
import Ui5LocalBusyIndicator from './Ui5LocalBusyIndicator.vue'

type Ui5InputBaseRendererProps = Ui5InputBaseProps & {
  changeEventParameters?: () => Record<string, unknown>
  updateManagedValueOnInput?: boolean
  inputDescription?: string | null
  inputDescriptionAlign?: 'Start' | 'End'
  inputFieldWidth?: string
  containerRole?: string | null
  inputRole?: string
  inputAriaRoleDescription?: string
  inputAriaDescription?: string | null
  inputAriaHaspopup?: 'false' | 'true' | 'menu' | 'listbox' | 'tree' | 'grid' | 'dialog'
  inputAriaAutocomplete?: 'none' | 'inline' | 'list' | 'both'
  inputAriaExpanded?: boolean
  inputAriaControls?: string
  inputAriaActiveDescendant?: string
  inputAutocorrect?: string
  inputAutocapitalize?: string
  /** Inline styles composites (sap.m.MultiInput) apply to the inner `<input>`, like SAP's `$("inner").css(...)`. */
  innerInputStyle?: CSSProperties
  /** InputBaseRenderer#openInputTag hook: sap.m.TextArea renders a `<textarea>`. */
  innerTag?: 'input' | 'textarea'
  /** InputBaseRenderer#addInnerClasses / #writeInnerAttributes hooks of derived renderers. */
  innerClasses?: string[]
  innerAttributes?: Record<string, string | number | undefined>
  /** InputBase#onsapenter commits the value; sap.m.TextArea marks Enter as content instead. */
  commitOnEnter?: boolean
}

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<Ui5InputBaseRendererProps>(), {
  width: null,
  enabled: true,
  valueState: 'None',
  editable: true,
  showValueStateMessage: true,
  formattedValueStateText: null,
  textAlign: 'Initial',
  textDirection: 'Inherit',
  required: false,
  type: 'text',
  autocomplete: undefined,
  list: undefined,
  maxLength: undefined,
  nativeReadonly: false,
  updateLastValueOnModelChange: true,
  nativeStep: undefined,
  visible: true,
  busy: false,
  busyIndicatorDelay: 1000,
  busyIndicatorSize: 'Medium',
  blocked: false,
  fieldGroupIds: () => [],
  tooltip: null,
  containerRole: null,
  inputDescription: null,
  inputDescriptionAlign: 'Start',
  inputFieldWidth: '50%',
  updateManagedValueOnInput: true,
  innerTag: 'input',
  commitOnEnter: true,
})
const emit = defineEmits<{
  'update:modelValue': [value: string]
  'update:value': [value: string]
  'input': [value: string, event: Event]
  'change': [value: string, event: Event]
  'focus': [event: FocusEvent]
  'blur': [event: FocusEvent]
  'focusfail': [event: Ui5FocusFailEvent]
  'keydown': [event: KeyboardEvent]
  'compositionend': [event: CompositionEvent]
  'tap': [event: MouseEvent]
  'propertyChange': [property: Ui5InputBaseProperty, value: unknown]
  'valueRevertedByEscape': [value: string, previousValue: string]
  'validateFieldGroup': [fieldGroupIds: string[]]
}>()

const modelContext = useUi5ModelContext()

const slots = useSlots()
const localeIsRtl = useUi5LocaleDirection()
const exposesValueStateLinks = inject(ui5InputBaseValueStateLinksKey, false)
const attrs = useAttrs()
const generatedId = useId()
const vueInstance = getCurrentInstance()
const managedParentFromWrapper = inject(ui5InputBaseManagedParentKey, undefined)
const shouldShowFocusFromWrapper = inject(ui5InputBaseShouldShowFocusKey, undefined)
const shouldOpenValueStateMessageFromWrapper = inject(ui5InputBaseShouldOpenValueStateMessageKey, undefined)
const vueComponentType = vueInstance?.type
const controlId = computed(() => props.id || `ui5-input-base-${generatedId}`)
const invisiblePlaceholderId = computed(() => `sap-ui-invisible-${controlId.value}`)
const apiOverrides = reactive<Partial<Ui5InputBaseProps>>({})
const enumValuesByType: Readonly<Record<string, readonly string[]>> = {
  'sap.ui.core.BusyIndicatorSize': ['Auto', 'Small', 'Medium', 'Large', 'Section'],
  'sap.ui.core.TextAlign': ['Begin', 'End', 'Left', 'Right', 'Center', 'Initial'],
  'sap.ui.core.TextDirection': ['LTR', 'RTL', 'Inherit'],
  'sap.ui.core.ValueState': ['Error', 'Warning', 'Success', 'Information', 'None'],
}
function invalidManagedPropertyValue(propertyName: string, value: unknown, expectedType: string): never {
  throw new Error(`"${String(value)}" is of type ${typeof value}, expected ${expectedType} for property "${propertyName}" of ${toString()}`)
}

function normalizeManagedPropertyValue(propertyName: string, value: unknown): unknown {
  const property = ui5InputBaseMetadata.getManagedProperty(propertyName)
  if (!property)
    return value

  const defaults = ui5InputBaseMetadata.getPropertyDefaults()
  let normalizedValue = value == null && Object.hasOwn(defaults, propertyName) ? defaults[propertyName] : value
  if (normalizedValue instanceof String)
    normalizedValue = normalizedValue.valueOf()
  if (normalizedValue == null)
    return normalizedValue

  const allowedEnumValues = enumValuesByType[property.type]
  if (allowedEnumValues) {
    if (typeof normalizedValue !== 'string' || !allowedEnumValues.includes(normalizedValue))
      invalidManagedPropertyValue(propertyName, normalizedValue, property.type)
    return normalizedValue
  }

  switch (property.type) {
    case 'string':
      return typeof normalizedValue === 'string' ? normalizedValue : String(normalizedValue)
    case 'string[]':
      if (typeof normalizedValue === 'string')
        return [normalizedValue]
      if (!Array.isArray(normalizedValue))
        invalidManagedPropertyValue(propertyName, normalizedValue, 'string[]')
      return normalizedValue.map(item => typeof item === 'string' ? item : String(item))
    case 'boolean':
      if (typeof normalizedValue !== 'boolean')
        invalidManagedPropertyValue(propertyName, normalizedValue, property.type)
      return normalizedValue
    case 'int':
      if (typeof normalizedValue !== 'number' || (!Number.isNaN(normalizedValue) && Math.floor(normalizedValue) !== normalizedValue))
        invalidManagedPropertyValue(propertyName, normalizedValue, property.type)
      return normalizedValue
    case 'sap.ui.core.CSSSize':
      if (!isUi5CssSize(normalizedValue as string))
        invalidManagedPropertyValue(propertyName, normalizedValue, property.type)
      return normalizedValue
    default:
      return normalizedValue
  }
}
const state = computed(() => {
  const value = { ...props, ...apiOverrides }
  const defaults = ui5InputBaseMetadata.getPropertyDefaults()
  for (const property of Object.keys(defaults)) {
    ;(value as Record<string, unknown>)[property] = normalizeManagedPropertyValue(property, value[property as keyof Ui5InputBaseProps])
  }
  return value
})
const enabledPropagatorInUse = ref(true)
const effectiveEnabled = computed(() => {
  if (!state.value.enabled || !enabledPropagatorInUse.value)
    return Boolean(state.value.enabled)

  let parent: unknown = getParent()
  const visited = new Set<object>()
  while (parent && typeof parent === 'object' && !visited.has(parent)) {
    visited.add(parent)
    const parentApi = parent as { getEnabled?: () => unknown, getParent?: () => unknown, getId?: () => unknown }
    // A wrapper exposing this control's own API (ComboBoxTextField, Input) is not a parent: its getEnabled would read
    // this computed while it is evaluated (and keep a stale false after enabled changes).
    const wrapsThisControl = typeof parentApi.getId === 'function' && parentApi.getId() === getId()
    if (!wrapsThisControl && typeof parentApi.getEnabled === 'function')
      return Boolean(parentApi.getEnabled())
    parent = typeof parentApi.getParent === 'function' ? parentApi.getParent() : null
  }
  return true
})
interface NormalizedBindingInfo extends Ui5BindingInfo { path?: string, model?: string }
interface BoundObjectContext extends Omit<Ui5BindingHandle, 'getPath' | 'getObject'>, Ui5ModelBindingContext {
  readonly path: string
  readonly modelName: string
  readonly nativeBinding?: Ui5BindingHandle
  readonly onChange?: () => void
  getObject(path?: string): unknown
}
interface ActivePropertyBinding {
  propertyName: string
  info: NormalizedBindingInfo
  modelName: string
  /** The path passed to the binding API, kept relative when the binding is relative. */
  path?: string
  /** The absolute path used by the Vue JSON-model fallback. */
  resolvedPath?: string
  attachedModel?: {
    attachPropertyChange?: (handler: () => void) => unknown
    detachPropertyChange?: (handler: () => void) => unknown
  }
  nativeBinding?: Ui5BindingHandle
  hasBoundMessageValueState?: boolean
  hasBoundFormatValueState?: boolean
  formatSequence?: number
  stopModelWatch?: () => void
  stopValueWatch?: () => void
  onChange: () => void
}
const propertyBindings = new Map<string, ActivePropertyBinding>()
const aggregationBindingTemplates = new Map<string, unknown>()
const objectBindings = shallowReactive(new Map<string, BoundObjectContext>())
const aggregationValues = shallowReactive(new Map<string, unknown>())
const associationValues = shallowReactive(new Map<string, string | string[] | null>())
const customDataDomKeys = new Set<string>()
interface RegisteredUi5EventHandler {
  handler: Ui5ManagedObjectEventHandler
  data?: unknown
  listener: unknown
  once: boolean
  originalHandler?: Ui5ManagedObjectEventHandler
  originalListener?: unknown
}
interface Ui5EventDispatchState {
  source: Ui5InputBasePublicApi
  visitedProviderIds: Set<string>
  defaultPrevented: boolean
}
const ui5EventHandlers = new Map<string, RegisteredUi5EventHandler[]>()
const eventHandlerChangeId = 'EventHandlerChange'
interface RegisteredUi5EventDelegate {
  delegate: Ui5EventDelegate
  listener: unknown
  nativeListeners: Array<{ type: string, handler: EventListener }>
}
const ui5EventDelegates: RegisteredUi5EventDelegate[] = []
const showLabelAsPlaceholder = ref(typeof document !== 'undefined' && !('placeholder' in document.createElement('input')))
const renderingPhase = ref(false)
const inputPlaceholder = computed(() => showLabelAsPlaceholder.value || !state.value.placeholder ? undefined : state.value.placeholder)
const tooltipTitle = computed(() => {
  const tooltip = aggregationValues.has('tooltip') ? aggregationValues.get('tooltip') : state.value.tooltip
  if (typeof tooltip === 'string')
    return tooltip || undefined
  if (tooltip && typeof (tooltip as { getText?: unknown }).getText === 'function')
    return String((tooltip as { getText: () => unknown }).getText() ?? '') || undefined
  return typeof attrs.title === 'string' && attrs.title ? attrs.title : undefined
})
const inputId = computed(() => `${controlId.value}-inner`)
const contentId = computed(() => `${controlId.value}-content`)
const valueStateMessageId = computed(() => `${controlId.value}-message`)
const valueStateAnnouncementId = computed(() => `${valueStateMessageId.value}-sr`)
const rootRef = ref<HTMLElement | null>(null)
const inputRef = ref<HTMLInputElement | null>(null)
const contentRef = ref<HTMLElement | null>(null)
const messageRef = ref<HTMLElement | null>(null)
const valueStateAnnouncementRef = ref<HTMLDivElement | null>(null)
const layoutData = shallowRef<unknown>()
const customStyleClasses = ref<string[]>([])
const textSelectionAllowed = ref(true)
const destroyed = ref(false)
const focused = ref(false)
const messageOpen = ref(false)
const focusoutDueRendering = ref(false)
const errorMessageAnnouncementState = ref(false)
/** Like InvisibleMessage: one shared polite live region in the static area, created on the first announcement. */
function getLiveErrorAnnouncementRegion(): HTMLElement | null {
  if (typeof document === 'undefined')
    return null
  const id = 'sapUiInvisibleMessage-polite'
  let region = document.getElementById(id)
  if (!region) {
    let area = document.getElementById('sap-ui-static')
    if (!area) {
      area = document.createElement('div')
      area.id = 'sap-ui-static'
      document.body.appendChild(area)
    }
    region = document.createElement('span')
    region.id = id
    region.className = 'sapUiInvisibleText'
    region.setAttribute('role', 'status')
    region.setAttribute('aria-live', 'polite')
    region.setAttribute('aria-atomic', 'true')
    region.setAttribute('aria-hidden', 'false')
    area.appendChild(region)
  }
  return region
}
const lastValueStateText = ref('')
const inputWasInvalidBeforeRender = ref(false)
const preferUserInteraction = ref(false)
const composingCharacter = ref(false)
const userEditedWhileFocused = ref(false)
const busyIndicatorVisible = ref(false)
let busyIndicatorTimer: ReturnType<typeof setTimeout> | undefined
const sourceValue = computed(() => state.value.modelValue ?? state.value.value)
const currentValue = computed(() => String(sourceValue.value ?? ''))
const managedValue = ref(currentValue.value)
const displayValue = ref(currentValue.value)
const lastValue = ref(currentValue.value)
let checkDomValueOnRender = false
let domValueBeforeRender: string | undefined
let selectionBeforeRender: {
  input: HTMLInputElement
  start: number | null
  end: number | null
  direction: 'forward' | 'backward' | 'none' | null
} | undefined
const messagePosition = ref({ left: 0, top: 0, zIndex: 1, placement: 'Bottom' as 'Top' | 'Bottom' })
let publicApi: Ui5InputBasePublicApi
interface BrowserEventRegistration {
  eventType: string
  handler: (event: Event) => unknown
  listener: unknown
  proxy: EventListener
  element?: HTMLElement
}
interface InputBaseIconViewModel extends Ui5InputBaseIconHandle {
  getStyleClasses(): string[]
  getIconInfo(): { content: string, suppressMirroring: boolean } | undefined
  getExternalSrc(): string | undefined
  getStyles(): Record<string, string>
  getSemanticClasses(): string[]
  setDomRef(element: HTMLElement | null): void
  notifyDelegate(method: string, event?: Event): void
}
const browserEventRegistrations: BrowserEventRegistration[] = []
const activeValueState = computed(() => effectiveEnabled.value && state.value.editable && state.value.valueState !== 'None')
const beginIcons = computed(() => {
  const icons = aggregationValues.get('_beginIcon')
  return Array.isArray(icons) ? icons as InputBaseIconViewModel[] : []
})
const endIcons = computed(() => {
  const icons = aggregationValues.get('_endIcon')
  return Array.isArray(icons) ? icons as InputBaseIconViewModel[] : []
})
const visibleBeginIcons = computed(() => beginIcons.value.filter(icon => icon.getVisible()))
const visibleEndIcons = computed(() => endIcons.value.filter(icon => icon.getVisible()))
// Slots are not reactive; refresh their presence before each update so conditional icon slots stay in sync.
const hasBeginIconSlot = shallowRef(Boolean(slots.beginIcon))
const hasEndIconSlot = shallowRef(Boolean(slots.endIcon))
const hasBeginIcon = computed(() => hasBeginIconSlot.value || visibleBeginIcons.value.length > 0)
const hasEndIcon = computed(() => hasEndIconSlot.value || visibleEndIcons.value.length > 0)
const hasInputDescription = computed(() => Boolean(props.inputDescription))
const rootClasses = computed(() => [
  'sapMInputBase',
  'sapMInputBaseHeightMargin',
  ...customStyleClasses.value,
  {
    sapMInputBaseNoWidth: !state.value.width,
    sapMInputBaseDisabled: !effectiveEnabled.value,
    sapMInputBaseReadonly: !state.value.editable,
    sapMInputBaseState: activeValueState.value,
    sapMFocus: focused.value && (shouldShowFocusFromWrapper?.() ?? true),
    sapMInputBaseHasBeginIcons: hasBeginIcon.value,
    sapMInputBaseHasEndIcons: hasEndIcon.value,
    sapMInputWithDescription: hasInputDescription.value,
  },
])
const contentWrapperClasses = computed(() => [
  {
    sapMInputBaseDisabledWrapper: !effectiveEnabled.value,
    sapMInputBaseReadonlyWrapper: effectiveEnabled.value && !state.value.editable,
  },
  activeValueState.value && 'sapMInputBaseContentWrapperState',
  activeValueState.value && `sapMInputBaseContentWrapper${state.value.valueState}`,
])
const rootStyle = computed(() => state.value.width ? { width: state.value.width } : undefined)
function getSapTextAlign(textAlign: Ui5TextAlign, textDirection: Ui5TextDirection, localeIsRtl: boolean): CSSProperties['textAlign'] | undefined {
  // Port of sap.ui.core.Renderer#getTextAlign (OpenUI5 1.153.0). UI5 writes
  // physical left/right values after resolving Begin/End against the control
  // direction and the configured locale direction.
  switch (textAlign) {
    case 'Begin':
      return textDirection === 'LTR' ? 'left' : textDirection === 'RTL' ? 'right' : localeIsRtl ? 'right' : 'left'
    case 'End':
      return textDirection === 'LTR' ? 'right' : textDirection === 'RTL' ? 'left' : localeIsRtl ? 'left' : 'right'
    case 'Left':
      return localeIsRtl || textDirection === 'RTL' ? 'left' : undefined
    case 'Right':
      return !localeIsRtl || textDirection === 'LTR' ? 'right' : undefined
    case 'Center':
      return 'center'
    case 'Initial':
      return undefined
  }
}
const textAlign = computed(() => getSapTextAlign(
  state.value.textAlign,
  state.value.textDirection,
  localeIsRtl.value,
))
const inputStyle = computed<CSSProperties>(() => ({ ...(textAlign.value ? { textAlign: textAlign.value } : {}), ...props.innerInputStyle }))
const textDirection = computed(() => state.value.textDirection === 'Inherit' ? undefined : state.value.textDirection.toLowerCase())
const ariaLabelledBy = computed(() => normalizeIds(state.value.ariaLabelledBy).join(' ') || undefined)
const requiredLabelRevision = ref(0)
const ariaRequired = computed(() => {
  void requiredLabelRevision.value
  return Boolean(state.value.required || getLabels().some(label => label.classList.contains('sapMLabelRequired') || label.getAttribute('aria-required') === 'true'))
})
const ownDescriptions = computed(() => normalizeIds(state.value.ariaDescribedBy))
let requiredLabelObserver: MutationObserver | undefined
let observedRequiredLabels: Element[] = []
const formattedValueStateContentText = ref('')
const renderedFormattedValueStateContentSignature = ref('')
const formattedValueStateLinks = shallowRef<HTMLElement[]>([])
const hasFormattedValueStateContent = computed(() => Boolean(slots.formattedValueStateText))
const valueStateLinks = computed(() => exposesValueStateLinks
  ? formattedValueStateLinks.value
  : [])
const ariaDescribedBy = computed(() => {
  const ids = [...ownDescriptions.value]
  if (activeValueState.value && state.value.valueState !== 'Error')
    ids.unshift(valueStateAnnouncementId.value)
  // InputRenderer#getAriaDescribedBy
  if (hasInputDescription.value)
    ids.push(`${controlId.value}-descr`)
  if (valueStateLinks.value.length)
    ids.push(getValueStateLinksShortcutsId())
  return [...new Set(ids)].join(' ') || undefined
})
const ariaInvalid = computed(() => activeValueState.value && state.value.valueState === 'Error' ? 'true' : undefined)
const ariaErrorMessage = computed(() => ariaInvalid.value ? valueStateAnnouncementId.value : undefined)
const valueStateDefaultText: Record<Exclude<Ui5ValueState, 'None'>, string> = {
  Error: 'Error',
  Warning: 'Warning',
  Success: 'Success',
  Information: 'Information',
}
const valueStateMessageText = computed(() => state.value.formattedValueStateText || state.value.valueStateText || valueStateDefaultText[state.value.valueState as Exclude<Ui5ValueState, 'None'>] || '')
const renderedValueStateMessageText = ref('')
const valueStateAnnouncement = computed(() => {
  if (!activeValueState.value)
    return ''
  const messageText = hasFormattedValueStateContent.value
    ? formattedValueStateContentText.value
    : valueStateMessageText.value
  if (state.value.valueState === 'Error')
    return messageText
  return [valueStateDefaultText[state.value.valueState as Exclude<Ui5ValueState, 'None'>], messageText].filter(Boolean).join(' ')
})
const shouldRenderValueStateAnnouncement = computed(() => Boolean(
  valueStateAnnouncement.value
  || (activeValueState.value && hasFormattedValueStateContent.value),
))
const valueStateAnnouncementPrefix = computed(() => state.value.valueState === 'Error'
  ? ''
  : `${valueStateDefaultText[state.value.valueState as Exclude<Ui5ValueState, 'None'>]} `)
const messageVisible = computed(() => messageOpen.value
  && activeValueState.value
  && state.value.showValueStateMessage
  && state.value.valueState !== 'None'
  && state.value.valueState !== 'Success')
const messageStyle = computed<CSSProperties>(() => ({
  position: 'absolute',
  left: `${messagePosition.value.left}px`,
  top: `${messagePosition.value.top}px`,
  zIndex: messagePosition.value.zIndex,
}))

function getRenderedFormattedValueStateContent() {
  return valueStateAnnouncementRef.value?.querySelector<HTMLElement>('.sapMFT') ?? null
}

function sameElements(left: HTMLElement[], right: HTMLElement[]) {
  return left.length === right.length && left.every((element, index) => element === right[index])
}

function beforeValueStateRender() {
  const input = inputRef.value
  inputWasInvalidBeforeRender.value = Boolean(input?.hasAttribute('aria-invalid'))
  if (state.value.valueState === 'Error' && input) {
    const messageChanged = String(state.value.valueStateText ?? '') !== lastValueStateText.value
      || valueStateMessageText.value !== renderedValueStateMessageText.value
    setErrorMessageAnnouncementState(!inputWasInvalidBeforeRender.value || messageChanged)
  }
}

function afterValueStateRender() {
  const announcement = valueStateAnnouncementRef.value
  if (announcement) {
    // OpenUI5 renders a separate formatted-text clone for the hidden
    // announcement. Keep its links out of the tab order and strip cloned IDs
    // so the visible value-state popup remains the only copy with those IDs.
    announcement.querySelectorAll<HTMLElement>('[id]').forEach(element => element.removeAttribute('id'))
    announcement.querySelectorAll<HTMLElement>('a, [role="link"]').forEach(link => link.setAttribute('tabindex', '-1'))
  }

  const formattedContent = getRenderedFormattedValueStateContent()
  const formattedSignature = formattedContent?.innerHTML ?? ''
  const formattedContentChanged = formattedSignature !== renderedFormattedValueStateContentSignature.value
  const formattedLinks = formattedContent
    ? Array.from(formattedContent.querySelectorAll<HTMLElement>('a, [role="link"], button'))
    : []
  formattedValueStateContentText.value = formattedContent?.textContent ?? ''
  if (!sameElements(formattedValueStateLinks.value, formattedLinks))
    formattedValueStateLinks.value = formattedLinks

  if (state.value.valueState === 'Error' && inputRef.value) {
    const messageChanged = !inputWasInvalidBeforeRender.value
      || String(state.value.valueStateText ?? '') !== lastValueStateText.value
      || valueStateMessageText.value !== renderedValueStateMessageText.value
      || formattedContentChanged
    setErrorMessageAnnouncementState(messageChanged)
  }

  if (getErrorMessageAnnouncementState() && focused.value) {
    const announcement = [valueStateAnnouncement.value, getValueStateLinksShortcutsTextAcc()].filter(Boolean).join(' ')
    const liveRegion = getLiveErrorAnnouncementRegion()
    if (announcement && liveRegion) {
      // Clear first so the same message is announced again after an error is
      // dismissed and subsequently reintroduced, like InvisibleMessage.announce.
      liveRegion.textContent = ''
      void nextTick(() => {
        if (focused.value)
          liveRegion.textContent = announcement
      })
    }
    setErrorMessageAnnouncementState(false)
  }

  setLastValueStateText(String(state.value.valueStateText ?? ''))
  renderedValueStateMessageText.value = valueStateMessageText.value
  renderedFormattedValueStateContentSignature.value = formattedSignature
}

function normalizeIds(value?: string | string[]) {
  const entries = Array.isArray(value) ? value : value?.split(/\s+/) ?? []
  return [...new Set(entries.flatMap(entry => entry.split(/\s+/)).filter(Boolean))]
}

watch(() => ({ ...props }), (next, previous) => {
  for (const key of Object.keys(apiOverrides) as Array<keyof Ui5InputBaseProps>) {
    if (next[key] !== previous[key])
      delete apiOverrides[key]
  }
})

function fireFocusFailIfFocused() {
  const root = rootRef.value
  if (!root || typeof document === 'undefined' || !root.contains(document.activeElement))
    return

  const event: Ui5FocusFailEvent = { srcControl: publicApi, mode: 'rendering_pending' }
  emit('focusfail', event)
  root.dispatchEvent(new CustomEvent<Ui5FocusFailEvent>('focusfail', { bubbles: true, detail: event }))
}

watch(
  () => [effectiveEnabled.value, state.value.visible] as const,
  ([enabled, visible], [previousEnabled, previousVisible]) => {
    if ((previousEnabled && !enabled) || (previousVisible && !visible))
      fireFocusFailIfFocused()
  },
  { flush: 'pre' },
)

watch(
  () => [state.value.busy, state.value.busyIndicatorDelay] as const,
  ([busy, delay]) => {
    clearTimeout(busyIndicatorTimer)
    busyIndicatorTimer = undefined
    busyIndicatorVisible.value = false
    if (busy)
      busyIndicatorTimer = setTimeout(() => busyIndicatorVisible.value = true, Math.max(0, delay))
  },
  { immediate: true },
)

function updateMessagePosition() {
  const anchor = contentRef.value
  if (!anchor || typeof window === 'undefined')
    return
  const rect = anchor.getBoundingClientRect()
  let highestZIndex = 0
  for (let parent = rootRef.value?.parentElement; parent; parent = parent.parentElement) {
    const zIndex = window.getComputedStyle(parent).zIndex
    if (!zIndex || zIndex === 'auto' || zIndex === '0')
      continue
    const numericZIndex = Number.parseInt(zIndex, 10)
    if (Number.isFinite(numericZIndex) && numericZIndex > highestZIndex)
      highestZIndex = numericZIndex
  }
  const estimatedHeight = messageRef.value?.getBoundingClientRect().height || 56
  const placeBelow = window.innerHeight - rect.bottom >= estimatedHeight || rect.top < estimatedHeight
  const messageWidth = Math.min(352, Math.max(96, window.innerWidth - 16))
  messagePosition.value = {
    left: Math.min(Math.max(8, rect.left), Math.max(8, window.innerWidth - messageWidth - 8)) + window.scrollX,
    top: (placeBelow ? rect.bottom : Math.max(0, rect.top - estimatedHeight)) + window.scrollY,
    zIndex: highestZIndex ? highestZIndex + 1 : 1,
    placement: placeBelow ? 'Bottom' : 'Top',
  }
}

function detachMessageListeners() {
  if (typeof window === 'undefined')
    return
  window.removeEventListener('scroll', closeValueStateMessage, true)
  window.removeEventListener('resize', updateMessagePosition)
}

function openValueStateMessage() {
  if (!shouldValueStateMessageBeOpened())
    return
  messageOpen.value = true
  if (typeof window !== 'undefined') {
    window.addEventListener('scroll', closeValueStateMessage, true)
    window.addEventListener('resize', updateMessagePosition)
  }
  nextTick(updateMessagePosition)
}

function closeValueStateMessage() {
  messageOpen.value = false
  detachMessageListeners()
}

watch(sourceValue, (value) => {
  managedValue.value = String(value ?? '')
})

watch(currentValue, (value) => {
  if (managedValue.value !== value)
    checkDomValueOnRender = false
  if (preferUserInteraction.value && focused.value && userEditedWhileFocused.value)
    return
  displayValue.value = value
  if (props.updateLastValueOnModelChange && !(focused.value && userEditedWhileFocused.value))
    lastValue.value = value
})

watch(
  () => [state.value.valueState, effectiveEnabled.value, state.value.editable, state.value.showValueStateMessage] as const,
  () => focused.value ? openValueStateMessage() : closeValueStateMessage(),
)

function updateValue(value: string) {
  managedValue.value = value
  displayValue.value = value
  userEditedWhileFocused.value = true
  emit('update:modelValue', value)
  emit('update:value', value)
  writeBoundValue('value', value)
}

function onInput(event: Event) {
  const target = event.target as HTMLInputElement
  checkDomValueOnRender = true
  if (Reflect.get(event, '_sapui_invalid') === true) {
    emit('input', target.value, event)
    return
  }
  if (props.updateManagedValueOnInput !== false) {
    updateValue(target.value)
  }
  else {
    displayValue.value = target.value
    userEditedWhileFocused.value = true
  }
  emit('input', target.value, event)
}

function onChange(event?: Event, parameters?: Record<string, unknown>, newValue?: string): boolean | undefined {
  if (rootRef.value && (!effectiveEnabled.value || !state.value.editable))
    return
  const value = newValue ?? inputRef.value?.value
  if (value === undefined)
    return
  const normalizedValue = String(value)
  if (normalizedValue !== lastValue.value) {
    if (normalizedValue !== String(managedValue.value ?? ''))
      updateValue(normalizedValue)
    const committedValue = String(managedValue.value ?? '')
    lastValue.value = committedValue
    if (event)
      emit('change', committedValue, event)
    publicApi.fireChangeEvent(committedValue, parameters ?? props.changeEventParameters?.() ?? publicApi.getChangeEventParams())
    return true
  }
}

function onKeyDown(event: KeyboardEvent) {
  emit('keydown', event)
  // Input and other subclasses may consume Enter (for example, to select a
  // suggestion). Respect that decision before committing the old DOM value.
  if (event.defaultPrevented)
    return
  // Keep SAP's legacy browser safeguard for Backspace in read-only fields.
  if (inputRef.value?.hasAttribute('readonly') && (event.key === 'Backspace' || event.keyCode === 8)) {
    event.preventDefault()
    return
  }
  if (event.key === 'Escape') {
    const previousValue = inputRef.value?.value ?? displayValue.value
    const restoredValue = lastValue.value
    if (previousValue !== restoredValue) {
      event.preventDefault()
      if (props.updateManagedValueOnInput === false)
        displayValue.value = restoredValue
      else
        setValue(restoredValue)
      userEditedWhileFocused.value = false
      publicApi.onValueRevertedByEscape(restoredValue, previousValue)
    }
    return
  }
  if (publicApi.areHotKeysPressed(event)) {
    focusFirstValueStateLink()
    return
  }
  if (event.key === 'Enter' && composingCharacter.value
    && typeof navigator !== 'undefined' && isUi5SafariBrowser(navigator.userAgent)) {
    // OpenUI5 marks the Safari IME confirmation as invalid so it cannot also
    // commit the InputBase change event after selecting a candidate.
    Reflect.set(event, '_sapui_invalid', true)
    return
  }
  if (event.key === 'Enter' && props.commitOnEnter && !composingCharacter.value && !event.isComposing && event.keyCode !== 229)
    onChange(event)
}

function onKeyUp(event: KeyboardEvent) {
  const keyCode = event.which || event.keyCode
  if ((event.key === 'Enter' || keyCode === 13) && !event.shiftKey && !event.altKey && !event.ctrlKey) {
    const fieldGroupIds = getFieldGroupIds()
    if (fieldGroupIds.length)
      triggerValidateFieldGroup(fieldGroupIds)
  }
}

function focusFirstValueStateLink() {
  if (!valueStateLinks.value.length)
    return
  messageRef.value?.querySelector<HTMLElement>('a, [role="link"], button')?.focus()
}

function onCompositionStart() {
  composingCharacter.value = true
}

function onCompositionEnd(event: CompositionEvent) {
  composingCharacter.value = false
  if (typeof navigator === 'undefined' || !/firefox/i.test(navigator.userAgent))
    checkDomValueOnRender = true
  emit('compositionend', event)
}

function onFocus(event: FocusEvent) {
  focused.value = true
  openValueStateMessage()
  emit('focus', event)
}

function onTap(event: MouseEvent) {
  emit('tap', event)
  if (!publicApi.isMobileDevice())
    openValueStateMessage()
}

function isInsideControl(target: EventTarget | null) {
  return typeof Node !== 'undefined' && target instanceof Node && Boolean(rootRef.value?.contains(target))
}

function isInsideValueStateMessage(target: EventTarget | null) {
  return typeof Node !== 'undefined' && target instanceof Node && Boolean(messageRef.value?.contains(target))
}

function isValueStateMessageLink(target: EventTarget | null) {
  return typeof Element !== 'undefined' && target instanceof Element
    && Boolean(target.closest('a') && messageRef.value?.contains(target.closest('a')))
}

function finishFocusLeave(event: FocusEvent) {
  if (!focused.value)
    return
  if (!preventChangeOnFocusLeave(event))
    onChange(event)
  focused.value = false
  userEditedWhileFocused.value = false
  if (!isValueStateMessageLink(event.relatedTarget))
    closeValueStateMessage()
  const groups = getFieldGroupIds()
  if (groups.length) {
    const target = event.relatedTarget as Element | null
    const targetGroups = target?.closest<HTMLElement>('[data-ui5-field-group-ids]')?.dataset.ui5FieldGroupIds?.split(',') ?? []
    const leavingGroups = groups.filter(group => !targetGroups.includes(group))
    if (leavingGroups.length)
      triggerValidateFieldGroup(leavingGroups)
  }
}

function onControlFocusIn() {
  if (focused.value)
    return
  focused.value = true
  openValueStateMessage()
}

function onControlFocusOut(event: FocusEvent) {
  if (!isInsideControl(event.relatedTarget))
    finishFocusLeave(event)
}

function onValueStateMessageFocusOut(event: FocusEvent) {
  if (!isInsideValueStateMessage(event.relatedTarget) && !isInsideControl(event.relatedTarget))
    closeValueStateMessage()
}

function onValueStateMessageKeyDown(event: KeyboardEvent) {
  const target = event.target instanceof Element
    ? event.target.closest<HTMLElement>('a, [role="link"], button')
    : null
  const links = [...(messageRef.value?.querySelectorAll<HTMLElement>('a, [role="link"], button') ?? [])]
  const linkIndex = target ? links.indexOf(target) : -1
  if (linkIndex < 0)
    return

  if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
    event.preventDefault()
    event.stopImmediatePropagation()
    return
  }

  if (event.key === 'Tab' && event.shiftKey && linkIndex === 0) {
    event.preventDefault()
    event.stopImmediatePropagation()
    inputRef.value?.focus()
    return
  }

  if (event.key === 'Tab' && !event.shiftKey && linkIndex === links.length - 1) {
    // OpenUI5 restores the focus captured when the value-state popup opened,
    // allowing the browser's normal Tab order to continue from the input.
    // The popup closes after that focus restoration has completed.
    inputRef.value?.focus()
    setTimeout(closeValueStateMessage, 0)
  }
}

function onValueStateMessageClick(event: MouseEvent) {
  if (isValueStateMessageLink(event.target))
    closeValueStateMessage()
}

function onBlur(event: FocusEvent) {
  if (!isInsideControl(event.relatedTarget))
    finishFocusLeave(event)
  emit('blur', event)
}

function getValue() {
  return managedValue.value ?? ''
}
function getLastValue() {
  return lastValue.value
}
function setLastValue(value: string) {
  lastValue.value = value
  return publicApi
}
function getId() {
  return controlId.value
}
function getOriginInfo(propertyName: string) {
  const value = getProperty(propertyName)
  if (!(value instanceof String))
    return null
  const originInfo = (value as string & { originInfo?: unknown }).originInfo
  return originInfo && typeof originInfo === 'object'
    ? originInfo as { source: string, locale: string }
    : null
}
function isDestroyed() {
  return destroyed.value
}
function getInterface() {
  return publicApi
}
function getParent() {
  return managedParentFromWrapper
    ? managedParentFromWrapper()
    : vueInstance?.parent?.exposed ?? null
}
function applySettings(settings: Record<string, unknown>) {
  for (const [name, value] of Object.entries(settings)) {
    if (name === 'id') {
      if (value != null && String(value) !== getId())
        throw new Error('The id setting cannot be changed after the Vue component is mounted.')
    }
    else if (ui5InputBaseMetadata.hasProperty(name)) {
      setProperty(name, value)
    }
    else if (ui5InputBaseMetadata.hasAggregation(name)) {
      const aggregation = ui5InputBaseMetadata.getManagedAggregation(name)
      if (aggregation?.multiple) {
        for (const child of Array.isArray(value) ? value : [value])
          addAggregation(name, child)
      }
      else {
        setAggregation(name, value)
      }
    }
    else if (ui5InputBaseMetadata.hasAssociation(name)) {
      setAssociation(name, value as string | { getId(): string } | Array<string | { getId(): string }> | null)
    }
    else if (ui5InputBaseMetadata.hasEvent(name) && typeof value === 'function') {
      attachEvent(name, value as Ui5ManagedObjectEventHandler)
    }
    else if (name === 'models' && value && typeof value === 'object') {
      for (const [modelName, model] of Object.entries(value))
        modelContext.setModel(model as Ui5ModelInstance, modelName)
    }
    else if (name === 'bindingContexts' && value && typeof value === 'object') {
      for (const [modelName, context] of Object.entries(value))
        setBindingContext(context as Ui5ModelBindingContext, modelName)
    }
    else {
      throw new Error(`Unknown setting "${name}" on sap.m.InputBase.`)
    }
  }
  return publicApi
}
function toString() {
  return `Element ${ui5InputBaseMetadata.getName()}#${getId()}`
}
function clone(idSuffix?: string, _localIds?: string[], options: Record<string, unknown> = {}) {
  if (!vueComponentType)
    throw new Error('The Vue component type is unavailable for cloning.')
  const cloneId = state.value.id ? `${state.value.id}-${idSuffix || `clone-${generatedId}`}` : undefined
  return h(vueComponentType, {
    ...attrs,
    ...state.value,
    ...options,
    id: cloneId,
    value: getValue(),
    modelValue: getValue(),
  })
}
function findElements(
  recursive = false,
  predicate?: (object: unknown) => boolean,
  includeBindingTemplates = false,
): unknown[] {
  return findAggregatedObjects(recursive, predicate, includeBindingTemplates)
}
function findAggregatedObjects(
  recursive = false,
  predicate?: (object: unknown) => boolean,
  includeBindingTemplates = false,
): unknown[] {
  interface AggregatedObject {
    getId?: () => string
    getMetadata?: () => { getAllAggregations?: () => Record<string, { multiple?: boolean }> }
    getAggregation?: (name: string, defaultForCreation?: unknown) => unknown
    getBindingInfo?: (name: string) => { template?: unknown } | undefined
  }
  const found: unknown[] = []
  const visited = new Set<unknown>([publicApi])

  const visitChild = (child: unknown) => {
    if (!child || (typeof child !== 'object' && typeof child !== 'function') || typeof (child as AggregatedObject).getId !== 'function')
      return
    if (!predicate || predicate(child))
      found.push(child)

    if (!recursive || visited.has(child))
      return
    visited.add(child)
    visit(child as AggregatedObject)
  }

  function visit(owner: AggregatedObject) {
    const aggregations = owner.getMetadata?.().getAllAggregations?.() ?? {}

    if (includeBindingTemplates && owner.getBindingInfo) {
      for (const name of Object.keys(aggregations))
        visitChild(owner.getBindingInfo(name)?.template)
    }

    for (const [name, metadata] of Object.entries(aggregations)) {
      if (!owner.getAggregation)
        continue
      const aggregation = owner.getAggregation(name, metadata.multiple ? [] : undefined)
      const children = Array.isArray(aggregation) ? aggregation : [aggregation]
      for (const child of children)
        visitChild(child)
    }
  }

  visit(publicApi)
  return found
}
function destroy(suppressInvalidate = false): void {
  if (destroyed.value)
    return
  destroyed.value = true
  closeValueStateMessage()
  clearTimeout(busyIndicatorTimer)
  detachAllBrowserEvents()
  ui5EventDelegates.forEach(detachUi5EventDelegate)
  ui5EventDelegates.length = 0
  for (const binding of propertyBindings.values())
    disposePropertyBinding(binding)
  propertyBindings.clear()
  aggregationBindingTemplates.clear()
  for (const [modelName, binding] of objectBindings) {
    if (binding.onChange)
      binding.nativeBinding?.detachChange?.(binding.onChange)
    binding.nativeBinding?.destroy?.()
    modelContext.setBindingContext(undefined, modelName)
  }
  objectBindings.clear()
  ui5EventHandlers.clear()
  for (const name of Object.keys(ui5InputBaseMetadata.getAllAggregations()))
    destroyAggregation(name, suppressInvalidate)
  aggregationValues.clear()
  associationValues.clear()

  const domRef = rootRef.value
  if (domRef) {
    if (suppressInvalidate || !state.value.visible || !getParent()) {
      if (typeof document !== 'undefined') {
        // Detach synchronously from the document but preserve a parent node
        // until Vue flushes the destroyed branch and unmounts its children.
        document.createDocumentFragment().appendChild(domRef)
      }
    }
    else {
      const idPrefix = controlId.value
      domRef.id = `sap-ui-destroyed-${idPrefix}`
      for (const child of domRef.querySelectorAll<HTMLElement>('[id]')) {
        if (child.id === idPrefix || child.id.startsWith(`${idPrefix}-`))
          child.id = `sap-ui-destroyed-${child.id}`
      }
    }
  }
}
function placeAt(reference: string | Element, position: 'first' | 'last' | 'only' | number = 'last') {
  const root = rootRef.value
  const target = typeof reference === 'string' ? document.getElementById(reference) : reference
  if (!root || !target)
    return publicApi
  if (position === 'only') {
    target.replaceChildren(root)
  }
  else if (position === 'first') {
    target.insertBefore(root, target.firstChild)
  }
  else if (position === 'last') {
    target.appendChild(root)
  }
  else {
    target.insertBefore(root, target.childNodes[position] ?? null)
  }
  return publicApi
}
function allowTextSelection(allow: boolean) {
  textSelectionAllowed.value = Boolean(allow)
  return publicApi
}
function onSelectStart(event: Event) {
  if (!textSelectionAllowed.value) {
    event.preventDefault()
    event.stopPropagation()
  }
}
function styleClassNames(styleClass: string) {
  if (typeof styleClass !== 'string' || /["']/.test(styleClass))
    return []
  return styleClass.trim().split(/\s+/).filter(Boolean)
}
function addStyleClass(styleClass: string, _suppressRerendering = false) {
  customStyleClasses.value = [...new Set([...customStyleClasses.value, ...styleClassNames(styleClass)])]
  return publicApi
}
function removeStyleClass(styleClass: string, _suppressRerendering = false) {
  const toRemove = new Set(styleClassNames(styleClass))
  customStyleClasses.value = customStyleClasses.value.filter(name => !toRemove.has(name))
  return publicApi
}
function toggleStyleClass(styleClass: string, add?: boolean) {
  for (const name of styleClassNames(styleClass)) {
    const exists = customStyleClasses.value.includes(name)
    if (add ?? !exists)
      addStyleClass(name)
    else
      removeStyleClass(name)
  }
  return publicApi
}
function hasStyleClass(styleClass: string) {
  const names = styleClassNames(styleClass)
  return names.length > 0 && names.every(name => customStyleClasses.value.includes(name))
}
const sapPropertyNames = new Set([
  'value',
  'width',
  'enabled',
  'valueState',
  'name',
  'placeholder',
  'editable',
  'valueStateText',
  'showValueStateMessage',
  'textAlign',
  'textDirection',
  'required',
  'visible',
  'busy',
  'busyIndicatorDelay',
  'busyIndicatorSize',
  'blocked',
  'fieldGroupIds',
])
function normalizeBindingInfo(bindingInfo: Ui5BindingInput): NormalizedBindingInfo {
  const info: NormalizedBindingInfo = typeof bindingInfo === 'string' ? { path: bindingInfo } : { ...bindingInfo }
  if (info.path) {
    const separator = info.path.indexOf('>')
    if (separator >= 0) {
      if (info.model === undefined)
        info.model = info.path.slice(0, separator)
      info.path = info.path.slice(separator + 1)
    }
  }
  return info
}
function bindingPath(modelName: string, path: string) {
  if (path.startsWith('/'))
    return path
  const contextPath = modelContext.getBindingContext(modelName)?.getPath()
  return contextPath ? `${contextPath.replace(/\/$/, '')}/${path}` : path
}
function readModelPath(model: unknown, path: string): unknown {
  if (!model || typeof model !== 'object')
    return undefined
  const bindingModel = model as {
    getProperty?: (propertyPath: string) => unknown
    getObject?: (objectPath?: string) => unknown
  }
  if (typeof bindingModel.getProperty === 'function')
    return bindingModel.getProperty(path)
  if (typeof bindingModel.getObject === 'function')
    return bindingModel.getObject(path)
  const segments = path.split('/').filter(Boolean)
  return segments.reduce<unknown>((value, segment) => {
    return value && typeof value === 'object' ? (value as Record<string, unknown>)[segment] : undefined
  }, model)
}
function writeModelPath(model: unknown, path: string, value: unknown) {
  if (!model || typeof model !== 'object')
    return
  const bindingModel = model as {
    setProperty?: (propertyPath: string, nextValue: unknown) => unknown
  }
  if (typeof bindingModel.setProperty === 'function') {
    bindingModel.setProperty(path, value)
    return
  }
  const segments = path.split('/').filter(Boolean)
  const propertyName = segments.pop()
  if (!propertyName)
    return
  let target = model as Record<string, unknown>
  for (const segment of segments) {
    const next = target[segment]
    if (!next || typeof next !== 'object')
      return
    target = next as Record<string, unknown>
  }
  target[propertyName] = value
}
function propertyBindingMode(active: ActivePropertyBinding): 'OneWay' | 'TwoWay' | 'OneTime' {
  return active.info.mode ?? (active.info.formatter ? 'OneWay' : active.nativeBinding?.getBindingMode?.() ?? 'TwoWay')
}
function isPromiseLike<T>(value: unknown): value is PromiseLike<T> {
  return Boolean(value && (typeof value === 'object' || typeof value === 'function') && 'then' in value && typeof (value as PromiseLike<T>).then === 'function')
}
function clearBoundMessageValueState(active: ActivePropertyBinding) {
  if (!active.hasBoundMessageValueState)
    return
  active.hasBoundMessageValueState = false
  setApiProperty('valueState', 'None', true)
  setApiProperty('valueStateText', '', true)
}
function clearBoundFormatValueState(active: ActivePropertyBinding) {
  if (!active.hasBoundFormatValueState)
    return
  active.hasBoundFormatValueState = false
  setApiProperty('valueState', 'None', true)
  setApiProperty('valueStateText', '', true)
}
function disposePropertyBinding(active: ActivePropertyBinding) {
  active.formatSequence = (active.formatSequence ?? 0) + 1
  clearBoundMessageValueState(active)
  clearBoundFormatValueState(active)
  active.stopValueWatch?.()
  active.stopModelWatch?.()
  const nativeBinding = active.nativeBinding
  if (nativeBinding?.detachChange)
    nativeBinding.detachChange(active.onChange)
  active.attachedModel?.detachPropertyChange?.(active.onChange)
  active.attachedModel = undefined
  nativeBinding?.destroy?.()
  active.nativeBinding = undefined
  active.resolvedPath = undefined
}
function applyBoundValue(propertyName: string, value: unknown) {
  if (propertyName === 'value') {
    setValue(String(value ?? ''), true)
    return
  }
  if (propertyName === 'tooltip') {
    setApiProperty('tooltip', value == null ? null : String(value), true)
    return
  }
  if (propertyName === 'formattedValueStateText') {
    setApiProperty('formattedValueStateText', value == null ? null : String(value), true)
    return
  }
  setApiProperty(propertyName as Ui5InputBaseProperty, value as Ui5InputBaseProps[keyof Ui5InputBaseProps], true)
}
function bindProperty(propertyName: string, bindingInfo: Ui5BindingInput) {
  if (!sapPropertyNames.has(propertyName) && !['tooltip', 'formattedValueStateText'].includes(propertyName))
    throw new Error(`Property or simple aggregation "${propertyName}" does not exist in sap.m.InputBase.`)
  const info = normalizeBindingInfo(bindingInfo)
  delete info.template
  aggregationBindingTemplates.delete(propertyName)
  if (!info.path && !Object.hasOwn(info, 'value'))
    throw new TypeError('A property binding requires a path or a static value.')
  const modelName = info.model ?? ''
  const active: ActivePropertyBinding = {
    propertyName,
    info,
    modelName,
    path: info.path,
    formatSequence: 0,
    onChange: () => {},
  }
  active.onChange = () => {
    const rawValue = active.nativeBinding?.getValue
      ? active.nativeBinding.getValue()
      : info.path && active.resolvedPath
        ? readModelPath(modelContext.getModel(modelName), active.resolvedPath)
        : info.value
    const sequence = active.formatSequence = (active.formatSequence ?? 0) + 1
    const failFormatting = (cause: unknown) => {
      if (sequence !== active.formatSequence || propertyName !== 'value')
        return
      active.hasBoundFormatValueState = true
      setApiProperty('valueState', 'Error', true)
      setApiProperty('valueStateText', cause instanceof Error ? cause.message : String(cause), true)
    }
    const applyExternalValue = (externalValue: unknown) => {
      let formattedValue: unknown | PromiseLike<unknown>
      try {
        const bindingFormatter = active.nativeBinding?.getExternalValue ? active.nativeBinding.getFormatter?.() : undefined
        const formatter = bindingFormatter ? undefined : info.formatter
        formattedValue = formatter ? formatter.call(publicApi, externalValue) : externalValue
      }
      catch (cause) {
        failFormatting(cause)
        return
      }
      const apply = (value: unknown) => {
        if (sequence !== active.formatSequence)
          return
        clearBoundFormatValueState(active)
        applyBoundValue(propertyName, value)
        if (propertyName === 'value') {
          const nativeValueState = active.nativeBinding?.getValueState?.()
          if (nativeValueState && (nativeValueState !== 'None' || active.hasBoundMessageValueState)) {
            setApiProperty('valueState', nativeValueState, true)
            setApiProperty('valueStateText', active.nativeBinding?.getValueStateText?.() ?? '', true)
            active.hasBoundMessageValueState = nativeValueState !== 'None'
          }
          else {
            clearBoundMessageValueState(active)
          }
        }
      }
      if (isPromiseLike(formattedValue)) {
        void Promise.resolve(formattedValue).then(apply, failFormatting)
      }
      else {
        apply(formattedValue)
      }
    }
    try {
      const externalValue = active.nativeBinding?.getExternalValue?.() ?? rawValue
      if (isPromiseLike(externalValue))
        void Promise.resolve(externalValue).then(applyExternalValue, failFormatting)
      else
        applyExternalValue(externalValue)
    }
    catch (cause) {
      failFormatting(cause)
    }
  }
  const bindToModel = (model: unknown) => {
    clearBoundMessageValueState(active)
    active.stopValueWatch?.()
    if (active.nativeBinding?.detachChange)
      active.nativeBinding.detachChange(active.onChange)
    active.nativeBinding?.destroy?.()
    active.nativeBinding = undefined
    active.attachedModel?.detachPropertyChange?.(active.onChange)
    active.attachedModel = undefined
    if (!model) {
      active.resolvedPath = undefined
      return
    }
    if (info.path) {
      active.path = info.path
      active.resolvedPath = bindingPath(modelName, info.path)
      const modelWithBinding = model as {
        bindProperty?: (path: string, context?: unknown, parameters?: Record<string, unknown>) => Ui5BindingHandle
      }
      const objectContext = modelContext.getBindingContext(modelName) as BoundObjectContext | undefined
      const context = objectContext?.nativeBinding?.getBoundContext?.() ?? objectContext
      const bindingParameters: Record<string, unknown> = { ...info.parameters }
      if (info.mode !== undefined)
        bindingParameters.mode = info.mode
      if (info.type !== undefined)
        bindingParameters.type = info.type
      if (info.internalType !== undefined)
        bindingParameters.internalType = info.internalType
      if (info.formatter !== undefined)
        bindingParameters.formatter = info.formatter.bind(publicApi)
      active.nativeBinding = modelWithBinding.bindProperty?.(info.path, context, Object.keys(bindingParameters).length ? bindingParameters : undefined)
      active.nativeBinding?.attachChange?.(active.onChange)
    }
    if (propertyBindingMode(active) === 'OneTime') {
      active.onChange()
      return
    }
    const read = () => {
      if (!info.path)
        return info.value
      const currentPath = bindingPath(modelName, info.path)
      active.resolvedPath = currentPath
      return active.nativeBinding?.getValue
        ? active.nativeBinding.getValue()
        : readModelPath(modelContext.getModel(modelName), currentPath)
    }
    active.stopValueWatch = watch(read, active.onChange, { immediate: true, flush: 'sync' })
    const modelWithChanges = model as {
      attachPropertyChange?: (handler: () => void) => unknown
      detachPropertyChange?: (handler: () => void) => unknown
    }
    modelWithChanges.attachPropertyChange?.(active.onChange)
    active.attachedModel = modelWithChanges
  }
  if (!info.path) {
    const value = info.formatter ? info.formatter.call(publicApi, info.value) : info.value
    applyBoundValue(propertyName, value)
    propertyBindings.set(propertyName, active)
    return publicApi
  }
  if (propertyBindingMode(active) === 'OneTime') {
    const initialModel = modelContext.getModel(modelName)
    if (initialModel) {
      bindToModel(initialModel)
    }
    else {
      active.stopModelWatch = watch(() => modelContext.getModel(modelName), (model) => {
        if (!model)
          return
        active.stopModelWatch?.()
        bindToModel(model)
      }, { flush: 'sync' })
    }
  }
  else {
    active.stopModelWatch = watch(() => modelContext.getModel(modelName), bindToModel, { immediate: true, flush: 'sync' })
  }
  propertyBindings.set(propertyName, active)
  return publicApi
}
function unbindProperty(propertyName: string, suppressReset = false) {
  aggregationBindingTemplates.delete(propertyName)
  const active = propertyBindings.get(propertyName)
  if (active) {
    disposePropertyBinding(active)
    propertyBindings.delete(propertyName)
    if (!suppressReset) {
      const defaults: Record<string, unknown> = {
        value: '',
        width: null,
        enabled: true,
        valueState: 'None',
        name: null,
        placeholder: null,
        editable: true,
        valueStateText: null,
        formattedValueStateText: null,
        showValueStateMessage: true,
        textAlign: 'Initial',
        textDirection: 'Inherit',
        required: false,
        visible: true,
        busy: false,
        busyIndicatorDelay: 1000,
        busyIndicatorSize: 'Medium',
        blocked: false,
        fieldGroupIds: [],
        tooltip: null,
      }
      applyBoundValue(propertyName, defaults[propertyName])
    }
  }
  return publicApi
}
function writeBoundValue(propertyName: string, value: unknown) {
  const active = propertyBindings.get(propertyName)
  if (!active || propertyBindingMode(active) !== 'TwoWay' || !active.resolvedPath)
    return
  if (active.nativeBinding?.setExternalValue) {
    void Promise.resolve(active.nativeBinding.setExternalValue(value)).catch(() => undefined)
    return
  }
  if (active.nativeBinding?.setValue) {
    void Promise.resolve(active.nativeBinding.setValue(value)).catch(() => undefined)
    return
  }
  writeModelPath(modelContext.getModel(active.modelName), active.resolvedPath, value)
}
function bindObject(bindingInfo: Ui5BindingInput) {
  const info = normalizeBindingInfo(bindingInfo)
  if (!info.path)
    throw new TypeError('An object binding requires a path.')
  const modelName = info.model ?? ''
  const path = bindingPath(modelName, info.path)
  const model = modelContext.getModel(modelName) as {
    bindContext?: (path: string, context?: unknown, parameters?: Record<string, unknown>) => Ui5BindingHandle
    bindObject?: (path: string, context?: unknown, parameters?: Record<string, unknown>) => Ui5BindingHandle
  } | undefined
  const parentContext = modelContext.getBindingContext(modelName) as BoundObjectContext | undefined
  const nativeParentContext = parentContext?.nativeBinding?.getBoundContext?.() ?? parentContext
  const nativeBinding = model?.bindContext?.(info.path, nativeParentContext, info.parameters)
    ?? model?.bindObject?.(info.path, nativeParentContext, info.parameters)
  const previousObjectBinding = objectBindings.get(modelName)
  if (previousObjectBinding?.onChange)
    previousObjectBinding.nativeBinding?.detachChange?.(previousObjectBinding.onChange)
  previousObjectBinding?.nativeBinding?.destroy?.()
  const onChange = () => {
    for (const active of propertyBindings.values()) {
      if (active.modelName === modelName)
        active.onChange()
    }
  }
  const objectContext: BoundObjectContext = {
    path,
    modelName,
    nativeBinding,
    onChange,
    getPath: () => {
      const context = nativeBinding?.getBoundContext?.() as { getPath?: () => string } | undefined
      return context?.getPath?.() ?? path
    },
    getObject: (relativePath = '') => {
      const context = nativeBinding?.getBoundContext?.() as Ui5BindingHandle | undefined
      if (context?.getObject)
        return context.getObject(relativePath)
      if (nativeBinding?.getObject)
        return nativeBinding.getObject(relativePath)
      return readModelPath(modelContext.getModel(modelName), relativePath ? `${path.replace(/\/$/, '')}/${relativePath.replace(/^\//, '')}` : path)
    },
    getProperty: (relativePath: string) => {
      const context = nativeBinding?.getBoundContext?.() as Ui5BindingHandle | undefined
      if (context?.getObject)
        return context.getObject(relativePath)
      return readModelPath(modelContext.getModel(modelName), `${path.replace(/\/$/, '')}/${relativePath.replace(/^\//, '')}`)
    },
    getValue: () => nativeBinding?.getValue?.() ?? objectContext.getObject(),
    getBoundContext: () => nativeBinding?.getBoundContext?.() ?? objectContext,
    attachChange: (handler: () => void) => nativeBinding?.attachChange?.(handler),
    detachChange: (handler: () => void) => nativeBinding?.detachChange?.(handler),
    destroy: () => nativeBinding?.destroy?.(),
  }
  nativeBinding?.attachChange?.(onChange)
  objectBindings.set(modelName, objectContext)
  modelContext.setBindingContext(objectContext, modelName)
  for (const active of propertyBindings.values()) {
    if (active.modelName === modelName)
      active.onChange()
  }
  return publicApi
}
function unbindObject(modelName?: string) {
  const key = modelName ?? ''
  const binding = objectBindings.get(key)
  if (binding?.onChange)
    binding.nativeBinding?.detachChange?.(binding.onChange)
  binding?.nativeBinding?.destroy?.()
  objectBindings.delete(key)
  modelContext.setBindingContext(undefined, key)
  for (const active of propertyBindings.values()) {
    if (active.modelName === key)
      active.onChange()
  }
  return publicApi
}
function bindContext(bindingInfo: Ui5BindingInput) {
  return bindObject(bindingInfo)
}
function unbindContext(modelName?: string) {
  return unbindObject(modelName)
}
function getObjectBinding(modelName?: string) {
  return objectBindings.get(modelName ?? '')
}
function getBinding(name: string): Ui5BindingHandle | undefined {
  const active = propertyBindings.get(name)
  if (!active)
    return undefined
  if (active.nativeBinding)
    return active.nativeBinding
  return {
    getValue: () => name === 'tooltip' ? publicApi.getTooltip_Text() : name === 'formattedValueStateText' ? publicApi.getFormattedValueStateText() : getProperty(name),
    setValue: (value) => {
      if (name === 'tooltip')
        return publicApi.setTooltip(value == null ? null : String(value))
      if (name === 'formattedValueStateText')
        return publicApi.setFormattedValueStateText(value == null ? null : String(value))
      return setProperty(name, value)
    },
    getPath: () => active.path ?? '',
  }
}
function getBindingInfo(name: string) {
  const info = propertyBindings.get(name)?.info
  if (!info || !aggregationBindingTemplates.has(name))
    return info
  return { ...info, template: aggregationBindingTemplates.get(name) }
}
function isBound(name?: string) {
  return name !== undefined && propertyBindings.has(name)
}
function getElementBinding(modelName?: string) {
  return getObjectBinding(modelName)
}
function bindElement(bindingInfo: Ui5BindingInput) {
  return bindObject(bindingInfo)
}
function unbindElement(modelName?: string) {
  return unbindObject(modelName)
}
function getBindingContext(modelName?: string) {
  return modelContext.getBindingContext(modelName)
}
function getBindingContextPath(modelName?: string) {
  return modelContext.getBindingContext(modelName)?.getPath()
}
function setBindingContext(context: Ui5ModelBindingContext | null | undefined, modelName?: string) {
  const key = modelName ?? ''
  const currentBinding = objectBindings.get(key)
  if (currentBinding && currentBinding !== context) {
    if (currentBinding.onChange)
      currentBinding.nativeBinding?.detachChange?.(currentBinding.onChange)
    currentBinding.nativeBinding?.destroy?.()
    objectBindings.delete(key)
  }
  modelContext.setBindingContext(context, modelName)
  return publicApi
}
function bindAggregation(aggregationName: string, bindingInfo: Ui5BindingInput, template?: unknown) {
  if (aggregationName !== 'tooltip' && aggregationName !== 'formattedValueStateText')
    throw new Error(`Aggregation "${aggregationName}" is represented with Vue slots or props on sap.m.InputBase.`)
  bindProperty(aggregationName, bindingInfo)
  if (template != null)
    aggregationBindingTemplates.set(aggregationName, template)
  return publicApi
}
function unbindAggregation(aggregationName: string, suppressReset = false) {
  if (aggregationName === 'tooltip' || aggregationName === 'formattedValueStateText')
    return unbindProperty(aggregationName, suppressReset)
  return publicApi
}
let generatedInputIconId = 0
function addInputBaseIcon(position: string, settings: Ui5InputBaseIconSettings, index?: number): InputBaseIconViewModel | null {
  if (position !== 'begin' && position !== 'end')
    return null

  const aggregationName = `_${position}Icon`
  const iconState = reactive({
    id: settings.id || `${controlId.value}-${position}-icon-${++generatedInputIconId}`,
    src: String(settings.src ?? ''),
    visible: settings.visible ?? true,
    enabled: settings.enabled ?? true,
    tooltip: settings.tooltip ?? null,
    useIconTooltip: settings.useIconTooltip ?? true,
    decorative: settings.decorative ?? true,
    alt: settings.alt ?? null,
    ariaLabelledBy: [...new Set(settings.ariaLabelledBy ?? [])],
    noTabStop: settings.noTabStop ?? false,
    domTabIndex: null as number | null,
    color: settings.color ?? null,
    hoverColor: settings.hoverColor ?? null,
    activeColor: settings.activeColor ?? null,
    backgroundColor: settings.backgroundColor ?? null,
    hoverBackgroundColor: settings.hoverBackgroundColor ?? null,
    activeBackgroundColor: settings.activeBackgroundColor ?? null,
    size: settings.size ?? null,
    width: settings.width ?? null,
    height: settings.height ?? null,
    styleClasses: [] as string[],
  })
  const pressHandlers = reactive<Array<{ handler: Ui5InputBaseIconPressHandler, listener: unknown }>>([])
  const delegates: Array<{ delegate: Ui5EventDelegate, listener: unknown }> = []
  let domRef: HTMLElement | null = null
  let icon!: InputBaseIconViewModel

  const createPressEvent = (browserEvent: MouseEvent | KeyboardEvent): Ui5InputBaseIconPressEvent => {
    let prevented = browserEvent.defaultPrevented
    const parameters = Object.freeze({})
    return Object.freeze({
      type: 'press' as const,
      target: icon,
      parameters,
      getSource: () => icon,
      getParameter: () => undefined,
      getParameters: () => parameters,
      getBrowserEvent: () => browserEvent,
      preventDefault: () => {
        prevented = true
        browserEvent.preventDefault()
      },
      isDefaultPrevented: () => prevented || browserEvent.defaultPrevented,
    })
  }
  icon = {
    getId: () => iconState.id,
    getSrc: () => iconState.src,
    setSrc: (value) => {
      iconState.src = String(value ?? '')
      return icon
    },
    getVisible: () => iconState.visible,
    setVisible: (value) => {
      iconState.visible = Boolean(value)
      return icon
    },
    getEnabled: () => iconState.enabled,
    setEnabled: (value) => {
      iconState.enabled = Boolean(value)
      return icon
    },
    getTooltip: () => iconState.tooltip,
    getTooltip_AsString: () => iconState.tooltip ?? '',
    setTooltip: (value) => {
      iconState.tooltip = value
      return icon
    },
    getDecorative: () => iconState.decorative,
    setDecorative: (value) => {
      iconState.decorative = Boolean(value)
      return icon
    },
    getAlt: () => iconState.alt,
    setAlt: (value) => {
      iconState.alt = value
      return icon
    },
    getAriaLabelledBy: () => [...iconState.ariaLabelledBy],
    addAriaLabelledBy: (id) => {
      if (id && !iconState.ariaLabelledBy.includes(id))
        iconState.ariaLabelledBy.push(id)
      return icon
    },
    getDomTabIndex: () => iconState.domTabIndex,
    setDomTabIndex: (value) => {
      iconState.domTabIndex = value
      return icon
    },
    getNoTabStop: () => iconState.noTabStop,
    setNoTabStop: (value) => {
      iconState.noTabStop = Boolean(value)
      return icon
    },
    getUseIconTooltip: () => iconState.useIconTooltip,
    setUseIconTooltip: (value) => {
      iconState.useIconTooltip = Boolean(value)
      return icon
    },
    getSize: () => iconState.size,
    setSize: (value) => {
      iconState.size = value
      return icon
    },
    getColor: () => iconState.color,
    setColor: (value) => {
      iconState.color = value
      return icon
    },
    getHoverColor: () => iconState.hoverColor,
    setHoverColor: (value) => {
      iconState.hoverColor = value
      return icon
    },
    getActiveColor: () => iconState.activeColor,
    setActiveColor: (value) => {
      iconState.activeColor = value
      return icon
    },
    getWidth: () => iconState.width,
    setWidth: (value) => {
      iconState.width = value
      return icon
    },
    getHeight: () => iconState.height,
    setHeight: (value) => {
      iconState.height = value
      return icon
    },
    getBackgroundColor: () => iconState.backgroundColor,
    setBackgroundColor: (value) => {
      iconState.backgroundColor = value
      return icon
    },
    getHoverBackgroundColor: () => iconState.hoverBackgroundColor,
    setHoverBackgroundColor: (value) => {
      iconState.hoverBackgroundColor = value
      return icon
    },
    getActiveBackgroundColor: () => iconState.activeBackgroundColor,
    setActiveBackgroundColor: (value) => {
      iconState.activeBackgroundColor = value
      return icon
    },
    getTitle: () => iconState.tooltip || (iconState.useIconTooltip ? icon.getAccessibleName() : undefined),
    getAccessibleName: () => iconState.alt || iconState.tooltip || iconState.src.split('/').at(-1)?.replaceAll('-', ' ') || undefined,
    getDomRef: () => domRef,
    getParent: () => publicApi,
    addStyleClass: (styleClass) => {
      for (const token of styleClass.trim().split(/\s+/).filter(Boolean)) {
        if (!iconState.styleClasses.includes(token))
          iconState.styleClasses.push(token)
      }
      return icon
    },
    removeStyleClass: (styleClass) => {
      const removals = new Set(styleClass.trim().split(/\s+/).filter(Boolean))
      iconState.styleClasses = iconState.styleClasses.filter(token => !removals.has(token))
      return icon
    },
    hasStyleClass: styleClass => iconState.styleClasses.includes(styleClass),
    getStyleClasses: () => [...iconState.styleClasses],
    getIconInfo: () => {
      const src = iconState.src
      if (!src.startsWith('sap-icon://'))
        return undefined
      return sapIconRegistry[src.slice('sap-icon://'.length).split('/').at(-1) ?? '']
    },
    getExternalSrc: () => iconState.src && !iconState.src.startsWith('sap-icon://') ? iconState.src : undefined,
    getStyles: () => {
      const styles: Record<string, string> = { fontFamily: '\'SAP-icons\'' }
      const iconColors: Record<string, string> = {
        Default: 'var(--sapContent_IconColor)',
        Contrast: 'var(--sapContent_ContrastIconColor)',
        Neutral: 'var(--sapNeutralElementColor)',
        Critical: 'var(--sapCriticalElementColor)',
        Positive: 'var(--sapPositiveElementColor)',
        Negative: 'var(--sapNegativeElementColor)',
        NonInteractive: 'var(--sapContent_NonInteractiveIconColor)',
        Tile: 'var(--sapTile_IconColor)',
        Marker: 'var(--sapContent_MarkerIconColor)',
      }
      const iconBackgrounds: Record<string, string> = {
        Default: 'var(--sapContent_IconColor)',
        Contrast: 'var(--sapContent_ContrastIconColor)',
        Neutral: 'var(--sapNeutralElementColor)',
        Critical: 'var(--sapCriticalElementColor)',
        Positive: 'var(--sapPositiveElementColor)',
        Negative: 'var(--sapNegativeElementColor)',
        NonInteractive: 'var(--sapContent_NonInteractiveIconColor)',
        Tile: 'var(--sapTile_IconColor)',
        Marker: 'var(--sapContent_MarkerIconColor)',
      }
      if (iconState.color)
        styles.color = iconColors[iconState.color] ?? iconState.color
      else if (iconState.backgroundColor && iconBackgrounds[iconState.backgroundColor])
        styles.color = 'var(--sapGroup_ContentBackground)'
      if (iconState.backgroundColor)
        styles.backgroundColor = iconBackgrounds[iconState.backgroundColor] ?? iconState.backgroundColor
      if (iconState.hoverColor)
        styles['--ui5-input-icon-hover-color'] = iconColors[iconState.hoverColor] ?? iconState.hoverColor
      if (iconState.activeColor)
        styles['--ui5-input-icon-active-color'] = iconColors[iconState.activeColor] ?? iconState.activeColor
      if (iconState.hoverBackgroundColor)
        styles['--ui5-input-icon-hover-background'] = iconBackgrounds[iconState.hoverBackgroundColor] ?? iconState.hoverBackgroundColor
      if (iconState.activeBackgroundColor)
        styles['--ui5-input-icon-active-background'] = iconBackgrounds[iconState.activeBackgroundColor] ?? iconState.activeBackgroundColor
      if (iconState.size)
        styles.fontSize = iconState.size
      if (iconState.width)
        styles.width = iconState.width
      if (iconState.height)
        styles.height = iconState.height
      return styles
    },
    getSemanticClasses: () => [
      icon.getIconInfo() && !icon.getIconInfo()!.suppressMirroring ? 'sapUiIconMirrorInRTL' : '',
      icon.hasListeners('press') ? 'sapUiIconPointer' : '',
    ].filter(Boolean),
    isFocusable: () => iconState.visible && iconState.enabled && !iconState.noTabStop && icon.hasListeners('press'),
    hasListeners: (eventName = 'press') => eventName === 'press' && pressHandlers.length > 0,
    attachPress: (handler, listener) => {
      pressHandlers.push({ handler, listener: listener === icon ? undefined : listener })
      return icon
    },
    detachPress: (handler, listener) => {
      const context = listener === icon ? undefined : listener
      const index = pressHandlers.findIndex(item => item.handler === handler && item.listener === context)
      if (index >= 0)
        pressHandlers.splice(index, 1)
      return icon
    },
    firePress: (event) => {
      if (!iconState.enabled || !iconState.visible || !icon.hasListeners('press'))
        return icon
      const browserEvent = event ?? (typeof MouseEvent === 'undefined' ? new Event('click') as MouseEvent : new MouseEvent('click'))
      const pressEvent = createPressEvent(browserEvent)
      for (const item of [...pressHandlers]) item.handler.call(item.listener || icon, pressEvent)
      return icon
    },
    addEventDelegate: (delegate, listener) => {
      if (!delegates.some(item => item.delegate === delegate && item.listener === listener))
        delegates.push({ delegate, listener: listener || delegate })
      return icon
    },
    removeEventDelegate: (delegate) => {
      for (let i = delegates.length - 1; i >= 0; i--) {
        if (delegates[i]?.delegate === delegate)
          delegates.splice(i, 1)
      }
      return icon
    },
    setDomRef: (element) => { domRef = element },
    notifyDelegate: (method, event) => {
      for (const item of [...delegates]) {
        const callback = item.delegate[method]
        if (typeof callback === 'function')
          (callback as (event?: Event) => unknown).call(item.listener || item.delegate, event)
      }
    },
    destroy: () => {
      const index = (publicApi.getAggregation(aggregationName, []) as unknown[]).indexOf(icon)
      if (index >= 0)
        publicApi.removeAggregation(aggregationName, index)
      pressHandlers.splice(0)
      delegates.splice(0)
      domRef = null
      return icon
    },
  }

  if (settings.press)
    pressHandlers.push({ handler: settings.press, listener: undefined })
  if (index === undefined)
    publicApi.addAggregation(aggregationName, icon)
  else publicApi.insertAggregation(aggregationName, icon, index)
  icon.addStyleClass('sapMInputBaseIcon')
  return icon
}
function addBeginIcon(settings: Ui5InputBaseIconSettings): Ui5InputBaseIconHandle | null {
  return addInputBaseIcon('begin', settings)
}
function addEndIcon(settings: Ui5InputBaseIconSettings, position?: number): Ui5InputBaseIconHandle | null {
  return addInputBaseIcon('end', settings, position)
}
function activateInputBaseIcon(icon: Ui5InputBaseIconHandle, event: MouseEvent | KeyboardEvent) {
  if (!icon.getVisible() || !icon.getEnabled() || !icon.hasListeners('press'))
    return
  if (typeof KeyboardEvent !== 'undefined' && event instanceof KeyboardEvent) {
    if (!icon.isFocusable() || (event.key !== 'Enter' && event.key !== ' '))
      return
  }
  event.preventDefault()
  icon.firePress(event)
}
function setInputBaseIconDomRef(icon: InputBaseIconViewModel, element: unknown) {
  icon.setDomRef(element instanceof HTMLElement ? element : null)
}
function notifyInputBaseIconDelegates(method: string) {
  for (const icon of [...beginIcons.value, ...endIcons.value]) icon.notifyDelegate(method)
}
function calculateIconsSpace() {
  return [...endIcons.value, ...beginIcons.value].reduce((total, icon) => {
    const element = icon.getDomRef()
    if (!element || typeof window === 'undefined')
      return total
    const marginRight = Number.parseFloat(window.getComputedStyle(element).marginRight) || 0
    return total + element.offsetWidth + marginRight
  }, 0)
}
function getAggregation(aggregationName: string, defaultForCreation?: unknown): unknown {
  const metadata = ui5InputBaseMetadata.getManagedAggregation(aggregationName)
  if (!metadata)
    throw new Error(`Unknown aggregation "${aggregationName}" on sap.m.InputBase.`)
  let value: unknown
  if (aggregationValues.has(aggregationName)) {
    value = aggregationValues.get(aggregationName)
  }
  else if (aggregationName === 'layoutData') {
    value = layoutData.value
  }
  else if (aggregationName === 'tooltip') {
    value = state.value.tooltip
  }
  else if (aggregationName === 'formattedValueStateText') {
    value = state.value.formattedValueStateText
  }
  else {
    value = null
  }
  if (value == null && defaultForCreation !== undefined) {
    value = defaultForCreation || null
    storeAggregation(aggregationName, value)
  }
  return Array.isArray(value) ? [...value] : value ?? null
}
function setAggregation(aggregationName: string, value: unknown, _suppressInvalidate = false): Ui5InputBasePublicApi {
  const metadata = ui5InputBaseMetadata.getManagedAggregation(aggregationName)
  if (!metadata)
    throw new Error(`Unknown aggregation "${aggregationName}" on sap.m.InputBase.`)
  if (metadata.multiple)
    throw new Error(`Aggregation '${aggregationName}' of ${toString()} used with wrong cardinality (declared as 0..n).`)
  return storeAggregation(aggregationName, value)
}
function storeAggregation(aggregationName: string, value: unknown): Ui5InputBasePublicApi {
  if (aggregationName === 'layoutData') {
    layoutData.value = value ?? undefined
    return publicApi
  }
  if (aggregationName === 'tooltip' && (typeof value === 'string' || value == null)) {
    aggregationValues.delete(aggregationName)
    return setApiProperty('tooltip', value as string | null)
  }
  if (aggregationName === 'formattedValueStateText' && (typeof value === 'string' || value == null)) {
    aggregationValues.delete(aggregationName)
    return setApiProperty('formattedValueStateText', value as string | null)
  }
  aggregationValues.set(aggregationName, value)
  return publicApi
}
function addAggregation(aggregationName: string, value: unknown, _suppressInvalidate = false): Ui5InputBasePublicApi {
  const metadata = ui5InputBaseMetadata.getManagedAggregation(aggregationName)
  if (!metadata)
    throw new Error(`Unknown aggregation "${aggregationName}" on sap.m.InputBase.`)
  if (!metadata.multiple)
    throw new Error(`Aggregation "${aggregationName}" has cardinality 0..1.`)
  if (value == null)
    return publicApi
  const values = getAggregation(aggregationName, []) as unknown[]
  const existingIndex = values.indexOf(value)
  if (existingIndex >= 0)
    values.splice(existingIndex, 1)
  values.push(value)
  return storeAggregation(aggregationName, values)
}
function insertAggregation(aggregationName: string, value: unknown, index: number, _suppressInvalidate = false): Ui5InputBasePublicApi {
  const metadata = ui5InputBaseMetadata.getManagedAggregation(aggregationName)
  if (!metadata)
    throw new Error(`Unknown aggregation "${aggregationName}" on sap.m.InputBase.`)
  if (!metadata.multiple)
    throw new Error(`Aggregation "${aggregationName}" has cardinality 0..1.`)
  if (value == null)
    return publicApi
  const values = getAggregation(aggregationName, []) as unknown[]
  values.splice(Math.max(0, Math.min(index, values.length)), 0, value)
  return storeAggregation(aggregationName, values)
}
function removeAggregation(aggregationName: string, valueOrIndex: unknown, _suppressInvalidate = false): unknown {
  const metadata = ui5InputBaseMetadata.getManagedAggregation(aggregationName)
  if (!metadata)
    throw new Error(`Unknown aggregation "${aggregationName}" on sap.m.InputBase.`)
  if (!metadata.multiple) {
    if (getAggregation(aggregationName) === valueOrIndex) {
      setAggregation(aggregationName, null)
      return valueOrIndex
    }
    return null
  }
  const values = getAggregation(aggregationName, []) as unknown[]
  const index = typeof valueOrIndex === 'number'
    ? valueOrIndex
    : typeof valueOrIndex === 'string'
      ? values.findIndex(value => (value as { getId?: () => string } | null)?.getId?.() === valueOrIndex)
      : values.indexOf(valueOrIndex)
  if (index < 0 || index >= values.length)
    return null
  const [removed] = values.splice(index, 1)
  storeAggregation(aggregationName, values)
  return removed ?? null
}
function removeAllAggregation(aggregationName: string, _suppressInvalidate = false): unknown[] {
  const metadata = ui5InputBaseMetadata.getManagedAggregation(aggregationName)
  if (!metadata)
    throw new Error(`Unknown aggregation "${aggregationName}" on sap.m.InputBase.`)
  if (!metadata.multiple)
    throw new Error(`Aggregation "${aggregationName}" has cardinality 0..1.`)
  const values = getAggregation(aggregationName, []) as unknown[]
  storeAggregation(aggregationName, [])
  return values
}
function destroyAggregation(aggregationName: string, _suppressInvalidate = false): Ui5InputBasePublicApi {
  const metadata = ui5InputBaseMetadata.getManagedAggregation(aggregationName)
  if (!metadata)
    throw new Error(`Unknown aggregation "${aggregationName}" on sap.m.InputBase.`)
  const value = getAggregation(aggregationName)
  for (const child of Array.isArray(value) ? value : [value]) {
    const destroy = (child as { destroy?: unknown } | null)?.destroy
    if (typeof destroy === 'function')
      destroy.call(child)
  }
  if (aggregationName === 'layoutData')
    return setLayoutData(undefined)
  if (aggregationName === 'tooltip' || aggregationName === 'formattedValueStateText') {
    aggregationValues.delete(aggregationName)
    return setApiProperty(aggregationName, null)
  }
  aggregationValues.delete(aggregationName)
  return publicApi
}
function indexOfAggregation(aggregationName: string, value: unknown): number {
  const metadata = ui5InputBaseMetadata.getManagedAggregation(aggregationName)
  if (!metadata)
    throw new Error(`Unknown aggregation "${aggregationName}" on sap.m.InputBase.`)
  if (!metadata.multiple)
    return getAggregation(aggregationName) === value ? 0 : -2
  return (getAggregation(aggregationName, []) as unknown[]).indexOf(value)
}
function updateAggregation(aggregationName: string, _reason?: string, _eventInfo?: unknown) {
  if (!ui5InputBaseMetadata.hasAggregation(aggregationName))
    throw new Error(`Unknown aggregation "${aggregationName}" on sap.m.InputBase.`)
  return publicApi
}
function refreshAggregation(aggregationName: string) {
  return updateAggregation(aggregationName)
}
function readAssociationValue(associationName: string): string | string[] | null {
  if (associationValues.has(associationName))
    return associationValues.get(associationName) ?? null
  if (associationName === 'ariaLabelledBy') {
    const ids = getAriaLabelledBy()
    return ids.length ? ids : null
  }
  if (associationName === 'ariaDescribedBy') {
    const ids = getAriaDescribedBy()
    return ids.length ? ids : null
  }
  return null
}
function getAssociation(associationName: string, defaultForCreation?: null | string[]): string | string[] | null {
  const metadata = ui5InputBaseMetadata.getAssociation(associationName)
  if (!metadata)
    throw new Error(`Unknown association "${associationName}" on sap.m.InputBase.`)
  let value = readAssociationValue(associationName)
  if (value == null && defaultForCreation !== undefined) {
    value = defaultForCreation
    setAssociation(associationName, defaultForCreation)
  }
  return Array.isArray(value) ? [...value] : value
}
function normalizeAssociationItem(value: string | { getId(): string }) {
  return typeof value === 'string' ? value : value.getId()
}
function setAssociation(
  associationName: string,
  value: string | { getId(): string } | Array<string | { getId(): string }> | null,
  _suppressInvalidate = false,
): Ui5InputBasePublicApi {
  const metadata = ui5InputBaseMetadata.getAssociation(associationName)
  if (!metadata)
    throw new Error(`Unknown association "${associationName}" on sap.m.InputBase.`)
  if (metadata.multiple) {
    if (value != null && !Array.isArray(value))
      throw new TypeError(`Association "${associationName}" accepts an array of IDs.`)
  }
  else if (Array.isArray(value)) {
    throw new TypeError(`Association "${associationName}" has cardinality 0..1.`)
  }
  const normalized = Array.isArray(value) ? value.map(normalizeAssociationItem) : value == null ? null : normalizeAssociationItem(value)
  associationValues.set(associationName, normalized)
  if (associationName === 'ariaLabelledBy')
    return setApiProperty('ariaLabelledBy', (normalized as string[] | null) ?? [])
  if (associationName === 'ariaDescribedBy')
    return setApiProperty('ariaDescribedBy', (normalized as string[] | null) ?? [])
  associationValues.set(associationName, normalized)
  return publicApi
}
function addAssociation(associationName: string, value: string | { getId(): string }, _suppressInvalidate = false) {
  const metadata = ui5InputBaseMetadata.getAssociation(associationName)
  if (!metadata)
    throw new Error(`Unknown association "${associationName}" on sap.m.InputBase.`)
  if (!metadata.multiple)
    throw new Error(`Association "${associationName}" has cardinality 0..1.`)
  const values = getAssociation(associationName, []) as string[]
  values.push(normalizeAssociationItem(value))
  return setAssociation(associationName, values)
}
function removeAssociation(associationName: string, value: string | number | { getId(): string }, _suppressInvalidate = false): string | null {
  const metadata = ui5InputBaseMetadata.getAssociation(associationName)
  if (!metadata)
    throw new Error(`Unknown association "${associationName}" on sap.m.InputBase.`)
  if (!metadata.multiple)
    throw new Error(`Association "${associationName}" has cardinality 0..1.`)
  const current = readAssociationValue(associationName)
  const values = Array.isArray(current) ? [...current] : []
  if (values.length === 0)
    return null
  const associationId = typeof value === 'number' ? value : normalizeAssociationItem(value)
  const index = typeof associationId === 'number' ? associationId : values.indexOf(associationId)
  if (index < 0 || index >= values.length)
    return null
  const [removed] = values.splice(index, 1)
  setAssociation(associationName, values)
  return removed ?? null
}
function removeAllAssociation(associationName: string, _suppressInvalidate = false): string[] {
  const metadata = ui5InputBaseMetadata.getAssociation(associationName)
  if (!metadata)
    throw new Error(`Unknown association "${associationName}" on sap.m.InputBase.`)
  if (!metadata.multiple)
    throw new Error(`Association "${associationName}" has cardinality 0..1.`)
  const current = readAssociationValue(associationName)
  const values = Array.isArray(current) ? [...current] : []
  associationValues.delete(associationName)
  if (associationName === 'ariaLabelledBy')
    setApiProperty('ariaLabelledBy', [])
  else if (associationName === 'ariaDescribedBy')
    setApiProperty('ariaDescribedBy', [])
  return values
}
function parseUi5EventArguments(args: unknown[], once: boolean) {
  const [dataOrHandler, handlerOrListener, listener] = args
  const hasData = typeof dataOrHandler !== 'function'
  const handler = (hasData ? handlerOrListener : dataOrHandler) as Ui5ManagedObjectEventHandler | undefined
  const data = hasData ? dataOrHandler : undefined
  const eventListener = hasData ? listener : handlerOrListener
  console.assert(Boolean(typeof handler === 'function'), `EventProvider.${once ? 'attachEventOnce' : 'attachEvent'}: fnFunction must be a function`)
  if (!once)
    console.assert(Boolean(!eventListener || typeof eventListener === 'object'), 'EventProvider.attachEvent: oListener must be empty or an object')
  return { handler: handler as Ui5ManagedObjectEventHandler, data, listener: eventListener, once }
}
function registerUi5EventHandler(eventId: string, args: unknown[], once: boolean) {
  if (!once)
    console.assert(Boolean(typeof eventId === 'string' && eventId), 'EventProvider.attachEvent: sEventId must be a non-empty string')
  const registration = parseUi5EventArguments(args, once)
  if (once)
    console.assert(Boolean(typeof eventId === 'string' && eventId), 'EventProvider.attachEvent: sEventId must be a non-empty string')
  let storedRegistration: RegisteredUi5EventHandler
  let eventHandler = registration.handler
  if (once) {
    const onceHandler = function (this: unknown, event: Ui5ManagedObjectEvent, data?: unknown) {
      removeUi5EventRegistration(eventId, storedRegistration)
      registration.handler.apply(registration.listener || this, [event, data])
    } as Ui5ManagedObjectEventHandler & { oOriginal?: { fFunction: Ui5ManagedObjectEventHandler, oListener: unknown, oData: unknown } }
    onceHandler.oOriginal = { fFunction: registration.handler, oListener: registration.listener, oData: registration.data }
    eventHandler = onceHandler
  }
  storedRegistration = {
    handler: eventHandler,
    data: registration.data,
    listener: once ? undefined : registration.listener === publicApi ? undefined : registration.listener,
    once,
    ...(once ? { originalHandler: registration.handler, originalListener: registration.listener } : {}),
  }
  const registrations = ui5EventHandlers.get(eventId) ?? []
  registrations.push(storedRegistration)
  ui5EventHandlers.set(eventId, registrations)
  notifyEventHandlerChange(eventId, 'listenerAttached', storedRegistration)
  return publicApi
}
function notifyEventHandlerChange(eventId: string, type: 'listenerAttached' | 'listenerDetached', registration: RegisteredUi5EventHandler) {
  if (!ui5EventHandlers.has(eventHandlerChangeId))
    return
  fireEvent(eventHandlerChangeId, {
    EventId: eventId,
    type,
    listener: registration.listener,
    func: registration.handler,
    data: registration.data,
  })
}
function removeUi5EventRegistration(eventId: string, registration: RegisteredUi5EventHandler) {
  const registrations = ui5EventHandlers.get(eventId)
  if (!registrations)
    return
  const index = registrations.indexOf(registration)
  if (index < 0)
    return
  registrations.splice(index, 1)
  if (registrations.length === 0)
    ui5EventHandlers.delete(eventId)
  notifyEventHandlerChange(eventId, 'listenerDetached', registration)
}
function attachEvent(eventId: string, handler: Ui5ManagedObjectEventHandler, listener?: unknown): Ui5InputBasePublicApi
function attachEvent(eventId: string, data: unknown, handler: Ui5ManagedObjectEventHandler, listener?: unknown): Ui5InputBasePublicApi
function attachEvent(eventId: string, ...args: unknown[]) {
  return registerUi5EventHandler(eventId, args, false)
}
function attachEventOnce(eventId: string, handler: Ui5ManagedObjectEventHandler, listener?: unknown): Ui5InputBasePublicApi
function attachEventOnce(eventId: string, data: unknown, handler: Ui5ManagedObjectEventHandler, listener?: unknown): Ui5InputBasePublicApi
function attachEventOnce(eventId: string, ...args: unknown[]) {
  return registerUi5EventHandler(eventId, args, true)
}
function detachEvent(eventId: string, handler: Ui5ManagedObjectEventHandler, listener?: unknown) {
  console.assert(Boolean(typeof eventId === 'string' && eventId), 'EventProvider.detachEvent: sEventId must be a non-empty string')
  console.assert(Boolean(typeof handler === 'function'), 'EventProvider.detachEvent: fnFunction must be a function')
  console.assert(Boolean(!listener || typeof listener === 'object'), 'EventProvider.detachEvent: oListener must be empty or an object')
  const registrations = ui5EventHandlers.get(eventId)
  if (!registrations)
    return publicApi
  const context = listener === publicApi ? undefined : listener
  // SAP removes a single registration. Direct attachEvent handlers take
  // precedence; attachEventOnce registrations are then matched by their
  // original handler, like EventProvider's wrapper/original fallback.
  const registration = registrations.find(candidate => !candidate.once && candidate.handler === handler && candidate.listener === context)
    ?? registrations.find(candidate => candidate.once && candidate.originalHandler === handler && candidate.originalListener === context)
  if (registration)
    removeUi5EventRegistration(eventId, registration)
  return publicApi
}
function eventingParent() {
  const visited = new Set<unknown>()
  let parent = getParent() as (Ui5InputBasePublicApi & { fireEvent?: (...args: unknown[]) => unknown }) | null
  const ownId = getId()
  while (parent && !visited.has(parent)) {
    visited.add(parent)
    // Ui5Input is a Vue wrapper around this same ManagedObject. Skip that
    // implementation layer and continue to the wrapper's actual Vue parent.
    if (parent.getId?.() === ownId) {
      parent = parent.getParent?.() as typeof parent
      continue
    }
    return typeof parent.fireEvent === 'function' ? parent : null
  }
  return null
}

function fireEvent(
  eventId: string,
  parameters: Record<string, unknown> | boolean = {},
  allowPreventDefault = false,
  enableEventBubbling = false,
  sourceOverride?: Ui5InputBasePublicApi,
  dispatchState?: Ui5EventDispatchState,
): Ui5InputBasePublicApi | boolean {
  // EventProvider.fireEvent also accepts (eventId, allowPreventDefault, enableEventBubbling).
  const allowPreventDefaultValue = typeof parameters === 'boolean' ? parameters : allowPreventDefault
  const enableEventBubblingValue = typeof parameters === 'boolean' ? allowPreventDefault : enableEventBubbling
  const state = dispatchState ?? {
    source: sourceOverride ?? publicApi,
    visitedProviderIds: new Set<string>(),
    defaultPrevented: false,
  }
  const providerId = getId()
  if (state.visitedProviderIds.has(providerId))
    return allowPreventDefaultValue ? !state.defaultPrevented : state.source
  state.visitedProviderIds.add(providerId)

  let providerDefaultPrevented = false
  let bubblingCancelled = false
  const eventParameters = Object.freeze(typeof parameters === 'boolean' ? {} : { ...parameters })
  const registrations = [...(ui5EventHandlers.get(eventId) ?? [])]
  if (registrations.length > 0)
    state.defaultPrevented = false
  const event: Ui5ManagedObjectEvent = {
    type: eventId,
    target: state.source,
    parameters: eventParameters,
    getId: () => eventId,
    getSource: () => state.source,
    getParameter: name => eventParameters[name],
    getParameters: () => eventParameters,
    cancelBubble: () => { bubblingCancelled = true },
    preventDefault: () => {
      if (allowPreventDefaultValue)
        providerDefaultPrevented = true
    },
    isDefaultPrevented: () => providerDefaultPrevented,
  }
  for (const registration of registrations) {
    const result = registration.handler.call(registration.listener || publicApi, event, registration.data)
    if (result && (typeof result === 'object' || typeof result === 'function')) {
      const then = (result as { then?: unknown }).then
      const catchRejected = (result as { catch?: (onRejected: (reason: unknown) => void) => unknown }).catch
      if (typeof then === 'function' && typeof catchRejected === 'function') {
        catchRejected.call(result, (error: unknown) => {
          console.error(`EventProvider.fireEvent: Event Listener for event '${eventId}' failed during execution.`, error)
        })
      }
    }
  }
  if (registrations.length > 0)
    state.defaultPrevented = providerDefaultPrevented

  if (enableEventBubblingValue && !bubblingCancelled) {
    const parent = eventingParent()
    if (parent && !state.visitedProviderIds.has(parent.getId())) {
      parent.fireEvent!(eventId, eventParameters as Record<string, unknown>, allowPreventDefaultValue, true, state.source, state)
    }
  }

  // EventProvider returns a boolean only when preventDefault is enabled;
  // otherwise it returns the original provider so callers can chain methods.
  return allowPreventDefaultValue ? !state.defaultPrevented : state.source
}
function getProperty(propertyName: string): unknown {
  if (!sapPropertyNames.has(propertyName))
    throw new Error(`Property "${propertyName}" does not exist in ${toString()}`)
  if (propertyName === 'value')
    return getValue()
  if (propertyName === 'fieldGroupIds')
    return getFieldGroupIds()
  const value = state.value[propertyName as keyof Ui5InputBaseProps]
  return value == null && Object.hasOwn(ui5InputBaseMetadata.getPropertyDefaults(), propertyName)
    ? ui5InputBaseMetadata.getPropertyDefaults()[propertyName]
    : value
}
function setProperty(propertyName: string, value: unknown): Ui5InputBasePublicApi {
  if (propertyName === 'value')
    return setPropertyValue(value)
  if (sapPropertyNames.has(propertyName))
    return setApiProperty(propertyName as Ui5InputBaseProperty, value as Ui5InputBaseProps[keyof Ui5InputBaseProps])
  throw new Error(`Property "${propertyName}" does not exist in ${toString()}`)
}
function prop(propertyName: string, ...value: [unknown] | []): unknown {
  if (!sapPropertyNames.has(propertyName) && !['tooltip', 'formattedValueStateText'].includes(propertyName))
    return undefined
  if (value.length === 0) {
    if (propertyName === 'tooltip')
      return publicApi.getTooltip_Text()
    if (propertyName === 'formattedValueStateText')
      return publicApi.getFormattedValueStateText()
    return getProperty(propertyName)
  }
  if (propertyName === 'tooltip')
    return publicApi.setTooltip(value[0] == null ? null : String(value[0]))
  if (propertyName === 'formattedValueStateText')
    return publicApi.setFormattedValueStateText(value[0] == null ? null : String(value[0]))
  return setProperty(propertyName, value[0])
}
function getDomRef(suffix?: string) {
  if (typeof document === 'undefined')
    return null
  const expectedId = suffix ? `${controlId.value}-${suffix}` : controlId.value
  return document.getElementById(expectedId)
}
function setApiProperty<K extends Ui5InputBaseProperty>(property: K, value: Ui5InputBaseProps[K], fromBinding = false): Ui5InputBasePublicApi {
  if (property === 'value')
    checkDomValueOnRender = false
  const normalizedValue = normalizeManagedPropertyValue(property, value) as Ui5InputBaseProps[K]
  ;(apiOverrides as Record<string, unknown>)[property] = normalizedValue
  emit('propertyChange', property, normalizedValue)
  if (!fromBinding)
    writeBoundValue(property, normalizedValue)
  return publicApi
}
function setValue(value: string, fromBinding = false): Ui5InputBasePublicApi {
  const normalizedValue = String(value ?? '')
  checkDomValueOnRender = false
  if (displayValue.value === normalizedValue && managedValue.value === normalizedValue) {
    publicApi.updateDomValue(normalizedValue)
    return publicApi
  }
  const propertyChanged = managedValue.value !== normalizedValue
  const input = inputRef.value
  const hasFocusedUserText = fromBinding
    && preferUserInteraction.value
    && focused.value
    && userEditedWhileFocused.value
    && Boolean(input?.value)
    && input?.value !== normalizedValue
  const shouldSelectBoundValue = fromBinding
    && preferUserInteraction.value
    && focused.value
    && Boolean(input)
    && input?.value === ''
  if (!hasFocusedUserText)
    publicApi.updateDomValue(normalizedValue)
  managedValue.value = normalizedValue
  if (!hasFocusedUserText)
    displayValue.value = normalizedValue
  if (propertyChanged) {
    lastValue.value = normalizedValue
    emit('propertyChange', 'value', normalizedValue)
    emit('update:modelValue', normalizedValue)
    emit('update:value', normalizedValue)
    if (!fromBinding)
      writeBoundValue('value', normalizedValue)
  }
  if (shouldSelectBoundValue && input) {
    void nextTick(() => {
      if (focused.value && inputRef.value === input)
        input.select()
    })
  }
  return publicApi
}
function setPropertyValue(value: unknown, fromBinding = false): Ui5InputBasePublicApi {
  const normalizedValue = String(value ?? '')
  checkDomValueOnRender = false
  if (managedValue.value === normalizedValue)
    return publicApi
  managedValue.value = normalizedValue
  displayValue.value = normalizedValue
  emit('propertyChange', 'value', normalizedValue)
  emit('update:modelValue', normalizedValue)
  emit('update:value', normalizedValue)
  if (!fromBinding)
    writeBoundValue('value', normalizedValue)
  return publicApi
}
function getFocusDomRef() {
  return getDomRef('inner') as HTMLInputElement | null
}
function isComposingCharacter() {
  return composingCharacter.value
}
function preventChangeOnFocusLeave(_event?: FocusEvent) {
  return focusoutDueRendering.value
}
function onValueRevertedByEscape(value: string, previousValue: string) {
  fireEvent('liveChange', {
    value,
    escPressed: true,
    previousValue,
    newValue: value,
  })
  emit('valueRevertedByEscape', value, previousValue)
}
function fireChangeEvent(value: string, parameters: Record<string, unknown> = {}) {
  fireEvent('change', { value, newValue: value, ...parameters })
}

function getChangeEventParams(): Record<string, unknown> {
  return {}
}

function isMobileDevice() {
  if (typeof window === 'undefined' || typeof navigator === 'undefined')
    return false
  const touchWindow = window as Window & { DocumentTouch?: new () => Document, TouchEvent?: unknown }
  const supportsTouch = 'ontouchstart' in window
    || navigator.maxTouchPoints > 0
    || Boolean(touchWindow.DocumentTouch && document instanceof touchWindow.DocumentTouch)
    || Boolean(touchWindow.TouchEvent && /firefox/i.test(navigator.userAgent))
  return isUi5PhoneDevice(navigator.userAgent, navigator.platform, supportsTouch)
}
function updateDomValue(value: string): Ui5InputBasePublicApi {
  const input = inputRef.value
  if (!input || !rootRef.value?.isConnected)
    return publicApi

  const nextValue = String(value)
  if (input.value !== nextValue) {
    checkDomValueOnRender = true
    input.value = nextValue
  }
  // Keep the rendered value in sync so a later re-render does not restore stale keystrokes.
  displayValue.value = nextValue
  return publicApi
}
function getIdForLabel() {
  return inputId.value
}
function hasLabelableHTMLElement() {
  return true as const
}
function setPreferUserInteraction(prefer: boolean) {
  preferUserInteraction.value = prefer
}
function getAriaLabelledBy() {
  return normalizeIds(state.value.ariaLabelledBy)
}
function getLabels(): Element[] {
  if (typeof document === 'undefined')
    return []

  const labels: Element[] = []
  const seen = new Set<Element>()
  const addLabel = (label: Element | null) => {
    if (label && !seen.has(label)) {
      seen.add(label)
      labels.push(label)
    }
  }

  // Match InputBase.getLabels(): ariaLabelledBy targets first, then native
  // labels referencing the inner input, with duplicate elements removed.
  for (const id of getAriaLabelledBy())
    addLabel(document.getElementById(id))
  for (const label of inputRef.value?.labels ?? [])
    addLabel(label)

  return labels
}
function refreshRequiredLabelObserver() {
  const labels = getLabels()
  if (labels.length === observedRequiredLabels.length && labels.every((label, index) => label === observedRequiredLabels[index]))
    return

  requiredLabelObserver?.disconnect()
  requiredLabelObserver = undefined
  observedRequiredLabels = labels
  if (typeof MutationObserver === 'undefined' || labels.length === 0)
    return

  requiredLabelObserver = new MutationObserver(() => requiredLabelRevision.value++)
  for (const label of labels) {
    requiredLabelObserver.observe(label, {
      attributes: true,
      attributeFilter: ['aria-required', 'class', 'required'],
    })
  }
}
function addAriaLabelledBy(id: string) {
  return addAssociation('ariaLabelledBy', id)
}
function removeAriaLabelledBy(id: string) {
  return removeAssociation('ariaLabelledBy', id)
}
function removeAllAriaLabelledBy() {
  return removeAllAssociation('ariaLabelledBy')
}
function getAriaDescribedBy() {
  return normalizeIds(state.value.ariaDescribedBy)
}
function addAriaDescribedBy(id: string) {
  return addAssociation('ariaDescribedBy', id)
}
function removeAriaDescribedBy(id: string) {
  return removeAssociation('ariaDescribedBy', id)
}
function removeAllAriaDescribedBy() {
  return removeAllAssociation('ariaDescribedBy')
}
function getFieldGroupIds() {
  return [...(state.value.fieldGroupIds ?? [])]
}
function setFieldGroupIds(fieldGroupIds: string[]) {
  return setApiProperty('fieldGroupIds', fieldGroupIds)
}
function checkFieldGroupIds(value?: string | string[]) {
  return matchesFieldGroupIds(getFieldGroupIds(), value)
}
function matchesFieldGroupIds(groups: string[], value?: string | string[]) {
  if (typeof value === 'string')
    value = value ? value.split(',') : []
  if (Array.isArray(value))
    return value.every(group => groups.includes(group))
  return groups.length > 0
}
function getControlsByFieldGroupId(value?: string | string[]): Ui5FieldGroupControlHandle[] {
  const descendants = rootRef.value?.querySelectorAll<HTMLElement>('[data-ui5-field-group-ids]') ?? []
  return [...descendants].flatMap((element) => {
    const getFieldGroupIds = () => element.dataset.ui5FieldGroupIds?.split(',') ?? []
    if (!matchesFieldGroupIds(getFieldGroupIds(), value))
      return []
    return [{
      getId: () => element.id,
      getDomRef: () => element,
      getFieldGroupIds,
      checkFieldGroupIds: check => matchesFieldGroupIds(getFieldGroupIds(), check),
    }]
  })
}
function triggerValidateFieldGroup(fieldGroupIds: string[]) {
  const ids = [...fieldGroupIds]
  emit('validateFieldGroup', ids)
  fireEvent('validateFieldGroup', { fieldGroupIds: ids })
}
function getFormFormattedValue() {
  return getValue()
}
function getFormValueProperty() {
  return 'value' as const
}
function getFormObservingProperties() {
  return ['value'] as ['value']
}
function getFormRenderAsControl() {
  return false as const
}
function getValueStateMessageId() {
  return valueStateMessageId.value
}
function getDomRefForValueStateMessage() {
  return contentRef.value
}
function getPopupAnchorDomRef() {
  return rootRef.value
}
function getValueStateLinksForAcc() {
  return valueStateLinks.value
}
function getValueStateLinksShortcutsId() {
  return `${valueStateMessageId.value}-shortcuts`
}
function getValueStateLinksShortcutsTextAcc() {
  const linkCount = getValueStateLinksForAcc().length
  if (!linkCount)
    return ''
  const isMacintosh = typeof navigator !== 'undefined' && isUi5Macintosh(navigator.userAgent, navigator.platform)
  const key = linkCount === 1
    ? (isMacintosh ? 'INPUTBASE_VALUE_STATE_LINK_MAC' : 'INPUTBASE_VALUE_STATE_LINK')
    : (isMacintosh ? 'INPUTBASE_VALUE_STATE_LINKS_MAC' : 'INPUTBASE_VALUE_STATE_LINKS')
  return getUi5InputBaseMessage(key)
}
function areHotKeysPressed(event: KeyboardEvent) {
  const isF8 = event.key === 'F8' || event.which === 119 || event.keyCode === 119
  return (event.ctrlKey || event.metaKey) && event.altKey && isF8
}
function getErrorMessageAnnouncementState() {
  return errorMessageAnnouncementState.value
}
function setErrorMessageAnnouncementState(announce: boolean) {
  errorMessageAnnouncementState.value = announce
}
function getLastValueStateText() {
  return lastValueStateText.value
}
function setLastValueStateText(value: string) {
  lastValueStateText.value = value
}
function shouldValueStateMessageBeOpened() {
  return (shouldOpenValueStateMessageFromWrapper?.() ?? true)
    && state.value.valueState !== 'None'
    && state.value.editable
    && effectiveEnabled.value
    && state.value.showValueStateMessage
}
function getValueDescriptionInfo() {
  return getValue() || getUi5InputBaseMessage('INPUTBASE_VALUE_EMPTY')
}
function getAccessibilityInfo(): Ui5InputBasePublicApi['getAccessibilityInfo'] extends () => infer T ? T : never {
  const required = state.value.required ? getUi5InputBaseMessage('ELEMENT_REQUIRED') : ''
  return {
    role: 'textbox',
    type: getUi5InputBaseMessage('ACC_CTR_TYPE_INPUT'),
    // InputBaseRenderer and InputRenderer return empty labelled/described
    // announcement hooks by default; subclasses can supply their own.
    description: [getValueDescriptionInfo(), '', '', required].join(' ').trim(),
    focusable: effectiveEnabled.value,
    enabled: effectiveEnabled.value,
    editable: effectiveEnabled.value && state.value.editable,
  }
}
function focus(options?: FocusOptions) {
  inputRef.value?.focus(options)
}
function blur() {
  inputRef.value?.blur()
}
function isFocusable() {
  const focusDomRef = getFocusDomRef()
  if (!focusDomRef || !effectiveEnabled.value || !state.value.visible || state.value.blocked)
    return false

  const nodeName = focusDomRef.nodeName.toLowerCase()
  const nativeFocusable = /^(?:input|select|textarea|button|object)$/.test(nodeName)
    ? !(focusDomRef as HTMLInputElement).disabled
    : nodeName === 'a'
      ? Boolean((focusDomRef as unknown as HTMLAnchorElement).href) || focusDomRef.hasAttribute('tabindex')
      : focusDomRef.hasAttribute('tabindex') && !Number.isNaN(Number(focusDomRef.getAttribute('tabindex')))
  if (!nativeFocusable)
    return false

  for (let element: HTMLElement | null = focusDomRef; element; element = element.parentElement) {
    const style = typeof getComputedStyle === 'function' ? getComputedStyle(element) : undefined
    if (element.hidden || style?.display === 'none' || style?.visibility === 'hidden')
      return false
  }

  if (typeof window === 'undefined' || typeof document === 'undefined' || typeof document.elementsFromPoint !== 'function')
    return true

  const intersection = (viewportStart: number, viewportEnd: number, elementStart: number, elementEnd: number) => {
    if (elementStart > viewportEnd || viewportStart > elementEnd)
      return undefined
    return [Math.max(viewportStart, elementStart), Math.min(viewportEnd, elementEnd)] as const
  }
  let currentDomRef: HTMLElement = focusDomRef
  let intersectionX: readonly [number, number] | undefined
  let intersectionY: readonly [number, number] | undefined

  while (!intersectionX || !intersectionY) {
    const rect = currentDomRef.getBoundingClientRect()
    intersectionX = intersectionX ?? intersection(0, window.innerWidth, rect.x, rect.x + rect.width)
    intersectionY = intersectionY ?? intersection(0, window.innerHeight, rect.y, rect.y + rect.height)

    if (currentDomRef.assignedSlot) {
      currentDomRef = currentDomRef.assignedSlot as HTMLElement
    }
    if (currentDomRef.parentElement) {
      currentDomRef = currentDomRef.parentElement
    }
    else if (currentDomRef.parentNode?.nodeType === Node.DOCUMENT_FRAGMENT_NODE) {
      currentDomRef = (currentDomRef.parentNode as ShadowRoot).host as HTMLElement
    }
    else {
      break
    }
  }

  if (!intersectionX || !intersectionY)
    return false

  const x = Math.floor((intersectionX[0] + intersectionX[1]) / 2)
  const y = Math.floor((intersectionY[0] + intersectionY[1]) / 2)
  const elements = document.elementsFromPoint(x, y)
  const focusIndex = elements.findIndex(element => element.contains(focusDomRef))
  const blockLayerIndex = elements.findIndex(element => element.classList.contains('sapUiBLy') || element.classList.contains('sapUiBlockLayer'))
  return !(blockLayerIndex !== -1 && focusIndex >= blockLayerIndex)
}
function getFocusInfo() {
  const input = inputRef.value
  const focusInfo: Record<string, unknown> = { id: getId(), cursorPos: 0, selectionStart: 0, selectionEnd: 0 }
  if (!input)
    return focusInfo

  try {
    focusInfo.cursorPos = input.selectionStart ?? -1
    focusInfo.selectionStart = input.selectionStart ?? 0
    focusInfo.selectionEnd = input.selectionEnd ?? 0
  }
  catch {
    // Native input types such as number do not expose text selection in all browsers.
  }
  return focusInfo
}
function applyFocusInfo(info: Record<string, unknown>) {
  focus({ preventScroll: info.preventScroll === true })
  const legacyTargetInfo = info.targetInfo as { selectionStart?: unknown, selectionEnd?: unknown } | undefined
  const selectionStart = info.selectionStart ?? legacyTargetInfo?.selectionStart
  const selectionEnd = info.selectionEnd ?? legacyTargetInfo?.selectionEnd
  const input = inputRef.value
  if (!input)
    return publicApi
  try {
    if (typeof selectionStart === 'number' && typeof selectionEnd === 'number')
      input.setSelectionRange(selectionStart, selectionEnd)
    else if (typeof info.cursorPos === 'number')
      input.setSelectionRange(info.cursorPos, info.cursorPos)
  }
  catch {
    // Match SAP's guarded selection handling for input types without text selection.
  }
  return publicApi
}
function getSelectedText() {
  const input = inputRef.value
  if (!input || input.selectionStart == null || input.selectionEnd == null)
    return ''
  return input.value.slice(input.selectionStart, input.selectionEnd)
}
function rerender() {
  vueInstance?.proxy?.$forceUpdate()
  return publicApi
}
function invalidate(_origin?: unknown) {
  return rerender()
}
function selectText(start: number, end: number) {
  // Match sap/ui/dom/jquery/selectText: a non-positive or missing start is
  // normalized to zero; the end is forwarded without a select-all default.
  const input = inputRef.value
  if (input && input.selectionStart !== null)
    input.setSelectionRange(start > 0 ? start : 0, end ?? 0)
  return publicApi
}

function getLayoutData() {
  return layoutData.value
}
function setLayoutData(value: unknown) {
  layoutData.value = value
  return publicApi
}
function destroyLayoutData() {
  layoutData.value = undefined
  return publicApi
}
function customDataKey(entry: unknown) {
  const dataEntry = entry as { getKey?: () => unknown, key?: unknown } | null
  const key = typeof dataEntry?.getKey === 'function' ? dataEntry.getKey() : dataEntry?.key
  return typeof key === 'string' ? key : undefined
}
function customDataValue(entry: unknown) {
  const dataEntry = entry as { getValue?: () => unknown, value?: unknown } | null
  return typeof dataEntry?.getValue === 'function' ? dataEntry.getValue() : dataEntry?.value
}
function updateCustomDataDomAttribute(key: string, value: unknown, writeToDom: boolean) {
  const isValidKey = /^[A-Z_][\w.-]*$/i.test(key) && !key.includes(':') && !key.startsWith('sap-ui')
  if (writeToDom && isValidKey && typeof value === 'string') {
    rootRef.value?.setAttribute(`data-${key}`, value)
    customDataDomKeys.add(key)
  }
  else if (customDataDomKeys.delete(key)) {
    rootRef.value?.removeAttribute(`data-${key}`)
  }
}
function setCustomData(key: string, value: unknown, writeToDom = false) {
  const entries = getAggregation('customData', []) as unknown[]
  const existing = entries.find(entry => customDataKey(entry) === key) as {
    value?: unknown
    setValue?: (value: unknown) => unknown
    setWriteToDom?: (write: boolean) => unknown
    destroy?: () => unknown
  } | undefined
  if (value === null) {
    if (existing) {
      removeAggregation('customData', existing)
      existing.destroy?.()
    }
    updateCustomDataDomAttribute(key, null, false)
    return publicApi
  }
  if (existing) {
    if (existing.setValue)
      existing.setValue(value)
    else existing.value = value
    existing.setWriteToDom?.(writeToDom)
  }
  else {
    const entry: {
      key: string
      value: unknown
      writeToDom: boolean
      getKey: () => string
      getValue: () => unknown
      setValue: (value: unknown) => unknown
      setWriteToDom: (write: boolean) => unknown
    } = {
      key,
      value,
      writeToDom,
      getKey() { return this.key },
      getValue() { return this.value },
      setValue(nextValue: unknown) {
        this.value = nextValue
        return this
      },
      setWriteToDom(next: boolean) {
        this.writeToDom = next
        return this
      },
    }
    addAggregation('customData', entry)
  }
  updateCustomDataDomAttribute(key, value, writeToDom)
  return publicApi
}
function data(): Record<string, unknown>
function data(key: string): unknown | null
function data(values: Record<string, unknown> | null): Ui5InputBasePublicApi
function data(key: string, value: unknown, writeToDom?: boolean): Ui5InputBasePublicApi
function data(...args: unknown[]): Record<string, unknown> | unknown | null | Ui5InputBasePublicApi {
  if (args.length === 0) {
    const result: Record<string, unknown> = {}
    for (const entry of getAggregation('customData', []) as unknown[]) {
      const key = customDataKey(entry)
      if (key !== undefined)
        result[key] = customDataValue(entry)
    }
    return result
  }
  if (args.length === 1) {
    const [argument] = args
    if (argument === null) {
      for (const key of customDataDomKeys)
        rootRef.value?.removeAttribute(`data-${key}`)
      customDataDomKeys.clear()
      return destroyAggregation('customData')
    }
    if (typeof argument === 'string') {
      const entry = (getAggregation('customData', []) as unknown[]).find(candidate => customDataKey(candidate) === argument)
      return entry ? customDataValue(entry) : null
    }
    if (argument && typeof argument === 'object') {
      for (const [key, value] of Object.entries(argument))
        setCustomData(key, value)
      return publicApi
    }
    throw new TypeError('data() expects a key, a key/value map, or null.')
  }
  if (args.length === 2 || args.length === 3) {
    const [key, value, writeToDom = false] = args
    if (typeof key !== 'string')
      throw new TypeError('data(key, value) requires a string key.')
    return setCustomData(key, value, Boolean(writeToDom))
  }
  throw new TypeError('data() accepts between zero and three arguments.')
}

function attachBrowserRegistration(registration: BrowserEventRegistration) {
  const element = rootRef.value
  if (!element || registration.element || typeof registration.eventType !== 'string')
    return
  for (const eventName of registration.eventType.trim().split(/\s+/).filter(Boolean))
    element.addEventListener(eventName, registration.proxy)
  registration.element = element
}
function detachBrowserRegistration(registration: BrowserEventRegistration) {
  if (!registration.element)
    return
  for (const eventName of registration.eventType.trim().split(/\s+/).filter(Boolean))
    registration.element.removeEventListener(eventName, registration.proxy)
  registration.element = undefined
}
function attachBrowserEvent(eventType: string, handler: (event: Event) => unknown, listener?: unknown) {
  if (typeof eventType !== 'string' || !eventType || typeof handler !== 'function')
    return publicApi
  const context = listener || publicApi
  const registration: BrowserEventRegistration = {
    eventType,
    handler,
    listener: context,
    proxy: event => handler.call(context, event),
  }
  browserEventRegistrations.push(registration)
  attachBrowserRegistration(registration)
  return publicApi
}
function detachBrowserEvent(eventType: string, handler: (event: Event) => unknown, listener?: unknown) {
  const context = listener || publicApi
  for (let index = browserEventRegistrations.length - 1; index >= 0; index--) {
    const registration = browserEventRegistrations[index]
    if (registration.eventType === eventType && registration.handler === handler && registration.listener === context) {
      detachBrowserRegistration(registration)
      browserEventRegistrations.splice(index, 1)
    }
  }
  return publicApi
}
function detachAllBrowserEvents() {
  for (const registration of browserEventRegistrations)
    detachBrowserRegistration(registration)
  browserEventRegistrations.length = 0
}
function attachUi5EventDelegate(registration: RegisteredUi5EventDelegate) {
  const root = rootRef.value
  if (!root)
    return
  for (const eventName of Object.keys(registration.delegate)) {
    const handlerMethod = registration.delegate[eventName]
    if (!/^on[a-z]/.test(eventName) || typeof handlerMethod !== 'function')
      continue
    const type = eventName.slice(2).toLowerCase()
    const handler: EventListener = event => (handlerMethod as (event: Event) => unknown).call(registration.listener, event)
    root.addEventListener(type, handler)
    registration.nativeListeners.push({ type, handler })
  }
}
function detachUi5EventDelegate(registration: RegisteredUi5EventDelegate) {
  for (const { type, handler } of registration.nativeListeners)
    rootRef.value?.removeEventListener(type, handler)
  registration.nativeListeners.length = 0
}
function notifyUi5EventDelegates(methodName: 'onBeforeRendering' | 'onAfterRendering') {
  for (const registration of [...ui5EventDelegates]) {
    const callback = registration.delegate[methodName]
    if (typeof callback === 'function')
      (callback as () => unknown).call(registration.listener)
  }
}
function addEventDelegate(delegate: Ui5EventDelegate, listener?: unknown) {
  if (!delegate || typeof delegate !== 'object')
    throw new TypeError('An event delegate object is required.')
  const registration: RegisteredUi5EventDelegate = { delegate, listener: listener || delegate, nativeListeners: [] }
  ui5EventDelegates.push(registration)
  attachUi5EventDelegate(registration)
  return publicApi
}
function removeEventDelegate(delegate: Ui5EventDelegate) {
  for (let index = ui5EventDelegates.length - 1; index >= 0; index--) {
    if (ui5EventDelegates[index]?.delegate === delegate) {
      detachUi5EventDelegate(ui5EventDelegates[index]!)
      ui5EventDelegates.splice(index, 1)
    }
  }
  return publicApi
}

function onBeforeRendering() {
  if (!renderingPhase.value) {
    const input = inputRef.value
    selectionBeforeRender = input && typeof document !== 'undefined' && document.activeElement === input
      ? {
          input,
          start: input.selectionStart,
          end: input.selectionEnd,
          direction: input.selectionDirection,
        }
      : undefined

    if (checkDomValueOnRender) {
      if (rootRef.value?.isConnected && input) {
        domValueBeforeRender = input.value
      }
      else {
        checkDomValueOnRender = false
        domValueBeforeRender = undefined
      }
    }
    else {
      domValueBeforeRender = undefined
    }
  }
  renderingPhase.value = true
  beforeValueStateRender()
}
function onAfterRendering() {
  const input = inputRef.value
  if (checkDomValueOnRender && domValueBeforeRender !== undefined && input && input.value !== domValueBeforeRender)
    input.value = domValueBeforeRender

  if (selectionBeforeRender && selectionBeforeRender.input === input && typeof document !== 'undefined' && document.activeElement === input) {
    try {
      const maxPosition = input.value.length
      const start = selectionBeforeRender.start == null ? null : Math.min(selectionBeforeRender.start, maxPosition)
      const end = selectionBeforeRender.end == null ? null : Math.min(selectionBeforeRender.end, maxPosition)
      if (start != null && end != null)
        input.setSelectionRange(start, end, selectionBeforeRender.direction ?? undefined)
    }
    catch {
      // Some native input types do not support text selection.
    }
  }

  checkDomValueOnRender = false
  domValueBeforeRender = undefined
  selectionBeforeRender = undefined
  afterValueStateRender()
  renderingPhase.value = false
}
function notifyBeforeRenderingDelegates() {
  notifyInputBaseIconDelegates('onBeforeRendering')
  notifyUi5EventDelegates('onBeforeRendering')
}
function notifyAfterRenderingDelegates() {
  notifyInputBaseIconDelegates('onAfterRendering')
  notifyUi5EventDelegates('onAfterRendering')
}
function exit() {
  closeValueStateMessage()
}

onBeforeUnmount(() => publicApi.exit())
onBeforeUnmount(() => clearTimeout(busyIndicatorTimer))
onMounted(() => {
  refreshRequiredLabelObserver()
  browserEventRegistrations.forEach(attachBrowserRegistration)
  ui5EventDelegates.forEach(attachUi5EventDelegate)
  publicApi.onAfterRendering()
  notifyAfterRenderingDelegates()
})
onBeforeUpdate(() => {
  hasBeginIconSlot.value = Boolean(slots.beginIcon)
  hasEndIconSlot.value = Boolean(slots.endIcon)
  publicApi.onBeforeRendering()
  notifyBeforeRenderingDelegates()
})
onUpdated(() => {
  refreshRequiredLabelObserver()
  publicApi.onAfterRendering()
  notifyAfterRenderingDelegates()
})
onBeforeUnmount(detachAllBrowserEvents)
onBeforeUnmount(() => {
  requiredLabelObserver?.disconnect()
  requiredLabelObserver = undefined
  observedRequiredLabels = []
})
onBeforeUnmount(() => ui5EventDelegates.forEach(detachUi5EventDelegate))
onBeforeUnmount(() => {
  for (const binding of propertyBindings.values())
    disposePropertyBinding(binding)
  propertyBindings.clear()
  aggregationBindingTemplates.clear()
  for (const binding of objectBindings.values()) {
    if (binding.onChange)
      binding.nativeBinding?.detachChange?.(binding.onChange)
    binding.nativeBinding?.destroy?.()
  }
  objectBindings.clear()
  aggregationValues.clear()
  associationValues.clear()
  ui5EventHandlers.clear()
  ui5EventDelegates.length = 0
})

function installMetadataAccessors(api: Ui5InputBasePublicApi) {
  const generated: Record<string, (...args: unknown[]) => unknown> = {}
  const addIfMissing = (name: string, method: (...args: unknown[]) => unknown) => {
    if (typeof (api as unknown as Record<string, unknown>)[name] !== 'function')
      generated[name] = method
  }
  const suffix = (name: string) => name[0]!.toUpperCase() + name.slice(1)

  for (const [name, property] of Object.entries(ui5InputBaseMetadata.getAllProperties())) {
    const cap = suffix(name)
    addIfMissing(`get${cap}`, () => getProperty(name))
    addIfMissing(`set${cap}`, value => setProperty(name, value))
    if (property.bindable) {
      addIfMissing(`bind${cap}`, bindingInfo => bindProperty(name, bindingInfo as Ui5BindingInput))
      addIfMissing(`unbind${cap}`, suppressReset => unbindProperty(name, Boolean(suppressReset)))
    }
  }

  for (const [name, aggregation] of Object.entries(ui5InputBaseMetadata.getAllAggregations())) {
    const cap = suffix(name)
    addIfMissing(`get${cap}`, () => getAggregation(name, aggregation.multiple ? [] : undefined))
    addIfMissing(`destroy${cap}`, suppressInvalidate => destroyAggregation(name, Boolean(suppressInvalidate)))
    if (aggregation.multiple) {
      const singular = suffix(aggregation.singularName ?? name)
      addIfMissing(`add${singular}`, (value, suppressInvalidate) => addAggregation(name, value, Boolean(suppressInvalidate)))
      addIfMissing(`insert${singular}`, (value, index, suppressInvalidate) => insertAggregation(name, value, Number(index), Boolean(suppressInvalidate)))
      addIfMissing(`remove${singular}`, (value, suppressInvalidate) => removeAggregation(name, value, Boolean(suppressInvalidate)))
      addIfMissing(`removeAll${cap}`, suppressInvalidate => removeAllAggregation(name, Boolean(suppressInvalidate)))
      addIfMissing(`indexOf${singular}`, value => indexOfAggregation(name, value))
    }
    else {
      addIfMissing(`set${cap}`, (value, suppressInvalidate) => setAggregation(name, value, Boolean(suppressInvalidate)))
    }
    if (aggregation.bindable) {
      addIfMissing(`bind${cap}`, (bindingInfo, template) => bindAggregation(name, bindingInfo as Ui5BindingInput, template))
      addIfMissing(`unbind${cap}`, suppressReset => unbindAggregation(name, Boolean(suppressReset)))
    }
  }

  for (const [name, association] of Object.entries(ui5InputBaseMetadata.getAllAssociations())) {
    const cap = suffix(name)
    addIfMissing(`get${cap}`, () => getAssociation(name, association.multiple ? [] : undefined))
    if (association.multiple) {
      const singular = suffix(association.singularName ?? name)
      addIfMissing(`add${singular}`, (value, suppressInvalidate) => addAssociation(name, value as string | { getId(): string }, Boolean(suppressInvalidate)))
      addIfMissing(`remove${singular}`, (value, suppressInvalidate) => removeAssociation(name, value as string | { getId(): string }, Boolean(suppressInvalidate)))
      addIfMissing(`removeAll${cap}`, suppressInvalidate => removeAllAssociation(name, Boolean(suppressInvalidate)))
    }
    else {
      addIfMissing(`set${cap}`, (value, suppressInvalidate) => setAssociation(name, value as string | { getId(): string } | null, Boolean(suppressInvalidate)))
    }
  }

  for (const name of Object.keys(ui5InputBaseMetadata.getAllEvents())) {
    const cap = suffix(name)
    addIfMissing(`attach${cap}`, (...args) => registerUi5EventHandler(name, args, false))
    addIfMissing(`detach${cap}`, (handler, listener) => detachEvent(name, handler as Ui5ManagedObjectEventHandler, listener))
    addIfMissing(`fire${cap}`, (parameters = {}) => {
      fireEvent(name, parameters as Record<string, unknown>)
      return api
    })
  }
  Object.assign(api, generated)
}

publicApi = ({
  get bShowLabelAsPlaceholder() { return showLabelAsPlaceholder.value },
  set bShowLabelAsPlaceholder(value: boolean) { showLabelAsPlaceholder.value = Boolean(value) },
  get bRenderingPhase() { return renderingPhase.value },
  set bRenderingPhase(value: boolean) { renderingPhase.value = Boolean(value) },
  get bFocusoutDueRendering() { return focusoutDueRendering.value },
  set bFocusoutDueRendering(value: boolean) { focusoutDueRendering.value = Boolean(value) },
  getMetadata: () => ui5InputBaseMetadata,
  getId,
  getOriginInfo,
  isDestroyed,
  getInterface,
  getParent,
  applySettings,
  toString,
  clone,
  destroy,
  onBeforeRendering,
  onAfterRendering,
  exit,
  findElements,
  isA: (typeName: string | string[]) => ui5InputBaseMetadata.isA(typeName),
  placeAt,
  allowTextSelection,
  addStyleClass,
  removeStyleClass,
  toggleStyleClass,
  hasStyleClass,
  isFocusable,
  addEventDelegate,
  removeEventDelegate,
  getProperty,
  setProperty,
  prop,
  getDomRef,
  getAggregation,
  setAggregation,
  addAggregation,
  insertAggregation,
  removeAggregation,
  removeAllAggregation,
  destroyAggregation,
  indexOfAggregation,
  updateAggregation,
  refreshAggregation,
  getAssociation,
  setAssociation,
  addAssociation,
  removeAssociation,
  removeAllAssociation,
  attachEvent,
  attachEventOnce,
  detachEvent,
  fireEvent,
  getLayoutData,
  setLayoutData,
  destroyLayoutData,
  data,
  attachBrowserEvent,
  detachBrowserEvent,
  getValue,
  setValue,
  getWidth: () => getProperty('width') as string,
  setWidth: value => setApiProperty('width', value),
  getEnabled: () => effectiveEnabled.value,
  setEnabled: value => setApiProperty('enabled', value),
  useEnabledPropagator: (value) => { enabledPropagatorInUse.value = Boolean(value) },
  getValueState: () => state.value.valueState,
  setValueState: value => setApiProperty('valueState', value),
  getName: () => getProperty('name') as string,
  setName: value => setApiProperty('name', value),
  getPlaceholder: () => getProperty('placeholder') as string,
  setPlaceholder: value => setApiProperty('placeholder', value),
  getEditable: () => state.value.editable,
  setEditable: value => setApiProperty('editable', value),
  getValueStateText: () => getProperty('valueStateText') as string,
  setValueStateText: value => setApiProperty('valueStateText', value),
  getFormattedValueStateText: () => state.value.formattedValueStateText ?? null,
  setFormattedValueStateText: (value) => {
    aggregationValues.delete('formattedValueStateText')
    return setApiProperty('formattedValueStateText', value)
  },
  destroyFormattedValueStateText: () => {
    aggregationValues.delete('formattedValueStateText')
    return setApiProperty('formattedValueStateText', null)
  },
  getVisible: () => state.value.visible,
  setVisible: value => setApiProperty('visible', value),
  getBusy: () => state.value.busy,
  setBusy: value => setApiProperty('busy', value),
  isBusy: () => state.value.busy,
  getBusyIndicatorDelay: () => state.value.busyIndicatorDelay,
  setBusyIndicatorDelay: value => setApiProperty('busyIndicatorDelay', value),
  getBusyIndicatorSize: () => state.value.busyIndicatorSize,
  setBusyIndicatorSize: value => setApiProperty('busyIndicatorSize', value),
  getBlocked: () => state.value.blocked,
  setBlocked: value => setApiProperty('blocked', value),
  getTooltip_AsString: () => {
    const tooltip = aggregationValues.has('tooltip') ? aggregationValues.get('tooltip') : state.value.tooltip
    if (typeof tooltip === 'string')
      return tooltip
    if (tooltip && typeof (tooltip as { getText?: unknown }).getText === 'function')
      return String((tooltip as { getText: () => unknown }).getText() ?? '')
    return ''
  },
  getTooltip_Text: () => publicApi.getTooltip_AsString() || null,
  setTooltip: (value) => {
    aggregationValues.delete('tooltip')
    return setApiProperty('tooltip', value)
  },
  getFieldGroupIds,
  setFieldGroupIds,
  checkFieldGroupIds,
  getControlsByFieldGroupId,
  getControlsByFieldGroup: getControlsByFieldGroupId,
  getModel: modelContext.getModel,
  setModel: (model, modelName) => {
    modelContext.setModel(model, modelName)
    return publicApi
  },
  hasModel: modelName => modelContext.hasModel(modelName),
  getOwnModels: modelContext.getOwnModels,
  bindProperty,
  unbindProperty,
  bindAggregation,
  unbindAggregation,
  bindObject,
  unbindObject,
  bindContext,
  unbindContext,
  bindElement,
  unbindElement,
  getObjectBinding,
  getElementBinding,
  getBinding,
  getBindingInfo,
  isBound,
  getBindingContext,
  getBindingContextPath,
  setBindingContext,
  triggerValidateFieldGroup,
  getShowValueStateMessage: () => state.value.showValueStateMessage,
  setShowValueStateMessage: value => setApiProperty('showValueStateMessage', value),
  getTextAlign: () => state.value.textAlign,
  setTextAlign: value => setApiProperty('textAlign', value),
  getTextDirection: () => state.value.textDirection,
  setTextDirection: value => setApiProperty('textDirection', value),
  getRequired: () => state.value.required,
  setRequired: value => setApiProperty('required', value),
  getAriaLabelledBy,
  addAriaLabelledBy,
  removeAriaLabelledBy,
  removeAllAriaLabelledBy,
  getAriaDescribedBy,
  addAriaDescribedBy,
  removeAriaDescribedBy,
  removeAllAriaDescribedBy,
  getFocusDomRef,
  _calculateIconsSpace: calculateIconsSpace,
  addBeginIcon,
  addEndIcon,
  updateDomValue,
  isComposingCharacter,
  preventChangeOnFocusLeave,
  onValueRevertedByEscape,
  onChange,
  getChangeEventParams,
  isMobileDevice,
  fireChangeEvent,
  getIdForLabel,
  hasLabelableHTMLElement,
  setPreferUserInteraction,
  getLabels,
  getLastValue,
  setLastValue,
  isValueStateMessageLink,
  getDomRefForValueStateMessage,
  getPopupAnchorDomRef,
  getValueStateLinksForAcc,
  getValueStateLinksShortcutsId,
  getValueStateLinksShortcutsTextAcc,
  areHotKeysPressed,
  getErrorMessageAnnouncementState,
  setErrorMessageAnnouncementState,
  getLastValueStateText,
  setLastValueStateText,
  shouldValueStateMessageBeOpened,
  openValueStateMessage,
  closeValueStateMessage,
  getFormFormattedValue,
  getFormValueProperty,
  getFormObservingProperties,
  getFormRenderAsControl,
  getValueStateMessageId,
  getValueDescriptionInfo,
  getAccessibilityInfo,
  getFocusInfo,
  applyFocusInfo,
  getSelectedText,
  focus,
  blur,
  invalidate,
  rerender,
  selectText,
  findAggregatedObjects,
} satisfies Partial<Ui5InputBasePublicApi>) as unknown as Ui5InputBasePublicApi
installMetadataAccessors(publicApi)
withUi5ControlBase(publicApi, ui5InputBaseMetadata, { instance: getCurrentInstance() })
defineExpose<Ui5InputBasePublicApi>(publicApi)
</script>

<template>
  <span
    v-if="!destroyed && !state.visible"
    :id="invisiblePlaceholderId"
    ref="rootRef"
    :data-sap-ui="invisiblePlaceholderId"
    aria-hidden="true"
    class="sapUiHiddenPlaceholder"
  />
  <div
    v-else-if="!destroyed"
    v-bind="$attrs"
    :id="controlId"
    ref="rootRef"
    :role="state.containerRole || undefined"
    :class="rootClasses"
    :style="rootStyle"
    :title="tooltipTitle"
    :data-ui5-field-group-ids="state.fieldGroupIds?.join(',') || undefined"
    :aria-busy="busyIndicatorVisible || undefined"
    @focusin="onControlFocusIn"
    @focusout="onControlFocusOut"
    @keyup="onKeyUp"
    @selectstart="onSelectStart"
  >
    <div :id="contentId" ref="contentRef" class="sapMInputBaseContentWrapper" :class="contentWrapperClasses" :style="{ width: hasInputDescription ? inputFieldWidth : '100%' }">
      <div v-if="hasBeginIcon" aria-hidden="true" class="sapMInputBaseIconContainer" tabindex="-1">
        <template v-for="icon in visibleBeginIcons" :key="icon.getId()">
          <img
            v-if="icon.getExternalSrc()"
            :id="icon.getId()"
            :ref="element => setInputBaseIconDomRef(icon, element)"
            :src="icon.getExternalSrc()"
            class="sapUiIcon sapMInputBaseIcon ui5-input-base-icon" :class="[...icon.getStyleClasses(), ...icon.getSemanticClasses()]"
            :style="icon.getStyles()"
            :title="icon.getTitle()"
            :alt="icon.getDecorative() ? '' : icon.getAccessibleName()"
            :aria-hidden="icon.getDecorative() ? 'true' : undefined"
            :aria-label="!icon.getDecorative() ? icon.getAccessibleName() : undefined"
            :aria-labelledby="icon.getAriaLabelledBy().join(' ') || undefined"
            :role="icon.hasListeners('press') ? 'button' : icon.getDecorative() ? 'presentation' : 'img'"
            :tabindex="icon.isFocusable() ? 0 : icon.getDomTabIndex() ?? undefined"
            draggable="false"
            @click="activateInputBaseIcon(icon, $event)"
            @keydown="activateInputBaseIcon(icon, $event)"
            @mousedown="icon.notifyDelegate('onmousedown', $event)"
            @mouseup="icon.notifyDelegate('onmouseup', $event)"
            @touchstart="icon.notifyDelegate('ontouchstart', $event)"
            @touchend="icon.notifyDelegate('ontouchend', $event)"
          >
          <span
            v-else
            :id="icon.getId()"
            :ref="element => setInputBaseIconDomRef(icon, element)"
            class="sapUiIcon sapMInputBaseIcon ui5-input-base-icon"
            :class="[...icon.getStyleClasses(), ...icon.getSemanticClasses()]"
            :style="icon.getStyles()"
            :data-sap-ui-icon-content="icon.getIconInfo()?.content"
            :role="icon.getDecorative() ? 'presentation' : icon.hasListeners('press') ? 'button' : 'img'"
            :aria-hidden="icon.getDecorative() ? 'true' : undefined"
            :aria-label="icon.getAriaLabelledBy().length ? undefined : icon.getAccessibleName()"
            :aria-labelledby="icon.getAriaLabelledBy().join(' ') || undefined"
            :tabindex="icon.isFocusable() ? 0 : icon.getDomTabIndex() ?? undefined"
            @click="activateInputBaseIcon(icon, $event)"
            @keydown="activateInputBaseIcon(icon, $event)"
            @mousedown="icon.notifyDelegate('onmousedown', $event)"
            @mouseup="icon.notifyDelegate('onmouseup', $event)"
            @touchstart="icon.notifyDelegate('ontouchstart', $event)"
            @touchend="icon.notifyDelegate('ontouchend', $event)"
          >
            <span v-if="icon.getTitle()" class="sapUiIconTitle" :title="icon.getTitle()" aria-hidden="true" />
          </span>
        </template>
        <slot v-if="$slots.beginIcon" name="beginIcon" />
      </div>
      <slot v-if="$slots.beforeInput" name="beforeInput" />
      <component
        :is="props.innerTag"
        :id="inputId"
        ref="inputRef"
        class="sapMInputBaseInner"
        :class="props.innerClasses"
        v-bind="props.innerAttributes"
        :type="props.innerTag === 'input' ? state.type : undefined"
        :role="state.inputRole"
        :name="state.name || undefined"
        :value="displayValue"
        :placeholder="inputPlaceholder"
        :list="state.list"
        :autocomplete="state.autocomplete"
        :autocorrect="state.inputAutocorrect"
        :autocapitalize="state.inputAutocapitalize"
        :accesskey="props.inputAccessKey || undefined"
        :maxlength="state.maxLength && state.maxLength > 0 ? state.maxLength : undefined"
        :aria-label="state.ariaLabel"
        :aria-labelledby="ariaLabelledBy"
        :aria-roledescription="props.inputAriaRoleDescription"
        :aria-description="props.inputAriaDescription || undefined"
        :aria-describedby="ariaDescribedBy"
        :aria-invalid="ariaInvalid"
        :aria-haspopup="state.inputAriaHaspopup"
        :aria-autocomplete="state.inputAriaAutocomplete"
        :aria-expanded="state.inputAriaExpanded"
        :aria-controls="props.inputAriaControls"
        :aria-activedescendant="props.inputAriaActiveDescendant"
        :aria-errormessage="ariaErrorMessage"
        :aria-required="ariaRequired || undefined"
        :disabled="!effectiveEnabled || undefined"
        :readonly="!state.editable || props.nativeReadonly || undefined"
        :step="props.nativeStep"
        :dir="textDirection"
        :style="inputStyle"
        @input="onInput"
        @change="onChange"
        @keydown="onKeyDown"
        @compositionstart="onCompositionStart"
        @compositionend="onCompositionEnd"
        @focus="onFocus"
        @click="onTap"
        @blur="onBlur"
      />
      <div v-if="hasEndIcon" aria-hidden="true" class="sapMInputBaseIconContainer" tabindex="-1">
        <template v-for="icon in visibleEndIcons" :key="icon.getId()">
          <img
            v-if="icon.getExternalSrc()"
            :id="icon.getId()"
            :ref="element => setInputBaseIconDomRef(icon, element)"
            :src="icon.getExternalSrc()"
            class="sapUiIcon sapMInputBaseIcon ui5-input-base-icon" :class="[...icon.getStyleClasses(), ...icon.getSemanticClasses()]"
            :style="icon.getStyles()"
            :title="icon.getTitle()"
            :alt="icon.getDecorative() ? '' : icon.getAccessibleName()"
            :aria-hidden="icon.getDecorative() ? 'true' : undefined"
            :aria-label="!icon.getDecorative() ? icon.getAccessibleName() : undefined"
            :aria-labelledby="icon.getAriaLabelledBy().join(' ') || undefined"
            :role="icon.hasListeners('press') ? 'button' : icon.getDecorative() ? 'presentation' : 'img'"
            :tabindex="icon.isFocusable() ? 0 : icon.getDomTabIndex() ?? undefined"
            draggable="false"
            @click="activateInputBaseIcon(icon, $event)"
            @keydown="activateInputBaseIcon(icon, $event)"
            @mousedown="icon.notifyDelegate('onmousedown', $event)"
            @mouseup="icon.notifyDelegate('onmouseup', $event)"
            @touchstart="icon.notifyDelegate('ontouchstart', $event)"
            @touchend="icon.notifyDelegate('ontouchend', $event)"
          >
          <span
            v-else
            :id="icon.getId()"
            :ref="element => setInputBaseIconDomRef(icon, element)"
            class="sapUiIcon sapMInputBaseIcon ui5-input-base-icon"
            :class="[...icon.getStyleClasses(), ...icon.getSemanticClasses()]"
            :style="icon.getStyles()"
            :data-sap-ui-icon-content="icon.getIconInfo()?.content"
            :role="icon.getDecorative() ? 'presentation' : icon.hasListeners('press') ? 'button' : 'img'"
            :aria-hidden="icon.getDecorative() ? 'true' : undefined"
            :aria-label="icon.getAriaLabelledBy().length ? undefined : icon.getAccessibleName()"
            :aria-labelledby="icon.getAriaLabelledBy().join(' ') || undefined"
            :tabindex="icon.isFocusable() ? 0 : icon.getDomTabIndex() ?? undefined"
            @click="activateInputBaseIcon(icon, $event)"
            @keydown="activateInputBaseIcon(icon, $event)"
            @mousedown="icon.notifyDelegate('onmousedown', $event)"
            @mouseup="icon.notifyDelegate('onmouseup', $event)"
            @touchstart="icon.notifyDelegate('ontouchstart', $event)"
            @touchend="icon.notifyDelegate('ontouchend', $event)"
          >
            <span v-if="icon.getTitle()" class="sapUiIconTitle" :title="icon.getTitle()" aria-hidden="true" />
          </span>
        </template>
        <slot v-if="$slots.endIcon" name="endIcon" />
      </div>
    </div>
    <div
      v-if="hasInputDescription"
      :id="`${controlId}-descr`"
      class="sapMInputDescriptionWrapper"
      :class="`sapMInputDescriptionAlign${inputDescriptionAlign}`"
      :style="{ width: `calc(100% - ${inputFieldWidth})` }"
    >
      <span class="sapMInputDescriptionText">{{ inputDescription }}</span>
    </div>
    <slot name="overlay" />
    <div
      v-if="shouldRenderValueStateAnnouncement"
      :id="valueStateAnnouncementId"
      ref="valueStateAnnouncementRef"
      class="sapUiPseudoInvisibleText"
    >
      <template v-if="hasFormattedValueStateContent">
        <span v-if="valueStateAnnouncementPrefix">{{ valueStateAnnouncementPrefix }}</span>
        <div class="sapMFT">
          <slot name="formattedValueStateText">
            {{ valueStateMessageText }}
          </slot>
        </div>
      </template>
      <template v-else>
        {{ valueStateAnnouncement }}
      </template>
    </div>
    <span
      v-if="valueStateLinks.length"
      :id="getValueStateLinksShortcutsId()"
      class="sapUiPseudoInvisibleText"
    >{{ getValueStateLinksShortcutsTextAcc() }}</span>
    <Ui5LocalBusyIndicator v-if="busyIndicatorVisible" :size="state.busyIndicatorSize" />
    <div v-if="state.blocked" class="sapUiBlockLayer ui5-input-base-blocker" aria-hidden="true" />
    <Teleport to="body">
      <div
        v-if="messageVisible"
        :id="valueStateMessageId"
        ref="messageRef"
        class="sapMValueStateMessage"
        :class="[`sapMValueStateMessage${state.valueState}`, `sapMValueStateMessage${messagePosition.placement}`]"
        :style="messageStyle"
        role="presentation"
        @focusout="onValueStateMessageFocusOut"
        @keydown.capture="onValueStateMessageKeyDown"
        @click="onValueStateMessageClick"
      >
        <div class="sapMFT">
          <slot name="formattedValueStateText">
            {{ valueStateMessageText }}
          </slot>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
.sapMInputBase {
  position: relative;
}

.ui5-input-base-blocker {
  position: absolute;
  z-index: 6;
  inset: 0;
  background: transparent;
  cursor: not-allowed;
}

.sapMInputWithDescription {
  white-space: nowrap;
}

.sapMInputDescriptionWrapper {
  display: inline-flex;
}

.sapMInputDescriptionWrapper.sapMInputDescriptionAlignEnd {
  justify-content: flex-end;
}

.sapMInputDescriptionText {
  overflow: hidden;
  padding-inline-start: 0.5rem;
  color: var(--sapField_TextColor);
  font-family: var(--sapFontFamily);
  font-size: var(--sapFontSize);
  font-style: normal;
  font-weight: normal;
  line-height: normal;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.sapMInputBaseIcon.ui5-input-base-icon:hover {
  color: var(--ui5-input-icon-hover-color, inherit);
  background-color: var(--ui5-input-icon-hover-background, transparent);
}

.sapMInputBaseIcon.ui5-input-base-icon:active {
  color: var(--ui5-input-icon-active-color, inherit);
  background-color: var(--ui5-input-icon-active-background, transparent);
}
</style>
