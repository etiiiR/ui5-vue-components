<script setup lang="ts">
import type { Ui5ListEvent } from './ui5List'
import type { Ui5MessageTypeFilter, Ui5MessageViewItem } from './ui5MessageView'
import type { Ui5SegmentedButtonPublicApi } from './ui5SegmentedButton'
import { useUi5LocaleLanguage } from '@ui5-vue/core/ui5Locale'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import Ui5Button from './Ui5Button.vue'
import { getUi5DeviceSystem } from './ui5DocumentEnvironment'
import Ui5GroupHeaderListItem from './Ui5GroupHeaderListItem.vue'
import { sapIconRegistry } from './ui5IconRegistry'
import Ui5Link from './Ui5Link.vue'
import Ui5List from './Ui5List.vue'
import { getListItemBaseMessage } from './ui5ListItemBaseApi'
import Ui5LocalBusyIndicator from './Ui5LocalBusyIndicator.vue'
import { getUi5MessageViewMessage } from './ui5MessageViewMessages'
import Ui5Page from './Ui5Page.vue'
import Ui5SegmentedButton from './Ui5SegmentedButton.vue'
import Ui5StandardListItem from './Ui5StandardListItem.vue'
import Ui5Text from './Ui5Text.vue'
import Ui5Title from './Ui5Title.vue'
import Ui5Toolbar from './Ui5Toolbar.vue'
import Ui5ToolbarSpacer from './Ui5ToolbarSpacer.vue'

const props = defineProps<{
  id: string
  items: Ui5MessageViewItem[]
  groups: { name: string, items: Ui5MessageViewItem[] }[]
  counts: Record<Ui5MessageTypeFilter, number>
  filter: Ui5MessageTypeFilter
  page: 'list' | 'details'
  selectedItem: Ui5MessageViewItem | null
  groupItems: boolean
  showDetailsPageHeader: boolean
  popover?: boolean
  collapsed?: boolean
  loadingDescription?: boolean
}>()
const emit = defineEmits<{
  selectFilter: [filter: Ui5MessageTypeFilter]
  selectItem: [item: Ui5MessageViewItem]
  back: []
  close: []
  activeTitlePress: [item: Ui5MessageViewItem]
}>()
const root = ref<HTMLElement | null>(null)
const descriptionBusy = ref(false)
let focusBeforeBusy: HTMLElement | null = null
let descriptionBusyTimer: ReturnType<typeof setTimeout> | undefined
watch(() => props.loadingDescription, (loading) => {
  clearTimeout(descriptionBusyTimer)
  const wasBusy = descriptionBusy.value
  descriptionBusy.value = false
  if (wasBusy && focusBeforeBusy?.isConnected)
    nextTick(() => focusBeforeBusy?.focus())
  if (loading) {
    descriptionBusyTimer = setTimeout(() => {
      focusBeforeBusy = document.activeElement instanceof HTMLElement ? document.activeElement : null
      descriptionBusy.value = true
      nextTick(() => root.value?.querySelector<HTMLElement>('.sapMMsgViewDescriptionBusyIndicator')?.focus())
    }, 1000)
  }
}, { immediate: true })
onBeforeUnmount(() => clearTimeout(descriptionBusyTimer))
const lastItemId = ref<string | null>(null)
function selectItem(item: Ui5MessageViewItem) {
  lastItemId.value = item.id
  emit('selectItem', item)
}
function onItemPress(event: Ui5ListEvent) {
  const row = event.getParameters().listItem as { getId?: () => string } | undefined
  const item = props.items.find(item => `${props.id}-${item.id}-row` === row?.getId?.())
  if (item)
    selectItem(item)
}
const segments = ref<Ui5SegmentedButtonPublicApi | null>(null)
const language = useUi5LocaleLanguage()
const message = (key: Parameters<typeof getUi5MessageViewMessage>[1]) => getUi5MessageViewMessage(language.value, key)
const phone = computed(() => typeof navigator !== 'undefined' && getUi5DeviceSystem(navigator.userAgent) === 'phone')
const actionIcons = { back: 'sap-icon://nav-back', close: 'sap-icon://decline' }
const iconSource = (item: Ui5MessageViewItem) => `sap-icon://${icons[type(item).toLowerCase() as keyof typeof icons]}`
const icons = { error: 'error', warning: 'alert', success: 'sys-enter-2', information: 'information' } as const
const type = (item: Ui5MessageViewItem) => item.type === 'None' ? 'Information' : item.type || 'Error'
const stateLabel = (item: Ui5MessageViewItem) => getListItemBaseMessage(language.value, `LIST_ITEM_STATE_${type(item).toUpperCase()}` as 'LIST_ITEM_STATE_ERROR')
const hasDetails = (item: Ui5MessageViewItem) => Boolean(item.description || item.markupDescription || item.longtextUrl)
const filters: Ui5MessageTypeFilter[] = ['all', 'error', 'warning', 'success', 'information']
const buttons = computed(() => filters.filter(filter => props.counts[filter] > 0).map(filter => ({
  id: `${props.id}-${filter}`,
  key: filter,
  text: filter === 'all' ? message('MESSAGEPOPOVER_ALL') : String(props.counts[filter]),
  tooltip: filter === 'all' ? '' : message(`MESSAGEVIEW_BUTTON_TOOLTIP_${filter.toUpperCase()}` as 'MESSAGEVIEW_BUTTON_TOOLTIP_ERROR'),
  icon: filter === 'all' ? undefined : `sap-icon://${icons[filter]}`,
  class: `sapMMsgViewBtn${filter[0]!.toUpperCase()}${filter.slice(1)}`,
})))
const showFilters = computed(() => props.collapsed || buttons.value.length > 2)
function focus() {
  const target = props.page === 'details'
    ? root.value?.querySelector<HTMLElement>('.sapMMsgViewBackBtn')
    : props.collapsed
      ? phone.value ? segments.value?.getFocusDomRef() : root.value?.querySelector<HTMLElement>('.sapMMsgPopoverCloseBtn')
      : (lastItemId.value ? document.getElementById(`${props.id}-${lastItemId.value}-row`) : null) ?? root.value?.querySelector<HTMLElement>('.sapMListUl')
  target?.focus()
}
watch(() => props.page, async () => {
  await nextTick()
  focus()
})
watch(() => props.collapsed, async (collapsed) => {
  await nextTick()
  if (collapsed)
    segments.value?.setSelectedItem(`${props.id}-none`)
  else if (props.page === 'list')
    segments.value?.focus()
})
onMounted(() => {
  if (!props.popover && !props.collapsed) {
    nextTick(() => {
      if (props.page === 'details')
        focus()
      else if (showFilters.value)
        segments.value?.focus()
      else
        root.value?.querySelector<HTMLElement>('.sapMMsgViewFilter button, .sapMMsgViewItem, .sapMListNoData')?.focus()
    })
  }
  if (props.collapsed)
    segments.value?.setSelectedItem(`${props.id}-none`)
})
defineExpose({ focus })
</script>

<template>
  <div ref="root" class="sapMNav" :class="{ sapMMsgViewSurfaceCollapsed: collapsed && !phone }" style="height:100%;width:100%">
    <span :id="`${id}-BackBtnDetDescr`" class="sapMMsgViewHiddenContainer">{{ message('MESSAGEPOPOVER_ARIA_BACK_BUTTON') }}</span>
    <span :id="`${id}-HeadingDescr`" class="sapMMsgViewHiddenContainer" role="heading">{{ message('MESSAGEPOPOVER_ARIA_HEADING') }}</span>
    <span v-for="item in items" :id="`${id}-${item.id}-state`" :key="item.id" class="sapUiInvisibleText">{{ stateLabel(item) }}</span>
    <Ui5Page v-if="page === 'list'" :id="`${id}listPage`" class="sapMNavItem" :show-header="popover || showFilters || !!$slots.headerButton" :show-sub-header="popover && showFilters" :enable-scrolling="!collapsed || phone">
      <template #customHeader>
        <Ui5Toolbar v-if="popover" class="sapMMsgViewCustomHeader">
          <Ui5Title :text="message('MESSAGEPOPOVER_ARIA_HEADING')" :level="phone ? 'H1' : 'H2'" />
          <Ui5ToolbarSpacer />
          <Ui5Button v-if="!phone" :icon="actionIcons.close" :tooltip="message('MESSAGEPOPOVER_CLOSE')" class="sapMMsgPopoverCloseBtn" @press="emit('close')" />
        </Ui5Toolbar>
        <Ui5Toolbar v-else class="sapMMsgViewFilter">
          <Ui5SegmentedButton v-if="showFilters" :id="`${id}-segmented`" ref="segments" :buttons="buttons" :selected-key="filter" class="sapMSegmentedButtonNoAutoWidth" :aria-label="message('MESSAGEVIEW_SEGMENTED_BTN_DESCRIPTION')" @select="emit('selectFilter', $event.parameters.key as Ui5MessageTypeFilter)" />
          <Ui5ToolbarSpacer />
          <slot name="headerButton" />
        </Ui5Toolbar>
      </template>
      <template v-if="popover && showFilters" #subHeader>
        <Ui5Toolbar class="sapMMsgViewFilter">
          <Ui5SegmentedButton :id="`${id}-segmented`" ref="segments" :buttons="buttons" :selected-key="filter" class="sapMSegmentedButtonNoAutoWidth" :aria-label="message('MESSAGEVIEW_SEGMENTED_BTN_DESCRIPTION')" @select="emit('selectFilter', $event.parameters.key as Ui5MessageTypeFilter)" />
          <Ui5ToolbarSpacer />
          <slot name="headerButton" />
        </Ui5Toolbar>
      </template>
      <Ui5List v-show="!collapsed || phone" :id="`${id}-list`" class="sapMMsgViewItems" :aria-labelled-by="[`${id}-HeadingDescr`]" @item-press="onItemPress">
        <template #itemControls>
          <template v-for="group in groups" :key="group.name || 'all'">
            <Ui5GroupHeaderListItem v-if="groupItems && group.name" :title="group.name" class="sapMMsgViewGroup" />
            <template v-for="item in group.items" :key="item.id">
              <Ui5StandardListItem :id="`${id}-${item.id}-row`" :title="item.title || ''" :description="item.subtitle || ''" :counter="item.counter" :aria-describedby="`${id}-${item.id}-state`" :icon="iconSource(item)" :type="hasDetails(item) ? 'Navigation' : 'Inactive'" wrapping :wrap-char-limit="140" class="sapMMsgViewItem" :class="[`sapMMsgViewItem${type(item)}`, { sapMMsgViewItemActive: item.activeTitle }]">
                <template v-if="item.activeTitle" #title>
                  <Ui5Link :id="`${id}-${item.id}-title`" :text="item.title" wrapping reactive-area-mode="Overlay" class="sapMMsgViewItemTitle" @click.stop @press="emit('activeTitlePress', item)" />
                </template>
              </Ui5StandardListItem>
            </template>
          </template>
        </template>
      </Ui5List>
    </Ui5Page>
    <template v-else-if="selectedItem">
      <Ui5Page :id="`${id}-detailsPage`" class="sapMNavItem sapMMsgViewDetailsPage sapMMsgViewDetails" :show-header="showDetailsPageHeader" :aria-busy="loadingDescription || undefined">
        <template #customHeader>
          <Ui5Toolbar class="sapMMsgViewHeader">
            <Ui5Button :icon="actionIcons.back" :tooltip="message('MESSAGEPOPOVER_ARIA_BACK_BUTTON_TOOLTIP')" :aria-labelled-by="[`${id}-BackBtnDetDescr`]" class="sapMMsgViewBackBtn sapMMsgViewBack" @press="emit('back')" />
            <Ui5Title v-if="popover" :text="message('MESSAGEPOPOVER_ARIA_BACK_BUTTON')" :level="phone ? 'H1' : 'H2'" />
            <Ui5ToolbarSpacer />
            <Ui5Button v-if="popover && !phone" :icon="actionIcons.close" :tooltip="message('MESSAGEPOPOVER_CLOSE')" class="sapMMsgPopoverCloseBtn sapMMsgViewClose" @press="emit('close')" />
          </Ui5Toolbar>
        </template>
        <template v-if="!loadingDescription">
          <span class="sapUiIcon sapMMsgViewDescIcon" :class="`sapMMsgViewDescIcon${type(selectedItem)}`" :data-sap-ui-icon-content="sapIconRegistry[icons[type(selectedItem).toLowerCase() as keyof typeof icons]]?.content" style="font-family:SAP-icons" role="img" :aria-label="stateLabel(selectedItem)" />
          <Ui5Link v-if="selectedItem.activeTitle" :text="selectedItem.title" class="sapMMsgViewTitleText" @press="emit('activeTitlePress', selectedItem)" />
          <Ui5Text v-else :text="selectedItem.title" class="sapMMsgViewTitleText" />
          <Ui5Text :text="selectedItem.subtitle || ''" class="sapMMsgViewSubtitleText" />
        </template>
        <slot name="description" />
      </Ui5Page>
      <Ui5LocalBusyIndicator v-if="descriptionBusy" class="sapMMsgViewDescriptionBusyIndicator" />
    </template>
  </div>
</template>

<style>
.sapMMsgViewSurfaceCollapsed,
.sapMMsgViewSurfaceCollapsed > .sapMPage {
  height: auto !important;
  position: relative;
}
.sapMMsgViewSurfaceCollapsed .sapMPage > section {
  display: none;
}
</style>
