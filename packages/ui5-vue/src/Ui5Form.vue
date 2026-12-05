<script setup lang="ts">
import type { VNode } from 'vue'
import type { Ui5FormLayoutContainer } from './internal/ui5FormGridLayout'
import type { Ui5ColumnLayout, Ui5FormColumnContainerEntry, Ui5FormProps, Ui5GridLayout, Ui5ResponsiveGridLayout } from './ui5Form'
import { cloneVNode, computed, Fragment, h, provide, ref, shallowRef, useId, useTemplateRef } from 'vue'
import { useUi5FormElementParts } from './internal/ui5FormElementParts'
import { renderUi5FormGridLayout, ui5VNodeSlots } from './internal/ui5FormGridLayout'
import { renderUi5FormResponsiveLayout } from './internal/ui5FormResponsiveLayout'
import { ui5SlotChildren } from './internal/ui5SlotChildren'
import { columnLayoutMedia, resolveUi5FormLayout, responsiveGridContainerData, responsiveGridLayoutSettings, responsiveGridMainDefaultSpan, ui5FormColumnRegistryKey, ui5FormConfigKey, ui5FormLayoutKey, ui5FormResponsiveGridKey, ui5FormVisibilityKey } from './ui5Form'
import Ui5FormContainer from './Ui5FormContainer.vue'
import { gridItemClasses, gridMediaForContainer, gridRootRendering } from './ui5Grid'
import { toUi5GridData } from './ui5GridData'
import Ui5Title from './Ui5Title.vue'
import { useUi5GridLayoutDelegate } from './useUi5GridLayoutDelegate'

const props = withDefaults(defineProps<Ui5FormProps>(), {
  layout: () => ({ type: 'ColumnLayout' }),
  editable: false,
})
const slots = defineSlots<{
  default?: () => unknown
  title?: () => unknown
  toolbar?: () => unknown
}>()

const root = useTemplateRef<HTMLElement>('root')
const generatedId = useId()
const id = computed(() => props.id ?? `ui5-form-${generatedId}`)
const { gridWidth } = useUi5GridLayoutDelegate(root)
const state = computed(() => resolveUi5FormLayout(props.layout, gridWidth.value, props.editable))
const count = shallowRef(0)
provide(ui5FormLayoutKey, state)
provide(ui5FormConfigKey, computed(() => props.layout))
provide(ui5FormVisibilityKey, {
  count,
  register() {
    count.value++
    return () => {
      count.value--
    }
  },
})
/**
 * ColumnLayout: SAPUI5's DOM (FormRenderer + ColumnLayoutRenderer). The visible containers register here so each one can
 * compute its span from all of them (ColumnLayout#_getContainerSize), in document order.
 */
const isColumnLayout = computed(() => props.layout.type === 'ColumnLayout')
const columnEntries = shallowRef<Ui5FormColumnContainerEntry[]>([])
let order = 0
function sortedEntries(entries: Ui5FormColumnContainerEntry[]) {
  return [...entries].sort((left, right) => left.order - right.order)
}
provide(ui5FormColumnRegistryKey, {
  entries: columnEntries,
  nextOrder: () => order++,
  register(entry) {
    columnEntries.value = sortedEntries([...columnEntries.value.filter(item => item.id !== entry.id), entry])
    return () => {
      columnEntries.value = columnEntries.value.filter(item => item !== entry)
    }
  },
})
const columnSettings = computed(() => {
  const layout = props.layout as Ui5ColumnLayout
  return { columnsM: layout.columnsM ?? 1, columnsL: layout.columnsL ?? 2, columnsXL: layout.columnsXL ?? 2, labelCellsLarge: layout.labelCellsLarge ?? 4, backgroundDesign: layout.backgroundDesign ?? 'Translucent', breakpointOffset: layout.breakpointOffset ?? 0 }
})
const columnLayoutClasses = computed(() => {
  const settings = columnSettings.value
  const classes = ['sapUiFormCL']
  if (slots.toolbar)
    classes.push('sapUiFormToolbar')
  if (settings.backgroundDesign !== 'Transparent')
    classes.push(`sapUiFormBackgr${settings.backgroundDesign}`)
  if (gridWidth.value) {
    const media = columnLayoutMedia(gridWidth.value, settings)
    classes.push(`sapUiFormCLMedia-Std-${media.media}`, media.wide ? 'sapUiFormCLWideColumns' : 'sapUiFormCLSmallColumns')
  }
  return classes
})
/**
 * ColumnLayoutRenderer#renderContainers: one container without layout data is rendered without the content div. Decided
 * from the slot (not the registry) so mounting containers never toggles the wrapper and remounts them.
 */
function columnContentWrapper() {
  const containers = ui5SlotChildren(slots.default?.()).filter(node => node.type === Ui5FormContainer && node.props?.visible !== false)
  return !(containers.length === 1 && !(containers[0]!.props?.layoutData ?? containers[0]!.props?.['layout-data']))
}
/** FormRenderer: role "region" when the layout has labelled containers (ColumnLayout#hasLabelledContainers). */
const columnRole = computed(() => columnEntries.value.length !== 1 || !props.editable || columnEntries.value[0]!.labelled ? 'region' : 'form')
const columnTitleId = computed(() => slots.toolbar ? undefined : props.title || slots.title ? `${id.value}--title` : undefined)
const columnLabelledBy = computed(() => [...(props.ariaLabelledBy ?? []), columnTitleId.value].filter(Boolean).join(' ') || undefined)
/**
 * ResponsiveGridLayout (ResponsiveGridLayoutRenderer): several containers (or singleContainerFullSize false) are items
 * of the main Grid "--Grid" with the container GridData (or the computed line breaks and row classes); a single
 * container renders itself. The containers render their panel / Grid of labels and fields.
 */
const isResponsiveGrid = computed(() => props.layout.type === 'ResponsiveGridLayout')
const gridSettings = computed(() => responsiveGridLayoutSettings(props.layout as Ui5ResponsiveGridLayout))
function visibleContainerNodes(): VNode[] {
  return ui5SlotChildren(slots.default?.()).filter(node => node.type === Ui5FormContainer && node.props?.visible !== false)
}
function usesMainGrid(count = visibleContainerNodes().length) {
  return count > 1 || !gridSettings.value.singleContainerFullSize
}
provide(ui5FormResponsiveGridKey, {
  mainGridMedia: () => isResponsiveGrid.value && usesMainGrid() && gridWidth.value ? gridMediaForContainer(gridWidth.value) : null,
  visibleContainers: () => visibleContainerNodes().length,
})
function containerLabelled(node: VNode) {
  const childSlots = node.children && typeof node.children === 'object' && !Array.isArray(node.children) ? node.children as Record<string, unknown> : {}
  return Boolean(node.props?.title || childSlots.title || childSlots.toolbar || node.props?.expandable)
}
function responsiveGridContent() {
  const containers = visibleContainerNodes()
  if (!usesMainGrid(containers.length))
    return h(Fragment, null, ui5SlotChildren(slots.default?.()))
  const settings = gridSettings.value
  const context = { defaultSpan: responsiveGridMainDefaultSpan(settings), defaultIndent: 'XL0 L0 M0 S0', spanXLChanged: settings.columnsXL >= 0, indentXLChanged: false }
  const root = gridRootRendering({ width: '100%', vSpacing: 0, hSpacing: 0, position: 'Left' }, gridWidth.value ? gridMediaForContainer(gridWidth.value) : 'Desktop')
  const dataOf = (node: VNode | undefined) => node ? toUi5GridData(node.props?.layoutData ?? node.props?.['layout-data']) : null
  return h('div', { id: `${id.value}--Grid`, class: [...root.classes, 'sapUiFormResGridMain', 'sapUiRespGridOverflowHidden'] }, containers.map((node, index) => {
    const containerId = (node.props?.id as string | undefined) ?? `${id.value}-c${index}`
    const itemId = containerLabelled(node) ? `${containerId}---Panel` : `${containerId}--Grid`
    const data = dataOf(node) ?? responsiveGridContainerData(settings, index + 1, containers.length, dataOf(containers[index + 1]))
    return h('div', { id: `${id.value}--Grid-wrapperfor-${itemId}`, class: gridItemClasses(data, context, true) }, [cloneVNode(node, { id: containerId })])
  }))
}
/** FormLayout#hasLabelledContainers: role "region" when a container is labelled. */
const responsiveGridRole = () => visibleContainerNodes().some(node => containerLabelled(node) || (node.props?.ariaLabelledBy as string[] | undefined)?.length) ? 'region' : 'form'
/**
 * GridLayout (GridLayoutRenderer): the layout is a table; half-grid containers share its rows, so the Form renders the
 * containers' headers, labels and fields itself.
 */
const isGridLayout = computed(() => props.layout.type === 'GridLayout')
const { parts: elementParts } = useUi5FormElementParts()
const localExpanded = ref<Record<string, boolean>>({})
function flag(value: unknown) {
  return value === true || value === ''
}
function layoutContainers(): Ui5FormLayoutContainer[] {
  return visibleContainerNodes().map((node, index) => {
    const nodeProps = (node.props ?? {}) as Record<string, unknown>
    const containerId = (nodeProps.id as string | undefined) ?? `${id.value}-c${index}`
    const nodeSlots = ui5VNodeSlots(node)
    const expanded = typeof nodeProps.expanded === 'boolean' ? nodeProps.expanded : localExpanded.value[containerId] ?? true
    return {
      id: containerId,
      node,
      title: nodeProps.title as string | undefined,
      titleSlot: nodeSlots.title,
      toolbarSlot: nodeSlots.toolbar,
      expandable: flag(nodeProps.expandable),
      expanded,
      toggle() {
        localExpanded.value = { ...localExpanded.value, [containerId]: !expanded }
        const update = nodeProps['onUpdate:expanded']
        for (const handler of Array.isArray(update) ? update : [update]) {
          if (typeof handler === 'function')
            handler(!expanded)
        }
      },
      layoutData: nodeProps.layoutData ?? nodeProps['layout-data'],
      elements: ui5SlotChildren(nodeSlots.default?.()),
    }
  })
}
function formHeader() {
  if (slots.toolbar)
    return ui5SlotChildren(slots.toolbar())
  if (slots.title)
    return [h(Ui5Title, { id: `${id.value}--title`, class: 'sapUiFormTitle', level: 'H4', titleStyle: 'H5' }, { default: slots.title })]
  return props.title ? [h(Ui5Title, { id: `${id.value}--title`, class: 'sapUiFormTitle', level: 'H4', titleStyle: 'H5', text: props.title })] : []
}
function gridLayoutTable() {
  const layout = props.layout as Ui5GridLayout
  return renderUi5FormGridLayout({
    formId: id.value,
    singleColumn: Boolean(layout.singleColumn),
    backgroundDesign: layout.backgroundDesign ?? 'Translucent',
    header: formHeader(),
    hasToolbar: Boolean(slots.toolbar),
    containers: layoutContainers(),
    elementParts: (element, fallbackId) => elementParts(element, fallbackId, props.editable),
  })
}
/** ResponsiveLayout (ResponsiveLayoutRenderer): containers and elements as nested ResponsiveFlowLayouts. */
function responsiveLayoutContent() {
  return h(Fragment, null, [...formHeader(), ...renderUi5FormResponsiveLayout({
    formId: id.value,
    containers: layoutContainers(),
    elementParts: (element, fallbackId) => elementParts(element, fallbackId, props.editable),
  })])
}
</script>

<template>
  <div
    v-if="isColumnLayout"
    :id="id"
    ref="root"
    class="sapUiForm sapUiFormLblColon sapUiFormM"
    :class="{ 'sapUiFormEdit': editable, 'sapUiFormEdit-CTX': editable }"
    data-sap-ui-customfastnavgroup="true"
    :role="columnRole"
    :aria-labelledby="columnLabelledBy"
    :style="width ? { width } : undefined"
  >
    <div :id="`${id}--Layout`" :class="columnLayoutClasses">
      <slot name="toolbar">
        <Ui5Title v-if="$slots.title" :id="`${id}--title`" class="sapUiFormTitle" level="H4" title-style="H5">
          <slot name="title" />
        </Ui5Title>
        <Ui5Title v-else-if="title" :id="`${id}--title`" class="sapUiFormTitle" level="H4" title-style="H5" :text="title" />
      </slot>
      <div v-if="columnContentWrapper()" class="sapUiFormCLContent" :class="[`sapUiFormCLColumnsM${columnSettings.columnsM}`, `sapUiFormCLColumnsL${columnSettings.columnsL}`, `sapUiFormCLColumnsXL${columnSettings.columnsXL}`]">
        <slot />
      </div>
      <slot v-else />
    </div>
  </div>
  <div
    v-else-if="isResponsiveGrid"
    :id="id"
    ref="root"
    class="sapUiForm sapUiFormLblColon sapUiFormM"
    :class="{ 'sapUiFormEdit': editable, 'sapUiFormEdit-CTX': editable }"
    data-sap-ui-customfastnavgroup="true"
    :role="responsiveGridRole()"
    :aria-labelledby="columnLabelledBy"
    :style="width ? { width } : undefined"
  >
    <div :id="`${id}--Layout`" class="sapUiFormResGrid" :class="[{ sapUiFormToolbar: $slots.toolbar }, gridSettings.backgroundDesign !== 'Transparent' ? `sapUiFormBackgr${gridSettings.backgroundDesign}` : '']">
      <slot name="toolbar">
        <Ui5Title v-if="$slots.title" :id="`${id}--title`" class="sapUiFormTitle" level="H4" title-style="H5">
          <slot name="title" />
        </Ui5Title>
        <Ui5Title v-else-if="title" :id="`${id}--title`" class="sapUiFormTitle" level="H4" title-style="H5" :text="title" />
      </slot>
      <component :is="responsiveGridContent()" />
    </div>
  </div>
  <div
    v-else-if="isGridLayout"
    :id="id"
    ref="root"
    class="sapUiForm sapUiFormLblColon sapUiFormM"
    :class="{ 'sapUiFormEdit': editable, 'sapUiFormEdit-CTX': editable }"
    data-sap-ui-customfastnavgroup="true"
    :role="responsiveGridRole()"
    :aria-labelledby="columnLabelledBy"
    :style="width ? { width } : undefined"
  >
    <component :is="gridLayoutTable()" />
  </div>
  <div
    v-else
    :id="id"
    ref="root"
    class="sapUiForm sapUiFormLblColon sapUiFormM"
    :class="{ 'sapUiFormEdit': editable, 'sapUiFormEdit-CTX': editable }"
    data-sap-ui-customfastnavgroup="true"
    :role="responsiveGridRole()"
    :aria-labelledby="columnLabelledBy"
    :style="width ? { width } : undefined"
  >
    <div :id="`${id}--Layout`" class="sapUiFormResLayout" :class="[{ sapUiFormToolbar: $slots.toolbar }, (layout.backgroundDesign ?? 'Translucent') !== 'Transparent' ? `sapUiFormBackgr${layout.backgroundDesign ?? 'Translucent'}` : '']">
      <component :is="responsiveLayoutContent()" />
    </div>
  </div>
</template>
