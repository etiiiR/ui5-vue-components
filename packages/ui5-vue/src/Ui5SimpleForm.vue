<script setup lang="ts">
import type { VNode } from 'vue'
import type { Ui5FormLayoutConfig, Ui5FormProps, Ui5ResponsiveGridLayout } from './ui5Form'
import { cloneVNode, computed, Fragment, h, shallowRef, useId, useTemplateRef } from 'vue'
import { ui5SlotChildren } from './internal/ui5SlotChildren'
import Ui5Form from './Ui5Form.vue'
import Ui5FormContainer from './Ui5FormContainer.vue'
import Ui5FormElement from './Ui5FormElement.vue'
import Ui5Label from './Ui5Label.vue'
import Ui5OverflowToolbar from './Ui5OverflowToolbar.vue'
import Ui5Title from './Ui5Title.vue'
import Ui5Toolbar from './Ui5Toolbar.vue'
import { useUi5GridLayoutDelegate } from './useUi5GridLayoutDelegate'

type SimpleFormLayout = 'ResponsiveGridLayout' | 'GridLayout' | 'ResponsiveLayout'

const props = withDefaults(defineProps<
  Omit<Ui5FormProps, 'layout'>
  & Omit<Ui5ResponsiveGridLayout, 'type'>
  & { layout?: SimpleFormLayout, minWidth?: number, maxContainerCols?: number, labelMinWidth?: number }
>(), {
  layout: 'ResponsiveGridLayout',
  editable: false,
  adjustLabelSpan: true,
  singleContainerFullSize: true,
  minWidth: -1,
  maxContainerCols: 2,
  labelMinWidth: 192,
})

const slots = defineSlots<{
  default?: () => VNode[]
  title?: () => VNode[]
  toolbar?: () => VNode[]
}>()

const generatedId = useId()
const id = computed(() => props.id ?? `ui5-simple-form-${generatedId}`)
const root = useTemplateRef<HTMLElement>('root')
const { gridWidth } = useUi5GridLayoutDelegate(root)
const imperativeContent = shallowRef<VNode[]>()

const layout = computed<Ui5FormLayoutConfig>(() => {
  const backgroundDesign = props.backgroundDesign
  if (props.layout === 'GridLayout')
    return { type: props.layout, backgroundDesign, singleColumn: props.maxContainerCols === 1 }
  if (props.layout === 'ResponsiveLayout')
    return { type: props.layout, backgroundDesign }
  return {
    type: props.layout,
    backgroundDesign,
    labelSpanXL: props.labelSpanXL,
    labelSpanL: props.labelSpanL,
    labelSpanM: props.labelSpanM,
    labelSpanS: props.labelSpanS,
    emptySpanXL: props.emptySpanXL,
    emptySpanL: props.emptySpanL,
    emptySpanM: props.emptySpanM,
    emptySpanS: props.emptySpanS,
    columnsXL: props.columnsXL,
    columnsL: props.columnsL,
    columnsM: props.columnsM,
    adjustLabelSpan: props.adjustLabelSpan,
    singleContainerFullSize: props.singleContainerFullSize,
    breakpointXL: props.breakpointXL,
    breakpointL: props.breakpointL,
    breakpointM: props.breakpointM,
  }
})

interface FormRow {
  label?: VNode
  fields: VNode[]
}

interface FormGroup {
  heading?: VNode
  rows: FormRow[]
}

function getContent() {
  return [...(imperativeContent.value ?? ui5SlotChildren(slots.default?.()))]
}

function insertContent(control: VNode, index: number) {
  const content = getContent()
  const previous = content.indexOf(control)
  if (previous !== -1)
    content.splice(previous, 1)
  content.splice(Math.max(0, Math.min(index, content.length)), 0, control)
  imperativeContent.value = content
  return api
}

function removeContent(control: VNode | string | number) {
  const content = getContent()
  const index = typeof control === 'number'
    ? control
    : content.findIndex(node => node === control || node.props?.id === control)
  if (index < 0 || index >= content.length)
    return null
  const [removed] = content.splice(index, 1)
  imperativeContent.value = content
  return removed ?? null
}

function removeAllContent() {
  const content = getContent()
  imperativeContent.value = []
  return content
}

function isToolbar(node: VNode) {
  return node.type === Ui5Toolbar || node.type === Ui5OverflowToolbar
}

function renderGroups() {
  const groups: FormGroup[] = []
  let group: FormGroup | undefined
  let row: FormRow | undefined

  for (const child of getContent()) {
    if (child.type === Ui5Title || isToolbar(child)) {
      group = { heading: child, rows: [] }
      groups.push(group)
      row = undefined
      continue
    }

    if (!group) {
      group = { rows: [] }
      groups.push(group)
    }

    const isLabel = child.type === Ui5Label || child.type === 'label'
    if (isLabel || !row) {
      row = { label: isLabel ? child : undefined, fields: [] }
      group.rows.push(row)
    }
    if (!isLabel)
      row.fields.push(child)
  }

  return h(Fragment, null, groups.map(({ heading, rows }, groupIndex) => {
    const groupId = `${id.value}--group-${groupIndex}`
    const columns = gridWidth.value <= props.minWidth ? 1 : Math.max(1, props.maxContainerCols)
    const responsive = props.layout === 'ResponsiveLayout'
    return h(Ui5FormContainer, {
      id: groupId,
      key: heading?.key ?? heading?.props?.id ?? groupIndex,
      title: heading?.type === Ui5Title ? heading.props?.text : undefined,
      layoutData: responsive ? { linebreak: groupIndex % columns === 0, margin: false } : undefined,
    }, {
      ...(heading && isToolbar(heading) ? { toolbar: () => [cloneVNode(heading)] } : {}),
      default: () => rows.map(({ label, fields }, rowIndex) => h(Ui5FormElement, {
        id: `${groupId}-row-${rowIndex}`,
        key: label?.key ?? label?.props?.id ?? fields[0]?.key ?? rowIndex,
        labelLayoutData: responsive ? { minWidth: props.labelMinWidth, weight: 3, margin: false } : undefined,
      }, {
        ...(label ? { label: () => [cloneVNode(label)] } : {}),
        default: () => fields,
      })),
    })
  }))
}

const api = {
  getId: () => id.value,
  getDomRef: () => root.value,
  getContent,
  addContent: (control: VNode) => insertContent(control, getContent().length),
  insertContent,
  removeContent,
  removeAllContent,
  destroyContent() {
    removeAllContent()
    return api
  },
}

defineExpose(api)
</script>

<template>
  <div :id="id" ref="root" class="sapUiSimpleForm" :style="width ? { width } : undefined">
    <Ui5Form :id="`${id}--Form`" :layout="layout" :editable="editable" :title="title" :aria-labelled-by="ariaLabelledBy">
      <template v-if="$slots.title" #title>
        <slot name="title" />
      </template>
      <template v-if="$slots.toolbar" #toolbar>
        <slot name="toolbar" />
      </template>
      <component :is="renderGroups()" />
    </Ui5Form>
  </div>
</template>
