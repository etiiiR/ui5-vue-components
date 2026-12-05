<script setup lang="ts">
import type { Ui5ColumnMenuGroupEvent, Ui5ColumnMenuItem, Ui5ColumnMenuQuickAction, Ui5ColumnMenuQuickGroupItem, Ui5ColumnMenuQuickSortItem, Ui5ColumnMenuQuickTotalItem, Ui5ColumnMenuSortEvent, Ui5ColumnMenuSortOrder, Ui5ColumnMenuTotalEvent } from './ui5ColumnMenu'
import { useUi5Messages } from '@ui5-vue/core/ui5Messages'
import { computed, onBeforeUnmount, ref, useId, watch } from 'vue'
import Ui5Button from './Ui5Button.vue'
import { ui5ColumnMenuNextSort, ui5ColumnMenuQuickActionGroups, ui5ColumnMenuSortIcon } from './ui5ColumnMenu'
import { ui5ColumnMenuLocaleMessages, ui5ColumnMenuMessages } from './ui5ColumnMenuMessages'
import { sapIconRegistry } from './ui5IconRegistry'
import Ui5Page from './Ui5Page.vue'
import Ui5ResponsivePopover from './Ui5ResponsivePopover.vue'
import Ui5SegmentedButton from './Ui5SegmentedButton.vue'
import Ui5StepInput from './Ui5StepInput.vue'
import Ui5Switch from './Ui5Switch.vue'
import { registerUi5TableHeaderMenuInstance } from './ui5Table'
import Ui5Title from './Ui5Title.vue'
import Ui5Toolbar from './Ui5Toolbar.vue'
import Ui5ToolbarSpacer from './Ui5ToolbarSpacer.vue'

/**
 * sap.m.table.columnmenu.Menu (SAPUI5 1.153): the popover opened from a table column header ("Column Settings"). Quick
 * actions: QuickSort (a segmented button per sortable item: no sorting, ascending, descending) and QuickGroup (a switch
 * per item), QuickFilter ("Filter By"; the control of a filter item is the slot `filter-<key>`), the generic quick
 * actions (QuickResize and `quickActions` without a category) and the list of items whose panel is the slot
 * `item-<key>`. As in SAPUI5 the generic section is titled "More Column Settings" next to sort, filter or group actions
 * and "Options" on its own, the item list "More Actions" next to quick actions and "Actions" on its own. The header
 * holds the title and a close button; `showTableSettingsButton` adds the "Go to Table Settings" button to the footer
 * (event `tableSettingsPressed`). `openBy(anchor)` and `close()` make it usable as the `headerMenu` of a table column.
 */
defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<{
  id?: string
  quickSortItems?: Ui5ColumnMenuQuickSortItem[]
  quickGroupItems?: Ui5ColumnMenuQuickGroupItem[]
  /** QuickTotal: one independent total toggle per eligible measure. */
  quickTotalItems?: Ui5ColumnMenuQuickTotalItem[]
  /** QuickFilter: one "Filter By" row per item; its control is the slot `filter-<key>`. */
  quickFilterItems?: Array<{ key: string, label: string }>
  items?: Ui5ColumnMenuItem[]
  /** QuickResize: the column width in pixels (the "Resize Column Width (Pixel)" step input, 48 to 2560); the section is hidden without it. */
  resizeWidth?: number
  /** Generic quick actions: a labelled row each with the control in the slot `quick-<key>`, grouped by `category` (default "Options"). */
  quickActions?: Ui5ColumnMenuQuickAction[]
  /** Adds the "Go to Table Settings" button to the footer; pressing it closes the menu and fires `tableSettingsPressed`. */
  showTableSettingsButton?: boolean
}>(), { id: undefined, quickSortItems: () => [], quickGroupItems: () => [], quickTotalItems: () => [], quickFilterItems: () => [], items: () => [], resizeWidth: undefined, quickActions: () => [], showTableSettingsButton: false })
const emit = defineEmits<{
  sort: [event: Ui5ColumnMenuSortEvent]
  group: [event: Ui5ColumnMenuGroupEvent]
  total: [event: Ui5ColumnMenuTotalEvent]
  itemSelect: [event: { key: string }]
  resize: [event: { width: number }]
  itemConfirm: [event: { key: string }]
  itemCancel: [event: { key: string }]
  itemReset: [event: { key: string }]
  tableSettingsPressed: []
  beforeOpen: []
  afterOpen: []
  beforeClose: []
  afterClose: []
}>()
// Quick actions without a category are generic: they share one list with QuickResize (sap.m.table.columnmenu.Category.Generic).
const GENERIC = ''
const quickActionGroups = computed(() => ui5ColumnMenuQuickActionGroups(props.quickActions, GENERIC))
const genericActions = computed(() => quickActionGroups.value.find(group => group.category === GENERIC)?.actions ?? [])
const categoryGroups = computed(() => quickActionGroups.value.filter(group => group.category !== GENERIC))
const generatedId = useId()
const controlId = computed(() => props.id || `ui5-column-menu-${generatedId}`)
const open = ref(false)
const anchor = ref<HTMLElement | null>(null)
const sortItems = ref<Ui5ColumnMenuQuickSortItem[]>(props.quickSortItems.map(item => ({ ...item })))
const groupItems = ref<Ui5ColumnMenuQuickGroupItem[]>(props.quickGroupItems.map(item => ({ ...item })))
const totalItems = ref(props.quickTotalItems.map(item => ({ ...item })))
const visibleItems = computed(() => props.items.filter(item => item.visible !== false))
// The menu is reused for every column: take over the new quick action states whenever the parent passes them.
watch(() => props.quickSortItems, (items) => {
  sortItems.value = items.map(item => ({ ...item }))
})
watch(() => props.quickGroupItems, (items) => {
  groupItems.value = items.map(item => ({ ...item }))
})
watch(() => props.quickTotalItems, (items) => {
  totalItems.value = items.map(item => ({ ...item }))
})
// SAPUI5 counts its own categories (sort, filter, group, total); categories of `quickActions` are an addition of this port.
const hasNonGenericQuickActions = computed(() => sortItems.value.length > 0 || props.quickFilterItems.length > 0 || groupItems.value.length > 0 || totalItems.value.length > 0)
const hasGenericQuickActions = computed(() => props.resizeWidth !== undefined || genericActions.value.length > 0)
const genericTitle = computed(() => hasNonGenericQuickActions.value ? messages.value.moreColumnSettings : messages.value.options)
const itemsTitle = computed(() => hasNonGenericQuickActions.value || hasGenericQuickActions.value ? messages.value.moreActions : messages.value.actions)
const sortOrders: Ui5ColumnMenuSortOrder[] = ['None', 'Ascending', 'Descending']
const messages = useUi5Messages(ui5ColumnMenuMessages, ui5ColumnMenuLocaleMessages)
const sortTitles = computed<Record<Ui5ColumnMenuSortOrder, string>>(() => ({ None: messages.value.sortNone, Ascending: messages.value.sortAscending, Descending: messages.value.sortDescending }))

function openBy(element: HTMLElement | { getDomRef?: () => HTMLElement | null }) {
  const target = element instanceof HTMLElement ? element : element.getDomRef?.() ?? null
  if (!target)
    return false
  anchor.value = target
  emit('beforeOpen')
  open.value = true
  return true
}
function close() {
  open.value = false
}
function onSortChange(item: Ui5ColumnMenuQuickSortItem, key: string) {
  const order = sortOrders.find(entry => entry === key) ?? 'None'
  sortItems.value = ui5ColumnMenuNextSort(sortItems.value, item.key, order)
  emit('sort', { key: item.key, sortOrder: order })
}
function onGroupChange(item: Ui5ColumnMenuQuickGroupItem, value: boolean) {
  groupItems.value = groupItems.value.map(entry => ({ ...entry, grouped: entry.key === item.key ? value : value ? false : entry.grouped }))
  emit('group', { key: item.key, grouped: value })
}
function onTotalChange(item: Ui5ColumnMenuQuickTotalItem, totaled: boolean) {
  totalItems.value = totalItems.value.map(entry => entry.key === item.key ? { ...entry, totaled } : entry)
  emit('total', { key: item.key, totaled })
}
function onAfterClose() {
  open.value = false
  emit('afterClose')
}
const selectedKey = ref<string | null>(null)
const selectedItem = computed(() => visibleItems.value.find(item => item.key === selectedKey.value) ?? null)
// Like the navigation container of SAPUI5, the item panel keeps the width the menu had before it opened the panel.
const menuRoot = ref<HTMLElement>()
const menuWidth = ref<number>()
function selectItem(key: string) {
  menuWidth.value = menuRoot.value?.offsetWidth || undefined
  selectedKey.value = key
  emit('itemSelect', { key })
}
function backToMenu() {
  selectedKey.value = null
}
function confirmItem() {
  if (selectedKey.value)
    emit('itemConfirm', { key: selectedKey.value })
  backToMenu()
}
function cancelItem() {
  if (selectedKey.value)
    emit('itemCancel', { key: selectedKey.value })
  backToMenu()
}
function resetItem() {
  if (selectedKey.value)
    emit('itemReset', { key: selectedKey.value })
}
const resizeValue = ref(props.resizeWidth ?? 0)
watch(() => props.resizeWidth, (width) => {
  resizeValue.value = width ?? 0
})
function pressTableSettings() {
  close()
  emit('tableSettingsPressed')
}
function onResize(value: number) {
  resizeValue.value = value
  emit('resize', { width: value })
}
const api = { getId: () => controlId.value, openBy, close, getAriaHasPopupType: () => 'Dialog', isOpen: () => open.value }
// A table column finds the menu by its id (Ui5TableColumn headerMenu) through the header menu registry.
const unregister = registerUi5TableHeaderMenuInstance(api)
onBeforeUnmount(unregister)
defineExpose(api)
</script>

<template>
  <Ui5ResponsivePopover
    :id="controlId"
    v-bind="$attrs"
    v-model:open="open"
    class="sapMTCMenuPopup"
    :open-by="anchor"
    :title="messages.title"
    :aria-labelled-by="[`${controlId}-title`]"
    placement="VerticalPreferredBottom"
    :show-arrow="false"
    :show-close-button="false"
    :horizontal-scrolling="false"
    @after-open="emit('afterOpen')" @before-close="emit('beforeClose')" @after-close="onAfterClose"
  >
    <template #customHeader>
      <Ui5Toolbar :id="`${controlId}-header`" class="sapMTBHeader-CTX">
        <Ui5Title :id="`${controlId}-title`" :text="messages.title" level="H1" />
        <Ui5ToolbarSpacer />
        <Ui5Button :id="`${controlId}-close`" icon="sap-icon://decline" :tooltip="messages.close" @press="close" />
      </Ui5Toolbar>
    </template>
    <template v-if="showTableSettingsButton" #endButton>
      <Ui5Button :id="`${controlId}-tableSettings`" icon="sap-icon://action-settings" :tooltip="messages.tableSettings" @press="pressTableSettings" />
    </template>
    <div ref="menuRoot" class="sapMTCMenu">
      <div role="region" :aria-label="messages.quickActions" :class="selectedItem ? 'sapMTCMenuQAListHidden' : 'sapMTCMenuQAList'">
        <div v-if="sortItems.length" class="sapMList sapMListBGSolid" style="width: 100%;">
          <div class="sapMIBar sapMTBInactive sapMTB sapMTBNewFlex sapMTBStandard sapMTB-Transparent-CTX sapMOTB sapMListHdr sapMListHdrTBar sapMTBHeader-CTX">
            <h2 class="sapMTitle sapMTitleStyleAuto sapMTitleNoWrap sapMTitleMaxWidth sapMBarChild sapMBarChildFirstChild">
              <span dir="auto" class="sapUiSelectable">{{ messages.sortBy }}</span>
            </h2>
          </div>
          <ul role="list" tabindex="0" class="sapMListItems sapMListUl sapMListShowSeparatorsAll sapMListModeNone">
            <li v-for="(item, index) in sortItems" :key="item.key" tabindex="-1" role="listitem" :aria-setsize="sortItems.length" :aria-posinset="index + 1" class="sapMLIB sapMLIB-CTX sapMLIBShowSeparator sapMLIBTypeInactive sapMLIBFocusable sapMILI">
              <div class="sapMLIBContent">
                <div class="sapMILIContentWrapper sapMILIContentWrapperL">
                  <span class="sapMILILabel">{{ item.label }}</span>
                  <div class="sapMILIDiv sapMILI-CTX">
                    <div>
                      <Ui5SegmentedButton
                        :id="`${controlId}-sort-${item.key}`"
                        :items="sortOrders.map(order => ({ id: `${controlId}-sort-${item.key}-${order}`, key: order, icon: ui5ColumnMenuSortIcon(order), tooltip: sortTitles[order] }))"
                        :selected-key="item.sortOrder ?? 'None'"
                        @update:selected-key="onSortChange(item, $event)"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </li>
          </ul>
        </div>
        <div v-if="quickFilterItems.length" class="sapMList sapMListBGSolid" style="width: 100%;">
          <div class="sapMIBar sapMTBInactive sapMTB sapMTBNewFlex sapMTBStandard sapMTB-Transparent-CTX sapMOTB sapMListHdr sapMListHdrTBar sapMTBHeader-CTX">
            <h2 class="sapMTitle sapMTitleStyleAuto sapMTitleNoWrap sapMTitleMaxWidth sapMBarChild sapMBarChildFirstChild">
              <span dir="auto" class="sapUiSelectable">{{ messages.filterBy }}</span>
            </h2>
          </div>
          <ul role="list" tabindex="0" class="sapMListItems sapMListUl sapMListShowSeparatorsAll sapMListModeNone">
            <li v-for="(item, index) in quickFilterItems" :key="item.key" :aria-setsize="quickFilterItems.length" :aria-posinset="index + 1" tabindex="-1" role="listitem" class="sapMLIB sapMLIB-CTX sapMLIBShowSeparator sapMLIBTypeInactive sapMLIBFocusable sapMILI">
              <div class="sapMLIBContent">
                <div class="sapMILIContentWrapper sapMILIContentWrapperL">
                  <span class="sapMILILabel">{{ item.label }}</span>
                  <div class="sapMILIDiv sapMILI-CTX">
                    <div>
                      <slot :name="`filter-${item.key}`" />
                    </div>
                  </div>
                </div>
              </div>
            </li>
          </ul>
        </div>
        <div v-if="groupItems.length" class="sapMList sapMListBGSolid" style="width: 100%;">
          <div class="sapMIBar sapMTBInactive sapMTB sapMTBNewFlex sapMTBStandard sapMTB-Transparent-CTX sapMOTB sapMListHdr sapMListHdrTBar sapMTBHeader-CTX">
            <h2 class="sapMTitle sapMTitleStyleAuto sapMTitleNoWrap sapMTitleMaxWidth sapMBarChild sapMBarChildFirstChild">
              <span dir="auto" class="sapUiSelectable">{{ messages.groupBy }}</span>
            </h2>
          </div>
          <ul role="list" tabindex="0" class="sapMListItems sapMListUl sapMListShowSeparatorsAll sapMListModeNone">
            <li v-for="(item, index) in groupItems" :key="item.key" tabindex="-1" role="listitem" :aria-setsize="groupItems.length" :aria-posinset="index + 1" class="sapMLIB sapMLIB-CTX sapMLIBShowSeparator sapMLIBTypeInactive sapMLIBFocusable sapMILI">
              <div class="sapMLIBContent">
                <div class="sapMILIContentWrapper sapMILIContentWrapperS">
                  <span class="sapMILILabel">{{ item.label }}</span>
                  <div class="sapMILIDiv sapMILI-CTX">
                    <div>
                      <Ui5Switch :id="`${controlId}-group-${item.key}`" :state="Boolean(item.grouped)" :aria-labelled-by="[]" @update:state="onGroupChange(item, $event)" />
                    </div>
                  </div>
                </div>
              </div>
            </li>
          </ul>
        </div>
        <div v-if="totalItems.length" class="sapMList sapMListBGSolid" style="width: 100%;">
          <div class="sapMIBar sapMTBInactive sapMTB sapMTBNewFlex sapMTBStandard sapMTB-Transparent-CTX sapMOTB sapMListHdr sapMListHdrTBar sapMTBHeader-CTX">
            <h2 class="sapMTitle sapMTitleStyleAuto sapMTitleNoWrap sapMTitleMaxWidth sapMBarChild sapMBarChildFirstChild">
              <span dir="auto" class="sapUiSelectable">{{ messages.aggregateBy }}</span>
            </h2>
          </div>
          <ul class="sapMListItems sapMListUl sapMListShowSeparatorsAll sapMListModeNone">
            <li v-for="item in totalItems" :key="item.key" class="sapMLIB sapMLIB-CTX sapMLIBShowSeparator sapMLIBTypeInactive sapMILI">
              <div class="sapMLIBContent">
                <div class="sapMILIContentWrapper sapMILIContentWrapperS">
                  <span :id="`${controlId}-total-${item.key}-label`" class="sapMILILabel">{{ item.label }}</span>
                  <div class="sapMILIDiv sapMILI-CTX">
                    <Ui5Switch
                      :id="`${controlId}-total-${item.key}`"
                      :state="Boolean(item.totaled)"
                      custom-text-on=" "
                      custom-text-off=" "
                      :aria-labelled-by="[`${controlId}-total-${item.key}-label`]"
                      @update:state="onTotalChange(item, $event)"
                    />
                  </div>
                </div>
              </div>
            </li>
          </ul>
        </div>
        <div v-if="hasGenericQuickActions" class="sapMList sapMListBGSolid" style="width: 100%;">
          <div class="sapMIBar sapMTBInactive sapMTB sapMTBNewFlex sapMTBStandard sapMTB-Transparent-CTX sapMOTB sapMListHdr sapMListHdrTBar sapMTBHeader-CTX">
            <h2 class="sapMTitle sapMTitleStyleAuto sapMTitleNoWrap sapMTitleMaxWidth sapMBarChild sapMBarChildFirstChild">
              <span dir="auto" class="sapUiSelectable">{{ genericTitle }}</span>
            </h2>
          </div>
          <ul role="list" tabindex="0" class="sapMListItems sapMListUl sapMListShowSeparatorsAll sapMListModeNone">
            <li v-if="resizeWidth !== undefined" :aria-setsize="genericActions.length + 1" aria-posinset="1" tabindex="-1" role="listitem" class="sapMLIB sapMLIB-CTX sapMLIBShowSeparator sapMLIBTypeInactive sapMLIBFocusable sapMILI">
              <div class="sapMLIBContent">
                <div class="sapMILIContentWrapper sapMILIContentWrapperL">
                  <span class="sapMILILabel">{{ messages.resizeColumnWidth }}</span>
                  <div class="sapMILIDiv sapMILI-CTX">
                    <div>
                      <Ui5StepInput :id="`${controlId}-resize`" :value="resizeValue" :min="48" :max="2560" width="120px" @update:value="onResize" />
                    </div>
                  </div>
                </div>
              </div>
            </li>
            <li v-for="(action, index) in genericActions" :key="action.key" :aria-setsize="genericActions.length + (resizeWidth !== undefined ? 1 : 0)" :aria-posinset="index + (resizeWidth !== undefined ? 2 : 1)" tabindex="-1" role="listitem" class="sapMLIB sapMLIB-CTX sapMLIBShowSeparator sapMLIBTypeInactive sapMLIBFocusable sapMILI">
              <div class="sapMLIBContent">
                <div class="sapMILIContentWrapper sapMILIContentWrapperL">
                  <span class="sapMILILabel">{{ action.label }}</span>
                  <div class="sapMILIDiv sapMILI-CTX">
                    <div>
                      <slot :name="`quick-${action.key}`" />
                    </div>
                  </div>
                </div>
              </div>
            </li>
          </ul>
        </div>
        <div v-for="group in categoryGroups" :key="group.category" class="sapMList sapMListBGSolid" style="width: 100%;">
          <div class="sapMIBar sapMTBInactive sapMTB sapMTBNewFlex sapMTBStandard sapMTB-Transparent-CTX sapMOTB sapMListHdr sapMListHdrTBar sapMTBHeader-CTX">
            <h2 class="sapMTitle sapMTitleStyleAuto sapMTitleNoWrap sapMTitleMaxWidth sapMBarChild sapMBarChildFirstChild">
              <span dir="auto" class="sapUiSelectable">{{ group.category }}</span>
            </h2>
          </div>
          <ul role="list" tabindex="0" class="sapMListItems sapMListUl sapMListShowSeparatorsAll sapMListModeNone">
            <li v-for="(action, index) in group.actions" :key="action.key" :aria-setsize="group.actions.length" :aria-posinset="index + 1" tabindex="-1" role="listitem" class="sapMLIB sapMLIB-CTX sapMLIBShowSeparator sapMLIBTypeInactive sapMLIBFocusable sapMILI">
              <div class="sapMLIBContent">
                <div class="sapMILIContentWrapper sapMILIContentWrapperL">
                  <span class="sapMILILabel">{{ action.label }}</span>
                  <div class="sapMILIDiv sapMILI-CTX">
                    <div>
                      <slot :name="`quick-${action.key}`" />
                    </div>
                  </div>
                </div>
              </div>
            </li>
          </ul>
        </div>
      </div>
      <div v-if="visibleItems.length" role="region" :aria-label="itemsTitle" :class="selectedItem ? 'sapMTCMenuQAListHidden' : 'sapMTCMenuQAList'">
        <div class="sapMList sapMListBGSolid" style="width: 100%;">
          <div class="sapMIBar sapMTBInactive sapMTB sapMTBNewFlex sapMTBStandard sapMTB-Transparent-CTX sapMOTB sapMListHdr sapMListHdrTBar sapMTBHeader-CTX">
            <h2 class="sapMTitle sapMTitleStyleAuto sapMTitleNoWrap sapMTitleMaxWidth sapMBarChild sapMBarChildFirstChild">
              <span dir="auto" class="sapUiSelectable">{{ itemsTitle }}</span>
            </h2>
          </div>
          <ul role="list" tabindex="0" class="sapMListItems sapMListUl sapMListShowSeparatorsAll sapMListModeNone">
            <li v-for="(item, index) in visibleItems" :key="item.key" tabindex="-1" role="listitem" :aria-setsize="visibleItems.length" :aria-posinset="index + 1" class="sapMLIB sapMLIB-CTX sapMLIBShowSeparator sapMLIBTypeNavigation sapMLIBActionable sapMLIBHoverable sapMLIBFocusable sapMSLI" @click="selectItem(item.key)">
              <div class="sapMLIBContent">
                <span v-if="item.icon" role="presentation" aria-hidden="true" class="sapUiIcon sapUiIconMirrorInRTL sapMSLIImgIcon" :data-sap-ui-icon-content="sapIconRegistry[item.icon.replace('sap-icon://', '')]?.content" style="font-family: SAP-icons;" />
                <div class="sapMSLIDiv">
                  <div class="sapMSLITitleOnly">
                    {{ item.label }}
                  </div>
                </div>
              </div>
              <button :aria-label="messages.navigation" class="sapMBtnBase sapMBtn sapMLIBType sapMLIBImgNav" aria-keyshortcuts="Enter" tabindex="-1" type="button">
                <span class="sapMBtnInner sapMBtnHoverable sapMFocusable sapMBtnIconFirst sapMBtnTransparent"><span role="presentation" aria-hidden="true" class="sapUiIcon sapUiIconMirrorInRTL sapMBtnCustomIcon sapMBtnIcon sapMBtnIconLeft" :data-sap-ui-icon-content="sapIconRegistry['slim-arrow-right']?.content" style="font-family: SAP-icons;" /></span>
                <span class="sapUiInvisibleText">{{ messages.navigation }}</span>
              </button>
            </li>
          </ul>
        </div>
      </div>
      <Ui5Page v-if="selectedItem" :id="`${controlId}-itemPage`" :title="selectedItem.label" show-nav-button class="sapMPageBgTransparent" :style="menuWidth ? { width: `${menuWidth}px` } : undefined" @nav-button-press="backToMenu">
        <template #headerContent>
          <Ui5Button :id="`${controlId}-itemReset`" :text="messages.reset" @press="resetItem" />
        </template>
        <slot :name="`item-${selectedItem.key}`" />
        <template #footer>
          <Ui5Toolbar :id="`${controlId}-itemFooter`">
            <span class="sapMTBSpacer sapMTBSpacerFlex sapMBarChild" />
            <Ui5Button :id="`${controlId}-itemOk`" type="Emphasized" :text="messages.ok" @press="confirmItem" />
            <Ui5Button :id="`${controlId}-itemCancel`" :text="messages.cancel" @press="cancelItem" />
          </Ui5Toolbar>
        </template>
      </Ui5Page>
    </div>
  </Ui5ResponsivePopover>
</template>

<style>
/* sap.m.table.columnmenu.Menu: the quick action lists are at least 21.4375rem (343px) wide, as measured in the SAP Fiori elements
   List Report of SAPUI5 1.154 (the popover is 345px); longer labels widen it. The item panel fits its content. */
.sapMTCMenuQAList {
  min-width: 21.4375rem;
}
.sapMTCMenu > .sapMPage {
  position: relative;
  min-width: 21.4375rem;
  height: auto;
}
.sapMTCMenu > .sapMPage > section,
.sapMTCMenu > .sapMPage > footer {
  position: static;
}
</style>

<style>
.sapMTCMenuQAListHidden {
  display: none;
}
</style>
