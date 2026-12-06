<script setup lang="ts">
import type { Ui5Workflow, Ui5WorkflowBuilderProps, Ui5WorkflowNode, Ui5WorkflowNodeKind } from './ui5WorkflowBuilder'
import { computed, ref, shallowRef, useId, useTemplateRef, watch } from 'vue'
import Ui5Button from './Ui5Button.vue'
import { validateUi5Workflow } from './ui5WorkflowBuilder'

const props = withDefaults(defineProps<Ui5WorkflowBuilderProps>(), {
  title: 'Workflow builder',
  height: '32rem',
})
const emit = defineEmits<{ save: [workflow: Ui5Workflow] }>()
const workflow = defineModel<Ui5Workflow>({ default: () => ({ nodes: [], connections: [] }) })
const titleId = useId()
const markerId = useId()
const idPrefix = useId()
const canvas = useTemplateRef<HTMLElement>('canvas')
const selectedId = ref<string>()
const addKind = ref<Ui5WorkflowNodeKind>('task')
const targetId = ref('')
const condition = ref('')
const showIssues = ref(false)
const kinds: { id: Ui5WorkflowNodeKind, label: string }[] = [
  { id: 'start', label: 'Start' },
  { id: 'task', label: 'Task' },
  { id: 'decision', label: 'Decision' },
  { id: 'end', label: 'End' },
]
const kindLabels = Object.fromEntries(kinds.map(kind => [kind.id, kind.label]))
const nodeWidth = 144
const nodeHeight = 64
let sequence = 0

interface Placement { x: number, y: number }
interface DragState {
  id: string
  pointer: number
  initialClient: Placement
  initialScroll: Placement
  origin: Placement
  placement: Placement
  moved: boolean
}
const drag = shallowRef<DragState>()
const selected = computed(() => workflow.value.nodes.find(node => node.id === selectedId.value))
const canConnect = computed(() => !props.readonly && selected.value?.kind !== 'end' && targets.value.length > 0)
const isDecision = computed(() => selected.value?.kind === 'decision')
const issues = computed(() => validateUi5Workflow(workflow.value))
const outgoing = computed(() => workflow.value.connections.filter(link => link.source === selectedId.value))
const targets = computed(() => workflow.value.nodes.filter(node =>
  node.kind !== 'start' && node.id !== selectedId.value && !outgoing.value.some(link => link.target === node.id),
))
const placed = computed(() => workflow.value.nodes.map(node =>
  drag.value?.id === node.id ? { ...node, ...drag.value.placement } : node,
))
const plotWidth = computed(() => Math.max(560, ...placed.value.map(node => node.x + nodeWidth + 48)))
const plotHeight = computed(() => Math.max(320, ...placed.value.map(node => node.y + nodeHeight + 48)))
const nodeTitles = computed(() => new Map(workflow.value.nodes.map(node => [node.id, node.label])))
const edges = computed(() => {
  const lookup = new Map(placed.value.map(node => [node.id, node]))
  return workflow.value.connections.flatMap((link) => {
    const from = lookup.get(link.source)
    const to = lookup.get(link.target)
    if (!from || !to)
      return []
    const forward = from.x <= to.x
    const start = from.x + (forward ? nodeWidth : 0)
    const end = to.x + (forward ? -3 : nodeWidth + 3)
    const fromY = from.y + nodeHeight / 2
    const toY = to.y + nodeHeight / 2
    const center = (start + end) / 2
    const path = `M ${start} ${fromY} C ${center} ${fromY}, ${center} ${toY}, ${end} ${toY}`
    return [{ id: link.id, path, condition: link.condition, x: center, y: (fromY + toY) / 2 - 8 }]
  })
})

watch(selectedId, () => {
  targetId.value = ''
  condition.value = ''
})
watch(() => props.readonly, (readonly) => {
  if (readonly)
    drag.value = undefined
})

function newId() {
  let candidate: string
  do {
    candidate = `${idPrefix}-${++sequence}`
  } while (workflow.value.nodes.some(node => node.id === candidate) || workflow.value.connections.some(link => link.id === candidate))
  return candidate
}

function addNode() {
  if (props.readonly)
    return
  const node = {
    id: newId(),
    kind: addKind.value,
    label: kindLabels[addKind.value] ?? 'Step',
    x: 24 + workflow.value.nodes.length % 3 * 174,
    y: 24 + Math.floor(workflow.value.nodes.length / 3) * 96,
  }
  workflow.value = { ...workflow.value, nodes: [...workflow.value.nodes, node] }
  selectedId.value = node.id
}

function updateNode(id: string, patch: Partial<Ui5WorkflowNode>) {
  if (!props.readonly)
    workflow.value = { ...workflow.value, nodes: workflow.value.nodes.map(node => node.id === id ? { ...node, ...patch } : node) }
}

function removeSelected() {
  const id = selected.value?.id
  if (props.readonly || !id)
    return
  workflow.value = {
    nodes: workflow.value.nodes.filter(node => node.id !== id),
    connections: workflow.value.connections.filter(link => link.source !== id && link.target !== id),
  }
  selectedId.value = undefined
}

function connect() {
  const source = selected.value
  const target = targets.value.find(node => node.id === targetId.value)
  if (props.readonly || !source || !target || source.kind === 'end' || (source.kind === 'decision' && !condition.value.trim()))
    return
  const link = { id: newId(), source: source.id, target: target.id, condition: condition.value.trim() || undefined }
  workflow.value = { ...workflow.value, connections: [...workflow.value.connections, link] }
  targetId.value = ''
  condition.value = ''
}

function updateCondition(id: string, value: string) {
  if (!props.readonly) {
    workflow.value = {
      ...workflow.value,
      connections: workflow.value.connections.map(link => link.id === id ? { ...link, condition: value.trim() || undefined } : link),
    }
  }
}

function removeLink(id: string) {
  if (!props.readonly)
    workflow.value = { ...workflow.value, connections: workflow.value.connections.filter(link => link.id !== id) }
}

function startDrag(node: Ui5WorkflowNode, event: PointerEvent) {
  if (props.readonly || event.button !== 0)
    return
  const origin = { x: node.x, y: node.y }
  drag.value = {
    id: node.id,
    pointer: event.pointerId,
    initialClient: { x: event.clientX, y: event.clientY },
    initialScroll: { x: canvas.value?.scrollLeft ?? 0, y: canvas.value?.scrollTop ?? 0 },
    origin,
    placement: origin,
    moved: false,
  }
  ;(event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId)
}

function moveDrag(event: PointerEvent) {
  const current = drag.value
  if (!current || current.pointer !== event.pointerId)
    return
  const x = event.clientX - current.initialClient.x + (canvas.value?.scrollLeft ?? 0) - current.initialScroll.x
  const y = event.clientY - current.initialClient.y + (canvas.value?.scrollTop ?? 0) - current.initialScroll.y
  if (current.moved || Math.hypot(x, y) >= 4) {
    drag.value = {
      ...current,
      moved: true,
      placement: { x: Math.max(0, Math.round(current.origin.x + x)), y: Math.max(0, Math.round(current.origin.y + y)) },
    }
  }
}

function finishDrag(event: PointerEvent, commit: boolean) {
  const current = drag.value
  if (!current || current.pointer !== event.pointerId)
    return
  drag.value = undefined
  if (commit && current.moved) {
    selectedId.value = current.id
    updateNode(current.id, current.placement)
  }
}

function nudge(node: Ui5WorkflowNode, event: KeyboardEvent) {
  if (props.readonly)
    return
  const offsets: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }
  const offset = offsets[event.key]
  if (!offset)
    return
  event.preventDefault()
  const step = event.shiftKey ? 32 : 8
  updateNode(node.id, { x: Math.max(0, node.x + step * offset[0]), y: Math.max(0, node.y + step * offset[1]) })
}

function save() {
  if (props.readonly)
    return
  showIssues.value = true
  if (!issues.value.length)
    emit('save', workflow.value)
}
</script>

<template>
  <section class="ui5-workflow-builder" :aria-labelledby="titleId">
    <header class="ui5-workflow-builder__header">
      <h2 :id="titleId">
        {{ title }}
      </h2>
      <div class="ui5-workflow-builder__actions">
        <label v-if="!readonly">
          <span class="sapUiInvisibleText">New step type</span>
          <select v-model="addKind">
            <option v-for="kind in kinds" :key="kind.id" :value="kind.id">{{ kind.label }}</option>
          </select>
        </label>
        <Ui5Button v-if="!readonly" text="Add step" icon="sap-icon://add" @press="addNode" />
        <Ui5Button v-if="!readonly" text="Save workflow" type="Emphasized" @press="save" />
      </div>
    </header>
    <div class="ui5-workflow-builder__layout" :style="{ '--workflow-height': height }">
      <div ref="canvas" class="ui5-workflow-builder__canvas" role="region" aria-label="Workflow diagram" tabindex="0">
        <p v-if="!placed.length" role="status" class="ui5-workflow-builder__empty">
          No workflow steps.
        </p>
        <div v-else class="ui5-workflow-builder__plot" :style="{ width: `${plotWidth}px`, height: `${plotHeight}px` }">
          <svg :width="plotWidth" :height="plotHeight" class="ui5-workflow-builder__edges" aria-hidden="true">
            <defs>
              <marker :id="markerId" viewBox="0 0 8 8" marker-width="7" marker-height="7" refX="7" refY="4" orient="auto-start-reverse">
                <path d="M 0 0 L 8 4 L 0 8 Z" fill="currentColor" />
              </marker>
            </defs>
            <g v-for="edge in edges" :key="edge.id">
              <path :d="edge.path" fill="none" stroke="currentColor" stroke-width="2" :marker-end="`url(#${markerId})`" />
              <text v-if="edge.condition" :x="edge.x" :y="edge.y" text-anchor="middle">{{ edge.condition }}</text>
            </g>
          </svg>
          <button
            v-for="node in placed" :key="node.id" type="button" class="ui5-workflow-builder__node" :data-kind="node.kind"
            :aria-pressed="selectedId === node.id" :style="{ left: `${node.x}px`, top: `${node.y}px`, width: `${nodeWidth}px`, height: `${nodeHeight}px` }"
            @click="selectedId = node.id" @pointerdown="startDrag(node, $event)" @pointermove="moveDrag"
            @pointerup="finishDrag($event, true)" @pointercancel="finishDrag($event, false)" @keydown="nudge(node, $event)"
          >
            <small>{{ kindLabels[node.kind] }}</small>
            <strong :title="node.label">{{ node.label || 'Untitled step' }}</strong>
          </button>
        </div>
      </div>
      <aside class="ui5-workflow-builder__inspector" aria-label="Step details">
        <p v-if="!selected">
          Select a step to view its details.
        </p>
        <template v-else>
          <h3>{{ kindLabels[selected.kind] }} step</h3>
          <label>Name
            <input :value="selected.label" :readonly="readonly" @input="updateNode(selected.id, { label: ($event.target as HTMLInputElement).value })">
          </label>
          <label>Description
            <textarea :value="selected.description" :readonly="readonly" rows="2" @input="updateNode(selected.id, { description: ($event.target as HTMLTextAreaElement).value })" />
          </label>
          <ul v-if="outgoing.length" class="ui5-workflow-builder__connections" aria-label="Outgoing connections">
            <li v-for="link in outgoing" :key="link.id">
              <div>
                <span>{{ nodeTitles.get(link.target) || 'Missing step' }}</span>
                <input
                  v-if="isDecision && !readonly" :value="link.condition"
                  :aria-label="`Condition for ${nodeTitles.get(link.target) ?? 'missing step'}`"
                  @change="updateCondition(link.id, ($event.target as HTMLInputElement).value)"
                >
                <small v-else-if="link.condition">{{ link.condition }}</small>
              </div>
              <Ui5Button v-if="!readonly" :aria-label="`Remove connection to ${nodeTitles.get(link.target) ?? 'missing step'}`" icon="sap-icon://decline" type="Transparent" @press="removeLink(link.id)" />
            </li>
          </ul>
          <form v-if="canConnect" class="ui5-workflow-builder__connection-form" @submit.prevent="connect">
            <label>Connect to
              <select v-model="targetId">
                <option value="">Choose a step</option>
                <option v-for="target in targets" :key="target.id" :value="target.id">{{ target.label }}</option>
              </select>
            </label>
            <label v-if="isDecision">Condition <input v-model="condition"></label>
            <Ui5Button text="Connect" :enabled="Boolean(targetId) && (!isDecision || Boolean(condition.trim()))" @press="connect" />
          </form>
          <Ui5Button v-if="!readonly" text="Remove step" icon="sap-icon://delete" type="Transparent" @press="removeSelected" />
        </template>
        <div v-if="showIssues && issues.length" class="ui5-workflow-builder__issues" role="status">
          <h3>Workflow needs attention</h3>
          <ul>
            <li v-for="issue in issues" :key="issue">
              {{ issue }}
            </li>
          </ul>
        </div>
      </aside>
    </div>
  </section>
</template>

<style scoped>
.ui5-workflow-builder {
  overflow: hidden;
  border: 1px solid var(--sapGroup_ContentBorderColor, #d9d9d9);
  border-radius: 0.75rem;
  color: var(--sapTextColor, #131e29);
  background: var(--sapGroup_ContentBackground, #fff);
}
.ui5-workflow-builder__header,
.ui5-workflow-builder__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}
.ui5-workflow-builder__header {
  justify-content: space-between;
  padding: 0.75rem 1rem;
  border-block-end: 1px solid var(--sapGroup_ContentBorderColor, #d9d9d9);
}
.ui5-workflow-builder h2 {
  margin: 0;
  font-size: 1.125rem;
}
.ui5-workflow-builder__layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(14rem, 28%);
  min-height: var(--workflow-height);
}
.ui5-workflow-builder__canvas {
  position: relative;
  max-height: var(--workflow-height);
  overflow: auto;
  background-color: var(--sapBackgroundColor, #f5f6f7);
  background-image: radial-gradient(var(--sapContent_ForegroundBorderColor, #89919a) 0.65px, transparent 0.65px);
  background-size: 16px 16px;
  direction: ltr;
}
.ui5-workflow-builder__plot {
  position: relative;
}
.ui5-workflow-builder__edges {
  position: absolute;
  pointer-events: none;
  color: var(--sapContent_ForegroundBorderColor, #758ca4);
}
.ui5-workflow-builder__edges text {
  fill: var(--sapTextColor, #131e29);
  font-size: 0.75rem;
  paint-order: stroke;
  stroke: var(--sapBackgroundColor, #f5f6f7);
  stroke-width: 4px;
  stroke-linejoin: round;
}
.ui5-workflow-builder__node {
  position: absolute;
  display: grid;
  align-content: center;
  gap: 0.2rem;
  box-sizing: border-box;
  padding: 0.375rem 0.65rem;
  border: 1px solid var(--sapContent_ForegroundBorderColor, #758ca4);
  border-inline-start: 0.25rem solid var(--sapInformativeElementColor, #0070f2);
  border-radius: 0.5rem;
  background: var(--sapGroup_ContentBackground, #fff);
  color: var(--sapTextColor, #131e29);
  font: inherit;
  text-align: start;
  cursor: pointer;
  touch-action: none;
}
.ui5-workflow-builder__node strong {
  display: -webkit-box;
  overflow: hidden;
  font-size: 0.875rem;
  line-height: 1rem;
  overflow-wrap: anywhere;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-clamp: 2;
}
.ui5-workflow-builder__node:is([data-kind='start'], [data-kind='end']) {
  border-inline-start-color: var(--sapPositiveElementColor, #30914c);
}
.ui5-workflow-builder__node[data-kind='decision'] {
  border-inline-start-color: var(--sapCriticalElementColor, #e76500);
}
.ui5-workflow-builder__node[aria-pressed='true'] {
  outline: 2px solid var(--sapContent_FocusColor, #0057d2);
}
.ui5-workflow-builder__node small {
  color: var(--sapContent_LabelColor, #556b82);
}
.ui5-workflow-builder__inspector {
  max-height: var(--workflow-height);
  overflow: auto;
  padding: 0.75rem 1rem;
  border-inline-start: 1px solid var(--sapGroup_ContentBorderColor, #d9d9d9);
}
.ui5-workflow-builder__inspector h3 {
  margin: 0 0 0.5rem;
  font-size: 0.9375rem;
}
.ui5-workflow-builder__inspector label {
  display: grid;
  gap: 0.25rem;
  margin-block-end: 0.65rem;
}
.ui5-workflow-builder :is(input, select, textarea) {
  box-sizing: border-box;
  min-height: 2rem;
  max-width: 100%;
  padding: 0.25rem 0.5rem;
  border: 1px solid var(--sapField_BorderColor, #89919a);
  border-radius: var(--sapField_BorderCornerRadius, 0.375rem);
  background: var(--sapField_Background, #fff);
  color: var(--sapField_TextColor, #131e29);
  font: inherit;
}
.ui5-workflow-builder__connections {
  margin: 0 0 0.75rem;
  padding: 0;
  list-style: none;
}
.ui5-workflow-builder__connections li {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.ui5-workflow-builder__connections small {
  display: block;
}
.ui5-workflow-builder__empty {
  margin: 1rem;
  padding: 0.5rem;
  background: var(--sapGroup_ContentBackground, #fff);
}
.ui5-workflow-builder__issues {
  margin-block-start: 0.75rem;
  color: var(--sapNegativeTextColor, #aa0808);
}
.ui5-workflow-builder__issues ul {
  padding-inline-start: 1rem;
}
@media (max-width: 650px) {
  .ui5-workflow-builder__layout {
    grid-template-columns: 1fr;
  }
  .ui5-workflow-builder__canvas {
    min-height: min(18rem, var(--workflow-height));
  }
  .ui5-workflow-builder__inspector {
    border-inline-start: 0;
    border-block-start: 1px solid var(--sapGroup_ContentBorderColor, #d9d9d9);
  }
}
</style>
