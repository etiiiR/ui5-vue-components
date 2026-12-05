<script setup lang="ts">
import type { ODataTableVariant, ODataTableVariantCollection, ODataTableVariantSelectEvent, Ui5ODataTableVariantsSlotContext } from './ui5ODataTableVariants'
import type { Ui5VariantManagementEvent, Ui5VariantManagementItem, Ui5VariantManagementSaveParameters } from './ui5VariantManagement'
import type { ODataTableSettingsState, useODataTableSettings } from './useODataTableSettings'
import { computed, shallowRef, watch } from 'vue'
import { sameTableSettings } from './ui5ODataTableVariants'
import Ui5VariantManagement from './Ui5VariantManagement.vue'
import { useUi5VariantManagementMessages } from './ui5VariantManagementMessages'

const props = withDefaults(defineProps<{
  settings: ReturnType<typeof useODataTableSettings>
  standardState?: ODataTableSettingsState
  standardText?: string
  creationAllowed?: boolean
  /**
   * The current state of the view: by default the table settings; a filter bar passes its staged values
   * (FilterBar#fetchVariant), so typing a filter marks the view modified and Save stores it.
   */
  captureState?: (() => ODataTableSettingsState) | null
  /** Shows "Apply Automatically" in Save View and Manage Views (SmartVariantManagement). */
  supportApplyAutomatically?: boolean
  /** Shows "Public" in Save View: the view is shared with all users. */
  supportPublic?: boolean
  /**
   * False while the views are still loading (a back end persistence): the default view and its Apply Automatically
   * apply when they arrive, as sap.ui.fl applies the variant before the app shows.
   */
  ready?: boolean
  /** The key of a new view (by default view-1, view-2, …); a back end persistence passes its file names. */
  createKey?: (() => string) | null
}>(), { createKey: null, standardText: 'Standard', creationAllowed: true, captureState: null, supportApplyAutomatically: false, supportPublic: false, ready: true })
const emit = defineEmits<{ select: [event: ODataTableVariantSelectEvent] }>()
defineSlots<{ default?: (scope: Ui5ODataTableVariantsSlotContext) => unknown }>()
const variantMessages = useUi5VariantManagementMessages()
const currentState = () => props.captureState?.() ?? props.settings.getState()
const collection = defineModel<ODataTableVariantCollection>({ default: () => ({ items: [] }) })
const selected = defineModel<string>('selectedKey')
const standardKey = 'standard'
const initialSettings = shallowRef(props.settings.getState())
watch(() => props.settings, settings => initialSettings.value = settings.getState(), { flush: 'sync' })
const variants = computed(() => new Map(collection.value.items
  .filter(variant => variant.key && variant.key !== standardKey)
  .map(variant => [variant.key, variant])))
const defaultKey = computed(() => {
  const key = collection.value.defaultKey
  return key && variants.value.has(key) ? key : standardKey
})
const selectedKey = computed(() => {
  const key = selected.value ?? defaultKey.value
  return variants.value.has(key) ? key : standardKey
})
const activeState = computed(() => variants.value.get(selectedKey.value)?.state ?? props.standardState ?? initialSettings.value)
const defaultViewMode = computed(() => props.standardState?.viewMode ?? initialSettings.value.viewMode)
const modified = computed(() => !sameTableSettings(currentState(), activeState.value, defaultViewMode.value))
const items = computed<Ui5VariantManagementItem[]>(() => [
  { key: standardKey, text: props.standardText, favorite: true, changeable: false },
  ...Array.from(variants.value.values(), variant => ({
    key: variant.key,
    text: variant.name,
    favorite: variant.favorite !== false,
    executeOnSelect: variant.executeOnSelect === true,
    changeable: props.creationAllowed && !variant.readOnly,
    rename: props.creationAllowed && !variant.readOnly,
    remove: props.creationAllowed && !variant.readOnly,
    ...(variant.author ? { author: variant.author } : {}),
    ...(props.supportPublic ? { sharing: variant.public ? variantMessages.value.public : variantMessages.value.private } : {}),
  })),
])

let selectedSnapshot: { settings: typeof props.settings, state: ODataTableSettingsState } | undefined
let initialSelection = true
watch(() => [props.settings, activeState.value, props.ready] as const, ([settings, state, ready]) => {
  const alreadyApplied = selectedSnapshot?.settings === settings && selectedSnapshot.state === state
  selectedSnapshot = undefined
  if (alreadyApplied)
    return
  if (selectedKey.value !== standardKey || !sameTableSettings(settings.getState(), state, defaultViewMode.value))
    settings.applyState(state)
  // The initial (default) view: a view with Apply Automatically searches (SmartFilterBar initialise).
  if (initialSelection && ready) {
    initialSelection = false
    const variant = variants.value.get(selectedKey.value)
    if (variant?.executeOnSelect)
      emit('select', { key: variant.key, executeOnSelect: true })
  }
}, { immediate: true })

function select(key: string) {
  if (key !== standardKey && !variants.value.has(key))
    return false
  const state = variants.value.get(key)?.state ?? props.standardState ?? initialSettings.value
  selected.value = key
  selectedSnapshot = { settings: props.settings, state }
  props.settings.applyState(state)
  emit('select', { key, executeOnSelect: variants.value.get(key)?.executeOnSelect === true })
  return true
}

function save(event: Ui5VariantManagementEvent<Ui5VariantManagementSaveParameters>) {
  if (!props.creationAllowed)
    return
  const { key, name, overwrite, def, execute } = event.parameters
  const current = key ? variants.value.get(key) : undefined
  if (current?.readOnly && overwrite)
    return
  const updatedState = currentState()
  if (overwrite) {
    if (current)
      collection.value = { ...collection.value, items: collection.value.items.map(item => item.key === current.key ? { ...item, state: updatedState } : item) }
    return
  }

  const keys = variants.value
  let index = keys.size + 1
  while (keys.has(`view-${index}`))
    index++
  const variant: ODataTableVariant = { key: props.createKey?.() ?? `view-${index}`, name, state: updatedState, favorite: true, ...(props.supportApplyAutomatically && execute ? { executeOnSelect: true } : {}), ...(props.supportPublic && event.parameters.public ? { public: true } : {}) }
  collection.value = {
    items: [...collection.value.items, variant],
    defaultKey: def ? variant.key : collection.value.defaultKey,
  }
  selected.value = variant.key
}

function changes<T>(value: unknown, read: (record: Record<string, unknown>) => T | undefined) {
  return new Map<string, T>(Array.isArray(value)
    ? value.flatMap((item: unknown) => {
        if (!item || typeof item !== 'object')
          return []
        const record = item as Record<string, unknown>
        const data = read(record)
        return typeof record.key === 'string' && data !== undefined ? [[record.key, data] as const] : []
      })
    : [])
}

function manage(event: Ui5VariantManagementEvent) {
  const { deleted, renamed, fav, def, exe } = event.parameters
  if (!Object.keys(event.parameters).length)
    return
  const removed = new Set<unknown>(props.creationAllowed && Array.isArray(deleted) ? deleted : [])
  const names = changes(renamed, record => props.creationAllowed && typeof record.name === 'string' ? record.name : undefined)
  const favorites = changes(fav, record => typeof record.visible === 'boolean' ? record.visible : undefined)
  const executes = changes(exe, record => typeof record.exe === 'boolean' ? record.exe : undefined)
  const remaining = Array.from(variants.value.values())
    .filter(item => !removed.has(item.key))
    .map(item => ({ ...item, name: names.get(item.key) ?? item.name, favorite: favorites.get(item.key) ?? item.favorite, ...(executes.has(item.key) ? { executeOnSelect: executes.get(item.key) } : {}) }))
  const requestedDefault = typeof def === 'string' ? def : collection.value.defaultKey
  const currentKey = selectedKey.value
  collection.value = { items: remaining, defaultKey: remaining.some(item => item.key === requestedDefault) ? requestedDefault : undefined }
  if (removed.has(currentKey))
    select(standardKey)
  else if (selected.value === undefined && typeof def === 'string')
    selected.value = currentKey
}

defineExpose({ select, selectedKey, modified })
</script>

<template>
  <slot :items="items" :selected-key="selectedKey" :default-key="defaultKey" :modified="modified" :select="select">
    <Ui5VariantManagement
      :items="items"
      :selected-key="selectedKey"
      :default-key="defaultKey"
      :modified="modified"
      :creation-allowed="creationAllowed"
      :support-public="supportPublic"
      :popover-title="variantMessages.views"
      :support-apply-automatically="supportApplyAutomatically"
      :_standard-key="standardKey"
      support-default
      support-favorites
      show-save-as
      @select="select($event.parameters.key)"
      @save="save"
      @manage="manage"
    />
  </slot>
</template>
