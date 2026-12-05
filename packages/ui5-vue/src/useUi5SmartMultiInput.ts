import type { ODataControlDescriptor } from '@ui5-vue/odata/controlMetadata'
import type { ODataContext, ODataListBinding } from '@ui5-vue/odata/model'
import type { Ui5SmartMultiInputCreateEvent, Ui5SmartMultiInputProps, Ui5SmartMultiInputRemoveEvent, Ui5SmartMultiInputToken, Ui5SmartMultiInputTokenUpdate } from './ui5SmartMultiInput'
import { formatODataControlText, useODataControlMetadata } from '@ui5-vue/odata/controlMetadata'
import { computed, shallowRef, watch } from 'vue'
import { resolveUi5SmartFieldMetadata, resolveUi5V2Model } from './ui5SmartField'

export function useUi5SmartMultiInput(props: Ui5SmartMultiInputProps, callbacks: {
  create: (event: Ui5SmartMultiInputCreateEvent) => void
  remove: (event: Ui5SmartMultiInputRemoveEvent) => void
  hydrate: (tokens: Ui5SmartMultiInputToken[]) => void
  update: (tokens: Ui5SmartMultiInputToken[], change: Ui5SmartMultiInputTokenUpdate) => void
  error: (error: unknown) => void
}) {
  const model = computed(() => resolveUi5V2Model(props.model, props.context))
  const navigation = computed(() => props.context && props.property.includes('/') ? props.property.split('/').slice(0, -1).join('/') : '')
  const property = computed(() => navigation.value ? props.property.split('/').at(-1)! : props.property)
  const path = computed(() => {
    const context = props.context
    const parent = context?.getPath()
    if (navigation.value && parent && context?.isAddressable && context.isTransient() !== true)
      return `/${parent.replace(/^\/+/, '')}/${navigation.value}`
  })
  const { fields, loading: metadataLoading, error: metadataError } = useODataControlMetadata(() => {
    if (path.value && model.value)
      return { version: 2, model: model.value, path: path.value, properties: [property.value] }
    const metadata = resolveUi5SmartFieldMetadata(props)
    return metadata && { ...metadata, properties: [property.value] }
  })
  const field = computed(() => fields.value[0])
  const entries = shallowRef<ODataContext[]>([])
  const local = shallowRef<Ui5SmartMultiInputToken[]>([...(props.tokens ?? props.initialTokens ?? [])])
  const binding = shallowRef<ODataListBinding>()
  const failure = shallowRef<unknown>()
  const pending = shallowRef(false)
  const revision = shallowRef(0)
  let generation = 0
  watch(() => props.tokens, (value) => {
    if (value)
      local.value = [...value]
  })
  watch(metadataError, (value) => {
    if (value)
      callbacks.error(value)
  })

  function token(row: ODataContext, descriptor?: ODataControlDescriptor): Ui5SmartMultiInputToken | undefined {
    const value = row.getProperty(property.value)
    if (value == null)
      return
    return { key: String(value), value, text: formatODataControlText(descriptor, value, row) }
  }
  const tokens = computed(() => {
    void revision.value
    if (!path.value)
      return [...local.value]
    const byKey = new Map(entries.value.flatMap((row) => {
      const item = token(row, field.value)
      return item ? [[item.key, item] as const] : []
    }))
    return [...byKey.values()]
  })
  const busy = computed(() => pending.value || metadataLoading.value)
  const editable = computed(() => props.editable && props.enabled && !!field.value && (!field.value.readonly || !!path.value) && !field.value.hidden
    && (!navigation.value || !!path.value))

  async function read(list: ODataListBinding, size: number, current: number) {
    const rows: ODataContext[] = []
    while (!rows.length || list.hasMore.value) {
      if (current !== generation)
        break
      const page = await list.requestContexts(rows.length, size)
      if (!page.length)
        break
      rows.push(...page)
    }
    return rows
  }

  watch([model, path, () => props.pageSize], async ([service, collection, size], _, cleanup) => {
    const current = ++generation
    entries.value = []
    binding.value = undefined
    failure.value = undefined
    pending.value = Boolean(service && collection)
    if (!service || !collection)
      return
    const list = service.bindList(collection, { pageSize: size, countMode: 'Inline' })
    binding.value = list
    cleanup(() => {
      generation++
      list.destroy()
    })
    try {
      const rows = await read(list, size ?? 100, current)
      if (current === generation) {
        entries.value = rows
        callbacks.hydrate(tokens.value)
      }
    }
    catch (error) {
      if (current === generation) {
        failure.value = error
        callbacks.error(error)
      }
    }
    finally {
      if (current === generation)
        pending.value = false
    }
  }, { immediate: true })

  function publish(before: readonly Ui5SmartMultiInputToken[], after: Ui5SmartMultiInputToken[]) {
    const beforeKeys = new Set(before.map(item => item.key))
    const afterKeys = new Set(after.map(item => item.key))
    const addedTokens = after.filter(item => !beforeKeys.has(item.key))
    const removedTokens = before.filter(item => !afterKeys.has(item.key))
    if (addedTokens.length || removedTokens.length)
      callbacks.update(after, { addedTokens, removedTokens })
  }

  async function change(requestedAdds: readonly Ui5SmartMultiInputToken[], removedKeys: ReadonlySet<string>) {
    revision.value++
    if (!editable.value || busy.value)
      return
    const before = tokens.value
    const keys = new Set(before.map(item => item.key))
    const adds = requestedAdds.flatMap((item) => {
      if (keys.has(item.key))
        return []
      keys.add(item.key)
      const properties = { [property.value]: item.value }
      let canceled = false
      callbacks.create({ token: item, properties, preventDefault: () => canceled = true })
      return canceled ? [] : [{ token: item, properties }]
    })
    const removes = before.flatMap((item) => {
      if (!removedKeys.has(item.key))
        return []
      const contexts = entries.value.filter(row => token(row)?.key === item.key)
      let canceled = false
      for (const context of contexts.length ? contexts : [undefined])
        callbacks.remove({ token: item, context, preventDefault: () => canceled = true })
      return canceled ? [] : [{ token: item, contexts }]
    })
    if (!adds.length && !removes.length)
      return
    const list = binding.value
    const service = model.value
    const collection = path.value
    if (!list || !service || !collection) {
      const removed = new Set(removes.map(item => item.token.key))
      local.value = [...before.filter(item => !removed.has(item.key)), ...adds.map(item => item.token)]
      publish(before, local.value)
      return
    }

    const current = generation
    const options = { groupId: props.groupId }
    pending.value = true
    failure.value = undefined
    try {
      const results = await Promise.allSettled([
        ...removes.flatMap(({ contexts }) => contexts.map(context => context.delete(options))),
        ...adds.map(item => service.create(collection, item.properties, options)),
      ])
      if (current === generation) {
        for (const result of results) {
          if (result.status === 'rejected') {
            failure.value ??= result.reason
            callbacks.error(result.reason)
          }
        }
      }
    }
    catch (error) {
      if (current === generation) {
        failure.value = error
        callbacks.error(error)
      }
    }
    finally {
      if (current === generation) {
        try {
          await list.refresh()
          const rows = await read(list, props.pageSize ?? 100, current)
          if (current === generation) {
            entries.value = rows
            publish(before, tokens.value)
          }
        }
        catch (error) {
          if (current === generation) {
            failure.value ??= error
            callbacks.error(error)
          }
        }
        finally {
          if (current === generation)
            pending.value = false
        }
      }
    }
  }

  return { model, field, tokens, editable, busy, failure: computed(() => failure.value ?? metadataError.value), change }
}
