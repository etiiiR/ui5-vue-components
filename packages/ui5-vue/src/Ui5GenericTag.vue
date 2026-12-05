<script setup lang="ts">
import type { Ui5ElementTooltip } from './ui5ElementTooltip'
import type { Ui5GenericTagAccessibilityInfo, Ui5GenericTagAssociationValue, Ui5GenericTagBusyIndicatorSize, Ui5GenericTagEvent, Ui5GenericTagEventHandler, Ui5GenericTagPressEvent, Ui5GenericTagProperty, Ui5GenericTagProps, Ui5GenericTagPublicApi, Ui5GenericTagStatus } from './ui5GenericTag'
import type { Ui5ObjectStatusMessageKey } from './ui5ObjectStatusLocaleData'
import { useUi5LocaleLanguage } from '@ui5-vue/core/ui5Locale'
import { useUi5Messages } from '@ui5-vue/core/ui5Messages'
import { computed, getCurrentInstance, onBeforeUnmount, onMounted, ref, shallowRef, toRaw, useId, watch } from 'vue'
import { withUi5ControlBase } from './ui5ControlBase'
import { createUi5ControlStyleClassApi } from './ui5ControlStyleClassApi'
import { getTooltipAsString, getTooltipText } from './ui5ElementTooltip'
import { ui5GenericTagMessages } from './ui5GenericTagMessages'
import { ui5GenericTagMetadata } from './ui5GenericTagMetadata'
import { sapIconRegistry } from './ui5IconRegistry'
import Ui5LocalBusyIndicator from './Ui5LocalBusyIndicator.vue'
import { useUi5LocalBusyIndicatorTexts } from './ui5LocalBusyIndicatorMessages'
import Ui5ObjectNumber from './Ui5ObjectNumber.vue'
import { getUi5SapMMessage } from './ui5ObjectStatusLocale'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<Ui5GenericTagProps>(), {
  id: undefined,
  visible: true,
  blocked: false,
  busy: false,
  busyIndicatorDelay: 1000,
  busyIndicatorSize: 'Medium',
  text: '',
  status: 'None',
  design: 'Full',
  valueState: 'None',
  ariaLabelledBy: () => [],
  fieldHelpDisplay: null,
  fieldGroupIds: () => [],
  tooltip: null,
})

const emit = defineEmits<{
  'update:text': [value: string]
  'update:visible': [value: boolean]
  'update:blocked': [value: boolean]
  'update:busy': [value: boolean]
  'update:busyIndicatorDelay': [value: number]
  'update:busyIndicatorSize': [value: Ui5GenericTagBusyIndicatorSize]
  'update:status': [value: Ui5GenericTagProps['status']]
  'update:design': [value: Ui5GenericTagProps['design']]
  'update:valueState': [value: Ui5GenericTagProps['valueState']]
  'update:value': [value: unknown]
  'update:ariaLabelledBy': [value: string[]]
  'update:fieldHelpDisplay': [value: Ui5GenericTagAssociationValue | null]
  'update:fieldGroupIds': [value: string[]]
  'update:tooltip': [value: Ui5ElementTooltip]
  'press': [event: Ui5GenericTagPressEvent]
  'validateFieldGroup': [event: Ui5GenericTagEvent]
}>()

const { label: busyLabel, valueText: busyValueText } = useUi5LocalBusyIndicatorTexts()

const messages = useUi5Messages(ui5GenericTagMessages)
const generatedId = useId()
const instance = getCurrentInstance()
const root = ref<HTMLElement | null>(null)
const busyIndicatorVisible = ref(false)
const destroyStarted = ref(false)
const destroyed = ref(false)
const textSelectionAllowed = ref(false)
const values = ref({ ...props, value: props.value ?? null, ariaLabelledBy: props.ariaLabelledBy.map(associationId), fieldGroupIds: [...props.fieldGroupIds] })
const tooltipValue = shallowRef<Ui5ElementTooltip>(toRawTooltip(props.tooltip ?? null))
const listeners = new Set<(event: Ui5GenericTagPressEvent) => void>()
interface EventRegistration {
  handler: Ui5GenericTagEventHandler
  data: unknown
  listener: unknown
  once: boolean
  originalHandler: Ui5GenericTagEventHandler
  originalListener: unknown
}
const eventListeners = new Map<string, EventRegistration[]>()
const initializedAssociations = new Set<string>()
const valueRevision = ref(0)
const active = ref(false)
let busyIndicatorTimer: ReturnType<typeof setTimeout> | undefined
const localeLanguage = useUi5LocaleLanguage()
const styleClasses = ref<string[]>([])
let spacePressed = false
let shouldInterruptSpace = false
let blockLayerOriginalPosition: string | null = null
let publicApi!: Ui5GenericTagPublicApi
let subscribedValue: object | null = null
watch(() => ({ ...props, ariaLabelledBy: props.ariaLabelledBy.map(associationId) }), (value) => {
  const rawTooltip = toRawTooltip(value.tooltip ?? null)
  if (toRaw(value.value) !== toRaw(values.value.value))
    setValue(value.value ?? null, false)
  values.value = { ...value, value: values.value.value, tooltip: getTooltipAsString(rawTooltip) ?? null, fieldGroupIds: [...value.fieldGroupIds] }
  tooltipValue.value = rawTooltip
})
watch(() => [values.value.busy, values.value.busyIndicatorDelay] as const, ([busy, delay]) => {
  if (busyIndicatorTimer) {
    clearTimeout(busyIndicatorTimer)
    busyIndicatorTimer = undefined
  }
  if (!busy) {
    busyIndicatorVisible.value = false
    return
  }
  if (busyIndicatorVisible.value)
    return
  if (delay <= 0) {
    busyIndicatorVisible.value = true
    return
  }
  busyIndicatorTimer = setTimeout(() => {
    busyIndicatorTimer = undefined
    if (values.value.busy)
      busyIndicatorVisible.value = true
  }, delay)
}, { immediate: true })
watch([() => values.value.blocked, busyIndicatorVisible], syncBlockLayerPosition, { flush: 'post' })
function toRawTooltip(value: Ui5ElementTooltip): Ui5ElementTooltip {
  return value && typeof value === 'object' ? toRaw(value) : value
}
const tooltipText = computed(() => getTooltipText(tooltipValue.value) || '')

const id = computed(() => values.value.id || `ui5-generic-tag-${generatedId}`)
const statusIcon = computed(() => {
  const icons: Record<Ui5GenericTagStatus, string> = { None: '', Error: 'error', Warning: 'alert', Success: 'sys-enter-2', Information: 'information' }
  return icons[values.value.status ?? 'None']
})
const iconInfo = computed(() => statusIcon.value ? sapIconRegistry[statusIcon.value] : undefined)
const showStatusIcon = computed(() => values.value.design !== 'StatusIconHidden' && values.value.status !== 'None')
const statusDescription = computed(() => {
  const status = values.value.status ?? 'None'
  return status === 'None' ? '' : getUi5SapMMessage(localeLanguage.value, `GENERICTAG_ARIA_VALUE_STATE_${status.toUpperCase()}` as Ui5ObjectStatusMessageKey)
})
const roleDescription = computed(() => getUi5SapMMessage(localeLanguage.value, 'GENERICTAG_ROLEDESCRIPTION'))
const valueId = computed(() => {
  const value = values.value.value as { getId?: () => string, id?: string } | null
  return value?.getId?.() ?? value?.id ?? `${id.value}-value`
})
const valueObjectNumberKeys = ['number', 'unit', 'emphasized', 'state', 'textDirection', 'textAlign', 'active', 'inverted', 'emptyIndicatorMode'] as const
const valueProps = computed(() => {
  void valueRevision.value
  const value = values.value.value as Record<string, unknown> | null
  const props: Record<string, unknown> = { id: valueId.value }
  if (!value)
    return props
  for (const key of valueObjectNumberKeys) {
    const getter = value[`get${key[0]!.toUpperCase()}${key.slice(1)}`]
    const resolved = typeof getter === 'function' ? (getter as () => unknown).call(value) : value[key]
    if (resolved !== undefined)
      props[key] = resolved
  }
  if (props.unit == null) {
    const numberUnit = typeof value.getNumberUnit === 'function' ? (value.getNumberUnit as () => unknown).call(value) : value.numberUnit
    if (numberUnit != null)
      props.unit = numberUnit
  }
  return props
})
const valueStatus = computed(() => (valueProps.value.state as string | undefined) ?? '')
const errorIcon = computed(() => sapIconRegistry.error)
// sap.ui.core.Icon aria-label: the SAP-icons i18n text, else the icon name (only "error" has a text here).
const iconLabel = (name: string) => name === 'error' ? messages.value.errorIcon : name
const ariaLabelledBy = computed(() => {
  const labelledBy = [...values.value.ariaLabelledBy]
  if (statusDescription.value && values.value.status !== valueStatus.value)
    labelledBy.push(`${id.value}-status`)
  labelledBy.push(`${id.value}-text`)
  if (values.value.valueState === 'Error')
    labelledBy.push(`${id.value}-errorIcon`)
  else if (values.value.value)
    labelledBy.push(valueId.value)
  return labelledBy.filter(Boolean).join(' ')
})

function set<Key extends Exclude<Ui5GenericTagProperty, 'visible'>>(key: Key, value: (typeof values.value)[Key]) {
  const normalized = key === 'fieldGroupIds' ? [...(value ?? []) as string[]] : value ?? ui5GenericTagMetadata.getPropertyDefaults()[key]
  if (key === 'text' && typeof normalized !== 'string')
    throw new TypeError(`Property "text" of sap.m.GenericTag must be a string`)
  if ((key === 'blocked' || key === 'busy') && typeof normalized !== 'boolean')
    throw new TypeError(`Property "${key}" of sap.m.GenericTag must be a boolean`)
  if (key === 'busyIndicatorDelay' && (typeof normalized !== 'number' || (!Number.isNaN(normalized) && !Number.isInteger(normalized))))
    throw new TypeError('Property "busyIndicatorDelay" of sap.m.GenericTag must be an integer')
  if (key === 'busyIndicatorSize' && (typeof normalized !== 'string' || !['Auto', 'Large', 'Medium', 'Section', 'Small'].includes(normalized)))
    throw new TypeError('Property "busyIndicatorSize" of sap.m.GenericTag has an invalid sap.ui.core.BusyIndicatorSize')
  if (key === 'status' && (typeof normalized !== 'string' || !['None', 'Error', 'Warning', 'Success', 'Information'].includes(normalized)))
    throw new TypeError(`Property "status" of sap.m.GenericTag has an invalid sap.ui.core.ValueState`)
  if (key === 'design' && (typeof normalized !== 'string' || !['Full', 'StatusIconHidden'].includes(normalized)))
    throw new TypeError(`Property "design" of sap.m.GenericTag has an invalid sap.m.GenericTagDesign`)
  if (key === 'valueState' && (typeof normalized !== 'string' || !['None', 'Error'].includes(normalized)))
    throw new TypeError(`Property "valueState" of sap.m.GenericTag has an invalid sap.m.GenericTagValueState`)
  if (key === 'fieldGroupIds' && (!Array.isArray(normalized) || !normalized.every(id => typeof id === 'string')))
    throw new TypeError('Property "fieldGroupIds" of sap.m.GenericTag must be an array of strings')
  const unchanged = key === 'fieldGroupIds'
    ? values.value.fieldGroupIds.length === (normalized as string[]).length && values.value.fieldGroupIds.every((id, index) => id === (normalized as string[])[index])
    : Object.is(values.value[key], normalized)
  if (unchanged)
    return publicApi
  values.value[key] = normalized as never
  emit(`update:${key}` as never, normalized as never)
  return publicApi
}
function updateAriaLabelledBy(value: string[]) {
  values.value.ariaLabelledBy = value
  emit('update:ariaLabelledBy', [...value])
}
function getFieldHelpDisplay() {
  initializedAssociations.add('fieldHelpDisplay')
  const value = values.value.fieldHelpDisplay
  return value == null ? null : associationId(value)
}
function setFieldHelpDisplay(value: Ui5GenericTagAssociationValue | null) {
  const nextId = value == null ? null : associationId(value)
  if (nextId === getFieldHelpDisplay())
    return publicApi
  values.value.fieldHelpDisplay = value
  emit('update:fieldHelpDisplay', value)
  return publicApi
}
function getAssociationValue(name: string) {
  if (name === 'ariaLabelledBy')
    return [...values.value.ariaLabelledBy]
  if (name === 'fieldHelpDisplay')
    return values.value.fieldHelpDisplay == null ? null : associationId(values.value.fieldHelpDisplay)
  return null
}
function getAssociation(name: string, defaultForCreation?: null | string[]) {
  if (!ui5GenericTagMetadata.getManagedAssociation(name))
    throw new Error(`Association "${name}" does not exist in ${publicApi}.`)
  const value = getAssociationValue(name)
  const empty = value == null || (Array.isArray(value) && value.length === 0)
  if (empty && defaultForCreation !== undefined) {
    initializedAssociations.add(name)
    if (name === 'ariaLabelledBy')
      values.value.ariaLabelledBy = [...(defaultForCreation ?? [])]
    else
      values.value.fieldHelpDisplay = null
    return defaultForCreation
  }
  if (empty && !initializedAssociations.has(name))
    return null
  return Array.isArray(value) ? [...value] : value ?? null
}
function setAssociation(name: string, value: Ui5GenericTagAssociationValue | null, _suppressInvalidate?: boolean) {
  if (!ui5GenericTagMetadata.getManagedAssociation(name))
    throw new Error(`Association "${name}" does not exist in ${publicApi}.`)
  if (name === 'ariaLabelledBy') {
    const ids = value == null ? [] : [associationId(value)]
    if (ids.length !== values.value.ariaLabelledBy.length || !ids.every((id, index) => id === values.value.ariaLabelledBy[index]))
      updateAriaLabelledBy(ids)
    initializedAssociations.add(name)
    return publicApi
  }
  return setFieldHelpDisplay(value)
}
function addAssociation(name: string, value: Ui5GenericTagAssociationValue, _suppressInvalidate?: boolean) {
  const metadata = ui5GenericTagMetadata.getManagedAssociation(name)
  if (!metadata)
    throw new Error(`Association "${name}" does not exist in ${publicApi}.`)
  if (!metadata.multiple)
    throw new Error(`Association '${name}' of ${publicApi} used with wrong cardinality (declared as 0..1).`)
  if (name !== 'ariaLabelledBy')
    throw new Error(`Association "${name}" is not supported by ${publicApi}.`)
  updateAriaLabelledBy([...values.value.ariaLabelledBy, associationId(value)])
  initializedAssociations.add(name)
  return publicApi
}
function removeAssociation(name: string, valueOrIndex: unknown, _suppressInvalidate?: boolean) {
  const metadata = ui5GenericTagMetadata.getManagedAssociation(name)
  if (!metadata)
    throw new Error(`Association "${name}" does not exist in ${publicApi}.`)
  if (!metadata.multiple)
    throw new Error(`Association '${name}' of ${publicApi} used with wrong cardinality (declared as 0..1).`)
  if (name !== 'ariaLabelledBy')
    throw new Error(`Association "${name}" is not supported by ${publicApi}.`)
  const association = valueOrIndex && typeof valueOrIndex === 'object' && 'getId' in valueOrIndex
    ? (valueOrIndex as { getId: () => string }).getId()
    : valueOrIndex
  const index = typeof association === 'number'
    ? association
    : typeof association === 'string' ? values.value.ariaLabelledBy.indexOf(association) : -1
  if (!Number.isInteger(index) || index < 0 || index >= values.value.ariaLabelledBy.length)
    return null
  const [removed] = values.value.ariaLabelledBy.splice(index, 1)
  emit('update:ariaLabelledBy', [...values.value.ariaLabelledBy])
  return removed ?? null
}
function removeAllAssociation(name: string, _suppressInvalidate?: boolean) {
  const metadata = ui5GenericTagMetadata.getManagedAssociation(name)
  if (!metadata)
    throw new Error(`Association "${name}" does not exist in ${publicApi}.`)
  if (!metadata.multiple)
    throw new Error(`Association '${name}' of ${publicApi} used with wrong cardinality (declared as 0..1).`)
  if (name !== 'ariaLabelledBy')
    throw new Error(`Association "${name}" is not supported by ${publicApi}.`)
  const removed = [...values.value.ariaLabelledBy]
  if (removed.length)
    updateAriaLabelledBy([])
  return removed
}
function setVisible(value: boolean | null) {
  const next = value ?? true
  if (typeof next !== 'boolean')
    throw new TypeError('Property "visible" of sap.m.GenericTag must be a boolean')
  if (values.value.visible === next)
    return publicApi
  values.value.visible = next
  emit('update:visible', next)
  return publicApi
}
function getProperty(name: Ui5GenericTagProperty) {
  if (!ui5GenericTagMetadata.getManagedProperty(name))
    throw new Error(`Property "${name}" does not exist in ${publicApi}`)
  return name === 'visible' ? values.value.visible : values.value[name]
}
function setProperty(name: Ui5GenericTagProperty, value: unknown, _suppressInvalidate?: boolean) {
  if (!ui5GenericTagMetadata.getManagedProperty(name))
    throw new Error(`Property "${name}" does not exist in ${publicApi}`)
  if (name === 'visible')
    return setVisible(value as boolean | null)
  return set(name, value as (typeof values.value)[typeof name])
}
function prop(name: Ui5GenericTagProperty, ...args: [unknown?]) {
  if (!ui5GenericTagMetadata.getManagedProperty(name))
    return undefined
  if (args.length === 0)
    return getProperty(name)
  setProperty(name, args[0])
  return publicApi
}
function checkFieldGroupIds(fieldGroups?: string | string[]) {
  const expected = typeof fieldGroups === 'string' ? (fieldGroups ? fieldGroups.split(',') : []) : fieldGroups
  if (Array.isArray(expected))
    return expected.every(id => values.value.fieldGroupIds.includes(id))
  return values.value.fieldGroupIds.length > 0
}
function fireValidateFieldGroup(parameters: { fieldGroupIds: string[] }) {
  const { fieldGroupIds } = parameters
  fireEvent('validateFieldGroup', { fieldGroupIds })
  emit('validateFieldGroup', {
    type: 'validateFieldGroup',
    target: publicApi,
    getId: () => 'validateFieldGroup',
    getSource: () => publicApi,
    getParameter: name => name === 'fieldGroupIds' ? fieldGroupIds : undefined,
    getParameters: () => ({ fieldGroupIds }),
    preventDefault: () => {},
    isDefaultPrevented: () => false,
  })
  return publicApi
}
function triggerValidateFieldGroup(fieldGroupIds: string[]) {
  fireValidateFieldGroup({ fieldGroupIds })
}
function setTooltip(value: Ui5ElementTooltip) {
  tooltipValue.value = toRawTooltip(value)
  values.value.tooltip = getTooltipAsString(tooltipValue.value) ?? null
  emit('update:tooltip', tooltipValue.value)
  return publicApi
}
function getAggregation(name: string, defaultForCreation?: unknown) {
  if (name === 'value') {
    if (values.value.value == null && defaultForCreation != null)
      values.value.value = toRaw(defaultForCreation)
    return values.value.value
  }
  if (name === 'tooltip') {
    if (tooltipValue.value == null && defaultForCreation != null) {
      tooltipValue.value = toRawTooltip(defaultForCreation as Ui5ElementTooltip)
      values.value.tooltip = getTooltipAsString(tooltipValue.value) ?? null
    }
    return tooltipValue.value
  }
  return null
}
function setAggregation(name: string, value: unknown, _suppressInvalidate?: boolean) {
  if (name === 'value')
    return setValue(value)
  if (name === 'tooltip')
    return setTooltip(value as Ui5ElementTooltip)
  throw new Error(`Aggregation "${name}" does not exist in ${publicApi}`)
}
function removeAggregation(name: string, _value?: unknown, _suppressInvalidate?: boolean) {
  if (name !== 'value' && name !== 'tooltip')
    return null
  // Both GenericTag aggregations are 0..1; ManagedObject#removeAggregation
  // is only defined for 0..n aggregations, so it leaves them untouched.
  return null
}
function destroyAggregation(name: string, _suppressInvalidate?: boolean) {
  if (name === 'value')
    return setValue(null)
  if (name === 'tooltip')
    return setTooltip(null)
  return publicApi
}
function fireEvent(eventId: string, parameters: Record<string, unknown> | boolean = {}, allowPreventDefault = false, _enableEventBubbling = false) {
  if (typeof parameters === 'boolean') {
    allowPreventDefault = parameters
    parameters = {}
  }
  let defaultPrevented = false
  const event: Ui5GenericTagEvent = {
    type: eventId,
    target: publicApi,
    getId: () => eventId,
    getSource: () => publicApi,
    getParameter: name => (parameters as Record<string, unknown>)[name],
    getParameters: () => parameters as Record<string, unknown>,
    preventDefault: () => { defaultPrevented = true },
    isDefaultPrevented: () => defaultPrevented,
  }
  const registrations = eventListeners.get(eventId)
  for (const registration of registrations ? [...registrations] : []) {
    if (registration.once)
      removeEventRegistration(eventId, registration)
    registration.handler.call((registration.once ? registration.originalListener : registration.listener) || publicApi, event, registration.data)
  }
  return allowPreventDefault ? !defaultPrevented : publicApi
}
function fireValueChanged() {
  valueRevision.value++
  fireEvent('_valueChanged')
}
function onValueChange() {
  fireValueChanged()
}
function subscribeValue(value: unknown | null) {
  const next = value && typeof value === 'object' ? toRaw(value) : null
  if (subscribedValue === next)
    return
  const previous = subscribedValue as { detachEvent?: (eventId: string, handler: () => void, listener?: unknown) => unknown } | null
  if (previous && typeof previous.detachEvent === 'function')
    previous.detachEvent('_change', onValueChange, publicApi)
  subscribedValue = next
  const current = next as { attachEvent?: (eventId: string, handler: () => void, listener?: unknown) => unknown } | null
  if (current && typeof current.attachEvent === 'function')
    current.attachEvent('_change', onValueChange, publicApi)
}
function setValue(value: unknown | null, notify = true) {
  const next = value == null ? null : toRaw(value)
  subscribeValue(next)
  values.value.value = next
  if (notify)
    emit('update:value', next)
  fireValueChanged()
  return publicApi
}
onMounted(() => {
  subscribeValue(values.value.value)
  syncBlockLayerPosition()
})
function removeEventRegistration(eventId: string, registration: EventRegistration) {
  const registrations = eventListeners.get(eventId)
  if (!registrations)
    return
  const index = registrations.indexOf(registration)
  if (index >= 0)
    registrations.splice(index, 1)
  if (registrations.length === 0)
    eventListeners.delete(eventId)
}
function registerEvent(eventId: string, args: unknown[], once: boolean) {
  if (!eventId)
    throw new TypeError(`EventProvider.${once ? 'attachEventOnce' : 'attachEvent'}: sEventId must be a non-empty string`)
  const [dataOrHandler, handlerOrListener, listener] = args
  const hasData = typeof dataOrHandler !== 'function'
  const handler = (hasData ? handlerOrListener : dataOrHandler) as Ui5GenericTagEventHandler
  if (typeof handler !== 'function')
    throw new TypeError(`EventProvider.${once ? 'attachEventOnce' : 'attachEvent'}: fnFunction must be a function`)
  const originalListener = hasData ? listener : handlerOrListener
  const context = originalListener === publicApi ? undefined : originalListener
  const registration: EventRegistration = {
    handler,
    data: hasData ? dataOrHandler : undefined,
    listener: once ? undefined : context,
    once,
    originalHandler: handler,
    originalListener: context,
  }
  const registrations = eventListeners.get(eventId) ?? []
  registrations.push(registration)
  eventListeners.set(eventId, registrations)
  return publicApi
}
function attachEvent(eventId: string, ...args: unknown[]) {
  return registerEvent(eventId, args, false)
}
function attachEventOnce(eventId: string, ...args: unknown[]) {
  return registerEvent(eventId, args, true)
}
function hasListeners(eventId: string) {
  if (destroyed.value || typeof eventId !== 'string' || !eventId)
    return false
  const vueEventHandler = instance?.vnode.props?.[`on${eventId[0]!.toUpperCase()}${eventId.slice(1)}`]
  return Boolean(eventListeners.get(eventId)?.length || (eventId === 'press' && listeners.size) || vueEventHandler)
}
function detachEvent(eventId: string, handler: Ui5GenericTagEventHandler, listener?: unknown) {
  const registrations = eventListeners.get(eventId)
  if (registrations) {
    const context = listener === publicApi ? undefined : listener
    const registration = registrations.find(item => !item.once && item.handler === handler && item.listener === context)
      ?? registrations.find(item => item.once && item.originalHandler === handler && item.originalListener === context)
    if (registration)
      removeEventRegistration(eventId, registration)
  }
  return publicApi
}
function cleanupValueEvents() {
  if (destroyed.value)
    return
  destroyStarted.value = true
  if (busyIndicatorTimer)
    clearTimeout(busyIndicatorTimer)
  if (blockLayerOriginalPosition !== null && root.value) {
    root.value.style.position = blockLayerOriginalPosition
    blockLayerOriginalPosition = null
  }
  const value = subscribedValue as { detachEvent?: (eventId: string, handler: () => void, listener?: unknown) => unknown } | null
  if (value && typeof value.detachEvent === 'function')
    value.detachEvent('_change', onValueChange, publicApi)
  subscribedValue = null
  eventListeners.clear()
  listeners.clear()
  destroyed.value = true
}
onBeforeUnmount(cleanupValueEvents)
function destroy() {
  if (!destroyed.value)
    cleanupValueEvents()
  return publicApi
}
function firePress(originalEvent: MouseEvent | KeyboardEvent = new MouseEvent('click')) {
  if (destroyed.value)
    return publicApi
  const payload: Ui5GenericTagPressEvent = {
    type: 'press',
    target: publicApi,
    originalEvent,
    getId: () => 'press',
    getSource: () => publicApi,
    getParameter: () => undefined,
    getParameters: () => ({}),
  }
  emit('press', payload)
  listeners.forEach(handler => handler(payload))
  fireEvent('press')
  return publicApi
}
function onRootClick(event: MouseEvent) {
  if (values.value.blocked || busyIndicatorVisible.value) {
    event.stopPropagation()
    return
  }
  firePress(event)
}
function onKeyDown(event: KeyboardEvent) {
  if (values.value.blocked || busyIndicatorVisible.value) {
    event.preventDefault()
    return
  }
  if (event.key === ' ' || event.key === 'Enter') {
    active.value = true
  }

  if ((event.key === 'Shift' || event.key === 'Escape') && spacePressed)
    shouldInterruptSpace = true

  if (event.key === ' ') {
    if (!spacePressed)
      shouldInterruptSpace = false
    spacePressed = true
    event.preventDefault()
  }
  else if (event.key === 'Enter') {
    firePress(event)
  }
}
function onKeyUp(event: KeyboardEvent) {
  if (values.value.blocked || busyIndicatorVisible.value) {
    event.preventDefault()
    return
  }
  if (event.key === ' ' || event.key === 'Enter') {
    active.value = false
    if (event.key === ' ') {
      if (!shouldInterruptSpace)
        firePress(event)
      shouldInterruptSpace = false
      spacePressed = false
    }
  }
}
function onTouchStart() {
  if (values.value.blocked || busyIndicatorVisible.value)
    return
  active.value = true
}
function onTouchEnd() {
  active.value = false
}
function onBlur() {
  active.value = false
  if (spacePressed) {
    shouldInterruptSpace = true
    spacePressed = false
  }
}
function getAccessibilityInfo(): Ui5GenericTagAccessibilityInfo {
  return { type: 'Button', description: [values.value.text, statusDescription.value].filter(Boolean).join(' '), focusable: true }
}
function getOriginInfo(propertyName: string) {
  const value = values.value[propertyName as keyof typeof values.value]
  if (typeof value !== 'object' || value === null || !(value instanceof String))
    return null
  return Reflect.get(value, 'originInfo') || null
}
function getOverflowToolbarConfig() {
  return {
    canOverflow: true as const,
    invalidationEvents: ['_valueChanged'] as ['_valueChanged'],
    onBeforeEnterOverflow: (control: { getDomRef?: () => HTMLElement | null }) => {
      control.getDomRef?.()?.classList.add('sapMGenericTagOverflowToolbar')
    },
    onAfterExitOverflow: (control: { getDomRef?: () => HTMLElement | null }) => {
      control.getDomRef?.()?.classList.remove('sapMGenericTagOverflowToolbar')
    },
  }
}

function getFocusDomRef() {
  if (!values.value.visible || destroyed.value)
    return null
  if (busyIndicatorVisible.value)
    return root.value?.querySelector<HTMLElement>('.sapUiLocalBusyIndicator') ?? null
  if (values.value.blocked)
    return root.value?.querySelector<HTMLElement>('.sapUiBlockLayer') ?? null
  return root.value
}

function syncBlockLayerPosition() {
  const rootDom = root.value
  if (!rootDom || typeof window === 'undefined')
    return
  if (values.value.blocked || busyIndicatorVisible.value) {
    if (blockLayerOriginalPosition === null && window.getComputedStyle(rootDom).position === 'static') {
      blockLayerOriginalPosition = rootDom.style.position
      rootDom.style.position = 'relative'
    }
  }
  else if (blockLayerOriginalPosition !== null) {
    rootDom.style.position = blockLayerOriginalPosition
    blockLayerOriginalPosition = null
  }
}

function isFocusable() {
  const focusDomRef = getFocusDomRef()
  if (!focusDomRef || !focusDomRef.isConnected || typeof window === 'undefined' || typeof document === 'undefined')
    return false

  let currentDomRef: HTMLElement | null = focusDomRef
  let intersectionX: [number, number] | null = null
  let intersectionY: [number, number] | null = null
  const intersect = (viewport: [number, number], rect: [number, number]): [number, number] | null => {
    if (rect[0] > viewport[1] || viewport[0] > rect[1])
      return null
    return [Math.max(viewport[0], rect[0]), Math.min(viewport[1], rect[1])]
  }

  while ((!intersectionX || !intersectionY) && currentDomRef) {
    const rect = currentDomRef.getBoundingClientRect()
    intersectionX = intersect([0, window.innerWidth], [rect.x, rect.x + rect.width])
    intersectionY = intersect([0, window.innerHeight], [rect.y, rect.y + rect.height])
    if (currentDomRef.assignedSlot)
      currentDomRef = currentDomRef.assignedSlot
    else if (currentDomRef.parentElement)
      currentDomRef = currentDomRef.parentElement
    else if (currentDomRef.parentNode?.nodeType === Node.DOCUMENT_FRAGMENT_NODE)
      currentDomRef = (currentDomRef.parentNode as ShadowRoot).host as HTMLElement
    else
      currentDomRef = null
  }

  if (!intersectionX || !intersectionY)
    return false

  const centerX = Math.floor((intersectionX[0] + intersectionX[1]) / 2)
  const centerY = Math.floor((intersectionY[0] + intersectionY[1]) / 2)
  const elementsAtPoint = document.elementsFromPoint?.(centerX, centerY) ?? [focusDomRef]
  const focusIndex = elementsAtPoint.findIndex(element => element.contains(focusDomRef))
  const blockLayerIndex = elementsAtPoint.findIndex(element => element.classList.contains('sapUiBLy') || element.classList.contains('sapUiBlockLayer'))
  if (blockLayerIndex !== -1 && focusIndex >= blockLayerIndex)
    return false

  const tabIndex = focusDomRef.getAttribute('tabindex')
  const isNativeFocusable = /^(?:input|select|textarea|button|object)$/.test(focusDomRef.localName)
  const hasHref = focusDomRef.localName === 'a' && focusDomRef.hasAttribute('href')
  const hasFocusableTabIndex = tabIndex !== null && !Number.isNaN(Number(tabIndex))
  if (isNativeFocusable && (focusDomRef as HTMLButtonElement).disabled)
    return false
  if (!isNativeFocusable && !hasHref && !hasFocusableTabIndex)
    return false

  if (focusDomRef.offsetWidth <= 0 && focusDomRef.offsetHeight <= 0 && focusDomRef.getClientRects().length === 0)
    return false

  for (let element: HTMLElement | null = focusDomRef; element; element = element.parentElement) {
    const style = window.getComputedStyle(element)
    if (element.hidden || style.display === 'none' || style.visibility === 'hidden')
      return false
  }
  return true
}

const styleClassApi = createUi5ControlStyleClassApi(
  () => styleClasses.value,
  value => styleClasses.value = value,
  () => root.value,
  () => publicApi,
)

publicApi = {
  getId: () => id.value,
  getDomRef: (suffix?: string) => {
    if (destroyed.value || !values.value.visible)
      return null
    if (!suffix)
      return root.value
    return typeof document === 'undefined' ? null : document.getElementById(`${id.value}-${suffix}`)
  },
  getFocusDomRef,
  getInterface: () => publicApi,
  isDestroyStarted: () => destroyStarted.value,
  isDestroyed: () => destroyed.value,
  destroy,
  toString: () => `Element sap.m.GenericTag#${id.value}`,
  allowTextSelection: (allow: boolean) => {
    textSelectionAllowed.value = allow
    return publicApi
  },
  ...styleClassApi,
  getMetadata: () => ui5GenericTagMetadata,
  isA: (name: string | string[]) => ui5GenericTagMetadata.isA(name),
  getOriginInfo,
  getAccessibilityInfo,
  getIdForLabel: () => id.value,
  getOverflowToolbarConfig,
  getVisible: () => values.value.visible ?? true,
  setVisible,
  getBlocked: () => values.value.blocked,
  setBlocked: value => set('blocked', value),
  getBusy: () => values.value.busy,
  setBusy: value => set('busy', value),
  isBusy: () => values.value.busy,
  getBusyIndicatorDelay: () => values.value.busyIndicatorDelay,
  setBusyIndicatorDelay: value => set('busyIndicatorDelay', value),
  getBusyIndicatorSize: () => values.value.busyIndicatorSize,
  setBusyIndicatorSize: value => set('busyIndicatorSize', value),
  getProperty,
  setProperty,
  prop: prop as Ui5GenericTagPublicApi['prop'],
  focus: () => {
    if (isFocusable())
      getFocusDomRef()?.focus()
    return publicApi
  },
  isFocusable,
  getText: () => values.value.text,
  setText: value => set('text', value),
  getStatus: () => values.value.status,
  setStatus: value => set('status', value),
  getDesign: () => values.value.design,
  setDesign: value => set('design', value),
  getValueState: () => values.value.valueState,
  setValueState: value => set('valueState', value),
  getFieldGroupIds: () => [...values.value.fieldGroupIds],
  setFieldGroupIds: value => set('fieldGroupIds', value),
  checkFieldGroupIds,
  triggerValidateFieldGroup,
  fireValidateFieldGroup,
  attachValidateFieldGroup: (...args) => attachEvent('validateFieldGroup', ...args),
  detachValidateFieldGroup: (handler, listener) => detachEvent('validateFieldGroup', handler, listener),
  getValue: () => values.value.value,
  setValue,
  destroyValue: () => destroyAggregation('value'),
  getAriaLabelledBy: () => [...values.value.ariaLabelledBy],
  getAssociation,
  setAssociation,
  addAssociation,
  removeAssociation,
  removeAllAssociation,
  getFieldHelpDisplay,
  setFieldHelpDisplay,
  addAriaLabelledBy: (value) => {
    const idValue = associationId(value)
    if (!values.value.ariaLabelledBy.includes(idValue))
      updateAriaLabelledBy([...values.value.ariaLabelledBy, idValue])
    return publicApi
  },
  removeAriaLabelledBy: (value) => {
    const idValue = associationId(value)
    updateAriaLabelledBy(values.value.ariaLabelledBy.filter(item => item !== idValue))
    return publicApi
  },
  removeAllAriaLabelledBy: () => {
    const previous = [...values.value.ariaLabelledBy]
    updateAriaLabelledBy([])
    return previous
  },
  getTooltip: () => tooltipValue.value,
  getTooltip_AsString: () => getTooltipAsString(tooltipValue.value) ?? (tooltipValue.value == null ? '' : undefined),
  getTooltip_Text: () => getTooltipText(tooltipValue.value),
  setTooltip,
  destroyTooltip: () => destroyAggregation('tooltip'),
  getAggregation,
  setAggregation,
  removeAggregation,
  destroyAggregation,
  attachPress: (handler) => {
    listeners.add(handler)
    return publicApi
  },
  detachPress: (handler) => {
    listeners.delete(handler)
    return publicApi
  },
  firePress: event => firePress(event),
  attachEvent,
  attachEventOnce,
  hasListeners,
  detachEvent,
  fireEvent,
}
defineExpose(withUi5ControlBase(publicApi, ui5GenericTagMetadata, { instance }))

function associationId(value: string | { getId: () => string }) {
  return typeof value === 'string' ? value : value.getId()
}
</script>

<template>
  <span
    v-if="!values.visible || destroyed"
    :id="`sap-ui-invisible-${id}`"
    :data-sap-ui="`sap-ui-invisible-${id}`"
    aria-hidden="true"
    class="sapUiHiddenPlaceholder"
  />
  <div
    v-else
    v-bind="$attrs"
    :id="id"
    ref="root"
    class="sapMGenericTag"
    :class="[`sapMGenericTag${values.status}`, styleClasses, { sapMGenericTagActive: active, sapUiSelectable: textSelectionAllowed, sapUiLocalBusy: busyIndicatorVisible }]"
    tabindex="0"
    role="button"
    :aria-busy="busyIndicatorVisible || undefined"
    :aria-roledescription="roleDescription"
    :aria-labelledby="ariaLabelledBy"
    :title="tooltipText || undefined"
    @click="onRootClick"
    @keydown="onKeyDown"
    @keyup="onKeyUp"
    @touchstart="onTouchStart"
    @touchend="onTouchEnd"
    @touchcancel="onTouchEnd"
    @blur="onBlur"
  >
    <div class="sapMGenericTagWrap" :inert="busyIndicatorVisible || values.blocked">
      <span v-if="showStatusIcon && iconInfo" :id="`${id}-statusIcon`" role="presentation" aria-hidden="true" :aria-label="iconLabel(statusIcon)" :data-sap-ui-icon-content="iconInfo.content" class="sapUiIcon sapMGenericTagIcon" :class="{ sapUiIconMirrorInRTL: !iconInfo.suppressMirroring }" style="font-family: SAP-icons"><span v-if="statusIcon === 'error'" :title="iconLabel('error')" aria-hidden="true" class="sapUiIconTitle" /></span>
      <span :id="`${id}-text`" class="sapMGenericTagText">{{ values.text }}</span>
      <span v-if="values.valueState === 'Error'" :id="`${id}-errorIcon`" role="presentation" aria-hidden="true" :aria-label="iconLabel('error')" :data-sap-ui-icon-content="errorIcon.content" class="sapUiIcon sapUiIconMirrorInRTL sapMGenericTagErrorIcon" style="font-family: SAP-icons"><span :title="iconLabel('error')" aria-hidden="true" class="sapUiIconTitle" /></span>
      <span v-else-if="values.value && $slots.value" :id="valueId" class="sapMGenericTagValue"><slot name="value" /></span>
      <Ui5ObjectNumber v-else-if="values.value" v-bind="valueProps" class="sapMGenericTagValue" />
      <span v-if="statusDescription" :id="`${id}-status`" class="sapUiInvisibleText" aria-hidden="true">{{ statusDescription }}</span>
    </div>
    <div v-if="values.blocked && !busyIndicatorVisible" class="sapUiBlockLayer sapUiBlockLayerOnly" tabindex="0" />
    <Ui5LocalBusyIndicator
      v-if="busyIndicatorVisible"
      class="sapUiBlockLayer"
      :size="values.busyIndicatorSize"
      :label="busyLabel"
      :value-text="busyValueText"
    />
  </div>
</template>

<style>
html[dir='rtl'] .sapMGenericTag .sapMGenericTagWrap {
  padding-left: 0.375rem;
  padding-right: 0.75rem;
}

html[dir='rtl'] .sapMGenericTag .sapMGenericTagIcon {
  padding-right: 0;
  padding-left: 0.375rem;
}

html[dir='rtl'] .sapMGenericTag .sapMGenericTagErrorIcon {
  padding-left: 0;
  padding-right: 0.5rem;
}
</style>
