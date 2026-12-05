<script setup lang="ts">
import type { VNode } from 'vue'
import type { Ui5IBarParentContext } from './ui5IBarContext'
import type { Ui5AccessibleLandmarkRole, Ui5PageAccessibleLandmarkInfo, Ui5PageEvent, Ui5PageNavButtonTapEvent, Ui5PageProps, Ui5PagePublicApi } from './ui5Page'
import { useUi5Messages } from '@ui5-vue/core/ui5Messages'
import { Comment, computed, getCurrentInstance, inject, isVNode, onBeforeUnmount, reactive, ref, shallowReactive, useId, useSlots, watch } from 'vue'
import Ui5Bar from './Ui5Bar.vue'
import Ui5Button from './Ui5Button.vue'
import { withUi5ControlBase } from './ui5ControlBase'
import { Ui5IBarContextProvider } from './ui5IBarContext'
import { ui5NavContainerPageActiveKey } from './ui5NavContainer'
import { ui5PageMetadata } from './ui5PageMetadata'
import { appendPopupHeaderAction, ui5PopupHeaderActionKey } from './ui5PopupHeaderActions'
import { prependSplitContainerMasterButton, ui5SplitContainerMasterButtonKey } from './ui5SplitContainerMasterButton'
import { ui5StandaloneMessages } from './ui5StandaloneMessages'
import Ui5Title from './Ui5Title.vue'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<Ui5PageProps>(), {
  title: null,
  titleLevel: 'Auto',
  titleAlignment: 'Auto',
  showNavButton: false,
  navButtonType: 'Back',
  showHeader: true,
  showSubHeader: true,
  showFooter: true,
  enableScrolling: true,
  backgroundDesign: 'Standard',
  floatingFooter: false,
  contentOnlyBusy: false,
  navButtonText: null,
  navButtonTooltip: null,
  icon: null,
  landmarkInfo: null,
})
const emit = defineEmits<{
  'update:title': [value: string | null]
  'update:titleLevel': [value: Ui5PageProps['titleLevel']]
  'update:titleAlignment': [value: Ui5PageProps['titleAlignment']]
  'update:showNavButton': [value: boolean]
  'update:navButtonType': [value: Ui5PageProps['navButtonType']]
  'update:showHeader': [value: boolean]
  'update:showSubHeader': [value: boolean]
  'update:showFooter': [value: boolean]
  'update:enableScrolling': [value: boolean]
  'update:backgroundDesign': [value: Ui5PageProps['backgroundDesign']]
  'update:floatingFooter': [value: boolean]
  'update:contentOnlyBusy': [value: boolean]
  'update:navButtonText': [value: string | null]
  'update:navButtonTooltip': [value: string | null]
  'update:icon': [value: string | null]
  'update:landmarkInfo': [value: Ui5PageAccessibleLandmarkInfo | null]
  'navButtonPress': [event: Ui5PageEvent]
  'navButtonTap': [event: Ui5PageNavButtonTapEvent]
}>()
const popupHeaderAction = inject(ui5PopupHeaderActionKey, null)
const navPageActive = inject(ui5NavContainerPageActiveKey, null)
const popupHeaderEnabled = computed(() => Boolean(popupHeaderAction?.enabled.value && (navPageActive?.value ?? true)))
const splitMasterButton = inject(ui5SplitContainerMasterButtonKey, null)
/** SplitContainer#_setMasterButton skips pages that already show a Back/Up nav button. */
const splitMasterButtonEnabled = computed(() => Boolean(splitMasterButton?.visible.value && (navPageActive?.value ?? true) && !(values.showNavButton && (values.navButtonType === 'Back' || values.navButtonType === 'Up'))))
function SplitMasterButton() {
  return splitMasterButtonEnabled.value && splitMasterButton ? splitMasterButton.render() : null
}
const aggregationOverrides = shallowReactive<Partial<Record<'content' | 'headerContent' | 'customHeader' | 'subHeader' | 'footer', VNode[]>>>({})
type MultipleAggregation = 'content' | 'headerContent'
type SingleAggregation = 'customHeader' | 'subHeader' | 'footer'

function getAggregationNodes(name: MultipleAggregation | SingleAggregation): VNode[] {
  if (aggregationOverrides[name])
    return [...aggregationOverrides[name]]
  if (name === 'content')
    return slots.default?.() ?? []
  if (name === 'customHeader')
    return [...(slots.customHeader?.() ?? []), ...(slots.header?.() ?? [])]
  return slots[name]?.() ?? []
}

function insertContentNode(name: MultipleAggregation, node: VNode, index: number) {
  const next = getAggregationNodes(name)
  next.splice(Math.max(0, Math.min(index, next.length)), 0, node)
  aggregationOverrides[name] = next
  return api
}

function removeContentNode(name: MultipleAggregation, node: VNode | number | string) {
  const next = getAggregationNodes(name)
  const index = typeof node === 'number' ? node : next.findIndex(value => value === node || value.props?.id === node)
  if (index < 0 || index >= next.length)
    return null
  const [removed] = next.splice(index, 1)
  aggregationOverrides[name] = next
  return removed ?? null
}

function removeAllContentNodes(name: MultipleAggregation) {
  const removed = getAggregationNodes(name)
  aggregationOverrides[name] = []
  return removed
}

function setSingleAggregation(name: SingleAggregation, node: VNode | null) {
  aggregationOverrides[name] = node ? [node] : []
  return api
}

function PopupHeader() {
  let nodes = getAggregationNodes('customHeader')
  if (splitMasterButtonEnabled.value && splitMasterButton)
    nodes = prependSplitContainerMasterButton(nodes, splitMasterButton.render)
  return popupHeaderEnabled.value && popupHeaderAction ? appendPopupHeaderAction(nodes, popupHeaderAction.render) : nodes
}
const PopupCloseButton = () => popupHeaderEnabled.value ? popupHeaderAction?.render() : null
const slots = useSlots()
const generatedId = useId()
const id = computed(() => props.id || `ui5-page-${generatedId}`)
const root = ref<HTMLElement | null>(null)
const values = reactive({ ...props })
watch(() => ({ ...props }), value => Object.assign(values, value))
const header = computed(() => getAggregationNodes('customHeader'))
const subHeader = computed(() => getAggregationNodes('subHeader'))
const footer = computed(() => getAggregationNodes('footer'))
const section = ref<HTMLElement | null>(null)
function hasNodes(nodes: VNode[] | undefined) {
  return Boolean(nodes?.some(node => node.type !== Comment))
}
function firstNode(nodes: VNode[] | undefined) {
  return nodes?.find(node => isVNode(node) && node.type !== Comment) ?? null
}
const hasCustomHeader = computed(() => hasNodes(header.value))
const hasSubHeader = computed(() => values.showSubHeader && hasNodes(subHeader.value))
const hasFooter = computed(() => hasNodes(footer.value))
const hasTitle = computed(() => values.title !== null && values.title !== undefined)
const pageMessages = useUi5Messages(ui5StandaloneMessages)
const internalHeaderId = computed(() => `${id.value}-intHeader`)
const footerBarId = computed(() => {
  const footerId = firstNode(footer.value)?.props?.id
  return typeof footerId === 'string' && footerId ? footerId : `${id.value}-footer`
})
// sap.m.PageAccessibleLandmarkInfo defaults
const landmarkDefaults: Record<string, Ui5AccessibleLandmarkRole> = { root: 'Region', content: 'Main', header: 'Region', subHeader: 'None', footer: 'Region' }
type LandmarkPart = 'root' | 'content' | 'header' | 'subHeader' | 'footer'
// Page#_formatLandmarkInfo
function landmarkAttributes(part: LandmarkPart) {
  const info = values.landmarkInfo
  if (!info)
    return {}
  const role = info[`${part}Role`] ?? landmarkDefaults[part]
  const label = info[`${part}Label`]
  return { 'role': role && role !== 'None' ? role.toLowerCase() : undefined, 'aria-label': label || undefined }
}
// Page#_getHeaderTag, _getSubHeaderTag and _getFooterTag
function landmarkTag(part: LandmarkPart, fallback: string) {
  const info = values.landmarkInfo
  return info && (info[`${part}Role`] ?? landmarkDefaults[part]) ? 'div' : fallback
}
// PageRenderer._isLightHeader is only true inside SplitApp masters and Dialog/Popover NavContainers.
const barStyleClasses = ['sapContrastPlus']
const headerContext = computed<Ui5IBarParentContext>(() => ({ context: 'header', leadingClasses: ['sapMPageHeader'], styleClasses: barStyleClasses }))
const subHeaderContext = computed<Ui5IBarParentContext>(() => ({ context: 'subheader', styleClasses: barStyleClasses }))
const footerContext = computed<Ui5IBarParentContext>(() => ({ context: 'footer', styleClasses: [], ariaLabelledBy: `${footerBarId.value}-InvisibleText` }))
const subHeaderIsInfoBar = computed(() => firstNode(subHeader.value)?.props?.design === 'Info')
// Page#setShowFooter animates a floating footer instead of re-rendering it.
const footerAnimation = ref<'' | 'show' | 'hide'>('')
const footerHidden = ref(!values.showFooter)
let footerTimer: ReturnType<typeof setTimeout> | undefined
watch(() => values.showFooter, (show) => {
  clearTimeout(footerTimer)
  if (!values.floatingFooter) {
    footerAnimation.value = ''
    footerHidden.value = !show
    return
  }
  footerHidden.value = false
  footerAnimation.value = show ? 'show' : 'hide'
  if (!show)
    footerTimer = setTimeout(() => footerHidden.value = !values.showFooter, 350)
})
onBeforeUnmount(() => clearTimeout(footerTimer))
const classes = computed(() => [
  'sapMPage',
  `sapMPageBg${values.backgroundDesign}`,
  values.showHeader && 'sapMPageWithHeader',
  hasSubHeader.value && 'sapMPageWithSubHeader',
  hasFooter.value && values.showFooter && 'sapMPageWithFooter',
  !values.contentOnlyBusy && 'sapMPageBusyCoversAll',
  values.floatingFooter && 'sapMPageWithFloatingFooter',
])
const footerClasses = computed(() => [
  'sapMPageFooter',
  footerHidden.value && 'sapUiHidden',
  values.floatingFooter && 'sapMPageFloatingFooter',
  footerAnimation.value === 'show' && 'sapMPageFooterControlShow',
  footerAnimation.value === 'hide' && 'sapMPageFooterControlHide',
])
let api!: Ui5PagePublicApi

function getProperty(name: keyof Omit<Ui5PageProps, 'id' | 'landmarkInfo'>) {
  return values[name] as string | boolean | null
}
function setProperty(name: keyof Omit<Ui5PageProps, 'id' | 'landmarkInfo'>, value: string | boolean | null) {
  Object.assign(values, { [name]: value })
  emit(`update:${name}` as never, value as never)
  return api
}
function getContent() {
  return getAggregationNodes('content')
}
function getCustomHeader() {
  return header.value?.[0] ?? null
}
function getSubHeader() {
  return subHeader.value?.[0] ?? null
}
function getFooter() {
  return footer.value?.[0] ?? null
}
function getHeaderContent() {
  return getAggregationNodes('headerContent')
}
function fireNavButtonPress() {
  const parameters = Object.freeze({})
  const event: Ui5PageEvent = {
    type: 'navButtonPress',
    target: api,
    parameters,
    getId: () => 'navButtonPress',
    getSource: () => api,
    getParameters: () => parameters,
  }
  emit('navButtonPress', event)
  const tapEvent: Ui5PageNavButtonTapEvent = {
    ...event,
    type: 'navButtonTap',
    getId: () => 'navButtonTap',
  }
  emit('navButtonTap', tapEvent)
  return api
}
api = {
  getId: () => id.value,
  getDomRef: () => root.value,
  getMetadata: () => ui5PageMetadata,
  isA: name => ui5PageMetadata.isA(name),
  getProperty,
  setProperty,
  getTitle: () => values.title ?? '',
  setTitle: value => setProperty('title', value),
  getTitleLevel: () => values.titleLevel,
  setTitleLevel: value => setProperty('titleLevel', value),
  getTitleAlignment: () => values.titleAlignment,
  setTitleAlignment: value => setProperty('titleAlignment', value),
  getShowNavButton: () => values.showNavButton,
  setShowNavButton: value => setProperty('showNavButton', value),
  getNavButtonType: () => values.navButtonType ?? 'Back',
  setNavButtonType: value => setProperty('navButtonType', value),
  getShowHeader: () => values.showHeader,
  setShowHeader: value => setProperty('showHeader', value),
  getShowSubHeader: () => values.showSubHeader,
  setShowSubHeader: value => setProperty('showSubHeader', value),
  getShowFooter: () => values.showFooter,
  setShowFooter: value => setProperty('showFooter', value),
  getEnableScrolling: () => values.enableScrolling,
  setEnableScrolling: value => setProperty('enableScrolling', value),
  getBackgroundDesign: () => values.backgroundDesign,
  setBackgroundDesign: value => setProperty('backgroundDesign', value),
  getFloatingFooter: () => values.floatingFooter,
  setFloatingFooter: value => setProperty('floatingFooter', value),
  getContentOnlyBusy: () => values.contentOnlyBusy,
  setContentOnlyBusy: value => setProperty('contentOnlyBusy', value),
  getNavButtonText: () => values.navButtonText ?? '',
  setNavButtonText: value => setProperty('navButtonText', value),
  getNavButtonTooltip: () => values.navButtonTooltip ?? '',
  setNavButtonTooltip: value => setProperty('navButtonTooltip', value),
  getIcon: () => values.icon ?? '',
  setIcon: value => setProperty('icon', value),
  getContent,
  getCustomHeader,
  getSubHeader,
  getFooter,
  addContent: node => insertContentNode('content', node, getAggregationNodes('content').length),
  insertContent: (node, index) => insertContentNode('content', node, index),
  removeContent: node => removeContentNode('content', node),
  removeAllContent: () => removeAllContentNodes('content'),
  destroyContent: () => {
    removeAllContentNodes('content')
    return api
  },
  addHeaderContent: node => insertContentNode('headerContent', node, getAggregationNodes('headerContent').length),
  insertHeaderContent: (node, index) => insertContentNode('headerContent', node, index),
  removeHeaderContent: node => removeContentNode('headerContent', node),
  removeAllHeaderContent: () => removeAllContentNodes('headerContent'),
  destroyHeaderContent: () => {
    removeAllContentNodes('headerContent')
    return api
  },
  setCustomHeader: node => setSingleAggregation('customHeader', node),
  destroyCustomHeader: () => setSingleAggregation('customHeader', null),
  setSubHeader: node => setSingleAggregation('subHeader', node),
  destroySubHeader: () => setSingleAggregation('subHeader', null),
  setFooter: node => setSingleAggregation('footer', node),
  destroyFooter: () => setSingleAggregation('footer', null),
  getHeaderContent,
  getLandmarkInfo: () => values.landmarkInfo ?? null,
  setLandmarkInfo: (value) => {
    values.landmarkInfo = value
    emit('update:landmarkInfo', value)
    return api
  },
  getScrollDelegate: () => values.enableScrolling ? section.value : null,
  scrollTo: (y, time) => {
    if (values.enableScrolling)
      section.value?.scrollTo({ top: y, behavior: time ? 'smooth' : 'auto' })
    return api
  },
  scrollToElement: (element, time, offset) => {
    const target = element instanceof HTMLElement ? element : element.getDomRef()
    const container = section.value
    if (values.enableScrolling && target && container) {
      const top = target.getBoundingClientRect().top - container.getBoundingClientRect().top + container.scrollTop
      container.scrollTo({ top: top + (offset?.[1] ?? 0), behavior: time ? 'smooth' : 'auto' })
    }
    return api
  },
  focus: () => {
    root.value?.focus()
    return api
  },
}
defineExpose(withUi5ControlBase(api, ui5PageMetadata, { instance: getCurrentInstance() }))
</script>

<template>
  <div v-bind="{ ...$attrs, ...landmarkAttributes('root') }" :id="id" ref="root" :class="classes">
    <component :is="landmarkTag('header', 'header')" v-if="values.showHeader" class="sapMPageHeader" v-bind="landmarkAttributes('header')">
      <Ui5IBarContextProvider :value="headerContext">
        <template v-if="hasCustomHeader">
          <PopupHeader />
        </template>
        <Ui5Bar
          v-else
          :id="internalHeaderId"
          :title-alignment="values.titleAlignment"
          :aria-labelled-by="[`${internalHeaderId}-InvisibleText`]"
        >
          <template v-if="values.showNavButton || splitMasterButtonEnabled" #left>
            <SplitMasterButton />
            <Ui5Button
              v-if="values.showNavButton"
              :id="`${id}-navButton`"
              :type="values.navButtonType"
              :tooltip="values.navButtonTooltip || pageMessages.pageBack"
              @press="fireNavButtonPress"
            />
          </template>
          <template v-if="hasTitle" #middle>
            <Ui5Title :id="`${id}-title`" :text="values.title ?? ''" :level="values.titleLevel" />
          </template>
          <template v-if="getHeaderContent().length || popupHeaderEnabled" #right>
            <slot v-if="!aggregationOverrides.headerContent" name="headerContent" />
            <component :is="node" v-for="(node, index) in getAggregationNodes('headerContent')" v-else :key="node.key ?? index" />
            <PopupCloseButton />
          </template>
        </Ui5Bar>
      </Ui5IBarContextProvider>
    </component>
    <component
      :is="landmarkTag('subHeader', 'header')"
      v-if="hasSubHeader"
      class="sapMPageSubHeader"
      :class="{ sapMPageSubHeaderInfoBar: subHeaderIsInfoBar }"
      v-bind="landmarkAttributes('subHeader')"
    >
      <Ui5IBarContextProvider :value="subHeaderContext">
        <slot v-if="!aggregationOverrides.subHeader" name="subHeader" />
        <component :is="node" v-for="(node, index) in getAggregationNodes('subHeader')" v-else :key="node.key ?? index" />
      </Ui5IBarContextProvider>
    </component>
    <section :id="`${id}-cont`" ref="section" :class="{ sapMPageEnableScrolling: values.enableScrolling, sapUiScrollDelegate: values.enableScrolling }" :style="values.enableScrolling ? { overflow: 'hidden auto' } : undefined" v-bind="landmarkAttributes('content')">
      <slot v-if="!aggregationOverrides.content" />
      <component :is="node" v-for="(node, index) in getContent()" v-else :key="node.key ?? index" />
    </section>
    <component :is="landmarkTag('footer', 'footer')" v-if="hasFooter" :class="footerClasses" v-bind="landmarkAttributes('footer')">
      <Ui5IBarContextProvider :value="footerContext">
        <slot v-if="!aggregationOverrides.footer" name="footer" />
        <component :is="node" v-for="(node, index) in getAggregationNodes('footer')" v-else :key="node.key ?? index" />
      </Ui5IBarContextProvider>
    </component>
    <span v-if="values.showHeader && !hasCustomHeader" :id="`${internalHeaderId}-InvisibleText`" class="sapUiInvisibleText" aria-hidden="true">{{ pageMessages.pageHeaderActions }}</span>
    <span v-if="hasFooter" :id="`${footerBarId}-InvisibleText`" class="sapUiInvisibleText" aria-hidden="true">{{ pageMessages.pageFooterActions }}</span>
  </div>
</template>
