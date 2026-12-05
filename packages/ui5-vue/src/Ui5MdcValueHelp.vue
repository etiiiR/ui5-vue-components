<script setup lang="ts" generic="Value">
import type { ODataControlDescriptor } from '@ui5-vue/odata/controlMetadata'
import type { ODataContext } from '@ui5-vue/odata/model'
import type { Ui5MdcPagedValueHelpDelegate, Ui5MdcValueHelpDelegate, Ui5MdcValueHelpOption, Ui5MdcValueHelpPage } from './ui5MdcField'
import { useUi5LocaleLanguage } from '@ui5-vue/core/ui5Locale'
import { computed, shallowRef, watch } from 'vue'
import Ui5Button from './Ui5Button.vue'
import Ui5MessageStrip from './Ui5MessageStrip.vue'
import { getUi5SapMMessage } from './ui5ObjectStatusLocale'
import Ui5SelectDialog from './Ui5SelectDialog.vue'

const props = defineProps<{
  title: string
  options?: readonly Ui5MdcValueHelpOption<Value>[]
  selectedKeys?: string[]
  multiple?: boolean
  field?: ODataControlDescriptor
  context?: ODataContext
  delegate?: Ui5MdcValueHelpDelegate<Value> | Ui5MdcPagedValueHelpDelegate<Value>
}>()
const emit = defineEmits<{
  select: [values: Value[]]
  search: [query: string]
  error: [error: unknown]
}>()
const open = defineModel<boolean>('open', { required: true })
const language = useUi5LocaleLanguage()
const moreText = computed(() => {
  const base = language.value.toLowerCase().split(/[-_]/)[0]
  if (base === 'ka')
    return 'მეტი'
  if (base === 'uz')
    return 'Koʻproq'
  return getUi5SapMMessage(language.value, 'LOAD_MORE_DATA')
})
const searchRequest = shallowRef({ query: '' })
const options = shallowRef<readonly Ui5MdcValueHelpOption<Value>[]>([])
const loading = shallowRef(false)
const loadError = shallowRef('')
const draftKeys = shallowRef<string[]>(props.selectedKeys ?? [])
const pageRequest = shallowRef<{ signal: AbortSignal, next: NonNullable<Ui5MdcValueHelpPage<Value>['next']> }>()
const optionCache = new Map<string, Ui5MdcValueHelpOption<Value>>()
const currentOptions = computed(() => props.options ?? options.value)
const paged = computed(() => !props.options && !!props.delegate && 'fetchPage' in props.delegate)
function resetDraft() {
  draftKeys.value = props.selectedKeys ?? []
  optionCache.clear()
}
watch(open, (value) => {
  if (value) {
    resetDraft()
  }
  else {
    searchRequest.value = { query: '' }
  }
})
watch([() => props.delegate, () => props.field, () => props.context, () => props.context?.getPath()], resetDraft)
watch(() => props.selectedKeys, (value, previous) => {
  // A parent render during dialog close can recreate the same keys before confirm fires.
  const keys = value ?? []
  if (keys.length !== (previous?.length ?? 0) || keys.some((key, index) => key !== previous?.[index]))
    draftKeys.value = keys
})
watch(() => [open.value, searchRequest.value, props.options, props.delegate, props.field, props.context, props.context?.getPath()] as const, async ([isOpen, { query }, manual, delegate, field, context], _, cleanup) => {
  loading.value = false
  pageRequest.value = undefined
  loadError.value = ''
  if (!isOpen)
    return
  options.value = []
  if (manual || !delegate)
    return
  const request = new AbortController()
  cleanup(() => request.abort())
  loading.value = true
  try {
    const args = { query, field, context, signal: request.signal }
    if ('fetchPage' in delegate) {
      const result = await delegate.fetchPage(args)
      if (!request.signal.aborted)
        acceptPage(result, request.signal)
    }
    else {
      const result = await delegate.fetchOptions(args)
      if (!request.signal.aborted)
        options.value = result
    }
  }
  catch (cause) {
    if (!request.signal.aborted)
      reportError(cause)
  }
  finally {
    if (!request.signal.aborted)
      loading.value = false
  }
}, { immediate: true })

function reportError(cause: unknown) {
  loadError.value = cause instanceof Error ? cause.message : String(cause)
  emit('error', cause)
}

function acceptPage(page: Ui5MdcValueHelpPage<Value>, signal: AbortSignal) {
  const visible = new Map(options.value.map(option => [option.key, option]))
  for (const option of page.options) {
    visible.set(option.key, option)
    optionCache.set(option.key, option)
  }
  options.value = [...visible.values()]
  pageRequest.value = page.next ? { signal, next: page.next } : undefined
}

async function loadMore() {
  const request = pageRequest.value
  if (!request || request.signal.aborted || loading.value)
    return
  loadError.value = ''
  loading.value = true
  try {
    const page = await request.next()
    if (!request.signal.aborted)
      acceptPage(page, request.signal)
  }
  catch (cause) {
    if (!request.signal.aborted)
      reportError(cause)
  }
  finally {
    if (!request.signal.aborted)
      loading.value = false
  }
}
const items = computed(() => currentOptions.value.map(option => ({
  id: option.key,
  title: option.label,
  description: option.description,
})))
function select(keys: string[]) {
  const options = paged.value ? optionCache : new Map(currentOptions.value.map(option => [option.key, option]))
  emit('select', keys.flatMap((key) => {
    const option = options.get(key)
    return option ? [option.value] : []
  }))
}

function search(value: string) {
  searchRequest.value = { query: value }
  emit('search', value)
}

function confirm(keys: string[]) {
  select(keys)
  open.value = false
}
</script>

<template>
  <slot :open="open" :options="currentOptions" :selected-keys="selectedKeys" :loading="loading" :has-more="!!pageRequest" :error="loadError" :load-more="loadMore" :confirm="confirm" :close="() => open = false" :search="search">
    <Ui5SelectDialog
      v-model:open="open"
      :title="title"
      :items="items"
      :selected-keys="paged ? draftKeys : selectedKeys"
      :multi-select="multiple"
      :external-search="paged"
      @update:selected-keys="draftKeys = $event"
      @confirm="select(paged ? draftKeys : $event.parameters.selectedItems.map(item => item.id))"
      @search="search($event.parameters.value)"
      @live-change="paged && search($event.parameters.value)"
    >
      <template #afterItems>
        <Ui5MessageStrip v-if="loadError" :text="loadError" type="Error" show-icon />
        <Ui5Button v-if="pageRequest" class="sapUiTinyMargin" :text="moreText" type="Transparent" :enabled="!loading" @press="loadMore" />
      </template>
    </Ui5SelectDialog>
  </slot>
</template>
