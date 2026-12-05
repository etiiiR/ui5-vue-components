<script setup lang="ts">
import type { Ui5RadioButtonProps, Ui5RadioButtonSelectEvent } from './ui5RadioButton'
import { computed, getCurrentInstance, inject, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'
import { withUi5ControlBase } from './ui5ControlBase'
import Ui5Label from './Ui5Label.vue'
import { deselectUi5RadioButtonGroup, registerUi5RadioButton, ui5RadioButtonGroupParentKey } from './ui5RadioButton'
import { ui5RadioButtonMetadata } from './ui5RadioButtonMetadata'
import { getUi5ValueStateMessage } from './ui5ValueStateMessages'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<Ui5RadioButtonProps>(), {
  selected: false,
  groupName: 'sapMRbDefaultGroup',
  text: null,
  enabled: true,
  editable: true,
  width: '',
  useEntireWidth: false,
  activeHandling: true,
  valueState: 'None',
  textAlign: 'Begin',
  textDirection: 'Inherit',
  wrapping: false,
  wrappingType: 'Normal',
  tooltip: '',
  valueStateText: '',
  ariaLabel: '',
  ariaLabelledBy: () => [],
  ariaDescribedBy: () => [],
  tabIndex: undefined,
})
const emit = defineEmits<{
  'update:selected': [value: boolean]
  'select': [event: Ui5RadioButtonSelectEvent]
}>()
const generatedId = useId()
const id = computed(() => props.id || `ui5-radio-button-${generatedId}`)
const selected = ref(props.selected)
const root = ref<HTMLElement | null>(null)
const canSelect = computed(() => props.enabled && props.editable)
let unregisterGroup: (() => void) | undefined
function fireSelect(value: boolean) {
  const parameters = Object.freeze({ selected: value })
  const selectEvent: Ui5RadioButtonSelectEvent = {
    type: 'select',
    parameters,
    getId: () => 'select',
    getParameter: name => parameters[name],
    getParameters: () => parameters,
  }
  emit('select', selectEvent)
}
function deselectFromGroup() {
  if (!selected.value)
    return
  selected.value = false
  emit('update:selected', false)
  fireSelect(false)
}
function registerGroup() {
  unregisterGroup?.()
  unregisterGroup = registerUi5RadioButton(props.groupName, deselectFromGroup)
  if (selected.value)
    deselectUi5RadioButtonGroup(props.groupName, deselectFromGroup)
}
onMounted(registerGroup)
onBeforeUnmount(() => unregisterGroup?.())
watch(() => props.groupName, registerGroup)
watch(() => props.selected, (value) => {
  selected.value = value
  if (value && unregisterGroup)
    deselectUi5RadioButtonGroup(props.groupName, deselectFromGroup)
})
const inGroup = inject(ui5RadioButtonGroupParentKey, false)
const readOnly = computed(() => !props.enabled || !props.editable)
const touched = ref(false)
const valueStateClasses: Record<string, string | undefined> = { Error: 'sapMRbErr', Warning: 'sapMRbWarn', Success: 'sapMRbSucc', Information: 'sapMRbInfo' }
const classes = computed(() => [
  'sapMRb',
  props.wrapping && 'sapMRbWrapped',
  selected.value && 'sapMRbSel',
  !props.enabled ? 'sapMRbDis' : !props.editable && 'sapMRbRo',
  !readOnly.value && valueStateClasses[props.valueState],
  touched.value && 'sapMRbBTouched',
  props.text && 'sapMRbHasLabel',
])
const rootStyle = computed(() => props.useEntireWidth && props.width ? { width: props.width } : undefined)
// RadioButtonRenderer.getTooltipText: valueStateText wins, else ValueStateSupport.enrichTooltip.
const tooltipText = computed(() => {
  if (props.valueStateText)
    return (props.tooltip ? `${props.tooltip} - ` : '') + props.valueStateText
  const stateText = getUi5ValueStateMessage(props.valueState)
  return [props.tooltip, stateText].filter(Boolean).join(' - ')
})
const labelledBy = computed(() => [...new Set([...props.ariaLabelledBy, `${id.value}-label`])].join(' '))
const describedBy = computed(() => [...new Set([...props.ariaDescribedBy, ...(tooltipText.value ? [`${id.value}-Descr`] : [])])].join(' ') || undefined)

function focus() {
  root.value?.focus()
}
function onTouchStart() {
  if (props.enabled && props.activeHandling)
    touched.value = true
}
function onKeydown(event: KeyboardEvent) {
  if (event.key === ' ' || event.key === 'Enter') {
    event.preventDefault()
    selectFromUser()
    return
  }
  // RadioButton._keyboardHandler: a group parent navigates through its ItemNavigation instead.
  if (inGroup)
    return
  const navigation = ({ ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1, Home: 'home', End: 'end' } as const)[event.key]
  if (navigation === undefined)
    return
  event.preventDefault()
  const candidates = [...document.querySelectorAll<HTMLElement>('.sapMRb[data-ui5-radio-group]')]
    .filter(candidate => candidate.dataset.ui5RadioGroup === props.groupName && !candidate.classList.contains('sapMRbDis'))
  const index = candidates.indexOf(root.value as HTMLElement)
  const nextIndex = navigation === 'home' ? 0 : navigation === 'end' ? candidates.length - 1 : Math.max(0, Math.min(candidates.length - 1, index + navigation))
  const next = candidates[nextIndex] ?? root.value
  next?.focus()
  if (next && next !== root.value && !event.ctrlKey && !next.classList.contains('sapMRbSel') && !next.classList.contains('sapMRbRo'))
    next.click()
}
function selectFromUser() {
  if (!canSelect.value)
    return
  root.value?.focus()
  if (selected.value)
    return
  selected.value = true
  deselectUi5RadioButtonGroup(props.groupName, deselectFromGroup)
  emit('update:selected', true)
  fireSelect(true)
}
function setSelected(value: boolean) {
  selected.value = value
  if (value)
    deselectUi5RadioButtonGroup(props.groupName, deselectFromGroup)
  emit('update:selected', value)
}
defineExpose(withUi5ControlBase({ focus, getId: () => id.value, getDomRef: () => root.value, getSelected: () => selected.value, setSelected }, ui5RadioButtonMetadata, { instance: getCurrentInstance() }))
</script>

<template>
  <div
    :id="id" ref="root" :class="classes" :style="rootStyle" :title="tooltipText || undefined" role="radio"
    :aria-checked="selected" :aria-disabled="readOnly ? 'true' : undefined"
    :aria-label="ariaLabel || undefined" :aria-labelledby="labelledBy" :aria-describedby="describedBy"
    :tabindex="enabled ? (tabIndex ?? 0) : undefined" :data-ui5-radio-group="groupName" v-bind="$attrs"
    @click="selectFromUser" @keydown="onKeydown" @touchstart.passive="onTouchStart" @touchend="touched = false"
  >
    <div class="sapMRbB" :class="{ sapMRbHoverable: !readOnly }">
      <svg xmlns="http://www.w3.org/2000/svg" version="1.0" role="presentation" class="sapMRbSvg">
        <circle :id="`${id}-Button`" stroke="black" r="50%" stroke-width="2" fill="none" class="sapMRbBOut" />
        <circle stroke-width="10" class="sapMRbBInn" />
      </svg>
      <input
        :id="`${id}-RB`" type="radio" tabindex="-1" :name="groupName" :checked="selected"
        :disabled="!enabled" :readonly="enabled && readOnly ? true : undefined"
      >
    </div>
    <Ui5Label
      :id="`${id}-label`" class="sapMRbBLabel" :text="text" :width="useEntireWidth ? 'auto' : width || null"
      :text-direction="textDirection" :text-align="textAlign" :wrapping-type="wrappingType" :wrapping="wrapping"
    />
    <span v-if="tooltipText" :id="`${id}-Descr`" style="display: none">{{ tooltipText }}</span>
  </div>
</template>
