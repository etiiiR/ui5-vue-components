<script setup lang="ts">
import type { CSSProperties } from 'vue'
import type { Ui5NavContainerEvent, Ui5NavContainerPublicApi, Ui5NavPage } from './ui5NavContainer'
import type { Ui5SplitAppMode, Ui5SplitContainerProperty, Ui5SplitContainerProps, Ui5SplitContainerPublicApi } from './ui5SplitContainer'
import type { Ui5SplitContainerMasterButton } from './ui5SplitContainerMasterButton'
import { computed, getCurrentInstance, h, nextTick, onBeforeUnmount, onMounted, reactive, ref, useId, watch } from 'vue'
import Ui5SplitContainerMasterButtonScope from './internal/Ui5SplitContainerMasterButtonScope.vue'
import Ui5Button from './Ui5Button.vue'
import { withUi5ControlBase } from './ui5ControlBase'
import Ui5NavContainer from './Ui5NavContainer.vue'
import Ui5Popover from './Ui5Popover.vue'
import { ui5SplitContainerMetadata } from './ui5SplitContainerMetadata'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<Ui5SplitContainerProps>(), {
  defaultTransitionNameDetail: 'slide',
  defaultTransitionNameMaster: 'slide',
  mode: 'ShowHideMode',
  masterButtonText: null,
  masterButtonTooltip: null,
  backgroundColor: null,
  backgroundImage: null,
  backgroundRepeat: false,
  backgroundOpacity: 1,
  masterPages: () => [],
  detailPages: () => [],
  initialMaster: null,
  initialDetail: null,
  width: '100%',
  height: '100%',
  visible: true,
})
const emit = defineEmits<{
  'update:defaultTransitionNameDetail': [value: string]
  'update:defaultTransitionNameMaster': [value: string]
  'update:mode': [value: Ui5SplitAppMode]
  'update:masterButtonText': [value: string | null]
  'update:masterButtonTooltip': [value: string | null]
  'update:backgroundColor': [value: string | null]
  'update:backgroundImage': [value: string | null]
  'update:backgroundRepeat': [value: boolean]
  'update:backgroundOpacity': [value: number]
  'update:width': [value: string]
  'update:height': [value: string]
  'update:visible': [value: boolean]
  'update:masterPages': [value: Ui5SplitContainerProps['masterPages']]
  'update:detailPages': [value: Ui5SplitContainerProps['detailPages']]
  'masterNavigate': [event: Ui5NavContainerEvent]
  'afterMasterNavigate': [event: Ui5NavContainerEvent]
  'masterButton': [event: { show: boolean }]
  'detailNavigate': [event: Ui5NavContainerEvent]
  'afterDetailNavigate': [event: Ui5NavContainerEvent]
  'beforeMasterOpen': []
  'afterMasterOpen': []
  'beforeMasterClose': []
  'afterMasterClose': []
}>()
const generatedId = useId()
const settings = reactive({
  defaultTransitionNameDetail: props.defaultTransitionNameDetail,
  defaultTransitionNameMaster: props.defaultTransitionNameMaster,
  mode: props.mode,
  masterButtonText: props.masterButtonText,
  masterButtonTooltip: props.masterButtonTooltip,
  backgroundColor: props.backgroundColor,
  backgroundImage: props.backgroundImage,
  backgroundRepeat: props.backgroundRepeat,
  backgroundOpacity: props.backgroundOpacity,
  width: props.width,
  height: props.height,
  visible: props.visible,
})
const id = computed(() => props.id || `ui5-split-container-${generatedId}`)
const root = ref<HTMLElement | null>(null)
const masterNav = ref<Ui5NavContainerPublicApi>()
const detailNav = ref<Ui5NavContainerPublicApi>()
/** Device.orientation / Device.system.phone, read from the window like SAPUI5. */
const portrait = ref(false)
const phone = ref(false)
const currentMode = computed(() => settings.mode)
/**
 * SplitContainerRenderer.renderMasterAndDetail: the master is open in landscape (except HideMode). The 1.153 renderer's
 * portrait clause compares with the non-existent SplitAppMode.StretchCompress, so portrait StretchCompress renders the
 * master with sapMSplitContainerMasterHidden too (the theme still shows it next to the compressed detail).
 */
function initialMasterOpen() {
  return !portrait.value && currentMode.value !== 'HideMode'
}
const masterShown = ref(props.mode !== 'HideMode')
/** sapMSplitContainerNoTransition prevents the initial slide until the master is opened by the user. */
const masterNoTransition = ref(true)
let media: MediaQueryList | undefined
let phoneMedia: MediaQueryList | undefined
let api!: Ui5SplitContainerPublicApi
const classes = computed(() => phone.value
  ? {}
  : {
      sapMSplitContainerPortrait: portrait.value,
      sapMSplitContainerShowHide: currentMode.value === 'ShowHideMode',
      sapMSplitContainerStretchCompress: currentMode.value === 'StretchCompressMode',
      sapMSplitContainerPopover: currentMode.value === 'PopoverMode',
      sapMSplitContainerHideMode: currentMode.value === 'HideMode',
    })
/** SplitContainerRenderer: in portrait PopoverMode only the detail is rendered and the master NavContainer lives in the -Popover. */
const portraitPopover = computed(() => !phone.value && portrait.value && currentMode.value === 'PopoverMode')
const masterClasses = computed(() => phone.value
  ? ['sapMSplitContainerMobile']
  // In the Popover the master keeps the class the renderer gave it (sapMSplitContainerMasterHidden), even while open.
  : portraitPopover.value
    ? ['sapMSplitContainerMasterHidden']
    : [masterShown.value ? 'sapMSplitContainerMasterVisible' : 'sapMSplitContainerMasterHidden', { sapMSplitContainerNoTransition: !masterShown.value && masterNoTransition.value }, 'sapMSplitContainerMaster'])
/** The master NavContainer is teleported into the Popover content once it is rendered (the same control moves, like addAggregation('content', _oMasterNav)). */
const masterInPopover = ref(false)
const masterButtonElement = ref<HTMLElement | null>(null)
watch([portraitPopover, masterShown], async ([popover, shown]) => {
  if (!popover || !shown) {
    masterInPopover.value = false
    return
  }
  for (let attempt = 0; attempt < 20 && masterShown.value; attempt++) {
    await nextTick()
    if (typeof document !== 'undefined' && document.getElementById(`${id.value}-PopoverContent`)) {
      masterInPopover.value = true
      return
    }
    await new Promise(resolve => setTimeout(resolve, 16))
  }
})
function onPopoverOpenChange(open: boolean) {
  if (!open)
    hideMaster()
}
/** SplitContainer#_needShowMasterButton: portrait ShowHide, HideMode or portrait Popover while the master is closed. */
const masterButtonVisible = computed(() => !phone.value && ((((portrait.value && currentMode.value === 'ShowHideMode') || currentMode.value === 'HideMode') && !masterShown.value) || (portrait.value && currentMode.value === 'PopoverMode')))
/** sap.m messagebundle (en): SPLITCONTAINER_NAVBUTTON_TEXT / _TOOLTIP / _DEFAULT_TOOLTIP. */
const masterButtonText = computed(() => settings.masterButtonText || 'Navigation')
const masterButtonTooltip = computed(() => {
  if (settings.masterButtonTooltip)
    return settings.masterButtonTooltip
  const title = (masterNav.value?.getCurrentPage()?.title ?? props.masterPages.find(page => page.id === props.initialMaster)?.title ?? props.masterPages[0]?.title ?? '').replace(/[_0-9]+$/, '')
  return title ? `Show ${title}` : 'Show Navigation'
})
const masterButton: Ui5SplitContainerMasterButton = {
  visible: masterButtonVisible,
  render: () => h(Ui5Button, { id: `${id.value}-MasterBtn`, class: 'sapMSplitContainerMasterBtn', icon: 'sap-icon://menu2', text: masterButtonText.value, tooltip: masterButtonTooltip.value, onPress: () => portrait.value && currentMode.value === 'PopoverMode' && masterShown.value ? hideMaster() : showMaster() }),
}
/** On a phone the master NavContainer holds the detail pages too (SplitContainer#_onOrientationChange / addDetailPage). */
const phonePages = computed(() => [...props.masterPages, ...props.detailPages])
const style = computed<CSSProperties>(() => ({
  width: settings.width,
  height: settings.height,
}))
function watchProperty<K extends Ui5SplitContainerProperty>(name: K) {
  watch(() => props[name], (value) => {
    settings[name] = value as never
    if (name === 'mode')
      masterShown.value = initialMasterOpen()
  })
}
for (const name of [
  'defaultTransitionNameDetail',
  'defaultTransitionNameMaster',
  'mode',
  'masterButtonText',
  'masterButtonTooltip',
  'backgroundColor',
  'backgroundImage',
  'backgroundRepeat',
  'backgroundOpacity',
  'width',
  'height',
  'visible',
] satisfies Ui5SplitContainerProperty[]) {
  watchProperty(name)
}
function setProperty(name: Ui5SplitContainerProperty, value: string | boolean | number | null) {
  settings[name] = value as never
  emit(`update:${name}` as never, value as never)
  if (name === 'mode')
    masterShown.value = initialMasterOpen()
  return api
}
function setMode(value: Ui5SplitAppMode) {
  return setProperty('mode', value)
}
function showMaster() {
  if (masterShown.value)
    return api
  // _oPopOver.openBy(this._oShowMasterBtn): the Popover anchors at the master button.
  if (typeof document !== 'undefined')
    masterButtonElement.value = document.getElementById(`${id.value}-MasterBtn`)
  emit('beforeMasterOpen')
  masterNoTransition.value = false
  masterShown.value = true
  emit('masterButton', { show: false })
  void nextTick(() => emit('afterMasterOpen'))
  return api
}
function hideMaster() {
  if (!masterShown.value)
    return api
  emit('beforeMasterClose')
  masterShown.value = false
  emit('masterButton', { show: true })
  void nextTick(() => emit('afterMasterClose'))
  return api
}
function toMaster(pageId: string, transitionName?: string, data?: unknown) {
  masterNav.value?.to(pageId, transitionName, data)
  return api
}
function backMaster(data?: unknown) {
  masterNav.value?.back(data)
  return api
}
function toDetail(pageId: string, transitionName?: string, data?: unknown) {
  if (phone.value) {
    masterNav.value?.to(pageId, transitionName, data)
    return api
  }
  detailNav.value?.to(pageId, transitionName, data)
  if (portrait.value && currentMode.value !== 'StretchCompressMode')
    hideMaster()
  return api
}
/** SplitContainer#ontouchstart/onclick: a press in the detail area closes an overlaid master (portrait ShowHide, HideMode). */
function onDetailPress(event: MouseEvent) {
  if (event.target instanceof Element && event.target.closest('.sapMSplitContainerMasterBtn'))
    return
  if (masterShown.value && ((portrait.value && currentMode.value === 'ShowHideMode') || currentMode.value === 'HideMode'))
    hideMaster()
}
function backDetail(data?: unknown) {
  detailNav.value?.back(data)
  return api
}
function getPageIndex(pages: Ui5NavPage[], page: Ui5NavPage | string) {
  const pageId = typeof page === 'string' ? page : page.id
  return pages.findIndex(item => item.id === pageId)
}
function addPage(master: boolean, page: Ui5NavPage) {
  const nav = master ? masterNav.value : detailNav.value
  nav?.addPage(page)
  return api
}
function insertPage(master: boolean, page: Ui5NavPage, index: number) {
  const nav = master ? masterNav.value : detailNav.value
  nav?.insertPage(page, index)
  return api
}
function removePage(master: boolean, page: Ui5NavPage | string | number) {
  return (master ? masterNav.value : detailNav.value)?.removePage(page) ?? null
}
function removeAllPages(master: boolean) {
  return (master ? masterNav.value : detailNav.value)?.removeAllPages() ?? []
}
function to(pageId: string, transitionName?: string, data?: unknown) {
  if (masterNav.value?.getPage(pageId))
    return toMaster(pageId, transitionName, data)
  return toDetail(pageId, transitionName, data)
}
function backToPage(pageId: string, data?: unknown) {
  if (masterNav.value?.getPage(pageId))
    masterNav.value.backToPage(pageId, data)
  else
    detailNav.value?.backToPage(pageId, data)
  return api
}
function insertPreviousPage(pageId: string) {
  if (masterNav.value?.getPage(pageId))
    masterNav.value.insertPreviousPage(pageId)
  else
    detailNav.value?.insertPreviousPage(pageId)
  return api
}
function addPageToArea(page: Ui5NavPage, master = false) {
  return addPage(master, page)
}
function backMasterToPage(pageId: string, data?: unknown) {
  masterNav.value?.backToPage(pageId, data)
  return api
}
function backToTopMaster(data?: unknown) {
  masterNav.value?.backToTop(data)
  return api
}
function backDetailToPage(pageId: string, data?: unknown) {
  detailNav.value?.backToPage(pageId, data)
  return api
}
function backToTopDetail(data?: unknown) {
  detailNav.value?.backToTop(data)
  return api
}
function setBackgroundOpacity(value: number) {
  if (value >= 0 && value <= 1)
    setProperty('backgroundOpacity', value)
  return api
}
function isMasterShown() {
  return masterShown.value
}
api = {
  getId: () => id.value,
  getDomRef: () => root.value,
  getMetadata: () => ui5SplitContainerMetadata,
  isA: name => ui5SplitContainerMetadata.isA(name),
  getProperty: name => settings[name],
  setProperty,
  getDefaultTransitionNameDetail: () => settings.defaultTransitionNameDetail,
  setDefaultTransitionNameDetail: value => setProperty('defaultTransitionNameDetail', value),
  getDefaultTransitionNameMaster: () => settings.defaultTransitionNameMaster,
  setDefaultTransitionNameMaster: value => setProperty('defaultTransitionNameMaster', value),
  getMode: () => settings.mode,
  setMode,
  getMasterButtonText: () => settings.masterButtonText,
  setMasterButtonText: value => setProperty('masterButtonText', value),
  getMasterButtonTooltip: () => settings.masterButtonTooltip,
  setMasterButtonTooltip: value => setProperty('masterButtonTooltip', value),
  getBackgroundColor: () => settings.backgroundColor,
  setBackgroundColor: value => setProperty('backgroundColor', value),
  getBackgroundImage: () => settings.backgroundImage,
  setBackgroundImage: value => setProperty('backgroundImage', value),
  getBackgroundRepeat: () => settings.backgroundRepeat,
  setBackgroundRepeat: value => setProperty('backgroundRepeat', value),
  getBackgroundOpacity: () => settings.backgroundOpacity,
  getMasterPages: () => masterNav.value?.getPages() ?? [...props.masterPages],
  getDetailPages: () => detailNav.value?.getPages() ?? [...props.detailPages],
  addMasterPage: page => addPage(true, page),
  insertMasterPage: (page, index) => insertPage(true, page, index),
  removeMasterPage: page => removePage(true, page),
  removeAllMasterPages: () => removeAllPages(true),
  addDetailPage: page => addPage(false, page),
  insertDetailPage: (page, index) => insertPage(false, page, index),
  removeDetailPage: page => removePage(false, page),
  removeAllDetailPages: () => removeAllPages(false),
  indexOfMasterPage: page => getPageIndex(masterNav.value?.getPages() ?? props.masterPages, page),
  indexOfDetailPage: page => getPageIndex(detailNav.value?.getPages() ?? props.detailPages, page),
  getMasterPage: pageId => masterNav.value?.getPage(pageId) ?? null,
  getDetailPage: pageId => detailNav.value?.getPage(pageId) ?? null,
  getPage: (pageId, master = false) => (master ? masterNav.value : detailNav.value)?.getPage(pageId) ?? null,
  getCurrentMasterPage: () => masterNav.value?.getCurrentPage() ?? null,
  getCurrentDetailPage: () => detailNav.value?.getCurrentPage() ?? null,
  getCurrentPage: (master = false) => (master ? masterNav.value : detailNav.value)?.getCurrentPage() ?? null,
  getPreviousPage: (master = false) => (master ? masterNav.value : detailNav.value)?.getPreviousPage() ?? null,
  to,
  backToPage,
  insertPreviousPage,
  addPage: addPageToArea,
  toMaster,
  backMaster,
  backMasterToPage,
  backToTopMaster,
  toDetail,
  backDetail,
  backDetailToPage,
  backToTopDetail,
  setBackgroundOpacity,
  getWidth: () => settings.width,
  setWidth: value => setProperty('width', value),
  getHeight: () => settings.height,
  setHeight: value => setProperty('height', value),
  getVisible: () => settings.visible,
  setVisible: value => setProperty('visible', value),
  showMaster,
  hideMaster,
  isMasterShown,
  getMasterNavContainer: () => masterNav.value ?? null,
  getDetailNavContainer: () => detailNav.value ?? null,
}
defineExpose(withUi5ControlBase(api, ui5SplitContainerMetadata, { instance: getCurrentInstance() }))
function updateLayout() {
  const wasMasterShown = masterShown.value
  portrait.value = media?.matches ?? false
  phone.value = phoneMedia?.matches ?? false
  masterShown.value = initialMasterOpen()
  masterNoTransition.value = true
  if (wasMasterShown !== masterShown.value)
    emit('masterButton', { show: masterButtonVisible.value })
}
onMounted(() => {
  if (typeof window.matchMedia === 'function') {
    media = window.matchMedia('(orientation: portrait)')
    phoneMedia = window.matchMedia('(max-width: 599px) and (pointer: coarse)')
    updateLayout()
    media.addEventListener('change', updateLayout)
    phoneMedia.addEventListener('change', updateLayout)
  }
})
onBeforeUnmount(() => {
  media?.removeEventListener('change', updateLayout)
  phoneMedia?.removeEventListener('change', updateLayout)
})
</script>

<template>
  <div v-if="settings.visible" :id="id" ref="root" v-bind="$attrs" class="sapMSplitContainer" :class="classes" :style="style" :title="settings.masterButtonTooltip || undefined">
    <!-- SplitContainerRenderer#renderBeforeContent hook; only sap.m.SplitApp renders the background image tag. -->
    <slot name="beforeContent" />
    <!-- SplitContainer#_oPopOver: Bottom placement, no header, 320px x 600px. -->
    <Ui5Popover v-if="portraitPopover" :id="`${id}-Popover`" class="sapMSplitContainerPopover" :open="masterShown" :open-by="masterButtonElement" placement="Bottom" :show-header="false" content-width="320px" content-height="600px" @update:open="onPopoverOpenChange">
      <div :id="`${id}-PopoverContent`" style="display: contents" />
    </Ui5Popover>
    <Teleport :to="masterInPopover ? `#${id}-PopoverContent` : 'body'" :disabled="!masterInPopover">
      <Ui5SplitContainerMasterButtonScope :value="null">
        <Ui5NavContainer :id="`${id}-Master`" ref="masterNav" :class="masterClasses" :style="portraitPopover && !masterInPopover ? { display: 'none' } : masterInPopover ? { height: '100%' } : undefined" :pages="phone ? phonePages : masterPages" :initial-page="initialMaster || undefined" :default-transition-name="settings.defaultTransitionNameMaster" :auto-focus="false" width="" height="" @update:pages="pages => emit('update:masterPages', pages)" @navigate="event => emit('masterNavigate', event)" @after-navigate="event => emit('afterMasterNavigate', event)">
          <template #page="{ page, active, navigate }">
            <slot v-if="!phone || masterPages.some(masterPage => masterPage.id === page.id)" name="masterPage" :page="page" :active="active" :navigate="navigate">
              {{ page.title || page.id }}
            </slot>
            <slot v-else name="detailPage" :page="page" :active="active" :navigate="navigate">
              {{ page.title || page.id }}
            </slot>
          </template>
        </Ui5NavContainer>
      </Ui5SplitContainerMasterButtonScope>
    </Teleport>
    <Ui5SplitContainerMasterButtonScope v-if="!phone" :value="masterButton">
      <Ui5NavContainer :id="`${id}-Detail`" ref="detailNav" class="sapMSplitContainerDetail" :pages="detailPages" :initial-page="initialDetail || undefined" :default-transition-name="settings.defaultTransitionNameDetail" :auto-focus="false" width="" height="" @click="onDetailPress" @update:pages="pages => emit('update:detailPages', pages)" @navigate="event => emit('detailNavigate', event)" @after-navigate="event => emit('afterDetailNavigate', event)">
        <template #page="{ page, active, navigate }">
          <slot name="detailPage" :page="page" :active="active" :navigate="navigate">
            {{ page.title || page.id }}
          </slot>
        </template>
      </Ui5NavContainer>
    </Ui5SplitContainerMasterButtonScope>
  </div>
  <span v-else :id="`sap-ui-invisible-${id}`" class="sapUiHiddenPlaceholder" aria-hidden="true" />
</template>
