<script setup lang="ts">
import type { Ui5DockGroup, Ui5DockPanel, Ui5DockRegion } from '../ui5DockingWorkspace'
import { computed } from 'vue'
import Ui5Button from '../Ui5Button.vue'
import { ui5DockRegions } from '../ui5DockingWorkspace'

const props = defineProps<{
  region: Ui5DockRegion
  label: string
  group: Ui5DockGroup
  panels: readonly Ui5DockPanel[]
  labels: Record<Ui5DockRegion, string>
  dragging: boolean
  tabId: (panel: string) => string
  panelId: (panel: string, region: Ui5DockRegion) => string
}>()
const emit = defineEmits<{
  select: [panel: string]
  move: [event: Event]
  close: []
  tabKey: [event: KeyboardEvent, panel: string]
  dragStart: [event: DragEvent, panel: string]
  dragOver: [event: DragEvent]
  dragEnd: []
  dropPanel: [event: DragEvent, before?: string]
}>()
const byId = computed(() => new Map(props.panels.map(panel => [panel.id, panel])))
const activePanel = computed(() => props.group.active ? byId.value.get(props.group.active) : undefined)
</script>

<template>
  <section
    :aria-label="label"
    class="ui5-docking-workspace__pane" :class="{ 'ui5-docking-workspace__pane--dragging': dragging }"
    @dragover="emit('dragOver', $event)" @drop="emit('dropPanel', $event)"
  >
    <div class="ui5-docking-workspace__pane-header">
      <strong>{{ label }}</strong>
      <div v-if="activePanel" class="ui5-docking-workspace__tools">
        <select :value="region" :aria-label="`Move panel from ${label.toLowerCase()}`" @change="emit('move', $event)">
          <option v-for="target in ui5DockRegions" :key="target" :value="target">
            {{ target === region ? 'Move panel' : labels[target] }}
          </option>
        </select>
        <Ui5Button
          v-if="activePanel.closable !== false"
          :aria-label="`Close ${activePanel.title}`"
          icon="sap-icon://decline" type="Transparent" @press="emit('close')"
        />
      </div>
    </div>
    <div v-if="group.tabs.length" class="ui5-docking-workspace__tabs" role="tablist" :aria-label="label">
      <button
        v-for="panel in group.tabs" :id="tabId(panel)" :key="panel"
        type="button" role="tab" draggable="true" aria-keyshortcuts="Alt+ArrowLeft Alt+ArrowRight"
        :aria-controls="panelId(panel, region)" :aria-selected="group.active === panel"
        :tabindex="group.active === panel ? 0 : -1"
        @click="emit('select', panel)" @keydown="emit('tabKey', $event, panel)"
        @dragstart="emit('dragStart', $event, panel)" @dragend="emit('dragEnd')" @drop.stop="emit('dropPanel', $event, panel)"
      >
        {{ byId.get(panel)?.title }}
      </button>
    </div>
    <!-- Keep destinations available while a live panel moves between panes. -->
    <div
      v-for="panel in panels" v-show="group.active === panel.id"
      :id="panelId(panel.id, region)" :key="panel.id" class="ui5-docking-workspace__content"
      :role="group.tabs.includes(panel.id) ? 'tabpanel' : undefined"
      :aria-labelledby="group.tabs.includes(panel.id) ? tabId(panel.id) : undefined" :tabindex="group.active === panel.id ? 0 : -1"
    />
    <p v-if="!group.tabs.length" class="ui5-docking-workspace__empty">
      Drop a panel here or use Move panel.
    </p>
  </section>
</template>

<style scoped>
.ui5-docking-workspace__pane-header,
.ui5-docking-workspace__tools {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}
.ui5-docking-workspace__pane-header {
  box-sizing: border-box;
  min-height: 3.75rem;
  justify-content: space-between;
  flex-wrap: wrap;
  padding: 0.5rem 0.75rem;
  border-block-end: 1px solid var(--sapGroup_ContentBorderColor, #d9d9d9);
}
.ui5-docking-workspace__pane {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  background: var(--sapGroup_ContentBackground, #fff);
}
.ui5-docking-workspace__pane--dragging {
  box-shadow: inset 0 0 0 1px var(--sapContent_FocusColor, #0057d2);
}
.ui5-docking-workspace__pane-header {
  background: var(--sapList_HeaderBackground, #f5f6f7);
}
.ui5-docking-workspace__tabs {
  display: flex;
  flex-shrink: 0;
  overflow-x: auto;
  border-block-end: 1px solid var(--sapGroup_ContentBorderColor, #d9d9d9);
}
.ui5-docking-workspace__tabs button {
  min-height: 2.25rem;
  padding-inline: 0.75rem;
  border: 0;
  border-block-end: 3px solid transparent;
  background: transparent;
  color: var(--sapTextColor, #131e29);
  font: inherit;
  white-space: nowrap;
  cursor: pointer;
}
.ui5-docking-workspace__tabs button[aria-selected='true'] {
  border-block-end-color: var(--sapSelectedColor, #0057d2);
  color: var(--sapSelectedColor, #0057d2);
}
.ui5-docking-workspace__tabs button:focus-visible {
  outline-offset: -2px;
}
.ui5-docking-workspace__content {
  flex: 1;
  min-height: 0;
  overflow: auto;
  padding: 0.75rem;
}
.ui5-docking-workspace__empty {
  padding: 0.5rem 0.75rem;
  color: var(--sapContent_LabelColor, #556b82);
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
