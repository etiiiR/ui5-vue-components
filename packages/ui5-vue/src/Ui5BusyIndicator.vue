<script setup lang="ts">
import type { Ui5BusyIndicatorAssociationValue, Ui5BusyIndicatorProps, Ui5BusyIndicatorPublicApi, Ui5BusyIndicatorValidateFieldGroupEvent, Ui5BusyIndicatorValidateFieldGroupHandler } from './ui5BusyIndicator'
import type { Ui5ElementTooltip } from './ui5ElementTooltip'
import type { Ui5FieldGroupControlHandle } from './ui5InputBase'
import { computed, getCurrentInstance, onBeforeUnmount, reactive, ref, shallowRef, toRaw, useId, watch } from 'vue'
import { ui5BusyIndicatorMetadata } from './ui5BusyIndicatorMetadata'
import { withUi5ControlBase } from './ui5ControlBase'
import { createUi5ControlStyleClassApi } from './ui5ControlStyleClassApi'
import { getTooltipAsString, getTooltipText } from './ui5ElementTooltip'
import Ui5Image from './Ui5Image.vue'
import Ui5Label from './Ui5Label.vue'
import Ui5LocalBusyIndicator from './Ui5LocalBusyIndicator.vue'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<Ui5BusyIndicatorProps>(), {
  id: undefined,
  visible: true,
  busy: true,
  busyIndicatorDelay: 0,
  busyIndicatorSize: 'Medium',
  fieldGroupIds: () => [],
  text: '',
  textDirection: 'Inherit',
  customIcon: '',
  customIconRotationSpeed: 1000,
  customIconDensityAware: true,
  customIconWidth: '44px',
  customIconHeight: '44px',
  size: '1rem',
  design: 'auto',
  ariaLabelledBy: () => [],
  tooltip: null,
})
const emit = defineEmits<{ [K in PropertyName as `update:${K}`]: [value: Ui5BusyIndicatorProps[K]] } & {
  'update:busy': [value: boolean]
  'update:busyIndicatorDelay': [value: number]
  'update:busyIndicatorSize': [value: NonNullable<Ui5BusyIndicatorProps['busyIndicatorSize']>]
  'update:fieldGroupIds': [value: string[]]
  'update:visible': [value: boolean]
  'update:tooltip': [value: Ui5ElementTooltip]
  'update:layoutData': [value: unknown]
  'update:ariaLabelledBy': [value: Ui5BusyIndicatorProps['ariaLabelledBy']]
  'validateFieldGroup': [event: Ui5BusyIndicatorValidateFieldGroupEvent]
}>()
type PropertyName = 'text' | 'textDirection' | 'customIcon' | 'customIconRotationSpeed' | 'customIconDensityAware' | 'customIconWidth' | 'customIconHeight' | 'size' | 'design'
const generatedId = useId()
const root = ref<HTMLElement | null>(null)
const styleClasses = ref<string[]>([])
const values = reactive({ ...props, busy: props.customIcon ? false : props.busy })
const busyIndicatorVisible = ref(values.busy && !values.customIcon)
const layoutData = shallowRef<unknown>(toRaw(props.layoutData ?? null))
const tooltipValue = shallowRef(props.tooltip ?? null)
const dependents = shallowRef<unknown[]>([])
const labelledBy = ref([...props.ariaLabelledBy])
watch(() => ({ ...props }), (value, previous) => {
  Object.assign(values, value, { busy: value.busy ?? values.busy })
  const rerenders = Object.keys(value).some(name => name !== 'busy' && name !== 'busyIndicatorDelay' && value[name as keyof typeof value] !== previous[name as keyof typeof previous])
  if (rerenders) {
    values.busy = !values.customIcon
    setBusyIndicatorVisibility(values.busy)
  }
  else if (value.busy !== undefined && value.busy !== previous.busy) {
    setBusyIndicatorVisibility(value.busy)
  }
})
let busyIndicatorTimer: ReturnType<typeof setTimeout> | undefined
function setBusyIndicatorVisibility(busy: boolean) {
  clearTimeout(busyIndicatorTimer)
  busyIndicatorTimer = undefined
  if (!busy || values.customIcon || !values.visible) {
    busyIndicatorVisible.value = false
    return
  }
  if (values.busyIndicatorDelay <= 0) {
    busyIndicatorVisible.value = true
    return
  }
  busyIndicatorVisible.value = false
  busyIndicatorTimer = setTimeout(() => {
    if (values.busy && values.visible && !values.customIcon)
      busyIndicatorVisible.value = true
    busyIndicatorTimer = undefined
  }, values.busyIndicatorDelay)
}
watch(() => props.customIcon, value => values.busy = !value)
watch(() => props.layoutData, setLayoutData)
watch(() => props.tooltip, setTooltip)
watch(() => props.ariaLabelledBy, value => labelledBy.value = [...value])

const controlId = computed(() => props.id || `ui5-busy-indicator-${generatedId}`)
const labelIds = computed(() => labelledBy.value.map(value => typeof value === 'string' ? value : value.getId()).filter(Boolean).join(' ') || undefined)
const validRotationSpeed = computed(() => Math.max(0, Number.isFinite(values.customIconRotationSpeed) ? values.customIconRotationSpeed : 0))
const iconStyle = computed(() => ({
  width: values.customIconWidth,
  height: values.customIconHeight,
  animationDuration: values.customIconRotationSpeed === 1000 ? undefined : `${validRotationSpeed.value}ms`,
}))
const isVisible = computed(() => values.visible)
const propertyNames: readonly string[] = ['visible', 'busy', 'busyIndicatorDelay', 'busyIndicatorSize', 'fieldGroupIds', 'text', 'textDirection', 'customIcon', 'customIconRotationSpeed', 'customIconDensityAware', 'customIconWidth', 'customIconHeight', 'size', 'design']
let publicApi!: Ui5BusyIndicatorPublicApi
const validateFieldGroupListeners: Array<{ handler: Ui5BusyIndicatorValidateFieldGroupHandler, listener?: unknown, data?: unknown }> = []
const styleClassApi = createUi5ControlStyleClassApi(
  () => styleClasses.value,
  value => styleClasses.value = value,
  () => root.value,
  () => publicApi,
)

function setManagedChildParent(value: unknown, parent: Ui5BusyIndicatorPublicApi | null, aggregationName: 'tooltip' | 'layoutData' | 'dependents') {
  if (!value || typeof value !== 'object')
    return
  const child = toRaw(value) as { getParent?: () => unknown, setParent?: (parent: unknown, aggregationName?: string, suppressInvalidate?: boolean) => unknown }
  const currentParent = child.getParent?.()
  if (parent && currentParent && currentParent !== parent)
    throw new Error(`${aggregationName} already belongs to another parent`)
  if (!parent && currentParent !== publicApi)
    return
  child.setParent?.(parent, parent ? aggregationName : undefined, true)
}

function setProperty(name: string, value: unknown) {
  if (!propertyNames.includes(name))
    throw new Error(`Property "${name}" does not exist in sap.m.BusyIndicator`)
  const previous = values[name as keyof typeof values]
  const isSameArray = name === 'fieldGroupIds' && Array.isArray(previous) && Array.isArray(value) && previous.length === value.length && previous.every((id, index) => id === value[index])
  if (Object.is(previous, value) || isSameArray)
    return publicApi
  Object.assign(values, { [name]: name === 'fieldGroupIds' && Array.isArray(value) ? [...value] : value })
  if (name === 'busy') {
    setBusyIndicatorVisibility(value as boolean)
  }
  else if (name === 'busyIndicatorDelay') {
    return publicApi
  }
  else {
    values.busy = !values.customIcon
    setBusyIndicatorVisibility(values.busy)
  }
  emit(`update:${name}` as never, value as never)
  return publicApi
}
function setLayoutData(value: unknown) {
  const next = toRaw(value ?? null)
  if (Object.is(layoutData.value, next))
    return publicApi
  if (next && typeof next === 'object')
    setManagedChildParent(next, publicApi, 'layoutData')
  const previous = layoutData.value
  if (previous && typeof previous === 'object')
    setManagedChildParent(previous, null, 'layoutData')
  layoutData.value = next
  emit('update:layoutData', next)
  return publicApi
}
function setTooltip(value: Ui5ElementTooltip) {
  const next = toRaw(value ?? null)
  if (Object.is(tooltipValue.value, next))
    return publicApi
  if (next && typeof next !== 'string')
    setManagedChildParent(next, publicApi, 'tooltip')
  const previous = tooltipValue.value
  if (previous && typeof previous !== 'string')
    setManagedChildParent(previous, null, 'tooltip')
  tooltipValue.value = next
  emit('update:tooltip', next)
  return publicApi
}
function associationId(value: string | Ui5BusyIndicatorAssociationValue) {
  return typeof value === 'string' ? value : value.getId()
}
function addAriaLabelledBy(value: string | Ui5BusyIndicatorAssociationValue) {
  labelledBy.value.push(value)
  emit('update:ariaLabelledBy', [...labelledBy.value])
  return publicApi
}
function removeAriaLabelledBy(value: number | string | Ui5BusyIndicatorAssociationValue) {
  const index = typeof value === 'number' ? value : labelledBy.value.findIndex(item => associationId(item) === associationId(value as string | Ui5BusyIndicatorAssociationValue))
  if (index < 0 || index >= labelledBy.value.length)
    return null
  const [removed] = labelledBy.value.splice(index, 1)
  emit('update:ariaLabelledBy', [...labelledBy.value])
  return associationId(removed)
}
function removeAllAriaLabelledBy() {
  const removed = labelledBy.value.map(associationId)
  labelledBy.value = []
  emit('update:ariaLabelledBy', [])
  return removed
}

function insertDependent(value: unknown, index: number) {
  const child = toRaw(value)
  setManagedChildParent(child, publicApi, 'dependents')
  dependents.value.splice(Math.max(0, Math.min(index, dependents.value.length)), 0, child)
  return publicApi
}
function addDependent(value: unknown) {
  return insertDependent(value, dependents.value.length)
}
function removeDependent(value: number | unknown) {
  const index = typeof value === 'number'
    ? value
    : typeof value === 'string'
      ? dependents.value.findIndex(child => child && typeof child === 'object' && 'getId' in child && typeof child.getId === 'function' && child.getId() === value)
      : dependents.value.indexOf(toRaw(value))
  if (index < 0 || index >= dependents.value.length)
    return null
  const [removed] = dependents.value.splice(index, 1)
  setManagedChildParent(removed, null, 'dependents')
  return removed
}
function removeAllDependents() {
  const removed = [...dependents.value]
  dependents.value = []
  removed.forEach(child => setManagedChildParent(child, null, 'dependents'))
  return removed
}
function destroyDependents() {
  removeAllDependents().forEach((child) => {
    if (child && typeof child === 'object' && 'destroy' in child && typeof child.destroy === 'function')
      child.destroy()
  })
  return publicApi
}

function checkFieldGroupIds(ids?: string | string[]) {
  const expected = typeof ids === 'string' ? (ids ? ids.split(',') : []) : ids
  if (Array.isArray(expected))
    return expected.every(id => values.fieldGroupIds.includes(id))
  return values.fieldGroupIds.length > 0
}
function getControlsByFieldGroupId(ids?: string | string[]) {
  const result: Ui5FieldGroupControlHandle[] = []
  const visited = new Set<unknown>()
  function visit(value: unknown) {
    if (!value || typeof value !== 'object' || visited.has(value))
      return
    visited.add(value)
    const child = toRaw(value) as {
      isA?: (name: string) => boolean
      checkFieldGroupIds?: (groupIds?: string | string[]) => boolean
      getMetadata?: () => { getAllAggregations?: () => Record<string, unknown> }
      getAggregation?: (name: string) => unknown
    }
    if (child.isA?.('sap.ui.core.Control') && child.checkFieldGroupIds?.(ids))
      result.push(value as Ui5FieldGroupControlHandle)
    const aggregationNames = Object.keys(child.getMetadata?.().getAllAggregations?.() ?? {})
    for (const name of aggregationNames) {
      const children = child.getAggregation?.(name)
      if (Array.isArray(children))
        children.forEach(visit)
      else
        visit(children)
    }
  }
  dependents.value.forEach(visit)
  return result
}
function fireValidateFieldGroup(parameters: { fieldGroupIds: string[] }) {
  const eventParameters = parameters
  const event: Ui5BusyIndicatorValidateFieldGroupEvent = {
    type: 'validateFieldGroup',
    target: publicApi,
    parameters: eventParameters,
    getId: () => 'validateFieldGroup',
    getSource: () => publicApi,
    getParameter: name => eventParameters[name],
    getParameters: () => eventParameters,
    preventDefault: () => {},
  }
  for (const registration of [...validateFieldGroupListeners])
    registration.handler.call(registration.listener ?? publicApi, event, registration.data)
  emit('validateFieldGroup', event)
  return publicApi
}
function attachValidateFieldGroup(...args: [Ui5BusyIndicatorValidateFieldGroupHandler, unknown?] | [unknown, Ui5BusyIndicatorValidateFieldGroupHandler, unknown?]) {
  const [dataOrHandler, handlerOrListener, listener] = args
  const handler = typeof dataOrHandler === 'function' ? dataOrHandler as Ui5BusyIndicatorValidateFieldGroupHandler : handlerOrListener as Ui5BusyIndicatorValidateFieldGroupHandler
  const data = typeof dataOrHandler === 'function' ? undefined : dataOrHandler
  const listenerContext = typeof dataOrHandler === 'function' ? handlerOrListener : listener
  if (!validateFieldGroupListeners.some(item => item.handler === handler && item.listener === listenerContext))
    validateFieldGroupListeners.push({ handler, listener: listenerContext, data })
  return publicApi
}
function detachValidateFieldGroup(handler: Ui5BusyIndicatorValidateFieldGroupHandler, listener?: unknown) {
  const index = validateFieldGroupListeners.findIndex(item => item.handler === handler && item.listener === listener)
  if (index >= 0)
    validateFieldGroupListeners.splice(index, 1)
  return publicApi
}

function getProperty(name: string) {
  return propertyNames.includes(name) ? values[name as keyof typeof values] : null
}
function setAggregation(name: string, value: unknown) {
  if (name === 'tooltip')
    return setTooltip(value as Ui5ElementTooltip)
  if (name === 'layoutData')
    return setLayoutData(value)
  throw new Error(`Aggregation "${name}" does not exist in sap.m.BusyIndicator`)
}
function destroyAggregation(name: string) {
  if (name === 'dependents')
    return destroyDependents()
  const current = name === 'tooltip' ? tooltipValue.value : name === 'layoutData' ? layoutData.value : undefined
  if (name !== 'tooltip' && name !== 'layoutData')
    throw new Error(`Aggregation "${name}" does not exist in sap.m.BusyIndicator`)
  if (name === 'tooltip')
    setTooltip(null)
  else
    setLayoutData(null)
  if (current && typeof current === 'object' && 'destroy' in current && typeof current.destroy === 'function')
    current.destroy()
  return publicApi
}
function getAccessibilityInfo() {
  return { description: values.text, focusable: false, type: 'Busy Indicator' as const }
}

publicApi = {
  ...styleClassApi,
  getId: () => controlId.value,
  getDomRef: () => isVisible.value ? root.value : null,
  getVisible: () => values.visible,
  setVisible: value => setProperty('visible', value),
  getBusy: () => values.busy,
  setBusy: value => setProperty('busy', value),
  isBusy: () => values.busy,
  getBusyIndicatorDelay: () => values.busyIndicatorDelay,
  setBusyIndicatorDelay: value => setProperty('busyIndicatorDelay', value),
  getBusyIndicatorSize: () => values.busyIndicatorSize,
  setBusyIndicatorSize: value => setProperty('busyIndicatorSize', value),
  getFieldGroupIds: () => [...values.fieldGroupIds],
  setFieldGroupIds: value => setProperty('fieldGroupIds', value),
  checkFieldGroupIds,
  getControlsByFieldGroupId,
  triggerValidateFieldGroup: fieldGroupIds => fireValidateFieldGroup({ fieldGroupIds }),
  attachValidateFieldGroup,
  detachValidateFieldGroup,
  fireValidateFieldGroup,
  getMetadata: () => ui5BusyIndicatorMetadata,
  isA: name => ui5BusyIndicatorMetadata.isA(name),
  toString: () => `Control sap.m.BusyIndicator#${controlId.value}`,
  getProperty,
  setProperty,
  getText: () => values.text,
  setText: value => setProperty('text', value),
  getTextDirection: () => values.textDirection,
  setTextDirection: value => setProperty('textDirection', value),
  getCustomIcon: () => values.customIcon,
  setCustomIcon: value => setProperty('customIcon', value),
  getCustomIconRotationSpeed: () => values.customIconRotationSpeed,
  setCustomIconRotationSpeed: value => setProperty('customIconRotationSpeed', value),
  getCustomIconDensityAware: () => values.customIconDensityAware,
  setCustomIconDensityAware: value => setProperty('customIconDensityAware', value),
  getCustomIconWidth: () => values.customIconWidth,
  setCustomIconWidth: value => setProperty('customIconWidth', value),
  getCustomIconHeight: () => values.customIconHeight,
  setCustomIconHeight: value => setProperty('customIconHeight', value),
  getSize: () => values.size,
  setSize: value => setProperty('size', value),
  getDesign: () => values.design,
  setDesign: value => setProperty('design', value),
  getTooltip: () => tooltipValue.value,
  setTooltip,
  getTooltip_AsString: () => getTooltipAsString(tooltipValue.value ?? null),
  getTooltip_Text: () => getTooltipText(tooltipValue.value ?? null),
  destroyTooltip: () => destroyAggregation('tooltip'),
  getDependents: () => [...dependents.value],
  addDependent,
  insertDependent,
  removeDependent,
  removeAllDependents,
  destroyDependents,
  getLayoutData: () => layoutData.value,
  setLayoutData,
  destroyLayoutData: () => destroyAggregation('layoutData'),
  getAggregation: name => name === 'tooltip' ? tooltipValue.value : name === 'layoutData' ? layoutData.value : name === 'dependents' ? [...dependents.value] : null,
  setAggregation,
  destroyAggregation,
  getAriaLabelledBy: () => labelledBy.value.map(associationId),
  addAriaLabelledBy,
  removeAriaLabelledBy,
  removeAllAriaLabelledBy,
  getAccessibilityInfo,
  getFocusDomRef: () => isVisible.value ? root.value : null,
  focus: () => isVisible.value && root.value?.focus(),
}
if (tooltipValue.value && typeof tooltipValue.value !== 'string')
  setManagedChildParent(tooltipValue.value, publicApi, 'tooltip')
if (layoutData.value && typeof layoutData.value === 'object')
  setManagedChildParent(layoutData.value, publicApi, 'layoutData')
dependents.value.forEach(child => setManagedChildParent(child, publicApi, 'dependents'))
onBeforeUnmount(() => {
  clearTimeout(busyIndicatorTimer)
  const ownedChildren = [[tooltipValue.value, 'tooltip'], [layoutData.value, 'layoutData'], ...dependents.value.map(child => [child, 'dependents'] as const)] as const
  for (const [child, aggregationName] of ownedChildren) {
    if (!child || typeof child !== 'object' || (aggregationName === 'tooltip' && typeof child === 'string'))
      continue
    setManagedChildParent(child, null, aggregationName)
    if ('destroy' in child && typeof child.destroy === 'function')
      child.destroy()
  }
})
defineExpose(withUi5ControlBase(publicApi, ui5BusyIndicatorMetadata, { instance: getCurrentInstance() }))
</script>

<template>
  <span
    v-if="!values.visible"
    :id="`sap-ui-invisible-${controlId}`"
    :data-sap-ui="`sap-ui-invisible-${controlId}`"
    aria-hidden="true"
    class="sapUiHiddenPlaceholder"
  />
  <div
    v-else
    :id="controlId"
    ref="root"
    v-bind="$attrs"
    class="sapMBusyIndicator"
    :class="styleClasses"
    :aria-labelledby="labelIds"
    :title="getTooltipAsString(tooltipValue ?? null) || undefined"
    :style="{ fontSize: values.size }"
    :data-ui5-field-group-ids="values.fieldGroupIds.length ? values.fieldGroupIds.join(',') : undefined"
  >
    <Ui5Image
      v-if="values.customIcon"
      :id="`${controlId}-icon`"
      class="sapMBsyIndIcon"
      :src="values.customIcon"
      :decorative="true"
      :density-aware="values.customIconDensityAware"
      :width="values.customIconWidth"
      :height="values.customIconHeight"
      :style="iconStyle"
    />
    <div v-else :id="`${controlId}-busy-area`" class="sapMBusyIndicatorBusyArea" :class="{ sapUiLocalBusy: busyIndicatorVisible }" style="position: relative" :aria-busy="busyIndicatorVisible ? 'true' : undefined">
      <Ui5LocalBusyIndicator
        v-if="busyIndicatorVisible"
        :id="`${controlId}-busyIndicator`"
        class="sapUiBlockLayer"
        :size="values.busyIndicatorSize"
        :label="values.text || 'Busy'"
        :value-text="values.text || 'Busy'"
      />
    </div>
    <Ui5Label v-if="values.text" :id="`${controlId}-label`" :text="values.text" :label-for="controlId" text-align="Center" :text-direction="values.textDirection" />
  </div>
</template>
