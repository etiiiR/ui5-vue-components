<script setup lang="ts">
import type { Ui5ActionDefinition } from '../ui5IntegrationCard'
import { computed } from 'vue'
import {
  adaptiveBody,
  adaptiveContainerStyle,
  adaptiveFormData,
  adaptiveImageStyle,
  adaptiveItems,
  adaptiveLineStyle,
  adaptiveList,
  adaptiveRecord,
  adaptiveResourceUrl,
  adaptiveSpacing,
  adaptiveText,
  adaptiveTextStyle,
} from './ui5AdaptiveCard'
import Ui5AdaptiveCardInput from './Ui5AdaptiveCardInput.vue'
import { Ui5AdaptiveMarkdown } from './ui5AdaptiveMarkdown'

const props = defineProps<{
  elements: readonly unknown[]
  visibility: ReadonlyMap<string, boolean>
  baseUrl?: string
  /** `sap.card/configuration/enableMarkdown`: TextBlock and FactSet text is markdown. */
  markdown?: boolean
}>()
const emit = defineEmits<{
  visibility: [id: string, visible: boolean]
  action: [action: Ui5ActionDefinition]
}>()
const entries = computed(() => adaptiveItems(props.elements, 'element'))
const resources = (value: unknown) => adaptiveResourceUrl(value, props.baseUrl)
const containers = new Set(['Container', 'Column', 'ColumnSet', 'ImageSet'])
const imageSizes = new Map([['small', '2.5rem'], ['medium', '5rem'], ['large', '10rem'], ['stretch', '100%']])
const interactiveTargets = 'a, button, input, select, textarea, summary, [role="button"]'

function isVisible(element: Record<string, unknown>) {
  return props.visibility.get(adaptiveText(element.id)) ?? element.isVisible !== false
}
function elementStyle(element: Record<string, unknown>) {
  const width = element.type === 'Column' ? element.width : undefined
  return {
    '--adaptive-spacing': adaptiveSpacing(element.spacing),
    'flex': typeof width === 'number' && Number.isFinite(width) && width > 0
      ? `${width} 1 0`
      : width === 'auto'
        ? '0 0 auto'
        : typeof width === 'string' && /^\d+(?:\.\d+)?px$/.test(width) ? `0 1 ${width}` : undefined,
  }
}
function containerItems(element: Record<string, unknown>) {
  if (element.type === 'ColumnSet')
    return adaptiveList(element.columns)
  if (element.type === 'ImageSet')
    return adaptiveList(element.images).map(image => ({ size: element.imageSize, ...image, type: 'Image' }))
  return adaptiveList(element.items)
}
function actionFor(actions: unknown) {
  return adaptiveItems(actions, 'action').filter(action => action.isVisible !== false)
}
/** `selectAction` makes an element act like a button; ShowCard is not allowed there. */
function selectAction(element: Record<string, unknown>) {
  return actionFor([element.selectAction]).find(action => action.type !== 'Action.ShowCard' && action.isEnabled !== false)
}
function direction(element: Record<string, unknown>) {
  return element.rtl === true ? 'rtl' : element.rtl === false ? 'ltr' : undefined
}
function selectFrom(element: Record<string, unknown>, event: MouseEvent | KeyboardEvent) {
  const action = selectAction(element)
  const target = event.target as Element | null
  // Inputs and buttons inside the element keep their own behaviour.
  if (!action || (target !== event.currentTarget && target?.closest(interactiveTargets) !== event.currentTarget))
    return
  event.stopPropagation()
  if (event instanceof KeyboardEvent)
    event.preventDefault()
  send(action, event)
}
function send(action: Record<string, unknown>, event: MouseEvent | KeyboardEvent) {
  if (action.isEnabled === false)
    return
  const source = event.currentTarget as HTMLElement
  const form = source instanceof HTMLButtonElement ? source.form : source.closest('form')
  const title = adaptiveText(action.title)
  if (action.type === 'Action.ToggleVisibility') {
    const candidates = Array.from(form?.querySelectorAll<HTMLElement>('[data-adaptive-element]') ?? [])
    for (const target of Array.isArray(action.targetElements) ? action.targetElements : []) {
      const definition = adaptiveRecord(target)
      const id = typeof target === 'string' ? target : adaptiveText(definition.elementId)
      const element = candidates.find(candidate => candidate.dataset.adaptiveElement === id)
      if (element)
        emit('visibility', id, typeof definition.isVisible === 'boolean' ? definition.isVisible : !(props.visibility.get(id) ?? !element.hidden))
    }
    return
  }
  if (action.type === 'Action.OpenUrl') {
    const url = resources(action.url)
    if (url)
      emit('action', { type: 'Navigation', text: title, parameters: { url } })
    return
  }
  const included = adaptiveText(action.associatedInputs).toLowerCase() !== 'none'
  const formData = included ? adaptiveFormData(source, action.ignoreInputValidation !== true) : {}
  if (!formData)
    return
  const parameters = typeof action.data === 'string' ? { data: action.data } : adaptiveRecord(action.data)
  if (action.type === 'Action.Execute') {
    emit('action', { type: 'Custom', text: title, parameters: { ...parameters, verb: action.verb }, formData })
    return
  }
  if (action.type === 'Action.Submit')
    emit('action', { type: 'Submit', text: title, parameters, formData })
}
function inlineStyle(inline: Record<string, unknown>) {
  return {
    ...adaptiveTextStyle(inline),
    fontStyle: inline.italic === true ? 'italic' : undefined,
    textDecorationLine: [inline.underline === true && 'underline', inline.strikethrough === true && 'line-through'].filter(Boolean).join(' ') || undefined,
  }
}
</script>

<template>
  <div
    v-for="(element, index) in entries"
    :key="adaptiveText(element.id) || index"
    :data-adaptive-element="adaptiveText(element.id) || undefined"
    :hidden="!isVisible(element)"
    class="ui5-adaptive-card-element"
    :class="{
      'ui5-adaptive-separator': element.separator === true,
      'ui5-adaptive-stretch': element.height === 'stretch',
      'ui5-adaptive-bleed': element.bleed === true,
    }"
    :style="elementStyle(element)"
  >
    <component
      :is="markdown ? 'div' : element.style === 'heading' ? 'h3' : 'p'"
      v-if="element.type === 'TextBlock'"
      :role="markdown && element.style === 'heading' ? 'heading' : undefined"
      :aria-level="markdown && element.style === 'heading' ? 3 : undefined"
      class="ui5-adaptive-card-text"
      :class="{ 'ui5-adaptive-card-emphasis': adaptiveText(element.weight).toLowerCase() === 'bolder' }"
      :style="[adaptiveTextStyle(element), adaptiveLineStyle(element)]"
    >
      <Ui5AdaptiveMarkdown v-if="markdown" :text="adaptiveText(element.text)" />
      <template v-else>
        {{ adaptiveText(element.text) }}
      </template>
    </component>
    <p v-else-if="element.type === 'RichTextBlock'" :style="{ textAlign: adaptiveTextStyle(element).textAlign }">
      <template v-for="(inline, inlineIndex) in (Array.isArray(element.inlines) ? element.inlines : [])" :key="inlineIndex">
        <component
          :is="selectAction(adaptiveRecord(inline)) ? 'button' : adaptiveRecord(inline).highlight === true ? 'mark' : 'span'"
          :type="selectAction(adaptiveRecord(inline)) ? 'button' : undefined"
          :class="{
            'ui5-adaptive-card-emphasis': adaptiveText(adaptiveRecord(inline).weight).toLowerCase() === 'bolder',
            'ui5-adaptive-card-italic': adaptiveRecord(inline).italic === true,
            'ui5-adaptive-card-strike': adaptiveRecord(inline).strikethrough === true,
            'ui5-adaptive-card-highlight': adaptiveRecord(inline).highlight === true,
            'ui5-adaptive-card-link': Boolean(selectAction(adaptiveRecord(inline))),
          }"
          :style="inlineStyle(adaptiveRecord(inline))"
          @click="selectAction(adaptiveRecord(inline)) && send(selectAction(adaptiveRecord(inline))!, $event)"
        >
          {{ adaptiveText(adaptiveRecord(inline).text ?? inline) }}
        </component>
      </template>
    </p>
    <img
      v-else-if="element.type === 'Image' && resources(element.url)"
      :src="resources(element.url)"
      :alt="adaptiveText(element.altText)"
      :class="{ 'ui5-adaptive-card-avatar': element.style === 'person', 'ui5-adaptive-card-selectable': selectAction(element) }"
      :style="adaptiveImageStyle(element, imageSizes)"
      :role="selectAction(element) ? 'button' : undefined"
      :tabindex="selectAction(element) ? 0 : undefined"
      :title="selectAction(element) ? adaptiveText(selectAction(element)!.tooltip) || undefined : undefined"
      loading="lazy"
      @click="selectFrom(element, $event)"
      @keydown.enter="selectFrom(element, $event)"
      @keydown.space="selectFrom(element, $event)"
    >
    <div
      v-else-if="containers.has(adaptiveText(element.type))"
      :class="{
        'ui5-adaptive-card-columns': element.type === 'ColumnSet' || element.type === 'ImageSet',
        'ui5-adaptive-card-container': element.type === 'Container' || element.type === 'Column',
        'ui5-adaptive-card-selectable': selectAction(element),
      }"
      :style="adaptiveContainerStyle(element, resources)"
      :dir="direction(element)"
      :role="selectAction(element) ? 'button' : undefined"
      :tabindex="selectAction(element) ? 0 : undefined"
      :aria-label="selectAction(element) ? adaptiveText(selectAction(element)!.title) || adaptiveText(selectAction(element)!.tooltip) || undefined : undefined"
      @click="selectFrom(element, $event)"
      @keydown.enter="selectFrom(element, $event)"
      @keydown.space="selectFrom(element, $event)"
    >
      <Ui5AdaptiveCardBody
        :elements="containerItems(element)"
        :visibility="visibility"
        :base-url="baseUrl"
        :markdown="markdown"
        @visibility="(key, visible) => emit('visibility', key, visible)"
        @action="emit('action', $event)"
      />
    </div>
    <dl v-else-if="element.type === 'FactSet'">
      <template v-for="(fact, factIndex) in adaptiveList(element.facts)" :key="factIndex">
        <dt>
          <Ui5AdaptiveMarkdown v-if="markdown" :text="adaptiveText(fact.title)" />
          <template v-else>
            {{ adaptiveText(fact.title) }}
          </template>
        </dt>
        <dd>
          <Ui5AdaptiveMarkdown v-if="markdown" :text="adaptiveText(fact.value)" />
          <template v-else>
            {{ adaptiveText(fact.value) }}
          </template>
        </dd>
      </template>
    </dl>
    <table v-else-if="element.type === 'Table'" class="ui5-adaptive-card-table" :class="{ 'ui5-adaptive-card-table-grid': element.showGridLines !== false }">
      <colgroup v-if="adaptiveList(element.columns).length">
        <col
          v-for="(column, columnIndex) in adaptiveList(element.columns)" :key="columnIndex"
          :style="{ width: typeof column.width === 'string' && /^\d+(?:\.\d+)?px$/.test(column.width) ? column.width : undefined }"
        >
      </colgroup>
      <tbody>
        <tr
          v-for="(row, rowIndex) in adaptiveList(element.rows)" :key="rowIndex"
          :style="{ backgroundColor: adaptiveContainerStyle({ style: row.style }, resources).backgroundColor }"
        >
          <component
            :is="rowIndex === 0 && element.firstRowAsHeaders !== false ? 'th' : 'td'"
            v-for="(cell, cellIndex) in adaptiveList(row.cells)"
            :key="cellIndex"
            :scope="rowIndex === 0 && element.firstRowAsHeaders !== false ? 'col' : undefined"
            :style="{
              textAlign: adaptiveTextStyle({ horizontalAlignment: cell.horizontalCellContentAlignment ?? row.horizontalCellContentAlignment ?? adaptiveList(element.columns)[cellIndex]?.horizontalCellContentAlignment ?? element.horizontalCellContentAlignment }).textAlign,
              verticalAlign: ({ top: 'top', center: 'middle', bottom: 'bottom' } as Record<string, string>)[adaptiveText(cell.verticalContentAlignment ?? row.verticalCellContentAlignment ?? adaptiveList(element.columns)[cellIndex]?.verticalCellContentAlignment ?? element.verticalCellContentAlignment).toLowerCase()],
              backgroundColor: adaptiveContainerStyle({ style: cell.style }, resources).backgroundColor,
            }"
          >
            <Ui5AdaptiveCardBody
              :elements="adaptiveList(cell.items)"
              :visibility="visibility"
              :base-url="baseUrl"
              :markdown="markdown"
              @visibility="(key, visible) => emit('visibility', key, visible)"
              @action="emit('action', $event)"
            />
          </component>
        </tr>
      </tbody>
    </table>
    <component
      :is="adaptiveList(element.sources).every(source => adaptiveText(source.mimeType).startsWith('audio/')) ? 'audio' : 'video'"
      v-else-if="element.type === 'Media' && adaptiveList(element.sources).length"
      class="ui5-adaptive-card-media"
      controls
      preload="none"
      :poster="resources(element.poster)"
      :aria-label="adaptiveText(element.altText) || undefined"
    >
      <template v-for="(source, sourceIndex) in adaptiveList(element.sources)" :key="sourceIndex">
        <source v-if="resources(source.url)" :src="resources(source.url)" :type="adaptiveText(source.mimeType)">
      </template>
    </component>
    <template v-else-if="typeof element.id === 'string' && adaptiveText(element.type).startsWith('Input.')">
      <Ui5AdaptiveCardInput :element="element" />
      <button
        v-for="(action, actionIndex) in actionFor([element.inlineAction]).filter(action => action.type !== 'Action.ShowCard')"
        :key="actionIndex" class="ui5-adaptive-card-action" type="button" :disabled="action.isEnabled === false"
        :title="adaptiveText(action.tooltip) || undefined" @click="send(action, $event)"
      >
        <img v-if="resources(action.iconUrl)" :src="resources(action.iconUrl)" alt="" class="ui5-adaptive-card-action-icon">
        {{ adaptiveText(action.title) || adaptiveText(action.tooltip) }}
      </button>
    </template>
    <div v-else-if="element.type === 'ActionSet' && actionFor(element.actions).length" class="ui5-adaptive-card-actions">
      <template v-for="(action, actionIndex) in actionFor(element.actions)" :key="adaptiveText(action.id) || actionIndex">
        <details v-if="action.type === 'Action.ShowCard' && action.isEnabled !== false" data-adaptive-scope>
          <summary class="ui5-adaptive-card-action" :title="adaptiveText(action.tooltip) || undefined">
            <img v-if="resources(action.iconUrl)" :src="resources(action.iconUrl)" alt="" class="ui5-adaptive-card-action-icon">
            {{ adaptiveText(action.title) }}
          </summary>
          <Ui5AdaptiveCardBody
            :elements="adaptiveBody(action.card)"
            :visibility="visibility"
            :base-url="baseUrl"
            :markdown="markdown"
            @visibility="(key, visible) => emit('visibility', key, visible)"
            @action="emit('action', $event)"
          />
        </details>
        <button
          v-else type="button" class="ui5-adaptive-card-action" :disabled="action.isEnabled === false"
          :title="adaptiveText(action.tooltip) || undefined"
          :class="{ 'ui5-adaptive-action-positive': action.style === 'positive', 'ui5-adaptive-action-destructive': action.style === 'destructive' }"
          @click="send(action, $event)"
        >
          <img v-if="resources(action.iconUrl)" :src="resources(action.iconUrl)" alt="" class="ui5-adaptive-card-action-icon">
          {{ adaptiveText(action.title) || adaptiveText(action.tooltip) }}
        </button>
      </template>
    </div>
  </div>
</template>

<style scoped>
.ui5-adaptive-card-element > :where(p, h3, dl, .ui5-adaptive-card-text) {
  margin: 0;
}
/* Spacing and separators follow the sap.ui.integration host config (default spacing is 1rem). */
/* Markdown blocks sit flush in their element, and an unwrapped TextBlock cuts its paragraph off with an ellipsis. */
.ui5-adaptive-card-element :deep(.ui5-adaptive-markdown > *) {
  margin-block: 0;
}
.ui5-adaptive-card-element :deep(.ui5-adaptive-markdown > * + *) {
  margin-block-start: 0.5rem;
}
.ui5-adaptive-card-element :deep(.ui5-adaptive-markdown :is(ul, ol)) {
  padding-inline-start: 1.25rem;
}
.ui5-adaptive-card-text[style*='nowrap'] :deep(.ui5-adaptive-markdown > *) {
  overflow: hidden;
  text-overflow: ellipsis;
}
.ui5-adaptive-card-element:not([hidden]) ~ .ui5-adaptive-card-element {
  margin-block-start: var(--adaptive-spacing, 1rem);
}
.ui5-adaptive-card-element[hidden] {
  display: none;
}
.ui5-adaptive-separator {
  border-block-start: 1px solid var(--sapToolbar_SeparatorColor, var(--sapList_BorderColor));
  padding-block-start: var(--adaptive-spacing, 1rem);
}
.ui5-adaptive-stretch {
  flex: 1 1 auto;
}
.ui5-adaptive-bleed {
  margin-inline: calc(-1 * var(--adaptive-bleed, 0px));
}
.ui5-adaptive-card-container {
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  block-size: 100%;
}
.ui5-adaptive-card-columns {
  display: flex;
  flex-wrap: wrap;
  align-items: stretch;
  gap: 0.75rem;
  box-sizing: border-box;
}
.ui5-adaptive-card-columns > .ui5-adaptive-card-element {
  flex: 1 1 0;
  min-inline-size: 0;
  margin-block-start: 0;
}
.ui5-adaptive-card-element:has(> img) {
  display: flex;
  flex-direction: column;
}
.ui5-adaptive-card-element > img,
.ui5-adaptive-card-media {
  max-inline-size: 100%;
}
.ui5-adaptive-card-avatar {
  border-radius: 50%;
}
.ui5-adaptive-card-selectable {
  cursor: pointer;
}
.ui5-adaptive-card-selectable:focus-visible {
  outline: 2px solid var(--sapContent_FocusColor);
  outline-offset: 2px;
}
.ui5-adaptive-card-emphasis {
  font-weight: 600;
}
.ui5-adaptive-card-italic {
  font-style: italic;
}
.ui5-adaptive-card-strike {
  text-decoration: line-through;
}
.ui5-adaptive-card-highlight {
  color: inherit;
  background: var(--sapList_SelectionBackgroundColor);
}
.ui5-adaptive-card-link {
  padding: 0;
  color: var(--sapLinkColor);
  background: none;
  border: 0;
  font: inherit;
  text-decoration: underline;
  cursor: pointer;
}
.ui5-adaptive-card-table {
  width: 100%;
  border-collapse: collapse;
  text-align: start;
}
.ui5-adaptive-card-table :where(th, td) {
  padding: 0.375rem;
  text-align: start;
}
.ui5-adaptive-card-table-grid :where(th, td) {
  border: 1px solid var(--sapList_BorderColor);
}
.ui5-adaptive-card-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}
.ui5-adaptive-card-action {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  box-sizing: border-box;
  min-block-size: 2rem;
  padding: 0.375rem 0.75rem;
  color: var(--sapButton_TextColor);
  background: var(--sapButton_Background);
  border: 1px solid var(--sapButton_BorderColor);
  border-radius: var(--sapButton_BorderCornerRadius);
  font: inherit;
  cursor: pointer;
}
.ui5-adaptive-card-action-icon {
  inline-size: 1rem;
  block-size: 1rem;
}
.ui5-adaptive-card-action:focus-visible {
  outline: 2px solid var(--sapContent_FocusColor);
  outline-offset: 2px;
}
.ui5-adaptive-card-action:disabled {
  opacity: 0.5;
  cursor: default;
}
.ui5-adaptive-action-positive {
  color: var(--sapButton_Accept_TextColor);
}
.ui5-adaptive-action-destructive {
  color: var(--sapButton_Reject_TextColor);
}
</style>
