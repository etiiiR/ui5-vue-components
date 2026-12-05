<script setup lang="ts">
import type { Ui5DynamicSideContentBreakpoint, Ui5DynamicSideContentBreakpointChangedEvent, Ui5DynamicSideContentCell, Ui5DynamicSideContentProps, Ui5DynamicSideContentPublicApi, Ui5DynamicSideContentSettings } from './ui5DynamicSideContent'
import { computed, getCurrentInstance, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'
import { withUi5ControlBase } from './ui5ControlBase'
import { Ui5DynamicSideContentModel } from './ui5DynamicSideContent'
import { getUi5SideContentLabel } from './ui5DynamicSideContentMessages'
import { ui5DynamicSideContentMetadata } from './ui5DynamicSideContentMetadata'

/**
 * sap.ui.layout.DynamicSideContent: the main content (default / mainContent slot) and the side content (sideContent slot,
 * an aside) share the width by breakpoint (S <= 720, M <= 1024, L <= 1440, XL) of the window or, with containerQuery, the
 * parent. The cells keep the classes and inline styles DynamicSideContent#_changeGridState gives them in SAPUI5.
 */
const props = withDefaults(defineProps<Ui5DynamicSideContentProps>(), {
  id: undefined,
  showSideContent: true,
  showMainContent: true,
  sideContentVisibility: 'ShowAboveS',
  sideContentFallDown: 'OnMinimumWidth',
  sideContentWidthM: null,
  sideContentWidthL: null,
  sideContentWidthXL: null,
  equalSplit: false,
  containerQuery: false,
  sideContentPosition: 'End',
})
const emit = defineEmits<{
  'breakpointChanged': [event: Ui5DynamicSideContentBreakpointChangedEvent]
  'update:showSideContent': [value: boolean]
  'update:showMainContent': [value: boolean]
  'update:sideContentVisibility': [value: Ui5DynamicSideContentSettings['sideContentVisibility']]
  'update:sideContentFallDown': [value: Ui5DynamicSideContentSettings['sideContentFallDown']]
  'update:sideContentWidthM': [value: string | null]
  'update:sideContentWidthL': [value: string | null]
  'update:sideContentWidthXL': [value: string | null]
  'update:equalSplit': [value: boolean]
  'update:containerQuery': [value: boolean]
  'update:sideContentPosition': [value: Ui5DynamicSideContentSettings['sideContentPosition']]
}>()
defineSlots<{ default?: () => unknown, mainContent?: () => unknown, sideContent?: () => unknown }>()
const generatedId = useId()
const controlId = computed(() => props.id || `ui5-dynamic-side-content-${generatedId}`)
const root = ref<HTMLElement | null>(null)

function fireBreakpointChanged(currentBreakpoint: Ui5DynamicSideContentBreakpoint) {
  const parameters = Object.freeze({ currentBreakpoint })
  emit('breakpointChanged', { type: 'breakpointChanged', parameters, getParameter: () => parameters.currentBreakpoint })
}
const model = new Ui5DynamicSideContentModel({
  showSideContent: props.showSideContent,
  showMainContent: props.showMainContent,
  sideContentVisibility: props.sideContentVisibility,
  sideContentFallDown: props.sideContentFallDown,
  sideContentWidthM: props.sideContentWidthM,
  sideContentWidthL: props.sideContentWidthL,
  sideContentWidthXL: props.sideContentWidthXL,
  equalSplit: props.equalSplit,
  containerQuery: props.containerQuery,
  sideContentPosition: props.sideContentPosition,
}, fireBreakpointChanged)
/** The model is plain (it mirrors jQuery DOM state); version re-reads it after every change. */
const version = ref(0)
const windowWidth = () => typeof window === 'undefined' ? 1440 : window.innerWidth
const containerWidth = () => root.value?.parentElement?.clientWidth ?? 0
/** Reads model state as a dependency of the version counter. */
function tracked<T>(read: () => T): T {
  void version.value
  return read()
}
const settings = computed(() => tracked(() => model.settings))
function sync() {
  // A span change invalidated the control: SAPUI5 renders it again (once the spans are stable this stops).
  if (model.invalidated && model.rendered && root.value) {
    model.invalidated = false
    model.render(windowWidth(), containerWidth())
    sync()
    return
  }
  version.value++
}
function rerender() {
  model.render(windowWidth(), containerWidth())
  sync()
}
function adjust() {
  model.adjustToScreenSize(windowWidth(), containerWidth())
  sync()
}
// onBeforeRendering: without containerQuery the window breakpoint is known before the first rendering.
if (!model.settings.containerQuery && typeof window !== 'undefined')
  rerender()

let observer: ResizeObserver | undefined
function listen() {
  observer?.disconnect()
  window.removeEventListener('resize', adjust)
  if (model.settings.containerQuery) {
    if (typeof ResizeObserver !== 'undefined' && root.value?.parentElement) {
      // ResizeHandler only reports real size changes; ResizeObserver also calls back right after observe().
      observer = new ResizeObserver(() => containerWidth() !== model.width && adjust())
      observer.observe(root.value.parentElement)
    }
  }
  else {
    window.addEventListener('resize', adjust)
  }
}
onMounted(() => {
  rerender()
  listen()
})
onBeforeUnmount(() => {
  observer?.disconnect()
  window.removeEventListener('resize', adjust)
})

type RerenderingKey = 'sideContentFallDown' | 'sideContentWidthM' | 'sideContentWidthL' | 'sideContentWidthXL' | 'containerQuery' | 'sideContentPosition'
/** Properties whose setters invalidate the control (a new rendering); the others patch the cells (_changeGridState). */
function setRendering<K extends RerenderingKey>(key: K, value: Ui5DynamicSideContentSettings[K]) {
  if (model.settings[key] === value)
    return
  model.settings[key] = value
  if (root.value) {
    rerender()
    if (key === 'containerQuery')
      listen()
  }
  else {
    sync()
  }
}
function patch(apply: () => void) {
  apply()
  sync()
}
watch(() => props.showSideContent, value => patch(() => model.setShowSideContent(value)))
watch(() => props.showMainContent, value => patch(() => model.setShowMainContent(value)))
watch(() => props.sideContentVisibility, value => patch(() => model.setSideContentVisibility(value)))
watch(() => props.equalSplit, value => patch(() => model.setEqualSplit(value)))
for (const key of ['sideContentFallDown', 'sideContentWidthM', 'sideContentWidthL', 'sideContentWidthXL', 'containerQuery', 'sideContentPosition'] as const)
  watch(() => props[key], value => setRendering(key, value as never))

const cellBinding = (cell: Ui5DynamicSideContentCell) => ({ class: cell.classes.join(' '), style: [...cell.style].map(([name, value]) => `${name}: ${value};`).join(' ') || undefined })
const mainCell = computed(() => tracked(() => cellBinding(model.main)))
const sideCell = computed(() => tracked(() => cellBinding(model.side)))
const sideFirst = computed(() => {
  const rtl = typeof document !== 'undefined' && document.documentElement.dir === 'rtl'
  const position = settings.value.sideContentPosition
  return (position === 'Begin' && !rtl) || (rtl && position === 'End')
})
const sideLabel = getUi5SideContentLabel()

let exposed: Ui5DynamicSideContentPublicApi
function patchSetter<T>(apply: (value: T) => void, event: string) {
  return (value: T) => {
    apply(value)
    sync()
    ;(emit as (name: string, value: T) => void)(event, value)
    return exposed
  }
}
function renderingSetter<K extends RerenderingKey>(key: K) {
  return (value: Ui5DynamicSideContentSettings[K]) => {
    setRendering(key, value)
    ;(emit as (name: string, value: unknown) => void)(`update:${key}`, value)
    return exposed
  }
}
const api: Ui5DynamicSideContentPublicApi = {
  getId: () => controlId.value,
  getDomRef: suffix => suffix ? document.getElementById(`${controlId.value}-${suffix}`) : root.value,
  getMetadata: () => ui5DynamicSideContentMetadata,
  isA: name => Array.isArray(name) ? name.some(type => ui5DynamicSideContentMetadata.isA(type)) : ui5DynamicSideContentMetadata.isA(name),
  getShowSideContent: () => settings.value.showSideContent,
  setShowSideContent: patchSetter(value => model.setShowSideContent(value), 'update:showSideContent'),
  getShowMainContent: () => settings.value.showMainContent,
  setShowMainContent: patchSetter(value => model.setShowMainContent(value), 'update:showMainContent'),
  getSideContentVisibility: () => settings.value.sideContentVisibility,
  setSideContentVisibility: patchSetter(value => model.setSideContentVisibility(value), 'update:sideContentVisibility'),
  getEqualSplit: () => settings.value.equalSplit,
  setEqualSplit: patchSetter(value => model.setEqualSplit(value), 'update:equalSplit'),
  getSideContentFallDown: () => settings.value.sideContentFallDown,
  setSideContentFallDown: renderingSetter('sideContentFallDown'),
  getSideContentWidthM: () => settings.value.sideContentWidthM,
  setSideContentWidthM: renderingSetter('sideContentWidthM'),
  getSideContentWidthL: () => settings.value.sideContentWidthL,
  setSideContentWidthL: renderingSetter('sideContentWidthL'),
  getSideContentWidthXL: () => settings.value.sideContentWidthXL,
  setSideContentWidthXL: renderingSetter('sideContentWidthXL'),
  getContainerQuery: () => settings.value.containerQuery,
  setContainerQuery: renderingSetter('containerQuery'),
  getSideContentPosition: () => settings.value.sideContentPosition,
  setSideContentPosition: renderingSetter('sideContentPosition'),
  toggle() {
    model.toggle()
    sync()
    return exposed
  },
  getCurrentBreakpoint: () => tracked(() => model.breakpoint),
  isSideContentVisible: () => tracked(() => model.isSideContentVisible()),
  isMainContentVisible: () => tracked(() => model.isMainContentVisible()),
  getScrollDelegate(control) {
    const element = 'getDomRef' in control ? control.getDomRef() : control
    const main = root.value?.querySelector<HTMLElement>(':scope > .sapUiDSCM')
    const side = root.value?.querySelector<HTMLElement>(':scope > .sapUiDSCS')
    const mainVisible = settings.value.showMainContent && model.mcVisible
    const sideVisible = settings.value.showSideContent && model.scVisible
    const parentScroller = () => root.value?.parentElement?.closest<HTMLElement>('.sapUiScrollDelegate')
    if (mainVisible && element && main?.contains(element))
      return (model.mcSpan === 12 && sideVisible ? parentScroller() : undefined) ?? main
    if (sideVisible && element && side?.contains(element))
      return (model.scSpan === 12 && mainVisible ? parentScroller() : undefined) ?? side
    return undefined
  },
}
exposed = withUi5ControlBase(api, ui5DynamicSideContentMetadata, { instance: getCurrentInstance() }) as Ui5DynamicSideContentPublicApi
defineExpose(exposed)
</script>

<template>
  <div :id="controlId" ref="root" class="sapUiDSC" style="height: 100%">
    <aside v-if="sideFirst" :id="`${controlId}-SCGridCell`" :class="sideCell.class" :style="sideCell.style" :aria-label="sideLabel" role="complementary">
      <slot name="sideContent" />
    </aside>
    <div :id="`${controlId}-MCGridCell`" :class="mainCell.class" :style="mainCell.style">
      <slot name="mainContent">
        <slot />
      </slot>
    </div>
    <aside v-if="!sideFirst" :id="`${controlId}-SCGridCell`" :class="sideCell.class" :style="sideCell.style" :aria-label="sideLabel" role="complementary">
      <slot name="sideContent" />
    </aside>
  </div>
</template>
