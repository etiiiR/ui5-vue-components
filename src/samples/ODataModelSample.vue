<script setup lang="ts">
import type { Ui5TableColumnDefinition } from '@ui5-vue/components/ui5Table'
import type { ODataModel } from '@ui5-vue/odata'
import type { Kategorie, ServiceMessage } from './kategorienService'
import { toGridTableColumn } from '@ui5-vue/components/odataTableColumns'
import Ui5Button from '@ui5-vue/components/Ui5Button.vue'
import Ui5Dialog from '@ui5-vue/components/Ui5Dialog.vue'
import Ui5GridTable from '@ui5-vue/components/Ui5GridTable.vue'
import Ui5Input from '@ui5-vue/components/Ui5Input.vue'
import Ui5Label from '@ui5-vue/components/Ui5Label.vue'
import Ui5MessageStrip from '@ui5-vue/components/Ui5MessageStrip.vue'
import Ui5Select from '@ui5-vue/components/Ui5Select.vue'
import Ui5Text from '@ui5-vue/components/Ui5Text.vue'
import Ui5Toolbar from '@ui5-vue/components/Ui5Toolbar.vue'
import Ui5ToolbarSpacer from '@ui5-vue/components/Ui5ToolbarSpacer.vue'
import { createODataV2Model, createODataV4Model, useODataControlMetadata, useODataList } from '@ui5-vue/odata'
import { computed, reactive, ref } from 'vue'
import { createKategorienService, describeServiceError, KATEGORIEN_ENTITY_SET, toDisplayDateTime, toIsoDate } from './kategorienService'

const props = defineProps<{
  protocol: '2.0' | '4.0'
}>()

type DialogMode = 'create' | 'edit' | 'delete'

const columnProperties = ['KategorieId', 'Bezeichnung', 'ParentId', 'Tiefe', 'HatKinder', 'Sortierung', 'GueltigAb', 'LastChangedAt']
const columnWidths: Record<string, string> = {
  KategorieId: '9rem',
  Bezeichnung: '16rem',
  ParentId: '9rem',
  Tiefe: '6rem',
  HatKinder: '10rem',
  Sortierung: '8rem',
  GueltigAb: '9rem',
  LastChangedAt: '11rem',
}
const cellText: Record<string, (value: unknown) => string> = {
  KategorieId: shortId,
  ParentId: shortId,
  HatKinder: value => (value ? 'Yes' : 'No'),
  GueltigAb: toIsoDate,
  LastChangedAt: toDisplayDateTime,
}

const services = {
  '2.0': {
    label: 'OData V2',
    service: 'PlanningService V2',
    path: '/__sap_odata/v2/planning-v2/',
  },
  '4.0': {
    label: 'OData V4',
    service: 'PlanningService V4',
    path: '/__sap_odata/v4/planning/',
  },
} satisfies Record<'2.0' | '4.0', { label: string, service: string, path: string }>

const v2Example = `const model = createODataV2Model({
  serviceUrl: '/__sap_odata/v2/planning-v2/',
  defaultCountMode: 'Inline',
})

// Columns, labels and sort/filter restrictions come from $metadata (sap:* attributes).
const { fields } = useODataControlMetadata({ version: 2, model, path: '/Kategorien', properties })
const list = useODataList(model, 'Kategorien', { pageSize: 25 })`

const v4Example = `const model = createODataV4Model({
  serviceUrl: '/__sap_odata/v4/planning/',
})

// Columns come from UI.LineItem; Capabilities.SortRestrictions and
// FilterRestrictions decide which columns offer sorting and filtering.
const { fields } = useODataControlMetadata({ version: 4, model, path: '/Kategorien' })
const list = useODataList(model, 'Kategorien', { pageSize: 25, $count: true })`

function connect(protocol: '2.0' | '4.0') {
  const serviceUrl = services[protocol].path
  if (protocol === '2.0') {
    const v2Model = createODataV2Model({ serviceUrl, defaultCountMode: 'Inline' })
    return { model: v2Model as ODataModel, metadata: { version: 2 as const, model: v2Model, path: `/${KATEGORIEN_ENTITY_SET}`, properties: columnProperties } }
  }
  const v4Model = createODataV4Model({ serviceUrl })
  return { model: v4Model as ODataModel, metadata: { version: 4 as const, model: v4Model, path: `/${KATEGORIEN_ENTITY_SET}` } }
}

const { model, metadata: metadataRequest } = connect(props.protocol)
const service = createKategorienService(model)
const sample = computed(() => services[props.protocol])

const { fields, loading: metadataLoading, error: metadataError } = useODataControlMetadata(metadataRequest)
const list = useODataList<Kategorie>(model, KATEGORIEN_ENTITY_SET, {
  pageSize: 25,
  $select: columnProperties,
  ...(props.protocol === '4.0' ? { $count: true } : {}),
})
// Every category, for the parent value help (Common.ValueList of ParentId).
const parents = useODataList<Kategorie>(model, KATEGORIEN_ENTITY_SET, {
  pageSize: 200,
  $select: ['KategorieId', 'Bezeichnung'],
  $orderby: 'Bezeichnung',
})
const { loading, error, totalCount } = list

const columns = computed<Ui5TableColumnDefinition[]>(() => fields.value
  .filter(field => !field.hidden)
  .map(field => toGridTableColumn(field, {
    width: columnWidths[field.path] ?? '10rem',
    cell: ({ value }) => (cellText[field.path] ?? (candidate => String(candidate ?? '')))(value),
  })))
const notSortable = computed(() => fields.value.filter(field => field.sortable === false).map(field => field.label))
const notFilterable = computed(() => fields.value.filter(field => field.filterable === false).map(field => field.label))

const selectedIndex = ref(-1)
const selected = computed(() => list.contexts.value[selectedIndex.value])
const selectedRow = computed(() => selected.value?.getObject<Kategorie>())

const dialog = ref<DialogMode>()
const dialogMessage = ref<ServiceMessage>()
const busy = ref(false)
const notice = ref<{ type: 'Success' | 'Error', text: string }>()
const form = reactive({ Bezeichnung: '', Sortierung: '0', ParentId: '', GueltigAb: '' })

const parentItems = computed(() => [
  { key: '', text: '(none)' },
  ...parents.rows.value
    .filter(row => row.KategorieId !== selectedRow.value?.KategorieId || dialog.value === 'create')
    .map(row => ({ key: row.KategorieId, text: row.Bezeichnung })),
])
const fieldError = computed(() => (property: string) => dialogMessage.value?.target === property ? dialogMessage.value.message : undefined)

function shortId(value: unknown): string {
  return typeof value === 'string' && value ? `${value.slice(0, 8)}…` : ''
}

function openDialog(mode: DialogMode) {
  dialogMessage.value = undefined
  if (mode === 'create') {
    Object.assign(form, { Bezeichnung: '', Sortierung: '0', ParentId: selectedRow.value?.KategorieId ?? '', GueltigAb: '' })
  }
  else if (selectedRow.value) {
    Object.assign(form, {
      Bezeichnung: selectedRow.value.Bezeichnung,
      Sortierung: String(selectedRow.value.Sortierung ?? 0),
      ParentId: selectedRow.value.ParentId ?? '',
      GueltigAb: toIsoDate(selectedRow.value.GueltigAb),
    })
  }
  dialog.value = mode
}

function closeDialog() {
  if (!busy.value)
    dialog.value = undefined
}

/** The dialog also reports `open = true`; only a close request (Esc, the Cancel button) dismisses it. */
function onDialogOpenChange(open: boolean) {
  if (!open)
    closeDialog()
}

function validate(): ServiceMessage | undefined {
  if (!form.Bezeichnung.trim())
    return { message: 'Enter a description.', target: 'Bezeichnung' }
  if (!/^-?\d+$/.test(form.Sortierung.trim()))
    return { message: 'Enter a whole number.', target: 'Sortierung' }
  if (form.GueltigAb && !toIsoDate(form.GueltigAb))
    return { message: 'Use the format YYYY-MM-DD.', target: 'GueltigAb' }
  return undefined
}

async function refreshAll() {
  selectedIndex.value = -1
  await Promise.all([list.refresh(), parents.refresh()])
}

async function run(action: () => Promise<void>, success: string) {
  busy.value = true
  dialogMessage.value = undefined
  try {
    await action()
    dialog.value = undefined
    notice.value = { type: 'Success', text: success }
    await refreshAll()
  }
  catch (cause) {
    const message = describeServiceError(cause)
    if (dialog.value)
      dialogMessage.value = message
    else
      notice.value = { type: 'Error', text: message.message }
  }
  finally {
    busy.value = false
  }
}

async function save() {
  const invalid = validate()
  if (invalid) {
    dialogMessage.value = invalid
    return
  }
  const input = {
    Bezeichnung: form.Bezeichnung.trim(),
    Sortierung: Number(form.Sortierung),
    ParentId: form.ParentId || null,
    GueltigAb: form.GueltigAb ? toIsoDate(form.GueltigAb) : null,
  }
  const context = selected.value
  if (dialog.value === 'edit' && context)
    await run(() => service.update(context, input), `Updated “${input.Bezeichnung}”.`)
  else
    await run(() => service.create(input), `Created “${input.Bezeichnung}”.`)
}

async function remove() {
  const context = selected.value
  const name = selectedRow.value?.Bezeichnung ?? ''
  if (context)
    await run(() => service.remove(context), `Deleted “${name}”.`)
}
</script>

<template>
  <main class="odata-model-sample">
    <header class="odata-model-sample__header">
      <div>
        <p class="odata-model-sample__eyebrow">
          Vue 3 Composition API · {{ sample.label }} · SAP CAP serving the RAP planning service
        </p>
        <h1>Categories</h1>
      </div>
      <span class="odata-model-sample__badge">{{ KATEGORIEN_ENTITY_SET }}</span>
    </header>

    <p class="odata-model-sample__source">
      Service: <code>{{ sample.service }}</code>
      <span aria-hidden="true"> · </span>
      <span v-if="loading || metadataLoading" role="status">Loading service metadata and records…</span>
      <span v-else-if="error || metadataError" class="odata-model-sample__error" role="alert">{{ (error ?? (metadataError as Error | undefined))?.message }}</span>
      <span v-else>{{ totalCount ?? list.rows.value.length }} records</span>
    </p>

    <Ui5MessageStrip
      v-if="notice"
      :text="notice.text"
      :type="notice.type"
      :show-icon="true"
      :show-close-button="true"
      @close="notice = undefined"
    />

    <Ui5Toolbar width="100%">
      <Ui5Button text="Create" type="Emphasized" icon="sap-icon://add" @press="openDialog('create')" />
      <Ui5Button text="Edit" icon="sap-icon://edit" :enabled="Boolean(selectedRow)" @press="openDialog('edit')" />
      <Ui5Button text="Delete" icon="sap-icon://delete" type="Reject" :enabled="Boolean(selectedRow)" @press="openDialog('delete')" />
      <Ui5ToolbarSpacer />
      <Ui5Button text="Refresh" icon="sap-icon://refresh" @press="refreshAll" />
    </Ui5Toolbar>

    <Ui5GridTable
      v-model:selected-index="selectedIndex"
      aria-label="Categories"
      :binding="list.binding"
      :column-definitions="columns"
      :busy="loading"
      :visible-row-count="10"
      selection-mode="Single"
      width="100%"
    />

    <p class="odata-model-sample__restrictions">
      Sorting and filtering run on the server (<code>$orderby</code>, <code>$filter</code>). The service
      publishes which columns allow them: not sortable —
      <strong>{{ notSortable.join(', ') || 'none' }}</strong>; not filterable —
      <strong>{{ notFilterable.join(', ') || 'none' }}</strong>.
    </p>

    <Ui5Dialog
      :open="dialog === 'create' || dialog === 'edit'"
      :title="dialog === 'create' ? 'Create category' : 'Edit category'"
      content-width="26rem"
      @update:open="onDialogOpenChange"
    >
      <div class="odata-model-sample__form">
        <Ui5MessageStrip v-if="dialogMessage && !dialogMessage.target" :text="dialogMessage.message" type="Error" :show-icon="true" />
        <Ui5Label text="Description" :required="true" label-for="category-description" />
        <Ui5Input
          id="category-description"
          v-model="form.Bezeichnung"
          :value-state="fieldError('Bezeichnung') ? 'Error' : 'None'"
          :value-state-text="fieldError('Bezeichnung')"
        />
        <Ui5Label text="Parent category" label-for="category-parent" />
        <Ui5Select
          id="category-parent"
          v-model="form.ParentId"
          :items="parentItems"
          :value-state="fieldError('ParentId') ? 'Error' : 'None'"
          :value-state-text="fieldError('ParentId')"
        />
        <Ui5Label text="Sort order" label-for="category-sort" />
        <Ui5Input
          id="category-sort"
          v-model="form.Sortierung"
          :value-state="fieldError('Sortierung') ? 'Error' : 'None'"
          :value-state-text="fieldError('Sortierung')"
        />
        <Ui5Label text="Valid from" label-for="category-valid-from" />
        <Ui5Input
          id="category-valid-from"
          v-model="form.GueltigAb"
          placeholder="YYYY-MM-DD"
          :value-state="fieldError('GueltigAb') ? 'Error' : 'None'"
          :value-state-text="fieldError('GueltigAb')"
        />
      </div>
      <template #beginButton>
        <Ui5Button text="Save" type="Emphasized" :enabled="!busy" @press="save" />
      </template>
      <template #endButton>
        <Ui5Button text="Cancel" :enabled="!busy" @press="closeDialog" />
      </template>
    </Ui5Dialog>

    <Ui5Dialog
      :open="dialog === 'delete'"
      title="Delete category"
      type="Message"
      state="Warning"
      content-width="26rem"
      @update:open="onDialogOpenChange"
    >
      <div class="odata-model-sample__form">
        <Ui5MessageStrip v-if="dialogMessage" :text="dialogMessage.message" type="Error" :show-icon="true" />
        <Ui5Text :text="`Delete “${selectedRow?.Bezeichnung ?? ''}”? This cannot be undone.`" />
      </div>
      <template #beginButton>
        <Ui5Button text="Delete" type="Emphasized" :enabled="!busy" @press="remove" />
      </template>
      <template #endButton>
        <Ui5Button text="Cancel" :enabled="!busy" @press="closeDialog" />
      </template>
    </Ui5Dialog>

    <details class="odata-model-sample__code">
      <summary>Vue 3 model and list binding</summary>
      <pre><code>{{ protocol === '2.0' ? v2Example : v4Example }}</code></pre>
    </details>
  </main>
</template>

<style scoped>
.odata-model-sample {
  box-sizing: border-box;
  display: grid;
  gap: 0.75rem;
  width: 100%;
  padding: 1rem;
  color: var(--sapTextColor, #1d2d3e);
  background: var(--sapBackgroundColor, #fff);
}

.odata-model-sample__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
}

.odata-model-sample__eyebrow {
  margin: 0 0 0.25rem;
  color: var(--sapContent_LabelColor, #556b82);
  font-size: 0.75rem;
}

.odata-model-sample h1 {
  margin: 0;
  font-size: 1.25rem;
}

.odata-model-sample__badge {
  padding: 0.25rem 0.625rem;
  border: 1px solid var(--sapButton_BorderColor, #89919a);
  border-radius: 1rem;
  font-size: 0.8125rem;
}

.odata-model-sample__source,
.odata-model-sample__restrictions {
  margin: 0;
  font-size: 0.875rem;
}

.odata-model-sample__restrictions {
  color: var(--sapContent_LabelColor, #556b82);
}

.odata-model-sample__error {
  color: var(--sapNegativeTextColor, #aa0808);
}

.odata-model-sample__form {
  display: grid;
  gap: 0.375rem;
  padding: 0.5rem 1rem;
}

.odata-model-sample__code {
  border-top: 1px solid var(--sapGroup_ContentBorderColor, #d9d9d9);
  padding-top: 0.75rem;
  font-size: 0.875rem;
}

.odata-model-sample__code summary {
  cursor: pointer;
  font-weight: 600;
}

.odata-model-sample__code pre {
  overflow: auto;
  padding: 0.75rem;
  background: var(--sapField_Background, #f5f6f7);
}
</style>
