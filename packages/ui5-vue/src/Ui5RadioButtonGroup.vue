<script setup lang="ts">
import type { CSSProperties } from 'vue'
import type { Ui5RadioButtonSelectEvent } from './ui5RadioButton'
import type { Ui5RadioButtonGroupButton, Ui5RadioButtonGroupProps, Ui5RadioButtonGroupPublicApi, Ui5RadioButtonGroupSelectEvent } from './ui5RadioButtonGroup'
import { computed, provide, ref, useId, watch } from 'vue'
import { ui5RadioButtonGroupParentKey } from './ui5RadioButton'
import Ui5RadioButton from './Ui5RadioButton.vue'
import { ui5RadioButtonGroupMetadata } from './ui5RadioButtonGroup'

const props = withDefaults(defineProps<Ui5RadioButtonGroupProps>(), {
  width: null,
  columns: 1,
  editable: true,
  valueState: 'None',
  selectedIndex: 0,
  enabled: true,
  textDirection: 'Inherit',
  required: false,
  valueStateText: null,
  buttons: () => [],
  ariaLabel: '',
  ariaLabelledBy: () => [],
  ariaDescribedBy: () => [],
  tooltip: null,
})

const emit = defineEmits<{
  'update:selectedIndex': [index: number]
  'select': [event: Ui5RadioButtonGroupSelectEvent]
}>()
const generatedId = useId()
const controlId = computed(() => props.id || `ui5-radio-button-group-${generatedId}`)
const buttons = ref<Ui5RadioButtonGroupButton[]>([...props.buttons])
const selectedIndex = ref(props.selectedIndex)
const root = ref<HTMLElement | null>(null)
let api!: Ui5RadioButtonGroupPublicApi

watch(() => props.buttons, (value) => {
  buttons.value = [...value]
  if (selectedIndex.value >= value.length && value.length)
    setSelectedIndex(0)
}, { deep: true })
watch(() => props.selectedIndex, (value) => {
  selectedIndex.value = value
})

provide(ui5RadioButtonGroupParentKey, true)
const focusedIndex = ref<number | null>(null)

const visibleButtons = computed(() => buttons.value.map((button, index) => ({ button, index })).filter(({ button }) => button.visible !== false))
const wrapColumns = computed(() => props.columns > 1 && props.columns !== visibleButtons.value.length)
// RadioButtonGroupRenderer: column-major order, one sapMRbGCol per column unless all buttons fit one row.
const columnItems = computed(() => Array.from({ length: Math.max(1, props.columns) }, (_, column) =>
  visibleButtons.value.filter((_, position) => position % Math.max(1, props.columns) === column)))
const groupClasses = computed(() => ({
  sapMRbGTab: wrapColumns.value,
  sapMRbG1Row: props.columns > 1 && !wrapColumns.value,
}))
const groupStyle = computed<CSSProperties>(() => props.width ? { width: props.width } : {})
const labelledBy = computed(() => Array.isArray(props.ariaLabelledBy) ? props.ariaLabelledBy.join(' ') : props.ariaLabelledBy)
const describedBy = computed(() => Array.isArray(props.ariaDescribedBy) ? props.ariaDescribedBy.join(' ') : props.ariaDescribedBy)
// ItemNavigation is only attached while the group and at least one visible button are enabled.
const hasItemNavigation = computed(() => props.enabled && visibleButtons.value.some(({ button }) => button.enabled !== false))
const tabStopIndex = computed(() => {
  if (focusedIndex.value !== null)
    return focusedIndex.value
  if (selectedIndex.value >= 0 && buttons.value[selectedIndex.value]?.visible !== false && selectedIndex.value < buttons.value.length)
    return selectedIndex.value
  return visibleButtons.value.find(({ button }) => isButtonEnabled(button))?.index ?? -1
})

function isButtonEnabled(button: Ui5RadioButtonGroupButton) {
  return props.enabled && button.enabled !== false
}
function isButtonTabbable(button: Ui5RadioButtonGroupButton) {
  return isButtonEnabled(button) && props.editable && button.editable !== false
}
function itemId(button: Ui5RadioButtonGroupButton, index: number) {
  return button.id || `${controlId.value}-button-${index}`
}
function itemElement(index: number) {
  const button = buttons.value[index]
  return button ? document.getElementById(itemId(button, index)) : null
}
// sap.ui.core.delegate.ItemNavigation with cycling and the group's column count; disabled items are skipped.
function nextPosition(position: number, key: string, count: number) {
  const columns = Math.max(1, props.columns)
  if (key === 'Home')
    return 0
  if (key === 'End')
    return count - 1
  if (columns > 1 && key === 'ArrowDown') {
    if (position + columns < count)
      return position + columns
    const column = (position % columns) + 1
    return column >= columns || column >= count ? 0 : column
  }
  if (columns > 1 && key === 'ArrowUp') {
    if (position - columns >= 0)
      return position - columns
    const column = (position % columns) - 1 < 0 ? columns - 1 : (position % columns) - 1
    let last = column
    while (last + columns < count)
      last += columns
    return Math.min(last, count - 1)
  }
  const step = key === 'ArrowRight' || key === 'ArrowDown' ? 1 : -1
  return (position + step + count) % count
}
function onKeydown(event: KeyboardEvent) {
  const keys = ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp', 'Home', 'End']
  if (!hasItemNavigation.value || !keys.includes(event.key) || event.altKey || event.metaKey)
    return
  const items = visibleButtons.value
  const current = items.findIndex(({ index }) => itemElement(index)?.contains(event.target as Node))
  if (current < 0)
    return
  event.preventDefault()
  let position = nextPosition(current, event.key, items.length)
  const retryKey = event.key === 'Home' ? 'ArrowRight' : event.key === 'End' ? 'ArrowLeft' : event.key
  for (let attempts = 0; attempts < items.length && !isButtonEnabled(items[position]!.button); attempts++)
    position = nextPosition(position, retryKey, items.length)
  const { button, index } = items[position]!
  focusedIndex.value = index
  itemElement(index)?.focus()
  if (index !== selectedIndex.value && !event.ctrlKey && isButtonTabbable(button)) {
    setSelectedIndex(index)
    emit('select', makeSelectEvent(index))
  }
}
function makeSelectEvent(index: number): Ui5RadioButtonGroupSelectEvent {
  const parameters = Object.freeze({ selectedIndex: index })
  return {
    type: 'select',
    parameters,
    getId: () => 'select',
    getParameter: name => parameters[name],
    getParameters: () => parameters,
  }
}
function selectFromButton(index: number, event: Ui5RadioButtonSelectEvent) {
  if (!event.parameters.selected || !isButtonTabbable(buttons.value[index]!))
    return
  if (selectedIndex.value === index)
    return
  setSelectedIndex(index)
  emit('select', makeSelectEvent(index))
}
function getId() {
  return controlId.value
}
function getDomRef() {
  return root.value
}
function focus() {
  const candidate = root.value?.querySelector<HTMLElement>('[tabindex="0"]')
  candidate?.focus()
}
function getSelectedIndex() {
  return selectedIndex.value
}
function setSelectedIndex(index: number) {
  if (index < -1 || !Number.isInteger(index))
    return api
  const hadFocus = !!root.value?.contains(document.activeElement)
  selectedIndex.value = index
  focusedIndex.value = null
  emit('update:selectedIndex', index)
  if (hadFocus)
    itemElement(index)?.focus()
  return api
}
function getSelectedButton() {
  return buttons.value[selectedIndex.value]
}
function setSelectedButton(button: Ui5RadioButtonGroupButton | string | null) {
  if (button == null)
    return setSelectedIndex(-1)
  const index = typeof button === 'string' ? buttons.value.findIndex(item => item.id === button) : buttons.value.indexOf(button)
  if (index >= 0)
    setSelectedIndex(index)
  return api
}
function getButtons() {
  return [...buttons.value]
}
function addButton(button: Ui5RadioButtonGroupButton) {
  buttons.value.push(button)
  return api
}
function insertButton(button: Ui5RadioButtonGroupButton, index: number) {
  const position = Math.max(0, Math.min(index, buttons.value.length))
  buttons.value.splice(position, 0, button)
  if (selectedIndex.value >= position)
    setSelectedIndex(selectedIndex.value + 1)
  else if (buttons.value.length === 1)
    setSelectedIndex(0)
  return api
}
function removeButton(buttonOrIndex: Ui5RadioButtonGroupButton | string | number) {
  const index = typeof buttonOrIndex === 'number'
    ? buttonOrIndex
    : typeof buttonOrIndex === 'string'
      ? buttons.value.findIndex(button => button.id === buttonOrIndex)
      : buttons.value.indexOf(buttonOrIndex)
  if (index < 0 || index >= buttons.value.length)
    return undefined
  const [removed] = buttons.value.splice(index, 1)
  if (selectedIndex.value === index)
    setSelectedIndex(buttons.value.length ? 0 : -1)
  else if (selectedIndex.value > index)
    setSelectedIndex(selectedIndex.value - 1)
  return removed
}
function removeAllButtons() {
  const removed = buttons.value.splice(0)
  setSelectedIndex(-1)
  return removed
}
function destroyButtons() {
  removeAllButtons()
  return api
}
function indexOfButton(button: Ui5RadioButtonGroupButton | string) {
  return typeof button === 'string' ? buttons.value.findIndex(item => item.id === button) : buttons.value.indexOf(button)
}
function getFormFormattedValue() {
  return getSelectedButton()?.text ?? undefined
}
function getFormValueProperty() {
  return 'selectedIndex' as const
}
function getFormObservingProperties() {
  return ['selectedIndex'] as ['selectedIndex']
}
function getFormRenderAsControl() {
  return false as const
}
function toString() {
  return `Control sap.m.RadioButtonGroup#${controlId.value}`
}
api = {
  getId,
  getDomRef,
  focus,
  getSelectedIndex,
  setSelectedIndex,
  getSelectedButton,
  setSelectedButton,
  getButtons,
  addButton,
  insertButton,
  removeButton,
  removeAllButtons,
  destroyButtons,
  indexOfButton,
  getFormFormattedValue,
  getFormValueProperty,
  getFormObservingProperties,
  getFormRenderAsControl,
}
defineExpose({ ...api, getMetadata: () => ui5RadioButtonGroupMetadata, toString })
</script>

<template>
  <div
    :id="controlId" ref="root" class="sapMRbG" :class="groupClasses" :style="groupStyle" :title="tooltip || undefined"
    :dir="textDirection === 'Inherit' ? undefined : textDirection.toLowerCase()" role="radiogroup"
    :aria-disabled="enabled ? undefined : 'true'" :aria-readonly="editable ? undefined : 'true'" :aria-required="required ? 'true' : undefined"
    :aria-label="ariaLabel || undefined" :aria-labelledby="labelledBy || undefined" :aria-describedby="describedBy || undefined"
    :tabindex="hasItemNavigation ? -1 : undefined" @keydown="onKeydown"
  >
    <template v-if="wrapColumns">
      <div v-for="(items, column) in columnItems" :key="column" class="sapMRbGCol">
        <Ui5RadioButton
          v-for="{ button, index } in items" v-bind="button" :id="itemId(button, index)" :key="button.id || index"
          :group-name="controlId"
          :selected="selectedIndex === index" :tab-index="tabStopIndex === index ? 0 : -1"
          :enabled="isButtonEnabled(button)" :editable="editable && button.editable !== false" :value-state="valueState"
          @select="selectFromButton(index, $event)"
        />
      </div>
    </template>
    <template v-else>
      <Ui5RadioButton
        v-for="{ button, index } in visibleButtons" v-bind="button" :id="itemId(button, index)" :key="button.id || index"
        :group-name="controlId"
        :selected="selectedIndex === index" :tab-index="tabStopIndex === index ? 0 : -1"
        :enabled="isButtonEnabled(button)" :editable="editable && button.editable !== false" :value-state="valueState"
        @select="selectFromButton(index, $event)"
      />
    </template>
  </div>
</template>
