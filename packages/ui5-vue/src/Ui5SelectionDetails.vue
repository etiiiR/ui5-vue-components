<script setup lang="ts">
import type { Component, FunctionalComponent } from 'vue'
import type { Ui5SelectionDetailsAction, Ui5SelectionDetailsEvent, Ui5SelectionDetailsItem, Ui5SelectionDetailsItemFactory, Ui5SelectionDetailsProps, Ui5SelectionDetailsPublicApi, Ui5SelectionDetailsSelectionData, Ui5SelectionDetailsSelectionEvent, Ui5SelectionDetailsSelectionListener } from './ui5SelectionDetails'
import { computed, getCurrentInstance, h, isVNode, nextTick, onBeforeUnmount, ref, shallowRef, useId, watch } from 'vue'
import Ui5SelectionDetailsListItem from './internal/Ui5SelectionDetailsListItem.vue'
import Ui5SelectionDetailsPageHeader from './internal/Ui5SelectionDetailsPageHeader.vue'
import Ui5Button from './Ui5Button.vue'
import { withUi5ControlBase } from './ui5ControlBase'
import { isUi5PhoneDevice } from './ui5Device'
import Ui5List from './Ui5List.vue'
import Ui5NavContainer from './Ui5NavContainer.vue'
import Ui5OverflowToolbar from './Ui5OverflowToolbar.vue'
import Ui5Page from './Ui5Page.vue'
import Ui5ResponsivePopover from './Ui5ResponsivePopover.vue'
import { getUi5SelectionDetailsMessage } from './ui5SelectionDetailsMessages'
import { ui5SelectionDetailsMetadata } from './ui5SelectionDetailsMetadata'
import Ui5StandardListItem from './Ui5StandardListItem.vue'
import Ui5ToolbarSpacer from './Ui5ToolbarSpacer.vue'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<Ui5SelectionDetailsProps>(), {
  items: () => [],
  actions: () => [],
  actionGroups: () => [],
  wrapLabels: false,
  buttonText: '',
})
const emit = defineEmits<{
  'update:items': [items: Ui5SelectionDetailsItem[]]
  'beforeOpen': [event: Ui5SelectionDetailsEvent]
  'beforeClose': [event: Ui5SelectionDetailsEvent]
  'navigate': [event: Ui5SelectionDetailsEvent<{ item: Ui5SelectionDetailsItem | null, direction: 'to' | 'back', content: unknown }>]
  'actionPress': [event: Ui5SelectionDetailsEvent<{ action: Ui5SelectionDetailsAction, items: Ui5SelectionDetailsItem[], level: 'Item' | 'List' | 'Group' }>]
  'beforeUpdate': [event: Ui5SelectionDetailsEvent<{ items: Ui5SelectionDetailsItem[] }>]
  'afterUpdate': [event: Ui5SelectionDetailsEvent<{ items: Ui5SelectionDetailsItem[] }>]
}>()

const generatedId = useId()
const controlId = computed(() => props.id || `ui5-selection-details-${generatedId}`)
const buttonId = computed(() => `${controlId.value}-button`)
const open = ref(false)
const wrapLabels = ref(props.wrapLabels)
const items = ref([...props.items])
const actions = shallowRef([...props.actions])
const popoverModal = ref(false)
const selectionData = ref<Ui5SelectionDetailsSelectionData[] | undefined>()
const popover = ref<InstanceType<typeof Ui5ResponsivePopover> | null>(null)
const button = ref<InstanceType<typeof Ui5Button> | null>(null)
// SelectionDetails#_updateButton: SELECTIONDETAILS_BUTTON_TEXT(_WITH_NUMBER) as text and tooltip; disabled without items.
const itemCount = computed(() => selectionData.value?.length ?? items.value.length)
const buttonLabel = computed(() => props.buttonText || (itemCount.value > 0 ? getUi5SelectionDetailsMessage('SELECTIONDETAILS_BUTTON_TEXT_WITH_NUMBER', itemCount.value) : getUi5SelectionDetailsMessage('SELECTIONDETAILS_BUTTON_TEXT')))
let api!: Ui5SelectionDetailsPublicApi
let selectionListener: Ui5SelectionDetailsSelectionListener | undefined
let selectionEventId: string | undefined
let itemFactory: Ui5SelectionDetailsItemFactory | undefined
let itemFactoryData: unknown
watch(() => props.items, value => items.value = [...value])
watch(() => props.actions, value => actions.value = [...value])
watch(() => props.wrapLabels, value => wrapLabels.value = value)

function makeEvent<T extends Record<string, unknown>>(type: string, parameters: T): Ui5SelectionDetailsEvent<T> {
  const payload = Object.freeze({ ...parameters })
  return { type, target: api, parameters: payload, getId: () => type, getSource: () => api, getParameter: name => payload[name], getParameters: () => payload }
}
function openPopover() {
  if (!itemCount.value)
    return api
  // SelectionDetails#_onToolbarButtonPress: every opening starts on the initial page.
  contentPages.value = []
  open.value = true
  void popover.value?.openBy(button.value?.getDomRef() ?? buttonId.value)
  return api
}
function close() {
  open.value = false
  popover.value?.close()
  return api
}
function setWrapLabels(value: boolean) {
  wrapLabels.value = value
  return api
}
function addItem(item: Ui5SelectionDetailsItem) {
  items.value.push(item)
  emit('update:items', [...items.value])
  return api
}
function insertItem(item: Ui5SelectionDetailsItem, index: number) {
  const safeIndex = Number.isFinite(index) ? Math.max(0, Math.min(items.value.length, Math.trunc(index))) : items.value.length
  items.value.splice(safeIndex, 0, item)
  emit('update:items', [...items.value])
  return api
}
function removeItem(item: Ui5SelectionDetailsItem | number) {
  const index = typeof item === 'number' ? item : items.value.findIndex(entry => entry.id === item.id)
  if (index < 0 || index >= items.value.length)
    return null
  const removed = items.value.splice(index, 1)[0] ?? null
  emit('update:items', [...items.value])
  return removed
}
function removeAllItems() {
  const removed = [...items.value]
  items.value = []
  emit('update:items', [])
  return removed
}
function indexOfAction(action: Ui5SelectionDetailsAction) {
  return actions.value.findIndex(entry => entry === action || (entry.id !== undefined && entry.id === action?.id))
}
function addAction(action: Ui5SelectionDetailsAction) {
  if (action)
    actions.value = [...actions.value.filter(entry => entry !== action), action]
  return api
}
function insertAction(action: Ui5SelectionDetailsAction, index: number) {
  if (!action)
    return api
  const next = actions.value.filter(entry => entry !== action)
  next.splice(Number.isFinite(index) ? Math.max(0, Math.min(next.length, Math.trunc(index))) : next.length, 0, action)
  actions.value = next
  return api
}
function removeAction(action: Ui5SelectionDetailsAction | number) {
  const index = typeof action === 'number' ? action : indexOfAction(action)
  if (index < 0 || index >= actions.value.length)
    return null
  const removed = actions.value[index] ?? null
  actions.value = actions.value.filter((_entry, position) => position !== index)
  return removed
}
function removeAllActions() {
  const removed = [...actions.value]
  actions.value = []
  return removed
}
/** UI5 forwards this to the internal ResponsivePopover's `modal` property. */
function setPopoverModal(modal: boolean) {
  popoverModal.value = Boolean(modal)
  return api
}
interface SelectionDetailsContentPage { id: string, title: string, content: unknown }
const navContainer = ref<InstanceType<typeof Ui5NavContainer> | null>(null)
const contentPages = shallowRef<SelectionDetailsContentPage[]>([])
const initialPageId = computed(() => `${controlId.value}-page`)
function contentPageOf(pageId: string) {
  return contentPages.value.find(entry => entry.id === pageId)
}
// SelectionDetails#_getInitialPage / _getPageToolbar: on Device.system.phone the pages get a header with a decline close button.
const isPhone = typeof navigator !== 'undefined' && isUi5PhoneDevice(navigator.userAgent, navigator.platform, navigator.maxTouchPoints > 0)
const navPages = computed(() => [{ id: initialPageId.value }, ...contentPages.value.map(page => ({ id: page.id }))])
let contentPageUid = 0
let itemForNavigation: Ui5SelectionDetailsItem | null = null
/** Renders navTo content: a VNode, a component, or plain text. */
const ContentRenderer: FunctionalComponent<{ content: unknown }> = ({ content }) => {
  if (isVNode(content) || typeof content === 'string' || typeof content === 'number')
    return content
  if (content && (typeof content === 'object' || typeof content === 'function'))
    return h(content as Component)
  return null
}
// SelectionDetails#navTo/_handleNavLazy: a Page (-page-for-...-uid-n) with the back-button header toolbar, then NavContainer#to.
function navTo(title: string, content?: unknown) {
  if (!open.value)
    return api
  const page = { id: `${controlId.value}-page-for-content-uid-${++contentPageUid}`, title, content }
  contentPages.value = [...contentPages.value, page]
  void nextTick(() => navContainer.value?.to(page.id))
  return api
}
// SelectionDetails#_onBackButtonPress: NavContainer#back, then navigate(direction "back") with the left page's content.
function onBackButtonPress() {
  const current = contentPages.value.at(-1)
  if (!current)
    return
  navContainer.value?.back()
  emit('navigate', makeEvent('navigate', { item: itemForNavigation, direction: 'back', content: current.content }))
  contentPages.value = contentPages.value.slice(0, -1)
}
function handleSelectionChange(event: Ui5SelectionDetailsSelectionEvent) {
  const data = event.getParameter?.('data') ?? event.getParameters?.().data ?? event.parameters?.data
  if (!Array.isArray(data))
    return
  selectionData.value = data as Ui5SelectionDetailsSelectionData[]
  if (!itemFactory)
    return

  emit('beforeUpdate', makeEvent('beforeUpdate', { items: [...items.value] }))
  items.value = selectionData.value.flatMap((entry) => {
    const item = itemFactory?.(entry.displayData, entry.data, entry.context, itemFactoryData, entry.shapeString)
    return item ? [item] : []
  })
  emit('update:items', [...items.value])
  emit('afterUpdate', makeEvent('afterUpdate', { items: [...items.value] }))
}
function attachSelectionHandler(eventId: string, listener: Ui5SelectionDetailsSelectionListener) {
  if (selectionListener || typeof eventId !== 'string' || !listener || typeof listener.attachEvent !== 'function')
    return api
  selectionListener = listener
  selectionEventId = eventId
  listener.attachEvent(eventId, handleSelectionChange, api)
  return api
}
function detachSelectionHandler() {
  if (selectionListener && selectionEventId)
    selectionListener.detachEvent(selectionEventId, handleSelectionChange, api)
  selectionListener = undefined
  selectionEventId = undefined
  return api
}
function registerSelectionDetailsItemFactory(dataOrFactory: unknown | Ui5SelectionDetailsItemFactory, factory?: Ui5SelectionDetailsItemFactory) {
  if (typeof dataOrFactory === 'function') {
    itemFactory = dataOrFactory as Ui5SelectionDetailsItemFactory
    itemFactoryData = undefined
  }
  else {
    itemFactoryData = dataOrFactory
    itemFactory = factory
  }
  return api
}
// SelectionDetails#_onNavigate: an enableNav item fires navigate with direction "to".
function navigateToItem(item: Ui5SelectionDetailsItem) {
  itemForNavigation = item
  emit('navigate', makeEvent('navigate', { item, direction: 'to', content: null }))
}
function pressAction(action: Ui5SelectionDetailsAction, item?: Ui5SelectionDetailsItem, level: 'Item' | 'List' | 'Group' = 'List') {
  emit('actionPress', makeEvent('actionPress', { action, items: item ? [item] : [...items.value], level }))
}

api = {
  getId: () => controlId.value,
  getDomRef: () => document.getElementById(controlId.value),
  getMetadata: () => ui5SelectionDetailsMetadata,
  isA: name => ui5SelectionDetailsMetadata.isA(name),
  isOpen: () => open.value,
  isEnabled: () => itemCount.value > 0,
  open: openPopover,
  close,
  navTo,
  getWrapLabels: () => wrapLabels.value,
  setWrapLabels,
  getItems: () => [...items.value],
  addItem,
  insertItem,
  removeItem,
  removeAllItems,
  getActions: () => [...actions.value],
  indexOfAction,
  addAction,
  insertAction,
  removeAction,
  removeAllActions,
  destroyActions: () => {
    removeAllActions()
    return api
  },
  setPopoverModal,
  attachSelectionHandler,
  detachSelectionHandler,
  registerSelectionDetailsItemFactory,
}
defineExpose(withUi5ControlBase(api, ui5SelectionDetailsMetadata, { instance: getCurrentInstance() }))
onBeforeUnmount(detachSelectionHandler)
</script>

<template>
  <!-- SelectionDetailsRenderer: root div rendering only the internal _button. -->
  <div v-bind="$attrs" :id="controlId">
    <Ui5Button :id="buttonId" ref="button" :text="buttonLabel" :tooltip="buttonLabel" type="Transparent" :enabled="itemCount > 0" @press="openPopover" />
  </div>
  <!-- SelectionDetails#_getPopover: ResponsivePopover > NavContainer > Page > FixFlex(list, action group list), footer OverflowToolbar for list actions. -->
  <Ui5ResponsivePopover
    :id="`${controlId}-popover`" ref="popover" :open="open" :open-by="buttonId" placement="Bottom" :show-header="false"
    content-width="25rem" content-height="500px" :modal="popoverModal" class="sapMSD" :class="{ sapMSDWrapLabels: wrapLabels }"
    @update:open="open = $event" @before-open="emit('beforeOpen', makeEvent('beforeOpen', {}))" @before-close="emit('beforeClose', makeEvent('beforeClose', {}))"
  >
    <Ui5NavContainer :id="`${controlId}-nav-container`" ref="navContainer" :pages="navPages">
      <template #page="{ page }">
        <Ui5Page v-if="page.id !== initialPageId" :id="page.id">
          <template #customHeader>
            <Ui5SelectionDetailsPageHeader :title="contentPageOf(page.id)?.title" show-back-button :show-close-button="isPhone" @back="onBackButtonPress" @close="close" />
          </template>
          <ContentRenderer :content="contentPageOf(page.id)?.content" />
        </Ui5Page>
        <Ui5Page v-else :id="initialPageId" :show-header="isPhone" :enable-scrolling="false">
          <template #customHeader>
            <Ui5SelectionDetailsPageHeader show-close-button @close="close" />
          </template>
          <div :id="`${controlId}-mainContainer`" class="sapUiFixFlex sapUiFixFlexColumn">
            <div :id="`${controlId}-mainContainer-Flexible`" class="sapUiFixFlexFlexible">
              <div :id="`${controlId}-mainContainer-FlexibleContainer`" class="sapUiFixFlexFlexibleContainer">
                <Ui5List :id="`${controlId}-list`">
                  <template #itemControls>
                    <Ui5SelectionDetailsListItem v-for="item in items" :id="`${controlId}-item-${item.id}`" :key="item.id" :item="item" @press="navigateToItem" @action-press="(action, entry) => pressAction(action, entry, 'Item')" />
                  </template>
                </Ui5List>
              </div>
            </div>
            <div :id="`${controlId}-mainContainer-Fixed`" class="sapUiFixFlexFixed">
              <Ui5List :id="`${controlId}-actionGroupList`" :show-no-data="false">
                <template v-if="props.actionGroups.length" #itemControls>
                  <Ui5StandardListItem v-for="(action, index) in props.actionGroups.slice(0, 5)" :id="`${controlId}-actionGroup-${index}`" :key="action.id" :title="action.text" type="Navigation" :class="{ sapMSDFirstActionGroup: index === 0 }" @press="pressAction(action, undefined, 'Group')" />
                </template>
              </Ui5List>
            </div>
          </div>
          <template v-if="actions.length" #footer>
            <Ui5OverflowToolbar :id="`${controlId}-action-toolbar`" class="sapContrast sapContrastPlus">
              <Ui5ToolbarSpacer />
              <Ui5Button v-for="(action, index) in actions" :id="`${controlId}-action-${index}`" :key="action.id" :text="action.text" :icon="action.icon" :enabled="action.enabled !== false" @press="pressAction(action)" />
            </Ui5OverflowToolbar>
          </template>
        </Ui5Page>
      </template>
    </Ui5NavContainer>
  </Ui5ResponsivePopover>
</template>
