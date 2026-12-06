<script setup lang="ts">
import type { Ui5DiagramConnection } from './internal/ui5FlowDiagram'
import type { Ui5ProcessFlowLane, Ui5ProcessFlowNode, Ui5ProcessFlowProps } from './ui5ProcessFlow'
import { computed, shallowRef, useTemplateRef } from 'vue'
import Ui5FlowDiagram from './internal/Ui5FlowDiagram.vue'
import { sapIconRegistry } from './ui5IconRegistry'

const props = withDefaults(defineProps<Ui5ProcessFlowProps>(), {
  lanes: () => [],
  nodes: () => [],
  scrollable: true,
  wheelZoomable: true,
  width: '100%',
})
const emit = defineEmits<{
  nodePress: [node: Ui5ProcessFlowNode]
  nodeTitlePress: [node: Ui5ProcessFlowNode]
  headerPress: [lane: Ui5ProcessFlowLane]
  labelPress: [line: Ui5DiagramConnection]
}>()

const diagram = useTemplateRef<InstanceType<typeof Ui5FlowDiagram>>('diagram')
const selected = shallowRef<string>()
const laneOrder = computed(() => {
  const explicit = props.lanes.map((lane, index) => ({ ...lane, position: lane.position ?? index }))
  const laneIds = new Set(explicit.map(lane => lane.laneId))
  let nextPosition = Math.max(-1, ...explicit.map(lane => lane.position)) + 1
  for (const { laneId } of props.nodes) {
    if (!laneIds.has(laneId)) {
      explicit.push({ laneId, position: nextPosition++, text: laneId })
      laneIds.add(laneId)
    }
  }
  return explicit.sort((left, right) => left.position - right.position)
})
const columnWidth = 168
const rowHeight = 152
const nodeWidth = 104
const nodeHeight = 128
const positions = computed(() => new Map(laneOrder.value.map(({ laneId }, index) => [laneId, index * columnWidth + 48])))
const laneStates = computed(() => {
  const states = new Map<string, string[]>()
  for (const node of props.nodes) {
    const state = node.state ?? 'Neutral'
    const prior = states.get(node.laneId)
    if (prior)
      prior.push(state)
    else
      states.set(node.laneId, [state])
  }
  return states
})
const headers = computed(() => laneOrder.value.map((lane, index) => ({
  lane,
  x: index * columnWidth + 32,
  states: laneStates.value.get(lane.laneId) ?? [],
})))

const icons: Record<string, string> = {
  Positive: 'message-success',
  Negative: 'message-error',
  Critical: 'message-warning',
  Neutral: 'process',
  PlannedNegative: 'message-error',
}
const connectorGlyph = sapIconRegistry.process?.content

function iconContent(icon: string) {
  return sapIconRegistry[icon.replace(/^sap-icon:\/\//, '')]?.content
}

function stateIcon(state: string | undefined) {
  return iconContent(icons[state ?? 'Neutral'] ?? '')
}

const placed = computed(() => {
  const rowsByLane = new Map<string, number>()
  return props.nodes.map((node) => {
    const row = rowsByLane.get(node.laneId) ?? 0
    rowsByLane.set(node.laneId, row + 1)
    return {
      key: node.nodeId,
      title: node.title,
      description: [node.stateText, ...(node.texts ?? [])].filter(Boolean).join(' · '),
      state: node.state ?? 'Neutral',
      abbreviation: node.titleAbbreviation,
      x: positions.value.get(node.laneId) ?? 48,
      y: row * rowHeight + 136,
    }
  })
})

const plotHeight = computed(() => Math.max(164, ...placed.value.map(node => node.y + nodeHeight + 60)))

const connections = computed(() => props.nodes.flatMap(node => (node.children ?? []).map<Ui5DiagramConnection>(child => ({
  from: node.nodeId,
  to: typeof child === 'string' ? child : child.nodeId,
  label: typeof child === 'string' ? undefined : child.label,
}))))

function selectNode(key: string) {
  const node = props.nodes.find(item => item.nodeId === key)
  if (!node)
    return
  selected.value = selected.value === key ? undefined : key
  emit('nodePress', node)
  if (node.isTitleClickable)
    emit('nodeTitlePress', node)
}

function selectLane(key: string) {
  const lane = laneOrder.value.find(item => item.laneId === key)
  if (lane)
    emit('headerPress', lane)
}

defineExpose({
  getNodes: () => [...props.nodes],
  getLanes: () => [...props.lanes],
  zoomIn: () => diagram.value?.setZoom((diagram.value?.getZoom() ?? 1) + 0.2),
  zoomOut: () => diagram.value?.setZoom((diagram.value?.getZoom() ?? 1) - 0.2),
  scrollToNode: (key: string) => diagram.value?.scrollToKey(key),
})
</script>

<template>
  <section class="ui5-process-flow" :style="{ width, height: height ?? `${plotHeight}px` }">
    <Ui5FlowDiagram
      ref="diagram" :nodes="placed" :node-width="nodeWidth" :node-height="nodeHeight" split-arrows :minimum-width="laneOrder.length * columnWidth + 32" :lines="connections" :scrollable="scrollable" :show-labels="showLabels"
      :enable-wheel-zoom="wheelZoomable" :selected-keys="selected ? [selected] : nodes.filter(node => node.selected).map(node => node.nodeId)"
      label="Process flow" enable-zoom @node-press="selectNode" @line-press="emit('labelPress', $event)"
    >
      <template #headers>
        <div v-for="({ lane, x, states }, index) in headers" :key="lane.laneId" class="ui5-process-flow__lane" :style="{ left: `${x}px` }">
          <span v-if="index === 0" class="ui5-process-flow__start" aria-hidden="true" />
          <span v-else class="ui5-process-flow__connector sapUiIcon" :data-sap-ui-icon-content="connectorGlyph" aria-hidden="true" />
          <span v-if="index === headers.length - 1" class="ui5-process-flow__end" aria-hidden="true" />
          <button type="button" class="ui5-flow-diagram__header" @click="selectLane(lane.laneId)">
            <svg width="68" height="68" class="ui5-process-flow__ring" aria-hidden="true">
              <circle cx="34" cy="34" r="31" fill="white" stroke="var(--ui5-process-border)" />
              <circle
                v-for="(state, part) in states.length ? states : ['Neutral']" :key="part"
                cx="34" cy="34" r="25.5" :fill="states.length > 1 ? 'none' : 'white'" stroke-width="5" :data-state="state"
                :stroke-dasharray="states.length > 1 ? `${160.22 / states.length} 160.22` : undefined"
                :stroke-dashoffset="states.length > 1 ? -160.22 * part / states.length : undefined"
              />
            </svg>
            <span
              v-if="lane.iconSrc" class="ui5-process-flow__lane-icon sapUiIcon"
              :data-sap-ui-icon-content="iconContent(lane.iconSrc)" aria-hidden="true"
            />
            <span class="ui5-process-flow__lane-label">{{ lane.text }}</span>
          </button>
        </div>
      </template>
      <template #node="{ node, zoom }">
        <span class="ui5-process-flow__node-corner" aria-hidden="true" />
        <span class="ui5-process-flow__node-top" aria-hidden="true" />
        <span class="ui5-process-flow__node-card" aria-hidden="true" />
        <span class="ui5-process-flow__node-title">{{ zoom > 1 ? node.title : node.abbreviation }}</span>
        <span class="ui5-process-flow__node-status sapUiIcon" :data-sap-ui-icon-content="stateIcon(node.state)" aria-hidden="true" />
        <span v-if="node.description" class="ui5-process-flow__node-description">{{ node.description }}</span>
        <span class="ui5-process-flow__accessible-title">{{ node.title }}</span>
      </template>
    </Ui5FlowDiagram>
  </section>
</template>

<style>
.ui5-process-flow {
  display: flex;
  max-width: 100%;
  min-height: 0;
  --ui5-process-border: var(--sapContent_ForegroundBorderColor, #758ca4);
  --ui5-process-state: var(--ui5-process-border);
}

.ui5-process-flow .ui5-flow-diagram__viewport {
  margin-inline: 2.8rem;
}

@media (pointer: coarse) {
  .ui5-process-flow .ui5-flow-diagram__viewport {
    margin-inline: 1.6rem;
  }
}

.ui5-process-flow .ui5-flow-diagram__plot {
  transform: translateZ(0);
}

.ui5-process-flow .ui5-flow-diagram__edges {
  color: var(--ui5-process-border);
  transform: translateY(2px);
}

.ui5-process-flow__lane {
  position: absolute;
  top: 22px;
  width: 136px;
  height: 106px;
}

.ui5-process-flow__lane::before {
  position: absolute;
  top: 34px;
  width: 100%;
  height: 1px;
  background: var(--ui5-process-border);
  content: '';
}

.ui5-process-flow__start,
.ui5-process-flow__end {
  position: absolute;
  top: 28px;
  width: 3px;
  height: 12px;
  background: var(--ui5-process-border);
}

.ui5-process-flow__start {
  inset-inline-start: -16px;
}

.ui5-process-flow__end {
  inset-inline-end: -16px;
}

.ui5-process-flow__connector {
  position: absolute;
  top: 26px;
  inset-inline-start: -24px;
  width: 14px;
  overflow: hidden;
  color: var(--sapContent_LabelColor, #556b82);
  font: 16px/16px SAP-icons;
  transform: translateZ(0);
}

.ui5-process-flow .ui5-flow-diagram__header {
  position: relative;
  display: block;
  width: 100%;
  height: 100%;
  padding: 0;
  color: var(--sapTextColor, #131e29);
  text-align: center;
}

.ui5-process-flow__ring {
  position: absolute;
  top: 0;
  left: 34px;
  overflow: visible;
  transform: translateZ(0);
}

.ui5-process-flow__ring circle[data-state] {
  stroke: var(--ui5-process-state);
}

.ui5-process-flow__lane-icon {
  position: absolute;
  top: 23px;
  inset-inline: 0;
  color: var(--sapContent_IconColor, #556b82);
  font: 22px/22px SAP-icons;
}

.ui5-process-flow__lane-label {
  position: absolute;
  top: 74px;
  inset-inline: 16px;
  font-size: 12px;
  line-height: 16px;
  transform: translateZ(0);
}

.ui5-process-flow .ui5-flow-diagram__node {
  display: block;
  box-sizing: border-box;
  padding: 0;
  border: 0;
  border-radius: 0;
  background: transparent;
}

.ui5-process-flow .ui5-process-flow__node-corner,
.ui5-process-flow .ui5-process-flow__node-top,
.ui5-process-flow .ui5-process-flow__node-card {
  position: absolute;
  display: block;
  box-sizing: border-box;
  border: 1px solid var(--ui5-process-border);
  background: var(--sapGroup_ContentBackground, white);
  pointer-events: none;
}

.ui5-process-flow .ui5-process-flow__node-corner {
  inset: 0 auto auto 0;
  width: 12px;
  height: 12px;
  border-right: 0;
  border-bottom: 0;
  border-top-left-radius: 16px;
}

.ui5-process-flow .ui5-process-flow__node-top {
  inset: 0 0 auto 12px;
  height: 12px;
  border-left: 0;
  border-bottom: 0;
  border-top-right-radius: 16px;
}

.ui5-process-flow .ui5-process-flow__node-card {
  inset: 12px 0 0;
  border-top: 0;
  border-radius: 0 0 16px 16px;
}

.ui5-process-flow
  .ui5-flow-diagram__node[aria-pressed='true']
  > :is(.ui5-process-flow__node-corner, .ui5-process-flow__node-top, .ui5-process-flow__node-card) {
  background: var(--sapList_SelectionBackgroundColor, #eaeff8);
}

.ui5-process-flow [data-state='Positive'] {
  --ui5-process-state: #30914c;
}

.ui5-process-flow__node-status:is([data-state='Neutral'] *) {
  --ui5-process-state: #788fa6;
}

.ui5-process-flow [data-state='Negative'],
.ui5-process-flow [data-state='PlannedNegative'] {
  --ui5-process-state: var(--sapNegativeColor, #aa0808);
}

.ui5-process-flow [data-state='Critical'] {
  --ui5-process-state: var(--sapCriticalColor, #e76500);
}

.ui5-process-flow .ui5-process-flow__node-title,
.ui5-process-flow .ui5-process-flow__node-description {
  position: absolute;
  inset-inline: 12px 16px;
}

.ui5-process-flow__node-title {
  top: 12px;
  font-size: 14px;
}

.ui5-process-flow .ui5-process-flow__node-status {
  display: block;
  position: absolute;
  top: 50px;
  inset-inline: 12px 16px;
  color: var(--ui5-process-state);
  font: 20px/32px SAP-icons;
  text-align: center;
}

.ui5-process-flow__node-description {
  top: 82px;
  color: var(--ui5-process-state);
  font-size: 12px;
}

.ui5-process-flow__accessible-title {
  position: absolute;
  width: 1px;
  height: 1px;
  clip-path: inset(50%);
}
</style>
