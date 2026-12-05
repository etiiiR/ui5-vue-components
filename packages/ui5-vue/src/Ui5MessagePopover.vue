<script setup lang="ts">
import type { Ui5MessagePopoverEvent, Ui5MessagePopoverProps, Ui5MessagePopoverPublicApi } from './ui5MessagePopover'
import type { Ui5MessageTypeFilter, Ui5MessageViewItem, Ui5MessageViewPublicApi } from './ui5MessageView'
import { useUi5LocaleLanguage } from '@ui5-vue/core/ui5Locale'
import { computed, getCurrentInstance, nextTick, ref, useId, watch } from 'vue'
import Ui5Button from './Ui5Button.vue'
import { withUi5ControlBase } from './ui5ControlBase'
import { isUi5PhoneDevice } from './ui5Device'
import { ui5MessagePopoverMetadata } from './ui5MessagePopoverMetadata'
import Ui5MessageView from './Ui5MessageView.vue'
import { defaultMessageViewDescriptionHandler } from './ui5MessageViewDefaults'
import { getUi5MessageViewMessage } from './ui5MessageViewMessages'
import Ui5ResponsivePopover from './Ui5ResponsivePopover.vue'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<Ui5MessagePopoverProps>(), {
  open: false,
  openBy: null,
  placement: 'Vertical',
  initiallyExpanded: true,
  groupItems: false,
  items: () => [],
  asyncURLHandler: null,
})
const emit = defineEmits<{
  'update:open': [value: boolean]
  'update:items': [items: Ui5MessagePopoverProps['items']]
  'beforeOpen': [event: Ui5MessagePopoverEvent]
  'afterOpen': [event: Ui5MessagePopoverEvent]
  'beforeClose': [event: Ui5MessagePopoverEvent]
  'afterClose': [event: Ui5MessagePopoverEvent]
  'itemSelect': [event: Ui5MessagePopoverEvent]
  'listSelect': [event: Ui5MessagePopoverEvent]
  'longtextLoaded': [event: Ui5MessagePopoverEvent]
  'urlValidated': [event: Ui5MessagePopoverEvent]
  'activeTitlePress': [event: Ui5MessagePopoverEvent]
}>()

const generatedId = useId()
const id = computed(() => props.id || `ui5-message-popover-${generatedId}`)
const open = ref(props.open)
const opener = ref<string | HTMLElement | null>(props.openBy)
const items = ref<Ui5MessageViewItem[]>([...props.items])
const messageTypeFilter = ref<Ui5MessageTypeFilter>('all')
const initiallyExpanded = ref(props.initiallyExpanded)
const placement = ref(props.placement)
const groupItems = ref(props.groupItems)
const asyncDescriptionHandler = ref<NonNullable<Ui5MessagePopoverProps['asyncDescriptionHandler']> | null>(props.asyncDescriptionHandler === undefined ? defaultMessageViewDescriptionHandler : props.asyncDescriptionHandler)
const asyncURLHandler = ref(props.asyncURLHandler)
const expanded = ref(props.initiallyExpanded || props.items.length === 1)
const phone = computed(() => typeof navigator !== 'undefined' && isUi5PhoneDevice(navigator.userAgent, navigator.platform, navigator.maxTouchPoints > 0))
const language = useUi5LocaleLanguage()
const closeLabel = computed(() => getUi5MessageViewMessage(language.value, 'MESSAGEPOPOVER_CLOSE'))
const toolbarOpener = ref(false)
const view = ref<Ui5MessageViewPublicApi | null>(null)
const responsivePopover = ref<InstanceType<typeof Ui5ResponsivePopover> | null>(null)
let api!: Ui5MessagePopoverPublicApi
watch(() => props.open, value => open.value = value)
watch(() => props.openBy, value => opener.value = value)
watch(() => props.items, value => items.value = [...value])
watch(() => props.initiallyExpanded, value => initiallyExpanded.value = value)
watch(() => props.placement, value => placement.value = value)
watch(() => props.groupItems, value => groupItems.value = value)
watch(() => props.asyncDescriptionHandler, value => asyncDescriptionHandler.value = value ?? null)
watch(() => props.asyncURLHandler, value => asyncURLHandler.value = value)

function onOpenState(value: boolean) {
  if (value && !open.value)
    prepareOpen()
  open.value = value
  emit('update:open', value)
}
function forward(eventName: Ui5MessagePopoverEvent['type'], event: unknown) {
  const original = event as { getParameters?: () => Readonly<Record<string, unknown>> }
  const parameters: Readonly<Record<string, unknown>> = Object.freeze(eventName.endsWith('Open') || eventName.endsWith('Close')
    ? { openBy: typeof opener.value === 'string' ? document.getElementById(opener.value) : opener.value }
    : { ...(original.getParameters?.() ?? event as Record<string, unknown>) })
  const forwarded: Ui5MessagePopoverEvent = {
    type: eventName,
    target: api,
    parameters,
    getId: () => eventName,
    getSource: () => api,
    getParameters: () => parameters,
    getParameter: name => parameters[name],
  }
  emit(eventName as never, forwarded as never)
}
function prepareOpen() {
  expanded.value = initiallyExpanded.value || items.value.length === 1
  const element = typeof opener.value === 'string' ? document.getElementById(opener.value) : opener.value
  toolbarOpener.value = Boolean(element?.closest('.sapMTB,.sapMBar'))
}
function onBeforeOpen(event: unknown) {
  prepareOpen()
  forward('beforeOpen', event)
}
function onAfterOpen(event: unknown) {
  void nextTick(() => view.value?.focus())
  forward('afterOpen', event)
}
function onAfterClose(event: unknown) {
  view.value?.navigateBack()
  forward('afterClose', event)
  const element = typeof opener.value === 'string' ? document.getElementById(opener.value) : opener.value
  void nextTick(() => element?.focus())
}
function openBy(target: string | HTMLElement) {
  opener.value = target
  prepareOpen()
  if (responsivePopover.value)
    responsivePopover.value.openBy(target)
  else
    onOpenState(true)
  return api
}
function close() {
  if (responsivePopover.value)
    responsivePopover.value.close()
  else
    onOpenState(false)
  return api
}
function toggle(target: string | HTMLElement) {
  return open.value ? close() : openBy(target)
}
function setMessageTypeFilter(value: Ui5MessageTypeFilter) {
  messageTypeFilter.value = value
  view.value?.setMessageTypeFilter(value)
  return api
}
function emitItems() {
  emit('update:items', [...items.value])
}
function onListSelect(event: unknown) {
  expanded.value = true
  forward('listSelect', event)
}

api = {
  getInitiallyExpanded: () => initiallyExpanded.value,
  setInitiallyExpanded: (value) => {
    initiallyExpanded.value = value
    return api
  },
  getPlacement: () => placement.value,
  setPlacement: (value) => {
    placement.value = value
    return api
  },
  getGroupItems: () => groupItems.value,
  setGroupItems: (value) => {
    groupItems.value = value
    return api
  },
  getAsyncDescriptionHandler: () => asyncDescriptionHandler.value,
  setAsyncDescriptionHandler: (value) => {
    asyncDescriptionHandler.value = value
    return api
  },
  getAsyncURLHandler: () => asyncURLHandler.value,
  setAsyncURLHandler: (value) => {
    asyncURLHandler.value = value
    return api
  },
  getId: () => id.value,
  getDomRef: () => responsivePopover.value?.getDomRef() ?? null,
  getMetadata: () => ui5MessagePopoverMetadata,
  isA: name => ui5MessagePopoverMetadata.isA(name),
  isOpen: () => open.value,
  openBy,
  close,
  toggle,
  navigateBack: () => {
    view.value?.navigateBack()
    return api
  },
  getItems: () => [...items.value],
  addItem: (item) => {
    items.value.push(item)
    emitItems()
    return api
  },
  insertItem: (item, index) => {
    items.value.splice(Math.max(0, Math.min(items.value.length, index)), 0, item)
    emitItems()
    return api
  },
  removeItem: (item) => {
    const index = typeof item === 'number' ? item : items.value.findIndex(entry => entry.id === (typeof item === 'string' ? item : item.id))
    if (index < 0 || index >= items.value.length)
      return null
    const removed = items.value.splice(index, 1)[0] ?? null
    emitItems()
    return removed
  },
  removeAllItems: () => {
    const removed = [...items.value]
    items.value = []
    emitItems()
    return removed
  },
  getMessageTypeFilter: () => messageTypeFilter.value,
  setMessageTypeFilter,
  getSelectedItem: () => view.value?.getSelectedItem() ?? null,
}
defineExpose(withUi5ControlBase(api, ui5MessagePopoverMetadata, { instance: getCurrentInstance() }))
</script>

<template>
  <Ui5ResponsivePopover
    v-bind="$attrs"
    :id="`${id}-messagePopover`"
    ref="responsivePopover"
    :open="open"
    :open-by="opener"
    :class="{ 'sapMMsgPopover-init': !expanded }"
    :placement="placement"
    :show-header="false"
    :show-close-button="false"
    content-width="27.5rem"
    :content-height="expanded ? '320px' : 'auto'"
    :show-arrow="!toolbarOpener"
    :resizable="toolbarOpener"
    :_aria-modal="false"
    :aria-labelled-by="[`${id}-messageView-HeadingDescr`]"
    :_auto-close="false"
    :horizontal-scrolling="false"
    :vertical-scrolling="false"
    :modal="false"
    class="sapMMsgPopover"
    @update:open="onOpenState"
    @before-open="onBeforeOpen"
    @after-open="onAfterOpen"
    @before-close="forward('beforeClose', $event)"
    @after-close="onAfterClose"
  >
    <Ui5MessageView
      :id="`${id}-messageView`"
      ref="view"
      :items="items"
      :group-items="groupItems"
      popover
      preserve-items-on-unmount
      :collapsed="!expanded"
      :message-type-filter="messageTypeFilter"
      :async-description-handler="asyncDescriptionHandler"
      :async-u-r-l-handler="asyncURLHandler ?? undefined"
      @update:items="items = $event; emitItems()"
      @update:message-type-filter="messageTypeFilter = $event"
      @list-select="onListSelect"
      @item-select="forward('itemSelect', $event)"
      @longtext-loaded="forward('longtextLoaded', $event)"
      @url-validated="forward('urlValidated', $event)"
      @active-title-press="phone && close(); forward('activeTitlePress', $event)"
      @on-close="close"
    >
      <template v-if="$slots.headerButton" #headerButton>
        <slot name="headerButton" />
      </template>
    </Ui5MessageView>
    <template v-if="phone" #beginButton>
      <Ui5Button :text="closeLabel" @press="close" />
    </template>
  </Ui5ResponsivePopover>
</template>

<style>
/* UI5 copies compact density onto its popup; inherited density uses the same icon metrics. */
.sapUiSizeCompact .sapMMsgPopover .sapMMsgPopoverCloseBtn .sapMBtnIcon {
  width: 1.626rem;
  height: 1.626rem;
  font-size: 0.75rem;
}

.sapMMsgPopover .sapMMsgView {
  height: 100%;
}
.sapMPopover.sapMMsgPopover.sapMMsgPopover-init .sapMMsgView {
  height: auto;
}
.sapMDialog.sapMMsgPopover .sapMDialogScrollCont {
  padding: 1rem;
}
</style>
