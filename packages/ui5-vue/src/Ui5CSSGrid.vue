<script setup lang="ts">
import type { Ui5CSSGridAutoFlow, Ui5CSSGridItemLayoutData, Ui5CSSGridLayout, Ui5CSSGridLayoutChangeEvent, Ui5CSSGridProps, Ui5CSSGridPublicApi, Ui5ResponsiveColumnItemLayoutData } from './ui5CSSGrid'
import { cloneVNode, computed, getCurrentInstance, ref, useId, useSlots, watch } from 'vue'
import { ui5SlotChildren } from './internal/ui5SlotChildren'
import { withUi5ControlBase } from './ui5ControlBase'
import { cssGridItemStyle, cssGridLayoutRendering } from './ui5CSSGrid'
import { ui5CSSGridMetadata } from './ui5CSSGridMetadata'
import { useUi5GridLayoutDelegate } from './useUi5GridLayoutDelegate'

type GridProperty = 'gridTemplateColumns' | 'gridTemplateRows' | 'gridRowGap' | 'gridColumnGap' | 'gridGap' | 'gridAutoRows' | 'gridAutoColumns'

/**
 * sap.ui.layout.cssgrid.CSSGrid (CSSGridRenderer + GridLayoutDelegate): a display:grid container. Without a customLayout
 * the CSSGrid properties form a GridBasicLayout; GridBoxLayout, GridResponsiveLayout and ResponsiveColumnLayout are
 * responsive and update their size classes / grid styles on resize. Item layoutData becomes the item's grid styles.
 */
const props = withDefaults(defineProps<Ui5CSSGridProps>(), {
  id: undefined,
  width: '100%',
  gridTemplateColumns: '',
  gridTemplateRows: '',
  gridRowGap: '',
  gridColumnGap: '',
  gridGap: '',
  gridAutoRows: '',
  gridAutoColumns: '',
  gridAutoFlow: 'Row',
  customLayout: null,
})
const emit = defineEmits<{
  'layoutChange': [event: Ui5CSSGridLayoutChangeEvent]
  'update:width': [value: string]
  'update:customLayout': [value: Ui5CSSGridLayout | null]
  'update:gridTemplateColumns': [value: string]
  'update:gridTemplateRows': [value: string]
  'update:gridRowGap': [value: string]
  'update:gridColumnGap': [value: string]
  'update:gridGap': [value: string]
  'update:gridAutoRows': [value: string]
  'update:gridAutoColumns': [value: string]
  'update:gridAutoFlow': [value: Ui5CSSGridAutoFlow]
}>()
const slots = useSlots()
const generatedId = useId()
const controlId = computed(() => props.id || `ui5-css-grid-${generatedId}`)
const root = ref<HTMLElement | null>(null)
const width = ref(props.width)
const customLayout = ref(props.customLayout)
const gridProperties = ref<Record<GridProperty, string>>({
  gridTemplateColumns: props.gridTemplateColumns,
  gridTemplateRows: props.gridTemplateRows,
  gridRowGap: props.gridRowGap,
  gridColumnGap: props.gridColumnGap,
  gridGap: props.gridGap,
  gridAutoRows: props.gridAutoRows,
  gridAutoColumns: props.gridAutoColumns,
})
const gridAutoFlow = ref(props.gridAutoFlow)
watch(() => props.width, value => width.value = value)
watch(() => props.customLayout, value => customLayout.value = value)
watch(() => props.gridAutoFlow, value => gridAutoFlow.value = value)
for (const name of Object.keys(gridProperties.value) as GridProperty[])
  watch(() => props[name], value => gridProperties.value[name] = value)

/** CSSGrid#getGridLayoutConfiguration: the customLayout or a GridBasicLayout from the CSSGrid properties. */
const layout = computed<Ui5CSSGridLayout>(() => customLayout.value ?? { type: 'GridBasicLayout', ...gridProperties.value, gridAutoFlow: gridAutoFlow.value })

const { gridWidth, parentWidth, windowWidth } = useUi5GridLayoutDelegate(root)

const rendering = computed(() => {
  const result = cssGridLayoutRendering(layout.value, { gridWidth: gridWidth.value, parentWidth: parentWidth.value, windowWidth: windowWidth.value })
  const style: Record<string, string> = {}
  if (width.value)
    style.width = width.value
  return { ...result, style: { ...style, ...result.style } }
})

// GridResponsiveLayout fires layoutChange when a resize switches the active settings; ResponsiveColumnLayout on every new range.
watch(() => rendering.value.layoutName, (name, previous) => {
  if (!name || name === previous)
    return
  if (layout.value.type === 'GridResponsiveLayout' && previous === null)
    return
  const parameters = Object.freeze({ layout: name })
  emit('layoutChange', { type: 'layoutChange', parameters, getParameter: () => parameters.layout })
})

function Items() {
  return ui5SlotChildren(slots.default?.()).map((child) => {
    const childProps = child.props ?? {}
    const layoutData = (childProps.layoutData ?? childProps['layout-data']) as Ui5CSSGridItemLayoutData | Ui5ResponsiveColumnItemLayoutData | undefined
    const itemStyle = Object.fromEntries(cssGridItemStyle(layoutData))
    if (!layoutData && !rendering.value.itemClass)
      return child
    return cloneVNode(child, { 'layoutData': undefined, 'layout-data': undefined, 'class': rendering.value.itemClass, 'style': Object.keys(itemStyle).length ? itemStyle : undefined })
  })
}

let exposed: Ui5CSSGridPublicApi
function gridSetter(name: GridProperty) {
  return (value: string) => {
    gridProperties.value[name] = value
    ;(emit as (event: string, value: string) => void)(`update:${name}`, value)
    return exposed
  }
}
const api: Ui5CSSGridPublicApi = {
  getId: () => controlId.value,
  getDomRef: () => root.value,
  getMetadata: () => ui5CSSGridMetadata,
  isA: name => Array.isArray(name) ? name.some(type => ui5CSSGridMetadata.isA(type)) : ui5CSSGridMetadata.isA(name),
  getWidth: () => width.value,
  setWidth(value) {
    width.value = value
    emit('update:width', value)
    return exposed
  },
  getGridTemplateColumns: () => gridProperties.value.gridTemplateColumns,
  setGridTemplateColumns: gridSetter('gridTemplateColumns'),
  getGridTemplateRows: () => gridProperties.value.gridTemplateRows,
  setGridTemplateRows: gridSetter('gridTemplateRows'),
  getGridRowGap: () => gridProperties.value.gridRowGap,
  setGridRowGap: gridSetter('gridRowGap'),
  getGridColumnGap: () => gridProperties.value.gridColumnGap,
  setGridColumnGap: gridSetter('gridColumnGap'),
  getGridGap: () => gridProperties.value.gridGap,
  setGridGap: gridSetter('gridGap'),
  getGridAutoRows: () => gridProperties.value.gridAutoRows,
  setGridAutoRows: gridSetter('gridAutoRows'),
  getGridAutoColumns: () => gridProperties.value.gridAutoColumns,
  setGridAutoColumns: gridSetter('gridAutoColumns'),
  getGridAutoFlow: () => gridAutoFlow.value,
  setGridAutoFlow(value) {
    gridAutoFlow.value = value
    emit('update:gridAutoFlow', value)
    return exposed
  },
  getCustomLayout: () => customLayout.value,
  setCustomLayout(value) {
    customLayout.value = value
    emit('update:customLayout', value)
    return exposed
  },
  getGridDomRefs: () => root.value ? [root.value] : [],
  getGridLayoutConfiguration: () => layout.value,
}
exposed = withUi5ControlBase(api, ui5CSSGridMetadata, { instance: getCurrentInstance() }) as Ui5CSSGridPublicApi
defineExpose(exposed)
</script>

<template>
  <div :id="controlId" ref="root" :class="rendering.classes" :style="rendering.style">
    <Items />
  </div>
</template>
