<script setup lang="ts">
import type { Component, VNode } from 'vue'
import type { Ui5OverflowToolbarPriority } from './ui5OverflowToolbar'
import type { Ui5ShellBarAvatarEvent, Ui5ShellBarButtonEvent, Ui5ShellBarCopilotEvent, Ui5ShellBarHomeIconEvent, Ui5ShellBarMediaRange, Ui5ShellBarProps } from './ui5ShellBar'
import { cloneVNode, computed, h, onBeforeUnmount, onMounted, reactive, ref, useId, watch } from 'vue'
import { ui5SlotChildren } from './internal/ui5SlotChildren'
import { Ui5BadgeCustomData } from './ui5BadgeCustomData'
import Ui5Image from './Ui5Image.vue'
import Ui5MenuButton from './Ui5MenuButton.vue'
import { getUi5MessagePageMessage } from './ui5MessagePageMessages'
import Ui5OverflowToolbar from './Ui5OverflowToolbar.vue'
import Ui5OverflowToolbarButton from './Ui5OverflowToolbarButton.vue'
import { UI5_SHELL_BAR_MIN_SEARCH_WIDTH_REM, ui5ShellBarAdaptSearch, ui5ShellBarSearchCancel, ui5ShellBarSearchEscape, ui5ShellBarSearchOnRange, ui5ShellBarSearchPressButton, ui5ShellBarSearchPriority } from './ui5SearchManager'
import Ui5SearchManager from './Ui5SearchManager.vue'
import { ui5ShellBarMediaRange, ui5ShellBarNotificationsTooltip, ui5ShellBarTitleControl, ui5ShellBarToolbarControls, ui5ShellBarToolbarPriority } from './ui5ShellBar'
import { getUi5ShellBarMessage } from './ui5ShellBarMessages'
import Ui5ShellBarSearch from './Ui5ShellBarSearch.vue'
import Ui5Title from './Ui5Title.vue'
import Ui5ToolbarSpacer from './Ui5ToolbarSpacer.vue'

/**
 * sap.f.ShellBar (SAPUI5 1.153 ShellBarRenderer, shellBar/Factory, ResponsiveHandler and Accessibility): the application
 * shell header. The left box holds the back and menu buttons, the home icon and an HBox with the title (a MenuButton when
 * the menu has items) and the second title; the right box an OverflowToolbar with search, Joule, notifications and the
 * additional content (the default slot); then the profile Avatar (profile slot) and the product switcher.
 */
const props = withDefaults(defineProps<Ui5ShellBarProps>(), {
  id: undefined,
  title: '',
  secondTitle: '',
  homeIcon: '',
  homeIconTooltip: '',
  showMenuButton: false,
  showNavButton: false,
  showCopilot: false,
  showSearch: false,
  showNotifications: false,
  showProductSwitcher: false,
  notificationsNumber: '',
  menu: null,
})
const emit = defineEmits<{
  homeIconPressed: [event: Ui5ShellBarHomeIconEvent]
  menuButtonPressed: [event: Ui5ShellBarButtonEvent]
  navButtonPressed: [event: Ui5ShellBarButtonEvent]
  copilotPressed: [event: Ui5ShellBarCopilotEvent]
  searchButtonPressed: [event: Ui5ShellBarButtonEvent]
  notificationsPressed: [event: Ui5ShellBarButtonEvent]
  productSwitcherPressed: [event: Ui5ShellBarButtonEvent]
  avatarPressed: [event: Ui5ShellBarAvatarEvent]
}>()
const slots = defineSlots<{ default?: () => unknown, profile?: () => unknown, searchManager?: () => unknown }>()
const generatedId = useId()
const id = computed(() => props.id ?? `ui5-shell-bar-${generatedId}`)
const text = getUi5ShellBarMessage

const root = ref<HTMLElement | null>(null)
/** ResponsiveHandler#_handleResize: the range of the ShellBar width (none before the first rendering). */
const range = ref<Ui5ShellBarMediaRange | null>(null)
const phone = computed(() => range.value === 'Phone')
let resizeObserver: ResizeObserver | undefined
function measure() {
  if (root.value)
    range.value = ui5ShellBarMediaRange(root.value.offsetWidth)
}
onMounted(() => {
  measure()
  if (typeof ResizeObserver !== 'undefined' && root.value) {
    resizeObserver = new ResizeObserver(measure)
    resizeObserver.observe(root.value)
  }
})
onBeforeUnmount(() => resizeObserver?.disconnect())

// The managed search (ShellBar#setSearchManager / #_assignSearch, ResponsiveHandler search handling).
const managerRef = ref<InstanceType<typeof Ui5SearchManager> | null>(null)
const hasManagedSearch = computed(() => ui5SlotChildren(slots.searchManager?.()).some(node => node.type === Ui5SearchManager))
const managerProps = computed(() => managerRef.value?.$props ?? null)
const searchState = reactive({ isOpen: false, userOpened: false, placeholder: false })
const searchOpenTick = ref(false)
const searchInOverflow = ref(false)
const searchValue = ref<string | null>(null)
const searchComponent = ref<InstanceType<typeof Ui5ShellBarSearch> | null>(null)
let shouldCloseOnNextEscape = false
let adaptTimer: ReturnType<typeof setTimeout> | undefined
const extraLarge = computed(() => range.value === 'ExtraLargeDesktop')
const fullSearch = computed(() => searchState.placeholder || (phone.value && searchState.isOpen))
function applySearchState(next: { isOpen: boolean, userOpened: boolean, placeholder: boolean }) {
  const wasOpen = searchState.isOpen
  Object.assign(searchState, next)
  if (next.isOpen !== wasOpen)
    searchOpenTick.value = next.isOpen && !extraLarge.value
}
/** ResponsiveHandler#_adaptSearch: below 12rem the search takes the full width (sapFShellBarFullSearch). */
function adaptSearch() {
  if (!hasManagedSearch.value || phone.value)
    return
  const element = searchComponent.value?.getDomRef() ?? root.value?.querySelector<HTMLElement>('.sapFShellBarSearch') ?? null
  if (!element)
    return
  const minWidth = UI5_SHELL_BAR_MIN_SEARCH_WIDTH_REM * (Number.parseFloat(getComputedStyle(document.documentElement).fontSize) || 16)
  const result = ui5ShellBarAdaptSearch({ placeholder: searchState.placeholder, width: element.offsetWidth, minWidth, hasOpenTick: searchOpenTick.value })
  searchState.placeholder = result.placeholder
  if (result.removeOpenTick)
    searchOpenTick.value = false
  if (result.adaptAgain)
    adaptSearch()
}
function scheduleAdapt() {
  clearTimeout(adaptTimer)
  adaptTimer = setTimeout(adaptSearch, 100)
}
watch(range, (value) => {
  if (!value || !hasManagedSearch.value)
    return
  const result = ui5ShellBarSearchOnRange({ ...searchState }, value)
  applySearchState(result.state)
  if (result.adapt)
    scheduleAdapt()
})
watch(hasManagedSearch, (has) => {
  if (has && range.value === 'ExtraLargeDesktop') {
    applySearchState({ ...searchState, isOpen: true })
    scheduleAdapt()
  }
  if (!has)
    applySearchState({ isOpen: false, userOpened: false, placeholder: false })
})
watch(managerRef, (manager) => {
  manager?._register({ suggest: show => searchComponent.value?.suggest(show) })
  searchValue.value = managerProps.value?.value ?? null
})
watch(() => managerProps.value?.value, (value) => {
  searchValue.value = value ?? null
})
onBeforeUnmount(() => clearTimeout(adaptTimer))
function fireManager(name: 'search' | 'liveChange' | 'suggest', parameters: Record<string, unknown>) {
  managerRef.value?._fire(name, parameters)
}
function onSearchButtonPress() {
  const result = ui5ShellBarSearchPressButton({ ...searchState }, searchValue.value ?? '', range.value)
  if (result.fireSearch)
    fireManager('search', { query: searchValue.value ?? '', clearButtonPressed: false })
  applySearchState(result.state)
}
function onSearchCancel() {
  applySearchState(ui5ShellBarSearchCancel({ ...searchState }))
}
function onSearchEscape(event: { suggestionsOpen: boolean }) {
  const result = ui5ShellBarSearchEscape({ ...searchState }, { suggestionsOpen: event.suggestionsOpen, shouldCloseOnNextEscape })
  shouldCloseOnNextEscape = result.shouldCloseOnNextEscape
  applySearchState(result.state)
}
function onSearchLiveChange(event: { newValue: string }) {
  searchValue.value = event.newValue
  shouldCloseOnNextEscape = !event.newValue
  fireManager('liveChange', { newValue: event.newValue })
}
function onSearchSearch(event: { query: string, clearButtonPressed: boolean }) {
  if (event.clearButtonPressed)
    shouldCloseOnNextEscape = false
  fireManager('search', { query: event.query, clearButtonPressed: event.clearButtonPressed })
}
function onSearchSuggest(event: { suggestValue: string }) {
  fireManager('suggest', { suggestValue: event.suggestValue })
}
/** The Search control (props of the SearchManager and the open state) for the toolbar or the ExtraLargeDesktop position. */
function renderSearch(inToolbar: boolean) {
  const manager = managerProps.value
  const priority = ui5ShellBarSearchPriority({ isOpen: searchState.isOpen, inOverflow: searchInOverflow.value, phoneMode: phone.value })
  return h(Ui5ShellBarSearch as Component, {
    ref: searchComponent,
    id: manager ? `${id.value}-search-${manager.id ?? 'manager'}` : `${id.value}-search`,
    class: 'sapFShellBarItem',
    isOpen: searchState.isOpen,
    phoneMode: phone.value,
    fullWidth: fullSearch.value,
    openTick: searchOpenTick.value,
    value: searchValue.value,
    placeholder: manager?.placeholder ?? getUi5MessagePageMessage('FACETFILTER_SEARCH'),
    maxLength: manager?.maxLength ?? 0,
    enabled: manager?.enabled ?? true,
    enableSuggestions: manager?.enableSuggestions ?? false,
    suggestionItems: manager?.suggestionItems ?? [],
    ...(inToolbar && priority ? { layoutData: { priority } } : {}),
    onSearchButtonPress,
    onCancelPress: onSearchCancel,
    onEscape: onSearchEscape,
    onLiveChange: onSearchLiveChange,
    onSearch: onSearchSearch,
    onSuggest: onSearchSuggest,
    onEnterOverflow: () => {
      searchInOverflow.value = true
    },
    onExitOverflow: () => {
      searchInOverflow.value = false
    },
  })
}
/** The SearchManager element itself (mounted for its events and value; it renders nothing). */
function renderManager() {
  const node = ui5SlotChildren(slots.searchManager?.()).find(entry => entry.type === Ui5SearchManager)
  return node ? cloneVNode(node, { ref: managerRef }, true) : null
}

function element(suffix: string) {
  return typeof document === 'undefined' ? null : document.getElementById(`${id.value}-${suffix}`)
}

/** ShellBar#_assignControlsToAdditionalBox */
const menuItemCount = computed(() => {
  const menu = props.menu
  if (!menu)
    return 0
  return 'getItems' in menu && typeof menu.getItems === 'function' ? menu.getItems().length : ('items' in menu ? menu.items?.length ?? 0 : 0)
})
const titleControl = computed(() => ui5ShellBarTitleControl({ title: props.title, showMenuButton: props.showMenuButton, menuItemCount: menuItemCount.value }))
/** ResponsiveHandler#_transformTitleControlMobile: with a home icon, the Phone range shows it in the MenuButton (no text). */
const phoneTitle = computed(() => phone.value && Boolean(props.homeIcon))
const homeIconVisible = computed(() => !(phoneTitle.value && titleControl.value === 'megaMenu'))
const homeIconTooltip = computed(() => props.homeIconTooltip || text('SHELLBAR_LOGO_TOOLTIP'))

/** Joule: Factory#getCopilot toggles the icon and sapFShellBarItemActive on press. */
const copilotActive = ref(false)
function onCopilotPress() {
  copilotActive.value = !copilotActive.value
  emit('copilotPressed', { image: null, button: element('copilot') })
}

/** Notifications badges (ShellBar#_updateNotificationsIndicators): the button's, and the overflow button's while it is in the overflow. */
const notificationsBadge = new Ui5BadgeCustomData({ value: props.notificationsNumber, animation: 'Update' })
const overflowBadge = new Ui5BadgeCustomData({ value: props.notificationsNumber, animation: 'Update' })
const toolbarControls = computed(() => ui5ShellBarToolbarControls(props))
const notificationsIndex = computed(() => {
  const index = toolbarControls.value.indexOf('notifications')
  return index < 0 ? -1 : index + 1
})
const notificationsInOverflow = ref(false)
function onOverflowChange(indices: number[]) {
  notificationsInOverflow.value = notificationsIndex.value >= 0 && indices.includes(notificationsIndex.value)
}
/**
 * ShellBar#_updateNotificationsIndicators hides the overflow button's badge unless the notifications button is in the
 * overflow when the number changes. Its _onBeforeEnterOverflow / _onAfterExitOverflow hooks look for the overflow button
 * on the ShellBar's parent, so in SAPUI5 1.153 entering or leaving the overflow does not toggle it.
 */
const overflowBadgeShown = ref(false)
watch(() => props.notificationsNumber, (value) => {
  notificationsBadge.setValue(value)
  overflowBadge.setValue(value)
  overflowBadgeShown.value = notificationsInOverflow.value
})
const notificationsBadgeText = (value: string) => value + text('SHELLBAR_NOTIFICATIONS_TOOLTIP')
const notificationsTooltip = computed(() => ui5ShellBarNotificationsTooltip(text('SHELLBAR_NOTIFICATIONS_TOOLTIP'), props.notificationsNumber, notificationsInOverflow.value))

function layoutData(own?: Ui5OverflowToolbarPriority) {
  return { priority: ui5ShellBarToolbarPriority(phone.value, own) }
}
/** ShellBar#_assignControlsToOverflowToolbar (rendered inline so the slot content stays reactive). */
function toolbarContent(): VNode[] {
  const content: VNode[] = [h(Ui5ToolbarSpacer as Component, { id: `${id.value}-spacer`, class: 'sapFShellBarItem' })]
  if (hasManagedSearch.value && !extraLarge.value)
    content.push(renderSearch(true))
  for (const control of toolbarControls.value) {
    if (control === 'search') {
      content.push(h(Ui5OverflowToolbarButton as Component, { id: `${id.value}-search`, class: 'sapFShellBarItem', text: text('SHELLBAR_SEARCH_TOOLTIP'), icon: 'sap-icon://search', type: 'Transparent', tooltip: text('SHELLBAR_SEARCH_TOOLTIP'), ariaLabel: text('SHELLBAR_SEARCH_TOOLTIP'), layoutData: layoutData(), onPress: () => emit('searchButtonPressed', { button: element('search') }) }))
    }
    else if (control === 'copilot') {
      content.push(h(Ui5OverflowToolbarButton as Component, { id: `${id.value}-copilot`, class: ['sapFShellBarAssistantBtn', 'sapFShellBarItem', { sapFShellBarItemActive: copilotActive.value }], text: text('SHELLBAR_COPILOT_TOOLTIP'), icon: copilotActive.value ? 'sap-icon://da-2' : 'sap-icon://da', type: 'Transparent', tooltip: text('SHELLBAR_COPILOT_TOOLTIP'), layoutData: layoutData(), onPress: onCopilotPress }))
    }
    else {
      content.push(h(Ui5OverflowToolbarButton as Component, { id: `${id.value}-notifications`, class: 'sapFButtonNotifications sapFShellBarItem', text: text('SHELLBAR_NOTIFICATIONS_TOOLTIP'), icon: 'sap-icon://bell', type: 'Transparent', ariaHasPopup: 'Dialog', tooltip: notificationsTooltip.value, customData: props.notificationsNumber ? [notificationsBadge] : [], _badgeText: notificationsBadgeText, layoutData: layoutData(), onPress: () => emit('notificationsPressed', { button: element('notifications') }) }))
    }
  }
  // AdditionalContentSupport#_prepareNewAdditionalControl: Low priority unless the control has layout data.
  for (const node of ui5SlotChildren(slots.default?.())) {
    const own = (node.props?.layoutData ?? node.props?.['layout-data']) as { priority?: Ui5OverflowToolbarPriority } | undefined
    content.push(cloneVNode(node, { class: 'sapFShellBarItem', layoutData: own && !phone.value ? own : layoutData(own?.priority) }))
  }
  return content
}
function renderToolbar() {
  return h(Ui5OverflowToolbar as Component, {
    id: `${id.value}-overflowToolbar`,
    class: 'sapFShellBarOTB',
    design: 'Transparent',
    _rootAccessibilityRole: 'none',
    _overflowButtonClass: 'sapFShellBarItem sapFShellBarOverflowButton',
    _overflowButtonCustomData: props.showNotifications && props.notificationsNumber && overflowBadgeShown.value ? [overflowBadge] : undefined,
    _overflowButtonBadgeText: notificationsBadgeText,
    _onOverflowChange: onOverflowChange,
    style: 'Clear',
  }, { default: toolbarContent })
}

/** The profile Avatar (ShellBar#setProfile): XS, the "Profile" tooltip and sapFShellBarProfile. */
function renderProfile() {
  const node = ui5SlotChildren(slots.profile?.())[0]
  if (!node)
    return null
  return cloneVNode(node, {
    'displaySize': 'XS',
    'tooltip': text('SHELLBAR_PROFILE_TOOLTIP'),
    'class': 'sapFShellBarProfile',
    'aria-label': text('SHELLBAR_PROFILE_TOOLTIP'),
    'ariaHasPopup': 'Menu',
    'onPress': () => emit('avatarPressed', { avatar: node.props?.id ? document.getElementById(String(node.props.id)) : root.value?.querySelector<HTMLElement>('.sapFShellBarProfile') ?? null }),
  })
}

defineExpose({
  getId: () => id.value,
  getDomRef: () => root.value,
  getTitle: () => props.title,
  getSecondTitle: () => props.secondTitle,
  getHomeIcon: () => props.homeIcon,
  getShowNotifications: () => props.showNotifications,
  getNotificationsNumber: () => props.notificationsNumber,
  _getCurrentMediaRange: () => range.value,
})
</script>

<template>
  <div
    :id="id"
    ref="root"
    :data-sap-ui="id"
    role="banner"
    :aria-label="text('SHELLBAR_CONTAINER_LABEL')"
    class="sapFShellBar"
    :class="[{ sapFShellBarNotifications: showNotifications, sapFShellBarCopilot: showCopilot, sapFShellBarWithSearch: hasManagedSearch, sapFShellBarSearchIsOpen: hasManagedSearch && searchState.isOpen, sapFShellBarFullSearch: hasManagedSearch && fullSearch }, range && `sapFShellBarSize${range}`]"
  >
    <div v-if="title && !showMenuButton" :id="`${id}-titleHidden`" role="heading" aria-level="1" aria-hidden="true" class="sapFShellBarTitleHidden">
      {{ title }}
    </div>
    <div class="sapFShellBarOLHB">
      <Ui5OverflowToolbarButton v-if="showNavButton" :id="`${id}-navButton`" class="sapFShellBarItem" icon="sap-icon://nav-back" type="Transparent" :tooltip="text('SHELLBAR_BACK_TOOLTIP')" :aria-label="text('SHELLBAR_BACK_TOOLTIP')" @press="emit('navButtonPressed', { button: element('navButton') })" />
      <Ui5OverflowToolbarButton v-if="showMenuButton" :id="`${id}-menuButton`" class="sapFShellBarItem" aria-has-popup="Menu" icon="sap-icon://menu2" type="Transparent" :tooltip="text('SHELLBAR_MENU_TOOLTIP')" :aria-label="text('SHELLBAR_MENU_TOOLTIP')" @press="emit('menuButtonPressed', { button: element('menuButton') })" />
      <Ui5Image v-if="homeIcon" :id="`${id}-homeIcon`" class="sapFShellBarHomeIcon sapFShellBarItem" :src="homeIcon" :density-aware="false" :tooltip="homeIconTooltip" :visible="homeIconVisible" @press="emit('homeIconPressed', { icon: element('homeIcon') })" />
      <!-- Factory#getAdditionalBox: HBox (alignItems Center) with the FlexItemData of the titles. -->
      <div :id="`${id}-additionalBox`" :data-sap-ui="`${id}-additionalBox`" class="sapMFlexBox sapMHBox sapMFlexBoxJustifyStart sapMFlexBoxAlignItemsCenter sapMFlexBoxWrapNoWrap sapMFlexBoxAlignContentStretch sapMFlexBoxBGTransparent sapFShellBarOAHB">
        <div v-if="titleControl" :id="`${id}-titleData`" class="sapMFlexItemAlignAuto sapMFlexBoxBGTransparent sapMFlexItem" style="order: 0; flex: 0 0 auto; min-height: auto; min-width: 0px; max-width: 100%;">
          <Ui5MenuButton v-if="titleControl === 'megaMenu'" :id="`${id}-megaMenu`" class="sapFSHMegaMenu sapFShellBarItem" type="Transparent" :icon-density-aware="false" :text="phoneTitle ? '' : title" :icon="phoneTitle ? homeIcon : ''" :menu="menu" />
          <Ui5Title v-else :id="`${id}-primaryTitle`" class="sapFShellBarPrimaryTitle sapFShellBarItem" title-style="H6" level="H1" :text="phoneTitle ? '' : title" />
        </div>
        <div v-if="secondTitle" :id="`${id}-secondTitleData`" class="sapMFlexItemAlignAuto sapMFlexBoxBGTransparent sapMFlexItem" :class="{ sapUiHiddenPlaceholder: phone }" style="order: 0; flex: 0 2 auto; min-height: auto; min-width: 1px;">
          <Ui5Title :id="`${id}-secondTitle`" class="sapFShellBarSecondTitle sapFShellBarItem" title-style="H6" :text="secondTitle" :visible="!phone" _aria-level="2" />
        </div>
      </div>
    </div>
    <component :is="renderManager()" />
    <component :is="hasManagedSearch && extraLarge ? renderSearch(false) : null" />
    <div class="sapFShellBarORHB">
      <component :is="renderToolbar()" />
    </div>
    <component :is="renderProfile()" />
    <Ui5OverflowToolbarButton v-if="showProductSwitcher" :id="`${id}-productSwitcher`" class="sapFShellBarGridButton sapFShellBarItem" aria-has-popup="Menu" :text="text('SHELLBAR_PRODUCTS_TOOLTIP')" icon="sap-icon://grid" type="Transparent" :tooltip="text('SHELLBAR_PRODUCTS_TOOLTIP')" :aria-label="text('SHELLBAR_PRODUCTS_TOOLTIP')" @press="emit('productSwitcherPressed', { button: element('productSwitcher') })" />
  </div>
</template>
