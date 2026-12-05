<script setup lang="ts">
import type { Ui5AppEvent, Ui5AppOrientationChangeEvent, Ui5AppProps, Ui5AppPublicApi } from './ui5App'
import type { Ui5NavContainerPublicApi } from './ui5NavContainer'
import { computed, getCurrentInstance, onMounted, onUnmounted, reactive, ref, useId, watch } from 'vue'
import { ui5AppMetadata } from './ui5AppMetadata'
import { getUi5BackgroundColorStyles, getUi5BackgroundImageStyles } from './ui5BackgroundHelper'
import { withUi5ControlBase } from './ui5ControlBase'
import Ui5NavContainer from './Ui5NavContainer.vue'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<Ui5AppProps>(), {
  pages: () => [],
  autoFocus: true,
  height: '100%',
  width: '100%',
  visible: true,
  defaultTransitionName: 'slide',
  initialPage: null,
  homeIcon: null,
  backgroundColor: null,
  backgroundImage: null,
  backgroundRepeat: false,
  backgroundOpacity: 1,
  mobileWebAppCapable: true,
  isTopLevel: true,
})
const emit = defineEmits<{
  'navigate': [event: Ui5AppEvent]
  'afterNavigate': [event: Ui5AppEvent]
  'navigationFinished': [event: Ui5AppEvent]
  'orientationChange': [event: Ui5AppOrientationChangeEvent]
  'update:pages': [value: NonNullable<Ui5AppProps['pages']>]
  'update:homeIcon': [value: Ui5AppProps['homeIcon']]
  'update:backgroundColor': [value: string | null]
  'update:backgroundImage': [value: string | null]
  'update:backgroundRepeat': [value: boolean]
  'update:backgroundOpacity': [value: number]
  'update:mobileWebAppCapable': [value: boolean]
  'update:isTopLevel': [value: boolean]
}>()
const id = props.id || `ui5-app-${useId()}`
const nav = ref<Ui5NavContainerPublicApi | null>(null)
const values = reactive({ ...props })
watch(() => ({ ...props }), next => Object.assign(values, next))
// BackgroundHelper.addBackgroundColorStyles (AppRenderer#renderAttributes).
const rootStyle = computed(() => getUi5BackgroundColorStyles(values.backgroundColor, values.backgroundImage))
// BackgroundHelper.renderBackgroundImageTag (AppRenderer#renderBeforeContent).
const backgroundStyle = computed(() => getUi5BackgroundImageStyles(values.backgroundImage, values.backgroundRepeat, values.backgroundOpacity))
function getDomRef() {
  return (nav.value?.getDomRef?.() as HTMLElement | null | undefined) ?? null
}
let oldLandscape: boolean | undefined
let api!: Ui5AppPublicApi
function setProp<K extends 'homeIcon' | 'backgroundColor' | 'backgroundImage' | 'backgroundRepeat' | 'backgroundOpacity' | 'mobileWebAppCapable' | 'isTopLevel'>(name: K, value: Ui5AppProps[K]) {
  if (name === 'backgroundOpacity' && (typeof value !== 'number' || value < 0 || value > 1))
    return api
  if (name === 'backgroundOpacity')
    values.backgroundOpacity = value as number
  else
    Object.assign(values, { [name]: value })
  emit(`update:${name}` as never, value as never)
  return api
}
function handleResize() {
  const landscape = window.innerWidth > window.innerHeight
  if (oldLandscape === undefined || oldLandscape === landscape)
    return
  const event: Ui5AppOrientationChangeEvent = {
    type: 'orientationChange',
    target: api,
    parameters: { landscape },
    getId: () => 'orientationChange',
    getSource: () => api,
    getParameters: () => ({ landscape }),
  }
  emit('orientationChange', event)
  oldLandscape = landscape
}
function adjustParentsHeight() {
  const domRef = getDomRef()
  if (!values.isTopLevel || !domRef)
    return
  let parent = domRef.parentElement
  while (parent && parent !== document.documentElement && !parent.hasAttribute('data-sap-ui-root-content')) {
    if (!parent.style.height)
      parent.style.height = '100%'
    parent = parent.parentElement
  }
}
watch(() => values.isTopLevel, adjustParentsHeight)
onMounted(() => {
  oldLandscape = window.innerWidth > window.innerHeight
  window.addEventListener('resize', handleResize)
  adjustParentsHeight()
})
onUnmounted(() => window.removeEventListener('resize', handleResize))
api = {
  getId: () => id,
  getDomRef,
  getMetadata: () => ui5AppMetadata,
  isA: name => ui5AppMetadata.isA(name),
  getPages: () => nav.value?.getPages() ?? [...props.pages],
  addPage: (page) => {
    nav.value?.addPage(page)
    return api
  },
  insertPage: (page, index) => {
    nav.value?.insertPage(page, index)
    return api
  },
  removePage: page => nav.value?.removePage(page) ?? null,
  removeAllPages: () => nav.value?.removeAllPages() ?? [],
  getPage: pageId => nav.value?.getPage(pageId) ?? null,
  getCurrentPage: () => nav.value?.getCurrentPage() ?? null,
  getPreviousPage: () => nav.value?.getPreviousPage() ?? null,
  currentPageIsTopPage: () => nav.value?.currentPageIsTopPage() ?? true,
  to: (page, transition, data) => {
    nav.value?.to(page, transition, data)
    return api
  },
  back: (data) => {
    nav.value?.back(data)
    return api
  },
  backToPage: (pageId, data) => {
    nav.value?.backToPage(pageId, data)
    return api
  },
  backToTop: (data) => {
    nav.value?.backToTop(data)
    return api
  },
  insertPreviousPage: (pageId) => {
    nav.value?.insertPreviousPage(pageId)
    return api
  },
  focus: () => {
    nav.value?.focus()
    return api
  },
  getHomeIcon: () => values.homeIcon,
  setHomeIcon: value => setProp('homeIcon', value),
  getBackgroundColor: () => values.backgroundColor,
  setBackgroundColor: value => setProp('backgroundColor', value),
  getBackgroundImage: () => values.backgroundImage,
  setBackgroundImage: value => setProp('backgroundImage', value),
  getBackgroundRepeat: () => values.backgroundRepeat,
  setBackgroundRepeat: value => setProp('backgroundRepeat', value),
  getBackgroundOpacity: () => values.backgroundOpacity,
  setBackgroundOpacity: value => setProp('backgroundOpacity', value),
  getMobileWebAppCapable: () => values.mobileWebAppCapable,
  setMobileWebAppCapable: value => setProp('mobileWebAppCapable', value),
  getIsTopLevel: () => values.isTopLevel,
  setIsTopLevel: value => setProp('isTopLevel', value),
}
defineExpose(withUi5ControlBase(api, ui5AppMetadata, { instance: getCurrentInstance() }))
</script>

<template>
  <Ui5NavContainer
    :id="id"
    ref="nav"
    v-bind="$attrs"
    class="sapMApp sapUiGlobalBackgroundColor"
    :style="rootStyle"
    :pages="props.pages"
    :initial-page="props.initialPage"
    :auto-focus="props.autoFocus"
    :height="props.height"
    :width="props.width"
    :visible="props.visible"
    :default-transition-name="props.defaultTransitionName"
    @navigate="emit('navigate', $event)"
    @after-navigate="emit('afterNavigate', $event)"
    @navigation-finished="emit('navigationFinished', $event)"
    @update:pages="emit('update:pages', $event)"
  >
    <template #beforeContent>
      <div :id="`${id}-BG`" class="sapMAppBG sapUiGlobalBackgroundImage" :style="backgroundStyle" />
    </template>
    <template #page="context">
      <slot name="page" v-bind="context" />
    </template>
  </Ui5NavContainer>
</template>
