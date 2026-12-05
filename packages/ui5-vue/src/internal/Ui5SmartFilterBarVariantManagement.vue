<script setup lang="ts">
import type { Ui5SmartVariant, Ui5SmartVariantCollection, Ui5SmartVariantContent } from '../ui5SmartVariantManagement'
import type { Ui5VariantManagementEvent, Ui5VariantManagementItem, Ui5VariantManagementSaveParameters } from '../ui5VariantManagement'
import { computed, nextTick, ref, shallowRef, watch } from 'vue'
import { getUi5FilterBarMessage } from '../ui5FilterBarMessages'
import { getUi5SmartVariantStore, UI5_SMART_VARIANT_STANDARD_KEY } from '../ui5SmartVariantManagement'
import Ui5VariantManagement from '../Ui5VariantManagement.vue'

/**
 * The SmartVariantManagement of a SmartFilterBar with a persistencyKey (SmartFilterBar#_createVariantManagement:
 * `${id}-variant`, showExecuteOnSelection): the standard variant (the initial filter bar state, or the selection variant
 * without a qualifier), the selection variants "#<qualifier>" (considerSelectionVariants) and the user's variants of the
 * variant store. Selecting a variant applies its content; Apply Automatically also searches. A changed filter value or
 * filter visibility marks the variant modified.
 */
const props = defineProps<{
  /** The SmartFilterBar id: the variant management is `${filterBarId}-variant`. */
  filterBarId: string
  persistencyKey: string
  /** The SmartFilterBar is initialised: the standard content is known. */
  ready: boolean
  standardContent: Ui5SmartVariantContent | null
  /** The standard variant is a selection variant (applied initially). */
  standardReplaced: boolean
  selectionVariants: ReadonlyArray<{ key: string, name: string, content: Ui5SmartVariantContent }>
  /** defaultSelectionVariantName: the initial variant without a user default. */
  initialKey: string | null
  /** The current filter bar state of a new variant (fetchVariant). */
  capture: () => Ui5SmartVariantContent
  /** The current filter data and visibility: a change marks the variant modified. */
  signature: string
}>()
const emit = defineEmits<{
  apply: [content: Ui5SmartVariantContent, key: string, executeOnSelect: boolean]
  persistenceError: [error: unknown]
}>()

const standardKey = UI5_SMART_VARIANT_STANDARD_KEY
const collection = shallowRef<Ui5SmartVariantCollection>({ variants: [] })
const loaded = ref(false)
const writable = ref(false)
const pendingSaves = new Map<string, Promise<void>>()
let initialised = false
watch(() => props.persistencyKey, async (key, _previous, onCleanup) => {
  let cancelled = false
  onCleanup(() => cancelled = true)
  initialised = false
  loaded.value = false
  writable.value = false
  let result: Ui5SmartVariantCollection | null = null
  try {
    await pendingSaves.get(key)
    result = await getUi5SmartVariantStore().load(key)
    if (!cancelled)
      writable.value = true
  }
  catch (error) {
    if (!cancelled)
      emit('persistenceError', error)
  }
  if (cancelled)
    return
  collection.value = result ?? { variants: [] }
  loaded.value = true
}, { immediate: true })
function persist(next: Ui5SmartVariantCollection) {
  collection.value = next
  const key = props.persistencyKey
  const store = getUi5SmartVariantStore()
  const pending = (pendingSaves.get(key) ?? Promise.resolve())
    .then(() => store.save(key, next))
    .catch(error => emit('persistenceError', error))
  pendingSaves.set(key, pending)
  void pending.then(() => {
    if (pendingSaves.get(key) === pending)
      pendingSaves.delete(key)
  })
}

const userVariants = computed(() => new Map(collection.value.variants.map(variant => [variant.key, variant])))
const selectionVariantMap = computed(() => new Map(props.selectionVariants.map(variant => [variant.key, variant])))
function contentOf(key: string): Ui5SmartVariantContent | null {
  return userVariants.value.get(key)?.content ?? selectionVariantMap.value.get(key)?.content ?? props.standardContent
}
function hasVariant(key: string) {
  return key === standardKey || userVariants.value.has(key) || selectionVariantMap.value.has(key)
}
const favorites = computed(() => collection.value.favorites ?? {})
const items = computed<Ui5VariantManagementItem[]>(() => [
  { key: standardKey, text: getUi5FilterBarMessage('VARIANT_MANAGEMENT_STANDARD'), favorite: favorites.value[standardKey] ?? true, executeOnSelect: collection.value.standardExecuteOnSelect === true, changeable: false, rename: false, remove: false, author: 'SAP', sharing: 'Public' },
  ...props.selectionVariants.map(variant => ({ key: variant.key, text: variant.name, favorite: favorites.value[variant.key] ?? true, executeOnSelect: false, changeable: false, rename: false, remove: false, sharing: 'Public' })),
  ...collection.value.variants.map(variant => ({ key: variant.key, text: variant.name, favorite: variant.favorite !== false, executeOnSelect: variant.executeOnSelect === true, changeable: true, rename: true, remove: true, sharing: 'Private', ...(variant.author ? { author: variant.author } : {}) })),
])
const defaultKey = computed(() => {
  const key = collection.value.defaultKey
  return key && hasVariant(key) ? key : standardKey
})
const selectedKey = ref<string>(standardKey)

// Modified: the signature differs from the one after the last apply / save.
const baseline = ref<string | null>(null)
const modified = computed(() => baseline.value !== null && props.signature !== baseline.value)
function resetModified() {
  void nextTick(() => baseline.value = props.signature)
}

function executeOnSelectOf(key: string) {
  if (key === standardKey)
    return collection.value.standardExecuteOnSelect === true
  return userVariants.value.get(key)?.executeOnSelect === true
}
function select(key: string, initial = false) {
  if (!hasVariant(key))
    return false
  selectedKey.value = key
  const content = contentOf(key)
  if (content)
    emit('apply', content, key, executeOnSelectOf(key))
  else if (!initial && executeOnSelectOf(key))
    emit('apply', props.capture(), key, true)
  resetModified()
  return true
}
// The initial variant once the SmartFilterBar and the variants are there: the user default, else the default selection
// variant, else the standard one (with the unqualified selection variant as its content).
watch(() => loaded.value && props.ready ? props.persistencyKey : null, (ready) => {
  if (!ready || initialised)
    return
  initialised = true
  const userDefault = collection.value.defaultKey && hasVariant(collection.value.defaultKey) ? collection.value.defaultKey : null
  const key = userDefault ?? (props.initialKey && hasVariant(props.initialKey) ? props.initialKey : standardKey)
  if (key === standardKey && !props.standardReplaced && !executeOnSelectOf(standardKey)) {
    resetModified()
    return
  }
  select(key, true)
}, { immediate: true })

function onSave(event: Ui5VariantManagementEvent<Ui5VariantManagementSaveParameters>) {
  if (!writable.value)
    return
  const { key, name, overwrite, def, execute } = event.parameters
  const content = props.capture()
  if (overwrite && key && userVariants.value.has(key)) {
    persist({ ...collection.value, variants: collection.value.variants.map(variant => variant.key === key ? { ...variant, content, ...(execute === undefined ? {} : { executeOnSelect: execute }) } : variant), ...(def ? { defaultKey: key } : {}) })
    resetModified()
    return
  }
  let index = collection.value.variants.length + 1
  while (userVariants.value.has(`id_${index}`))
    index++
  const variant: Ui5SmartVariant = { key: `id_${index}`, name, content, favorite: true, ...(execute ? { executeOnSelect: true } : {}) }
  persist({ ...collection.value, variants: [...collection.value.variants, variant], ...(def ? { defaultKey: variant.key } : {}) })
  selectedKey.value = variant.key
  resetModified()
}
function entries<T>(value: unknown, read: (record: Record<string, unknown>) => T | undefined): Map<string, T> {
  return new Map(Array.isArray(value)
    ? value.flatMap((item: unknown) => {
        const record = item && typeof item === 'object' ? item as Record<string, unknown> : undefined
        const data = record ? read(record) : undefined
        return record && typeof record.key === 'string' && data !== undefined ? [[record.key, data] as const] : []
      })
    : [])
}
function onManage(event: Ui5VariantManagementEvent) {
  if (!writable.value)
    return
  const { deleted, renamed, fav, def, exe } = event.parameters
  const removed = new Set(Array.isArray(deleted) ? deleted as unknown[] : [])
  const names = entries(renamed, record => typeof record.name === 'string' ? record.name : undefined)
  const favorite = entries(fav, record => typeof record.visible === 'boolean' ? record.visible : undefined)
  const execute = entries(exe, record => typeof record.exe === 'boolean' ? record.exe : undefined)
  const variants = collection.value.variants
    .filter(variant => !removed.has(variant.key))
    .map(variant => ({ ...variant, name: names.get(variant.key) ?? variant.name, favorite: favorite.get(variant.key) ?? variant.favorite, ...(execute.has(variant.key) ? { executeOnSelect: execute.get(variant.key) } : {}) }))
  const fixedFavorites = { ...favorites.value }
  for (const [key, value] of favorite) {
    if (!userVariants.value.has(key))
      fixedFavorites[key] = value
  }
  const requestedDefault = typeof def === 'string' ? def : collection.value.defaultKey
  persist({
    variants,
    ...(requestedDefault && requestedDefault !== standardKey && (variants.some(variant => variant.key === requestedDefault) || selectionVariantMap.value.has(requestedDefault)) ? { defaultKey: requestedDefault } : {}),
    standardExecuteOnSelect: execute.get(standardKey) ?? collection.value.standardExecuteOnSelect,
    ...(Object.keys(fixedFavorites).length ? { favorites: fixedFavorites } : {}),
  })
  if (removed.has(selectedKey.value))
    select(standardKey)
}

defineExpose({
  getCurrentVariantKey: () => selectedKey.value,
  setCurrentVariantKey: (key: string) => select(key),
  getDefaultVariantKey: () => defaultKey.value,
  isModified: () => modified.value,
  getVariants: () => items.value,
})
</script>

<template>
  <div :id="`${filterBarId}-variant`" class="sapUiCompVarMngmt" style="max-width: 100%">
    <Ui5VariantManagement
      :id="`${filterBarId}-variant-vm`"
      :items="items"
      :selected-key="selectedKey"
      :default-key="defaultKey"
      :modified="modified"
      :support-public="false"
      :_standard-key="standardKey"
      max-width="100%"
      support-default
      support-favorites
      support-apply-automatically
      :show-save-as="writable"
      @select="select($event.parameters.key as string)"
      @save="onSave"
      @manage="onManage"
    />
  </div>
</template>
