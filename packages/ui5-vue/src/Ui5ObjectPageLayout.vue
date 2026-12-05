<script setup lang="ts">
import type { VNode } from 'vue'
import type { Ui5DynamicPagePartsContext } from './ui5DynamicPageParts'
import type { Ui5IconTabItem, Ui5IconTabSelectEvent } from './ui5IconTabHeader'
import type { Ui5ObjectPageContext, Ui5ObjectPageLandmarkPart, Ui5ObjectPageLayoutProps, Ui5ObjectPageSectionDescriptor } from './ui5ObjectPage'
import { useUi5LocaleLanguage } from '@ui5-vue/core/ui5Locale'
import { cloneVNode, computed, Fragment, h, nextTick, onBeforeUnmount, onMounted, provide, ref, useId, watch } from 'vue'
import { ui5SlotChildren } from './internal/ui5SlotChildren'
import Ui5Button from './Ui5Button.vue'
import { getUi5DynamicPageMessage } from './ui5DynamicPageMessages'
import { ui5DynamicPagePartsKey } from './ui5DynamicPageParts'
import { gridMediaForContainer } from './ui5Grid'
import Ui5IconTabHeader from './Ui5IconTabHeader.vue'
import { UI5_OBJECT_PAGE_LAZY_LOADING_DELAY, ui5ObjectPageFormatLandmarkInfo, ui5ObjectPageHeaderLayoutData, ui5ObjectPageKey, ui5ObjectPageLandmarkRole, ui5ObjectPageLazyLoadingPreload, ui5ObjectPageLowestImportanceToShow, ui5ObjectPageSubSectionId, ui5ObjectPageSubSectionsToPreload, ui5ObjectPageUxRules } from './ui5ObjectPage'
import Ui5ObjectPageHeader from './Ui5ObjectPageHeader.vue'
import { getUi5ObjectPageMessage } from './ui5ObjectPageMessages'
import Ui5ObjectPageSection from './Ui5ObjectPageSection.vue'
import Ui5ObjectPageSubSection from './Ui5ObjectPageSubSection.vue'
import Ui5ToggleButton from './Ui5ToggleButton.vue'

/**
 * sap.uxap.ObjectPageLayout (SAPUI5 1.153 ObjectPageLayoutRenderer) with an ObjectPageDynamicHeaderTitle: the fixed
 * title area (title, sticky header content, sticky anchor bar) over the scrolling wrapper with the header content, the
 * anchor bar (an IconTabHeader of the sections), the sections and the spacer that lets the last section scroll to the
 * top. Scrolling past the header content snaps the title and moves the anchor bar into the title area; the anchor bar
 * follows the section in view and scrolls to the pressed section.
 */
const props = withDefaults(defineProps<Ui5ObjectPageLayoutProps>(), {
  height: '100%',
  showAnchorBar: true,
  upperCaseAnchorBar: true,
  showHeaderContent: true,
  toggleHeaderOnTitleClick: true,
  headerContentPinnable: true,
  headerContentPinned: false,
  subSectionLayout: 'TitleOnTop',
  backgroundDesignAnchorBar: null,
  showFooter: false,
  selectedSection: null,
  useTwoColumnsForLargeScreen: false,
  landmarkInfo: null,
  useIconTabBar: false,
  showOnlyHighImportance: false,
  enableLazyLoading: false,
})
const emit = defineEmits<{
  'update:selectedSection': [id: string]
  'update:headerContentPinned': [pinned: boolean]
  'sectionChange': [event: { section: string, subSection: string | null }]
  'navigate': [event: { section: string, subSection: string | null }]
  'toggleAnchorBar': [event: { fixed: boolean }]
  'subSectionEnteredViewPort': [event: { subSection: string }]
}>()
const slots = defineSlots<{
  default?: () => unknown
  headerTitle?: () => unknown
  headerContent?: () => unknown
  footer?: () => unknown
}>()

const generatedId = useId()
const id = computed(() => props.id ?? `ui5-object-page-${generatedId}`)
const language = useUi5LocaleLanguage()

// ---- Sections and the UX rules ----------------------------------------------------------------------------------------
function sectionNodes(): VNode[] {
  return ui5SlotChildren(slots.default?.()).map((node, index) => node.type === Ui5ObjectPageSection && !node.props?.id ? cloneVNode(node, { id: `${id.value}-section${index}` }) : node)
}
function slotOf(node: VNode, name = 'default') {
  const children = node.children && typeof node.children === 'object' && !Array.isArray(node.children) ? node.children as Record<string, (() => unknown) | undefined> : {}
  return children[name]
}
function describe(nodes: VNode[]): Ui5ObjectPageSectionDescriptor[] {
  return nodes.filter(node => node.type === Ui5ObjectPageSection).map((node) => {
    const sectionId = String(node.props?.id)
    const subSections = ui5SlotChildren(slotOf(node)?.()).filter(sub => sub.type === Ui5ObjectPageSubSection).map((sub, index) => ({
      id: String(sub.props?.id ?? ui5ObjectPageSubSectionId(sectionId, index)),
      title: String(sub.props?.title ?? ''),
      visible: sub.props?.visible !== false,
      blocks: ui5SlotChildren(slotOf(sub)?.()).length + ui5SlotChildren(slotOf(sub, 'moreBlocks')?.()).length,
    }))
    return { id: sectionId, title: String(node.props?.title ?? ''), visible: node.props?.visible !== false, subSections }
  })
}
const descriptors = computed(() => describe(sectionNodes()))
const ux = computed(() => ui5ObjectPageUxRules(descriptors.value, props.subSectionLayout))
const anchorBarVisible = computed(() => props.showAnchorBar && ux.value.anchorBarVisible)

// ---- Measurements -----------------------------------------------------------------------------------------------------
const root = ref<HTMLElement | null>(null)
const titleArea = ref<HTMLElement | null>(null)
const wrapper = ref<HTMLElement | null>(null)
const scrollContainer = ref<HTMLElement | null>(null)
const headerContentArea = ref<HTMLElement | null>(null)
const stickyHeaderContent = ref<HTMLElement | null>(null)
const stickyAnchorBar = ref<HTMLElement | null>(null)
const anchorBarArea = ref<HTMLElement | null>(null)
const width = ref(0)
const windowWidth = ref(typeof window === 'undefined' ? 1440 : window.innerWidth)
function onWindowResize() {
  windowWidth.value = window.innerWidth
}
const titleHeight = ref(0)
const spacerHeight = ref(0)
const stuck = ref(false)
const headerExpanded = ref(true)
const pinned = ref(props.headerContentPinned)
watch(() => props.headerContentPinned, value => pinned.value = value)
/** ObjectPageHeader expand button: the snapped header content is shown in the title area until the next scroll. */
const expandedInTitle = ref(false)
const headerInTitleArea = computed(() => (pinned.value || expandedInTitle.value) && headerExpanded.value)
const hasHeaderContent = computed(() => props.showHeaderContent && ui5SlotChildren(slots.headerContent?.()).length > 0)
const titleNode = computed(() => ui5SlotChildren(slots.headerTitle?.())[0])
const hasTitle = computed(() => Boolean(titleNode.value))
/** ObjectPageLayout#_hasDynamicTitle: a classic ObjectPageHeader (or no title) keeps the classic header content. */
const dynamicTitle = computed(() => Boolean(titleNode.value) && titleNode.value!.type !== Ui5ObjectPageHeader)
const toggleEnabled = computed(() => dynamicTitle.value && props.toggleHeaderOnTitleClick && hasHeaderContent.value)
const pinnable = computed(() => dynamicTitle.value && props.headerContentPinnable && hasHeaderContent.value)
/** ObjectPageHeaderContentRenderer: the classic header content is a <div> with the object image shape class of the title. */
const classicHeaderClasses = computed(() => {
  const shape = titleNode.value?.type === Ui5ObjectPageHeader ? String(titleNode.value.props?.objectImageShape ?? titleNode.value.props?.['object-image-shape'] ?? 'Square') : null
  return ['sapUxAPObjectPageHeaderContentDesign-Light', shape ? `sapUxAPObjectPageContentObjectImage-${shape}` : '', 'sapContrastPlus', 'ui-helper-clearfix', 'sapUxAPObjectPageHeaderContent']
})
/**
 * ObjectPageHeaderContentRenderer#_renderHeaderContentItem: an item with ObjectPageHeaderLayoutData is wrapped in a width
 * container with its separators and size visibility classes; other items get sapUxAPObjectPageHeaderContentItem.
 */
function classicHeaderItems() {
  return h(Fragment, null, ui5SlotChildren(slots.headerContent?.()).map((node) => {
    const data = ui5ObjectPageHeaderLayoutData(node.props?.layoutData ?? node.props?.['layout-data'])
    if (!data)
      return cloneVNode(node, { class: 'sapUxAPObjectPageHeaderContentItem' })
    const control = cloneVNode(node, { 'layoutData': undefined, 'layout-data': undefined })
    return h('span', {
      class: ['sapUxAPObjectPageHeaderWidthContainer', 'sapUxAPObjectPageHeaderContentItem', {
        sapUxAPObjectPageHeaderSeparatorContainer: data.showSeparatorBefore || data.showSeparatorAfter,
        sapUxAPObjectPageHeaderLayoutHiddenL: !data.visibleL,
        sapUxAPObjectPageHeaderLayoutHiddenM: !data.visibleM,
        sapUxAPObjectPageHeaderLayoutHiddenS: !data.visibleS,
      }],
      style: { width: data.width },
    }, [
      data.showSeparatorBefore ? h('span', { class: 'sapUxAPObjectPageHeaderSeparatorBefore' }) : null,
      control,
      data.showSeparatorAfter ? h('span', { class: 'sapUxAPObjectPageHeaderSeparatorAfter' }) : null,
    ])
  }))
}
const mediaRange = computed(() => !width.value ? null : width.value <= 600 ? 'Phone' : width.value <= 1024 ? 'Tablet' : width.value <= 1439 ? 'Desktop' : 'Desktop-XL')
const gridMedia = computed(() => gridMediaForContainer(scrollContainer.value?.querySelector<HTMLElement>(`#${CSS.escape(id.value)}-sectionsContainer`)?.clientWidth || width.value || 1024))
const focusedSection = ref<string | null>(null)
const selected = ref<string | null>(props.selectedSection)
watch(() => props.selectedSection, value => selected.value = value)

provide<Ui5ObjectPageContext>(ui5ObjectPageKey, {
  ux,
  subSectionLayout: computed(() => props.subSectionLayout),
  twoColumnsForLargeScreen: computed(() => props.useTwoColumnsForLargeScreen),
  gridMedia,
  focusedSection,
  iconTabBar: computed(() => props.useIconTabBar && ux.value.visibleSections.length > 1),
  anchorTabId: (sectionId: string) => `${id.value}-anchBar-${sectionId}-anchor`,
  headerContentVisible: computed(() => hasHeaderContent.value),
  expandHeader: () => expandClassicHeader(),
  // Control#_getCurrentMediaContainerRange: the window (the default media container) against the SAP_STANDARD ranges.
  scrollToSection: (sectionId, duration, offset) => void scrollToSection(sectionId, duration, offset),
  subSectionLoaded: subSectionId => !lazyLoadingEnabled.value || loadedSubSections.value.has(subSectionId),
  windowMedia: computed(() => windowWidth.value < 600 ? 'Phone' : windowWidth.value < 1024 ? 'Tablet' : windowWidth.value < 1440 ? 'Desktop' : 'LargeDesktop'),
  importanceToShow: computed(() => ui5ObjectPageLowestImportanceToShow(windowWidth.value < 600 ? 'Phone' : windowWidth.value < 1024 ? 'Tablet' : 'Desktop', props.showOnlyHighImportance)),
})

// ---- Title (DynamicPageTitle) and header content ----------------------------------------------------------------------
const titleText = computed(() => {
  const title = titleNode.value
  if (title?.type === Ui5ObjectPageHeader)
    return String(title.props?.objectTitle ?? title.props?.['object-title'] ?? '')
  const heading = title && ui5SlotChildren(slotOf(title, 'heading')?.() ?? slotOf(title)?.())[0]
  return String(heading?.props?.text ?? '')
})
const defaultRootLabel = computed(() => `${getUi5ObjectPageMessage('ROOT_ARIA_LABEL_WITHOUT_TITLE')} ${getUi5ObjectPageMessage('ROOT_ROLE_DESCRIPTION')}`)
const defaultHeaderLabel = computed(() => `${titleText.value ? `${titleText.value} ${getUi5ObjectPageMessage('HEADER_ARIA_LABEL_WITH_TITLE')}` : getUi5ObjectPageMessage('HEADER_ARIA_LABEL_WITHOUT_TITLE')} ${getUi5ObjectPageMessage('HEADER_ROLE_DESCRIPTION')}`)
/**
 * ObjectPageLayoutRenderer with ObjectPageAccessibleLandmarkInfo: each part gets the landmark role and label (None removes
 * both); without landmark info root, header and footer keep main / banner / region and the default labels. A header or
 * footer with a landmark role is rendered as <div> instead of <header> / <footer>.
 */
function landmark(part: Ui5ObjectPageLandmarkPart, defaultRole: string | undefined, defaultLabel: string | undefined) {
  const info = props.landmarkInfo
  const role = ui5ObjectPageLandmarkRole(info, part)
  const formatted = ui5ObjectPageFormatLandmarkInfo(info, part)
  return {
    'role': info ? formatted.role || undefined : defaultRole,
    'aria-label': formatted.label || (role === 'None' ? undefined : defaultLabel),
  }
}
const rootAria = computed(() => landmark('Root', 'main', defaultRootLabel.value))
const headerAria = computed(() => landmark('Header', 'banner', defaultHeaderLabel.value))
const contentAria = computed(() => landmark('Content', undefined, undefined))
const footerAria = computed(() => landmark('Footer', 'region', getUi5ObjectPageMessage('FOOTER_ROLE_DESCRIPTION')))
/** ABHelper#_applyAriaAttributes: the anchor bar keeps role navigation unless the landmark info sets another (None removes it). */
const navigationAria = computed(() => {
  const formatted = ui5ObjectPageFormatLandmarkInfo(props.landmarkInfo, 'Navigation')
  const label = formatted.label || (ui5ObjectPageLandmarkRole(props.landmarkInfo, 'Navigation') === 'None' ? null : getUi5ObjectPageMessage('NAVIGATION_ROLE_DESCRIPTION'))
  // undefined keeps the IconTabHeader's role, null removes it.
  return { role: formatted.role === '' ? null : formatted.role, label }
})
// Only set attributes reach the IconTabHeader (undefined keeps its role, null removes it).
const navigationAttrs = computed(() => {
  const attrs: Record<string, string | null> = {}
  if (navigationAria.value.role !== undefined)
    attrs.role = navigationAria.value.role
  if (navigationAria.value.label !== undefined)
    attrs['aria-label'] = navigationAria.value.label
  return attrs
})
const headerTag = computed(() => props.landmarkInfo && ui5ObjectPageLandmarkRole(props.landmarkInfo, 'Header') !== 'None' ? 'div' : 'header')
const footerTag = computed(() => props.landmarkInfo && ui5ObjectPageLandmarkRole(props.landmarkInfo, 'Footer') !== 'None' ? 'div' : 'footer')
/** ObjectPageLayoutRenderer#_renderFooterContentInternal: the footer control gets sapUxAPObjectPageFloatingFooter. */
function footerContent() {
  const nodes = ui5SlotChildren(slots.footer?.())
  return h(Fragment, null, nodes.map((node, index) => index === 0 ? cloneVNode(node, { class: 'sapUxAPObjectPageFloatingFooter', ...footerLabelling(node) }) : node))
}
/** ObjectPageLayout#_addFooterAriaLabelledBy: a footer toolbar without labels is labelled "Footer actions" (static InvisibleText). */
function footerTextId(node: VNode | undefined) {
  return `${String(node?.props?.id ?? `${id.value}-footer`)}-FooterActions-InvisibleText`
}
function footerLabelling(node: VNode) {
  const declared = typeof node.type === 'object' ? (node.type as { props?: Record<string, unknown> }).props : undefined
  const own = node.props?.ariaLabelledBy ?? node.props?.['aria-labelled-by']
  if (!declared || Array.isArray(declared) || !('ariaLabelledBy' in declared) || (Array.isArray(own) && own.length))
    return {}
  return { ariaLabelledBy: [footerTextId(node)] }
}
const footerNode = computed(() => ui5SlotChildren(slots.footer?.())[0])
const headerContentId = computed(() => `${id.value}-OPHeaderContent`)
const collapseText = computed(() => getUi5DynamicPageMessage(language.value, 'COLLAPSE_HEADER_BUTTON_TOOLTIP'))
const pinText = computed(() => getUi5DynamicPageMessage(language.value, pinned.value ? 'UNPIN_HEADER' : 'PIN_HEADER'))
const expandedHeaderLabel = computed(() => getUi5DynamicPageMessage(language.value, headerExpanded.value ? 'EXPANDED_HEADER' : 'SNAPPED_HEADER'))
provide<Ui5DynamicPagePartsContext>(ui5DynamicPagePartsKey, {
  titleId: computed(() => `${id.value}-title`),
  headerId: headerContentId,
  expanded: headerExpanded,
  pinned,
  pinnable,
  toggleEnabled,
  phone: computed(() => mediaRange.value === 'Phone'),
  headerLabel: expandedHeaderLabel,
  headerHidden: computed(() => !headerExpanded.value),
  toggle: () => toggleHeader(),
  hoverIndicator: () => {},
})

// ---- Scrolling --------------------------------------------------------------------------------------------------------
function anchorBarHeight() {
  return anchorBarArea.value?.offsetHeight ?? 0
}
function headerContentHeight() {
  return headerContentArea.value?.offsetHeight ?? 0
}
/** ObjectPageLayout#_getSnapPosition: the header content height less its bottom padding (1rem with a dynamic title). */
function snapPosition() {
  const height = headerContentHeight()
  // HEADER_CONTENT_PADDING_BOTTOM (1rem) only with a dynamic title.
  return height ? height - (dynamicTitle.value ? 16 : 0) : 0
}
function sectionElement(sectionId: string) {
  return scrollContainer.value?.querySelector<HTMLElement>(`#${CSS.escape(sectionId)}`) ?? null
}
/** The section top in the scroll content; the anchor bar leaves the content once the header snaps. */
function sectionTop(sectionId: string) {
  const element = sectionElement(sectionId)
  if (!element || !scrollContainer.value)
    return 0
  return Math.ceil(element.getBoundingClientRect().top - scrollContainer.value.getBoundingClientRect().top) - (stuck.value || headerInTitleArea.value ? 0 : anchorBarHeight())
}
/** ObjectPageLayout#_getClosestScrolledSectionBaseId: the section spanning the scroll top (positionTop..positionBottom). */
function closestSection(scrollTop: number) {
  const ids = ux.value.visibleSections
  const tops = ids.map(sectionTop)
  let closest = ids[0] ?? null
  ids.forEach((sectionId, index) => {
    const bottom = index < ids.length - 1 ? tops[index + 1]! : tops[index]! + (sectionElement(sectionId)?.offsetHeight ?? 0)
    if (tops[index]! <= scrollTop + 1 && bottom > scrollTop)
      closest = sectionId
  })
  return closest
}
let scrolledSection: string | null = null
let directScrollTarget: string | null = null
function onScroll() {
  const element = wrapper.value
  if (!element)
    return
  const scrollTop = Math.max(Math.ceil(element.scrollTop), 0)
  if (expandedInTitle.value && headerExpanded.value) {
    // _onScroll: a header expanded into the title area moves back to the content and the title snaps.
    expandedInTitle.value = false
    setStuck(scrollTop > 0 && scrollTop >= snapPosition())
  }
  else if (pinned.value && headerExpanded.value) {
    // Scrolling the content of a pinned header keeps it in the title area.
  }
  else {
    const shouldStick = scrollTop > 0 && scrollTop >= snapPosition()
    if (shouldStick !== stuck.value)
      setStuck(shouldStick)
  }
  updateSelectionOnScroll(scrollTop)
  lazyLoadDuringScroll(scrollTop)
}

// ---- Lazy loading (LazyLoading helper) --------------------------------------------------------------------------------
/** ObjectPageLayout#_isLazyLoadingEffectivelyEnabled: enableLazyLoading or useIconTabBar. */
const lazyLoadingEnabled = computed(() => props.enableLazyLoading || props.useIconTabBar)
const loadedSubSections = ref<ReadonlySet<string>>(new Set())
const inViewSubSections = new Set<string>()
let lazyLoadingTimer: ReturnType<typeof setTimeout> | undefined
function windowMediaName() {
  return windowWidth.value < 600 ? 'Phone' : windowWidth.value < 1024 ? 'Tablet' : 'Desktop'
}
/** IconTabBar mode: only the subsections of the selected section. */
function lazySections() {
  const sections = ux.value.visibleSections.map(sectionId => ux.value.sections[sectionId]!)
  return props.useIconTabBar ? sections.filter(section => section.id === (selectedKey.value ?? ux.value.visibleSections[0])) : sections
}
function loadSubSections(ids: readonly string[]) {
  const missing = ids.filter(subSectionId => !loadedSubSections.value.has(subSectionId))
  if (missing.length)
    loadedSubSections.value = new Set([...loadedSubSections.value, ...missing])
}
/** LazyLoading#lazyLoadDuringScroll: at the top immediately, otherwise after LAZY_LOADING_DELAY. */
function lazyLoadDuringScroll(scrollTop: number) {
  if (!lazyLoadingEnabled.value)
    return
  if (lazyLoadingTimer)
    clearTimeout(lazyLoadingTimer)
  lazyLoadingTimer = setTimeout(() => {
    lazyLoadingTimer = undefined
    doLazyLoading(scrollTop)
  }, scrollTop === 0 ? 0 : UI5_OBJECT_PAGE_LAZY_LOADING_DELAY)
}
/** LazyLoading#doLazyLoading: load the subsections in the viewport and fire subSectionEnteredViewPort for the new ones. */
function doLazyLoading(scrollTop = wrapper.value?.scrollTop ?? 0) {
  const element = wrapper.value
  if (!element || !scrollContainer.value)
    return
  const pageHeight = (root.value?.getBoundingClientRect().height ?? 0) - anchorBarHeight() - (titleArea.value?.offsetHeight ?? 0)
  const bottomLimit = scrollTop + pageHeight
  const topLimit = scrollTop + 16
  const contentTop = scrollContainer.value.getBoundingClientRect().top
  const inView: string[] = []
  for (const section of lazySections()) {
    for (const sub of section.subSections.filter(item => item.visible)) {
      const subElement = sectionElement(sub.id)
      if (!subElement)
        continue
      const rect = subElement.getBoundingClientRect()
      const top = rect.top - contentTop
      if (top <= bottomLimit && topLimit < top + rect.height - 1)
        inView.push(sub.id)
    }
  }
  loadSubSections(inView)
  for (const subSectionId of inView) {
    if (!inViewSubSections.has(subSectionId))
      emit('subSectionEnteredViewPort', { subSection: subSectionId })
  }
  inViewSubSections.clear()
  inView.forEach(subSectionId => inViewSubSections.add(subSectionId))
}
onBeforeUnmount(() => lazyLoadingTimer && clearTimeout(lazyLoadingTimer))
/** ObjectPageLayout#_updateSelectionOnScroll: select the section in view (not while scrolling to another one). */
function updateSelectionOnScroll(scrollTop: number) {
  // IconTabBar mode: the tab selects the section, not the scroll position.
  if (props.useIconTabBar)
    return
  const closest = closestSection(scrollTop)
  if (closest && closest !== scrolledSection) {
    if (directScrollTarget && directScrollTarget !== closest)
      return
    directScrollTarget = null
    scrolledSection = closest
    selected.value = closest
    // ObjectPageLayout#_setAsCurrentSection: the current section takes tabindex 0 (_setSectionsFocusValues).
    focusedSection.value = closest
    emit('update:selectedSection', closest)
    emit('sectionChange', { section: closest, subSection: ux.value.sections[closest]?.subSections.find(sub => sub.visible)?.id ?? null })
  }
}
/** ObjectPageLayout#_toggleHeader: snap the title and move the anchor bar into the title area (or back). */
function setStuck(value: boolean) {
  stuck.value = value
  headerExpanded.value = !value
  emit('toggleAnchorBar', { fixed: value })
}
function scrollWrapperTo(top: number, behavior: ScrollBehavior = 'auto') {
  const element = wrapper.value
  if (!element)
    return
  if (typeof element.scrollTo === 'function')
    element.scrollTo({ top, behavior })
  else
    element.scrollTop = top
}
/** ObjectPageLayout#scrollToSection: the first visible section with an expanded header scrolls to the top. */
async function scrollToSection(sectionId: string, duration = 600, offset = 0) {
  // LazyLoading#getSubsectionsToPreload for the section scrolled to.
  if (lazyLoadingEnabled.value)
    loadSubSections(ui5ObjectPageSubSectionsToPreload(lazySections(), ui5ObjectPageLazyLoadingPreload(windowMediaName()).scrollToSection, sectionId))
  const behavior: ScrollBehavior = duration > 0 ? 'smooth' : 'auto'
  const element = wrapper.value
  if (!element)
    return
  let top = ux.value.visibleSections[0] === sectionId && headerExpanded.value ? 0 : sectionTop(sectionId)
  if (top > 0 && !stuck.value && !headerInTitleArea.value) {
    // The header snaps on the way: the target is measured without the anchor bar in the content.
    top = Math.max(top, snapPosition())
  }
  // The scroll selection waits for the section (a subsection's section) being scrolled to.
  directScrollTarget = ux.value.sections[sectionId] ? sectionId : Object.values(ux.value.sections).find(section => section.subSections.some(sub => sub.id === sectionId))?.id ?? sectionId
  scrollWrapperTo(top + offset, behavior)
  // Without an animation the position is final: apply it now instead of waiting for the (frame-synchronized) scroll event.
  if (behavior === 'auto')
    onScroll()
  await nextTick()
}
function onAnchorSelect(event: Ui5IconTabSelectEvent) {
  const key = event.parameters.key
  const sectionId = ux.value.sections[key] ? key : Object.values(ux.value.sections).find(section => section.subSections.some(sub => sub.id === key))?.id
  if (!sectionId)
    return
  selected.value = sectionId
  focusedSection.value = sectionId
  emit('update:selectedSection', sectionId)
  emit('navigate', { section: sectionId, subSection: ux.value.sections[key] ? null : key })
  const target = key in ux.value.subSections && !ux.value.sections[key] ? key : sectionId
  // IconTabBar mode: the selected section is rendered first, then scrolled to.
  if (props.useIconTabBar)
    void nextTick(() => scrollToSection(target))
  else
    void scrollToSection(target)
}
/** Title press / toggle indicator: expand the snapped header into the title area, or snap it again. */
function toggleHeader() {
  if (!toggleEnabled.value)
    return
  const element = wrapper.value
  if (headerExpanded.value) {
    if (pinned.value)
      setPinned(false)
    if ((element?.scrollTop ?? 0) < snapPosition())
      scrollWrapperTo(snapPosition() + 1)
    setStuck(true)
    return
  }
  // _expandHeader: at the top the header returns to the content; scrolled, it shows in the title area.
  if ((element?.scrollTop ?? 0) <= snapPosition()) {
    scrollWrapperTo(0)
    setStuck(false)
  }
  else {
    headerExpanded.value = true
    pinned.value = true
  }
}
/** ObjectPageHeader expand button (_handleExpandButtonPressEventLayout): the snapped header shows in the title area. */
function expandClassicHeader() {
  if (!stuck.value)
    return
  expandedInTitle.value = true
  headerExpanded.value = true
}
function setPinned(value: boolean) {
  pinned.value = value
  emit('update:headerContentPinned', value)
  if (!value && (wrapper.value?.scrollTop ?? 0) > snapPosition())
    setStuck(true)
}

// ---- Layout (title height, spacer, media) -----------------------------------------------------------------------------
let resizeObserver: ResizeObserver | undefined
function measure() {
  width.value = root.value?.offsetWidth ?? 0
  titleHeight.value = titleArea.value?.getBoundingClientRect().height ?? 0
  const element = wrapper.value
  // IconTabBar mode: the rendered (selected) section is the last one.
  const lastId = props.useIconTabBar ? selectedKey.value ?? ux.value.visibleSections[0] : ux.value.visibleSections.at(-1)
  const lastSection = lastId ? ux.value.sections[lastId] : undefined
  const lastSubSection = lastSection?.subSections.filter(sub => sub.visible).at(-1)
  const spacer = scrollContainer.value?.querySelector<HTMLElement>(`#${CSS.escape(id.value)}-spacer`)
  if (!element || !lastSection || !lastSubSection || !spacer || !sectionElement(lastSection.id)) {
    spacerHeight.value = 0
  }
  else {
    spacerHeight.value = computeSpacerHeight(lastSection.id, lastSubSection.id, spacer)
  }
  // _requestAdjustLayout: the section positions changed (title snapped, anchor bar moved), so the selection follows.
  if (element)
    updateSelectionOnScroll(Math.max(Math.ceil(element.scrollTop), 0))
}
/**
 * ObjectPageLayout#_obtainSnappedTitleHeight: the title area height in the snapped state (the classic header title is
 * lower when snapped). Measured by applying the snapped class for the measurement only (reverted before any paint).
 */
function snappedTitleHeight() {
  // _appendTitleCloneToDOM: the title control itself with sapUxAPObjectPageHeaderStickied (jQuery#height).
  const title = titleArea.value?.firstElementChild as HTMLElement | null | undefined
  if (!title)
    return 0
  const height = () => {
    const style = getComputedStyle(title)
    return title.getBoundingClientRect().height - ['paddingTop', 'paddingBottom', 'borderTopWidth', 'borderBottomWidth'].reduce((sum, key) => sum + (Number.parseFloat(style[key as 'paddingTop']) || 0), 0)
  }
  if (title.classList.contains('sapUxAPObjectPageHeaderStickied'))
    return Math.round(height())
  title.classList.add('sapUxAPObjectPageHeaderStickied')
  // ObjectPageHeader#_resizeIdentifierLineContainer for the snapped state (the image may be hidden then).
  const line = title.querySelector<HTMLElement>('.sapUxAPObjectPageHeaderIdentifier')
  const container = title.querySelector<HTMLElement>('.sapUxAPObjectPageHeaderIdentifierContainer')
  const previousWidth = container?.style.width ?? ''
  if (line && container) {
    const outer = (element: Element | null) => element instanceof HTMLElement ? element.offsetWidth : 0
    const lineWidth = Number.parseFloat(getComputedStyle(line).width) || line.clientWidth
    container.style.width = `${(0.95 - (outer(line.querySelector('.sapUxAPObjectPageHeaderIdentifierActions')) + outer(line.querySelector('.sapUxAPObjectPageHeaderObjectImageContainer'))) / lineWidth) * 100}%`
  }
  const value = Math.round(height())
  if (container)
    container.style.width = previousWidth
  title.classList.remove('sapUxAPObjectPageHeaderStickied')
  return value
}
/** ObjectPageLayout#_computeSpacerHeight with _computeLastVisibleHeight and _getScrollableViewportHeight. */
function computeSpacerHeight(lastSectionId: string, lastSubSectionId: string, spacer: HTMLElement) {
  const visibleSubSections = props.useIconTabBar
    ? (ux.value.sections[lastSectionId]?.subSections.filter(sub => sub.visible).length ?? 0)
    : Object.values(ux.value.subSections).filter(sub => sub.visible).length
  if (visibleSubSections === 1 && headerExpanded.value)
    return 0
  const contentTop = scrollContainer.value!.getBoundingClientRect().top
  const stickyNow = stuck.value || headerInTitleArea.value
  // _getSectionPositionTop: a single visible subsection takes its section's top; the anchor bar leaves the content when sticky.
  const single = (ux.value.sections[lastSectionId]?.subSections.filter(sub => sub.visible).length ?? 0) === 1
  const lastElement = sectionElement(single ? lastSectionId : lastSubSectionId) ?? sectionElement(lastSectionId)!
  const positionTop = Math.ceil(lastElement.getBoundingClientRect().top - contentTop) - (stickyNow ? 0 : anchorBarHeight())
  const spacerTop = Math.floor(spacer.getBoundingClientRect().top - contentTop) - (stickyNow ? 0 : anchorBarHeight())
  const rootHeight = root.value?.getBoundingClientRect().height ?? 0
  // _getStickyAreaHeight: the snapped title holds the anchor bar; the expanded title alone otherwise.
  // Heights like jQuery#outerHeight (whole pixels), unlike the fractional padding-top.
  const titleOuter = titleArea.value?.offsetHeight ?? 0
  // The classic title is lower when snapped; the DynamicPageTitle keeps its height (iHeaderTitleHeightStickied).
  const snappedTitle = stickyNow ? titleOuter - anchorBarHeight() : dynamicTitle.value ? titleOuter : snappedTitleHeight()
  const expandedTitle = stickyNow ? titleOuter - anchorBarHeight() : titleOuter
  const stickyArea = (sticky: boolean) => sticky ? snappedTitle + anchorBarHeight() : expandedTitle
  const viewportOf = (sticky: boolean) => rootHeight - stickyArea(sticky)
  const lastVisibleHeight = spacerTop - positionTop
  const allowScrollToTop = stickyNow || visibleSubSections > 1 || (positionTop + lastVisibleHeight > viewportOf(false) + snapPosition())
  const sticky = headerInTitleArea.value || !headerExpanded.value || allowScrollToTop
  const viewport = viewportOf(sticky)
  const visibleHeight = allowScrollToTop ? Math.floor(lastVisibleHeight) : spacerTop
  return Math.max(0, Math.ceil(viewport) - visibleHeight)
}
onMounted(() => {
  void nextTick(measure)
  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(() => measure())
    for (const element of [root.value, titleArea.value, scrollContainer.value])
      element && resizeObserver.observe(element)
  }
})
onMounted(() => window.addEventListener('resize', onWindowResize))
onBeforeUnmount(() => {
  resizeObserver?.disconnect()
  window.removeEventListener('resize', onWindowResize)
})
watch([stuck, headerExpanded, pinned], () => void nextTick(measure))

defineExpose({
  getId: () => id.value,
  /** ObjectPageLayout#scrollToSection(sId, iDuration): 0 scrolls without animation. */
  scrollToSection,
  getSelectedSection: () => selected.value,
  /** ObjectPageLayout#setSelectedSection: selects (and scrolls to) a section. */
  setSelectedSection(sectionId: string) {
    if (!ux.value.sections[sectionId])
      return
    selected.value = sectionId
    emit('update:selectedSection', sectionId)
    void nextTick(() => scrollToSection(sectionId, 0))
  },
  getHeaderContentPinned: () => pinned.value,
  setHeaderContentPinned: setPinned,
  /** ObjectPageLayout#_bHeaderExpanded */
  isHeaderExpanded: () => headerExpanded.value,
})

// ---- Anchor bar -------------------------------------------------------------------------------------------------------
const anchorItems = computed<Ui5IconTabItem[]>(() => ux.value.visibleSections.map((sectionId) => {
  const section = ux.value.sections[sectionId]!
  const subs = section.subSections.filter(sub => sub.visible)
  return {
    key: sectionId,
    id: `${id.value}-anchBar-${sectionId}-anchor`,
    text: section.anchorTitle,
    items: subs.length > 1 ? subs.map(sub => ({ key: sub.id, id: `${id.value}-anchBar-${sub.id}-anchor`, text: descriptors.value.flatMap(d => d.subSections).find(d => d.id === sub.id)?.title ?? '' })) : undefined,
  }
}))
// ABHelper: the anchor bar selection is set after rendering (the selected tab then keeps tabindex 0, like ItemNavigation).
const mounted = ref(false)
onMounted(() => mounted.value = true)
const selectedKey = computed(() => !mounted.value ? null : selected.value && ux.value.sections[selected.value] ? selected.value : ux.value.visibleSections[0] ?? null)
// IconTabBar mode: another section is rendered, so the spacer is measured again.
watch(selectedKey, () => props.useIconTabBar && void nextTick(measure))
// LazyLoading#getSubsectionsToPreload on the first rendering, then the subsections in view.
watch([lazyLoadingEnabled, () => ux.value.visibleSections.join(), selectedKey], ([enabled]) => {
  if (!enabled)
    return
  loadSubSections(ui5ObjectPageSubSectionsToPreload(lazySections(), ui5ObjectPageLazyLoadingPreload(windowMediaName()).firstRendering))
  void nextTick(() => doLazyLoading())
}, { immediate: true })
// Rendered inline (a prop-less functional component would not update when only the slot content changes).
function sections() {
  const nodes = sectionNodes()
  // ObjectPageLayout#_getSectionsToRender: with useIconTabBar only the selected section.
  if (props.useIconTabBar) {
    const current = selectedKey.value ?? ux.value.visibleSections[0]
    return h(Fragment, null, nodes.filter(node => node.type !== Ui5ObjectPageSection || String(node.props?.id) === current))
  }
  return h(Fragment, null, nodes)
}
</script>

<template>
  <div
    :id="id"
    ref="root"
    class="sapUxAPObjectPageLayout"
    :class="[
      {
        sapUxAPObjectPageLayoutFooterVisible: showFooter && $slots.footer,
        sapUxAPObjectPageLayoutTitleClickEnabled: toggleEnabled,
        sapUxAPObjectPageLayoutNoHeaderContent: !hasHeaderContent,
        sapUxAPObjectPageLayoutNoAnchorBar: !anchorBarVisible,
        sapUxAPObjectPageHasDynamicTitle: dynamicTitle,
        sapUxAPObjectPageLayoutHeaderPinnable: dynamicTitle && headerContentPinnable,
        sapUxAPObjectPageLayoutHeaderPinned: pinned,
        sapUxAPObjectPageNoNavigation: ux.visibleSections.length <= 1,
        sapUxAPObjectPageLayoutIconTabBar: useIconTabBar,
      },
      mediaRange ? [dynamicTitle ? `sapFDynamicPage-Std-${mediaRange}` : '', `sapUxAPObjectPageLayout-Std-${mediaRange}`] : [],
    ]"
    v-bind="rootAria"
    :style="{ height }"
  >
    <component
      :is="headerTag"
      :id="`${id}-headerTitle`"
      ref="titleArea"
      v-bind="headerAria"
      data-sap-ui-customfastnavgroup="true"
      class="sapUxAPObjectPageHeaderTitle sapContrastPlus"
      :class="{ sapUxAPObjectPageHeaderStickied: !headerExpanded }"
      :style="hasTitle ? 'right: 0px' : undefined"
    >
      <slot name="headerTitle" />
      <header :id="`${id}-stickyHeaderContent`" ref="stickyHeaderContent" data-sap-ui-customfastnavgroup="true" class="ui-helper-clearfix sapUxAPObjectPageHeaderDetails sapUxAPObjectPageHeaderDetailsDesign-Light" />
      <div :id="`${id}-stickyAnchorBar`" ref="stickyAnchorBar" data-sap-ui-customfastnavgroup="true" :aria-hidden="stuck || headerInTitleArea ? undefined : 'true'" class="sapUxAPObjectPageStickyAnchorBar sapUxAPObjectPageNavigation ui-helper-clearfix" :class="backgroundDesignAnchorBar ? `sapUxAPObjectPageNavigation${backgroundDesignAnchorBar}` : ''" />
    </component>
    <div
      :id="`${id}-opwrapper`"
      ref="wrapper"
      class="sapUxAPObjectPageWrapper sapUiScrollDelegate"
      :class="{ sapUxAPObjectPageWrapperWillChangeScrollTop: hasTitle }"
      :style="{ paddingTop: `${titleHeight}px`, scrollPaddingTop: `${titleHeight}px`, overflow: 'hidden auto' }"
      @scroll="onScroll"
    >
      <div :id="`${id}-scroll`" ref="scrollContainer" class="sapUxAPObjectPageScroll">
        <header :id="`${id}-headerContent`" ref="headerContentArea" data-sap-ui-customfastnavgroup="true" class="ui-helper-clearfix sapUxAPObjectPageHeaderDetails sapUxAPObjectPageHeaderDetailsDesign-Light sapContrastPlus" :style="stuck ? { overflow: 'hidden' } : undefined">
          <Teleport :to="stickyHeaderContent || 'body'" :disabled="!stickyHeaderContent || !headerInTitleArea">
            <div v-if="!dynamicTitle" :id="headerContentId" :class="classicHeaderClasses">
              <component :is="classicHeaderItems()" />
            </div>
            <section
              v-else
              :id="headerContentId"
              class="sapContrastPlus sapFDynamicPageHeader"
              :class="{ sapFDynamicPageHeaderWithContent: hasHeaderContent, sapFDynamicPageHeaderPinnable: pinnable }"
              role="region"
              tabindex="-1"
              :aria-label="expandedHeaderLabel"
            >
              <div v-if="hasHeaderContent" class="sapFDynamicPageHeaderContent">
                <slot name="headerContent" />
              </div>
              <Ui5Button :id="`${headerContentId}-collapseBtn`" class="sapFDynamicPageToggleHeaderIndicator" :class="{ sapUiHidden: !toggleEnabled || !headerExpanded }" icon="sap-icon://slim-arrow-up" :tooltip="collapseText" :aria-label="collapseText" @press="toggleHeader" />
              <Ui5ToggleButton v-if="pinnable" :id="`${headerContentId}-pinBtn`" class="sapFDynamicPageHeaderPinButton" :pressed="pinned" :icon="pinned ? 'sap-icon://pushpin-on' : 'sap-icon://pushpin-off'" :tooltip="pinText" :aria-label="pinText" :aria-controls="headerContentId" @update:pressed="setPinned" />
            </section>
          </Teleport>
        </header>
        <section :id="`${id}-anchorBar`" ref="anchorBarArea" data-sap-ui-customfastnavgroup="true" class="sapUxAPObjectPageNavigation ui-helper-clearfix sapContrastPlus" :class="backgroundDesignAnchorBar ? `sapUxAPObjectPageNavigation${backgroundDesignAnchorBar}` : ''" style="height: auto">
          <Teleport :to="stickyAnchorBar || 'body'" :disabled="!stickyAnchorBar || !(stuck || headerInTitleArea)">
            <Ui5IconTabHeader
              v-if="anchorBarVisible"
              :id="`${id}-anchBar`"
              :class="{ sapUxAPAnchorBarUpperCase: upperCaseAnchorBar }"
              mode="Inline"
              tabs-overflow-mode="StartAndEnd"
              :background-design="backgroundDesignAnchorBar ?? 'Solid'"
              :items="anchorItems"
              :selected-key="selectedKey"
              v-bind="navigationAttrs"
              @select="onAnchorSelect"
              @selected-item-press="item => onAnchorSelect({ parameters: { key: item.key } } as Ui5IconTabSelectEvent)"
            />
          </Teleport>
        </section>
        <section :id="`${id}-sectionsContainer`" class="sapUxAPObjectPageContainer ui-helper-clearfix" :class="{ sapUxAPObjectPageContainerNoBar: !anchorBarVisible }" v-bind="contentAria">
          <component :is="sections()" />
        </section>
        <div :id="`${id}-spacer`" :style="{ height: `${spacerHeight}px` }" />
      </div>
    </div>
    <component :is="footerTag" v-if="$slots.footer" :id="`${id}-footerWrapper`" class="sapUxAPObjectPageFooter sapMFooter-CTX sapContrast sapContrastPlus" :class="{ sapUiHidden: !showFooter }" style="right: 0px" v-bind="footerAria">
      <component :is="footerContent()" />
    </component>
    <Teleport v-if="footerNode && Object.keys(footerLabelling(footerNode)).length" to="body">
      <span :id="footerTextId(footerNode)" class="sapUiInvisibleText" aria-hidden="true">{{ getUi5ObjectPageMessage('ARIA_LABEL_TOOLBAR_FOOTER_ACTIONS') }}</span>
    </Teleport>
  </div>
</template>
