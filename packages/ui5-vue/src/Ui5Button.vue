<script setup lang="ts">
import type { Ui5BadgeAnimationType, Ui5BadgeCustomData, Ui5BadgeParent } from './ui5BadgeCustomData'
import type { Ui5ButtonAssociationValue, Ui5ButtonEvent, Ui5ButtonEventHandler, Ui5ButtonFieldGroupControlHandle, Ui5ButtonProps, Ui5ButtonPublicApi, Ui5ButtonTooltip, Ui5ButtonType, Ui5ButtonValidateFieldGroupEvent, Ui5ButtonValidateFieldGroupHandler } from './ui5Button'
import type { Ui5ButtonMessageKey } from './ui5ButtonMessages'
import { computed, getCurrentInstance, nextTick, onBeforeUnmount, reactive, ref, shallowRef, toRaw, useAttrs, useId, watch } from 'vue'
import { getUi5ButtonMessage } from './ui5ButtonMessages'
import { ui5ButtonMetadata } from './ui5ButtonMetadata'
import { withUi5ControlBase } from './ui5ControlBase'
import { sapIconRegistry } from './ui5IconRegistry'
import { getUi5IconInfo } from './ui5IconTexts'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<Ui5ButtonProps>(), {
  id: undefined,
  text: '',
  type: 'Default',
  width: '',
  enabled: true,
  icon: '',
  iconFirst: true,
  activeIcon: null,
  iconDensityAware: true,
  textDirection: 'Inherit',
  ariaHasPopup: 'None',
  accessibleRole: 'Default',
  highlightAccKeysRef: false,
  accesskey: '',
  badgeStyle: 'Default',
  customData: () => [],
  tooltip: null,
  visible: true,
  busy: false,
  busyIndicatorDelay: 1000,
  busyIndicatorSize: 'Medium',
  blocked: false,
  fieldGroupIds: () => [],
  ariaLabel: '',
  ariaLabelledBy: () => [],
  ariaDescribedBy: () => [],
  tabIndex: undefined,
})

const emit = defineEmits<{
  'press': [event: Ui5ButtonEvent]
  'tap': [event: Ui5ButtonEvent]
  'update:text': [value: string]
  'update:type': [value: NonNullable<Ui5ButtonProps['type']>]
  'update:width': [value: string | null]
  'update:enabled': [value: boolean]
  'update:icon': [value: string]
  'update:iconFirst': [value: boolean]
  'update:activeIcon': [value: string | null]
  'update:iconDensityAware': [value: boolean]
  'update:textDirection': [value: Ui5ButtonProps['textDirection']]
  'update:ariaHasPopup': [value: Ui5ButtonProps['ariaHasPopup']]
  'update:accessibleRole': [value: Ui5ButtonProps['accessibleRole']]
  'update:highlightAccKeysRef': [value: boolean]
  'update:accesskey': [value: string]
  'update:badgeStyle': [value: Ui5ButtonProps['badgeStyle']]
  'update:customData': [value: unknown[]]
  'update:visible': [value: boolean]
  'update:blocked': [value: boolean]
  'update:busy': [value: boolean]
  'update:busyIndicatorDelay': [value: number]
  'update:busyIndicatorSize': [value: NonNullable<Ui5ButtonProps['busyIndicatorSize']>]
  'update:fieldGroupIds': [value: string[]]
  'validateFieldGroup': [fieldGroupIds: string[]]
}>()

const generatedId = useId()
const local = reactive({ ...props })
watch(() => ({ ...props }), value => Object.assign(local, value))
watch(() => local.text, (value) => {
  if (value)
    local.accesskey = value[0]!.toLowerCase()
}, { immediate: true })
watch(() => props.accesskey, value => local.accesskey = local.text ? local.text[0]!.toLowerCase() : value ?? '')
const button = ref<HTMLButtonElement | null>(null)
const customDataItems = shallowRef<unknown[]>([])
const badgeRevision = ref(0)
const badgeMinValue = ref(1)
const badgeMaxValue = ref(9999)
const badgeCustomData = shallowRef<Ui5BadgeCustomData>()
const controlId = computed(() => local.id || `ui5-button-${generatedId}`)
const fieldGroupIds = computed(() => [...(local.fieldGroupIds ?? [])])
const tooltipValue = computed(() => {
  const value = local.tooltip
  return value && typeof value === 'object' ? toRaw(value) : value ?? null
})
/** Button#_getAppliedIcon: the icon, else the type icon (Button#setType: Critical, Negative, Success, Neutral, Back, Up). */
const typeIconSrcs: Partial<Record<string, string>> = { Critical: 'sap-icon://alert', Negative: 'sap-icon://error', Success: 'sap-icon://sys-enter-2', Neutral: 'sap-icon://information', Back: 'sap-icon://nav-back', Up: 'sap-icon://nav-back' }
const appliedIconSrc = computed(() => local.icon || typeIconSrcs[local.type || ''] || '')
/** IconPool.getIconInfo(...).text, else the icon name (Button#_getTooltip / #getAccessibilityInfo). */
function appliedIconText() {
  const language = (typeof document !== 'undefined' ? document.documentElement.lang : '') || (typeof navigator !== 'undefined' ? navigator.language : '') || 'en'
  const info = getUi5IconInfo(appliedIconSrc.value, language)
  return info ? info.text || info.name : undefined
}
/** Button#_getTooltip: without tooltip and text, a font icon gives the tooltip (its semantic text, else its name). */
const tooltipAsString = computed(() => {
  if (typeof tooltipValue.value === 'string' && tooltipValue.value)
    return tooltipValue.value
  if (tooltipValue.value == null && !local.text) {
    const iconText = appliedIconText()
    if (iconText)
      return iconText
  }
  return typeof tooltipValue.value === 'string' ? tooltipValue.value : undefined
})
const tooltipText = computed(() => {
  const value = tooltipValue.value
  if (typeof value === 'string' || value == null)
    return value
  return value.getText?.()
})
const badgeValue = computed(() => formatBadgeValue(badgeRevision.value))
function formatBadgeValue(_revision: number) {
  const badge = badgeCustomData.value
  if (!badge || !badge.getVisible())
    return ''
  const rawValue = badge.getValue()
  const numericValue = Number.parseInt(rawValue)
  if (Number.isNaN(numericValue))
    return ''
  if (numericValue < badgeMinValue.value) {
    badge.setVisible(false)
    return ''
  }
  if (numericValue > badgeMaxValue.value && !rawValue.includes('+'))
    return badgeMaxValue.value < 1000 ? `${badgeMaxValue.value}+` : '999+'
  return rawValue
}
const badgeVisible = computed(() => Boolean(badgeCustomData.value?.getVisible() && badgeValue.value))
const badgeAnimationClass = computed(() => `sapMBadgeAnimationType${badgeCustomData.value?.getAnimation() ?? 'Full'}`)
const iconInfo = computed(() => local.icon?.startsWith('sap-icon://') ? sapIconRegistry[local.icon.slice('sap-icon://'.length)] : undefined)
const activeIconInfo = computed(() => local.activeIcon?.startsWith('sap-icon://') ? sapIconRegistry[local.activeIcon.slice('sap-icon://'.length)] : undefined)
const iconUrl = computed(() => local.icon && !local.icon.startsWith('sap-icon://') ? local.icon : undefined)
const activeIconUrl = computed(() => local.activeIcon && !local.activeIcon.startsWith('sap-icon://') ? local.activeIcon : undefined)
const navigationTypeIconInfo = computed(() => !local.icon && ['Back', 'Up'].includes(local.type || '') ? sapIconRegistry['nav-back'] : undefined)
const semanticTypeIconInfo = computed(() => {
  if (local.icon)
    return undefined
  const iconName: Record<string, string> = {
    Critical: 'alert',
    Negative: 'error',
    Success: 'sys-enter-2',
    Neutral: 'information',
  }
  const name = iconName[local.type || '']
  return name ? sapIconRegistry[name] : undefined
})
const iconIsPressed = ref(false)
const appliedIconInfo = computed(() => iconIsPressed.value && iconInfo.value && activeIconInfo.value ? activeIconInfo.value : iconInfo.value ?? semanticTypeIconInfo.value ?? navigationTypeIconInfo.value)
const appliedIconUrl = computed(() => iconIsPressed.value && iconUrl.value && activeIconUrl.value ? activeIconUrl.value : iconUrl.value)
const rootClasses = computed(() => [
  'sapMBtnBase',
  local.type !== 'Unstyled' && 'sapMBtn',
  !local.enabled && local.type !== 'Unstyled' && 'sapMBtnDisabled',
  local.enabled && ['Accept', 'Reject', 'Emphasized', 'Attention'].includes(local.type || '') && 'sapMBtnInverted',
])
const innerClasses = computed(() => [
  local.type !== 'Unstyled' && 'sapMBtnInner',
  local.enabled && 'sapMBtnHoverable',
  local.enabled && 'sapMFocusable',
  local.enabled && iconIsPressed.value && 'sapMBtnActive',
  local.text && 'sapMBtnText',
  (local.icon || semanticTypeIconInfo.value || navigationTypeIconInfo.value) && (local.iconFirst ? 'sapMBtnIconFirst' : 'sapMBtnIconLast'),
  ['Back', 'Up'].includes(local.type || '') && 'sapMBtnBack',
  local.type && local.type !== 'Unstyled' && `sapMBtn${local.type}`,
  badgeVisible.value && 'sapMBadge sapMBadgeTopRight',
  badgeVisible.value && badgeAnimationClass.value,
])
const ariaLabelledBy = computed(() => [...new Set(associationIds(local.ariaLabelledBy ?? []))].join(' ') || undefined)
/**
 * ButtonRenderer (native tooltip): the tooltip is also rendered as the "-tooltip" invisible text. An icon-only button is
 * labelled by its tooltip (aria-label) unless it has aria-labelledby, then the tooltip describes it like a text button.
 */
/** ButtonRenderer#generateAccProps: a button without text gets the icon-only accessibility props. */
const iconOnly = computed(() => !local.text)
const iconOnlyLabelled = computed(() => associationIds(local.ariaLabelledBy ?? []).length > 0 || Boolean(ariaLabelledBy.value))
const tooltipId = computed(() => tooltipAsString.value ? `${controlId.value}-tooltip` : undefined)
const ariaLabelValue = computed(() => local.ariaLabel || (iconOnly.value && tooltipAsString.value && !iconOnlyLabelled.value ? tooltipAsString.value : undefined))
/** ButtonRenderer mARIATextKeys: the static description of a semantic type (InvisibleText in the static area). */
const typeTextKeys: Partial<Record<string, Ui5ButtonMessageKey>> = { Accept: 'BUTTON_ARIA_TYPE_ACCEPT', Reject: 'BUTTON_ARIA_TYPE_REJECT', Attention: 'BUTTON_ARIA_TYPE_ATTENTION', Emphasized: 'BUTTON_ARIA_TYPE_EMPHASIZED', Critical: 'BUTTON_ARIA_TYPE_CRITICAL', Negative: 'BUTTON_ARIA_TYPE_NEGATIVE', Success: 'BUTTON_ARIA_TYPE_SUCCESS' }
const typeTextKey = computed(() => typeTextKeys[local.type || ''])
const attrs = useAttrs()
/** The layout data (read by containers such as the OverflowToolbar) is no DOM attribute. */
const buttonAttrs = computed(() => {
  const { layoutData: _layoutData, 'layout-data': _layoutDataKebab, ...rest } = attrs
  // ButtonRenderer writes disabled="disabled" (no aria-disabled, no tabindex) for a disabled button.
  return { ...rest, '^disabled': local.enabled ? undefined : 'disabled' }
})
const typeTextId = computed(() => typeTextKey.value ? `${controlId.value}-typeText` : undefined)
/** ButtonRenderer#getBadgeTextId: the static InvisibleText "-badge" while the badge shows a value. */
const badgeTextId = computed(() => badgeVisible.value ? `${controlId.value}-badge` : undefined)
/** Button#_updateBadgeInvisibleText */
const badgeText = computed(() => {
  const value = String(badgeValue.value ?? '').trim()
  if (props._badgeText)
    return props._badgeText(value)
  const plus = value.indexOf('+')
  if (plus !== -1)
    return getUi5ButtonMessage('BUTTON_BADGE_MORE_THAN_ITEMS', value.slice(0, plus))
  if (!value)
    return ''
  return getUi5ButtonMessage(value === '1' ? 'BUTTON_BADGE_ONE_ITEM' : 'BUTTON_BADGE_MANY_ITEMS', value)
})
/**
 * Button#_determineSelfReferencePresence / #_determineAccessibilityType with ButtonRenderer#generateTextButtonAccProps:
 * a text button with labels (own aria-labelledby, or a parent with enhanceAccessibilityState such as the Toolbar) adds its
 * own content to aria-labelledby; a semantic type adds its type text (and the tooltip) to aria-describedby.
 */
const selfReference = computed(() => {
  const labels = associationIds(local.ariaLabelledBy ?? [])
  return !iconOnly.value && Boolean(local.text) && !labels.includes(controlId.value)
    && (labels.length > 0 || typeof props.managedParent?.enhanceAccessibilityState === 'function' || badgeVisible.value)
})
const textAccessibility = computed(() => {
  const labelled = associationIds(local.ariaLabelledBy ?? []).length > 0 || selfReference.value
  const described = associationIds(local.ariaDescribedBy ?? []).length > 0 || (local.type || 'Default') !== 'Default' || badgeVisible.value
  return { labelled, described }
})
const ariaLabelledByValue = computed(() => {
  if (iconOnly.value || !selfReference.value)
    return ariaLabelledBy.value
  return [...new Set([...associationIds(local.ariaLabelledBy ?? []), `${controlId.value}-content`])].join(' ')
})
const ariaDescribedBy = computed(() => {
  const own = associationIds(local.ariaDescribedBy ?? [])
  if (iconOnly.value) {
    // ButtonRenderer#generateIconOnlyButtonAccProps: Labelled / Combined add the tooltip, Described / Combined the type text.
    const described = own.length > 0 || (local.type || 'Default') !== 'Default' || badgeVisible.value
    const extra = [iconOnlyLabelled.value ? tooltipId.value : undefined, described ? typeTextId.value : undefined, described ? badgeTextId.value : undefined]
    return [...new Set([...own, ...extra.filter((value): value is string => Boolean(value))])].join(' ') || undefined
  }
  const extra = textAccessibility.value.described ? [tooltipId.value, typeTextId.value, badgeTextId.value] : [tooltipId.value]
  return [...new Set([...own, ...extra.filter((value): value is string => Boolean(value))])].join(' ') || undefined
})
const ariaHasPopup = computed((): 'dialog' | 'grid' | 'listbox' | 'menu' | 'tree' | true | undefined => {
  switch (local.ariaHasPopup) {
    case 'Dialog': return 'dialog'
    case 'Grid': return 'grid'
    case 'Listbox': return 'listbox'
    case 'Menu': return 'menu'
    case 'Tree': return 'tree'
    case 'True': return true
    default: return undefined
  }
})
const buttonStyle = computed(() => local.width ? { width: local.width, minWidth: local.icon && local.text ? '4rem' : '2.25rem' } : undefined)

let publicApi: Ui5ButtonPublicApi
const eventListeners: Array<{ type: 'press' | 'tap', handler: Ui5ButtonEventHandler, listener?: unknown, data?: unknown }> = []
const fieldGroupEventListeners: Array<{ handler: Ui5ButtonValidateFieldGroupHandler, listener?: unknown, data?: unknown }> = []

function makeEvent(type: 'press' | 'tap'): Ui5ButtonEvent {
  const parameters = Object.freeze({}) as Readonly<Record<string, never>>
  return {
    type,
    target: publicApi,
    parameters,
    getId: () => type,
    getSource: () => publicApi,
    getParameter: () => undefined,
    getParameters: () => parameters,
  }
}

function fireEvent(type: 'press' | 'tap') {
  if (!local.enabled || local.busy || local.blocked || !local.visible)
    return publicApi
  const event = makeEvent(type)
  for (const registration of [...eventListeners].filter(registration => registration.type === type))
    registration.handler.call(registration.listener, event, registration.data)
  if (type === 'press')
    emit('press', event)
  else
    emit('tap', event)
  return publicApi
}

function firePress() {
  return fireEvent('press')
}

function fireTap() {
  return fireEvent('tap')
}

function makeValidateFieldGroupEvent(ids: string[]): Ui5ButtonValidateFieldGroupEvent {
  const fieldGroupIds = Object.freeze([...ids])
  const parameters = Object.freeze({ fieldGroupIds })
  return {
    type: 'validateFieldGroup',
    target: publicApi,
    parameters,
    getId: () => 'validateFieldGroup',
    getSource: () => publicApi,
    getParameter: () => fieldGroupIds,
    getParameters: () => parameters,
  }
}

function triggerValidateFieldGroup(ids: string[]) {
  const fieldGroupIds = [...ids]
  const event = makeValidateFieldGroupEvent(fieldGroupIds)
  for (const registration of [...fieldGroupEventListeners])
    registration.handler.call(registration.listener, event, registration.data)
  emit('validateFieldGroup', fieldGroupIds)
}

function checkFieldGroupIds(ids?: string | string[]) {
  const expected = typeof ids === 'string' ? (ids ? ids.split(',') : []) : ids
  if (Array.isArray(expected))
    return expected.every(id => fieldGroupIds.value.includes(id))
  return fieldGroupIds.value.length > 0
}

function getControlsByFieldGroupId(ids?: string | string[]): Ui5ButtonFieldGroupControlHandle[] {
  const expected = typeof ids === 'string' ? (ids ? ids.split(',') : []) : ids
  const descendants = button.value?.querySelectorAll<HTMLElement>('[data-ui5-field-group-ids]') ?? []
  return [...descendants].flatMap((element) => {
    const getFieldGroupIds = () => element.dataset.ui5FieldGroupIds?.split(',') ?? []
    const check = (value?: string | string[]) => {
      const groups = typeof value === 'string' ? (value ? value.split(',') : []) : value
      if (Array.isArray(groups))
        return groups.every(group => getFieldGroupIds().includes(group))
      return getFieldGroupIds().length > 0
    }
    if (Array.isArray(expected) && !check(expected))
      return []
    return [{ getId: () => element.id, getDomRef: () => element, getFieldGroupIds, checkFieldGroupIds: check }]
  })
}

function attachValidateFieldGroup(...args: [Ui5ButtonValidateFieldGroupHandler, unknown?] | [unknown, Ui5ButtonValidateFieldGroupHandler, unknown?]) {
  const [dataOrHandler, handlerOrListener, listener] = args
  const handler = typeof dataOrHandler === 'function' ? dataOrHandler as Ui5ButtonValidateFieldGroupHandler : handlerOrListener as Ui5ButtonValidateFieldGroupHandler
  const data = typeof dataOrHandler === 'function' ? undefined : dataOrHandler
  const actualListener = typeof dataOrHandler === 'function' ? handlerOrListener : listener
  const existing = fieldGroupEventListeners.find(entry => entry.handler === handler && entry.listener === actualListener)
  if (!existing)
    fieldGroupEventListeners.push({ handler, listener: actualListener, data })
  return publicApi
}

function detachValidateFieldGroup(handler: Ui5ButtonValidateFieldGroupHandler, listener?: unknown) {
  const index = fieldGroupEventListeners.findIndex(entry => entry.handler === handler && entry.listener === listener)
  if (index >= 0)
    fieldGroupEventListeners.splice(index, 1)
  return publicApi
}

function fireValidateFieldGroup(parameters: { fieldGroupIds: string[] }) {
  triggerValidateFieldGroup(parameters.fieldGroupIds)
  return publicApi
}

function getTooltip(): Ui5ButtonTooltip {
  return tooltipValue.value
}

function setTooltip(value: Ui5ButtonTooltip) {
  local.tooltip = value
  return publicApi
}

function getTooltipAsString() {
  return tooltipAsString.value
}

function getTooltipText() {
  return tooltipText.value
}

function destroyTooltip() {
  const tooltip = getTooltip()
  if (tooltip && typeof tooltip === 'object')
    tooltip.destroy?.()
  return setTooltip(null)
}

function onFocusout(event: FocusEvent) {
  const groups = fieldGroupIds.value
  if (!groups.length)
    return
  const target = event.relatedTarget instanceof Element
    ? event.relatedTarget.closest<HTMLElement>('[data-ui5-field-group-ids]')
    : null
  const targetGroups = target?.dataset.ui5FieldGroupIds?.split(',') ?? []
  const leavingGroups = groups.filter(group => !targetGroups.includes(group))
  if (leavingGroups.length)
    triggerValidateFieldGroup(leavingGroups)
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Enter' && !event.ctrlKey && !event.metaKey && !event.altKey && !event.shiftKey && fieldGroupIds.value.length)
    triggerValidateFieldGroup(fieldGroupIds.value)
}

function getProperty<Name extends keyof Ui5ButtonProps>(name: Name) {
  if (name === 'accesskey' && local.text)
    return local.text[0]!.toLowerCase() as Ui5ButtonProps[Name]
  // UI5 resolves an unset property with a null metadata default to its type default (URI -> '').
  const value = local[name]
  return (value ?? (ui5ButtonMetadata.getPropertyDefaults() as Record<string, unknown>)[name] ?? value) as Ui5ButtonProps[Name]
}

function setProperty<Name extends keyof Ui5ButtonProps>(name: Name, value: Ui5ButtonProps[Name]) {
  if (name === 'accesskey' && local.text)
    value = local.text[0]!.toLowerCase() as Ui5ButtonProps[Name]
  if (Object.is(local[name], value))
    return publicApi
  const propertyValues = local as Record<keyof Ui5ButtonProps, unknown>
  propertyValues[name] = value
  switch (name) {
    case 'text':
      emit('update:text', value as string)
      break
    case 'type':
      emit('update:type', value as NonNullable<Ui5ButtonProps['type']>)
      break
    case 'width':
      emit('update:width', value as string | null)
      break
    case 'enabled':
      emit('update:enabled', value as boolean)
      break
    case 'icon':
      emit('update:icon', value as string)
      break
    case 'iconFirst':
      emit('update:iconFirst', value as boolean)
      break
    case 'activeIcon':
      emit('update:activeIcon', value as string | null)
      break
    case 'iconDensityAware':
      emit('update:iconDensityAware', value as boolean)
      break
    case 'textDirection':
      emit('update:textDirection', value as Ui5ButtonProps['textDirection'])
      break
    case 'ariaHasPopup':
      emit('update:ariaHasPopup', value as Ui5ButtonProps['ariaHasPopup'])
      break
    case 'accessibleRole':
      emit('update:accessibleRole', value as Ui5ButtonProps['accessibleRole'])
      break
    case 'highlightAccKeysRef':
      emit('update:highlightAccKeysRef', value as boolean)
      break
    case 'accesskey':
      emit('update:accesskey', value as string)
      break
    case 'badgeStyle':
      emit('update:badgeStyle', value as Ui5ButtonProps['badgeStyle'])
      break
    case 'visible':
      emit('update:visible', value as boolean)
      break
    case 'blocked':
      emit('update:blocked', value as boolean)
      break
    case 'busy':
      emit('update:busy', value as boolean)
      break
    case 'busyIndicatorDelay':
      emit('update:busyIndicatorDelay', value as number)
      break
    case 'busyIndicatorSize':
      emit('update:busyIndicatorSize', value as NonNullable<Ui5ButtonProps['busyIndicatorSize']>)
      break
    case 'fieldGroupIds':
      emit('update:fieldGroupIds', value as string[])
      break
  }
  return publicApi
}

function associationIds(value: readonly Ui5ButtonAssociationValue[] | undefined) {
  return (value ?? []).map(item => typeof item === 'string' ? item : item.getId())
}

const badgeSubscriptions = new Map<object, () => void>()
function isBadgeCustomData(value: unknown): value is Ui5BadgeCustomData {
  if (!value || typeof value !== 'object')
    return false
  const candidate = value as Partial<Ui5BadgeCustomData>
  return typeof candidate.isA === 'function'
    ? candidate.isA('sap.m.BadgeCustomData')
    : typeof candidate.getKey === 'function' && candidate.getKey() === 'badge'
      && typeof candidate.getValue === 'function'
      && typeof candidate.getVisible === 'function'
      && typeof candidate.getAnimation === 'function'
}

function setCustomDataParent(value: unknown, parent: Ui5BadgeParent | null) {
  if (!isBadgeCustomData(value))
    return
  value.setParent(parent)
  if (parent) {
    const unsubscribe = value.onChange(() => {
      badgeRevision.value++
    })
    badgeSubscriptions.get(value)?.()
    badgeSubscriptions.set(value, unsubscribe)
  }
  else {
    badgeSubscriptions.get(value)?.()
    badgeSubscriptions.delete(value)
  }
}

function refreshBadgeVisibility(value: string) {
  const numericValue = Number.parseInt(value)
  const badge = badgeCustomData.value
  if (badge && !Number.isNaN(numericValue))
    badge.setVisible(numericValue >= badgeMinValue.value)
}
function updateBadgeValue(value: string) {
  const indicator = button.value?.querySelector<HTMLElement>('.sapMBadgeIndicator')
  indicator?.classList.remove('sapMBadgeAnimationUpdate')
  refreshBadgeVisibility(value)
  badgeRevision.value++
  void nextTick(() => {
    const updatedIndicator = button.value?.querySelector<HTMLElement>('.sapMBadgeIndicator')
    if (!updatedIndicator)
      return
    void updatedIndicator.offsetWidth
    updatedIndicator.classList.add('sapMBadgeAnimationUpdate')
  })
}
function updateBadgeVisibility(_visible: boolean) {
  badgeRevision.value++
}
function updateBadgeAnimation(_animation: Ui5BadgeAnimationType) {
  badgeRevision.value++
}
const badgeParent = { updateBadgeValue, updateBadgeVisibility, updateBadgeAnimation }

function syncCustomData(values: unknown[]) {
  for (const entry of customDataItems.value)
    setCustomDataParent(entry, null)
  const badge = values.find(isBadgeCustomData)
  const next = badge ? [...values.filter(value => !isBadgeCustomData(value)), badge] : [...values]
  customDataItems.value = next
  badgeCustomData.value = badge as Ui5BadgeCustomData | undefined
  for (const entry of next)
    setCustomDataParent(entry, badgeParent)
  badgeRevision.value++
  if (badge)
    refreshBadgeVisibility(badge.getValue())
}

watch(() => props.customData, value => syncCustomData(value ?? []), { immediate: true })
onBeforeUnmount(() => {
  for (const entry of customDataItems.value)
    setCustomDataParent(entry, null)
})

function getCustomData() {
  return [...customDataItems.value]
}
function addCustomData(value: unknown) {
  const next = customDataItems.value.filter(entry => !isBadgeCustomData(value) || !isBadgeCustomData(entry))
  next.push(value)
  syncCustomData(next)
  emit('update:customData', getCustomData())
  return publicApi
}
function insertCustomData(value: unknown, index: number) {
  const next = customDataItems.value.filter(entry => !isBadgeCustomData(value) || !isBadgeCustomData(entry))
  next.splice(Math.max(0, Math.min(index, next.length)), 0, value)
  syncCustomData(next)
  emit('update:customData', getCustomData())
  return publicApi
}
function removeCustomData(valueOrIndex: unknown | number) {
  const index = typeof valueOrIndex === 'number'
    ? valueOrIndex
    : customDataItems.value.findIndex((value) => {
        if (value === valueOrIndex)
          return true
        return Boolean(value && typeof value === 'object' && 'getId' in value && typeof value.getId === 'function' && value.getId() === valueOrIndex)
      })
  if (index < 0 || index >= customDataItems.value.length)
    return null
  const next = [...customDataItems.value]
  const [removed] = next.splice(index, 1)
  syncCustomData(next)
  emit('update:customData', getCustomData())
  return removed ?? null
}
function removeAllCustomData() {
  const removed = [...customDataItems.value]
  syncCustomData([])
  emit('update:customData', [])
  return removed
}
function destroyCustomData() {
  removeAllCustomData()
  return publicApi
}
function indexOfCustomData(value: unknown) {
  return customDataItems.value.indexOf(value)
}
function setBadgeMinValue(value: number) {
  if (Number.isInteger(value) && value >= 1 && value <= badgeMaxValue.value)
    badgeMinValue.value = value
  const badge = badgeCustomData.value
  if (badge)
    refreshBadgeVisibility(badge.getValue())
  badgeRevision.value++
  return publicApi
}
function setBadgeMaxValue(value: number) {
  if (Number.isInteger(value) && value >= badgeMinValue.value && value <= 9999)
    badgeMaxValue.value = value
  badgeRevision.value++
  return publicApi
}

function getAssociation(property: 'ariaLabelledBy' | 'ariaDescribedBy') {
  return associationIds(local[property])
}

function addAssociation(property: 'ariaLabelledBy' | 'ariaDescribedBy', value: Ui5ButtonAssociationValue) {
  const id = associationIds([value])[0]
  const current = getAssociation(property)
  if (id && !current.includes(id))
    local[property] = [...current, id]
  return publicApi
}

function removeAssociation(property: 'ariaLabelledBy' | 'ariaDescribedBy', value: Ui5ButtonAssociationValue | number) {
  const current = getAssociation(property)
  const id = typeof value === 'number' ? current[value] : associationIds([value])[0]
  if (!id || !current.includes(id))
    return null
  local[property] = current.filter(entry => entry !== id)
  return id
}

function removeAllAssociations(property: 'ariaLabelledBy' | 'ariaDescribedBy') {
  const current = getAssociation(property)
  local[property] = []
  return current
}

function attachEvent(type: 'press' | 'tap', ...args: [Ui5ButtonEventHandler, unknown?] | [unknown, Ui5ButtonEventHandler, unknown?]) {
  const [dataOrHandler, handlerOrListener, listener] = args
  const handler = typeof dataOrHandler === 'function' ? dataOrHandler as Ui5ButtonEventHandler : handlerOrListener as Ui5ButtonEventHandler
  const data = typeof dataOrHandler === 'function' ? undefined : dataOrHandler
  const listenerValue = typeof dataOrHandler === 'function' ? handlerOrListener : listener
  eventListeners.push({ type, handler, listener: listenerValue, data })
  return publicApi
}

function attachPress(...args: [Ui5ButtonEventHandler, unknown?] | [unknown, Ui5ButtonEventHandler, unknown?]) {
  return attachEvent('press', ...args)
}

function attachTap(...args: [Ui5ButtonEventHandler, unknown?] | [unknown, Ui5ButtonEventHandler, unknown?]) {
  return attachEvent('tap', ...args)
}

function detachEvent(type: 'press' | 'tap', handler: Ui5ButtonEventHandler, listener?: unknown) {
  const index = eventListeners.findIndex(item => item.type === type && item.handler === handler && item.listener === listener)
  if (index >= 0)
    eventListeners.splice(index, 1)
  return publicApi
}

publicApi = {
  getId: () => controlId.value,
  getDomRef: () => button.value,
  getFocusDomRef: () => button.value,
  getMetadata: () => ui5ButtonMetadata,
  isA: (typeName: string | string[]) => ui5ButtonMetadata.isA(typeName),
  _getToolbarInteractive: () => true,
  toString: () => `Element ${ui5ButtonMetadata.getName()}#${controlId.value}`,
  getAccessibilityInfo: () => ({
    role: local.accessibleRole === 'Link' ? 'link' : 'button',
    type: 'Button',
    description: local.ariaLabel || [local.text, tooltipText.value].filter(Boolean).join(' ') || appliedIconText() || '',
    focusable: Boolean(local.enabled && local.visible),
    enabled: Boolean(local.enabled && !local.blocked && !local.busy),
  }),
  focus: () => button.value?.focus(),
  getTooltip,
  setTooltip,
  getTooltip_AsString: getTooltipAsString,
  getTooltip_Text: getTooltipText,
  destroyTooltip,
  checkFieldGroupIds,
  getControlsByFieldGroupId,
  getControlsByFieldGroup: getControlsByFieldGroupId,
  triggerValidateFieldGroup,
  attachValidateFieldGroup: attachValidateFieldGroup as Ui5ButtonPublicApi['attachValidateFieldGroup'],
  detachValidateFieldGroup,
  fireValidateFieldGroup,
  getProperty,
  setProperty,
  getCustomData,
  addCustomData,
  insertCustomData,
  removeCustomData,
  removeAllCustomData,
  destroyCustomData,
  indexOfCustomData,
  getBadgeCustomData: () => badgeCustomData.value,
  removeBadgeCustomData: () => {
    const badge = badgeCustomData.value
    return badge ? removeCustomData(customDataItems.value.indexOf(badge)) : null
  },
  setBadgeMinValue,
  setBadgeMaxValue,
  getText: () => local.text || '',
  setText: (value: string) => setProperty('text', value),
  getType: () => local.type || 'Default',
  setType: (value: Ui5ButtonType) => setProperty('type', value),
  getWidth: () => local.width ?? '',
  setWidth: (value: string | null) => setProperty('width', value),
  getEnabled: () => local.enabled ?? true,
  setEnabled: (value: boolean) => setProperty('enabled', value),
  getIcon: () => local.icon || '',
  setIcon: (value: string) => setProperty('icon', value),
  getIconFirst: () => local.iconFirst ?? true,
  setIconFirst: (value: boolean) => setProperty('iconFirst', value),
  getAriaLabelledBy: () => getAssociation('ariaLabelledBy'),
  addAriaLabelledBy: (value: Ui5ButtonAssociationValue) => addAssociation('ariaLabelledBy', value),
  removeAriaLabelledBy: (value: Ui5ButtonAssociationValue | number) => removeAssociation('ariaLabelledBy', value),
  removeAllAriaLabelledBy: () => removeAllAssociations('ariaLabelledBy'),
  getAriaDescribedBy: () => getAssociation('ariaDescribedBy'),
  addAriaDescribedBy: (value: Ui5ButtonAssociationValue) => addAssociation('ariaDescribedBy', value),
  removeAriaDescribedBy: (value: Ui5ButtonAssociationValue | number) => removeAssociation('ariaDescribedBy', value),
  removeAllAriaDescribedBy: () => removeAllAssociations('ariaDescribedBy'),
  firePress,
  fireTap,
  attachPress: attachPress as Ui5ButtonPublicApi['attachPress'],
  detachPress: (handler: Ui5ButtonEventHandler, listener?: unknown) => detachEvent('press', handler, listener),
  attachTap: attachTap as Ui5ButtonPublicApi['attachTap'],
  detachTap: (handler: Ui5ButtonEventHandler, listener?: unknown) => detachEvent('tap', handler, listener),
} as unknown as Ui5ButtonPublicApi

const methods = publicApi as unknown as Record<string, (...args: unknown[]) => unknown>
for (const propertyName of Object.keys(ui5ButtonMetadata.getAllProperties())) {
  const suffix = `${propertyName[0]!.toUpperCase()}${propertyName.slice(1)}`
  const getterName = `get${suffix}`
  const setterName = `set${suffix}`
  if (!methods[getterName])
    methods[getterName] = () => getProperty(propertyName as keyof Ui5ButtonProps)
  if (!methods[setterName])
    methods[setterName] = (value: unknown) => setProperty(propertyName as keyof Ui5ButtonProps, value as never)
}
methods.isBusy = () => local.busy ?? false

defineExpose(withUi5ControlBase(publicApi, ui5ButtonMetadata, { instance: getCurrentInstance() }))

function onClick(event: MouseEvent) {
  if (event.detail > 0)
    fireTap()
  firePress()
}
</script>

<template>
  <button
    v-if="local.visible"
    :id="controlId"
    ref="button"
    v-bind="buttonAttrs"
    :class="rootClasses"
    :style="buttonStyle"
    type="button"
    :data-ui5-accesskey="local.accesskey"
    :title="tooltipAsString || undefined"
    :tabindex="local.tabIndex"
    :role="local.accessibleRole === 'Link' ? 'link' : undefined"
    :aria-label="ariaLabelValue"
    :aria-labelledby="props._suppressAriaReferences ? undefined : ariaLabelledByValue"
    :aria-describedby="props._suppressAriaReferences ? undefined : ariaDescribedBy"
    :aria-haspopup="ariaHasPopup"
    :aria-busy="local.busy ? 'true' : undefined"
    :data-ui5-field-group-ids="fieldGroupIds.length ? fieldGroupIds.join(',') : undefined"
    @focusout="onFocusout"
    @keydown="onKeydown"
    @pointerdown="iconIsPressed = true"
    @pointerup="iconIsPressed = false"
    @pointercancel="iconIsPressed = false"
    @pointerleave="iconIsPressed = false"
    @blur="iconIsPressed = false"
    @click="onClick"
  >
    <span :id="`${controlId}-inner`" :class="innerClasses">
      <span v-if="navigationTypeIconInfo" class="sapUiIcon sapMBtnIcon sapMBtnIconLeft" :class="{ sapUiIconMirrorInRTL: !navigationTypeIconInfo.suppressMirroring }" :style="{ fontFamily: 'SAP-icons' }" :data-sap-ui-icon-content="navigationTypeIconInfo.content" aria-hidden="true" />
      <template v-if="local.iconFirst && (local.icon || semanticTypeIconInfo)">
        <img v-if="appliedIconUrl" :id="`${controlId}-img`" role="presentation" aria-hidden="true" class="sapMImg sapMBtnCustomIcon sapMBtnIcon sapMBtnIconLeft" :src="appliedIconUrl" alt="">
        <span v-else-if="appliedIconInfo" :id="`${controlId}-img`" role="presentation" class="sapUiIcon sapMBtnCustomIcon sapMBtnIcon sapMBtnIconLeft" :class="{ sapUiIconMirrorInRTL: !appliedIconInfo.suppressMirroring }" :style="{ fontFamily: 'SAP-icons' }" :data-sap-ui-icon-content="appliedIconInfo.content" aria-hidden="true" />
      </template>
      <span v-if="local.text" :id="`${controlId}-content`" class="sapMBtnContent" :class="{ sapUiAccKeysHighlighDom: local.highlightAccKeysRef }" :dir="local.textDirection === 'Inherit' ? undefined : local.textDirection?.toLowerCase()">
        <bdi v-if="local.textDirection === 'Inherit'" :id="`${controlId}-BDI-content`">{{ local.text }}</bdi>
        <template v-else>{{ local.text }}</template>
      </span>
      <template v-if="!local.iconFirst && (local.icon || semanticTypeIconInfo)">
        <img v-if="appliedIconUrl" :id="`${controlId}-img`" role="presentation" aria-hidden="true" class="sapMImg sapMBtnCustomIcon sapMBtnIcon sapMBtnIconRight" :src="appliedIconUrl" alt="">
        <span v-else-if="appliedIconInfo" :id="`${controlId}-img`" role="presentation" class="sapUiIcon sapMBtnCustomIcon sapMBtnIcon sapMBtnIconRight" :class="{ sapUiIconMirrorInRTL: !appliedIconInfo.suppressMirroring }" :style="{ fontFamily: 'SAP-icons' }" :data-sap-ui-icon-content="appliedIconInfo.content" aria-hidden="true" />
      </template>
      <div v-if="badgeVisible" :id="`${controlId}-sapMBadge`" class="sapMBadgeIndicator sapMBadgeAnimationAdd" :class="`sapMBadge${local.badgeStyle}`" :data-badge="badgeValue" />
    </span>
    <span v-if="tooltipId" :id="tooltipId" class="sapUiInvisibleText">{{ tooltipAsString }}</span>
    <Teleport v-if="typeTextId && ariaDescribedBy?.split(' ').includes(typeTextId)" to="body">
      <span :id="typeTextId" class="sapUiInvisibleText" aria-hidden="true">{{ getUi5ButtonMessage(typeTextKey!) }}</span>
    </Teleport>
    <Teleport v-if="badgeTextId" to="body">
      <span :id="badgeTextId" class="sapUiInvisibleText" aria-hidden="true">{{ badgeText }}</span>
    </Teleport>
  </button>
  <!-- RenderManager: an invisible control leaves its placeholder. -->
  <span v-else :id="`sap-ui-invisible-${controlId}`" :data-sap-ui="`sap-ui-invisible-${controlId}`" class="sapUiHiddenPlaceholder" aria-hidden="true" />
</template>
