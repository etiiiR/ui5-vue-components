<script setup lang="ts">
import type { Ui5TokenDeleteEvent, Ui5TokenPublicApi, Ui5TokenTextDirection } from './ui5Token'
import { useUi5LocaleLanguage } from '@ui5-vue/core/ui5Locale'
import { normalizeUi5MessageLanguage, useUi5Messages } from '@ui5-vue/core/ui5Messages'
import { computed, ref, useId } from 'vue'
import { sapIconRegistry } from './ui5IconRegistry'
import { ensureUi5StaticInvisibleText } from './ui5Token'
import { ui5TokenMessages } from './ui5TokenMessages'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<{
  id?: string
  tabIndex?: number
  selected?: boolean
  tokenKey?: string
  text?: string
  editable?: boolean
  textDirection?: Ui5TokenTextDirection
  editableParent?: boolean
  enabledParent?: boolean
  truncated?: boolean
  posinset?: number
  setsize?: number
  tooltip?: string
  deleteTooltip?: string
  ariaDescribedBy?: string | string[]
  ariaLabelledBy?: string | string[]
}>(), {
  id: undefined,
  tabIndex: -1,
  selected: false,
  tokenKey: '',
  text: '',
  editable: true,
  textDirection: 'Inherit',
  editableParent: true,
  enabledParent: true,
  truncated: false,
  posinset: undefined,
  setsize: undefined,
  tooltip: undefined,
  deleteTooltip: undefined,
  ariaDescribedBy: () => [],
  ariaLabelledBy: () => [],
})
const emit = defineEmits<{
  'update:selected': [value: boolean]
  'update:key': [value: string]
  'update:text': [value: string]
  'update:editable': [value: boolean]
  'update:textDirection': [value: Ui5TokenTextDirection]
  'update:editableParent': [value: boolean]
  'update:enabledParent': [value: boolean]
  'update:truncated': [value: boolean]
  'update:posinset': [value: number | undefined]
  'update:setsize': [value: number | undefined]
  'press': []
  'select': []
  'deselect': []
  'delete': [event: Ui5TokenDeleteEvent]
}>()
const messages = useUi5Messages(ui5TokenMessages)
const rootRef = ref<HTMLElement>()
let publicApi: Ui5TokenPublicApi
const generatedId = useId()
const controlId = computed(() => props.id || `ui5-token-${generatedId}`)
const canDelete = computed(() => props.editable && props.editableParent && props.enabledParent)
const rendersDeleteIcon = computed(() => props.editable)
const deleteTooltipText = computed(() => props.deleteTooltip ?? messages.value.delete)
const localeLanguage = useUi5LocaleLanguage()
// The static invisible texts are created once per id: a non-English language gets its own id so a language switch is announced.
function staticTextId(id: string, text: string) {
  const language = normalizeUi5MessageLanguage(localeLanguage.value)
  return ensureUi5StaticInvisibleText(language === 'en' ? id : `${id}-${language}`, text)
}
const describedByIds = computed(() => [
  staticTextId('ui5-token-type-info', messages.value.token),
  ...(canDelete.value ? [staticTextId('ui5-token-delete-info', messages.value.deletable)] : []),
  ...(Array.isArray(props.ariaDescribedBy) ? props.ariaDescribedBy : props.ariaDescribedBy.split(/\s+/)).filter(Boolean),
].join(' '))
const labelledByIds = computed(() => Array.isArray(props.ariaLabelledBy) ? props.ariaLabelledBy.join(' ') : props.ariaLabelledBy)
const rootClasses = computed(() => [
  'sapMToken',
  props.selected && 'sapMTokenSelected',
  !props.editable || !props.editableParent ? 'sapMTokenReadOnly' : undefined,
  props.truncated && 'sapMTokenTruncated',
])

function setSelected(value: boolean) {
  if (value !== props.selected) {
    emit('update:selected', value)
  }
  return publicApi
}
function press(event: MouseEvent | KeyboardEvent) {
  if (!props.enabledParent)
    return
  const wasSelected = props.selected
  const next = !props.selected
  setSelected(next)
  emit('press')
  if (wasSelected !== next) {
    if (next)
      emit('select')
    else
      emit('deselect')
  }
  if (next)
    rootRef.value?.focus()
  if ('key' in event) {
    event.preventDefault()
    event.stopPropagation()
  }
}
function fireDelete(event: Event, byKeyboard: boolean, backspace: boolean) {
  event.preventDefault()
  if (canDelete.value)
    emit('delete', { token: publicApi, byKeyboard, backspace })
}
function onKeydown(event: KeyboardEvent) {
  if (!props.enabledParent)
    return
  if ((event.key === ' ' && (event.ctrlKey || event.metaKey)) || (event.key === ' ' && event.target === event.currentTarget))
    press(event)
}
function onTouchStart(event: TouchEvent) {
  rootRef.value?.classList.add('sapMTokenFocusFromTouch')
  if ((event.target as Element | null)?.closest('.sapMTokenIcon'))
    event.preventDefault()
}
function onFocusout() {
  rootRef.value?.classList.remove('sapMTokenFocusFromTouch')
}
function setKey(value: string) {
  emit('update:key', value)
  return publicApi
}
function setText(value: string) {
  emit('update:text', value)
  return publicApi
}
function setEditable(value: boolean) {
  emit('update:editable', value)
  return publicApi
}
function setTextDirection(value: Ui5TokenTextDirection) {
  emit('update:textDirection', value)
  return publicApi
}
function setEditableParent(value: boolean) {
  emit('update:editableParent', value)
  return publicApi
}
function setEnabledParent(value: boolean) {
  emit('update:enabledParent', value)
  return publicApi
}
function setTruncated(value: boolean) {
  emit('update:truncated', value)
  return publicApi
}
function setPosinset(value: number | undefined) {
  emit('update:posinset', value)
  return publicApi
}
function setSetsize(value: number | undefined) {
  emit('update:setsize', value)
  return publicApi
}
publicApi = {
  getId: () => controlId.value,
  getSelected: () => props.selected,
  setSelected,
  getKey: () => props.tokenKey,
  setKey,
  getText: () => props.text,
  setText,
  getEditable: () => props.editable,
  setEditable,
  getTextDirection: () => props.textDirection,
  setTextDirection,
  getEditableParent: () => props.editableParent,
  setEditableParent,
  getEnabledParent: () => props.enabledParent,
  setEnabledParent,
  getTruncated: () => props.truncated,
  setTruncated,
  getPosinset: () => props.posinset,
  setPosinset,
  getSetsize: () => props.setsize,
  setSetsize,
  getFocusDomRef: () => rootRef.value ?? null,
  focus: () => {
    rootRef.value?.focus()
    return publicApi
  },
} satisfies Ui5TokenPublicApi

defineExpose(publicApi)
</script>

<template>
  <div
    v-bind="$attrs"
    :id="controlId"
    ref="rootRef"
    :class="rootClasses"
    role="option"
    :tabindex="tabIndex"
    :title="tooltip || undefined"
    :aria-selected="selected"
    :aria-disabled="!enabledParent || undefined"
    :aria-describedby="describedByIds"
    :aria-labelledby="labelledByIds || undefined"
    :aria-posinset="posinset"
    :aria-setsize="setsize"
    @click="press"
    @keydown="onKeydown"
    @touchstart="onTouchStart"
    @focusout="onFocusout"
  >
    <span class="sapMTokenText" :dir="textDirection === 'Inherit' ? undefined : textDirection.toLowerCase()">{{ text }}</span>
    <span
      v-if="rendersDeleteIcon"
      :id="`${controlId}-icon`"
      class="sapMTokenIcon sapUiIcon sapUiIconMirrorInRTL sapUiIconPointer"
      :style="{ fontFamily: 'SAP-icons' }"
      role="presentation"
      :data-sap-ui-icon-content="sapIconRegistry.decline?.content"
      aria-hidden="true"
      :aria-label="deleteTooltipText"
      @click.stop="fireDelete($event, false, false)"
    >
      <span class="sapUiIconTitle" :title="deleteTooltipText" aria-hidden="true" />
    </span>
  </div>
</template>
