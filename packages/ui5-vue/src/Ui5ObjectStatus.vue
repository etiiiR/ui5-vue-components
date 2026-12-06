<script setup lang="ts">
import type { Ui5ElementTooltip } from './ui5ElementTooltip'
import type { Ui5ObjectStatusPressEvent, Ui5ObjectStatusPressHandler, Ui5ObjectStatusProps, Ui5ObjectStatusPublicApi, Ui5ObjectStatusState } from './ui5ObjectStatus'
import { getUi5LabelColon, useUi5LocaleLanguage } from '@ui5-vue/core/ui5Locale'
import { computed, getCurrentInstance, ref, shallowRef, toRaw, useId, watch } from 'vue'
import { useUi5PropState } from './internal/useUi5PropState'
import { withUi5ControlBase } from './ui5ControlBase'
import { getTooltipAsString, getTooltipText } from './ui5ElementTooltip'
import { sapIconRegistry } from './ui5IconRegistry'
import { getUi5ObjectStatusMessage, getUi5ObjectStatusStateText } from './ui5ObjectStatusLocale'
import { ui5ObjectStatusMetadata } from './ui5ObjectStatusMetadata'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<Ui5ObjectStatusProps>(), {
  id: undefined,
  text: '',
  title: '',
  state: 'None',
  icon: null,
  iconDensityAware: true,
  active: false,
  reactiveAreaMode: 'Inline',
  inverted: false,
  textDirection: 'Inherit',
  emptyIndicatorMode: 'Off',
  stateAnnouncementText: null,
  tooltip: null,
  layoutData: null,
  visible: true,
  ariaLabel: undefined,
  ariaLabelledBy: () => [],
  ariaDescribedBy: () => [],
})
const emit = defineEmits<{
  'press': [event: Ui5ObjectStatusPressEvent]
  'update:text': [value: string | null]
  'update:title': [value: string | null]
  'update:state': [value: Ui5ObjectStatusState]
  'update:icon': [value: string | null]
  'update:iconDensityAware': [value: boolean]
  'update:active': [value: boolean]
  'update:reactiveAreaMode': [value: Ui5ObjectStatusProps['reactiveAreaMode']]
  'update:inverted': [value: boolean]
  'update:textDirection': [value: Ui5ObjectStatusProps['textDirection']]
  'update:emptyIndicatorMode': [value: Ui5ObjectStatusProps['emptyIndicatorMode']]
  'update:stateAnnouncementText': [value: string | null]
  'update:tooltip': [value: Ui5ElementTooltip]
  'update:layoutData': [value: unknown]
  'update:visible': [value: boolean]
  'update:ariaLabelledBy': [value: Ui5ObjectStatusProps['ariaLabelledBy']]
  'update:ariaDescribedBy': [value: Ui5ObjectStatusProps['ariaDescribedBy']]
}>()

const validStateValues = new Set([
  'None',
  'Success',
  'Warning',
  'Error',
  'Information',
  ...Array.from({ length: 20 }, (_, index) => `Indication${String(index + 1).padStart(2, '0')}`),
])
const generatedId = useId()
const localeLanguage = useUi5LocaleLanguage()
const labelColon = computed(() => getUi5LabelColon(localeLanguage.value))
const values = useUi5PropState(props)
const root = ref<HTMLElement | null>(null)
const styleClasses = ref<string[]>([])
const tooltipValue = shallowRef<Ui5ElementTooltip>(toRawTooltip(props.tooltip ?? null))
const layoutDataValue = shallowRef<unknown>(toRaw(props.layoutData ?? null))
watch(() => props.tooltip, value => tooltipValue.value = toRawTooltip(value ?? null))
watch(() => props.layoutData, value => layoutDataValue.value = toRaw(value ?? null))
function toRawTooltip(value: Ui5ElementTooltip): Ui5ElementTooltip {
  return value && typeof value === 'object' ? toRaw(value) : value
}
const tooltipText = computed(() => getTooltipText(tooltipValue.value) || '')
const controlId = computed(() => values.id || `ui5-object-status-${generatedId}`)
const currentState = computed<Ui5ObjectStatusState>(() => values.state ?? 'None')
const isActive = computed(() => Boolean(values.active && (values.text?.trim() || values.icon?.trim())))
const isEmpty = computed(() => !values.text?.trim() && !values.icon?.trim() && !values.title?.trim())
const showEmpty = computed(() => values.emptyIndicatorMode !== 'Off' && !values.text && !values.icon)
const stateText = computed(() => getUi5ObjectStatusStateText(localeLanguage.value, currentState.value, values.stateAnnouncementText))
const iconInfo = computed(() => values.icon?.startsWith('sap-icon://') ? sapIconRegistry[values.icon.slice('sap-icon://'.length).split('/').at(-1) ?? ''] : undefined)
const iconUrl = computed(() => values.icon && !values.icon.startsWith('sap-icon://') ? values.icon : undefined)
const classes = computed(() => [
  'sapMObjStatus',
  `sapMObjStatus${currentState.value}`,
  values.inverted && 'sapMObjStatusInverted',
  isActive.value && 'sapMObjStatusActive',
  isActive.value && values.reactiveAreaMode === 'Overlay' && 'sapMLnkLargeReactiveArea',
])
const rootTitle = computed(() => tooltipText.value && (values.text || values.title) ? tooltipText.value : undefined)
const labelledBy = computed(() => {
  if (!isActive.value || !values.ariaLabelledBy.length)
    return undefined
  const internalIds = [values.title && `${controlId.value}-title`, values.text && `${controlId.value}-text`, values.icon && `${controlId.value}-statusIcon`, values.state !== 'None' && `${controlId.value}-state-text`].filter(Boolean)
  const externalIds = values.ariaLabelledBy.map(associationId)
  return [...internalIds, ...externalIds].join(' ')
})
const describedBy = computed(() => isActive.value ? values.ariaDescribedBy.map(associationId).join(' ') || undefined : undefined)
const iconClasses = computed(() => ['sapUiIcon', iconInfo.value && !iconInfo.value.suppressMirroring && 'sapUiIconMirrorInRTL'])
let publicApi!: Ui5ObjectStatusPublicApi
const pressHandlers: Array<{ handler: Ui5ObjectStatusPressHandler, listener?: unknown, data?: unknown }> = []

function addStyleClass(name: string) {
  if (!styleClasses.value.includes(name))
    styleClasses.value = [...styleClasses.value, name]
  return publicApi
}
function removeStyleClass(name: string) {
  styleClasses.value = styleClasses.value.filter(value => value !== name)
  return publicApi
}
function hasStyleClass(name: string) {
  return styleClasses.value.includes(name)
}
function toggleStyleClass(name: string, force?: boolean) {
  return (force ?? !hasStyleClass(name)) ? addStyleClass(name) : removeStyleClass(name)
}

function associationId(value: string | { getId: () => string }) {
  return typeof value === 'string' ? value : value.getId()
}
function setProperty(name: keyof Omit<Ui5ObjectStatusProps, 'id' | 'ariaLabel' | 'ariaLabelledBy' | 'ariaDescribedBy'>, value: string | boolean | Ui5ElementTooltip) {
  if (name === 'tooltip')
    return setTooltip(value as Ui5ElementTooltip)
  if (name === 'state' && value != null && !validStateValues.has(value as string)) {
    throw new Error(`"${value}" is not a valid sap.m.ObjectStatus state`)
  }
  const normalized = name === 'state' ? value ?? 'None' : value
  Object.assign(values, { [name]: normalized })
  emit(`update:${name}` as never, normalized as never)
  return publicApi
}
function setAssociations(name: 'ariaLabelledBy' | 'ariaDescribedBy', entries: Ui5ObjectStatusProps['ariaLabelledBy']) {
  const next = [...(entries ?? [])]
  Object.assign(values, { [name]: next })
  emit(`update:${name}` as never, next as never)
  return publicApi
}
function addAssociation(name: 'ariaLabelledBy' | 'ariaDescribedBy', value: string | { getId: () => string }) {
  const items = [...values[name]]
  if (!items.some(item => associationId(item) === associationId(value)))
    items.push(value)
  return setAssociations(name, items)
}
function removeAssociation(name: 'ariaLabelledBy' | 'ariaDescribedBy', value: string | { getId: () => string }) {
  return setAssociations(name, values[name].filter(item => associationId(item) !== associationId(value)))
}
function getAccessibilityInfo() {
  const description = [values.title, showEmpty.value ? getUi5ObjectStatusMessage(localeLanguage.value, 'EMPTY_INDICATOR_TEXT') : values.text, stateText.value, tooltipText.value].filter(Boolean).join(' ')
  return { description: isActive.value && description ? `${description} ${getUi5ObjectStatusMessage(localeLanguage.value, 'OBJECT_STATUS_ACTIVE')}` : description }
}
function setTooltip(value: Ui5ElementTooltip) {
  tooltipValue.value = toRawTooltip(value)
  values.tooltip = getTooltipAsString(tooltipValue.value) ?? null
  emit('update:tooltip', tooltipValue.value)
  return publicApi
}
function setLayoutData(value: unknown) {
  layoutDataValue.value = toRaw(value ?? null)
  emit('update:layoutData', layoutDataValue.value)
  return publicApi
}
function onClick(event: MouseEvent) {
  if (isActive.value && !(event.target instanceof Element && event.target.closest('.sapMObjStatusTitle')))
    firePress()
}
let spacePressed = false
let spaceCanceled = false
function onKeydown(event: KeyboardEvent) {
  if (!isActive.value)
    return
  if (event.key === 'Enter') {
    event.preventDefault()
    firePress()
  }
  else if (event.key === ' ') {
    if (!spacePressed)
      spaceCanceled = false
    spacePressed = true
    event.preventDefault()
  }
  else if ((event.key === 'Escape' || event.key === 'Shift') && spacePressed) {
    spaceCanceled = true
  }
  else if (spacePressed) {
    event.preventDefault()
  }
}
function onKeyup(event: KeyboardEvent) {
  if (event.key !== ' ' || !spacePressed)
    return
  spacePressed = false
  const shouldFire = isActive.value && !spaceCanceled
  spaceCanceled = false
  if (shouldFire)
    firePress()
}

function createPressEvent(): Ui5ObjectStatusPressEvent {
  const parameters = Object.freeze({}) as Readonly<Record<string, never>>
  return {
    type: 'press',
    target: publicApi,
    parameters,
    getId: () => 'press',
    getSource: () => publicApi,
    getParameter: () => undefined,
    getParameters: () => parameters,
  }
}

function attachPress(...args: [Ui5ObjectStatusPressHandler, unknown?] | [unknown, Ui5ObjectStatusPressHandler, unknown?]) {
  const [dataOrHandler, handlerOrListener, listener] = args
  const handler = typeof dataOrHandler === 'function' ? dataOrHandler as Ui5ObjectStatusPressHandler : handlerOrListener as Ui5ObjectStatusPressHandler
  const data = typeof dataOrHandler === 'function' ? undefined : dataOrHandler
  const listenerValue = typeof dataOrHandler === 'function' ? handlerOrListener : listener
  pressHandlers.push({ handler, listener: listenerValue === publicApi ? undefined : listenerValue, data })
  return publicApi
}

function detachPress(handler: Ui5ObjectStatusPressHandler, listener?: unknown) {
  const normalizedListener = listener === publicApi ? undefined : listener
  const index = pressHandlers.findIndex(item => item.handler === handler && item.listener === normalizedListener)
  if (index >= 0)
    pressHandlers.splice(index, 1)
  return publicApi
}

function firePress() {
  if (isActive.value) {
    const event = createPressEvent()
    for (const item of [...pressHandlers])
      item.handler.call(item.listener || publicApi, event, item.data)
    emit('press', event)
  }
  return publicApi
}

publicApi = {
  getId: () => controlId.value,
  getDomRef: () => root.value,
  addStyleClass,
  removeStyleClass,
  hasStyleClass,
  toggleStyleClass,
  getMetadata: () => ui5ObjectStatusMetadata,
  isA: name => ui5ObjectStatusMetadata.isA(name),
  toString: () => `Element sap.m.ObjectStatus#${controlId.value}`,
  getProperty: name => name === 'tooltip' ? tooltipValue.value : values[name] as string | boolean | Ui5ElementTooltip,
  setProperty,
  getText: () => values.text ?? '',
  setText: value => setProperty('text', value),
  getTitle: () => values.title ?? '',
  setTitle: value => setProperty('title', value),
  getState: () => currentState.value,
  setState: value => setProperty('state', value),
  getIcon: () => values.icon,
  setIcon: value => setProperty('icon', value),
  getIconDensityAware: () => values.iconDensityAware,
  setIconDensityAware: value => setProperty('iconDensityAware', value),
  getActive: () => values.active,
  setActive: value => setProperty('active', value),
  getReactiveAreaMode: () => values.reactiveAreaMode,
  setReactiveAreaMode: value => setProperty('reactiveAreaMode', value),
  getInverted: () => values.inverted,
  setInverted: value => setProperty('inverted', value),
  getTextDirection: () => values.textDirection,
  setTextDirection: value => setProperty('textDirection', value),
  getEmptyIndicatorMode: () => values.emptyIndicatorMode,
  setEmptyIndicatorMode: value => setProperty('emptyIndicatorMode', value),
  getStateAnnouncementText: () => values.stateAnnouncementText,
  setStateAnnouncementText: value => setProperty('stateAnnouncementText', value),
  getTooltip: () => tooltipValue.value,
  getTooltip_AsString: () => getTooltipAsString(tooltipValue.value) ?? (tooltipValue.value == null ? '' : undefined),
  getTooltip_Text: () => getTooltipText(tooltipValue.value),
  setTooltip,
  destroyTooltip: () => setTooltip(null),
  getAggregation: (name: 'tooltip' | 'layoutData') => name === 'tooltip' ? tooltipValue.value : layoutDataValue.value,
  setAggregation: (name: 'tooltip' | 'layoutData', value: Ui5ElementTooltip | unknown) => name === 'tooltip' ? setTooltip(value as Ui5ElementTooltip) : setLayoutData(value),
  destroyAggregation: (name: 'tooltip' | 'layoutData') => name === 'tooltip' ? setTooltip(null) : setLayoutData(null),
  getVisible: () => values.visible ?? true,
  setVisible: value => setProperty('visible', value),
  getLayoutData: () => layoutDataValue.value,
  setLayoutData,
  destroyLayoutData: () => setLayoutData(null),
  getAriaLabelledBy: () => [...values.ariaLabelledBy],
  setAriaLabelledBy: value => setAssociations('ariaLabelledBy', value),
  addAriaLabelledBy: value => addAssociation('ariaLabelledBy', value),
  removeAriaLabelledBy: value => removeAssociation('ariaLabelledBy', value),
  removeAllAriaLabelledBy: () => setAssociations('ariaLabelledBy', []),
  getAriaDescribedBy: () => [...values.ariaDescribedBy],
  setAriaDescribedBy: value => setAssociations('ariaDescribedBy', value),
  addAriaDescribedBy: value => addAssociation('ariaDescribedBy', value),
  removeAriaDescribedBy: value => removeAssociation('ariaDescribedBy', value),
  removeAllAriaDescribedBy: () => setAssociations('ariaDescribedBy', []),
  isActive: () => isActive.value,
  isEmpty: () => isEmpty.value,
  getAccessibilityInfo,
  getFormFormattedValue: () => values.text ?? '',
  getFormValueProperty: () => 'text',
  getFormObservingProperties: () => ['text', 'title'],
  getFormRenderAsControl: () => true,
  attachPress,
  detachPress,
  firePress,
} as Ui5ObjectStatusPublicApi
defineExpose(withUi5ControlBase(publicApi, ui5ObjectStatusMetadata, { instance: getCurrentInstance() }))
/** ObjectStatusRenderer: Inherit writes the page direction (ltr / rtl) on the title and the text. */
const renderedTextDirection = computed(() => values.textDirection === 'Inherit' ? (typeof document !== 'undefined' && document.documentElement.dir === 'rtl' ? 'rtl' : 'ltr') : values.textDirection.toLowerCase())
</script>

<template>
  <span v-if="!values.visible" :id="`sap-ui-invisible-${controlId}`" :data-sap-ui="`sap-ui-invisible-${controlId}`" aria-hidden="true" class="sapUiHiddenPlaceholder" />
  <div
    v-else
    v-bind="$attrs"
    :id="controlId"
    ref="root"
    :class="[isEmpty && values.emptyIndicatorMode === 'Off' ? ['sapMObjStatus'] : classes, styleClasses]"
    :title="rootTitle"
    :tabindex="isActive ? 0 : undefined"
    :role="isActive ? 'button' : undefined"
    :aria-roledescription="isActive ? getUi5ObjectStatusMessage(localeLanguage, 'OBJECT_STATUS_ACTIVE') : undefined"
    :aria-label="values.ariaLabel || undefined"
    :aria-labelledby="labelledBy"
    :aria-describedby="describedBy"
    @click="onClick"
    @keydown="onKeydown"
    @keyup="onKeyup"
  >
    <span v-if="values.title" :id="`${controlId}-title`" class="sapMObjStatusTitle" :dir="renderedTextDirection" :data-colon="labelColon">{{ values.title }}</span>
    <span v-if="isActive" :id="`${controlId}-link`" class="sapMObjStatusLink">
      <span :id="`${controlId}-wrapper`" class="sapMObjStatusWrapper">
        <span v-if="values.icon" :id="`${controlId}-statusIcon`" class="sapMObjStatusIcon" :class="{ sapMObjStatusIconOnly: !values.text }" :title="!values.text && !values.title ? tooltipText || getUi5ObjectStatusMessage(localeLanguage, 'OBJECT_STATUS_ICON') : undefined">
          <img v-if="iconUrl" class="sapMImg" :src="iconUrl" alt="">
          <span v-else-if="iconInfo" :class="iconClasses" :data-sap-ui-icon-content="iconInfo.content" aria-hidden="true" style="font-family: 'SAP-icons'" />
        </span>
        <span v-if="values.text" :id="`${controlId}-text`" class="sapMObjStatusText" :dir="renderedTextDirection">{{ values.text }}</span>
        <span v-else-if="showEmpty" class="sapMEmptyIndicator" :class="{ sapMEmptyIndicatorAuto: values.emptyIndicatorMode === 'Auto' }"><span aria-hidden="true">–</span><span class="sapUiPseudoInvisibleText">{{ getUi5ObjectStatusMessage(localeLanguage, 'EMPTY_INDICATOR_TEXT') }}</span></span>
      </span>
    </span>
    <span v-else :id="`${controlId}-wrapper`" class="sapMObjStatusWrapper">
      <span v-if="values.icon" :id="`${controlId}-statusIcon`" class="sapMObjStatusIcon" :class="{ sapMObjStatusIconOnly: !values.text }" :title="!values.text && !values.title ? tooltipText || getUi5ObjectStatusMessage(localeLanguage, 'OBJECT_STATUS_ICON') : undefined">
        <img v-if="iconUrl" class="sapMImg" :src="iconUrl" alt="">
        <span v-else-if="iconInfo" :class="iconClasses" :data-sap-ui-icon-content="iconInfo.content" aria-hidden="true" style="font-family: 'SAP-icons'" />
      </span>
      <span v-if="values.text" :id="`${controlId}-text`" class="sapMObjStatusText" :dir="renderedTextDirection">{{ values.text }}</span>
      <span v-else-if="showEmpty" class="sapMEmptyIndicator" :class="{ sapMEmptyIndicatorAuto: values.emptyIndicatorMode === 'Auto' }"><span aria-hidden="true">–</span><span class="sapUiPseudoInvisibleText">{{ getUi5ObjectStatusMessage(localeLanguage, 'EMPTY_INDICATOR_TEXT') }}</span></span>
    </span>
    <span v-if="!isActive && !isEmpty" :id="`${controlId}-role`" class="sapUiPseudoInvisibleText">{{ getUi5ObjectStatusMessage(localeLanguage, 'OBJECT_STATUS') }}</span>
    <span v-if="!isEmpty && currentState !== 'None' && stateText" :id="`${controlId}-state-text`" class="sapUiPseudoInvisibleText">{{ stateText }}</span>
  </div>
</template>
