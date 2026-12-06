<script setup lang="ts">
import type { Ui5DiagramConnection, Ui5DiagramItem } from './ui5FlowDiagram'
import { computed, ref, useId, useTemplateRef } from 'vue'
import { ui5DiagramNodeHeight, ui5DiagramNodeWidth } from './ui5FlowDiagram'

const props = defineProps<{
  nodes: readonly Ui5DiagramItem[]
  lines: readonly Ui5DiagramConnection[]
  minimumWidth?: number
  vertical?: boolean
  scrollable?: boolean
  showLabels?: boolean
  enableZoom?: boolean
  nodeWidth?: number
  nodeHeight?: number
  centered?: boolean
  splitArrows?: boolean
  enableWheelZoom?: boolean
  draggable?: boolean
  selectedKeys?: readonly string[]
  label: string
}>()

const emit = defineEmits<{
  nodePress: [key: string, event: MouseEvent]
  linePress: [line: Ui5DiagramConnection]
  nodeDropped: [position: { key: string, x: number, y: number }]
  zoomChanged: [scale: number]
}>()

const zoom = ref(1)
const viewport = useTemplateRef<HTMLElement>('viewport')
const markerId = `ui5-diagram-arrow-${useId()}`
const dragged = ref<{ key: string, x: number, y: number }>()
let gesture: { key: string, pointer: number, initialX: number, initialY: number, clientX: number, clientY: number } | undefined
let suppressPress = false

const placed = computed(() => props.nodes.map(node => dragged.value?.key === node.key ? { ...node, ...dragged.value } : node))
const nodeWidth = computed(() => props.nodeWidth ?? ui5DiagramNodeWidth)
const nodeHeight = computed(() => props.nodeHeight ?? ui5DiagramNodeHeight)
const graphWidth = computed(() => {
  const inset = props.centered ? 98 : props.splitArrows ? 48 : 32
  return Math.max(props.minimumWidth ?? 0, props.centered ? 0 : 340, ...placed.value.map(node => node.x + nodeWidth.value + inset))
})
const graphHeight = computed(() => Math.max(
  props.centered ? 0 : 160,
  ...placed.value.map(node => node.y + nodeHeight.value + (props.centered ? 39 : props.splitArrows ? 56 : 24)),
))
const nodeMap = computed(() => new Map(placed.value.map(node => [node.key, node])))

interface RoutedEdge {
  line: Ui5DiagramConnection
  d: string
  x: number
  y: number
  arrow?: string
  straight?: { x: number, y: number, width: number }
}

const edges = computed(() => props.lines.flatMap<RoutedEdge>((line) => {
  const from = nodeMap.value.get(line.from)
  const to = nodeMap.value.get(line.to)
  if (!from || !to)
    return []
  if (from.key === to.key) {
    const x = from.x + nodeWidth.value
    const y = from.y + nodeHeight.value / 2
    return [{ line, d: `M ${x} ${y - 10} q 52 -38 52 8 q 0 40 -52 12`, x: x + 30, y: y - 22 }]
  }
  if (props.centered && (from.x === to.x || from.y === to.y)) {
    const x1 = from.x + nodeWidth.value / 2
    const y1 = from.y + nodeHeight.value / 2
    const x2 = to.x + nodeWidth.value / 2
    const y2 = to.y + nodeHeight.value / 2
    const distance = Math.hypot(x2 - x1, y2 - y1)
    if (!distance)
      return []
    const dx = (x2 - x1) / distance
    const dy = (y2 - y1) / distance
    const clearance = Math.min(distance / 2, nodeWidth.value / 2 + 9)
    const tx = x2 - clearance * dx
    const ty = y2 - clearance * dy
    const bx = tx - 12 * dx
    const by = ty - 12 * dy
    const arrow = `M${tx},${ty} L${bx + 7 * dy},${by - 7 * dx} L${bx - 7 * dy},${by + 7 * dx} Z`
    return [{ line, d: `M${x1} ${y1} L${x2} ${y2}`, arrow, x: (x1 + x2) / 2, y: (y1 + y2) / 2 }]
  }
  if (props.vertical) {
    const forward = from.y <= to.y
    const x1 = from.x + nodeWidth.value / 2
    const x2 = to.x + nodeWidth.value / 2
    const y1 = from.y + (forward ? nodeHeight.value : 0)
    const y2 = to.y + (forward ? 0 : nodeHeight.value)
    const mid = (y1 + y2) / 2
    return [{ line, d: `M ${x1} ${y1} C ${x1} ${mid}, ${x2} ${mid}, ${x2} ${y2}`, x: (x1 + x2) / 2, y: mid }]
  }
  if (from.x === to.x) {
    const x = from.x + nodeWidth.value
    const y1 = from.y + nodeHeight.value / 2
    const y2 = to.y + nodeHeight.value / 2
    return [{ line, d: `M ${x} ${y1} C ${x + 32} ${y1}, ${x + 32} ${y2}, ${x} ${y2}`, x: x + 34, y: (y1 + y2) / 2 }]
  }
  const forward = from.x < to.x
  const x1 = from.x + (forward ? nodeWidth.value : 0)
  const x2 = to.x + (forward ? 0 : nodeWidth.value)
  const y1 = from.y + nodeHeight.value / 2
  const y2 = to.y + nodeHeight.value / 2
  const mid = (x1 + x2) / 2
  if (props.splitArrows && forward && y1 === y2 && x2 - x1 >= 10)
    return [{ line, d: '', straight: { x: x1, y: y1 + 1, width: x2 - x1 }, x: mid, y: y1 }]
  const d = `M ${x1} ${y1} C ${mid} ${y1}, ${mid} ${y2}, ${x2} ${y2}`
  return [{ line, d, x: mid, y: (y1 + y2) / 2 }]
}))

function setZoom(value: number) {
  const next = Math.min(2, Math.max(0.4, value))
  if (next !== zoom.value) {
    zoom.value = next
    emit('zoomChanged', next)
  }
}

function onWheel(event: WheelEvent) {
  if (props.enableZoom && props.enableWheelZoom && (event.ctrlKey || event.metaKey)) {
    event.preventDefault()
    setZoom(zoom.value + (event.deltaY > 0 ? -0.1 : 0.1))
  }
}

function onPointerDown(node: Ui5DiagramItem, event: PointerEvent) {
  if (!props.draggable || event.button !== 0)
    return
  suppressPress = false
  gesture = { key: node.key, pointer: event.pointerId, initialX: node.x, initialY: node.y, clientX: event.clientX, clientY: event.clientY }
  ;(event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId)
}

function onPointerMove(event: PointerEvent) {
  if (!gesture || gesture.pointer !== event.pointerId)
    return
  const x = (event.clientX - gesture.clientX) / zoom.value
  const y = (event.clientY - gesture.clientY) / zoom.value
  if (dragged.value || Math.hypot(x, y) > 4)
    dragged.value = { key: gesture.key, x: Math.max(0, gesture.initialX + x), y: Math.max(0, gesture.initialY + y) }
}

function finishDrag(commit: boolean) {
  if (dragged.value && commit) {
    suppressPress = true
    emit('nodeDropped', dragged.value)
  }
  dragged.value = undefined
  gesture = undefined
}

function onPress(key: string, event: MouseEvent) {
  if (!suppressPress)
    emit('nodePress', key, event)
  suppressPress = false
}

function scrollToKey(key: string) {
  const node = nodeMap.value.get(key)
  if (node)
    viewport.value?.scrollTo({ left: node.x * zoom.value, top: node.y * zoom.value })
}

defineExpose({ setZoom, getZoom: () => zoom.value, scrollToKey })
</script>

<template>
  <div class="ui5-flow-diagram" :aria-label="label" role="group">
    <div ref="viewport" class="ui5-flow-diagram__viewport" :class="{ 'ui5-flow-diagram__viewport--fixed': !scrollable, 'ui5-flow-diagram__viewport--centered': centered }" @wheel="onWheel">
      <div class="ui5-flow-diagram__size" :style="{ width: `${graphWidth * zoom}px`, height: `${graphHeight * zoom}px` }">
        <div class="ui5-flow-diagram__plot" :style="{ width: `${graphWidth}px`, height: `${graphHeight}px`, transform: zoom !== 1 || centered ? `scale(${zoom})` : undefined }">
          <svg :width="graphWidth" :height="graphHeight" class="ui5-flow-diagram__edges" aria-hidden="true" focusable="false">
            <defs>
              <marker :id="markerId" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto" viewBox="0 0 7 7">
                <path d="M0 0 L7 3.5 L0 7 Z" fill="currentColor" />
              </marker>
            </defs>
            <path v-for="(edge, index) in edges.filter(edge => edge.d)" :key="index" :d="edge.d" fill="none" stroke="currentColor" :stroke-width="centered ? 1 : 2" :stroke-dasharray="edge.line.dashed ? '5 4' : undefined" :marker-end="edge.line.arrow !== false && !edge.arrow ? `url(#${markerId})` : undefined" />
            <g aria-hidden="true">
              <template v-for="(edge, index) in edges" :key="index">
                <path v-if="edge.arrow && edge.line.arrow !== false" :d="edge.arrow" fill="currentColor" stroke="currentColor" shape-rendering="geometricPrecision" />
              </template>
            </g>
          </svg>
          <template v-for="(edge, index) in edges" :key="index">
            <span
              v-if="edge.straight" class="ui5-flow-diagram__straight-arrow"
              :style="{ left: `${edge.straight.x}px`, top: `${edge.straight.y}px`, width: `${edge.straight.width - 10}px` }" aria-hidden="true"
            />
          </template>
          <slot name="headers" />
          <template v-if="showLabels">
            <button v-for="(edge, index) in edges.filter(edge => edge.line.label)" :key="index" type="button" class="ui5-flow-diagram__label" :style="{ left: `${edge.x}px`, top: `${edge.y}px` }" @click="emit('linePress', edge.line)">
              {{ edge.line.label }}
            </button>
          </template>
          <button
            v-for="node in placed" :key="node.key" type="button" class="ui5-flow-diagram__node" :data-state="node.state"
            :aria-pressed="selectedKeys?.includes(node.key)" :style="{ left: `${node.x}px`, top: `${node.y}px`, width: `${nodeWidth}px`, height: `${nodeHeight}px` }"
            @click="onPress(node.key, $event)" @pointerdown="onPointerDown(node, $event)" @pointermove="onPointerMove" @pointerup="finishDrag(true)" @pointercancel="finishDrag(false)"
          >
            <slot name="node" :node="node" :zoom="zoom">
              <strong>{{ node.title }}</strong>
              <span v-if="node.description">{{ node.description }}</span>
            </slot>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style>
.ui5-flow-diagram {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
}
.ui5-flow-diagram__viewport {
  overflow: auto;
  flex: 1;
  min-height: 0;
}
.ui5-flow-diagram__viewport--fixed {
  overflow: hidden;
}
.ui5-flow-diagram__viewport--centered {
  display: grid;
  place-items: safe center;
}

.ui5-flow-diagram__size {
  position: relative;
}
.ui5-flow-diagram__plot {
  position: absolute;
  transform-origin: top left;
}
.ui5-flow-diagram__edges {
  position: absolute;
  color: var(--sapContent_NonInteractiveIconColor, #6a6d70);
  pointer-events: none;
}
.ui5-flow-diagram__straight-arrow {
  position: absolute;
  height: 2px;
  background: var(--sapContent_ForegroundBorderColor, #758ca4);
}

.ui5-flow-diagram__straight-arrow::after {
  position: absolute;
  top: -3px;
  left: 100%;
  border-block: 4px solid transparent;
  border-inline-start: 8px solid var(--sapContent_ForegroundBorderColor, #758ca4);
  content: '';
}

.ui5-flow-diagram button {
  font: inherit;
  cursor: pointer;
}
.ui5-flow-diagram__header,
.ui5-flow-diagram__node,
.ui5-flow-diagram__label {
  position: absolute;
}
.ui5-flow-diagram__header {
  border: 0;
  padding: 0.5rem;
  text-align: start;
  background: transparent;
  color: inherit;
  font-weight: bold;
}
.ui5-flow-diagram__node {
  display: grid;
  align-content: center;
  gap: 0.375rem;
  text-align: start;
  padding: 0.625rem;
  background: var(--sapGroup_ContentBackground, white);
  color: var(--sapTextColor, #1d2d3e);
  border: 1px solid var(--sapList_BorderColor, #89919a);
  border-inline-start: 4px solid var(--diagram-state, var(--sapContent_NonInteractiveIconColor, #89919a));
  border-radius: 0.375rem;
  overflow: hidden;
}
.ui5-flow-diagram__node span {
  display: -webkit-box;
  line-clamp: 2;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.ui5-flow-diagram__node[aria-pressed='true'] {
  background: var(--sapList_SelectionBackgroundColor, #eaeff8);
}
.ui5-flow-diagram__node[data-state='Positive'],
.ui5-flow-diagram__node[data-state='Success'] {
  --diagram-state: var(--sapPositiveColor, #256f3a);
}
.ui5-flow-diagram__node[data-state='Critical'],
.ui5-flow-diagram__node[data-state='Warning'] {
  --diagram-state: var(--sapCriticalColor, #e76500);
}
.ui5-flow-diagram__node[data-state='Negative'],
.ui5-flow-diagram__node[data-state='Error'] {
  --diagram-state: var(--sapNegativeColor, #aa0808);
}
.ui5-flow-diagram__label {
  padding: 0.125rem 0.375rem;
  transform: translate(-50%, -50%);
  border: 1px solid var(--sapList_BorderColor, #89919a);
  border-radius: 0.25rem;
  color: inherit;
  background: var(--sapGroup_ContentBackground, white);
}
</style>
