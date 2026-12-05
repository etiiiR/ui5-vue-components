<script setup lang="ts">
import type { Component } from 'vue'
import type { Ui5ActionDefinition, Ui5CardExtension, Ui5CardManifest, Ui5CardModels } from './ui5IntegrationCard'
import { computed, ref, shallowReactive, watch } from 'vue'
import { adaptiveBody } from './internal/ui5AdaptiveCard'
import Ui5AdaptiveCardBody from './internal/Ui5AdaptiveCardBody.vue'
import { expandAdaptiveTemplate } from './internal/ui5AdaptiveCardTemplate'
import Ui5IntegrationCardActionStrip from './internal/Ui5IntegrationCardActionStrip.vue'
import Ui5IntegrationCardChart from './internal/Ui5IntegrationCardChart.vue'
import Ui5Button from './Ui5Button.vue'
import Ui5Calendar from './Ui5Calendar.vue'
import { resolveUi5CardBinding } from './ui5IntegrationCard'
import { selectUi5ManifestAction, ui5CardActionStripItems } from './ui5IntegrationCardManifestActions'

const props = defineProps<{
  type: Ui5CardManifest['sap.card']['type']
  content: Record<string, unknown>
  data?: unknown
  models: Ui5CardModels
  formatters?: Ui5CardExtension['formatters']
  components?: Readonly<Record<string, Component>>
  baseUrl?: string
  actionsEnabled?: boolean
  /** `sap.card/configuration/enableMarkdown`: Adaptive Card text is markdown. */
  markdown?: boolean
}>()
const emit = defineEmits<{ action: [action: Ui5ActionDefinition] }>()

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {}
}
function array(value: unknown): unknown[] {
  return Array.isArray(value) ? value : []
}
function bind(value: unknown, data = props.data): unknown {
  return resolveUi5CardBinding(value, { ...props.models, data }, props.formatters)
}
function display(value: unknown) {
  return typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean' ? String(value) : ''
}
const records = computed(() => array(props.data ?? props.content.items))
const itemTemplate = computed(() => asRecord(props.content.item))
const items = computed(() => records.value.map((data) => {
  const context = { ...props.models, data }
  const { actions, actionsStrip, ...settings } = itemTemplate.value
  const raw = asRecord(data)
  const item = { ...raw, ...asRecord(bind(settings, data)) }
  return {
    title: display(item.title ?? item.name ?? data),
    description: display(item.description ?? item.subTitle),
    status: display(asRecord(item.info).value ?? item.status),
    date: display(item.dateTime ?? item.date),
    action: selectUi5ManifestAction(actions ?? raw.actions, context, props.formatters),
    strip: ui5CardActionStripItems(actionsStrip ?? raw.actionsStrip, context, props.formatters),
  }
}))
const rawColumns = computed(() => array(asRecord(props.content.row).columns ?? props.content.columns).map(asRecord))
const rows = computed(() => records.value.map(data => ({
  cells: rawColumns.value.map(column => display(bind(column.value, data))),
  action: selectUi5ManifestAction(asRecord(props.content.row).actions, { ...props.models, data }, props.formatters),
})))
const groups = computed(() => array(props.content.groups).map((group) => {
  const config = asRecord(group)
  return { title: display(bind(config.title)), items: array(config.items).map((item) => {
    const entry = asRecord(item)
    return { label: display(bind(entry.label)), value: display(bind(entry.value)) }
  }) }
}))
const calendarRanges = computed(() => items.value.flatMap((item) => {
  const startDate = new Date(item.date)
  return Number.isFinite(startDate.getTime()) ? [{ startDate, type: 'Type01' as const, tooltip: item.title }] : []
}))
const frameUrl = computed(() => {
  const value = bind(props.content.src ?? props.content.url)
  if (typeof value !== 'string' || !value || typeof document === 'undefined')
    return undefined
  try {
    const url = new URL(value, new URL(props.baseUrl ?? document.baseURI, document.baseURI))
    return ['https:', 'http:'].includes(url.protocol) ? url.href : undefined
  }
  catch {
    return undefined
  }
})
const componentConfig = computed(() => asRecord(props.content.component))
const componentName = computed(() => display(componentConfig.value.name ?? props.content.name))
const registeredComponent = computed(() => props.components && Object.hasOwn(props.components, componentName.value) ? props.components[componentName.value] : undefined)
// Like AdaptiveContent, the card is a template when the content has `$data` or there is data to bind
// (a data section of the content or the card); templating runs before the card's own bindings.
const adaptiveCard = computed(() => {
  const source = props.content.card ?? props.content
  const data = Object.hasOwn(props.content, '$data') ? props.content.$data : props.data
  return bind(data === undefined ? source : expandAdaptiveTemplate(source, data))
})
const adaptiveElements = computed(() => adaptiveBody(adaptiveCard.value))
const adaptiveSettings = computed(() => asRecord(adaptiveCard.value))
const adaptiveVisibility = shallowReactive(new Map<string, boolean>())
const adaptiveVersion = ref(0)
watch(() => props.content, () => {
  adaptiveVisibility.clear()
  adaptiveVersion.value++
})
</script>

<template>
  <ul v-if="type === 'List' || type === 'Timeline'" class="ui5-integration-card-list">
    <li v-for="(item, index) in items" :key="index">
      <time v-if="type === 'Timeline' && item.date">{{ item.date }}</time>
      <Ui5Button v-if="item.action" type="Transparent" :enabled="actionsEnabled !== false" :text="item.title" :aria-has-popup="item.action.type === 'ShowCard' ? 'Dialog' : 'None'" @press="emit('action', item.action)" />
      <strong v-else>{{ item.title }}</strong>
      <span v-if="item.status">{{ item.status }}</span>
      <p v-if="item.description">
        {{ item.description }}
      </p>
      <Ui5IntegrationCardActionStrip v-if="item.strip.length" :items="item.strip" :enabled="actionsEnabled" @action="emit('action', $event)" />
    </li>
  </ul>
  <table v-else-if="type === 'Table'" class="ui5-integration-card-table">
    <thead>
      <tr>
        <th v-for="(column, index) in rawColumns" :key="index" scope="col">
          {{ display(bind(column.title)) }}
        </th>
      </tr>
    </thead>
    <tbody>
      <tr v-for="(row, index) in rows" :key="index">
        <td v-for="(cell, columnIndex) in row.cells" :key="columnIndex">
          <Ui5Button
            v-if="columnIndex === 0 && row.action" type="Transparent" :enabled="actionsEnabled !== false" :text="cell"
            :aria-has-popup="row.action.type === 'ShowCard' ? 'Dialog' : 'None'" @press="emit('action', row.action)"
          />
          <template v-else>
            {{ cell }}
          </template>
        </td>
      </tr>
    </tbody>
  </table>
  <div v-else-if="type === 'Object'" class="ui5-integration-card-object">
    <section v-for="(group, index) in groups" :key="index">
      <h3 v-if="group.title">
        {{ group.title }}
      </h3>
      <dl>
        <template v-for="(item, itemIndex) in group.items" :key="itemIndex">
          <dt>{{ item.label }}</dt>
          <dd>{{ item.value }}</dd>
        </template>
      </dl>
    </section>
  </div>
  <Ui5Calendar v-else-if="type === 'Calendar'" :special-dates="calendarRanges" />
  <Ui5IntegrationCardChart
    v-else-if="type === 'Analytical'"
    :content="content"
    :data="records"
    :models="models"
    :formatters="formatters"
    :actions-enabled="actionsEnabled"
    @action="emit('action', $event)"
  />
  <iframe v-else-if="type === 'WebPage' && frameUrl" :src="frameUrl" :title="display(content.title) || 'Card content'" sandbox="" referrerpolicy="no-referrer" loading="lazy" />
  <component :is="registeredComponent" v-else-if="type === 'Component' && registeredComponent" :data="data" :settings="bind(componentConfig.settings)" />
  <form
    v-else-if="type === 'AdaptiveCard'"
    :key="adaptiveVersion"
    class="ui5-integration-card-object ui5-integration-card-adaptive"
    :lang="typeof adaptiveSettings.lang === 'string' ? adaptiveSettings.lang : undefined"
    data-adaptive-scope
    @submit.prevent
  >
    <Ui5AdaptiveCardBody
      :elements="adaptiveElements"
      :visibility="adaptiveVisibility"
      :base-url="baseUrl"
      :markdown="markdown"
      @visibility="(key, visible) => adaptiveVisibility.set(key, visible)"
      @action="emit('action', $event)"
    />
  </form>
  <p v-else role="status">
    Card content is unavailable.
  </p>
</template>

<style scoped>
.ui5-integration-card-list,
.ui5-integration-card-object {
  margin: 0;
  padding: 0.5rem 1rem;
}
/* A container with `bleed` directly in the card reaches through the content padding. */
.ui5-integration-card-adaptive {
  --adaptive-bleed: 1rem;
  flex: 1 1 auto;
  min-inline-size: 0;
}
.ui5-integration-card-list {
  list-style: none;
}
.ui5-integration-card-list li {
  padding-block: 0.5rem;
}
.ui5-integration-card-list li > * {
  margin-inline-end: 0.5rem;
}
.ui5-integration-card-table {
  width: 100%;
  border-collapse: collapse;
}
.ui5-integration-card-table td,
.ui5-integration-card-table th {
  padding: 0.5rem;
  text-align: start;
}
iframe {
  width: 100%;
  min-height: 12rem;
  border: 0;
}
</style>
