<script setup lang="ts">
import type { CSSProperties } from 'vue'
import type { Ui5CheckBoxEventHandler, Ui5CheckBoxPropertyValues, Ui5CheckBoxProps, Ui5CheckBoxPublicApi, Ui5CheckBoxSelectEvent, Ui5CheckBoxValidateFieldGroupEvent, Ui5CheckBoxValidateFieldGroupHandler } from './ui5CheckBox'
import { computed, getCurrentInstance, reactive, ref, useId, watch } from 'vue'
import { ui5CheckBoxMetadata } from './ui5CheckBoxMetadata'
import { withUi5ControlBase } from './ui5ControlBase'
import { createUi5ControlStyleClassApi } from './ui5ControlStyleClassApi'
import { getUi5StandaloneMessage } from './ui5StandaloneMessages'
import { getUi5ValueStateMessage } from './ui5ValueStateMessages'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<Ui5CheckBoxProps>(), {
  id: undefined,
  visible: true,
  fieldGroupIds: () => [],
  modelValue: false,
  selected: undefined,
  partiallySelected: false,
  text: '',
  name: undefined,
  ariaLabel: undefined,
  ariaLabelledBy: () => [],
  ariaDescribedBy: () => [],
  enabled: true,
  editable: true,
  required: false,
  displayOnly: false,
  valueState: 'None',
  valueStateText: '',
  textDirection: 'Inherit',
  textAlign: 'Begin',
  width: '',
  useEntireWidth: false,
  activeHandling: true,
  wrapping: false,
  highlightAccKeysRef: false,
  accesskey: '',
  tooltip: '',
  tabIndex: undefined,
})

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  'update:selected': [value: boolean]
  'update:partiallySelected': [value: boolean]
  'update:visible': [value: boolean]
  'update:fieldGroupIds': [value: string[]]
  'update:enabled': [value: boolean]
  'update:editable': [value: boolean]
  'update:required': [value: boolean]
  'update:name': [value: string]
  'update:text': [value: string]
  'update:textDirection': [value: Ui5CheckBoxProps['textDirection']]
  'update:textAlign': [value: Ui5CheckBoxProps['textAlign']]
  'update:width': [value: string]
  'update:useEntireWidth': [value: boolean]
  'update:activeHandling': [value: boolean]
  'update:valueState': [value: Ui5CheckBoxPropertyValues['valueState']]
  'update:valueStateText': [value: string]
  'update:displayOnly': [value: boolean]
  'update:wrapping': [value: boolean]
  'update:highlightAccKeysRef': [value: boolean]
  'update:accesskey': [value: string]
  'update:tooltip': [value: string]
  'select': [event: Ui5CheckBoxSelectEvent]
  'validateFieldGroup': [event: Ui5CheckBoxValidateFieldGroupEvent]
  'change': [value: boolean, event: Event]
}>()
const emitUpdate = emit as unknown as (event: string, value: unknown) => void

const generatedId = useId()
const local = reactive({ ...props })
watch(() => ({ ...props }), (value, previous) => {
  for (const name of Object.keys(value) as Array<keyof typeof local>) {
    if (!Object.is(value[name], previous[name]))
      local[name] = value[name] as never
  }
  if (!Object.is(value.modelValue, previous.modelValue) && value.selected === undefined)
    local.selected = undefined
})
const controlId = computed(() => local.id || `ui5-checkbox-${generatedId}`)
watch(() => local.text, (value) => {
  if (value)
    local.accesskey = value[0]!.toLowerCase()
}, { immediate: true })
const accessKey = computed(() => local.text ? local.text[0]!.toLowerCase() : local.accesskey)
const inputId = computed(() => `${controlId.value}-CB`)
const labelId = computed(() => `${controlId.value}-label`)
const selected = computed(() => local.selected ?? local.modelValue ?? false)
const interactive = computed(() => local.enabled && !local.displayOnly)
const canChange = computed(() => local.enabled && local.editable && !local.displayOnly)
const valueStateVisible = computed(() => local.enabled && local.editable)
const ariaChecked = computed<'mixed' | 'true' | 'false'>(() => local.partiallySelected && selected.value ? 'mixed' : String(selected.value) as 'true' | 'false')
const rootClasses = computed(() => [
  'sapMCb',
  local.text && 'sapMCbHasLabel',
  local.enabled && !local.editable && 'sapMCbRo',
  local.enabled && local.displayOnly && 'sapMCbDisplayOnly',
  !local.enabled && 'sapMCbBgDis',
  local.wrapping && 'sapMCbWrapped',
  valueStateVisible.value && local.valueState === 'Error' && 'sapMCbErr',
  valueStateVisible.value && local.valueState === 'Warning' && 'sapMCbWarn',
  valueStateVisible.value && local.valueState === 'Success' && 'sapMCbSucc',
  valueStateVisible.value && local.valueState === 'Information' && 'sapMCbInfo',
])
const labelStyle = computed<CSSProperties>(() => ({
  width: local.useEntireWidth ? undefined : local.width || undefined,
  textAlign: local.textAlign === 'Begin' || local.textAlign === 'End'
    ? undefined
    : local.textAlign.toLowerCase() as CSSProperties['textAlign'],
}))
const rootStyle = computed(() => local.useEntireWidth && local.width ? { width: local.width } : undefined)
const labelledBy = computed(() => [...new Set([
  ...local.ariaLabelledBy,
  ...(local.text ? [labelId.value] : []),
])].join(' ') || undefined)
const tooltip = computed(() => {
  if (local.valueStateText)
    return [local.tooltip, local.valueStateText].filter(Boolean).join(' - ')
  const valueStateText = valueStateVisible.value ? getUi5ValueStateMessage(local.valueState) : ''
  return [local.tooltip, valueStateText].filter(Boolean).join(' - ') || undefined
})
const describedBy = computed(() => [...new Set([
  ...local.ariaDescribedBy,
  ...(tooltip.value && local.enabled && local.editable ? [`${controlId.value}-Descr`] : []),
])].join(' ') || undefined)
function selectedStateAfterInteraction() {
  // Match CheckBox.prototype._getSelectedState: a partial mark is promoted
  // to selected on the first interaction, even when selected was already true.
  return (selected.value === local.partiallySelected) || (!selected.value && local.partiallySelected)
}

let publicApi: Ui5CheckBoxPublicApi
const selectListeners: Array<{ handler: Ui5CheckBoxEventHandler, data?: unknown, listener: unknown }> = []
const fieldGroupListeners: Array<{ handler: Ui5CheckBoxValidateFieldGroupHandler, data?: unknown, listener?: unknown }> = []
const rootRef = ref<HTMLElement | null>(null)
const styleClasses = ref<string[]>([])
const styleClassApi = createUi5ControlStyleClassApi(
  () => styleClasses.value,
  value => styleClasses.value = value,
  () => rootRef.value,
  () => publicApi,
)

function updateSelected(value: boolean, event: Event) {
  if (!canChange.value)
    return
  local.selected = value
  local.modelValue = value
  local.partiallySelected = false
  emit('update:selected', value)
  emit('update:modelValue', value)
  emit('update:partiallySelected', false)
  emit('change', value, event)
  dispatchSelect(value)
}

function onInputChange(event: Event) {
  updateSelected((event.target as HTMLInputElement).checked, event)
}

function toggleFromClick(event: MouseEvent) {
  if (!canChange.value || event.target instanceof HTMLInputElement)
    return
  updateSelected(selectedStateAfterInteraction(), event)
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === ' ' && interactive.value && event.target === event.currentTarget) {
    event.preventDefault()
    return
  }
  if (event.key === 'Enter' && canChange.value && event.target === event.currentTarget) {
    event.preventDefault()
    updateSelected(selectedStateAfterInteraction(), event)
  }
}

function onKeyup(event: KeyboardEvent) {
  if (event.key === ' ' && !event.shiftKey && canChange.value && event.target === event.currentTarget) {
    event.preventDefault()
    updateSelected(selectedStateAfterInteraction(), event)
  }
  if (event.key === 'Enter' && !event.ctrlKey && !event.metaKey && !event.altKey && !event.shiftKey && local.fieldGroupIds.length)
    triggerValidateFieldGroup(local.fieldGroupIds)
}

function checkFieldGroupIds(ids?: string | string[]) {
  const expected = typeof ids === 'string' ? (ids ? ids.split(',') : []) : ids
  if (Array.isArray(expected))
    return expected.every(id => local.fieldGroupIds.includes(id))
  return local.fieldGroupIds.length > 0
}

function triggerValidateFieldGroup(ids: string[]) {
  const fieldGroupIds = Object.freeze([...ids])
  const parameters = Object.freeze({ fieldGroupIds })
  const event: Ui5CheckBoxValidateFieldGroupEvent = {
    type: 'validateFieldGroup',
    target: publicApi,
    parameters,
    getId: () => 'validateFieldGroup',
    getSource: () => publicApi,
    getParameter: () => fieldGroupIds,
    getParameters: () => parameters,
  }
  for (const registration of [...fieldGroupListeners])
    registration.handler.call(registration.listener, event, registration.data)
  emit('validateFieldGroup', event)
  return publicApi
}

function onFocusout(event: FocusEvent) {
  if (!local.fieldGroupIds.length)
    return
  const next = event.relatedTarget instanceof Element
    ? event.relatedTarget.closest<HTMLElement>('[data-ui5-field-group-ids]')
    : null
  const nextGroups = next?.dataset.ui5FieldGroupIds?.split(',') ?? []
  const leaving = local.fieldGroupIds.filter(id => !nextGroups.includes(id))
  if (leaving.length)
    triggerValidateFieldGroup(leaving)
}

function attachValidateFieldGroup(...args: [Ui5CheckBoxValidateFieldGroupHandler, unknown?] | [unknown, Ui5CheckBoxValidateFieldGroupHandler, unknown?]) {
  const [dataOrHandler, handlerOrListener, listener] = args
  const handler = typeof dataOrHandler === 'function' ? dataOrHandler as Ui5CheckBoxValidateFieldGroupHandler : handlerOrListener as Ui5CheckBoxValidateFieldGroupHandler
  const data = typeof dataOrHandler === 'function' ? undefined : dataOrHandler
  const actualListener = (typeof dataOrHandler === 'function' ? handlerOrListener : listener) ?? publicApi
  if (!fieldGroupListeners.some(entry => entry.handler === handler && entry.listener === actualListener))
    fieldGroupListeners.push({ handler, listener: actualListener, data })
  return publicApi
}

function detachValidateFieldGroup(handler: Ui5CheckBoxValidateFieldGroupHandler, listener?: unknown) {
  const index = fieldGroupListeners.findIndex(entry => entry.handler === handler && entry.listener === (listener ?? publicApi))
  if (index >= 0)
    fieldGroupListeners.splice(index, 1)
  return publicApi
}

function makeSelectEvent(value: boolean): Ui5CheckBoxSelectEvent {
  const parameters = Object.freeze({ selected: value })
  return {
    type: 'select',
    target: publicApi,
    parameters,
    getId: () => 'select',
    getSource: () => publicApi,
    getParameter: () => parameters.selected,
    getParameters: () => parameters,
  }
}

function dispatchSelect(value: boolean) {
  const event = makeSelectEvent(value)
  for (const registration of [...selectListeners])
    registration.handler.call(registration.listener, event, registration.data)
  emit('select', event)
}

function getProperty<Property extends keyof Ui5CheckBoxPropertyValues>(name: Property) {
  if (name === 'fieldGroupIds')
    return [...local.fieldGroupIds] as Ui5CheckBoxPropertyValues[Property]
  if (name === 'selected')
    return selected.value as Ui5CheckBoxPropertyValues[Property]
  return local[name] as Ui5CheckBoxPropertyValues[Property]
}

function setProperty<Property extends keyof Ui5CheckBoxPropertyValues>(name: Property, value: Ui5CheckBoxPropertyValues[Property]) {
  if (name === 'fieldGroupIds' && !Array.isArray(value))
    throw new TypeError('Property "fieldGroupIds" of sap.m.CheckBox must be a string array')
  if (name === 'fieldGroupIds')
    value = [...value as string[]] as Ui5CheckBoxPropertyValues[Property]
  if (name === 'selected') {
    local.selected = value as boolean
    local.modelValue = value as boolean
  }
  else {
    local[name] = value as never
  }
  emitUpdate(`update:${name}`, value)
  if (name === 'selected')
    emit('update:modelValue', value as boolean)
  return publicApi
}

function associationIds(value: string | { getId: () => string } | string[]) {
  const values = Array.isArray(value) ? value : [value]
  return values.map(item => typeof item === 'string' ? item : item.getId())
}

function getLabels() {
  if (typeof document === 'undefined')
    return []
  const external = Array.from(document.querySelectorAll('label')).filter(label => label.htmlFor === controlId.value)
  const internal = local.text ? [document.getElementById(labelId.value)].filter((label): label is HTMLElement => label instanceof HTMLElement) : []
  return [...new Set([...external, ...internal])]
}

function getFormattedState() {
  return getUi5StandaloneMessage(selected.value ? 'checkboxChecked' : 'checkboxNotChecked')
}

function getAccessibilityInfo() {
  const text = local.text ? `${local.text} ` : ''
  return {
    role: 'checkbox' as const,
    type: getUi5StandaloneMessage('checkboxType'),
    description: `${text}${getFormattedState()}`,
    focusable: Boolean(local.enabled && !local.displayOnly),
    enabled: Boolean(local.enabled),
    editable: Boolean(local.editable),
    required: Boolean(local.required),
  }
}

publicApi = {
  getId: () => controlId.value,
  toString: () => `Element ${ui5CheckBoxMetadata.getName()}#${controlId.value}`,
  getMetadata: () => ui5CheckBoxMetadata,
  isA: (name: string | string[]) => ui5CheckBoxMetadata.isA(name),
  getDomRef: () => local.visible ? rootRef.value : null,
  getFocusDomRef: () => local.visible ? rootRef.value : null,
  ...styleClassApi,
  getVisible: () => local.visible,
  setVisible(value) {
    setProperty('visible', value)
    return publicApi
  },
  getFieldGroupIds: () => [...local.fieldGroupIds],
  setFieldGroupIds(ids) {
    return setProperty('fieldGroupIds', [...ids])
  },
  checkFieldGroupIds,
  triggerValidateFieldGroup,
  attachValidateFieldGroup,
  detachValidateFieldGroup,
  fireValidateFieldGroup(parameters) {
    triggerValidateFieldGroup(parameters.fieldGroupIds)
    return publicApi
  },
  getIdForLabel: () => controlId.value,
  getLabels,
  getAccessibilityInfo,
  getFormattedState,
  getFormFormattedValue: getFormattedState,
  getFormValueProperty: () => 'selected',
  getFormObservingProperties: () => ['selected', 'displayOnly'],
  getFormRenderAsControl: () => Boolean(local.displayOnly),
  getFormDoNotAdjustWidth: () => !local.text,
  getAriaLabelledBy: () => [...local.ariaLabelledBy],
  addAriaLabelledBy(value) {
    local.ariaLabelledBy = [...new Set([...local.ariaLabelledBy, ...associationIds(value)])]
    return publicApi
  },
  removeAriaLabelledBy(value) {
    const ids = local.ariaLabelledBy
    const index = typeof value === 'number' ? value : ids.indexOf(associationIds(value)[0]!)
    if (index < 0 || index >= ids.length)
      return null
    return ids.splice(index, 1)[0] ?? null
  },
  removeAllAriaLabelledBy() {
    const ids = [...local.ariaLabelledBy]
    local.ariaLabelledBy = []
    return ids
  },
  getAriaDescribedBy: () => [...local.ariaDescribedBy],
  addAriaDescribedBy(value) {
    local.ariaDescribedBy = [...new Set([...local.ariaDescribedBy, ...associationIds(value)])]
    return publicApi
  },
  removeAriaDescribedBy(value) {
    const ids = local.ariaDescribedBy
    const index = typeof value === 'number' ? value : ids.indexOf(associationIds(value)[0]!)
    if (index < 0 || index >= ids.length)
      return null
    return ids.splice(index, 1)[0] ?? null
  },
  removeAllAriaDescribedBy() {
    const ids = [...local.ariaDescribedBy]
    local.ariaDescribedBy = []
    return ids
  },
  attachSelect(...args: unknown[]) {
    const [dataOrHandler, handlerOrListener, listener] = args
    const hasData = typeof dataOrHandler !== 'function'
    const handler = (hasData ? handlerOrListener : dataOrHandler) as Ui5CheckBoxEventHandler
    if (typeof handler === 'function')
      selectListeners.push({ handler, data: hasData ? dataOrHandler : undefined, listener: (hasData ? listener : handlerOrListener) ?? publicApi })
    return publicApi
  },
  detachSelect(handler, listener) {
    const index = selectListeners.findIndex(item => item.handler === handler && item.listener === (listener ?? publicApi))
    if (index >= 0)
      selectListeners.splice(index, 1)
    return publicApi
  },
  fireSelect: (parameters) => {
    dispatchSelect(parameters.selected ?? selected.value)
    return publicApi
  },
  getTabIndex: () => Number.isInteger(local.tabIndex) ? local.tabIndex! : interactive.value ? 0 : -1,
  setTabIndex(value) {
    if (Number.isInteger(value) && value >= -1)
      local.tabIndex = value
    return publicApi
  },
  getProperty,
  setProperty,
  getSelected: () => selected.value,
  setSelected(value) {
    setProperty('selected', value)
    return publicApi
  },
  getPartiallySelected: () => Boolean(local.partiallySelected),
  setPartiallySelected(value) {
    setProperty('partiallySelected', value)
    return publicApi
  },
  getEnabled: () => Boolean(local.enabled),
  setEnabled(value) {
    setProperty('enabled', value)
    return publicApi
  },
  getEditable: () => Boolean(local.editable),
  setEditable(value) {
    setProperty('editable', value)
    return publicApi
  },
  getRequired: () => Boolean(local.required),
  setRequired(value) {
    setProperty('required', value)
    return publicApi
  },
  getName: () => local.name ?? '',
  setName(value) {
    setProperty('name', value)
    return publicApi
  },
  getText: () => local.text ?? '',
  setText(value) {
    setProperty('text', value)
    return publicApi
  },
  getHighlightAccKeysRef: () => Boolean(local.highlightAccKeysRef),
  setHighlightAccKeysRef(value) {
    setProperty('highlightAccKeysRef', value)
    return publicApi
  },
  getAccesskey: () => accessKey.value,
  setAccesskey(value) {
    setProperty('accesskey', value)
    return publicApi
  },
  getTextDirection: () => local.textDirection,
  setTextDirection(value) {
    setProperty('textDirection', value)
    return publicApi
  },
  getTextAlign: () => local.textAlign,
  setTextAlign(value) {
    setProperty('textAlign', value)
    return publicApi
  },
  getWidth: () => local.width ?? '',
  setWidth(value) {
    setProperty('width', value)
    return publicApi
  },
  getUseEntireWidth: () => Boolean(local.useEntireWidth),
  setUseEntireWidth(value) {
    setProperty('useEntireWidth', value)
    return publicApi
  },
  getActiveHandling: () => Boolean(local.activeHandling),
  setActiveHandling(value) {
    setProperty('activeHandling', value)
    return publicApi
  },
  getValueState: () => local.valueState,
  setValueState(value) {
    setProperty('valueState', value)
    return publicApi
  },
  getValueStateText: () => local.valueStateText ?? '',
  setValueStateText(value) {
    setProperty('valueStateText', value)
    return publicApi
  },
  getDisplayOnly: () => Boolean(local.displayOnly),
  setDisplayOnly(value) {
    setProperty('displayOnly', value)
    return publicApi
  },
  getWrapping: () => Boolean(local.wrapping),
  setWrapping(value) {
    setProperty('wrapping', value)
    return publicApi
  },
  getTooltip: () => local.tooltip ?? '',
  setTooltip(value) {
    setProperty('tooltip', value)
    return publicApi
  },
  focus: () => rootRef.value?.focus(),
}

defineExpose<Ui5CheckBoxPublicApi>(withUi5ControlBase(publicApi, ui5CheckBoxMetadata, { instance: getCurrentInstance() }))
</script>

<template>
  <span
    v-if="!local.visible"
    :id="`sap-ui-invisible-${controlId}`"
    :data-sap-ui="`sap-ui-invisible-${controlId}`"
    aria-hidden="true"
    class="sapUiHiddenPlaceholder"
  />
  <div
    v-else
    v-bind="$attrs"
    :id="controlId"
    ref="rootRef"
    :class="[rootClasses, styleClasses]"
    :style="rootStyle"
    role="checkbox"
    :tabindex="interactive ? publicApi.getTabIndex() : undefined"
    :aria-label="local.ariaLabel || undefined"
    :aria-labelledby="labelledBy"
    :aria-describedby="describedBy"
    :aria-checked="ariaChecked"
    :aria-required="local.required || undefined"
    :aria-disabled="!local.enabled || undefined"
    :aria-readonly="local.enabled && (!local.editable || local.displayOnly) || undefined"
    :title="tooltip"
    :data-ui5-accesskey="accessKey"
    :data-ui5-field-group-ids="local.fieldGroupIds.length ? local.fieldGroupIds.join(',') : undefined"
    @click="toggleFromClick"
    @keydown="onKeydown"
    @keyup="onKeyup"
    @focusout="onFocusout"
  >
    <div
      :id="`${controlId}-CbBg`"
      class="sapMCbBg sapMCbMark"
      :class="{
        sapMCbHoverable: canChange,
        sapMCbActiveStateOff: local.activeHandling === false,
        sapMCbMarkChecked: selected,
        sapMCbMarkPartiallyChecked: local.partiallySelected,
      }"
    >
      <!-- CheckBoxRenderer: type="CheckBox" with checked / disabled / readonly attributes. -->
      <input
        :id="inputId"
        type="CheckBox"
        :name="local.name || undefined"
        :checked="selected"
        v-bind="{ '^checked': selected ? 'checked' : undefined, '^disabled': local.enabled ? undefined : 'disabled', '^readonly': local.enabled && !local.editable ? 'readonly' : undefined }"
        @change="onInputChange"
      >
    </div>
    <label
      v-if="local.text"
      :id="labelId"
      :for="inputId"
      class="sapMLabel sapMLabelMaxWidth sapMCbLabel"
      :class="{ sapMLabelWrapped: local.wrapping, sapMLabelRequired: local.required }"
      :dir="local.textDirection === 'Inherit' ? undefined : local.textDirection.toLowerCase()"
      :style="labelStyle"
      @click.prevent
    >
      <div class="sapMLabelInner">
        <span :id="`${labelId}-text`" class="sapMLabelTextWrapper" :class="{ sapUiAccKeysHighlighDom: local.highlightAccKeysRef }">
          <bdi :id="`${labelId}-bdi`" class="sapUiSelectable">{{ local.text }}</bdi>
        </span>
        <span class="sapMLabelColonAndRequired" data-colon=":" aria-hidden="true" />
      </div>
    </label>
    <span
      v-if="tooltip && local.enabled && local.editable"
      :id="`${controlId}-Descr`"
      class="sapUiHidden"
    >{{ tooltip }}</span>
  </div>
</template>

<style>
.sapMCb {
  position: relative;
  display: inline-block;
  box-sizing: border-box;
  height: 2.75rem;
  padding: 0 0 0 2.75rem;
  color: var(--sapTextColor, #131e29);
  font-family: var(--sapFontFamily, '72', Arial, sans-serif);
  line-height: 2.75rem;
  text-align: left;
  vertical-align: top;
  white-space: normal;
}
.sapMCb:not(.sapMCbBgDis):not(.sapMCbDisplayOnly) {
  cursor: pointer;
}
.sapMCbDisplayOnly {
  font-family: var(--sapContent_IconFontFamily, 'SAP-icons');
}
.sapMCbBg {
  position: absolute;
  top: 0.6875rem;
  left: 0.6875rem;
  display: flex;
  width: 1.375rem;
  height: 1.375rem;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  border: var(--sapField_BorderWidth, 1px) solid var(--sapField_BorderColor, #556b82);
  border-radius: var(--sapField_BorderCornerRadius, 0.25rem);
  background: var(--sapField_Background, #fff);
  color: var(--sapContent_Selected_ForegroundColor, #fff);
  font-size: 1rem;
  line-height: 1.125rem;
}
.sapMCbBg > input {
  position: absolute;
  left: 0;
  visibility: hidden;
  appearance: none;
}
.sapMCbBg.sapMCbMarkChecked::before {
  content: '\e05b';
  display: inline-block;
  color: currentColor;
  font-family: var(--sapContent_IconFontFamily, 'SAP-icons');
  font-size: 1rem;
}
.sapMCbBgDis {
  opacity: var(--sapContent_DisabledOpacity, 0.4);
}
.sapMCbBgDis .sapMCbBg {
  cursor: default;
}
.sapMCb .sapMLabel {
  display: block;
  overflow: hidden;
  line-height: inherit;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.sapMCb > label {
  width: 100%;
  vertical-align: top;
}
.sapUiSizeCompact .sapMCb {
  height: 2rem;
  padding-left: 2rem;
  line-height: 2rem;
}
.sapUiSizeCompact .sapMCbBg {
  top: 0.5rem;
  left: 0.5rem;
  width: 1rem;
  height: 1rem;
  font-size: 0.75rem;
  line-height: 0.75rem;
}
.sapUiSizeCompact .sapMCbBg.sapMCbMarkChecked::before {
  font-size: 0.75rem;
}
html[dir='rtl'] .sapMCb {
  padding: 0 2.75rem 0 0.3125rem;
  text-align: right;
}
html[dir='rtl'] .sapMCbBg {
  right: 0.6875rem;
  left: auto;
}
html[dir='rtl'] .sapUiSizeCompact .sapMCb {
  padding: 0 2rem 0 0.3125rem;
}
html[dir='rtl'] .sapUiSizeCompact .sapMCbBg {
  right: 0.5rem;
  left: auto;
}
html[dir='rtl'] .sapMCb.sapMCbHasLabel .sapMLabelRequired .sapMLabelColonAndRequired::after {
  margin-right: 0.125rem;
  margin-left: 0;
}
</style>
