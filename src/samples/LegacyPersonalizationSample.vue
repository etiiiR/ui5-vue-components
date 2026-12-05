<script setup lang="ts">
import type { Ui5P13nColumnsItem, Ui5P13nCondition, Ui5P13nPanel } from '../../packages/ui5-vue/src/index'
import { shallowRef, useTemplateRef } from 'vue'
import { Ui5Button, Ui5LegacyP13nGroupPanel, Ui5P13nColumnsPanel, Ui5P13nConditionPanel, Ui5P13nDialog, Ui5P13nFilterPanel } from '../../packages/ui5-vue/src/index'

interface Preferences {
  columns: Ui5P13nColumnsItem[]
  conditions: Ui5P13nCondition[]
  filters: Ui5P13nCondition[]
  groups: Ui5P13nCondition[]
}

const fields = [
  { columnKey: 'product', text: 'Product', isDefault: true },
  { columnKey: 'region', text: 'Region', values: ['North', 'South'] },
  { columnKey: 'status', text: 'Status', values: ['Open', 'Closed'] },
]
function defaults(): Preferences {
  return {
    columns: fields.map((field, index) => ({ columnKey: field.columnKey, index, visible: index < 2 })),
    conditions: [],
    filters: [{ key: 'status-filter', keyField: 'status', operation: 'EQ', value1: 'Open' }],
    groups: [{ key: 'region-group', keyField: 'region', operation: 'GroupAscending' }],
  }
}

const applied = shallowRef(defaults())
const draft = shallowRef(defaults())
const saved = shallowRef<string>()
const open = shallowRef(false)
const status = shallowRef('')
const columns = useTemplateRef('columns')
const conditions = useTemplateRef('conditions')
const filters = useTemplateRef('filters')
const groups = useTemplateRef('groups')

type PanelApi = Pick<Ui5P13nPanel, 'getOkPayload' | 'getResetPayload' | 'onBeforeNavigationFrom'>
function panel(type: string, title: string, getPanel: () => PanelApi | null): Ui5P13nPanel {
  return {
    type,
    title,
    getOkPayload: () => getPanel()?.getOkPayload(),
    getResetPayload: () => getPanel()?.getResetPayload(),
    onBeforeNavigationFrom: () => getPanel()?.onBeforeNavigationFrom?.() ?? true,
  }
}

const panels = [
  panel('columns', 'Columns', () => columns.value),
  panel('conditions', 'Conditions', () => conditions.value),
  panel('filter', 'Filters', () => filters.value),
  panel('group', 'Grouping', () => groups.value),
]

function updateDraft<Key extends keyof Preferences>(key: Key, value: Preferences[Key]) {
  draft.value = { ...draft.value, [key]: value }
}
function beginEditing() {
  draft.value = structuredClone(applied.value)
  open.value = true
}
function apply() {
  applied.value = {
    columns: columns.value?.getOkPayload().tableItems ?? [],
    conditions: conditions.value?.getOkPayload() ?? [],
    filters: filters.value?.getOkPayload().filterItems ?? [],
    groups: groups.value?.getOkPayload().groupItems ?? [],
  }
  saved.value = JSON.stringify(applied.value)
  status.value = 'Preferences applied and saved as JSON.'
  open.value = false
}
function restore() {
  if (!saved.value)
    return
  applied.value = JSON.parse(saved.value) as Preferences
  status.value = 'Saved preferences restored.'
}
function restoreDefaults() {
  applied.value = defaults()
  status.value = 'Defaults applied. The saved snapshot is available to restore.'
}
</script>

<template>
  <section>
    <Ui5Button text="Personalize orders" @press="beginEditing" />
    <Ui5Button text="Use defaults" @press="restoreDefaults" />
    <Ui5Button text="Restore saved preferences" :enabled="!!saved" @press="restore" />
    <p role="status">
      {{ status }}
    </p>
    <p>Applied settings</p>
    <pre>{{ JSON.stringify(applied, null, 2) }}</pre>
    <Ui5P13nDialog
      v-model:open="open"
      title="Order preferences"
      :panels="panels"
      show-reset
      show-reset-enabled
      @ok="apply"
      @cancel="status = 'Changes discarded.'"
      @reset="draft = defaults()"
    >
      <template #columns>
        <Ui5P13nColumnsPanel ref="columns" :items="fields" :columns-items="draft.columns" @update:columns-items="updateDraft('columns', $event)" />
      </template>
      <template #conditions>
        <Ui5P13nConditionPanel ref="conditions" :items="fields" :conditions="draft.conditions" @update:conditions="updateDraft('conditions', $event)" />
      </template>
      <template #filter>
        <Ui5P13nFilterPanel ref="filters" :items="fields" :filter-items="draft.filters" @update:filter-items="updateDraft('filters', $event)" />
      </template>
      <template #group>
        <Ui5LegacyP13nGroupPanel ref="groups" :items="fields" :group-items="draft.groups" @update:group-items="updateDraft('groups', $event)" />
      </template>
    </Ui5P13nDialog>
  </section>
</template>
