<script setup lang="ts">
import type { Ui5DockingWorkspaceProps, Ui5DockLayout, Ui5DockPanel, Ui5DockRegion } from './ui5DockingWorkspace'
import type { Ui5SplitterResizeEvent } from './ui5Splitter'
import { computed, nextTick, onMounted, ref, useId, useTemplateRef, watch } from 'vue'
import Ui5DockingPane from './internal/Ui5DockingPane.vue'
import Ui5Button from './Ui5Button.vue'
import { normalizeUi5DockLayout, ui5DockRegions } from './ui5DockingWorkspace'
import Ui5Splitter from './Ui5Splitter.vue'

const props = withDefaults(defineProps<Ui5DockingWorkspaceProps>(), {
  title: 'Workspace',
  height: '30rem',
})
const emit = defineEmits<{
  select: [panel: string, region: Ui5DockRegion]
  move: [panel: string, region: Ui5DockRegion]
  close: [panel: string]
}>()
defineSlots<{ panel?: (props: { panel: Ui5DockPanel }) => unknown }>()
const layout = defineModel<Ui5DockLayout>('layout')
const workspace = useTemplateRef<HTMLElement>('workspace')
const splitter = useTemplateRef<InstanceType<typeof Ui5Splitter>>('splitter')
const id = useId()
const dragging = ref<string>()
const closedPicker = ref('')
const labels: Record<Ui5DockRegion, string> = { start: 'Start pane', main: 'Main pane', end: 'End pane' }
const current = computed(() => normalizeUi5DockLayout(layout.value, props.panels))
const panelsById = computed(() => new Map(props.panels.map(panel => [panel.id, panel])))
const mountedPanels = computed(() => ui5DockRegions.flatMap(region => current.value.groups[region].tabs.map(panel => ({ panel, region }))))
const splitterData = computed(() => ({
  start: { minSize: 140, size: `${current.value.sizes?.start ?? 23}%` },
  main: { minSize: 220, size: 'auto' },
  end: { minSize: 140, size: `${current.value.sizes?.end ?? 26}%` },
}))

const panes = computed(() => ui5DockRegions.map(region => ({
  region,
  label: labels[region],
  group: current.value.groups[region],
  layout: splitterData.value[region],
})))

function panelKey(panel: string) {
  return Array.from(panel, character => character.codePointAt(0)!.toString(16)).join('-')
}
function tabId(panel: string) {
  return `${id}-tab-${panelKey(panel)}`
}
function panelId(panel: string, region: Ui5DockRegion) {
  return `${id}-panel-${region}-${panelKey(panel)}`
}

function commit(next: Ui5DockLayout) {
  layout.value = next
}

function select(panel: string, region: Ui5DockRegion) {
  const next = normalizeUi5DockLayout(layout.value, props.panels)
  if (!next.groups[region].tabs.includes(panel))
    return
  next.groups[region].active = panel
  commit(next)
  emit('select', panel, region)
}

function movePanel(panel: string, region: Ui5DockRegion, before?: string) {
  if (!panelsById.value.has(panel) || !ui5DockRegions.includes(region) || panel === before)
    return
  const next = normalizeUi5DockLayout(layout.value, props.panels)
  for (const group of Object.values(next.groups)) {
    const index = group.tabs.indexOf(panel)
    if (index < 0)
      continue
    group.tabs.splice(index, 1)
    if (group.active === panel)
      group.active = group.tabs[Math.min(index, group.tabs.length - 1)]
  }
  next.closed = next.closed.filter(id => id !== panel)
  const group = next.groups[region]
  const index = before === undefined ? -1 : group.tabs.indexOf(before)
  group.tabs.splice(index >= 0 ? index : group.tabs.length, 0, panel)
  group.active = panel
  commit(next)
  emit('move', panel, region)
}

function closePanel(panel: string) {
  if (panelsById.value.get(panel)?.closable === false)
    return
  const next = normalizeUi5DockLayout(layout.value, props.panels)
  const group = Object.values(next.groups).find(group => group.tabs.includes(panel))
  if (!group)
    return
  const index = group.tabs.indexOf(panel)
  group.tabs.splice(index, 1)
  if (group.active === panel)
    group.active = group.tabs[Math.min(index, group.tabs.length - 1)]
  next.closed.push(panel)
  commit(next)
  emit('close', panel)
  if (group.active)
    focusTab(group.active)
}

function openPanel(panel: string, region?: Ui5DockRegion) {
  const existingRegion = ui5DockRegions.find(region => current.value.groups[region].tabs.includes(panel))
  if (existingRegion && (!region || region === existingRegion))
    select(panel, existingRegion)
  else
    movePanel(panel, region ?? panelsById.value.get(panel)?.region ?? 'main')
}

function moveActive(region: Ui5DockRegion, event: Event) {
  const target = (event.target as HTMLSelectElement).value as Ui5DockRegion
  const active = current.value.groups[region].active
  if (active && target !== region) {
    movePanel(active, target)
    focusTab(active)
  }
}
function closeActive(region: Ui5DockRegion) {
  const active = current.value.groups[region].active
  if (active)
    closePanel(active)
}

function reopen() {
  if (closedPicker.value)
    openPanel(closedPicker.value)
  closedPicker.value = ''
}

function focusTab(panel: string) {
  void nextTick(() => workspace.value?.ownerDocument.getElementById(tabId(panel))?.focus())
}

function tabKeys(event: KeyboardEvent, panel: string, region: Ui5DockRegion) {
  const group = current.value.groups[region]
  const position = group.tabs.indexOf(panel)
  const rtl = getComputedStyle(event.currentTarget as HTMLElement).direction === 'rtl'
  let next: string | undefined
  if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
    const delta = (event.key === 'ArrowRight' ? 1 : -1) * (rtl ? -1 : 1)
    if (event.altKey) {
      event.preventDefault()
      const destination = position + delta
      if (destination >= 0 && destination < group.tabs.length) {
        movePanel(panel, region, group.tabs[destination + (delta > 0 ? 1 : 0)])
        focusTab(panel)
      }
      return
    }
    next = group.tabs[(position + delta + group.tabs.length) % group.tabs.length]
  }
  else if (event.key === 'Home' || event.key === 'End') {
    next = event.key === 'Home' ? group.tabs[0] : group.tabs.at(-1)
  }
  else if (event.key === 'Delete') {
    event.preventDefault()
    closePanel(panel)
    return
  }
  if (next) {
    event.preventDefault()
    select(next, region)
    focusTab(next)
  }
}

function startDrag(event: DragEvent, panel: string) {
  if (!event.dataTransfer)
    return
  dragging.value = panel
  event.dataTransfer.effectAllowed = 'move'
  event.dataTransfer.setData('application/x-ui5-dock-panel', panel)
}

function dragOver(event: DragEvent) {
  if (dragging.value && event.dataTransfer) {
    event.preventDefault()
    event.dataTransfer.dropEffect = 'move'
  }
}

function drop(event: DragEvent, region: Ui5DockRegion, before?: string) {
  const dragged = dragging.value
  dragging.value = undefined
  if (!dragged || event.dataTransfer?.getData('application/x-ui5-dock-panel') !== dragged)
    return
  event.preventDefault()
  movePanel(dragged, region, before)
}

function resize(event: Ui5SplitterResizeEvent) {
  if (!splitter.value?.getContentAreaLayouts().some(area => area.modified))
    return
  const [start, main, end] = event.parameters.newSizes
  if (start === undefined || main === undefined || end === undefined)
    return
  const total = start + main + end
  if (!total)
    return
  const next = normalizeUi5DockLayout(layout.value, props.panels)
  next.sizes = { start: start / total * 100, end: end / total * 100 }
  commit(next)
}

onMounted(() => {
  if (props.storageKey && !layout.value) {
    try {
      const stored = window.localStorage.getItem(props.storageKey)
      if (stored)
        layout.value = normalizeUi5DockLayout(JSON.parse(stored), props.panels)
    }
    catch {
      // A malformed or unavailable saved layout falls back to the panel defaults.
    }
  }
  watch(current, (value) => {
    if (props.storageKey) {
      try {
        window.localStorage.setItem(props.storageKey, JSON.stringify(value))
      }
      catch {
        // The workspace remains usable if storage is unavailable.
      }
    }
  }, { flush: 'post' })
})

defineExpose({ openPanel, movePanel, closePanel, getLayout: () => normalizeUi5DockLayout(layout.value, props.panels) })
</script>

<template>
  <section ref="workspace" class="ui5-docking-workspace" :aria-labelledby="`${id}-title`">
    <header class="ui5-docking-workspace__header">
      <h2 :id="`${id}-title`">
        {{ title }}
      </h2>
      <div v-if="current.closed.length" class="ui5-docking-workspace__tools">
        <select v-model="closedPicker" aria-label="Closed panel">
          <option value="">
            Choose a closed panel
          </option>
          <option v-for="panel in current.closed" :key="panel" :value="panel">
            {{ panelsById.get(panel)?.title }}
          </option>
        </select>
        <Ui5Button text="Reopen" :enabled="Boolean(closedPicker)" @press="reopen" />
      </div>
    </header>
    <div class="ui5-docking-workspace__scroller" role="region" aria-label="Workspace panes" tabindex="0">
      <div class="ui5-docking-workspace__split">
        <Ui5Splitter ref="splitter" :height="height" @resize="resize">
          <Ui5DockingPane
            v-for="pane in panes" :key="pane.region" :region="pane.region" :label="pane.label" :group="pane.group"
            :layout-data="pane.layout" :panels="panels" :dragging="Boolean(dragging)" :labels="labels"
            :tab-id="tabId" :panel-id="panelId"
            @select="panel => select(panel, pane.region)" @move="event => moveActive(pane.region, event)" @close="closeActive(pane.region)"
            @tab-key="(event, panel) => tabKeys(event, panel, pane.region)"
            @drag-start="startDrag" @drag-over="dragOver" @drag-end="dragging = undefined"
            @drop-panel="(event, before) => drop(event, pane.region, before)"
          />
        </Ui5Splitter>
      </div>
    </div>
    <Teleport v-for="{ panel, region } in mountedPanels" :key="panel" :to="`#${panelId(panel, region)}`" defer>
      <slot name="panel" :panel="panelsById.get(panel)!" />
    </Teleport>
  </section>
</template>

<style scoped>
.ui5-docking-workspace {
  overflow: hidden;
  border: 1px solid var(--sapGroup_ContentBorderColor, #d9d9d9);
  border-radius: 0.75rem;
  background: var(--sapGroup_ContentBackground, #fff);
  color: var(--sapTextColor, #131e29);
}
.ui5-docking-workspace__header,
.ui5-docking-workspace__tools {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}
.ui5-docking-workspace__header {
  justify-content: space-between;
  flex-wrap: wrap;
  padding: 0.5rem 0.75rem;
  border-block-end: 1px solid var(--sapGroup_ContentBorderColor, #d9d9d9);
}
.ui5-docking-workspace__header h2 {
  margin: 0;
  font-size: 1.125rem;
}
.ui5-docking-workspace__scroller {
  overflow: auto;
}
.ui5-docking-workspace__split {
  min-width: 40rem;
}
.ui5-docking-workspace__tools select {
  max-width: 100%;
  min-height: 2rem;
  padding-inline: 0.25rem;
  border: 1px solid var(--sapField_BorderColor, #89919a);
  border-radius: var(--sapField_BorderCornerRadius, 0.375rem);
  background: var(--sapField_Background, #fff);
  color: var(--sapField_TextColor, #131e29);
  font: inherit;
}
</style>
