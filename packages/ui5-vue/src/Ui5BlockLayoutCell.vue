<script setup lang="ts">
import type { Ui5BlockLayoutCellColorSet, Ui5BlockLayoutCellColorShade, Ui5BlockLayoutCellProps, Ui5BlockLayoutCellPublicApi, Ui5BlockLayoutCellRowContext } from './ui5BlockLayout'
import { computed, getCurrentInstance, ref, useId, useSlots, watch } from 'vue'
import { ui5SlotChildren } from './internal/ui5SlotChildren'
import { blockLayoutCellColorClass } from './ui5BlockLayout'
import { ui5BlockLayoutCellMetadata } from './ui5BlockLayoutMetadata'
import { withUi5ControlBase } from './ui5ControlBase'

type Alignment = NonNullable<Ui5BlockLayoutCellProps['titleAlignment']>
type Level = NonNullable<Ui5BlockLayoutCellProps['titleLevel']>

/**
 * sap.ui.layout.BlockLayoutCell (BlockLayoutCellRenderer): sapUiBlockLayoutCell with the optional color class, the flex
 * size from the row arrangement (or the width in % in a scrollable row) and sapUiBlockCellContent with the title
 * (h2 for Auto, or the titleLink slot) followed by the content.
 */
const props = withDefaults(defineProps<Ui5BlockLayoutCellProps & { rowContext?: Ui5BlockLayoutCellRowContext }>(), {
  id: undefined,
  title: '',
  titleAlignment: 'Begin',
  titleLevel: 'Auto',
  width: 0,
  backgroundColorSet: undefined,
  backgroundColorShade: undefined,
  layoutData: undefined,
  rowContext: undefined,
})
const emit = defineEmits<{
  'update:title': [value: string]
  'update:titleAlignment': [value: Alignment]
  'update:titleLevel': [value: Level]
  'update:width': [value: number]
  'update:backgroundColorSet': [value: Ui5BlockLayoutCellColorSet]
  'update:backgroundColorShade': [value: Ui5BlockLayoutCellColorShade]
}>()
const slots = useSlots()
const generatedId = useId()
const controlId = computed(() => props.id || `ui5-block-layout-cell-${generatedId}`)
const root = ref<HTMLElement | null>(null)
const title = ref(props.title)
const titleAlignment = ref<Alignment>(props.titleAlignment)
const titleLevel = ref<Level>(props.titleLevel)
const width = ref(props.width)
const backgroundColorSet = ref(props.backgroundColorSet)
const backgroundColorShade = ref(props.backgroundColorShade)
watch(() => props.title, value => title.value = value)
watch(() => props.titleAlignment, value => titleAlignment.value = value)
watch(() => props.titleLevel, value => titleLevel.value = value)
watch(() => props.width, value => width.value = value)
watch(() => props.backgroundColorSet, value => backgroundColorSet.value = value)
watch(() => props.backgroundColorShade, value => backgroundColorShade.value = value)

const colorClass = computed(() => blockLayoutCellColorClass(backgroundColorSet.value, backgroundColorShade.value))
const cellStyle = computed(() => {
  if (props.rowContext?.scrollable)
    return width.value !== 0 ? { width: `${width.value}%` } : undefined
  const flex = props.rowContext?.flexWidth
  return flex === undefined ? undefined : { flex: String(flex) }
})
const hasTitle = computed(() => Boolean(title.value) || Boolean(slots.titleLink))
const titleTag = computed(() => titleLevel.value === 'Auto' ? 'h2' : titleLevel.value.toLowerCase())
const hasContent = () => ui5SlotChildren(slots.default?.()).length > 0

function setter<T>(target: { value: T }, event: string) {
  return (value: T) => {
    target.value = value
    ;(emit as (name: string, value: T) => void)(event, value)
    return exposed
  }
}
let exposed: Ui5BlockLayoutCellPublicApi
const api: Ui5BlockLayoutCellPublicApi = {
  getId: () => controlId.value,
  getDomRef: () => root.value,
  getMetadata: () => ui5BlockLayoutCellMetadata,
  isA: name => Array.isArray(name) ? name.some(type => ui5BlockLayoutCellMetadata.isA(type)) : ui5BlockLayoutCellMetadata.isA(name),
  getTitle: () => title.value,
  setTitle: setter(title, 'update:title'),
  getTitleAlignment: () => titleAlignment.value,
  setTitleAlignment: setter(titleAlignment, 'update:titleAlignment'),
  getTitleLevel: () => titleLevel.value,
  setTitleLevel: setter(titleLevel, 'update:titleLevel'),
  getWidth: () => width.value,
  setWidth: setter(width, 'update:width'),
  getBackgroundColorSet: () => backgroundColorSet.value,
  setBackgroundColorSet: setter(backgroundColorSet, 'update:backgroundColorSet'),
  getBackgroundColorShade: () => backgroundColorShade.value,
  setBackgroundColorShade: setter(backgroundColorShade, 'update:backgroundColorShade'),
}
exposed = withUi5ControlBase(api, ui5BlockLayoutCellMetadata, { instance: getCurrentInstance() }) as Ui5BlockLayoutCellPublicApi
defineExpose(exposed)
</script>

<template>
  <div :id="controlId" ref="root" class="sapUiBlockLayoutCell" :class="[colorClass, ...(rowContext?.classes ?? [])]" :style="cellStyle">
    <div class="sapUiBlockCellContent" :class="{ sapUiBlockCellCenteredContent: titleAlignment === 'Center' }">
      <component :is="titleTag" v-if="hasTitle" :id="`${controlId}-Title`" class="sapUiBlockCellTitle" :class="[`sapUiBlockCell${titleAlignment}`, { sapUiBlockCellTitleNoContent: !hasContent() }]">
        <slot v-if="$slots.titleLink" name="titleLink" />
        <template v-else>
          {{ title }}
        </template>
      </component>
      <slot />
    </div>
  </div>
</template>
