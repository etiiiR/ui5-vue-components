<script setup lang="ts">
import type { Component } from 'vue'
import type { Ui5ActionDefinition, Ui5CardActionEvent, Ui5CardBlockingMessage, Ui5CardDataMode, Ui5CardDataRequest, Ui5CardDataSection, Ui5CardExtension, Ui5CardInterface, Ui5CardManifest, Ui5CardModels, Ui5CardPreviewMode, Ui5Host } from './ui5IntegrationCard'
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, useTemplateRef, watch } from 'vue'
import Ui5IntegrationCardActionStrip from './internal/Ui5IntegrationCardActionStrip.vue'
import Ui5IntegrationCardPlaceholder from './internal/Ui5IntegrationCardPlaceholder.vue'
import Ui5Button from './Ui5Button.vue'
import Ui5Dialog from './Ui5Dialog.vue'
import Ui5FCard from './Ui5FCard.vue'
import Ui5FCardHeader from './Ui5FCardHeader.vue'
import Ui5FCardNumericHeader from './Ui5FCardNumericHeader.vue'
import Ui5Input from './Ui5Input.vue'
import { createUi5CardDataService, dispatchUi5CardAction, getUi5CardValue, resolveUi5CardBinding, ui5CardBlockingMessage } from './ui5IntegrationCard'
import Ui5IntegrationCardContent from './Ui5IntegrationCardContent.vue'
import { isUi5IntegrationCardManifest, selectUi5ManifestAction, ui5CardActionStripItems } from './ui5IntegrationCardManifestActions'
import { useUi5LocalBusyIndicatorTexts } from './ui5LocalBusyIndicatorMessages'
import Ui5PagingButton from './Ui5PagingButton.vue'
import Ui5Select from './Ui5Select.vue'
import { useUi5CardPagination } from './useUi5CardPagination'
import { useUi5ViewActivation } from './useUi5ViewActivation'

type ChildCardDefinitions = NonNullable<NonNullable<Ui5CardManifest['sap.card']['configuration']>['childCards']>
interface ChildCardContext {
  rootDefinitions?: ChildCardDefinitions
  rootBaseUrl?: string
  models: Record<string, unknown>
  close: () => void
}
interface OpenChildCard {
  manifest: Ui5CardManifest
  baseUrl?: string
  parameters: Record<string, unknown>
  context: ChildCardContext
  width: string
}

const props = withDefaults(defineProps<{
  id?: string
  manifest: Ui5CardManifest
  parameters?: Record<string, unknown>
  host?: Ui5Host | null
  extension?: Ui5CardExtension | null
  components?: Readonly<Record<string, Component>>
  baseUrl?: string
  dataMode?: Ui5CardDataMode
  previewMode?: Ui5CardPreviewMode
  width?: string
  height?: string
  childCardContext?: ChildCardContext
}>(), { dataMode: 'Active', previewMode: 'Off' })
const emit = defineEmits<{
  action: [event: Ui5CardActionEvent]
  ready: []
  error: [message: Ui5CardBlockingMessage]
}>()

const element = useTemplateRef('element')
const inView = ref(false)
let observer: IntersectionObserver | undefined
onMounted(() => {
  if (typeof IntersectionObserver === 'undefined' || !element.value) {
    inView.value = true
    return
  }
  observer = new IntersectionObserver((entries) => {
    if (entries.some(entry => entry.isIntersecting)) {
      inView.value = true
      observer?.disconnect()
    }
  })
  observer.observe(element.value)
})
onBeforeUnmount(() => observer?.disconnect())

const active = computed(() => props.dataMode === 'Active' || (props.dataMode === 'Auto' && inView.value))
const configuration = computed(() => props.manifest['sap.card'].configuration)
const parameters = computed(() => ({
  ...Object.fromEntries(Object.entries(configuration.value?.parameters ?? {}).map(([key, item]) => [key, item.value])),
  ...props.parameters,
}))
const filters = ref<Record<string, { value?: unknown }>>({})
const filterDefinitions = computed(() => Object.entries(configuration.value?.filters ?? {}).map(([key, value]) => ({ key, config: record(value) })))
watch(filterDefinitions, value => filters.value = Object.fromEntries(value.map(({ key, config }) => [key, { value: config.value }])), { immediate: true })

const headerData = shallowRef<unknown>()
const contentData = shallowRef<unknown>()
const loading = ref(false)
const contentReady = ref(false)
/** The header's data arrived; the header does not wait for the content and footer data. */
const headerReady = ref(false)
/** `sap.card/configuration/loadingPlaceholders/delay`: the placeholders stay still that long (`sapFCardLoadingDelayed`). */
const loadingDelayed = ref(false)
const blockingMessage = shallowRef<Ui5CardBlockingMessage | null>(null)
const refresh = ref(0)
const card: Ui5CardInterface = {
  getManifest: () => props.manifest,
  getParameters: () => ({ ...parameters.value }),
  refreshData: () => { refresh.value++ },
}
defineExpose(card)

const service = computed(() => createUi5CardDataService({
  card,
  host: props.host,
  extension: props.extension,
  parameters: parameters.value,
  destinations: configuration.value?.destinations,
  baseUrl: props.baseUrl,
}))
const manifestCard = computed(() => props.manifest['sap.card'])
const rawHeader = computed(() => record(manifestCard.value.header))
const rawContent = computed(() => record(manifestCard.value.content))
const dataSection = (value: unknown) => record(value) as Ui5CardDataSection
const rawFooter = computed(() => record(manifestCard.value.footer))
const sections = computed(() => [manifestCard.value.data ?? {}, dataSection(rawHeader.value.data), dataSection(rawContent.value.data), dataSection(rawFooter.value.data)])
const footerData = shallowRef<unknown>()
const baseModels = computed<Ui5CardModels>(() => ({
  ...props.childCardContext?.models,
  parameters: Object.fromEntries(Object.entries(parameters.value).map(([key, value]) => [key, { value }])),
  filters: filters.value,
}))
const pagination = useUi5CardPagination({
  definition: () => record(rawFooter.value.paginator),
  data: () => contentData.value ?? rawContent.value.items,
  models: () => baseModels.value,
  formatters: () => props.extension?.formatters,
  remoteEnabled: () => props.previewMode === 'Off',
})
const { displayData, pageIndex, pageCount } = pagination
const models = computed<Ui5CardModels>(() => ({ ...baseModels.value, paginator: pagination.model.value }))
watch([() => props.manifest, parameters, filters], pagination.reset, { flush: 'sync' })
/** An Adaptive Card can load its descriptor from `content.request.url`; the loaded properties override the inline ones. */
const adaptiveDescriptorUrl = computed(() => manifestCard.value.type === 'AdaptiveCard' ? text(record(rawContent.value.request).url) : '')
const adaptiveDescriptor = shallowRef<Record<string, unknown>>()
const contentConfig = computed(() => adaptiveDescriptor.value ? { ...rawContent.value, ...adaptiveDescriptor.value } : rawContent.value)
const busyTexts = useUi5LocalBusyIndicatorTexts()
/** The content configuration for its placeholder: parameters and filters resolve, data bindings stay empty. */
const placeholderContent = computed(() => record(resolveUi5CardBinding(contentConfig.value, models.value, props.extension?.formatters)))
/** Card#getContentMinItems: `minItems`, else the page size (`maxItems` or the paginator). */
const placeholderItems = computed(() => {
  const value = (raw: unknown) => {
    const number = Number.parseInt(String(raw ?? ''), 10)
    return Number.isNaN(number) ? null : number
  }
  return value(placeholderContent.value.minItems) ?? (pagination.pageSize.value || value(placeholderContent.value.maxItems) || null)
})
const header = computed(() => {
  const { actions: _actions, ...settings } = rawHeader.value
  return record(resolveUi5CardBinding(settings, { ...models.value, data: headerData.value }, props.extension?.formatters))
})
const main = computed(() => record(header.value.mainIndicator))
/** A binding to the card's data (`{path}` or `${path}` in an expression); parameter, filter and i18n bindings resolve at once. */
const dataBinding = /\{(?![{=])[^{}>]*\}|\$\{[^{}>]*\}/
function dataBound(value: unknown) {
  return typeof value === 'string' && dataBinding.test(value)
}
/** Header parts that wait for data: BaseHeaderRenderer marks them `sapFCardHeaderItemBinded` and they shimmer while loading. */
const headerBound = computed(() => {
  const raw = rawHeader.value
  const indicator = record(raw.mainIndicator)
  return {
    title: dataBound(raw.title),
    subtitle: dataBound(raw.subTitle) || dataBound(raw.unitOfMeasurement),
    statusText: dataBound(record(raw.status).text),
    icon: dataBound(record(raw.icon).src),
    number: ['number', 'unit', 'trend', 'state'].some(key => dataBound(indicator[key])),
    details: dataBound(raw.details),
  }
})
const headerLoading = computed(() => loading.value && !headerReady.value)
const headerAction = computed(() => selectUi5ManifestAction(rawHeader.value.actions, { ...models.value, data: headerData.value }, props.extension?.formatters))
const footerVisible = computed(() => resolveUi5CardBinding(rawFooter.value.visible, { ...models.value, data: footerData.value }) !== false)
const footerSeparator = computed(() => Boolean(props.childCardContext) || resolveUi5CardBinding(rawFooter.value.showSeparator, { ...models.value, data: footerData.value }) === true)
const footerItems = computed(() => ui5CardActionStripItems(rawFooter.value.actionsStrip, { ...models.value, data: footerData.value }, props.extension?.formatters))
const childCloseVisible = computed(() => Boolean(props.childCardContext) && resolveUi5CardBinding(record(rawFooter.value.closeButton).visible, { ...models.value, data: footerData.value }) !== false)
function dispatchHeader() {
  if (active.value && props.previewMode === 'Off' && headerAction.value)
    dispatch(headerAction.value)
}
const icon = computed(() => record(header.value.icon))
const interval = computed(() => Math.min(...sections.value.flatMap(section => section.updateInterval && section.updateInterval > 0 ? [section.updateInterval] : [])))
const parsedActions = computed(() => [...(props.host?.actions ?? []), ...(props.extension?.actions ?? [])].filter(action => action.visible !== false))
const actionMenu = ref(false)
const submitting = ref(false)
const actionError = shallowRef<Ui5CardBlockingMessage | null>(null)
let submission: AbortController | undefined
const childCard = shallowRef<OpenChildCard | null>(null)
const childOpen = ref(false)
let childRequest: AbortController | undefined

function closeChildCard() {
  childOpen.value = false
}
function resetChildCard() {
  childRequest?.abort()
  childRequest = undefined
  childOpen.value = false
  childCard.value = null
}
watch(() => [props.manifest, props.dataMode, props.previewMode] as const, resetChildCard)
onBeforeUnmount(resetChildCard)

async function showChildCard(values: Record<string, unknown>) {
  const key = text(values.childCardKey)
  const own = configuration.value?.childCards
  const inherited = props.childCardContext?.rootDefinitions
  const ownDefinition = Boolean(key && own && Object.hasOwn(own, key))
  const definition = ownDefinition ? own?.[key] : inherited && key && Object.hasOwn(inherited, key) ? inherited[key] : undefined
  const source = key ? definition?.manifest : values.manifest
  const parentBaseUrl = key && !ownDefinition ? props.childCardContext?.rootBaseUrl ?? props.baseUrl : props.baseUrl
  const configuredBaseUrl = definition?.baseUrl ?? text(values.baseUrl)
  childRequest?.abort()
  const controller = new AbortController()
  childRequest = controller
  actionError.value = null
  try {
    let manifest = source
    let baseUrl = configuredBaseUrl ? safeUi5CardUrl(configuredBaseUrl, parentBaseUrl) : parentBaseUrl
    if (typeof source === 'string') {
      const url = safeUi5CardUrl(source, parentBaseUrl)
      if (!url)
        throw new Error('Invalid child card manifest URL.')
      manifest = await service.value.request({ url }, controller.signal)
      baseUrl = url
    }
    if (controller.signal.aborted)
      return
    if (!isUi5IntegrationCardManifest(manifest))
      throw new Error('Invalid child card manifest.')
    childCard.value = {
      manifest,
      baseUrl,
      parameters: record(values.parameters),
      width: text(values.width) || '32rem',
      context: {
        rootDefinitions: props.childCardContext ? inherited : own,
        rootBaseUrl: props.childCardContext ? props.childCardContext.rootBaseUrl : props.baseUrl,
        models: record(values.data),
        close: closeChildCard,
      },
    }
    childOpen.value = true
  }
  catch (error: unknown) {
    if (!controller.signal.aborted) {
      actionError.value = ui5CardBlockingMessage(error, props.extension)
      if (actionError.value)
        emit('error', actionError.value)
    }
  }
  finally {
    if (childRequest === controller)
      childRequest = undefined
  }
}
function cancelSubmission() {
  submission?.abort()
  submission = undefined
  submitting.value = false
  actionError.value = null
}
watch(() => [props.manifest, props.dataMode, props.previewMode] as const, cancelSubmission)
onBeforeUnmount(cancelSubmission)

async function submit(event: Ui5CardActionEvent) {
  const handler = configuration.value?.actionHandlers?.submit
  if (!handler || submitting.value || !active.value || props.previewMode !== 'Off')
    return
  const controller = new AbortController()
  submission = controller
  submitting.value = true
  actionError.value = null
  const form = { ...event.parameters, ...event.formData }
  try {
    const request = resolveUi5CardBinding(handler, { ...models.value, data: contentData.value, form }, props.extension?.formatters) as Ui5CardDataRequest
    const contentType = Object.entries(request.headers ?? {}).find(([name]) => name.toLowerCase() === 'content-type')?.[1]
    await service.value.request({
      ...request,
      parameters: request.parameters ?? (request.body === undefined ? form : undefined),
      parameterEncoding: contentType?.toLowerCase().includes('application/json') ? 'json' : 'form',
    }, controller.signal)
  }
  catch (error: unknown) {
    if (!controller.signal.aborted) {
      actionError.value = ui5CardBlockingMessage(error, props.extension)
      if (actionError.value)
        emit('error', actionError.value)
    }
  }
  finally {
    if (submission === controller)
      submitting.value = false
  }
}

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {}
}

function text(value: unknown): string {
  return typeof value === 'string' || typeof value === 'number' ? String(value) : ''
}

function setFilter(key: string, value: string) {
  filters.value = { ...filters.value, [key]: { value } }
  props.host?.onCardConfigurationChange?.({ card, changes: { filters: { [key]: { value } } } })
}

let initializedManifest: Ui5CardManifest | undefined
let refreshTimer: ReturnType<typeof setTimeout> | undefined
let lastLoaded = 0
// In a view the router keeps alive, the update interval pauses while the view is hidden; coming back refreshes the
// data in the background once the interval has passed, and the content shown stays until the new data arrives.
const viewActivation = useUi5ViewActivation({
  onDeactivated: () => clearTimeout(refreshTimer),
  onReactivated: () => {
    if (props.previewMode !== 'Off' || !Number.isFinite(interval.value) || !lastLoaded)
      return
    const remaining = interval.value * 1000 - (Date.now() - lastLoaded)
    clearTimeout(refreshTimer)
    if (remaining <= 0)
      card.refreshData()
    else
      refreshTimer = setTimeout(card.refreshData, remaining)
  },
})
onBeforeUnmount(() => clearTimeout(refreshTimer))
watch(
  [active, () => props.previewMode, () => props.manifest, service, refresh, filters, pagination.requestedIndex, pagination.requestedSize],
  async ([enabled, mode, manifest, loader, _refresh, _filters, index], _, onCleanup) => {
    const controller = new AbortController()
    let delayTimer: ReturnType<typeof setTimeout> | undefined
    onCleanup(() => {
      controller.abort()
      clearTimeout(refreshTimer)
      clearTimeout(delayTimer)
      loadingDelayed.value = false
    })
    if (!enabled || mode === 'Abstract') {
      loading.value = false
      return
    }
    if (initializedManifest !== manifest) {
      contentReady.value = false
      headerReady.value = false
      headerData.value = undefined
      contentData.value = undefined
      footerData.value = undefined
      adaptiveDescriptor.value = undefined
    }
    loading.value = true
    blockingMessage.value = null
    // Card#_applyLoadingDelay: once, while the card has not shown its content yet.
    const delay = Number.parseInt(String(record(configuration.value?.loadingPlaceholders).delay ?? ''), 10)
    if (!contentReady.value && delay > 0) {
      loadingDelayed.value = true
      delayTimer = setTimeout(() => {
        loadingDelayed.value = false
      }, delay)
    }
    const requestModels = models.value
    const [root = {}, head = {}, body = {}, foot = {}] = sections.value
    async function load(section: Ui5CardDataSection, parent?: unknown) {
      if (mode === 'MockData' && section.mockData !== undefined)
        return { data: section.mockData, source: section.mockData }
      let source = mode === 'MockData' ? parent ?? section.json : parent
      let path = section.path
      if (mode !== 'MockData' && (section.request || section.json !== undefined || section.extension)) {
        const { path: resolvedPath, ...resolved } = resolveUi5CardBinding(section, requestModels, props.extension?.formatters) as Ui5CardDataSection
        path = resolvedPath
        source = await loader.load(resolved, controller.signal)
      }
      return { data: path ? getUi5CardValue(source, path) : source, source }
    }
    try {
      if (initializedManifest !== manifest)
        await props.extension?.loadDependencies?.()
      if (controller.signal.aborted)
        return
      // Like AdaptiveContent, a descriptor that cannot be loaded leaves the content as configured.
      const descriptorUrl = adaptiveDescriptorUrl.value
      const descriptor = descriptorUrl ? loader.request({ url: descriptorUrl }, controller.signal).catch(() => undefined) : Promise.resolve(undefined)
      const rootResult = await load(root, requestModels.data)
      if (controller.signal.aborted)
        return
      // The header shows its data as soon as it has it; content and footer (which may carry the paginator's count) follow.
      const header = load(head, rootResult.data).then((nextHeader) => {
        if (!controller.signal.aborted) {
          headerData.value = nextHeader.data
          headerReady.value = true
        }
      })
      header.catch(() => {})
      const [nextContent, nextFooter, nextDescriptor] = await Promise.all([load(body, rootResult.data), load(foot, rootResult.data), descriptor])
      if (controller.signal.aborted || !pagination.acceptResponse([nextFooter.data, nextFooter.source, nextContent.source, rootResult.source], index))
        return
      contentData.value = nextContent.data
      adaptiveDescriptor.value = descriptorUrl && nextDescriptor && typeof nextDescriptor === 'object' ? record(nextDescriptor) : undefined
      footerData.value = nextFooter.data
      contentReady.value = true
      lastLoaded = Date.now()
      await header
      if (controller.signal.aborted)
        return
      if (initializedManifest !== manifest) {
        initializedManifest = manifest
        props.host?.onCardInitialized?.({ card })
        props.extension?.onCardReady?.()
        emit('ready')
      }
      props.host?.onCardStateChanged?.({ card })
    }
    catch (error: unknown) {
      if (!controller.signal.aborted) {
        blockingMessage.value = ui5CardBlockingMessage(error, props.extension)
        if (blockingMessage.value)
          emit('error', blockingMessage.value)
      }
    }
    finally {
      if (!controller.signal.aborted) {
        loading.value = false
        if (mode === 'Off' && Number.isFinite(interval.value) && viewActivation.active.value)
          refreshTimer = setTimeout(card.refreshData, interval.value * 1000)
      }
    }
  },
  { immediate: true },
)

function dispatch(config: Ui5ActionDefinition) {
  if (!active.value || props.previewMode !== 'Off' || config.enabled === false || config.visible === false)
    return
  let prevented = false
  const event: Ui5CardActionEvent = {
    card,
    actionConfig: record(config),
    parameters: config.parameters ?? {},
    formData: config.formData,
    type: config.type ?? 'Custom',
    preventDefault: () => { prevented = true },
  }
  emit('action', event)
  if (prevented || !dispatchUi5CardAction(event, { host: props.host, extension: props.extension }))
    return
  config.onPress?.()
  if (event.type === 'Submit')
    void submit(event)
  else if (event.type === 'ShowCard')
    void showChildCard(event.parameters)
  else if (event.type === 'HideCard')
    props.childCardContext?.close()
  const url = safeUi5CardUrl(event.parameters.url)
  if (event.type === 'Navigation' && url)
    window.open(url, event.parameters.target === '_self' ? '_self' : '_blank', 'noopener,noreferrer')
  actionMenu.value = false
}

function safeUi5CardUrl(value: unknown, baseUrl = props.baseUrl) {
  if (typeof value !== 'string' || !value || typeof document === 'undefined')
    return undefined
  try {
    const url = new URL(value, new URL(baseUrl ?? document.baseURI, document.baseURI))
    return (url.protocol === 'https:' || url.protocol === 'http:') ? url.href : undefined
  }
  catch {
    return undefined
  }
}
</script>

<template>
  <div ref="element" class="ui5-integration-card">
    <Ui5FCard :id="id" :width="width" :height="height" :aria-busy="loading || submitting" :class="{ sapFCardLoadingDelayed: loadingDelayed }">
      <template #header>
        <Ui5FCardNumericHeader
          v-if="header.type === 'Numeric'"
          :title="text(header.title)"
          :subtitle="text(header.subTitle)"
          :unit-of-measurement="text(header.unitOfMeasurement)"
          :number="text(main.number)"
          :scale="text(main.unit)"
          :details="text(header.details)"
          :status-text="text(record(header.status).text)"
          :interactive="Boolean(headerAction) && active && previewMode === 'Off'"
          :action-opens-dialog="headerAction?.type === 'ShowCard'"
          :loading="headerLoading"
          :bound="headerBound"
          @press="dispatchHeader"
        />
        <Ui5FCardHeader
          v-else
          :title="text(header.title) || (headerLoading && headerBound.title ? '' : manifest['sap.app'].title)"
          :subtitle="text(header.subTitle)"
          :icon-src="safeUi5CardUrl(icon.src) || (typeof icon.src === 'string' && icon.src.startsWith('sap-icon://') ? icon.src : undefined)"
          :icon-initials="text(icon.initials)"
          :status-text="text(record(header.status).text)"
          :interactive="Boolean(headerAction) && active && previewMode === 'Off'"
          :action-opens-dialog="headerAction?.type === 'ShowCard'"
          :loading="headerLoading"
          :bound="headerBound"
          @press="dispatchHeader"
        />
      </template>
      <div v-if="parsedActions.length && previewMode === 'Off'" class="ui5-integration-card-actions">
        <Ui5Button icon="sap-icon://overflow" tooltip="Card actions" :aria-expanded="actionMenu" @press="actionMenu = !actionMenu" />
        <ul v-if="actionMenu">
          <li v-for="(action, index) in parsedActions" :key="index">
            <Ui5Button :text="action.text" :icon="action.icon" :enabled="action.enabled !== false" @press="dispatch(action)" />
          </li>
        </ul>
      </div>
      <div v-if="filterDefinitions.length && previewMode === 'Off'" class="ui5-integration-card-filters">
        <template v-for="{ key, config } in filterDefinitions" :key="key">
          <Ui5Select
            v-if="Array.isArray(record(config.items).data)"
            :aria-label="text(config.label) || key"
            :model-value="text(filters[key]?.value)"
            :items="(record(config.items).data as unknown[]).map(item => ({ key: text(record(item).key), text: text(record(item).text) }))"
            @update:model-value="value => setFilter(key, value)"
          />
          <Ui5Input
            v-else
            :aria-label="text(config.label) || key"
            :model-value="text(filters[key]?.value)"
            @update:model-value="value => setFilter(key, String(value))"
          />
        </template>
      </div>
      <p v-if="actionError" role="alert">
        {{ actionError.title }} {{ actionError.description }}
      </p>
      <Ui5IntegrationCardPlaceholder
        v-if="loading && !contentReady"
        :type="manifestCard.type"
        :content="placeholderContent"
        :min-items="placeholderItems"
        :busy-text="busyTexts.valueText.value"
      />
      <div v-else-if="previewMode === 'Abstract'" class="ui5-integration-card-preview" aria-label="Card preview" role="img">
        <span /><span /><span />
      </div>
      <p v-else-if="blockingMessage" role="alert">
        {{ blockingMessage.title }} {{ blockingMessage.description }}
      </p>
      <template v-else-if="active">
        <slot :type="manifestCard.type" :content="contentConfig" :data="displayData">
          <Ui5IntegrationCardContent
            :type="manifestCard.type"
            :content="contentConfig"
            :data="displayData"
            :models="models"
            :formatters="extension?.formatters"
            :components="components"
            :actions-enabled="previewMode === 'Off'"
            :base-url="baseUrl"
            :markdown="configuration?.enableMarkdown === true"
            @action="previewMode === 'Off' && dispatch($event)"
          />
        </slot>
      </template>
      <footer v-if="active && previewMode === 'Off' && ((footerVisible && (footerItems.length || pageCount > 1)) || childCloseVisible)" class="ui5-integration-card-footer" :class="{ 'ui5-integration-card-footer-separator': footerSeparator }">
        <Ui5IntegrationCardActionStrip v-if="footerVisible && footerItems.length" :items="footerItems" @action="dispatch" />
        <div v-if="footerVisible && pageCount > 1" class="ui5-integration-card-paginator">
          <span role="status" aria-live="polite">{{ pageIndex + 1 }} / {{ pageCount }}</span>
          <Ui5PagingButton :count="pageCount" :position="pageIndex + 1" @position-change="pagination.goTo($event.parameters.newPosition - 1)" />
        </div>
        <Ui5Button v-if="childCloseVisible" text="Close" @press="dispatch({ type: 'HideCard' })" />
      </footer>
    </Ui5FCard>
    <Ui5Dialog
      v-if="childCard"
      :open="childOpen"
      :title="childCard.manifest['sap.app'].title || 'Card details'"
      :content-width="childCard.width"
      resizable
      stretch-on-phone
      @update:open="childOpen = $event"
      @after-close="!childOpen && (childCard = null)"
    >
      <Ui5IntegrationCard
        :key="childCard.manifest['sap.app'].id"
        :manifest="childCard.manifest"
        :parameters="childCard.parameters"
        :base-url="childCard.baseUrl"
        :components="components"
        :host="host"
        :child-card-context="childCard.context"
      />
    </Ui5Dialog>
  </div>
</template>

<style scoped>
/* In a grid or flex layout the card keeps its track width; long unwrapped content is cut off inside it. */
.ui5-integration-card {
  min-inline-size: 0;
}
.ui5-integration-card-actions,
.ui5-integration-card-filters {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.5rem;
  padding-inline: 1rem;
}
.ui5-integration-card-footer {
  display: flex;
  align-items: center;
  justify-content: end;
  min-inline-size: 0;
  padding-inline: 0.75rem;
}
.ui5-integration-card-paginator {
  display: flex;
  flex: none;
  align-items: center;
  gap: 0.375rem;
}
.ui5-integration-card-footer > .ui5-integration-card-strip {
  flex: 1;
}
.ui5-integration-card-footer-separator {
  border-block-start: 1px solid var(--sapList_BorderColor);
}
.ui5-integration-card-preview {
  display: grid;
  gap: 0.5rem;
  padding: 1rem;
}
.ui5-integration-card-preview span {
  height: 0.75rem;
  border-radius: 0.25rem;
  background: var(--sapNeutralBackground, #e5e5e5);
}
.ui5-integration-card-preview span:last-child {
  width: 60%;
}
</style>
