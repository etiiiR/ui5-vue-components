<script setup lang="ts">
import type { VNode } from 'vue'
import type { Ui5ColumnContainerData, Ui5ColumnLayout, Ui5FormColumnContainerEntry, Ui5FormContainerProps, Ui5ResponsiveGridLayout } from './ui5Form'
import type { Ui5GridData } from './ui5GridData'
import { computed, Fragment, h, inject, onBeforeUnmount, onMounted, provide, ref, useId, watch } from 'vue'
import { useUi5FormElementParts } from './internal/ui5FormElementParts'
import { ui5SlotChildren } from './internal/ui5SlotChildren'
import Ui5Button from './Ui5Button.vue'
import { columnLayoutContainerSize, responsiveGridFieldData, responsiveGridLabelData, responsiveGridLabelSpans, responsiveGridLayoutSettings, responsiveGridMedia, ui5FormColumnRegistryKey, ui5FormConfigKey, ui5FormContainerColumns, ui5FormContainerElementsKey, ui5FormContainerLayoutKey, ui5FormGridData, ui5FormLayoutKey, ui5FormResponsiveGridKey, ui5FormVisibilityKey } from './ui5Form'
import Ui5FormElement from './Ui5FormElement.vue'
import { gridItemClasses, gridRootRendering } from './ui5Grid'
import { toUi5GridData } from './ui5GridData'
import { getUi5LayoutMessage } from './ui5LayoutMessages'
import Ui5ResponsiveFlowLayout from './Ui5ResponsiveFlowLayout.vue'
import Ui5Title from './Ui5Title.vue'

const props = withDefaults(defineProps<Ui5FormContainerProps>(), { visible: true })
const slots = defineSlots<{
  default?: () => unknown
  title?: () => unknown
  toolbar?: () => unknown
}>()
const expanded = defineModel<boolean>('expanded', { default: true })
const generatedId = useId()
const id = computed(() => props.id ?? `ui5-form-group-${generatedId}`)
const state = inject(ui5FormLayoutKey, undefined)
const config = inject(ui5FormConfigKey, undefined)
const visibility = inject(ui5FormVisibilityKey, undefined)
const gridData = computed(() => state?.value.type === 'ResponsiveGridLayout' ? ui5FormGridData(props.layoutData, state.value.breakpoint) : {})
const visibleInLayout = computed(() => props.visible && gridData.value.visible !== false)
watch(visibleInLayout, (visible, _, cleanup) => {
  if (visible && visibility)
    cleanup(visibility.register())
}, { immediate: true })
const span = computed(() => {
  if (!state)
    return 1
  const layout = config?.value
  if (layout?.type === 'ResponsiveGridLayout' && layout.singleContainerFullSize !== false && visibility?.count.value === 1)
    return 12
  const count = visibility?.count.value ?? 0
  if (layout?.type === 'ColumnLayout' && !props.layoutData && count > 0 && count < state.value.columns)
    return Math.floor(state.value.columns / count)
  return ui5FormContainerColumns(state.value, props.layoutData)
})
const containerState = computed(() => {
  if (!state)
    return undefined
  const layout = config?.value
  const { breakpoint } = state.value
  const usesMediumLabel = layout?.type === 'ResponsiveGridLayout'
    && layout.adjustLabelSpan !== false
    && (span.value === 12 || visibility?.count.value === 1)
    && breakpoint !== 'S'
    && (breakpoint !== 'XL' || (layout.labelSpanXL ?? -1) < 0)
  return {
    ...state.value,
    columns: span.value,
    label: usesMediumLabel ? Math.max(1, Math.min(12, layout.labelSpanM ?? 2)) : state.value.label,
  }
})
if (state)
  provide(ui5FormContainerLayoutKey, computed(() => containerState.value ?? state.value))
const position = computed(() => ({
  gridColumn: gridData.value.linebreak || gridData.value.indent
    ? `${Math.min((gridData.value.indent ?? 0) + 1, 13 - span.value)} / span ${span.value}`
    : `span ${span.value}`,
}))
const hasHeading = computed(() => props.title || slots.title || props.expandable)
/**
 * ColumnLayout (ColumnLayoutRenderer#renderContainer): the span / break / first-row classes from all visible containers,
 * the title (sap.m.Title H5 with H6 style) or expander head, and the content as <div> (editable) or <dl>.
 */
const isColumnLayout = computed(() => config?.value.type === 'ColumnLayout')
const registry = inject(ui5FormColumnRegistryKey, undefined)
const root = ref<HTMLElement | null>(null)
const elementCount = ref(0)
provide(ui5FormContainerElementsKey, {
  register() {
    elementCount.value++
    return () => elementCount.value--
  },
})
const labelledInLayout = computed(() => Boolean(props.title || slots.title || slots.toolbar || props.ariaLabelledBy?.length || props.expandable))
const order = registry?.nextOrder() ?? 0
let unregister: (() => void) | undefined
// watch (not watchEffect): register() reads and writes the Form registry, which must not become a dependency.
watch(() => [id.value, elementCount.value, props.layoutData, root.value, labelledInLayout.value, isColumnLayout.value, props.visible] as const, ([containerId, elements, layoutData, element, labelled, columnLayout, visible]) => {
  unregister?.()
  unregister = undefined
  if (!registry || !columnLayout || !visible)
    return
  const entry: Ui5FormColumnContainerEntry = { id: containerId, elements, layoutData: layoutData as Ui5ColumnContainerData | undefined, element, labelled, order }
  unregister = registry.register(entry)
}, { immediate: true })
onBeforeUnmount(() => unregister?.())
const columnSize = computed(() => {
  const entries = registry?.entries.value ?? []
  const index = Math.max(0, entries.findIndex(entry => entry.id === id.value))
  const layout = (config?.value ?? { type: 'ColumnLayout' }) as Ui5ColumnLayout
  const list = entries.length ? entries : [{ id: id.value, elements: elementCount.value, layoutData: props.layoutData as Ui5ColumnContainerData | undefined }]
  return columnLayoutContainerSize(list, index, { M: layout.columnsM ?? 1, L: layout.columnsL ?? 2, XL: layout.columnsXL ?? 2 })
})
const editableInLayout = computed(() => state?.value.editable ?? false)
const columnClasses = computed(() => {
  const size = columnSize.value
  const classes = ['sapUiFormCLContainer', `sapUiFormCLContainerS${size.S.Size}`, `sapUiFormCLContainerM${size.M.Size}`, `sapUiFormCLContainerL${size.L.Size}`, `sapUiFormCLContainerXL${size.XL.Size}`]
  for (const key of ['M', 'L', 'XL'] as const) {
    if (size[key].Break)
      classes.push(`sapUiFormCLContainer${key}Break`)
  }
  for (const key of ['S', 'M', 'L', 'XL'] as const) {
    if (size[key].FirstRow)
      classes.push(`sapUiFormCLContainer${key}FirstRow`)
  }
  if (slots.toolbar)
    classes.push('sapUiFormContainerToolbar')
  else if (props.title || slots.title)
    classes.push('sapUiFormContainerTitle')
  if (!expanded.value)
    classes.push('sapUiFormCLContainerColl')
  return classes
})
const columnTitleId = computed(() => !slots.toolbar && (props.title || slots.title) ? `${id.value}--title` : undefined)
const columnLabelledBy = computed(() => [...(props.ariaLabelledBy ?? []), columnTitleId.value].filter(Boolean).join(' ') || undefined)
/** ColumnLayoutRenderer: role form, none for a single unlabelled editable container, region for display expanders / toolbars. */
const columnAria = computed(() => {
  if (!editableInLayout.value && !props.expandable && !slots.toolbar)
    return {}
  let role = 'form'
  if (editableInLayout.value && !labelledInLayout.value && (registry?.entries.value.length ?? 1) === 1)
    role = ''
  else if (!editableInLayout.value && (props.expandable || slots.toolbar))
    role = 'region'
  return { 'aria-labelledby': columnLabelledBy.value, 'role': role || undefined }
})
const isChrome = typeof navigator !== 'undefined' && /Chrome\//.test(navigator.userAgent)
/** ColumnLayoutRenderer: in Chrome dummy elements balance the columns of a multi-column container. */
// Rendered inline (not as a functional component, which Vue would not update when only the slot content changes).
function columnElements() {
  const nodes = ui5SlotChildren(slots.default?.())
  const xl = columnSize.value.XL.Size
  return h(Fragment, null, nodes.flatMap((node, index) => isChrome && index < xl - 1 && elementCount.value > 1 && elementCount.value <= xl ? [node, h('div', { class: 'sapUiFormCLElementDummy' })] : [node]))
}
/**
 * ResponsiveGridLayout: a container with a title, toolbar or expander is a ResponsiveGridLayoutPanel ("---Panel") around
 * its Grid ("--Grid"); otherwise the Grid is the container. The Grid holds the labels and fields of all FormElements,
 * each wrapped with the GridData the layout computes (or its own GridData).
 */
const isResponsiveGrid = computed(() => config?.value.type === 'ResponsiveGridLayout')
const responsiveGrid = inject(ui5FormResponsiveGridKey, undefined)
const responsiveGridLabelled = computed(() => Boolean(props.title || slots.title || slots.toolbar || props.expandable))
const ownWidth = ref(0)
let resizeObserver: ResizeObserver | undefined
onMounted(() => {
  if (typeof ResizeObserver === 'undefined')
    return
  resizeObserver = new ResizeObserver(() => ownWidth.value = root.value?.clientWidth ?? 0)
  watch(root, (element, previous) => {
    if (previous)
      resizeObserver?.unobserve(previous)
    if (element) {
      resizeObserver?.observe(element)
      ownWidth.value = element.clientWidth
    }
  }, { immediate: true })
})
onBeforeUnmount(() => resizeObserver?.disconnect())
/** The media of the container Grid: the main Grid's, or (single container) the panel / Grid width against the breakpoints. */
function responsiveGridMediaOf() {
  const main = responsiveGrid?.mainGridMedia()
  if (main)
    return main
  return ownWidth.value ? responsiveGridMedia(ownWidth.value, responsiveGridLayoutSettings(config!.value as Ui5ResponsiveGridLayout)) : 'Desktop'
}
const { parts: elementParts } = useUi5FormElementParts()
function responsiveGridContent(asRoot: boolean) {
  const settings = responsiveGridLayoutSettings(config!.value as Ui5ResponsiveGridLayout)
  const gridId = `${id.value}--Grid`
  const editable = state?.value.editable ?? false
  const spans = responsiveGridLabelSpans(settings, responsiveGrid?.visibleContainers() ?? 1, toUi5GridData(props.layoutData))
  const context = { defaultSpan: 'XL3 L3 M6 S12', defaultIndent: 'XL0 L0 M0 S0', spanXLChanged: false, indentXLChanged: false }
  const items: VNode[] = []
  const wrap = (controlId: string, data: Ui5GridData, node: VNode | null) => node && items.push(h('div', { id: `${gridId}-wrapperfor-${controlId}`, class: gridItemClasses(data, context, true) }, [node]))
  ui5SlotChildren(slots.default?.()).forEach((element, elementIndex) => {
    const elementProps = (element.props ?? {}) as Record<string, unknown>
    if (elementProps.visible === false)
      return
    if (element.type !== Ui5FormElement) {
      wrap(String(elementProps.id ?? `${id.value}-x${elementIndex}`), toUi5GridData({ span: 'XL12 L12 M12 S12', linebreak: true })!, element)
      return
    }
    const parts = elementParts(element, `${id.value}-e${elementIndex}`, editable)
    const labelData = toUi5GridData(parts.labelLayoutData)
    if (parts.label)
      wrap(parts.labelId, labelData ? labelData._setStylesInternal('sapUiFormElementLbl') : responsiveGridLabelData(spans), parts.label)
    const fieldData = parts.fieldLayoutData.map(data => toUi5GridData(data))
    parts.fields.forEach((field, index) => {
      const data = fieldData[index] ?? responsiveGridFieldData(settings, spans, parts.label ? { data: labelData } : null, fieldData, index)
      wrap(parts.fieldIds[index]!, data, field)
    })
  })
  const rootRendering = gridRootRendering({ width: '100%', vSpacing: 0, hSpacing: 0, position: 'Left' }, responsiveGridMediaOf())
  const attributes: Record<string, unknown> = {}
  if (!responsiveGridLabelled.value && props.ariaLabelledBy?.length) {
    attributes['aria-labelledby'] = props.ariaLabelledBy.join(' ')
    if (responsiveGrid?.mainGridMedia())
      attributes.role = 'form'
  }
  if (asRoot)
    attributes.ref = (element: unknown) => root.value = element as HTMLElement | null
  return h('div', { id: gridId, class: [...rootRendering.classes, 'sapUiFormResGridCont', 'sapUiRespGridOverflowHidden'], ...attributes }, items)
}
const responsiveGridPanelClasses = computed(() => ['sapUiRGLContainer', { sapUiRGLContainerColl: props.expandable && !expanded.value }, slots.toolbar ? 'sapUiFormContainerToolbar' : props.title || slots.title ? 'sapUiFormContainerTitle' : ''])
const labelledBy = computed(() => [
  ...(props.ariaLabelledBy ?? []),
  hasHeading.value && !slots.toolbar ? `${id.value}-title` : undefined,
].filter(Boolean).join(' ') || undefined)
</script>

<template>
  <div v-if="visible && isColumnLayout" :id="id" ref="root" :class="columnClasses" v-bind="columnAria">
    <slot name="toolbar">
      <div v-if="expandable && (title || $slots.title)" :id="`${id}--head`" class="sapUiFormTitle sapUiFormTitleExpandable">
        <Ui5Button :id="`${id}--Exp`" type="Transparent" :icon="expanded ? 'sap-icon://slim-arrow-down' : 'sap-icon://slim-arrow-right'" :tooltip="getUi5LayoutMessage(expanded ? 'FORM_COLLAPSE' : 'FORM_EXPAND')" @press="expanded = !expanded" />
        <Ui5Title v-if="$slots.title" :id="`${id}--title`" level="H5" title-style="H6">
          <slot name="title" />
        </Ui5Title>
        <Ui5Title v-else :id="`${id}--title`" level="H5" title-style="H6" :text="title" />
      </div>
      <template v-else-if="title || $slots.title">
        <Ui5Title v-if="$slots.title" :id="`${id}--title`" class="sapUiFormTitle" level="H5" title-style="H6">
          <slot name="title" />
        </Ui5Title>
        <Ui5Title v-else :id="`${id}--title`" class="sapUiFormTitle" level="H5" title-style="H6" :text="title" />
      </template>
    </slot>
    <component :is="editableInLayout ? 'div' : 'dl'" :id="`${id}-content`" class="sapUiFormCLContainerCont" :aria-labelledby="!editableInLayout && !expandable && !$slots.toolbar ? columnLabelledBy : undefined">
      <component :is="columnElements()" />
    </component>
  </div>
  <div v-else-if="visible && isResponsiveGrid && responsiveGridLabelled" :id="`${id}---Panel`" ref="root" :class="responsiveGridPanelClasses" role="form" :aria-labelledby="columnLabelledBy">
    <slot name="toolbar">
      <div v-if="expandable && (title || $slots.title)" :id="`${id}--head`" class="sapUiFormTitle sapUiFormTitleExpandable">
        <Ui5Button :id="`${id}--Exp`" type="Transparent" :icon="expanded ? 'sap-icon://slim-arrow-down' : 'sap-icon://slim-arrow-right'" :tooltip="getUi5LayoutMessage(expanded ? 'FORM_COLLAPSE' : 'FORM_EXPAND')" @press="expanded = !expanded" />
        <Ui5Title v-if="$slots.title" :id="`${id}--title`" level="H5" title-style="H6">
          <slot name="title" />
        </Ui5Title>
        <Ui5Title v-else :id="`${id}--title`" level="H5" title-style="H6" :text="title" />
      </div>
      <template v-else-if="title || $slots.title">
        <Ui5Title v-if="$slots.title" :id="`${id}--title`" class="sapUiFormTitle" level="H5" title-style="H6">
          <slot name="title" />
        </Ui5Title>
        <Ui5Title v-else :id="`${id}--title`" class="sapUiFormTitle" level="H5" title-style="H6" :text="title" />
      </template>
    </slot>
    <div class="sapUiRGLContainerCont">
      <component :is="responsiveGridContent(false)" />
    </div>
  </div>
  <component :is="responsiveGridContent(true)" v-else-if="visible && isResponsiveGrid" />
  <section v-else-if="visible" v-show="visibleInLayout" :id="id" class="ui5-form-container" :aria-labelledby="labelledBy" :style="position">
    <slot name="toolbar">
      <div v-if="hasHeading" class="ui5-form-container__heading">
        <Ui5Button
          v-if="expandable" type="Transparent" :icon="expanded ? 'sap-icon://slim-arrow-down' : 'sap-icon://slim-arrow-right'"
          :aria-controls="`${id}-content`" :aria-expanded="expanded"
          :aria-labelledby="title || $slots.title ? `${id}-title` : undefined"
          :aria-label="title || $slots.title ? undefined : 'Toggle section'"
          @press="expanded = !expanded"
        />
        <h3 :id="`${id}-title`" class="sapUiFormTitle">
          <slot name="title">
            {{ title }}
          </slot>
        </h3>
      </div>
    </slot>
    <Ui5ResponsiveFlowLayout v-if="state?.type === 'ResponsiveLayout'" v-show="!expandable || expanded" :id="`${id}-content`">
      <slot />
    </Ui5ResponsiveFlowLayout>
    <div v-else v-show="!expandable || expanded" :id="`${id}-content`" class="ui5-form-container__elements">
      <slot />
    </div>
  </section>
</template>

<style scoped>
.ui5-form-container {
  min-width: 0;
}
.ui5-form-container__heading {
  display: flex;
  align-items: center;
  gap: 0.25rem;
}
.ui5-form-container__elements {
  display: grid;
  row-gap: 0.5rem;
}
</style>
