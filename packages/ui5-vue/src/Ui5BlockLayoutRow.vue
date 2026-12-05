<script setup lang="ts">
import type { VNode } from 'vue'
import type { blockLayoutCellSizes, Ui5BlockLayoutCellRowContext, Ui5BlockLayoutRowProps, Ui5BlockLayoutRowPublicApi, Ui5BlockRowColorSet } from './ui5BlockLayout'
import { cloneVNode, computed, getCurrentInstance, h, inject, ref, useAttrs, useId, useSlots, watch } from 'vue'
import { ui5SlotChildren } from './internal/ui5SlotChildren'
import { blockLayoutRowArrangement, ui5BlockLayoutKey } from './ui5BlockLayout'
import { ui5BlockLayoutRowMetadata } from './ui5BlockLayoutMetadata'
import { withUi5ControlBase } from './ui5ControlBase'

/**
 * sap.ui.layout.BlockLayoutRow (BlockLayoutRowRenderer): a horizontal row arranges its cells into display:flex sub-rows
 * for the BlockLayout breakpoint (BlockLayoutRow#_calcArrangementForSize); a scrollable row renders them directly.
 * Cells get the odd / even and horizontal / scrollable classes and, for Accent / Mixed layouts, the accent classes.
 */
const props = withDefaults(defineProps<Ui5BlockLayoutRowProps>(), { id: undefined, scrollable: false, rowColorSet: undefined, accentCells: () => [] })
const emit = defineEmits<{ 'update:scrollable': [value: boolean], 'update:rowColorSet': [value: Ui5BlockRowColorSet], 'update:accentCells': [value: string[]] }>()
const slots = useSlots()
const attrs = useAttrs()
const layout = inject(ui5BlockLayoutKey, null)
const generatedId = useId()
const controlId = computed(() => props.id || `ui5-block-layout-row-${generatedId}`)
const root = ref<HTMLElement | null>(null)
const scrollable = ref(props.scrollable)
const rowColorSet = ref(props.rowColorSet)
const accentCells = ref([...props.accentCells])
watch(() => props.scrollable, value => scrollable.value = value)
watch(() => props.rowColorSet, value => rowColorSet.value = value)
watch(() => props.accentCells, value => accentCells.value = [...value])

function cellInfo(cell: VNode) {
  const cellProps = cell.props ?? {}
  return { id: typeof cellProps.id === 'string' ? cellProps.id : undefined, width: Number(cellProps.width ?? 0), layoutData: (cellProps.layoutData ?? cellProps['layout-data'] ?? null) as Parameters<typeof blockLayoutCellSizes>[0]['layoutData'] }
}

/** BlockLayoutRow#_processAccentCellStyles (Accent) / _processMixedCellStyles (Mixed): the extra classes per cell. */
function accentClasses(cells: ReturnType<typeof cellInfo>[]) {
  const result: string[][] = cells.map(() => [])
  const background = layout?.background.value
  const accented = accentCells.value
  if (!accented.length)
    return result
  if (background === 'Accent') {
    let modulo = 0
    cells.forEach((cell, index) => {
      if (cell.id && accented.includes(cell.id)) {
        modulo++
        result[index]!.push(`sapUiBlockLayoutBackgroundColorSetGray${(modulo % 2) + 1}`)
      }
    })
  }
  else if (background === 'Mixed') {
    const accentId = accented.at(-1)
    const size = layout?.size.value
    const rowClass = String(attrs.class ?? '')
    const contrast2 = /\bsapUiBlockLayoutBackgroundColorSet[13](?:Inverted)?\b/.test(rowClass)
    cells.forEach((cell, index) => {
      if ((size === 'L' || size === 'XL') && cell.id === accentId && cell.width === 1)
        result[index]!.push('sapContrast', 'sapContrastPlus', ...(contrast2 ? ['sapUiBlockLayoutBackgroundContrast2'] : []))
    })
  }
  return result
}

function Cells() {
  const cells = ui5SlotChildren(slots.default?.())
  const infos = cells.map(cellInfo)
  const accents = accentClasses(infos)
  const withContext = (cell: VNode, index: number, flexWidth?: number) => {
    const context: Ui5BlockLayoutCellRowContext = {
      flexWidth,
      scrollable: scrollable.value,
      classes: [index % 2 === 0 ? 'sapUiBlockLayoutOddCell' : 'sapUiBlockLayoutEvenCell', scrollable.value ? 'sapUiBlockScrollableCell' : 'sapUiBlockHorizontalCell', ...accents[index]!],
    }
    return cloneVNode(cell, { rowContext: context })
  }
  if (scrollable.value)
    return cells.map((cell, index) => withContext(cell, index))
  const size = layout?.size.value
  if (!size)
    return []
  let counter = 0
  return blockLayoutRowArrangement(infos, size).map(subRow => h('div', { style: { display: 'flex' } }, subRow.map((flexWidth) => {
    const index = counter++
    return cells[index] ? withContext(cells[index], index, flexWidth) : null
  })))
}
const cellCount = computed(() => ui5SlotChildren(slots.default?.()).length)

const toId = (cell: string | { getId: () => string }) => typeof cell === 'string' ? cell : cell.getId()
let exposed: Ui5BlockLayoutRowPublicApi
const api: Ui5BlockLayoutRowPublicApi = {
  getId: () => controlId.value,
  getDomRef: () => root.value,
  getMetadata: () => ui5BlockLayoutRowMetadata,
  isA: name => Array.isArray(name) ? name.some(type => ui5BlockLayoutRowMetadata.isA(type)) : ui5BlockLayoutRowMetadata.isA(name),
  getScrollable: () => scrollable.value,
  setScrollable(value) {
    scrollable.value = value
    emit('update:scrollable', value)
    return exposed
  },
  getRowColorSet: () => rowColorSet.value,
  setRowColorSet(value) {
    rowColorSet.value = value
    emit('update:rowColorSet', value)
    return exposed
  },
  getAccentCells: () => [...accentCells.value],
  // BlockLayoutRow#addAccentCell: only Accent and Mixed layouts accept accent cells.
  addAccentCell(cell) {
    const background = layout?.background.value
    if (layout && background !== 'Accent' && background !== 'Mixed')
      return exposed
    accentCells.value = [...accentCells.value, toId(cell)]
    emit('update:accentCells', [...accentCells.value])
    return exposed
  },
  removeAccentCell(cell) {
    const id = toId(cell)
    if (!accentCells.value.includes(id))
      return null
    accentCells.value = accentCells.value.filter(value => value !== id)
    emit('update:accentCells', [...accentCells.value])
    return id
  },
  removeAllAccentCells() {
    const removed = [...accentCells.value]
    accentCells.value = []
    emit('update:accentCells', [])
    return removed
  },
}
exposed = withUi5ControlBase(api, ui5BlockLayoutRowMetadata, { instance: getCurrentInstance() }) as Ui5BlockLayoutRowPublicApi
defineExpose(exposed)
</script>

<template>
  <div :id="controlId" ref="root" class="sapUiBlockLayoutRow" :class="scrollable ? ['sapUiBlockScrollingRow', { sapUiBlockScrollingNarrowCells: cellCount >= 6 }] : 'sapUiBlockHorizontalCellsRow'">
    <Cells />
  </div>
</template>
