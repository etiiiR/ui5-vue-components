<script setup lang="ts">
import type { Ui5ElementTooltip } from './ui5ElementTooltip'
import type { Ui5ToolbarSeparatorOverflowControl, Ui5ToolbarSeparatorProps, Ui5ToolbarSeparatorPublicApi } from './ui5ToolbarSeparator'
import { computed, getCurrentInstance, ref, shallowRef, toRaw, useAttrs, useId, watch } from 'vue'
import { withUi5ControlBase } from './ui5ControlBase'
import { createUi5ControlStyleClassApi } from './ui5ControlStyleClassApi'
import { getTooltipAsString, getTooltipText } from './ui5ElementTooltip'
import { ui5ToolbarSeparatorMetadata } from './ui5ToolbarSeparatorMetadata'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<Ui5ToolbarSeparatorProps>(), {
  visible: true,
  tooltip: null,
})
const emit = defineEmits<{ 'update:visible': [value: boolean], 'update:tooltip': [value: Ui5ElementTooltip], 'update:layoutData': [value: unknown] }>()

const attrs = useAttrs()
const generatedId = useId()
const root = ref<HTMLDivElement | null>(null)
const controlId = computed(() => props.id || `ui5-toolbar-separator-${generatedId}`)
const visibleValue = ref(props.visible)
watch(() => props.visible, value => visibleValue.value = value)
const tooltipValue = shallowRef<Ui5ElementTooltip>(props.tooltip ?? null)
watch(() => props.tooltip, value => tooltipValue.value = value ?? null)
const layoutDataValue = shallowRef<unknown>(props.layoutData ?? null)
watch(() => props.layoutData, value => setLayoutData(toRaw(value ?? null), false))
const overflowed = ref(false)
const styleClasses = ref<string[]>([])
const classes = computed(() => ({
  sapMTBSeparatorOverflowToolbar: overflowed.value,
}))
let api!: Ui5ToolbarSeparatorPublicApi

function onBeforeEnterOverflow(control: Ui5ToolbarSeparatorOverflowControl) {
  if (control.getId() === controlId.value)
    overflowed.value = true
  else
    control.getDomRef()?.classList.add('sapMTBSeparatorOverflowToolbar')
}

function onAfterExitOverflow(control: Ui5ToolbarSeparatorOverflowControl) {
  if (control.getId() === controlId.value)
    overflowed.value = false
  else
    control.getDomRef()?.classList.remove('sapMTBSeparatorOverflowToolbar')
}

function setVisible(value: boolean) {
  visibleValue.value = value
  emit('update:visible', value)
  return api
}

function setProperty(name: 'visible', value: boolean) {
  return setVisible(value)
}

function setTooltip(value: Ui5ElementTooltip) {
  tooltipValue.value = value
  emit('update:tooltip', value)
  return api
}

function setLayoutData(value: unknown, notify = true) {
  layoutDataValue.value = value
  if (notify)
    emit('update:layoutData', value)
  return api
}

function getAggregation(name: string) {
  return name === 'tooltip' ? tooltipValue.value : name === 'layoutData' ? layoutDataValue.value : null
}

function removeAggregation(name: string, value?: unknown) {
  const current = getAggregation(name)
  if (current == null || (value !== undefined && value !== current))
    return null
  if (name === 'tooltip')
    setTooltip(null)
  else if (name === 'layoutData')
    setLayoutData(null)
  else
    return null
  return current
}

function destroyAggregation(name: string) {
  const removed = removeAggregation(name) as { destroy?: () => unknown } | null
  removed?.destroy?.()
  return api
}

if (props.layoutData != null)
  setLayoutData(toRaw(props.layoutData), false)

function getOverflowToolbarConfig() {
  return {
    canOverflow: true as const,
    onBeforeEnterOverflow,
    onAfterExitOverflow,
  }
}

const styleClassApi = createUi5ControlStyleClassApi(
  () => styleClasses.value,
  value => styleClasses.value = value,
  () => root.value,
  () => api,
)

api = {
  getId: () => controlId.value,
  getIdForLabel: () => controlId.value,
  getDomRef: () => root.value,
  getVisible: () => visibleValue.value,
  setVisible,
  getProperty: () => visibleValue.value,
  setProperty,
  getTooltip: () => tooltipValue.value,
  setTooltip,
  getTooltip_AsString: () => getTooltipAsString(tooltipValue.value),
  getTooltip_Text: () => getTooltipText(tooltipValue.value),
  getLayoutData: () => layoutDataValue.value,
  setLayoutData,
  destroyLayoutData: () => setLayoutData(null),
  destroyTooltip: () => setTooltip(null),
  getAggregation,
  setAggregation: (name, value) => {
    if (name === 'tooltip')
      return setTooltip(value as Ui5ElementTooltip)
    if (name === 'layoutData')
      return setLayoutData(value)
    throw new Error(`Aggregation "${name}" does not exist in sap.m.ToolbarSeparator`)
  },
  removeAggregation,
  destroyAggregation,
  ...styleClassApi,
  getMetadata: () => ui5ToolbarSeparatorMetadata,
  isA: name => ui5ToolbarSeparatorMetadata.isA(name),
  toString: () => `Element sap.m.ToolbarSeparator#${controlId.value}`,
  getOverflowToolbarConfig,
}

defineExpose(withUi5ControlBase(api, ui5ToolbarSeparatorMetadata, { instance: getCurrentInstance() }))
</script>

<template>
  <span
    v-if="!visibleValue"
    :id="`sap-ui-invisible-${controlId}`"
    :data-sap-ui="`sap-ui-invisible-${controlId}`"
    aria-hidden="true"
    class="sapUiHiddenPlaceholder"
  />
  <div v-else v-bind="attrs" :id="controlId" ref="root" :title="getTooltipAsString(tooltipValue)" class="sapMTBSeparator" :class="[classes, styleClasses]" role="separator" />
</template>

<style>
.sapMTBSeparator {
  width: 0.0625rem;
  height: 2rem;
  background: var(--sapToolbar_SeparatorColor);
}

.sapMTBSeparator.sapMTBSeparatorOverflowToolbar {
  height: 0.0625rem;
  margin: 0.375rem 0.1875rem;
  width: 100%;
  background: var(--sapToolbar_SeparatorColor);
}

.sapUiSizeCompact .sapMTBSeparator {
  height: 1.5rem;
}
</style>
