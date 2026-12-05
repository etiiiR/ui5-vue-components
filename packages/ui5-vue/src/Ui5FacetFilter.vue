<script setup lang="ts">
import type { Ui5FacetFilterEvent, Ui5FacetFilterListData, Ui5FacetFilterProps, Ui5FacetFilterPublicApi, Ui5FacetFilterType } from './ui5FacetFilter'
import type { Ui5FacetFilterMessageKey } from './ui5FacetFilterMessages'
import { computed, getCurrentInstance, nextTick, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'
import Ui5Bar from './Ui5Bar.vue'
import Ui5Button from './Ui5Button.vue'
import Ui5CheckBox from './Ui5CheckBox.vue'
import { withUi5ControlBase } from './ui5ControlBase'
import { isUi5MobileDevice, isUi5PhoneDevice } from './ui5Device'
import Ui5Dialog from './Ui5Dialog.vue'
import Ui5FacetFilterItem from './Ui5FacetFilterItem.vue'
import { getUi5FacetFilterMessage } from './ui5FacetFilterMessages'
import { ui5FacetFilterMetadata } from './ui5FacetFilterMetadata'
import { sapIconRegistry } from './ui5IconRegistry'
import Ui5List from './Ui5List.vue'
import Ui5NavContainer from './Ui5NavContainer.vue'
import Ui5OverflowToolbar from './Ui5OverflowToolbar.vue'
import Ui5Page from './Ui5Page.vue'
import Ui5Popover from './Ui5Popover.vue'
import Ui5SearchField from './Ui5SearchField.vue'
import Ui5StandardListItem from './Ui5StandardListItem.vue'
import Ui5Text from './Ui5Text.vue'
import Ui5Toolbar from './Ui5Toolbar.vue'
import Ui5ToolbarSpacer from './Ui5ToolbarSpacer.vue'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<Ui5FacetFilterProps>(), {
  type: 'Simple',
  lists: () => [],
  showPersonalization: false,
  liveSearch: true,
  showSummaryBar: false,
  showReset: true,
  showPopoverOKButton: false,
})
const emit = defineEmits<{
  'update:type': [value: Ui5FacetFilterType]
  'update:lists': [value: Ui5FacetFilterListData[]]
  'update:showReset': [value: boolean]
  'reset': [event: Ui5FacetFilterEvent]
  'confirm': [event: Ui5FacetFilterEvent]
  'selectionChange': [value: Ui5FacetFilterListData[]]
}>()
const generatedId = useId()
const id = computed(() => props.id || `ui5-facet-filter-${generatedId}`)
const root = ref<HTMLElement | null>(null)
const lists = ref(props.lists.map(list => ({ ...list, items: list.items.map(item => ({ ...item })) })))
const openKey = ref<string | null>(null)
const search = ref('')
watch(() => props.lists, (value) => {
  lists.value = value.map(list => ({ ...list, items: list.items.map(item => ({ ...item })) }))
})
const activeLists = computed(() => lists.value.filter(list => list.active !== false))
const msg = (key: Ui5FacetFilterMessageKey, ...args: Array<string | number>) => getUi5FacetFilterMessage(key, ...args)
const isDesktop = typeof navigator === 'undefined' || !isUi5MobileDevice(navigator.userAgent, navigator.platform, navigator.maxTouchPoints > 0)
const openList_ = computed(() => lists.value.find(list => list.key === openKey.value) ?? null)
const openerElement = ref<HTMLElement | null>(null)
const filteredItems = computed(() => (openList_.value?.items ?? []).filter(item => !search.value || item.text.toLocaleLowerCase().includes(search.value.toLocaleLowerCase())))
// FacetFilter#_setButtonText: title, "title (item)" for one selection, "title (All)" when all are selected, else "title (n)".
function buttonText(list: Ui5FacetFilterListData) {
  const selected = list.items.filter(item => item.selected)
  if (selected.length === 1)
    return msg('FACETFILTER_ITEM_SELECTION', list.title, selected[0]!.text)
  if (selected.length && selected.length === list.items.length)
    return msg('FACETFILTER_ALL_SELECTED', list.title)
  if (selected.length)
    return msg('FACETFILTER_ITEM_SELECTION', list.title, selected.length)
  return list.title
}
// FacetFilter#_getSummaryText: "Filtered by A (x, y) and B (z)", or FACETFILTER_INFOBAR_NO_FILTERS.
const summaryText = computed(() => {
  const parts = activeLists.value.map(list => ({ list, text: list.items.filter(item => item.selected).map(item => item.text).join(', ') })).filter(part => part.text)
  if (!parts.length)
    return msg('FACETFILTER_INFOBAR_NO_FILTERS')
  return parts.map((part, index) => index === 0 ? msg('FACETFILTER_INFOBAR_FILTERED_BY', part.list.title, part.text) : `${msg('FACETFILTER_INFOBAR_AND')} ${msg('FACETFILTER_INFOBAR_AFTER_AND', part.list.title, part.text)}`).join(' ')
})
const isPhone = typeof navigator !== 'undefined' && isUi5PhoneDevice(navigator.userAgent, navigator.platform, navigator.maxTouchPoints > 0)
const dialogOpen = ref(false)
const dialogListKey = ref<string | null>(null)
const facetSearch = ref('')
const dialogNav = ref<InstanceType<typeof Ui5NavContainer> | null>(null)
const dialogList = computed(() => lists.value.find(list => list.key === dialogListKey.value) ?? null)
const dialogPages = computed(() => [{ id: `${id.value}-dialog-facetPage` }, { id: `${id.value}-dialog-itemsPage` }])
// FacetFilter#_getMapFacetLists: one Navigation StandardListItem per list (title, count), filtered by the facet search field.
const dialogFacetItems = computed(() => lists.value
  .filter(list => !facetSearch.value || list.title.toLocaleLowerCase().includes(facetSearch.value.toLocaleLowerCase()))
  .map(list => ({ key: list.key, title: list.title, counter: list.allCount ?? 0 })))
const dialogFilteredItems = computed(() => (dialogList.value?.items ?? []).filter(item => !search.value || item.text.toLocaleLowerCase().includes(search.value.toLocaleLowerCase())))
// FacetFilter#_getFacetDialogNavContainer navigate: the dialog is also labelled by the open list's title.
const dialogLabelledBy = computed(() => [`${id.value}-dialog-filterNames`, ...(dialogList.value ? [`${id.value}-dialog-title`] : [])])
function openFilterDialog() {
  dialogListKey.value = null
  facetSearch.value = ''
  dialogOpen.value = true
  return api
}
// FacetFilter#_navToFilterItemsPage / _navFromFilterItemsPage
function openDialogList(key: string | undefined) {
  if (!key || !lists.value.some(list => list.key === key))
    return
  search.value = ''
  dialogListKey.value = key
  void nextTick(() => dialogNav.value?.to(`${id.value}-dialog-itemsPage`))
}
function closeDialogList() {
  dialogNav.value?.backToTop()
  dialogListKey.value = null
}
// FacetFilter#_closeDialog fires confirm when closed with OK.
function closeFilterDialog(confirmed: boolean) {
  dialogOpen.value = false
  dialogListKey.value = null
  if (confirmed)
    emit('confirm', makeEvent('confirm'))
}
const head = ref<HTMLElement | null>(null)
const scrolling = ref(false)
const scrollBack = ref(false)
const scrollForward = ref(false)
const buttonCount = computed(() => activeLists.value.length + (props.showPersonalization ? 1 : 0))
// FacetFilter#_checkOverflow: toggles sapMFFScrolling / NoScrollBack / NoScrollForward from the head's scroll state.
function checkOverflow() {
  const element = head.value
  if (!element)
    return
  const rtl = getComputedStyle(element).direction === 'rtl'
  const scrollLeft = Math.abs(element.scrollLeft)
  scrolling.value = element.scrollWidth - element.clientWidth > 1
  const back = scrollLeft > 0
  const forward = scrolling.value && element.scrollWidth > scrollLeft + element.clientWidth
  scrollBack.value = rtl ? forward : back
  scrollForward.value = rtl ? back : forward
}
// FacetFilter#onclick/_scroll: arrows scroll the head by SCROLL_STEP (264px), mirrored in RTL.
function scrollHead(direction: -1 | 1) {
  const element = head.value
  if (!element)
    return
  const rtl = getComputedStyle(element).direction === 'rtl'
  element.scrollBy({ left: direction * 264 * (rtl ? -1 : 1), behavior: 'smooth' })
}
onMounted(() => {
  checkOverflow()
  window.addEventListener('resize', checkOverflow)
})
onBeforeUnmount(() => window.removeEventListener('resize', checkOverflow))
watch(() => activeLists.value.length, () => nextTick(checkOverflow))
// FacetFilter#_getFacetRemoveIcon press: clear the selection and deactivate the list.
function removeFacet(list: Ui5FacetFilterListData) {
  const target = lists.value.find(value => value.key === list.key)
  if (!target)
    return
  for (const item of target.items)
    item.selected = false
  target.active = false
  closeList()
  emitLists()
}
function openList(list: Ui5FacetFilterListData, event: { target?: unknown } | unknown) {
  const source = (event as { target?: { getDomRef?: () => HTMLElement | null } })?.target
  openerElement.value = source?.getDomRef?.() ?? root.value?.querySelector<HTMLElement>(`[id="${id.value}-button-${list.key}"]`) ?? null
  search.value = ''
  openKey.value = list.key
}
function closeList() {
  openKey.value = null
}
function emitLists() {
  emit('update:lists', lists.value.map(value => ({ ...value, items: value.items.map(entry => ({ ...entry })) })))
  emit('selectionChange', lists.value)
}
function facetItemId(list: Pick<Ui5FacetFilterListData, 'key'> | null, key: string) {
  return `${id.value}-list-${list?.key}-item-${key}`
}
function updateSelection(list: Ui5FacetFilterListData | null, itemIds: string[]) {
  // Item unregistration can emit selection updates after the active facet is cleared.
  if (!list)
    return
  const prefix = `${id.value}-list-${list.key}-item-`
  setSelection(list, itemIds.filter(itemId => itemId.startsWith(prefix)).map(itemId => itemId.slice(prefix.length)))
}
function setSelection(list: Ui5FacetFilterListData, keys: string[]) {
  const target = lists.value.find(value => value.key === list.key)
  if (!target)
    return
  for (const item of target.items)
    item.selected = keys.includes(item.key)
  emitLists()
}
// FacetFilterList#_handleSelectAllClick
function selectAll(list: Ui5FacetFilterListData, selected: boolean) {
  setSelection(list, selected ? list.items.map(item => item.key) : [])
}
let api!: Ui5FacetFilterPublicApi
function makeEvent(type: Ui5FacetFilterEvent['type']): Ui5FacetFilterEvent {
  return { type, target: api, parameters: {} }
}
function reset() {
  for (const list of lists.value) {
    for (const item of list.items) item.selected = false
  }
  emit('update:lists', lists.value.map(value => ({ ...value, items: value.items.map(entry => ({ ...entry })) })))
  emit('selectionChange', lists.value)
  emit('reset', makeEvent('reset'))
  return api
}
function confirm() {
  closeList()
  emit('confirm', makeEvent('confirm'))
  return api
}
function addList(list: Ui5FacetFilterListData) {
  lists.value.push({ ...list, items: [...list.items] })
  emit('update:lists', lists.value)
  return api
}
function insertList(list: Ui5FacetFilterListData, index: number) {
  const safeIndex = Number.isFinite(index) ? Math.max(0, Math.min(lists.value.length, Math.trunc(index))) : lists.value.length
  lists.value.splice(safeIndex, 0, { ...list, items: [...list.items] })
  emit('update:lists', lists.value)
  return api
}
function removeList(list: Ui5FacetFilterListData | number) {
  const index = typeof list === 'number' ? list : lists.value.findIndex(entry => entry.key === list.key)
  if (index < 0 || index >= lists.value.length)
    return null
  const [removed] = lists.value.splice(index, 1)
  emit('update:lists', lists.value)
  return removed ?? null
}
function removeAllLists() {
  const old = [...lists.value]
  lists.value = []
  emit('update:lists', [])
  return old
}
api = {
  getId: () => id.value,
  getDomRef: () => root.value,
  getMetadata: () => ui5FacetFilterMetadata,
  isA: (name) => {
    return Array.isArray(name) ? name.some(value => ui5FacetFilterMetadata.isA(value)) : ui5FacetFilterMetadata.isA(name)
  },
  getType: () => props.type,
  setType: (value) => {
    emit('update:type', value)
    return api
  },
  getLists: () => lists.value,
  addList,
  insertList,
  removeList,
  removeAllLists,
  getShowReset: () => props.showReset,
  setShowReset: (value) => {
    emit('update:showReset', value)
    return api
  },
  reset,
  confirm,
  openFilterDialog,
}
defineExpose(withUi5ControlBase(api, ui5FacetFilterMetadata, { instance: getCurrentInstance() }))
</script>

<template>
  <div v-if="type === 'Light' || showSummaryBar" v-bind="$attrs" :id="id" ref="root" class="sapMFF">
    <!-- FacetFilterRenderer.renderSummaryBar: Light type or showSummaryBar renders the Info Toolbar (active for Light) with a one-line Text. -->
    <Ui5Toolbar :active="type === 'Light'" design="Info" :aria-labelled-by="[`${id}-summaryText`]" @press="type === 'Light' && openFilterDialog()">
      <Ui5Text :id="`${id}-summaryText`" :max-lines="1" :text="summaryText" />
      <!-- FacetFilter#_addResetToSummary: with showReset a spacer pushes the compact reset button to the end of the bar. -->
      <template v-if="showReset">
        <Ui5ToolbarSpacer width="" />
        <Ui5Button :id="`${id}-summaryReset`" class="sapUiSizeCompact sapMFFRefresh sapMFFBtnHoverable" type="Transparent" icon="sap-icon://undo" :tooltip="msg('FACETFILTER_RESET')" @press="reset" />
      </template>
    </Ui5Toolbar>
    <slot />
  </div>
  <div v-else v-bind="$attrs" :id="id" ref="root" class="sapMFF" :class="{ sapMFFScrolling: scrolling, sapMFFNoScrolling: !scrolling, sapMFFNoScrollBack: !scrollBack, sapMFFNoScrollForward: !scrollForward, sapMFFResetSpacer: showReset }" role="toolbar" :aria-roledescription="msg('FACETFILTER_TITLE')">
    <!-- FacetFilterRenderer.renderSimpleFlow: list buttons between desktop scrolling arrows, plus the reset button. -->
    <span v-if="isDesktop" :id="`${id}-arrowScrollLeft`" class="sapUiIcon sapUiIconMirrorInRTL sapMPointer sapMFFArrowScroll sapMFFArrowScrollLeft" role="img" :aria-label="msg('FACETFILTER_PREVIOUS')" :data-sap-ui-icon-content="sapIconRegistry['navigation-left-arrow']?.content" style="font-family: 'SAP-icons'" @click="scrollHead(-1)"><span class="sapUiIconTitle" :title="msg('FACETFILTER_PREVIOUS')" aria-hidden="true" /></span>
    <div :id="`${id}-head`" ref="head" class="sapMFFHead" @scroll="checkOverflow">
      <template v-for="(list, index) in activeLists" :key="list.key">
        <Ui5Button :id="`${id}-button-${list.key}`" type="Transparent" :text="buttonText(list)" :aria-described-by="[`${id}-position-${index}`, ...(showPersonalization ? [`${id}-ariaRemove`] : [])]" @press="openList(list, $event)" />
        <span :id="`${id}-position-${index}`" class="sapUiInvisibleText">{{ `${msg('FACETFILTER_ARIA_FACET_FILTER')} ${msg('FACETFILTERLIST_ARIA_POSITION', index + 1, buttonCount)}` }}</span>
        <!-- FacetFilter#_getFacetRemoveIcon: decline icon, visible while the list's popover is open (personalization only). -->
        <span v-if="showPersonalization" :id="`${id}-remove-${list.key}`" class="sapUiIcon sapUiIconPointer sapMFFLRemoveIcon" :class="openKey === list.key ? 'sapMFFLVisibleRemoveIcon' : 'sapMFFLHiddenRemoveIcon'" role="button" tabindex="0" :aria-label="msg('FACETFILTER_REMOVE')" :data-sap-ui-icon-content="sapIconRegistry.decline?.content" style="font-family: 'SAP-icons'" @click="removeFacet(list)" @keydown.enter.prevent="removeFacet(list)"><span class="sapUiIconTitle" :title="msg('FACETFILTER_REMOVE')" aria-hidden="true" /></span>
      </template>
      <!-- FacetFilterRenderer.renderAddFilterButton (Simple + showPersonalization): -add button opening the filter dialog. -->
      <template v-if="showPersonalization">
        <Ui5Button :id="`${id}-add`" type="Transparent" icon="sap-icon://add-filter" :tooltip="msg('FACETFILTER_ADDFACET')" :aria-described-by="[`${id}-position-add`]" @press="openFilterDialog" />
        <span :id="`${id}-position-add`" class="sapUiInvisibleText">{{ `${msg('FACETFILTER_ARIA_FACET_FILTER')} ${msg('FACETFILTERLIST_ARIA_POSITION', buttonCount, buttonCount)}` }}</span>
      </template>
      <span v-if="showPersonalization" :id="`${id}-ariaRemove`" class="sapUiInvisibleText">{{ msg('FACETFILTER_ARIA_REMOVE') }}</span>
    </div>
    <span v-if="isDesktop" :id="`${id}-arrowScrollRight`" class="sapUiIcon sapUiIconMirrorInRTL sapMPointer sapMFFArrowScroll sapMFFArrowScrollRight" role="img" :aria-label="msg('FACETFILTER_NEXT')" :data-sap-ui-icon-content="sapIconRegistry['navigation-right-arrow']?.content" style="font-family: 'SAP-icons'" @click="scrollHead(1)"><span class="sapUiIconTitle" :title="msg('FACETFILTER_NEXT')" aria-hidden="true" /></span>
    <div v-if="showReset" class="sapMFFResetDiv">
      <Ui5Button :id="`${id}-reset`" type="Transparent" icon="sap-icon://undo" :tooltip="msg('FACETFILTER_RESET')" @press="reset" />
    </div>
    <!-- FacetFilter#_getPopover: Bottom Popover (sapMFFPop, 30%) with the search field bar, the "All" checkbox bar and the list; OK footer when showPopoverOKButton. -->
    <Ui5Popover v-if="openList_" :id="`${id}-popover`" :open="Boolean(openKey)" :open-by="openerElement" placement="Bottom" content-width="30%" :horizontal-scrolling="false" class="sapMFFPop" @update:open="!$event && closeList()">
      <template #customHeader>
        <Ui5Bar>
          <template #middle>
            <Ui5SearchField v-model="search" width="100%" :tooltip="msg('FACETFILTER_SEARCH')" @live-change="liveSearch && (search = $event.newValue)" />
          </template>
        </Ui5Bar>
      </template>
      <template v-if="openList_.items.length" #subHeader>
        <Ui5Bar class="sapMFFCheckbar">
          <template #left>
            <Ui5CheckBox :id="`${id}-list-${openList_.key}-selectAll`" :text="msg('FACETFILTER_CHECKBOX_ALL')" :tooltip="msg('FACETFILTER_CHECKBOX_ALL')" :selected="openList_.items.every(item => item.selected)" @select="selectAll(openList_, $event.parameters.selected)" />
          </template>
        </Ui5Bar>
      </template>
      <Ui5List :id="`${id}-list-${openList_.key}`" class="sapMFFList" mode="MultiSelect" :include-item-in-selection="true" :selected-keys="openList_.items.filter(item => item.selected).map(item => facetItemId(openList_, item.key))" @update:selected-keys="updateSelection(openList_, $event)">
        <!-- FacetFilterList items are FacetFilterItems (FacetFilterItemRenderer: sapMFFLI, sapMFFLITitle, ListItemBase counter). -->
        <template #itemControls>
          <Ui5FacetFilterItem v-for="item in filteredItems" :id="facetItemId(openList_, item.key)" :key="item.key" :item-key="item.key" :text="item.text" :counter="item.count ?? null" />
        </template>
      </Ui5List>
      <template v-if="showPopoverOKButton" #footer>
        <Ui5OverflowToolbar>
          <Ui5ToolbarSpacer />
          <Ui5Button :text="msg('FACETFILTER_ACCEPT')" type="Emphasized" @press="confirm" />
        </Ui5OverflowToolbar>
      </template>
    </Ui5Popover>
    <slot />
  </div>
  <!-- FacetFilter#_getFacetDialog / openFilterDialog: sapMFFDialog (500px) with a NavContainer of the facet page and the filter items page. -->
  <Ui5Dialog :id="`${id}-dialog`" :open="dialogOpen" :show-header="false" :stretch="isPhone" content-height="500px" class="sapMFFDialog" :aria-labelled-by="dialogLabelledBy" @update:open="!$event && closeFilterDialog(false)">
    <span :id="`${id}-dialog-filterNames`" class="sapUiInvisibleText">{{ msg('FACETFILTER_AVAILABLE_FILTER_NAMES') }}</span>
    <span :id="`${id}-dialog-title`" class="sapUiInvisibleText">{{ dialogList?.title ?? '' }}</span>
    <Ui5NavContainer :id="`${id}-dialog-nav`" ref="dialogNav" :auto-focus="false" :pages="dialogPages">
      <template #page="{ page }">
        <Ui5Page v-if="page.id === `${id}-dialog-facetPage`" :id="page.id" :title="msg('FACETFILTER_TITLE')" title-level="H1" :enable-scrolling="true">
          <template #subHeader>
            <Ui5Bar>
              <template #middle>
                <Ui5SearchField v-model="facetSearch" width="100%" :tooltip="msg('FACETFILTER_SEARCH')" />
              </template>
            </Ui5Bar>
          </template>
          <!-- FacetFilter#_createFacetList: Navigation StandardListItems (title, counter bound to FacetFilterList#allCount). -->
          <Ui5List :id="`${id}-dialog-facetList`">
            <template #itemControls>
              <Ui5StandardListItem v-for="facet in dialogFacetItems" :id="`${id}-dialog-facet-${facet.key}`" :key="facet.key" :title="facet.title" :counter="facet.counter" type="Navigation" @press="openDialogList(facet.key)" />
            </template>
          </Ui5List>
        </Ui5Page>
        <Ui5Page v-else-if="dialogList" :id="page.id" :title="dialogList.title" title-level="H1" :show-nav-button="true" :enable-scrolling="true" @nav-button-press="closeDialogList">
          <template #subHeader>
            <Ui5Bar>
              <template #middle>
                <Ui5SearchField v-model="search" width="100%" :tooltip="msg('FACETFILTER_SEARCH')" />
              </template>
            </Ui5Bar>
          </template>
          <Ui5Bar v-if="dialogList.items.length" class="sapMFFCheckbar">
            <template #left>
              <Ui5CheckBox :id="`${id}-list-${dialogList.key}-selectAll`" :text="msg('FACETFILTER_CHECKBOX_ALL')" :tooltip="msg('FACETFILTER_CHECKBOX_ALL')" :selected="dialogList.items.every(item => item.selected)" @select="selectAll(dialogList, $event.parameters.selected)" />
            </template>
          </Ui5Bar>
          <Ui5List :id="`${id}-list-${dialogList.key}`" class="sapMFFList" mode="MultiSelect" :include-item-in-selection="true" :selected-keys="dialogList.items.filter(item => item.selected).map(item => facetItemId(dialogList, item.key))" @update:selected-keys="updateSelection(dialogList, $event)">
            <!-- FacetFilterList items are FacetFilterItems (FacetFilterItemRenderer: sapMFFLI, sapMFFLITitle, ListItemBase counter). -->
            <template #itemControls>
              <Ui5FacetFilterItem v-for="item in dialogFilteredItems" :id="facetItemId(dialogList, item.key)" :key="item.key" :item-key="item.key" :text="item.text" :counter="item.count ?? null" />
            </template>
          </Ui5List>
        </Ui5Page>
      </template>
    </Ui5NavContainer>
    <template #beginButton>
      <Ui5Button :text="msg('FACETFILTER_ACCEPT')" type="Emphasized" @press="closeFilterDialog(true)" />
    </template>
  </Ui5Dialog>
</template>
