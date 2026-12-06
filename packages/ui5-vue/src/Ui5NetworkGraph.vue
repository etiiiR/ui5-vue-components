<script setup lang="ts">
import type { Ui5DiagramConnection, Ui5DiagramItem } from './internal/ui5FlowDiagram'
import type { Ui5NetworkGraphLine, Ui5NetworkGraphNode, Ui5NetworkGraphProps } from './ui5NetworkGraph'
import { computed, ref, shallowRef, useTemplateRef, watch } from 'vue'
import { ui5DiagramRanks } from './internal/ui5FlowDiagram'
import Ui5FlowDiagram from './internal/Ui5FlowDiagram.vue'
import Ui5Button from './Ui5Button.vue'
import Ui5SearchField from './Ui5SearchField.vue'

const props = withDefaults(defineProps<Ui5NetworkGraphProps>(), {
  nodes: () => [],
  lines: () => [],
  groups: () => [],
  orientation: 'LeftRight',
  enableZoom: true,
  enableWheelZoom: true,
  width: '100%',
  height: '26rem',
  loadingText: 'Loading graph…',
  noDataText: 'No graph data',
})
const emit = defineEmits<{
  'update:nodes': [nodes: Ui5NetworkGraphNode[]]
  'graphReady': []
  'selectionChange': [event: { items: Ui5NetworkGraphNode[] }]
  'nodePress': [node: Ui5NetworkGraphNode]
  'linePress': [line: Ui5NetworkGraphLine]
  'nodeDropped': [event: { node: Ui5NetworkGraphNode, newX: number, newY: number }]
  'zoomChanged': [zoom: number]
}>()

const root = useTemplateRef<HTMLElement>('root')
const query = ref('')
const overview = ref(false)
const zoom = ref(1)
const fullscreen = ref(false)
const diagram = useTemplateRef<InstanceType<typeof Ui5FlowDiagram>>('diagram')
const selection = shallowRef(new Set<string>())
const positions = shallowRef(new Map<string, { x: number, y: number }>())
const vertical = computed(() => props.orientation === 'TopBottom' || props.orientation === 'BottomTop')
const reverse = computed(() => props.orientation === 'RightLeft' || props.orientation === 'BottomTop')
const hiddenGroups = computed(() => new Set(props.groups.filter(group => group.collapsed).map(group => group.key)))
const visibleNodes = computed(() => props.nodes.filter(node => node.visible !== false && (!node.group || !hiddenGroups.value.has(node.group))))
const lines = computed(() => props.lines.map<Ui5DiagramConnection>(line => ({
  from: line.from,
  to: line.to,
  label: line.labelName,
  dashed: line.lineType === 'Dashed' || line.lineType === 'Dotted',
  arrow: line.arrowPosition !== 'None',
})))

const nodes = computed<Ui5DiagramItem[]>(() => {
  const ranks = ui5DiagramRanks(visibleNodes.value.map(node => node.key), lines.value)
  const maxRank = Math.max(0, ...ranks.values())
  const rowByRank = new Map<number, number>()
  return visibleNodes.value.map((node) => {
    const rank = ranks.get(node.key) ?? 0
    const row = rowByRank.get(rank) ?? 0
    rowByRank.set(rank, row + 1)
    const column = reverse.value ? maxRank - rank : rank
    const local = positions.value.get(node.key)
    const x = local?.x ?? node.x ?? (vertical.value ? row : column) * 215 + 98
    const y = local?.y ?? node.y ?? (vertical.value ? column : row) * 112 + 50
    return { key: node.key, title: node.title, description: node.description, state: node.status, x, y }
  })
})

watch(() => props.nodes, (value, previous) => {
  selection.value = new Set(value.filter(node => node.selected).map(node => node.key))
  const old = new Map(previous?.map(node => [node.key, node]))
  positions.value = new Map(value.flatMap((node) => {
    const position = positions.value.get(node.key)
    const earlier = old.get(node.key)
    return position && node.x === earlier?.x && node.y === earlier?.y ? [[node.key, position]] : []
  }))
}, { immediate: true })
watch(nodes, () => emit('graphReady'), { immediate: true, flush: 'post' })

function pressNode(key: string, event: MouseEvent) {
  const node = visibleNodes.value.find(item => item.key === key)
  if (!node)
    return
  const next = event.ctrlKey || event.metaKey || event.shiftKey ? new Set(selection.value) : new Set<string>()
  if (next.has(key))
    next.delete(key)
  else
    next.add(key)
  selection.value = next
  emit('nodePress', node)
  emit('selectionChange', { items: visibleNodes.value.filter(item => next.has(item.key)) })
}

function pressLine(line: Ui5DiagramConnection) {
  const item = props.lines.find(item => item.from === line.from && item.to === line.to && item.labelName === line.label)
  if (item)
    emit('linePress', item)
}

function moveNode({ key, x, y }: { key: string, x: number, y: number }) {
  const node = props.nodes.find(item => item.key === key)
  if (!node)
    return
  positions.value = new Map(positions.value).set(key, { x, y })
  emit('update:nodes', props.nodes.map(item => item === node ? { ...item, x, y } : item))
  emit('nodeDropped', { node, newX: x, newY: y })
}

const matches = computed(() => {
  const term = query.value.trim().toLocaleLowerCase()
  return term ? visibleNodes.value.filter(node => node.title.toLocaleLowerCase().includes(term)) : visibleNodes.value
})
const icons = {
  'List of nodes': 'legend',
  'Zoom in': 'zoom-in',
  'Zoom out': 'zoom-out',
  'Fit to viewport': 'popup-window',
  'Enter full screen': 'full-screen',
  'Exit full screen': 'exit-full-screen',
}

function changeZoom(scale: number) {
  zoom.value = scale
  emit('zoomChanged', scale)
}

function updateFullscreen() {
  fullscreen.value = document.fullscreenElement === root.value
}

async function toggleFullscreen() {
  if (document.fullscreenElement === root.value)
    await document.exitFullscreen().catch(() => undefined)
  else
    await root.value?.requestFullscreen?.().catch(() => undefined)
  updateFullscreen()
}

function onSearch() {
  const first = matches.value[0]
  if (first && query.value.trim())
    diagram.value?.scrollToKey(first.key)
}

defineExpose({
  getNodes: () => [...props.nodes],
  getLines: () => [...props.lines],
  getSelectedItems: () => visibleNodes.value.filter(node => selection.value.has(node.key)),
  zoom: (scale: number) => diagram.value?.setZoom(scale),
  getZoom: () => diagram.value?.getZoom() ?? 1,
  scrollToNode: (key: string) => diagram.value?.scrollToKey(key),
})
</script>

<template>
  <section ref="root" class="ui5-network-graph" :style="{ width, height }" :aria-busy="loading" @fullscreenchange="updateFullscreen">
    <div class="ui5-network-graph__toolbar" role="toolbar" aria-label="Network graph tools">
      <Ui5SearchField v-model="query" class="ui5-network-graph__search" @search="onSearch" />
      <Ui5Button :icon="`sap-icon://${icons['List of nodes']}`" type="Transparent" tooltip="List of nodes" @press="overview = !overview" />
      <template v-if="enableZoom">
        <Ui5Button :icon="`sap-icon://${icons['Zoom in']}`" type="Transparent" tooltip="Zoom in" @press="diagram?.setZoom(zoom + 0.2)" />
        <span class="ui5-network-graph__zoom">{{ Math.round(zoom * 100) }}%</span>
        <Ui5Button :icon="`sap-icon://${icons['Zoom out']}`" type="Transparent" tooltip="Zoom out" @press="diagram?.setZoom(zoom - 0.2)" />
        <Ui5Button :icon="`sap-icon://${icons['Fit to viewport']}`" type="Transparent" tooltip="Fit to viewport" @press="diagram?.setZoom(1)" />
      </template>
      <Ui5Button
        :icon="`sap-icon://${icons[fullscreen ? 'Exit full screen' : 'Enter full screen']}`" type="Transparent"
        :tooltip="fullscreen ? 'Exit full screen' : 'Enter full screen'" @press="toggleFullscreen"
      />
    </div>
    <p v-if="loading || noData || !nodes.length" role="status">
      {{ loading ? loadingText : noDataText }}
    </p>
    <Ui5FlowDiagram
      v-else ref="diagram" :nodes="nodes" :lines="lines" :vertical="vertical" :enable-zoom="enableZoom" :enable-wheel-zoom="enableWheelZoom"
      :draggable="enableDragAndDrop" :selected-keys="[...selection]" :node-width="64" :node-height="64"
      label="Network graph" scrollable centered show-labels
      @node-press="pressNode" @line-press="pressLine" @node-dropped="moveNode" @zoom-changed="changeZoom"
    >
      <template #node="{ node }">
        <span class="ui5-network-graph__node-label" :class="{ 'ui5-network-graph__node-match': query.trim() && matches.some(item => item.key === node.key) }">
          {{ node.title }}
        </span>
        <span v-if="node.description" class="ui5-network-graph__node-description">{{ node.description }}</span>
      </template>
    </Ui5FlowDiagram>
    <ul v-if="overview" class="ui5-network-graph__overview" aria-label="Graph nodes">
      <li v-for="node in matches" :key="node.key">
        <button type="button" @click="diagram?.scrollToKey(node.key); overview = false">
          {{ node.title }}
        </button>
      </li>
    </ul>
  </section>
</template>

<style>
.ui5-network-graph {
  display: flex;
  position: relative;
  flex-direction: column;
  max-width: 100%;
  min-height: 0;
  background: var(--sapGroup_ContentBackground, white);
}

.ui5-network-graph__toolbar {
  display: flex;
  flex-shrink: 0;
  justify-content: end;
  align-items: center;
  gap: 0.5rem;
  padding-inline: 0.5rem;
  border-bottom: 1px solid var(--sapGroup_TitleBorderColor, #a8b3bd);
}

.ui5-network-graph__toolbar .ui5-network-graph__search {
  flex: 0 1 220px;
  width: 220px;
  min-width: 0;
  margin: -0.5px 0;
}

.ui5-network-graph__toolbar .sapMBtn {
  flex-shrink: 0;
  margin: -0.5px 0;
}

.ui5-network-graph__toolbar .sapMBtnTransparent:not(:hover, :active) {
  border-color: transparent;
}

.ui5-network-graph__zoom {
  color: var(--sapContent_LabelColor, #556b82);
  font-size: 0.875rem;
}

.ui5-network-graph .ui5-flow-diagram__edges {
  color: var(--sapNeutralBorderColor, #788fa6);
}

.ui5-network-graph .ui5-flow-diagram__node {
  overflow: visible;
  border: 1px solid transparent;
  outline: 1px solid var(--sapNeutralBorderColor, #788fa6);
  border-radius: 50%;
  background: var(--sapNeutralBackground, #eff1f2);
  color: var(--sapTextColor, #131e29);
}

.ui5-network-graph .ui5-flow-diagram__node[aria-pressed='true'] {
  background: #ebf8ff;
}

.ui5-network-graph .ui5-flow-diagram__node:focus-visible {
  outline: 2px solid var(--sapContent_FocusColor, #0032a5);
  outline-offset: 3px;
}

.ui5-network-graph .ui5-network-graph__node-label,
.ui5-network-graph .ui5-network-graph__node-description {
  position: absolute;
  top: calc(100% + 4px);
  left: 50%;
  width: 160px;
  transform: translateX(-50%);
  font-size: 14px;
  line-height: 16px;
  text-align: center;
}

.ui5-network-graph .ui5-network-graph__node-description {
  top: calc(100% + 21px);
  color: var(--sapContent_LabelColor, #556b82);
  font-size: 12px;
}

.ui5-network-graph__node-match {
  color: var(--sapLinkColor, #0064d9);
  text-decoration: underline;
}

.ui5-network-graph__overview {
  position: absolute;
  inset-block-start: 2.5rem;
  inset-inline-end: 1rem;
  z-index: 2;
  padding: 0.5rem;
  background: var(--sapGroup_ContentBackground, white);
  border: 1px solid var(--sapList_BorderColor, #89919a);
  list-style: none;
}

.ui5-network-graph__overview button {
  width: 100%;
  padding: 0.375rem;
  color: inherit;
  border: 0;
  background: transparent;
  text-align: start;
}
</style>
