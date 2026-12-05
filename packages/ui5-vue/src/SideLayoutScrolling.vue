<script setup lang="ts">
import type { SideLayoutScrollingExposed, SideLayoutScrollingProps, SideLayoutScrollOptions, SideLayoutSectionRegistration } from './sideLayoutScrolling'
import type { Ui5IconTabSelectEvent } from './ui5IconTabHeader'
import { useUi5Messages } from '@ui5-vue/core/ui5Messages'
import { computed, onMounted, provide, shallowRef, useTemplateRef, watch } from 'vue'
import { sideLayoutScrollingKey, sortRegistrationsByDocumentOrder } from './sideLayoutScrolling'
import SideLayoutScrollingNav from './SideLayoutScrollingNav.vue'
import SideLayoutScrollingProgress from './SideLayoutScrollingProgress.vue'
import Ui5Button from './Ui5Button.vue'
import Ui5IconTabHeader from './Ui5IconTabHeader.vue'
import { sideLayoutMessages } from './ui5SideLayoutMessages'
import Ui5Text from './Ui5Text.vue'
import Ui5Title from './Ui5Title.vue'
import Ui5Toolbar from './Ui5Toolbar.vue'
import { useSideLayoutScrollSpy } from './useSideLayoutScrollSpy'

const props = withDefaults(defineProps<SideLayoutScrollingProps>(), {
  title: undefined,
  subtitle: undefined,
  tabs: undefined,
  tabsLabel: undefined,
  navTitle: undefined,
  showBack: false,
  backLabel: undefined,
  headerCollapsible: true,
  collapseHeaderLabel: undefined,
  expandHeaderLabel: undefined,
  navigationLabel: undefined,
  collapseNavigationLabel: undefined,
  expandNavigationLabel: undefined,
  sideToggleLabel: undefined,
  sideTitle: undefined,
  navCollapsible: true,
  navWidth: '15rem',
  sideWidth: '20rem',
  compactBreakpoint: 900,
  scrollOffset: 24,
  smoothScroll: true,
  showProgress: true,
  height: '100%',
})

const emit = defineEmits<{
  /** The back button above the title was pressed. */
  back: []
  /** A navigation entry was chosen by the user (not fired for scroll-driven changes). */
  navigate: [id: string]
}>()

defineSlots<{
  /** The scrolling page: put `SideLayoutScrollingSection`s here. */
  default?: () => unknown
  /** Replaces the title text. */
  title?: () => unknown
  /** Status badges next to the title. */
  badges?: () => unknown
  /** Actions on the right of the title row. */
  actions?: () => unknown
  /** Application chrome on the right of the back row (search, notifications, user …). */
  topBar?: () => unknown
  /** A row below the title row that stays visible, for example a toolbar. */
  subheader?: () => unknown
  /** Pinned content above the generated navigation (for example a "To Dos" entry). */
  navTop?: () => unknown
  navBottom?: () => unknown
  side?: () => unknown
  footer?: () => unknown
}>()
/** Id of the section being read. Writing it scrolls to that section. */
const activeSection = defineModel<string | undefined>('activeSection')
/** Key of the selected tab (see `tabs`). */
const activeTab = defineModel<string | undefined>('activeTab')
/** Folds the title row away. */
const headerCollapsed = defineModel<boolean>('headerCollapsed', { default: false })
/** Hides the navigation (a slim rail with an expand button remains). */
const navCollapsed = defineModel<boolean>('navCollapsed', { default: false })
/** Shows the side panel (wide layouts). In compact layouts it opens as a drawer instead. */
const sideOpen = defineModel<boolean>('sideOpen', { default: true })

// Texts: the label props win, otherwise the bundle of the current language is used.
const messages = useUi5Messages(sideLayoutMessages)
const labels = computed(() => ({
  back: props.backLabel ?? messages.value.back,
  tabs: props.tabsLabel ?? messages.value.pageSections,
  navigation: props.navigationLabel ?? messages.value.sections,
  collapseHeader: props.collapseHeaderLabel ?? messages.value.collapseHeader,
  expandHeader: props.expandHeaderLabel ?? messages.value.expandHeader,
  hideNavigation: props.collapseNavigationLabel ?? messages.value.hideNavigation,
  showNavigation: props.expandNavigationLabel ?? messages.value.showNavigation,
  toggleDetails: props.sideToggleLabel ?? messages.value.toggleDetails,
}))

// --- Section registry ---------------------------------------------------------------------------
const registrations = shallowRef<readonly SideLayoutSectionRegistration[]>([])
const orderVersion = shallowRef(0)
provide(sideLayoutScrollingKey, {
  register(registration) {
    registrations.value = [...registrations.value, registration]
    return () => {
      registrations.value = registrations.value.filter(item => item !== registration)
    }
  },
  notifyElementChange() {
    orderVersion.value++
  },
})
const orderedRegistrations = computed(() => {
  void orderVersion.value
  return sortRegistrationsByDocumentOrder(registrations.value)
})
const visibleRegistrations = computed(() => orderedRegistrations.value.filter(item => item.definition.value.visible))
const sectionDefinitions = computed(() => visibleRegistrations.value.map(item => item.definition.value))
const sectionIdsKey = computed(() => sectionDefinitions.value.map(section => section.id).join('\u0000'))

// --- Scroll spy ---------------------------------------------------------------------------------
const scroller = useTemplateRef<HTMLElement>('scroller')
const spy = useSideLayoutScrollSpy({
  container: scroller,
  sections: () => visibleRegistrations.value.map(item => ({ id: item.definition.value.id, element: item.element.value })),
  offset: () => props.scrollOffset,
  smooth: () => props.smoothScroll,
})

function hasSection(id: string | null | undefined): id is string {
  return id != null && sectionDefinitions.value.some(section => section.id === id)
}

function scrollToSection(id: string, options?: SideLayoutScrollOptions) {
  return spy.scrollToSection(id, options)
}

function onNavigate(id: string) {
  emit('navigate', id)
  activeSection.value = id
  // Focus deliberately stays on the navigation entry so keyboard users can keep moving through it.
  spy.scrollToSection(id)
}

// The spy is the source of truth while scrolling; the model mirrors it and can also drive it
// (for example from a route hash).
watch(spy.activeId, (id) => {
  if (id && id !== activeSection.value)
    activeSection.value = id
})
watch(activeSection, (id) => {
  if (hasSection(id) && id !== spy.activeId.value)
    spy.scrollToSection(id)
})

// Sections come and go (tabs, permissions, data). Resolve a requested section once they are in
// the DOM; if the section that was being read disappeared, start again at the top.
watch(sectionIdsKey, async () => {
  await Promise.resolve()
  const requested = activeSection.value
  if (hasSection(requested))
    spy.scrollToSection(requested, { smooth: false })
  else if (!hasSection(spy.activeId.value))
    spy.scrollToTop()
  spy.refresh()
})
onMounted(() => {
  if (hasSection(activeSection.value))
    spy.scrollToSection(activeSection.value, { smooth: false })
})

// --- Tabs ---------------------------------------------------------------------------------------
const selectedTab = computed(() => activeTab.value ?? props.tabs?.find(tab => tab.visible !== false)?.key)
function onTabSelect(event: Ui5IconTabSelectEvent) {
  activeTab.value = event.parameters.key
}

// --- Responsive state ---------------------------------------------------------------------------
const root = useTemplateRef<HTMLElement>('root')
const compact = shallowRef(false)
const drawerOpen = shallowRef(false)
watch(root, (element, _previous, onCleanup) => {
  if (!element)
    return
  const update = (width: number) => {
    compact.value = width < props.compactBreakpoint
  }
  update(element.getBoundingClientRect().width)
  if (typeof ResizeObserver === 'undefined')
    return
  const observer = new ResizeObserver(entries => update(entries[0]?.contentRect.width ?? element.clientWidth))
  observer.observe(element)
  onCleanup(() => observer.disconnect())
}, { immediate: true, flush: 'post' })
watch(compact, (isCompact) => {
  if (!isCompact)
    drawerOpen.value = false
})

const navHidden = computed(() => navCollapsed.value && !compact.value)
const sidePanelVisible = computed(() => compact.value ? drawerOpen.value : sideOpen.value)
function toggleSide() {
  if (compact.value)
    drawerOpen.value = !drawerOpen.value
  else
    sideOpen.value = !sideOpen.value
}
function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && compact.value && drawerOpen.value) {
    drawerOpen.value = false
    event.stopPropagation()
  }
}

const rootStyle = computed(() => ({
  '--sls-nav-width': props.navWidth,
  '--sls-side-width': props.sideWidth,
  '--sls-scroll-offset': `${props.scrollOffset}px`,
  'height': props.height,
}))

defineExpose<SideLayoutScrollingExposed>({
  scrollToSection,
  scrollToTop: options => spy.scrollToTop(options),
  getActiveSection: () => spy.activeId.value,
  refresh: spy.refresh,
})
</script>

<template>
  <div
    ref="root"
    class="sls"
    :class="{ 'sls--compact': compact, 'sls--scrolled': spy.scrolled.value, 'sls--side-open': sidePanelVisible, 'sls--header-collapsed': headerCollapsed }"
    :style="rootStyle"
    @keydown="onKeydown"
  >
    <header class="sls__header">
      <div v-if="showBack || $slots.topBar" class="sls__topbar">
        <Ui5Button
          v-if="showBack"
          class="sls__back"
          icon="sap-icon://nav-back"
          type="Transparent"
          :text="labels.back"
          @press="emit('back')"
        />
        <div v-if="$slots.topBar" class="sls__topbar-end">
          <slot name="topBar" />
        </div>
      </div>

      <div v-show="!headerCollapsed" class="sls__titlerow">
        <div class="sls__heading">
          <slot name="title">
            <Ui5Title v-if="title" class="sls__title" :text="title" level="H1" title-style="H2" />
          </slot>
          <Ui5Text v-if="subtitle" class="sls__subtitle" :text="subtitle" />
          <div v-if="$slots.badges" class="sls__badges">
            <slot name="badges" />
          </div>
        </div>
        <div class="sls__actions">
          <slot name="actions" />
          <Ui5Button
            v-if="$slots.side"
            icon="sap-icon://detail-view"
            type="Transparent"
            :tooltip="labels.toggleDetails"
            :aria-label="labels.toggleDetails"
            :aria-expanded="sidePanelVisible"
            @press="toggleSide"
          />
        </div>
      </div>

      <div v-if="$slots.subheader" v-show="!headerCollapsed" class="sls__subheader">
        <slot name="subheader" />
      </div>

      <Ui5Button
        v-if="headerCollapsible"
        class="sls__collapse"
        :icon="headerCollapsed ? 'sap-icon://slim-arrow-down' : 'sap-icon://slim-arrow-up'"
        :tooltip="headerCollapsed ? labels.expandHeader : labels.collapseHeader"
        :aria-label="headerCollapsed ? labels.expandHeader : labels.collapseHeader"
        :aria-expanded="!headerCollapsed"
        @press="headerCollapsed = !headerCollapsed"
      />
      <SideLayoutScrollingProgress v-if="showProgress" :ratio="spy.scrollRatio" />
    </header>

    <div class="sls__body">
      <aside class="sls__nav" :class="{ 'sls__nav--hidden': navHidden }">
        <div v-show="!navHidden" class="sls__nav-content">
          <div v-if="$slots.navTop && !compact" class="sls__nav-top">
            <slot name="navTop" />
          </div>
          <SideLayoutScrollingNav
            :sections="sectionDefinitions"
            :active-id="spy.activeId"
            :compact="compact"
            :title="navTitle"
            :label="labels.navigation"
            @navigate="onNavigate"
          />
          <div v-if="$slots.navBottom && !compact" class="sls__nav-bottom">
            <slot name="navBottom" />
          </div>
        </div>
        <div v-if="navCollapsible && !compact" class="sls__nav-toggle">
          <Ui5Button
            :icon="navCollapsed ? 'sap-icon://open-command-field' : 'sap-icon://close-command-field'"
            type="Transparent"
            :tooltip="navCollapsed ? labels.showNavigation : labels.hideNavigation"
            :aria-label="navCollapsed ? labels.showNavigation : labels.hideNavigation"
            :aria-expanded="!navCollapsed"
            @press="navCollapsed = !navCollapsed"
          />
        </div>
      </aside>

      <div class="sls__center">
        <div v-if="tabs?.length" class="sls__tabs">
          <Ui5IconTabHeader
            :items="tabs"
            :selected-key="selectedTab"
            mode="Inline"
            background-design="Transparent"
            :aria-texts="{ headerLabel: labels.tabs }"
            @select="onTabSelect"
          />
        </div>
        <main ref="scroller" class="sls__main" tabindex="-1">
          <div class="sls__content">
            <slot />
          </div>
        </main>
      </div>

      <template v-if="$slots.side">
        <div v-if="compact && drawerOpen" class="sls__backdrop" aria-hidden="true" @click="drawerOpen = false" />
        <aside v-show="sidePanelVisible" class="sls__side" :aria-label="sideTitle ?? labels.toggleDetails">
          <Ui5Title v-if="sideTitle" :text="sideTitle" level="H2" title-style="H5" />
          <slot name="side" />
        </aside>
      </template>
    </div>

    <Ui5Toolbar v-if="$slots.footer" class="sls__footer" design="Transparent">
      <slot name="footer" />
    </Ui5Toolbar>
  </div>
</template>

<style scoped>
.sls {
  position: relative;
  display: flex;
  flex-direction: column;
  min-height: 0;
  overflow: hidden;
  color: var(--sapTextColor, #1d2d3e);
  font-family: var(--sapFontFamily, inherit);
  background: var(--sls-background, var(--sapBaseColor, #fff));
}

/* --- Header -------------------------------------------------------------------------------------- */
.sls__header {
  position: relative;
  z-index: 3;
  flex-shrink: 0;
  background: var(--sls-header-background, var(--sapBaseColor, #fff));
  border-bottom: 1px solid var(--sapList_BorderColor, #d9d9d9);
  transition: box-shadow 160ms ease;
}

.sls--scrolled .sls__header {
  box-shadow: var(--sapContent_HeaderShadow, 0 2px 4px rgb(0 0 0 / 8%));
}

.sls__topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  min-height: 3rem;
  padding: 0 0.75rem;
}

.sls__topbar-end {
  display: flex;
  align-items: center;
  gap: 0.25rem;
  margin-inline-start: auto;
}

.sls__titlerow {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  min-height: 3.5rem;
  padding: 0.25rem 1.5rem 0.75rem;
}

.sls__heading {
  display: flex;
  flex: 1;
  align-items: baseline;
  gap: 0.75rem;
  min-width: 0;
}

.sls__title {
  overflow: hidden;
  font-weight: 700;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.sls__subtitle {
  flex-shrink: 0;
  color: var(--sapContent_LabelColor, #556b82);
}

.sls__badges {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: 0.25rem;
  align-self: center;
}

.sls__actions {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: 0.25rem;
}

.sls__subheader {
  padding: 0 1.5rem;
  overflow-x: auto;
}

/* The chevron that folds the title row away sits centred on the header border. */
.sls__collapse {
  position: absolute;
  inset-block-end: 0;
  inset-inline-start: 50%;
  z-index: 4;
  transform: translate(-50%, 50%);
}

[dir='rtl'] .sls__collapse {
  transform: translate(50%, 50%);
}

/* --- Body ---------------------------------------------------------------------------------------- */
.sls__body {
  position: relative;
  display: flex;
  flex: 1;
  min-height: 0;
}

.sls__nav {
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  width: var(--sls-nav-width);
  min-height: 0;
  padding-block-start: 1.25rem;
  padding-inline-start: 1.5rem;
  background: var(--sls-nav-background, var(--sapBaseColor, #fff));
}

.sls__nav--hidden {
  width: 3rem;
}

.sls__nav-content {
  flex: 1;
  min-height: 0;
  overflow: hidden auto;
}

/* Pinned entries (for example "To Dos") share the guide line of the section list. */
.sls__nav-top {
  margin: 0 0.5rem 0.5rem;
  border-inline-start: 1px solid var(--sapList_BorderColor, #d9d9d9);
}

.sls__nav-bottom {
  padding: 0.5rem;
}

.sls__nav-toggle {
  display: flex;
  justify-content: flex-start;
  padding: 0.5rem;
}

.sls__nav--hidden .sls__nav-toggle {
  flex: 1;
  align-items: flex-start;
  padding: 0 0.25rem;
}

.sls__center {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
}

/* Lines up with the content below: same column, same padding. border-box keeps the padding inside the
   column (width: 100% plus padding used to push the tab header over the side panel). */
.sls__tabs {
  box-sizing: border-box;
  flex-shrink: 0;
  width: 100%;
  max-width: calc(var(--sls-content-max-width, 64rem) + 3rem);
  /* Clears the lower half of the header chevron that sits on the border above. */
  padding: 0.5rem 1.5rem 0;
  margin-inline: auto;
}

.sls__main {
  flex: 1;
  min-height: 0;
  overflow: hidden auto;
  outline: none;
  overscroll-behavior: contain;
}

.sls__content {
  max-width: var(--sls-content-max-width, 64rem);
  padding: 1.5rem;
  margin-inline: auto;
}

.sls__side {
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  gap: 1rem;
  width: var(--sls-side-width);
  padding: 1.5rem 1rem;
  overflow: hidden auto;
  background: var(--sls-side-background, var(--sapBaseColor, #fff));
}

.sls__footer {
  flex-shrink: 0;
  background: var(--sls-footer-background, transparent);
  border-top: 1px solid var(--sapList_BorderColor, #d9d9d9);
}

/* --- Compact: the sections become a tab header, the side panel a drawer --------------------------- */
.sls--compact .sls__body {
  flex-direction: column;
}

.sls--compact .sls__nav {
  z-index: 2;
  flex: none;
  width: 100%;
  /* Leaves room for the header chevron that sits on the border above. */
  padding: 1rem 0 0;
}

.sls--compact .sls__nav-content {
  overflow: visible;
}

.sls--compact .sls__center {
  flex: 1;
}

.sls--compact .sls__content {
  padding: 1rem;
}

/* Same inset as the section tab header above it, so both tab rows line up. */
.sls--compact .sls__tabs {
  padding: 0 0.5rem;
}

.sls--compact .sls__titlerow {
  flex-wrap: wrap;
  row-gap: 0.25rem;
  padding-inline: 1rem;
}

.sls--compact .sls__heading {
  flex: 1 1 100%;
}

.sls--compact .sls__actions {
  flex: 1 1 100%;
  min-width: 0;
  overflow-x: auto;
  /* Swipe to reach more actions; a scrollbar line under the buttons only looks like a stray border.
     !important: themes force thin scrollbars on every element. */
  scrollbar-width: none !important;
}

.sls--compact .sls__actions::-webkit-scrollbar {
  display: none;
}

.sls--compact .sls__backdrop {
  position: absolute;
  inset: 0;
  z-index: 4;
  background: rgb(0 0 0 / 32%);
}

.sls--compact .sls__side {
  position: absolute;
  inset-block: 0;
  inset-inline-end: 0;
  z-index: 5;
  width: min(var(--sls-side-width), 85%);
  box-shadow: var(--sapContent_Shadow3, 0 0 1rem rgb(0 0 0 / 25%));
}

@media (prefers-reduced-motion: reduce) {
  .sls__header {
    transition: none;
  }
}
</style>
