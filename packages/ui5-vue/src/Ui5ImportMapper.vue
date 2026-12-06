<script setup lang="ts">
import type { Ui5FileUploaderChangeEvent } from './ui5FileUploader'
import type { Ui5ImportMapperProps, Ui5ImportMapping, Ui5ImportResult, Ui5ImportTable } from './ui5ImportMapper'
import type { Ui5WizardEvent } from './ui5Wizard'
import { computed, onUnmounted, ref, shallowRef, useId, useTemplateRef, watch } from 'vue'
import Ui5Button from './Ui5Button.vue'
import Ui5FileUploader from './Ui5FileUploader.vue'
import { parseUi5ImportTable, previewUi5Import, suggestUi5ImportMapping } from './ui5ImportMapper'
import Ui5MessageStrip from './Ui5MessageStrip.vue'
import Ui5Wizard from './Ui5Wizard.vue'

const props = withDefaults(defineProps<Ui5ImportMapperProps>(), {
  title: 'Import records',
  maxBytes: 5 * 1024 * 1024,
  maxRows: 10_000,
  existingRows: () => [],
})
const emit = defineEmits<{ import: [result: Ui5ImportResult] }>()
const wizard = useTemplateRef<InstanceType<typeof Ui5Wizard>>('wizard')
const id = useId()
const fileName = ref('')
const table = shallowRef<Ui5ImportTable>()
const mapping = shallowRef<Ui5ImportMapping>({})
const error = ref('')
const reading = ref(false)
const dragOver = ref(false)
const stage = ref(0)
const skipped = shallowRef(new Set<number>())
const onlyErrors = ref(false)
const page = ref(0)
const pageSize = 25
let generation = 0

const steps = [
  { id: `${id}-upload`, title: 'Select file' },
  { id: `${id}-map`, title: 'Map fields' },
  { id: `${id}-preview`, title: 'Review import' },
]
const missingFields = computed(() => props.fields.filter(field => field.required && columnFor(field.key) === undefined))
const mappedFields = computed(() => props.fields.filter(field => columnFor(field.key) !== undefined))
const canPreview = computed(() => Boolean(table.value) && !missingFields.value.length && mappedFields.value.length > 0)
const preview = computed(() => table.value && canPreview.value
  ? previewUi5Import(table.value, props.fields, mapping.value, props.matchField, props.existingRows)
  : [],
)
const eligible = computed(() => preview.value.filter(row => !row.errors.length))
const selected = computed(() => eligible.value.filter(row => !skipped.value.has(row.line)))
const badRows = computed(() => preview.value.length - eligible.value.length)
const newRows = computed(() => selected.value.filter(row => row.operation === 'create').length)
const visible = computed(() => onlyErrors.value ? preview.value.filter(row => row.errors.length) : preview.value)
const pages = computed(() => Math.max(1, Math.ceil(visible.value.length / pageSize)))
const currentPage = computed(() => Math.min(page.value, pages.value - 1))
const pageRows = computed(() => visible.value.slice(currentPage.value * pageSize, (currentPage.value + 1) * pageSize))

watch(onlyErrors, () => {
  page.value = 0
})

function columnFor(key: string) {
  return Object.hasOwn(mapping.value, key) ? mapping.value[key] : undefined
}

function goTo(index: number) {
  const destination = steps[index]
  if (!destination || (index === 1 && !table.value) || (index === 2 && !canPreview.value))
    return
  stage.value = index
  wizard.value?.setCurrentStep(destination.id)
}

function onNavigation(event: Ui5WizardEvent) {
  const next = steps.findIndex(step => step.id === event.target.getCurrentStep())
  if (next < 0)
    return
  if ((next === 1 && !table.value) || (next === 2 && !canPreview.value)) {
    goTo(table.value ? 1 : 0)
    return
  }
  stage.value = next
}

function resetFile(name: string) {
  fileName.value = name
  table.value = undefined
  mapping.value = {}
  skipped.value = new Set()
  error.value = ''
  page.value = 0
  onlyErrors.value = false
  wizard.value?.discardProgress(steps[0]!.id)
  goTo(0)
}

function parse(text: string) {
  if (new TextEncoder().encode(text).length > props.maxBytes)
    throw new Error('The file exceeds the configured size limit.')
  const parsed = parseUi5ImportTable(text, props.delimiter, props.maxRows)
  mapping.value = suggestUi5ImportMapping(parsed.headers, props.fields)
  table.value = parsed
}

function loadText(text: string, name = 'Import.csv') {
  generation++
  reading.value = false
  resetFile(name)
  try {
    parse(text)
  }
  catch (failure) {
    error.value = failure instanceof Error ? failure.message : 'The file could not be read.'
  }
}

async function acceptFile(file?: File) {
  if (!file)
    return
  const task = ++generation
  resetFile(file.name)
  reading.value = true
  try {
    if (!/\.(?:csv|tsv|txt)$/i.test(file.name))
      throw new Error('Choose a CSV or tab-separated text file.')
    if (file.size > props.maxBytes)
      throw new Error('The file exceeds the configured size limit.')
    const content = await file.text()
    if (task === generation)
      parse(content)
  }
  catch (failure) {
    if (task === generation)
      error.value = failure instanceof Error ? failure.message : 'The file could not be read.'
  }
  finally {
    if (task === generation)
      reading.value = false
  }
}

function rejectFile() {
  generation++
  reading.value = false
  resetFile('')
  error.value = 'Choose a CSV or tab-separated text file.'
}

onUnmounted(() => {
  generation++
})

function onFileChange(event: Ui5FileUploaderChangeEvent) {
  void acceptFile(event.files[0])
}

function drop(event: DragEvent) {
  dragOver.value = false
  void acceptFile(event.dataTransfer?.files[0])
}

function mapField(key: string, source: string) {
  const entries = Object.entries(mapping.value).filter(([entry]) => entry !== key)
  if (source !== '')
    entries.push([key, Number(source)])
  mapping.value = Object.fromEntries(entries)
  skipped.value = new Set()
  page.value = 0
  if (!canPreview.value)
    wizard.value?.discardProgress(steps[1]!.id)
}

function toggleRow(line: number) {
  const next = new Set(skipped.value)
  if (!next.delete(line))
    next.add(line)
  skipped.value = next
}

function confirmImport() {
  if (stage.value === 2 && canPreview.value && selected.value.length)
    emit('import', { fileName: fileName.value, mapping: mapping.value, rows: selected.value })
}
defineExpose({ loadText })
</script>

<template>
  <section class="ui5-import-mapper" :aria-labelledby="`${id}-title`">
    <h2 :id="`${id}-title`">
      {{ title }}
    </h2>
    <Ui5Wizard ref="wizard" :steps="steps" render-mode="Page" height="auto" :show-next-button="false" @navigation-change="onNavigation">
      <template #stepContent="{ index }">
        <template v-if="index === 0">
          <div
            class="ui5-import-mapper__drop" :class="{ 'ui5-import-mapper__drop--active': dragOver }"
            @dragover.prevent="dragOver = true" @dragleave="dragOver = false" @drop.prevent="drop"
          >
            <p>Drop a CSV file with a header row here, or choose a file.</p>
            <Ui5FileUploader button-only button-text="Choose file" :file-type="['csv', 'tsv', 'txt']" :same-filename-allowed="true" @change="onFileChange" @type-missmatch="rejectFile" />
          </div>
          <Ui5MessageStrip v-if="error" type="Error" :text="error" show-icon />
          <p v-else-if="reading" role="status">
            Reading file…
          </p>
          <p v-else-if="table" role="status">
            {{ fileName }} · {{ table.records.length }} data rows
          </p>
        </template>
        <div v-else-if="index === 1 && table" class="ui5-import-mapper__mapping">
          <label v-for="field in fields" :key="field.key">
            <span>{{ field.label }}{{ field.required ? ' *' : '' }}</span>
            <select :value="columnFor(field.key) ?? ''" :aria-required="field.required || undefined" @change="mapField(field.key, ($event.target as HTMLSelectElement).value)">
              <option value="">Skip column</option>
              <option v-for="(header, column) in table.headers" :key="column" :value="column">
                {{ header ? `${header} (column ${column + 1})` : `Column ${column + 1}` }}
              </option>
            </select>
          </label>
          <Ui5MessageStrip v-if="missingFields.length" type="Warning" text="Map every required field before reviewing the import." show-icon />
        </div>
        <template v-else-if="index === 2">
          <div class="ui5-import-mapper__summary">
            <span role="status">{{ newRows }} to create · {{ selected.length - newRows }} to update · {{ badRows }} invalid</span>
            <label><input v-model="onlyErrors" type="checkbox"> Errors only</label>
          </div>
          <div class="ui5-import-mapper__preview">
            <table>
              <caption class="sapUiInvisibleText">
                Import preview
              </caption>
              <thead>
                <tr>
                  <th scope="col">
                    Import
                  </th><th scope="col">
                    Line
                  </th>
                  <th v-for="field in mappedFields" :key="field.key" scope="col">
                    {{ field.label }}
                  </th>
                  <th scope="col">
                    Result
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="row in pageRows" :key="row.line">
                  <td><input type="checkbox" :aria-label="`Include line ${row.line}`" :checked="!row.errors.length && !skipped.has(row.line)" :disabled="row.errors.length > 0" @change="toggleRow(row.line)"></td>
                  <th scope="row">
                    {{ row.line }}
                  </th>
                  <td v-for="field in mappedFields" :key="field.key">
                    <template v-if="row.previous && Object.hasOwn(row.previous, field.key) && row.previous[field.key] !== row.values[field.key]">
                      <del>{{ row.previous[field.key] ?? '—' }}</del>
                      <ins>{{ row.values[field.key] ?? '—' }}</ins>
                    </template>
                    <template v-else>
                      {{ row.values[field.key] ?? '—' }}
                    </template>
                  </td>
                  <td>
                    <ul v-if="row.errors.length" class="ui5-import-mapper__errors">
                      <li v-for="message in row.errors" :key="message">
                        {{ message }}
                      </li>
                    </ul>
                    <template v-else>
                      {{ row.operation === 'update' ? 'Update' : 'Create' }}
                    </template>
                  </td>
                </tr>
                <tr v-if="!pageRows.length">
                  <td :colspan="3 + mappedFields.length">
                    No rows match this view.
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <div v-if="pages > 1" class="ui5-import-mapper__summary">
            <Ui5Button text="Previous page" :enabled="currentPage > 0" @press="page = currentPage - 1" />
            <span>Page {{ currentPage + 1 }} of {{ pages }}</span>
            <Ui5Button text="Next page" :enabled="currentPage + 1 < pages" @press="page = currentPage + 1" />
          </div>
        </template>
      </template>
    </Ui5Wizard>
    <footer class="ui5-import-mapper__actions">
      <Ui5Button v-if="stage > 0" text="Back" @press="goTo(stage - 1)" />
      <Ui5Button v-if="stage === 0" text="Map fields" type="Emphasized" :enabled="Boolean(table) && !reading" @press="goTo(1)" />
      <Ui5Button v-else-if="stage === 1" text="Review import" type="Emphasized" :enabled="canPreview" @press="goTo(2)" />
      <Ui5Button v-else :text="`Import ${selected.length} ${selected.length === 1 ? 'row' : 'rows'}`" type="Emphasized" :enabled="selected.length > 0" @press="confirmImport" />
    </footer>
  </section>
</template>

<style scoped>
.ui5-import-mapper {
  overflow: hidden;
  border: 1px solid var(--sapGroup_ContentBorderColor, #d9d9d9);
  border-radius: 0.75rem;
  background: var(--sapGroup_ContentBackground, #fff);
  color: var(--sapTextColor, #131e29);
}
.ui5-import-mapper h2 {
  margin: 0;
  padding: 0.75rem 1rem;
  font-size: 1.125rem;
}
.ui5-import-mapper__drop {
  padding: 1rem;
  border: 1px dashed var(--sapContent_ForegroundBorderColor, #758ca4);
  border-radius: 0.5rem;
}
.ui5-import-mapper__drop p {
  margin-block-start: 0;
}
.ui5-import-mapper__drop--active {
  background: var(--sapList_SelectionBackgroundColor, #eaeff8);
}
.ui5-import-mapper__mapping {
  display: grid;
  gap: 0.5rem;
}
.ui5-import-mapper__mapping label {
  display: grid;
  grid-template-columns: minmax(6rem, 12rem) minmax(0, 20rem);
  align-items: center;
  gap: 0.75rem;
}
.ui5-import-mapper__mapping select {
  min-height: 2rem;
  min-width: 0;
  padding-inline: 0.5rem;
  border: 1px solid var(--sapField_BorderColor, #89919a);
  border-radius: var(--sapField_BorderCornerRadius, 0.375rem);
  background: var(--sapField_Background, #fff);
  color: var(--sapField_TextColor, #131e29);
  font: inherit;
}
.ui5-import-mapper__preview {
  overflow: auto;
}
.ui5-import-mapper table {
  width: 100%;
  border-collapse: collapse;
}
.ui5-import-mapper td,
.ui5-import-mapper th {
  padding: 0.5rem;
  border-block-end: 1px solid var(--sapList_BorderColor, #e5e5e5);
  text-align: start;
  overflow-wrap: anywhere;
}
.ui5-import-mapper thead {
  background: var(--sapList_HeaderBackground, #f5f6f7);
}
.ui5-import-mapper ins,
.ui5-import-mapper del {
  display: block;
}
.ui5-import-mapper ins {
  color: var(--sapPositiveTextColor, #256f3a);
}
.ui5-import-mapper del,
.ui5-import-mapper__errors {
  color: var(--sapNegativeTextColor, #aa0808);
}
.ui5-import-mapper__errors {
  margin: 0;
  padding-inline-start: 1rem;
}
.ui5-import-mapper__actions,
.ui5-import-mapper__summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 0.5rem;
}
.ui5-import-mapper__summary {
  padding-block: 0.5rem;
}
.ui5-import-mapper__actions {
  justify-content: flex-end;
  padding: 0.75rem 1rem;
  border-block-start: 1px solid var(--sapList_BorderColor, #e5e5e5);
}
</style>
