<script setup lang="ts">
import type { Ui5SplitAppHomeIcon, Ui5SplitAppProps, Ui5SplitAppPublicApi } from './ui5SplitApp'
import type { Ui5SplitContainerPublicApi } from './ui5SplitContainer'
import { computed, getCurrentInstance, onBeforeUnmount, onMounted, ref, shallowRef, useAttrs, watch } from 'vue'
import { getUi5BackgroundColorStyles, getUi5BackgroundImageStyles } from './ui5BackgroundHelper'
import { withUi5ControlBase } from './ui5ControlBase'
import { ui5SplitAppMetadata } from './ui5SplitAppMetadata'
import Ui5SplitContainer from './Ui5SplitContainer.vue'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<Ui5SplitAppProps>(), {
  homeIcon: null,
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
  'update:homeIcon': [value: Ui5SplitAppHomeIcon]
  'orientationChange': [event: { landscape: boolean }]
}>()
const splitContainer = ref<Ui5SplitContainerPublicApi | null>(null)
const attrs = useAttrs()
const homeIcon = shallowRef<Ui5SplitAppHomeIcon>(props.homeIcon)
const splitAppAttrs = computed(() => {
  const { homeIcon: _homeIcon, ...values } = props
  const definedValues = Object.fromEntries(Object.entries(values).filter(([, value]) => value !== undefined))
  // SplitAppRenderer#renderAttributes: BackgroundHelper.addBackgroundColorStyles.
  return { ...definedValues, ...attrs, class: ['sapMSplitApp', 'sapUiGlobalBackgroundColor', attrs.class], style: [backgroundColorStyle.value, attrs.style] }
})
function getBackgroundSetting<T>(name: 'BackgroundColor' | 'BackgroundImage' | 'BackgroundRepeat' | 'BackgroundOpacity', fallback: T): T {
  const getter = (splitContainer.value as unknown as Record<string, unknown> | null)?.[`get${name}`]
  return typeof getter === 'function' ? (getter() as T) : fallback
}
const backgroundColorStyle = computed(() => getUi5BackgroundColorStyles(
  getBackgroundSetting('BackgroundColor', props.backgroundColor ?? null),
  getBackgroundSetting('BackgroundImage', props.backgroundImage ?? null),
))
// SplitAppRenderer#renderBeforeContent: BackgroundHelper.renderBackgroundImageTag with sapMSplitContainerBG.
const backgroundImageStyle = computed(() => getUi5BackgroundImageStyles(
  getBackgroundSetting('BackgroundImage', props.backgroundImage ?? null),
  getBackgroundSetting('BackgroundRepeat', props.backgroundRepeat ?? false),
  getBackgroundSetting('BackgroundOpacity', props.backgroundOpacity ?? 1),
))
const backgroundId = computed(() => `${(splitContainer.value?.getId?.() as string | undefined) ?? props.id ?? ''}-BG`)
function adjustParentsHeight() {
  let parent = (splitContainer.value?.getDomRef?.() as HTMLElement | null | undefined)?.parentElement
  while (parent && parent !== document.documentElement && !parent.hasAttribute('data-sap-ui-root-content')) {
    if (!parent.style.height)
      parent.style.height = '100%'
    parent = parent.parentElement
  }
}
watch(() => props.homeIcon, value => homeIcon.value = value ?? null)
let lastLandscape: boolean | undefined
let api!: Ui5SplitAppPublicApi

function setHomeIcon(value: Ui5SplitAppHomeIcon) {
  homeIcon.value = value
  emit('update:homeIcon', value)
  return api
}
function setProperty(name: string, value: unknown) {
  if (name === 'homeIcon')
    return setHomeIcon(value as Ui5SplitAppHomeIcon)
  const base = splitContainer.value as unknown as Record<string, unknown> | null
  if (!base || typeof base.setProperty !== 'function')
    return api
  const result = (base.setProperty as (property: string, nextValue: unknown) => unknown)(name, value)
  return result === base ? api : result as Ui5SplitAppPublicApi
}
function getProperty(name: string) {
  if (name === 'homeIcon')
    return homeIcon.value
  const base = splitContainer.value as unknown as Record<string, unknown> | null
  return base && typeof base.getProperty === 'function'
    ? (base.getProperty as (property: string) => unknown)(name)
    : null
}
function notifyOrientation() {
  const landscape = window.innerWidth > window.innerHeight
  if (landscape !== lastLandscape) {
    lastLandscape = landscape
    emit('orientationChange', { landscape })
  }
}
api = {
  getMetadata: () => ui5SplitAppMetadata,
  isA: name => Array.isArray(name) ? name.some(type => ui5SplitAppMetadata.isA(type)) : ui5SplitAppMetadata.isA(name),
  getHomeIcon: () => homeIcon.value,
  setHomeIcon,
  getProperty,
  setProperty,
} as Ui5SplitAppPublicApi
const inheritedMethods = [
  'getId',
  'getDomRef',
  'getDefaultTransitionNameDetail',
  'setDefaultTransitionNameDetail',
  'getDefaultTransitionNameMaster',
  'setDefaultTransitionNameMaster',
  'getMode',
  'setMode',
  'getMasterButtonText',
  'setMasterButtonText',
  'getMasterButtonTooltip',
  'setMasterButtonTooltip',
  'getBackgroundColor',
  'setBackgroundColor',
  'getBackgroundImage',
  'setBackgroundImage',
  'getBackgroundRepeat',
  'setBackgroundRepeat',
  'getBackgroundOpacity',
  'getMasterPages',
  'getDetailPages',
  'addMasterPage',
  'insertMasterPage',
  'removeMasterPage',
  'removeAllMasterPages',
  'addDetailPage',
  'insertDetailPage',
  'removeDetailPage',
  'removeAllDetailPages',
  'indexOfMasterPage',
  'indexOfDetailPage',
  'getMasterPage',
  'getDetailPage',
  'getPage',
  'getCurrentMasterPage',
  'getCurrentDetailPage',
  'getCurrentPage',
  'getPreviousPage',
  'to',
  'backToPage',
  'insertPreviousPage',
  'addPage',
  'toMaster',
  'backMaster',
  'backMasterToPage',
  'backToTopMaster',
  'toDetail',
  'backDetail',
  'backDetailToPage',
  'backToTopDetail',
  'setBackgroundOpacity',
  'getWidth',
  'setWidth',
  'getHeight',
  'setHeight',
  'getVisible',
  'setVisible',
  'showMaster',
  'hideMaster',
  'isMasterShown',
  'getMasterNavContainer',
  'getDetailNavContainer',
] as const
const fluentMethods = new Set<string>([
  'setDefaultTransitionNameDetail',
  'setDefaultTransitionNameMaster',
  'setMode',
  'setMasterButtonText',
  'setMasterButtonTooltip',
  'setBackgroundColor',
  'setBackgroundImage',
  'setBackgroundRepeat',
  'addMasterPage',
  'insertMasterPage',
  'removeAllMasterPages',
  'addDetailPage',
  'insertDetailPage',
  'removeAllDetailPages',
  'to',
  'backToPage',
  'insertPreviousPage',
  'addPage',
  'toMaster',
  'backMaster',
  'backMasterToPage',
  'backToTopMaster',
  'toDetail',
  'backDetail',
  'backDetailToPage',
  'backToTopDetail',
  'setBackgroundOpacity',
  'setWidth',
  'setHeight',
  'setVisible',
  'showMaster',
  'hideMaster',
])
for (const methodName of inheritedMethods) {
  Object.defineProperty(api, methodName, {
    enumerable: true,
    configurable: true,
    value: (...args: unknown[]) => {
      const base = splitContainer.value as unknown as Record<string, unknown> | null
      const method = base?.[methodName]
      if (typeof method !== 'function')
        return null
      const result = (method as (...values: unknown[]) => unknown).apply(base, args)
      return fluentMethods.has(methodName) || result === base ? api : result
    },
  })
}
defineExpose(withUi5ControlBase(api, ui5SplitAppMetadata, { instance: getCurrentInstance() }))
onMounted(() => {
  lastLandscape = window.innerWidth > window.innerHeight
  window.addEventListener('resize', notifyOrientation)
  adjustParentsHeight()
})
onBeforeUnmount(() => window.removeEventListener('resize', notifyOrientation))
</script>

<template>
  <Ui5SplitContainer ref="splitContainer" v-bind="splitAppAttrs">
    <template #beforeContent>
      <div :id="backgroundId" class="sapMSplitContainerBG sapUiGlobalBackgroundImage" :style="backgroundImageStyle" />
    </template>
  </Ui5SplitContainer>
</template>
